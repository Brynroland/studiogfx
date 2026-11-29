import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { 
  RundownItem, 
  GraphicItem, 
  GraphicType,
  CanvasLayer,
  ScoreboardState, 
  SocialCommentItem, 
  OutputConfig,
  ProgramProfile,
  UserWorkspace,
  UserProfile,
  WorkspaceData,
} from './types';
import { DEFAULT_GRAPHIC_PRESETS, DEFAULT_PROGRAM_PROFILES } from './engine/presets';
import { applyNewsLowerSegmentStrap } from './engine/worldTemplates';
import { Header, StudioView } from './components/Header';
import { useAuth } from './auth/AuthContext';
import { Sidebar } from './components/Sidebar';
import { PlayoutDashboard } from './components/playout/PlayoutDashboard';
import { DesignerCanvas } from './components/designer/DesignerCanvas';
import { TemplatesLibrary } from './components/templates/TemplatesLibrary';
import { DataHub, DataHubTab } from './components/data/DataHub';
import { OutputSettings } from './components/output/OutputSettings';
import { OverlayView } from './components/output/OverlayView';
import { FootballScoreOutput, LiveFootballScoreEditor } from './components/scoreboard/FootballScoreboard';
import { createFootballScoreGraphic } from './utils/footballScoreGraphic';
import { formatEuropeanFootballTickerStories, formatFootballCompetitionName, type EuropeanFootballFeedResponse, type EuropeanFootballFixture } from './utils/footballTickerFeed';
import {
  buildFootballLBarTickerStories,
  buildFootballLBarFeedData,
  FOOTBALL_FIXTURES_LBAR_ID,
  FOOTBALL_FIXTURES_LBAR_ROTATION_MS,
  FOOTBALL_FIXTURES_LBAR_TEMPLATE_VERSION,
} from './utils/footballFixturesLBar';
import { ProgramManagerModal } from './components/programs/ProgramManagerModal';
import { WorkspaceManagerModal } from './components/modals/WorkspaceManagerModal';
import { STUDIO_THEMES, StudioThemeId } from './constants/studioThemes';
import { WelcomeWorkspaceModal } from './components/modals/WelcomeWorkspaceModal';
import { broadcastClient } from './websocket/client';
import {
  getStoredWorkspaces,
  saveStoredWorkspaces,
  getActiveWorkspaceId,
  setActiveWorkspaceId,
  getActiveUser,
  persistActiveWorkspace,
  createInitialWorkspaceData,
  exportWorkspaceToFile,
  validateWorkspaceJSON,
  createNewWorkspace,
  duplicateWorkspace,
  renameWorkspace,
  deleteWorkspace,
  getDeletedPresetIds,
  markPresetDeleted,
  unmarkPresetDeleted,
  loadBackupFromServerOrIDB,
  synchronizeWorkspaceTemplateCatalog,
} from './utils/workspaceManager';
import { formatComputerTime, formatUgandaTime, UGANDA_TIMEZONE, UGANDA_TZ_LABEL } from './utils/ugandaTime';
import { TimeZoneScrollOverlay } from './components/output/TimeZoneScrollOverlay';
import { WORLD_CITIES, formatCityLocalTime } from './utils/worldCities';
import { Check } from 'lucide-react';
import { markAsCustomTemplate, registerRecoveredTemplate } from './utils/templateRegistration';
import { ensureChurchEventsTemplateDuplicate } from './utils/churchEventsTemplate';
import { isRetiredTemplate } from './utils/retiredTemplates';

const normalizeTemplateName = (name?: string): string => name?.trim().toLocaleLowerCase() || '';

const resetFootballFixturesLBarGraphic = (
  graphic: GraphicItem,
  dataOverrides: Record<string, string> = {}
): GraphicItem => {
  const template = DEFAULT_GRAPHIC_PRESETS.find((preset) => preset.id === FOOTBALL_FIXTURES_LBAR_ID);
  if (!template) return graphic;
  return {
    ...template,
    dataBindings: {
      ...template.dataBindings,
      ...graphic.dataBindings,
      ...dataOverrides,
      lbarTemplateVersion: FOOTBALL_FIXTURES_LBAR_TEMPLATE_VERSION,
    },
  };
};

const isRecoveredUploadedTemplateGraphic = (graphic: GraphicItem): boolean =>
  ['victory', 'banner church events'].includes(normalizeTemplateName(graphic.name));

const registerVictoryTemplate = (graphic: GraphicItem): GraphicItem =>
  isRecoveredUploadedTemplateGraphic(graphic)
    ? registerRecoveredTemplate(graphic)
    : graphic;

const getCanonicalTemplateId = (graphic: GraphicItem): string => {
  if (graphic.id.startsWith('custom_')) return graphic.id;

  const matchingDefault = DEFAULT_GRAPHIC_PRESETS.find(
    (template) => normalizeTemplateName(template.name) === normalizeTemplateName(graphic.name)
  );

  return matchingDefault?.id || graphic.id;
};

const canonicalizeTemplatePresets = (items: GraphicItem[]): GraphicItem[] => {
  const canonicalPresets = new Map<string, GraphicItem>();

  for (const item of items) {
    const canonicalId = getCanonicalTemplateId(item);
    const normalizedItem = canonicalId === item.id ? item : { ...item, id: canonicalId };
    const existing = canonicalPresets.get(canonicalId);
    const shouldReplace =
      !existing ||
      Boolean(normalizedItem.isCustom || normalizedItem.updatedAt) &&
        !Boolean(existing.isCustom || existing.updatedAt);

    if (shouldReplace) {
      canonicalPresets.set(canonicalId, normalizedItem);
    }
  }

  return Array.from(canonicalPresets.values());
};

// Swaps the default rectangle clock background for a user-uploaded image when provided
function withClockBackground(preset: GraphicItem, data: Record<string, string>): GraphicItem {
  const customBg = data.clockBgImage || data.layer_dreamtv_container;
  if (!customBg) return { ...preset, dataBindings: data };
  const rects = preset.layers.filter(
    (l) => l.id === 'layer_dreamtv_rect_left' || l.id === 'layer_dreamtv_rect_right'
  );
  if (rects.length === 0) {
    return {
      ...preset,
      dataBindings: data,
      layers: preset.layers.map((l) => (l.id === 'layer_dreamtv_container' ? { ...l, imageUrl: customBg } : l)),
    };
  }
  const bgLayer = {
    ...rects[0],
    id: 'layer_dreamtv_container',
    name: 'DreamTV Clock Background',
    type: 'image',
    x: 1383,
    width: 537,
    cornerRadii: undefined,
    backgroundColor: undefined,
    imageUrl: customBg,
  } as any;
  return {
    ...preset,
    dataBindings: data,
    layers: [bgLayer, ...preset.layers.filter((l) => !rects.includes(l))],
  };
}

export default function App() {
  const auth = useAuth();
  const [isDesignerEdition] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('mode') === 'designer-app';
  });
  const [isStudioEdition] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('mode') === 'studio-app';
  });
  // Designer is hidden in the Studio edition and for users without the permission
  const designerLocked = isStudioEdition || !auth.can('designer');
  const canManageTemplates = auth.can('manageTemplates');
  const canPlay = auth.can('playout');
  const canEditRundown = auth.can('editRundown');
  const canDataHub = auth.can('dataHub');
  const canOutput = auth.can('output');
  const guard = <T extends (...args: any[]) => any>(allowed: boolean, fn: T): T => (allowed ? fn : ((() => {}) as unknown as T));

  // Check if loaded in standalone Time Zone Scroll overlay mode (for OBS Browser Source)
  const [isTimezoneMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname.toLowerCase();
      const params = new URLSearchParams(window.location.search);
      return (
        path === '/timezone' ||
        path === '/time' ||
        params.get('mode') === 'timezone' ||
        params.get('mode') === 'time' ||
        params.get('view') === 'timezone' ||
        params.get('view') === 'time' ||
        params.get('graphic') === 'timezone'
      );
    }
    return false;
  });

  // Check if loaded in standalone OBS overlay mode
  const [isOverlayMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname.toLowerCase();
      const params = new URLSearchParams(window.location.search);
      return (
        path === '/overlay' ||
        path === '/output' ||
        params.get('mode') === 'overlay' ||
        params.get('mode') === 'output' ||
        params.get('view') === 'overlay' ||
        params.get('view') === 'output'
      );
    }
    return false;
  });

  const [isFootballScoreOutputMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('mode') === 'football-scoreboard';
  });

  // 1. Load active workspace snapshot from persistent storage
  const initialActiveWorkspace = useMemo(() => {
    const workspaces = getStoredWorkspaces();
    const activeId = getActiveWorkspaceId();
    if (activeId) {
      const found = workspaces.find((w) => w.id === activeId);
      if (found) return found;
    }
    return workspaces[0] || null;
  }, []);

  const [activeWorkspace, setActiveWorkspace] = useState<UserWorkspace | null>(initialActiveWorkspace);
  const [storedWorkspaces, setStoredWorkspaces] = useState<UserWorkspace[]>(() => getStoredWorkspaces());
  // The workspace hub is the login screen: shown every time the software opens (never in standalone overlay output)
  const [isWelcomeScreenVisible, setIsWelcomeScreenVisible] = useState<boolean>(() => !isOverlayMode && !isDesignerEdition);
  const [hasEnteredWorkspace, setHasEnteredWorkspace] = useState<boolean>(false);
  const [activeUser, setActiveUserState] = useState<UserProfile>(() => getActiveUser());
  const [lastSavedTimestamp, setLastSavedTimestamp] = useState<number>(initialActiveWorkspace?.updatedAt || Date.now());
  const [isWorkspaceManagerOpen, setIsWorkspaceManagerOpen] = useState<boolean>(false);
  const [studioTheme, setStudioTheme] = useState<StudioThemeId>(() => {
    try {
      const savedTheme = localStorage.getItem('studio_ui_theme');
      return STUDIO_THEMES.find((theme) => theme.id === savedTheme)?.id || 'dark-blue';
    } catch {
      return 'dark-blue';
    }
  });

  useEffect(() => {
    document.documentElement.dataset.studioTheme = studioTheme;
    try {
      localStorage.setItem('studio_ui_theme', studioTheme);
    } catch {}
  }, [studioTheme]);

  const [floatingMonitorCount, setFloatingMonitorCount] = useState(0);
  const [currentView, setCurrentViewState] = useState<StudioView>(() => {
    const savedView = initialActiveWorkspace?.data?.currentView || 'playout';
    const restoredView: StudioView =
      savedView === 'designer' || savedView === 'templates' || savedView === 'data' || savedView === 'output' || savedView === 'live-score'
        ? savedView
        : 'playout';
    return isDesignerEdition ? 'designer' : isStudioEdition || designerLocked ? 'playout' : restoredView;
  });
  const setCurrentView = useCallback((view: StudioView) => {
    setCurrentViewState(
      (designerLocked && view === 'designer') ||
      (!canDataHub && view === 'data') ||
      (!canOutput && view === 'output')
        ? 'playout'
        : view
    );
  }, [designerLocked, canDataHub, canOutput]);
  const [activeDataHubTab, setActiveDataHubTab] = useState<DataHubTab>(() => {
    return initialActiveWorkspace?.data?.activeDataHubTab || 'church';
  });

  // Graphic Presets restored from workspace and augmented with default presets (respecting user deletions & edits)
  const [presets, setPresets] = useState<GraphicItem[]>(() => {
    const deletedIds = getDeletedPresetIds();
    const allowedCoreIds = [
      'preset_dreamtv_countdown_days',
      'preset_dreamtv_world_city_clock',
      'preset_ticker_flipper_skynews',
      'preset_news_scroll_white',
      'preset_news_lower_blue',
      'preset_news_lower_2_lines',
      'preset_entertainment_ticker',
      'preset_general_ticker',
      'preset_general_scroll',
      'preset_sky_news_fullscreen_board',
      'preset_scripture_lower_third',
      'preset_scripture_fullscreen',
      'preset_church_worship_lyrics',
      'preset_church_sermon_title',
      'preset_church_giving_tithe',
      'preset_currency_rates_prime_time_bulletin',
    ];

    let candidateList: GraphicItem[] = [];
    if (
      initialActiveWorkspace?.data?.presets &&
      Array.isArray(initialActiveWorkspace.data.presets) &&
      initialActiveWorkspace.data.presets.length > 0
    ) {
      candidateList = initialActiveWorkspace.data.presets;
    } else {
      try {
        const saved = localStorage.getItem('webcg_custom_presets');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            candidateList = parsed;
          }
        }
      } catch (e) {}
    }

    let savedRundown: RundownItem[] = initialActiveWorkspace?.data?.rundown || [];
    if (savedRundown.length === 0) {
      try {
        const saved = localStorage.getItem('webcg_active_rundown') || localStorage.getItem('webcg_rundown');
        const parsed: unknown = saved ? JSON.parse(saved) : [];
        if (Array.isArray(parsed)) savedRundown = parsed;
      } catch {}
    }
    const uploadedTemplatesFromRundown = savedRundown
      ?.map((item) => item.graphic)
      .filter(isRecoveredUploadedTemplateGraphic);
    for (const template of uploadedTemplatesFromRundown) {
      if (!candidateList.some((preset) => preset.id === template.id)) {
        candidateList = [...candidateList, registerVictoryTemplate(template)];
      }
    }
    candidateList = candidateList.map((preset) =>
      preset.id === FOOTBALL_FIXTURES_LBAR_ID &&
      preset.dataBindings.lbarTemplateVersion !== FOOTBALL_FIXTURES_LBAR_TEMPLATE_VERSION
        ? resetFootballFixturesLBarGraphic(preset)
        : preset
    );

    // A same-name non-copy save replaces its matching built-in template.
    candidateList = ensureChurchEventsTemplateDuplicate(
      canonicalizeTemplatePresets(candidateList).map(registerVictoryTemplate),
      deletedIds
    );
    candidateList = candidateList.map((preset) => {
      if (preset.id !== 'preset_live_europe_football_scores_ticker') return preset;
      const latestTemplate = DEFAULT_GRAPHIC_PRESETS.find((item) => item.id === preset.id);
      if (!latestTemplate) return preset;
      if (preset.dataBindings.scoreFeedLayoutVersion === '5' && preset.name === latestTemplate.name) return preset;
      return {
        ...preset,
        name: latestTemplate.name,
        category: latestTemplate.category,
        tags: latestTemplate.tags,
        dataBindings: {
          ...latestTemplate.dataBindings,
          ...preset.dataBindings,
          tickerMode: 'flipper',
          scoreFeedLayoutVersion: '5',
        },
        layers: preset.layers.map((layer) => layer.id === 'layer_scroll_crawler_text'
          ? { ...layer, id: 'layer_flipper_text', name: 'European Football Score Story Flipper' }
          : layer),
      };
    });

    // Keep ONLY the DreamTV Clock, Sky News NewsTicker, or user-custom created graphics
    const filtered = candidateList
      .filter((p) =>
        p.id !== 'preset_lower_third_breaking_news' &&
        p.id !== 'preset_scorebug_corner' &&
        p.id !== 'preset_scorebug_fullscreen' &&
        p.id !== 'preset_scorebug_lowerthird' &&
        !isRetiredTemplate(p) &&
        !deletedIds.includes(p.id) &&
        (allowedCoreIds.includes(p.id) || p.isCustom === true || isRecoveredUploadedTemplateGraphic(p))
      )
      // Unmodified built-in templates always use the latest design
      .map((p) => {
        if (p.isCustom || p.updatedAt) return p;
        return DEFAULT_GRAPHIC_PRESETS.find((dp) => dp.id === p.id) || p;
      });

    // Ensure both core templates exist
    DEFAULT_GRAPHIC_PRESETS.forEach((dp) => {
      if (deletedIds.includes(dp.id)) return;
      if (!filtered.some((p) => p.id === dp.id)) {
        filtered.push(dp);
      }
    });

    return (filtered.length > 0 ? filtered : DEFAULT_GRAPHIC_PRESETS).map(applyNewsLowerSegmentStrap);
  });

  useEffect(() => {
    setRundown((previous) => previous.map((item) => {
      if (
        item.graphic.id !== 'preset_live_europe_football_scores_ticker' ||
        item.graphic.dataBindings.scoreFeedLayoutVersion === '5'
      ) return item;

      const stories = item.overrideData.tickerStories || item.graphic.dataBindings.tickerStories || '';
      const latestTemplate = DEFAULT_GRAPHIC_PRESETS.find((preset) => preset.id === item.graphic.id);
      const name = latestTemplate?.name || 'Live Global Football Scores & Fixtures';
      return {
        ...item,
        title: name,
        overrideData: { ...item.overrideData, tickerMode: 'flipper', tickerStories: stories },
        graphic: {
          ...item.graphic,
          name,
          tags: latestTemplate?.tags || item.graphic.tags,
          dataBindings: {
            ...latestTemplate?.dataBindings,
            ...item.graphic.dataBindings,
            tickerMode: 'flipper',
            tickerStories: stories,
            scoreFeedLayoutVersion: '5',
          },
          layers: item.graphic.layers.map((layer) => layer.id === 'layer_scroll_crawler_text'
            ? { ...layer, id: 'layer_flipper_text', name: 'European Football Score Story Flipper' }
            : layer),
        },
        updatedAt: Date.now(),
      };
    }));
  }, []);

  // TV Programs Profiles State
  const [programs, setPrograms] = useState<ProgramProfile[]>(() => {
    if (initialActiveWorkspace?.data?.programs && Array.isArray(initialActiveWorkspace.data.programs) && initialActiveWorkspace.data.programs.length > 0) {
      return initialActiveWorkspace.data.programs;
    }
    try {
      const saved = localStorage.getItem('webcg_programs');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return DEFAULT_PROGRAM_PROFILES;
  });

  const [activeProgramId, setActiveProgramId] = useState<string>(() => {
    return initialActiveWorkspace?.data?.activeProgramId || DEFAULT_PROGRAM_PROFILES[0]?.id || '';
  });

  const [isProgramManagerOpen, setIsProgramManagerOpen] = useState<boolean>(false);

  const [activeGraphicForDesigner, setActiveGraphicForDesigner] = useState<GraphicItem>(() => {
    const savedDesignerGraphic = initialActiveWorkspace?.data?.activeGraphicForDesigner;
    const base =
      savedDesignerGraphic && !savedDesignerGraphic.id.startsWith('preset_scorebug_')
        ? savedDesignerGraphic
        : presets[0] || DEFAULT_GRAPHIC_PRESETS[0];
    return {
      ...base,
      layers: Array.isArray(base?.layers) ? base.layers : [],
      dataBindings: base?.dataBindings || {},
    };
  });

  useEffect(() => {
    if (
      activeGraphicForDesigner.id !== FOOTBALL_FIXTURES_LBAR_ID ||
      activeGraphicForDesigner.dataBindings.lbarTemplateVersion === FOOTBALL_FIXTURES_LBAR_TEMPLATE_VERSION
    ) return;
    setActiveGraphicForDesigner((current) => resetFootballFixturesLBarGraphic(current));
  }, [activeGraphicForDesigner]);

  const deduplicateRundownItems = (list: RundownItem[]): RundownItem[] => {
    const seenIds = new Set<string>();
    const result: RundownItem[] = [];
    for (const item of list) {
      if (!item || !item.id) continue;
      if (seenIds.has(item.id)) {
        // Skip duplicate default_onair_ items that were previously appended
        if (item.id.startsWith('default_onair_')) {
          continue;
        }
        // Ensure unique ID for any other item
        const uniqueId = `${item.id}_${Math.random().toString(36).substring(2, 6)}`;
        seenIds.add(uniqueId);
        result.push({ ...item, id: uniqueId });
      } else {
        seenIds.add(item.id);
        result.push(item);
      }
    }
    return result;
  };

  const removeLiveSportsRundownItems = (items: RundownItem[]) =>
    items.filter(
      (item) =>
        item.graphic.id !== 'preset_scorebug_corner' &&
        item.graphic.id !== 'preset_scorebug_fullscreen' &&
        item.graphic.id !== 'preset_scorebug_lowerthird'
    );

  // Live Rundown items restored from workspace (persists across reloads & window close)
  const [rundown, setRundown] = useState<RundownItem[]>(() => {
    let items: RundownItem[] = [];
    if (initialActiveWorkspace?.data?.rundown && Array.isArray(initialActiveWorkspace.data.rundown) && initialActiveWorkspace.data.rundown.length > 0) {
      items = initialActiveWorkspace.data.rundown;
    } else {
      try {
        const saved = localStorage.getItem('webcg_active_rundown') || localStorage.getItem('webcg_rundown');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) items = parsed;
        }
      } catch (e) {}
    }

    if (items.length === 0) {
      return deduplicateRundownItems(createInitialWorkspaceData().rundown);
    }

    // Nothing may be on air after a reload; items go live only via TAKE ON AIR
    return removeLiveSportsRundownItems(deduplicateRundownItems(items)).map((item) => ({
      ...item,
      state:
        item.state === 'ON_AIR' || item.state === 'TAKING_IN' || item.state === 'TAKING_OUT'
          ? 'OFF_AIR'
          : item.state,
      graphic: applyNewsLowerSegmentStrap(item.graphic),
    }));
  });

  useEffect(() => {
    const now = Date.now();
    let changed = false;
    const migratedRundown = rundown.map((item) => {
      if (
        item.graphic.id !== FOOTBALL_FIXTURES_LBAR_ID ||
        item.graphic.dataBindings.lbarTemplateVersion === FOOTBALL_FIXTURES_LBAR_TEMPLATE_VERSION
      ) return item;
      changed = true;
      const graphic = resetFootballFixturesLBarGraphic(item.graphic, item.overrideData);
      return {
        ...item,
        graphic: {
          ...graphic,
          channel: item.graphic.channel,
          layer: item.graphic.layer,
        },
        updatedAt: now,
      };
    });
    if (!changed) return;

    setRundown(migratedRundown);
    for (const item of migratedRundown) {
      if (item.graphic.id !== FOOTBALL_FIXTURES_LBAR_ID || item.state !== 'ON_AIR') continue;
      broadcastClient.send({
        type: 'TAKE_IN',
        timestamp: now,
        payload: {
          id: item.id,
          graphicId: item.graphic.id,
          graphic: item.graphic,
          title: item.title,
          channel: item.channel,
          overrideData: item.overrideData,
        },
      });
    }
  }, [rundown]);

  const [activeItemId, setActiveItemId] = useState<string>(() => {
    return initialActiveWorkspace?.data?.activeItemId || rundown[0]?.id || 'rd_speaker_1';
  });

  // Scoreboard match state restored from workspace
  const [scoreboard, setScoreboard] = useState<ScoreboardState>(() => {
    if (initialActiveWorkspace?.data?.scoreboard) {
      return initialActiveWorkspace.data.scoreboard;
    }
    return createInitialWorkspaceData().scoreboard;
  });

  // Social comments moderation queue restored from workspace
  const [socialQueue, setSocialQueue] = useState<SocialCommentItem[]>(() => {
    if (initialActiveWorkspace?.data?.socialQueue && Array.isArray(initialActiveWorkspace.data.socialQueue)) {
      return initialActiveWorkspace.data.socialQueue;
    }
    return createInitialWorkspaceData().socialQueue;
  });

  // Global Output configuration (Strictly Alpha Transparent) restored from workspace
  const [outputConfig, setOutputConfig] = useState<OutputConfig>(() => {
    const defaultConfig: OutputConfig = {
      resolution: '1080p60',
      width: 1920,
      height: 1080,
      fps: 60,
      backgroundMode: 'transparent',
      showSafeAreas: false,
      safeAreaMargin: 80,
      decklinkOnline: false,
      selectedTimezone: UGANDA_TIMEZONE,
    };
    if (initialActiveWorkspace?.data?.outputConfig) {
      return { ...defaultConfig, ...initialActiveWorkspace.data.outputConfig, backgroundMode: 'transparent' };
    }
    try {
      const saved = localStorage.getItem('webcg_output_config');
      if (saved) {
        return { ...defaultConfig, ...JSON.parse(saved), backgroundMode: 'transparent' };
      }
    } catch (e) {}
    return defaultConfig;
  });

  // Compile active workspace data object for persistent synchronization
  const currentWorkspaceData = useMemo<WorkspaceData>(() => ({
    rundown,
    presets,
    programs,
    activeProgramId,
    activeItemId,
    scoreboard,
    socialQueue,
    outputConfig,
    currentView,
    activeDataHubTab,
    activeGraphicForDesigner,
    timeConfig: {
      timeZone: UGANDA_TIMEZONE,
      timeZoneLabel: UGANDA_TZ_LABEL,
      format: '12h',
      useUgandaTime: true,
    },
  }), [rundown, presets, programs, activeProgramId, activeItemId, scoreboard, socialQueue, outputConfig, currentView, activeDataHubTab, activeGraphicForDesigner]);

  const isSwitchingWorkspaceRef = useRef<boolean>(false);
  const activeWorkspaceRef = useRef<UserWorkspace | null>(activeWorkspace);
  activeWorkspaceRef.current = activeWorkspace;
  const workspaceDataRef = useRef(currentWorkspaceData);
  workspaceDataRef.current = currentWorkspaceData;
  const presetsRef = useRef(presets);
  presetsRef.current = presets;

  useEffect(() => {
    const saveInterval = window.setInterval(() => {
      if (isSwitchingWorkspaceRef.current) return;
      const saved = persistActiveWorkspace(workspaceDataRef.current, activeWorkspaceRef.current?.id);
      if (saved) setLastSavedTimestamp(Date.now());
    }, 30_000);

    return () => window.clearInterval(saveInterval);
  }, []);

  const handleSaveNewPreset = (graphic: GraphicItem) => {
    const savedGraphic = markAsCustomTemplate(graphic);
    const nextPresets = [savedGraphic, ...presetsRef.current.filter((preset) => preset.id !== savedGraphic.id)];
    presetsRef.current = nextPresets;
    setPresets(nextPresets);

    const savedWorkspace = persistActiveWorkspace(
      { ...currentWorkspaceData, presets: nextPresets },
      activeWorkspaceRef.current?.id || undefined
    );
    if (savedWorkspace && !activeWorkspace) setActiveWorkspace(savedWorkspace);
    setLastSavedTimestamp(Date.now());
  };

  // Hydrate from IndexedDB / Server Disk Backup if a newer or richer snapshot exists (e.g. large images or reloads)
  useEffect(() => {
    let cancelled = false;
    loadBackupFromServerOrIDB().then((backup) => {
      if (cancelled || !backup || !Array.isArray(backup.workspaces) || backup.workspaces.length === 0) return;
      const targetId = backup.activeWorkspaceId || getActiveWorkspaceId() || backup.workspaces[0]?.id;
      const restoredWs = backup.workspaces.find((w) => w.id === targetId) || backup.workspaces[0];
      if (!restoredWs || !restoredWs.data) return;

      const localUpdated = initialActiveWorkspace?.updatedAt || 0;
      const backupUpdated = Math.max(backup.updatedAt || 0, restoredWs.updatedAt || 0);

      if (backupUpdated > localUpdated) {
        const deletedPresetIds = new Set(getDeletedPresetIds());
        const restoredWorkspace = {
          ...restoredWs,
          updatedAt: backupUpdated,
          data: {
            ...restoredWs.data,
            presets: (restoredWs.data.presets || []).filter((preset) => !deletedPresetIds.has(preset.id)),
            rundown: (restoredWs.data.rundown || []).filter(
              (item) => !deletedPresetIds.has(item.graphicId || item.graphic?.id)
            ),
            activeGraphicForDesigner: deletedPresetIds.has(restoredWs.data.activeGraphicForDesigner?.id || '')
              ? undefined
              : restoredWs.data.activeGraphicForDesigner,
          },
        };
        const mergedWorkspaces = new Map(getStoredWorkspaces().map((workspace) => [workspace.id, workspace]));
        for (const recoveredWorkspace of backup.workspaces) {
          const localWorkspace = mergedWorkspaces.get(recoveredWorkspace.id);
          if (!localWorkspace || (recoveredWorkspace.updatedAt || 0) >= (localWorkspace.updatedAt || 0)) {
            mergedWorkspaces.set(recoveredWorkspace.id, recoveredWorkspace.id === restoredWorkspace.id ? restoredWorkspace : recoveredWorkspace);
          }
        }
        setActiveWorkspaceId(restoredWorkspace.id);
        saveStoredWorkspaces([...mergedWorkspaces.values()].sort((left, right) => (right.updatedAt || 0) - (left.updatedAt || 0)));
        handleLoadWorkspace(restoredWorkspace, false, true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced auto-save to ensure ANY change is persisted immediately
  useEffect(() => {
    if (isSwitchingWorkspaceRef.current) return;
    const timer = setTimeout(() => {
      if (isSwitchingWorkspaceRef.current) return;
      const saved = persistActiveWorkspace(currentWorkspaceData, activeWorkspace?.id);
      if (saved && !activeWorkspace) {
        setActiveWorkspace(saved);
      }
      setLastSavedTimestamp(Date.now());
    }, 250);

    return () => clearTimeout(timer);
  }, [currentWorkspaceData, activeWorkspace?.id]);

  // Run a low-frequency safeguard save every minute so imported templates, custom graphics,
  // and design edits are retained even if the app is closed unexpectedly or left idle.
  useEffect(() => {
    const saveEveryMinute = () => {
      if (isSwitchingWorkspaceRef.current) return;
      const saved = persistActiveWorkspace(currentWorkspaceData, activeWorkspace?.id);
      if (saved && !activeWorkspace) {
        setActiveWorkspace(saved);
      }
      setLastSavedTimestamp(Date.now());

      try {
        const workspaces = getStoredWorkspaces();
        const payload = {
          workspaces,
          activeWorkspaceId: saved?.id || activeWorkspace?.id || getActiveWorkspaceId(),
          deletedPresetIds: getDeletedPresetIds(),
          updatedAt: Date.now(),
        };
        fetch('/api/workspace-backup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }).catch(() => {});
      } catch {}
    };

    const intervalId = window.setInterval(saveEveryMinute, 60000);
    return () => window.clearInterval(intervalId);
  }, [currentWorkspaceData, activeWorkspace?.id]);

  // Synchronous flush before page reload or tab close
  useEffect(() => {
    const handleSaveBeforeUnload = () => {
      if (!isSwitchingWorkspaceRef.current) {
        const saved = persistActiveWorkspace(currentWorkspaceData, activeWorkspace?.id);
        if (saved && typeof navigator !== 'undefined' && navigator.sendBeacon) {
          try {
            const workspaces = getStoredWorkspaces();
            const payload = {
              workspaces,
              activeWorkspaceId: saved.id,
              deletedPresetIds: getDeletedPresetIds(),
              updatedAt: Date.now(),
            };
            navigator.sendBeacon(
              '/api/workspace-backup',
              new Blob([JSON.stringify(payload)], { type: 'application/json' })
            );
          } catch {}
        }
      }
    };
    window.addEventListener('beforeunload', handleSaveBeforeUnload);
    const handleVisChange = () => {
      if (document.visibilityState === 'hidden' && !isSwitchingWorkspaceRef.current) {
        persistActiveWorkspace(currentWorkspaceData, activeWorkspace?.id);
      }
    };
    document.addEventListener('visibilitychange', handleVisChange);
    return () => {
      window.removeEventListener('beforeunload', handleSaveBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisChange);
    };
  }, [currentWorkspaceData, activeWorkspace?.id]);

  const handleLoadWorkspace = (ws: UserWorkspace, shouldSaveOutgoing = true, keepHubOpen = false) => {
    // 1. Immediately persist current workspace to storage before leaving, ensuring ZERO data loss!
    if (shouldSaveOutgoing && activeWorkspaceRef.current?.id && activeWorkspaceRef.current.id !== ws.id) {
      const stored = getStoredWorkspaces();
      if (stored.some((w) => w.id === activeWorkspaceRef.current?.id)) {
        persistActiveWorkspace(currentWorkspaceData, activeWorkspaceRef.current.id);
      }
    }

    // 2. Prevent the debounced auto-save from clobbering new workspace with transitional/stale data
    isSwitchingWorkspaceRef.current = true;

    // Fetch freshest copy of target workspace in case it was updated in storage
    const stored = getStoredWorkspaces();
    const freshTarget = stored.find((w) => w.id === ws.id) || ws;

    // 3. Set active workspace state & storage key
    setActiveWorkspace(freshTarget);
    setActiveWorkspaceId(freshTarget.id);
    setStoredWorkspaces(getStoredWorkspaces());

    // 4. Update memory state with the incoming workspace's data
    if (freshTarget.data) {
      const synchronizedWorkspaceData = synchronizeWorkspaceTemplateCatalog(freshTarget.data);
      const workspaceRundown = removeLiveSportsRundownItems(
        deduplicateRundownItems(freshTarget.data.rundown || [])
      );
      if (freshTarget.data.rundown) setRundown(workspaceRundown);
      const savedPresets = synchronizedWorkspaceData.presets;
      const uploadedTemplatesFromRundown = workspaceRundown
        .map((item) => item.graphic)
        .filter(isRecoveredUploadedTemplateGraphic);
      const presetsWithUploadedTemplates = [...savedPresets];
      for (const template of uploadedTemplatesFromRundown) {
        if (!presetsWithUploadedTemplates.some((preset) => preset.id === template.id)) {
          presetsWithUploadedTemplates.push(registerVictoryTemplate(template));
        }
      }
      const loadedPresets = ensureChurchEventsTemplateDuplicate(
        canonicalizeTemplatePresets(presetsWithUploadedTemplates)
        .map(registerVictoryTemplate)
        .filter(
            (preset) =>
              !isRetiredTemplate(preset) &&
              preset.id !== 'preset_scorebug_corner' &&
              preset.id !== 'preset_scorebug_fullscreen' &&
              preset.id !== 'preset_scorebug_lowerthird'
        ),
        getDeletedPresetIds()
      );
      setPresets(loadedPresets);
      if (synchronizedWorkspaceData.activeGraphicForDesigner) {
        const activeGraphic = synchronizedWorkspaceData.activeGraphicForDesigner;
        const canonicalId = getCanonicalTemplateId(activeGraphic);
        const matchingPreset = loadedPresets.find((preset) => preset.id === canonicalId);
        setActiveGraphicForDesigner(
          matchingPreset ||
            (canonicalId.startsWith('preset_scorebug_')
              ? loadedPresets[0] || DEFAULT_GRAPHIC_PRESETS[0]
              : { ...activeGraphic, id: canonicalId })
        );
      } else if (loadedPresets.length > 0) {
        setActiveGraphicForDesigner(loadedPresets[0]);
      }
      if (freshTarget.data.programs) setPrograms(freshTarget.data.programs);
      if (freshTarget.data.activeProgramId) setActiveProgramId(freshTarget.data.activeProgramId);
      if (freshTarget.data.activeItemId !== undefined) setActiveItemId(freshTarget.data.activeItemId);
      if (freshTarget.data.scoreboard) setScoreboard(freshTarget.data.scoreboard);
      if (freshTarget.data.socialQueue) setSocialQueue(freshTarget.data.socialQueue);
      if (freshTarget.data.outputConfig) setOutputConfig(freshTarget.data.outputConfig);
      if (freshTarget.data.currentView) setCurrentView(freshTarget.data.currentView);
      if (freshTarget.data.activeDataHubTab) setActiveDataHubTab(freshTarget.data.activeDataHubTab);

      // Sync loaded workspace state with broadcast server
      broadcastClient.send({
        type: 'FULL_STATE_SYNC',
        timestamp: Date.now(),
        payload: {
          outputConfig: freshTarget.data.outputConfig || outputConfig,
          rundown: workspaceRundown,
          onAirItems: workspaceRundown.filter(
            (i: any) => i.state === 'ON_AIR' || i.state === 'TAKING_IN'
          ),
        },
      });
    }
    setLastSavedTimestamp(Date.now());
    if (!keepHubOpen) {
      setIsWelcomeScreenVisible(false);
      setHasEnteredWorkspace(true);
    }

    // 5. Re-enable auto-save after transition completes
    setTimeout(() => {
      isSwitchingWorkspaceRef.current = false;
    }, 200);
  };

  // Workspaces are private; graphics only cross over when the user explicitly shares copies into another workspace
  const handleSharePresets = (sourceId: string, targetId: string, presetIds: string[]): number => {
    if (sourceId === targetId || presetIds.length === 0) return 0;
    const sourceWs = getStoredWorkspaces().find((w) => w.id === sourceId);
    const sourcePresets = sourceId === activeWorkspaceRef.current?.id ? presets : sourceWs?.data?.presets || [];
    const stamp = Date.now();
    const copies = sourcePresets
      .filter((p) => presetIds.includes(p.id))
      .map((p, i) => ({
        ...JSON.parse(JSON.stringify(p)),
        id: `${p.id}_shared_${stamp}_${i}`,
        name: `${p.name} (shared)`,
        isCustom: true,
        updatedAt: stamp,
      }));
    if (copies.length === 0) return 0;

    if (targetId === activeWorkspaceRef.current?.id) {
      copies.forEach(handleSaveNewPreset);
    } else {
      const all = getStoredWorkspaces().map((w) =>
        w.id === targetId ? { ...w, updatedAt: stamp, data: { ...w.data, presets: [...(w.data?.presets || []), ...copies] } } : w
      );
      saveStoredWorkspaces(all);
    }
    setStoredWorkspaces(getStoredWorkspaces());
    return copies.length;
  };

  const [saveToast, setSaveToast] = useState<{ message: string; sub?: string; visible: boolean } | null>(null);
  const [isSavedRecently, setIsSavedRecently] = useState<boolean>(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveWorkspaceNow = (downloadJson = true) => {
    let wsToSave = activeWorkspace;
    if (!wsToSave) {
      const existing = getStoredWorkspaces();
      if (existing.length > 0) {
        wsToSave = existing[0];
      } else {
        wsToSave = createNewWorkspace('Studio Broadcast Workspace', 'Broadcast production workspace', currentWorkspaceData);
      }
      setActiveWorkspace(wsToSave);
      setActiveWorkspaceId(wsToSave.id);
      setStoredWorkspaces(getStoredWorkspaces());
    }

    persistActiveWorkspace(currentWorkspaceData, wsToSave.id);
    const now = Date.now();
    setLastSavedTimestamp(now);
    setIsSavedRecently(true);

    if (downloadJson) {
      try {
        const wsToExport: UserWorkspace = {
          ...wsToSave,
          data: currentWorkspaceData,
          updatedAt: now,
        };
        exportWorkspaceToFile(wsToExport);
        setSaveToast({
          message: `Workspace Saved & Downloaded: "${wsToSave.name}.json"`,
          sub: 'All designs, templates, rundown, programs, and settings exported to JSON for reuse.',
          visible: true,
        });
      } catch (err: any) {
        setSaveToast({
          message: `Workspace Saved: "${wsToSave.name}"`,
          sub: 'Saved locally, but JSON download encountered an issue.',
          visible: true,
        });
      }
    } else {
      setSaveToast({
        message: `Workspace Saved: "${wsToSave.name}"`,
        sub: 'All graphics, layers, assets, and broadcast settings saved.',
        visible: true,
      });
    }

    setTimeout(() => setIsSavedRecently(false), 2500);
    setTimeout(() => setSaveToast((prev) => (prev ? { ...prev, visible: false } : null)), 3500);
  };

  const handleExitWorkspace = () => {
    if (activeWorkspace?.id) {
      persistActiveWorkspace(currentWorkspaceData, activeWorkspace.id);
      const now = Date.now();
      setLastSavedTimestamp(now);
    }
    setStoredWorkspaces(getStoredWorkspaces());
    setIsWelcomeScreenVisible(true);
    setSaveToast({
      message: `Workspace Saved & Exited`,
      sub: `Returned to Welcome Screen. Choose a workspace or create a new one.`,
      visible: true,
    });
    setTimeout(() => setSaveToast((prev) => (prev ? { ...prev, visible: false } : null)), 3500);
  };

  // Keyboard shortcut: Ctrl+S / Cmd+S to save workspace immediately
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveWorkspaceNow();
      } else if (e.key === 'F1') {
        e.preventDefault();
        setCurrentView('playout');
      } else if (e.key === 'F2') {
        e.preventDefault();
        setCurrentView('designer');
      } else if (e.key === 'F3') {
        e.preventDefault();
        setCurrentView('templates');
      } else if (e.key === 'F4') {
        e.preventDefault();
        setCurrentView('data');
      } else if (e.key === 'F5') {
        e.preventDefault();
        setCurrentView('output');
      } else if (e.key === 'Escape') {
        const target = e.target as HTMLElement | null;
        if (!target || (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA' && target.tagName !== 'SELECT')) {
          handleClearAll();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentWorkspaceData, activeWorkspace]);

  const handleSaveAsWorkspace = () => {
    if (!activeWorkspace) {
      setIsWelcomeScreenVisible(true);
      return;
    }
    const newName = window.prompt('Enter new workspace name:', `${activeWorkspace.name} (Copy)`);
    if (!newName || !newName.trim()) return;
    const source = { ...activeWorkspace, data: currentWorkspaceData, updatedAt: Date.now() };
    const clone = duplicateWorkspace(source, newName.trim());
    const all = getStoredWorkspaces();
    const updated = [clone, ...all.filter((w) => w.id !== clone.id)];
    saveStoredWorkspaces(updated);
    setActiveWorkspaceId(clone.id);
    setStoredWorkspaces(updated);
    handleLoadWorkspace(clone);
    setSaveToast({
      message: `Saved As: "${clone.name}"`,
      sub: 'New independent workspace created and activated.',
      visible: true,
    });
    setTimeout(() => setSaveToast((prev) => (prev ? { ...prev, visible: false } : null)), 3500);
  };

  const handleNewWorkspace = () => {
    const newName = window.prompt('Enter new workspace name (e.g. Breaking News Live):');
    if (!newName || !newName.trim()) return;
    const newWs = createNewWorkspace(newName.trim(), 'Custom user workspace', currentWorkspaceData);
    const all = getStoredWorkspaces();
    const updated = [newWs, ...all];
    saveStoredWorkspaces(updated);
    setActiveWorkspaceId(newWs.id);
    setStoredWorkspaces(updated);
    handleLoadWorkspace(newWs);
    setSaveToast({
      message: `Created Workspace: "${newWs.name}"`,
      sub: 'New workspace ready for broadcast graphics.',
      visible: true,
    });
    setTimeout(() => setSaveToast((prev) => (prev ? { ...prev, visible: false } : null)), 3500);
  };

  const handleExportActiveWorkspace = () => {
    if (!activeWorkspace) {
      setSaveToast({
        message: 'No Workspace Selected',
        sub: 'Please select or create a workspace first before exporting.',
        visible: true,
      });
      setTimeout(() => setSaveToast((prev) => (prev ? { ...prev, visible: false } : null)), 3500);
      return;
    }
    try {
      const wsToExport = {
        ...activeWorkspace,
        data: currentWorkspaceData,
        updatedAt: Date.now(),
      };
      exportWorkspaceToFile(wsToExport);
      setSaveToast({
        message: `Exported: "${activeWorkspace.name}"`,
        sub: 'Self-contained JSON archive downloaded with all assets and presets.',
        visible: true,
      });
      setTimeout(() => setSaveToast((prev) => (prev ? { ...prev, visible: false } : null)), 3500);
    } catch (err: any) {
      setSaveToast({
        message: 'Export Failed',
        sub: err?.message || 'Unknown error occurred during export.',
        visible: true,
      });
      setTimeout(() => setSaveToast((prev) => (prev ? { ...prev, visible: false } : null)), 4000);
    }
  };

  const handleTriggerImportFile = () => {
    if (importInputRef.current) {
      importInputRef.current.click();
    }
  };

  const handleImportFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        let parsed: any;
        try {
          parsed = JSON.parse(text);
        } catch (jsonErr: any) {
          throw new Error(`Corrupted JSON file: ${jsonErr.message}`);
        }

        const validation = validateWorkspaceJSON(parsed);
        if (!validation.valid || !validation.workspace) {
          throw new Error(validation.error || 'Invalid workspace structure.');
        }

        const importedWs = validation.workspace;
        const all = getStoredWorkspaces();
        const updated = [importedWs, ...all.filter((w) => w.id !== importedWs.id)];
        saveStoredWorkspaces(updated);
        setActiveWorkspaceId(importedWs.id);
        setStoredWorkspaces(updated);
        handleLoadWorkspace(importedWs, false);
        setIsWelcomeScreenVisible(false);
        setSaveToast({
          message: `Imported: "${importedWs.name}"`,
          sub: `Successfully restored workspace version ${importedWs.version || '1.0'}.`,
          visible: true,
        });
        setTimeout(() => setSaveToast((prev) => (prev ? { ...prev, visible: false } : null)), 3500);
      } catch (err: any) {
        setSaveToast({
          message: 'Workspace Import Failed',
          sub: err?.message || 'Unknown error. Please check the JSON format.',
          visible: true,
        });
        setTimeout(() => setSaveToast((prev) => (prev ? { ...prev, visible: false } : null)), 4000);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleRenameActiveWorkspace = () => {
    if (!activeWorkspace) return;
    const newName = window.prompt('Rename current workspace to:', activeWorkspace.name);
    if (!newName || !newName.trim()) return;
    const updated = renameWorkspace(activeWorkspace.id, newName.trim(), activeWorkspace.description);
    if (updated) {
      setActiveWorkspace(updated);
      setStoredWorkspaces(getStoredWorkspaces());
      setSaveToast({
        message: `Renamed to: "${updated.name}"`,
        sub: 'Workspace title updated successfully.',
        visible: true,
      });
      setTimeout(() => setSaveToast((prev) => (prev ? { ...prev, visible: false } : null)), 3500);
    }
  };

  const handleDeleteActiveWorkspace = () => {
    if (!activeWorkspace) return;

    isSwitchingWorkspaceRef.current = true;
    const deletedName = activeWorkspace.name;
    const res = deleteWorkspace(activeWorkspace.id);
    const fresh = res.remaining;
    setStoredWorkspaces(fresh);
    if (fresh.length > 0) {
      const nextWs = fresh[0];
      handleLoadWorkspace(nextWs, false);
      setSaveToast({
        message: `Deleted: "${deletedName}"`,
        sub: res.resetToFresh ? 'Created clean default workspace.' : `Switched to "${nextWs.name}".`,
        visible: true,
      });
      setTimeout(() => setSaveToast((prev) => (prev ? { ...prev, visible: false } : null)), 3500);
    } else {
      setActiveWorkspace(null);
      setIsWelcomeScreenVisible(true);
      setSaveToast({
        message: `Deleted: "${deletedName}"`,
        sub: 'All workspaces removed. Starting afresh.',
        visible: true,
      });
      setTimeout(() => setSaveToast((prev) => (prev ? { ...prev, visible: false } : null)), 3500);
    }
  };

  const [wsConnected, setWsConnected] = useState<boolean>(true);

  // Monitor socket connection status
  useEffect(() => {
    const checkStatus = () => {
      setWsConnected(broadcastClient.getStatus());
    };
    const interval = setInterval(checkStatus, 3000);
    return () => clearInterval(interval);
  }, []);

  // Save active on-air items & rundown to localStorage for seamless cross-tab / window pickup
  useEffect(() => {
    // After a studio reload nothing is on air, so wipe any stale output state once
    broadcastClient.send({ type: 'CLEAR_ALL', timestamp: Date.now(), payload: {} });
    try {
      localStorage.removeItem('webcg_active_onair');
    } catch (e) {}
  }, []);

  useEffect(() => {
    try {
      const onAir = rundown.filter((i) => i.state === 'ON_AIR' || i.state === 'TAKING_IN');
      localStorage.setItem('webcg_active_onair', JSON.stringify(onAir));
      localStorage.setItem('webcg_rundown', JSON.stringify(rundown));
    } catch (e) {}
  }, [rundown]);

  // Global Match Clock Loop (runs continuously, syncing to live on-air scorebugs)
  useEffect(() => {
    if (!scoreboard.clockRunning) return;

    const interval = setInterval(() => {
      setScoreboard((prev) => {
        const nextSeconds =
          prev.clockDirection === 'down'
            ? Math.max(0, prev.clockSeconds - 1)
            : prev.clockSeconds + 1;
        const minutes = Math.floor(nextSeconds / 60);
        const seconds = nextSeconds % 60;
        const clockFormatted = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        return {
          ...prev,
          clockSeconds: nextSeconds,
          clockRunning: prev.clockDirection === 'down' && nextSeconds === 0 ? false : prev.clockRunning,
          period: clockFormatted,
        };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [scoreboard.clockRunning, scoreboard.clockDirection]);

  useEffect(() => {
    try {
      localStorage.setItem('webcg_football_scoreboard_output', JSON.stringify(scoreboard));
    } catch {}
  }, [scoreboard]);

  // Sync Scoreboard (clock and score changes) to on-air Scorebugs in real-time
  useEffect(() => {
    const hasLiveScorebug = rundown.some(
      (i) =>
        (i.graphic.category === 'scorebug' || i.graphic.id === 'preset_live_football_lower_third') &&
        (i.state === 'ON_AIR' || i.state === 'TAKING_IN')
    );
    const hasGeneratedScoreGraphic = rundown.some((i) => i.graphic.id === 'preset_live_football_lower_third');
    if (!hasLiveScorebug && !hasGeneratedScoreGraphic) return;

    const minutes = Math.floor(scoreboard.clockSeconds / 60);
    const seconds = scoreboard.clockSeconds % 60;
    const clockFormatted = `${minutes}:${seconds.toString().padStart(2, '0')}`;

    const showAdd = Boolean(scoreboard.stoppageTimeActive && scoreboard.additionalTime);
    const addText = showAdd ? (scoreboard.additionalTime || "+4'") : '';

    const newOverrides = {
      competition: (scoreboard as any).competition || 'PREMIER LEAGUE',
      home_team: scoreboard.homeTeam.name || scoreboard.homeTeam.shortName,
      homeTeam: scoreboard.homeTeam.shortName,
      home_short: scoreboard.homeTeam.shortName,
      home_score: String(scoreboard.homeTeam.score),
      homeScore: String(scoreboard.homeTeam.score),
      home_color: scoreboard.homeTeam.color || '#DC0505',
      away_team: scoreboard.awayTeam.name || scoreboard.awayTeam.shortName,
      awayTeam: scoreboard.awayTeam.shortName,
      away_short: scoreboard.awayTeam.shortName,
      away_score: String(scoreboard.awayTeam.score),
      awayScore: String(scoreboard.awayTeam.score),
      away_color: scoreboard.awayTeam.color || '#0055FF',
      home_accent: scoreboard.footballStyle?.homeAccent || '#e10600',
      away_accent: scoreboard.footballStyle?.awayAccent || '#123b85',
      bar_color: scoreboard.footballStyle?.barColor || '#101214',
      commentary_color: scoreboard.footballStyle?.commentaryColor || '#60666d',
      text_color: scoreboard.footballStyle?.textColor || '#ffffff',
      score_display: `${scoreboard.homeTeam.score} - ${scoreboard.awayTeam.score}`,
      home_logo: scoreboard.homeLogo || '',
      away_logo: scoreboard.awayLogo || '',
      commentator: scoreboard.commentator || '',
      match_state: scoreboard.matchState || 'KICKOFF',
      timer_color: scoreboard.footballStyle?.primaryColor || '#e10600',
      match_clock: clockFormatted,
      period: clockFormatted,
      added_time: addText,
      stoppage_time: addText,
      additionalTime: addText,
      show_added_time: showAdd ? 'true' : 'false',
    };
    const canonicalFootballGraphic = createFootballScoreGraphic(scoreboard);

    setRundown((prev) =>
      prev.map((i) => {
        const isGeneratedScoreGraphic = i.graphic.id === 'preset_live_football_lower_third';
        const isLiveScorebug = hasLiveScorebug && i.graphic.category === 'scorebug';
        if (isGeneratedScoreGraphic || isLiveScorebug) {
          const needsFootballLayoutMigration = isGeneratedScoreGraphic && i.graphic.dataBindings.layout_version !== '4';
          const boundLayers = i.graphic.layers.map((l) => {
            if (l.id === 'layer_sb_add_time_bg') {
              return { ...l, visible: showAdd, opacity: showAdd ? 1 : 0 };
            }
            if (l.id === 'layer_sb_add_time_text') {
              return { ...l, visible: showAdd, opacity: showAdd ? 1 : 0, text: addText };
            }
            const k = l.dataFieldKey;
            if (k && newOverrides[k as keyof typeof newOverrides] !== undefined) {
              if (l.type === 'image' && (k === 'home_logo' || k === 'away_logo')) {
                const imageUrl = String(newOverrides[k as keyof typeof newOverrides]);
                return { ...l, imageUrl: imageUrl || undefined, visible: Boolean(imageUrl) };
              }
              if (l.type === 'rectangle' && ['home_color', 'away_color', 'home_accent', 'away_accent', 'timer_color', 'bar_color', 'commentary_color'].includes(k)) {
                return { ...l, backgroundColor: String(newOverrides[k as keyof typeof newOverrides]) };
              }
              if (l.id === 'live_score_home_short') {
                return { ...l, opacity: scoreboard.homeLogo ? 0 : 1 };
              }
              if (l.id === 'live_score_away_short') {
                return { ...l, opacity: scoreboard.awayLogo ? 0 : 1 };
              }
              if (l.type === 'text' && l.id !== 'live_score_score') {
                return {
                  ...l,
                  text: String(newOverrides[k as keyof typeof newOverrides]),
                  textColor: l.id.endsWith('_short') ? '#17212b' : String(newOverrides.text_color),
                };
              }
              return { ...l, text: String(newOverrides[k as keyof typeof newOverrides]) };
            }
            return l;
          });
          const updatedLayers = needsFootballLayoutMigration ? canonicalFootballGraphic.layers : boundLayers;
          return {
            ...i,
            overrideData: { ...i.overrideData, ...newOverrides },
            graphic: {
              ...i.graphic,
              dataBindings: {
                ...(needsFootballLayoutMigration ? canonicalFootballGraphic.dataBindings : i.graphic.dataBindings),
                ...newOverrides,
                ...(isGeneratedScoreGraphic ? { layout_version: '4' } : {}),
              },
              layers: updatedLayers,
            },
          };
        }
        return i;
      })
    );

    setPresets((prev) => {
      const existingGraphic = prev.find((graphic) => graphic.id === 'preset_live_football_lower_third');
      if (!existingGraphic || existingGraphic.dataBindings.layout_version === '4') {
        return prev;
      }
      return prev.map((graphic) => graphic.id === existingGraphic.id ? canonicalFootballGraphic : graphic);
    });

    if (hasLiveScorebug) {
      broadcastClient.send({
        type: 'UPDATE_SCOREBOARD',
        timestamp: Date.now(),
        payload: newOverrides,
      });
    }
  }, [
    scoreboard.clockSeconds,
    scoreboard.homeTeam.score,
    scoreboard.awayTeam.score,
    scoreboard.homeTeam.name,
    scoreboard.homeTeam.shortName,
    scoreboard.homeTeam.color,
    scoreboard.awayTeam.name,
    scoreboard.awayTeam.shortName,
    scoreboard.awayTeam.color,
    scoreboard.homeLogo,
    scoreboard.awayLogo,
    scoreboard.commentator,
    scoreboard.matchState,
    scoreboard.footballStyle,
    scoreboard.stoppageTimeActive,
    scoreboard.additionalTime,
  ]);

  const computerTimezone = useMemo(() => {
    return UGANDA_TZ_LABEL;
  }, []);

  const [currentTimeFormatted, setCurrentTimeFormatted] = useState<string>(() => {
    return formatComputerTime(new Date());
  });

  const lastComputerTimeRef = useRef<string>('');

  // Automatically update when minute flips, strictly matching current computer time
  // Strict 12-hour format: HH:MM AM/PM (e.g. "01:55 AM"), stable, no flicker, no second-by-second re-renders
  useEffect(() => {
    const updateTime = () => {
      try {
        const now = new Date();
        const computerTimeStr = formatComputerTime(now); // e.g. "01:55 AM"

        // Only update if the minute string has actually changed!
        if (computerTimeStr === lastComputerTimeRef.current) {
          return;
        }
        lastComputerTimeRef.current = computerTimeStr;
        setCurrentTimeFormatted(computerTimeStr);

        // Sync to any active or queued ticker/crawl on air
        setRundown((prev) => {
          let hasTicker = false;
          const updated = prev.map((item) => {
            if (item.graphic.category === 'ticker' || item.graphic.category === 'ticker_flipper') {
              hasTicker = true;
              const updatedLayers = item.graphic.layers.map((l) => {
                if (
                  l.dataFieldKey === 'timestamp' ||
                  l.dataFieldKey === 'clockTime' ||
                  l.dataFieldKey === 'cityTime' ||
                  l.id === 'layer_ticker_time' ||
                  l.id.includes('clock') ||
                  (l.name && l.name.toLowerCase().includes('clock'))
                ) {
                  return {
                    ...l,
                    text: computerTimeStr,
                  };
                }
                return l;
              });

              return {
                ...item,
                overrideData: {
                  ...item.overrideData,
                  timestamp: computerTimeStr,
                  clockTime: computerTimeStr,
                  cityTime: computerTimeStr,
                },
                graphic: {
                  ...item.graphic,
                  dataBindings: {
                    ...item.graphic.dataBindings,
                    timestamp: computerTimeStr,
                    clockTime: computerTimeStr,
                    cityTime: computerTimeStr,
                  },
                  layers: updatedLayers,
                },
              };
            }

            return item;
          });
          return hasTicker ? updated : prev;
        });

        // Broadcast to external OBS overlays in real time
        broadcastClient.send({
          type: 'UPDATE_SCOREBOARD',
          timestamp: Date.now(),
          payload: {
            cityName: '',
            timestamp: computerTimeStr,
            cityTime: computerTimeStr,
          },
        });
      } catch (err) {
        console.error('Computer time update error', err);
      }
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Reply to output windows or OBS browser sources requesting full broadcast state
  useEffect(() => {
    const unsubscribe = broadcastClient.subscribe((msg) => {
      if (msg.type === 'REQUEST_FULL_STATE') {
        // Only graphics actually taken on air are sent; nothing on air means a blank output
        const onAir = rundown.filter((i) => i.state === 'ON_AIR' || i.state === 'TAKING_IN');
        broadcastClient.send({
          type: 'FULL_STATE_SYNC',
          timestamp: Date.now(),
          payload: {
            rundown,
            onAirItems: onAir,
            outputConfig,
            presets,
          },
        });
      }
    });
    return () => unsubscribe();
  }, [rundown, outputConfig, presets]);

  // Handler for output config updates
  const handleUpdateOutputConfig = (cfg: Partial<OutputConfig>) => {
    setOutputConfig((prev) => {
      const updated = { ...prev, ...cfg };
      try {
        localStorage.setItem('webcg_output_config', JSON.stringify(updated));
      } catch (e) {}
      broadcastClient.send({
        type: 'UPDATE_OUTPUT_CONFIG',
        timestamp: Date.now(),
        payload: updated,
      });
      return updated;
    });
  };

  // If in dedicated OBS overlay mode, render ONLY the overlay canvas
  if (isOverlayMode) {
    return <OverlayView />;
  }

  if (isFootballScoreOutputMode) {
    return <FootballScoreOutput initialScoreboard={scoreboard} />;
  }

  // Broadcast Actions
  const handleTakeIn = (item: RundownItem) => {
    const targetLayer = item.layer ?? item.channel ?? 1;

    // 1. Replace any other graphic currently live on the same Channel/Layer, and set this item to TAKING_IN
    setRundown((prev) =>
      prev.map((i) => {
        if (i.id === item.id) {
          return { ...item, state: 'TAKING_IN', channel: targetLayer as any, layer: targetLayer };
        }
        const iLayer = i.layer ?? i.channel ?? 1;
        if (iLayer === targetLayer && (i.state === 'ON_AIR' || i.state === 'TAKING_IN')) {
          broadcastClient.send({
            type: 'CUT_OUT',
            timestamp: Date.now(),
            payload: { id: i.id, graphicId: i.graphic.id },
          });
          return { ...i, state: 'OFF_AIR' };
        }
        return i;
      })
    );

    broadcastClient.send({
      type: 'TAKE_IN',
      timestamp: Date.now(),
      payload: {
        id: item.id,
        graphicId: item.graphic.id,
        graphic: { ...item.graphic, channel: targetLayer as any, layer: targetLayer },
        title: item.title,
        channel: targetLayer,
        overrideData: item.overrideData,
      },
    });

    // 2. Transition to ON_AIR after entrance animation completes
    const duration =
      ((item.graphic.animation?.inDuration || 0.6) + (item.graphic.animation?.inDelay || 0)) * 1000;
    setTimeout(() => {
      setRundown((prev) =>
        prev.map((i) => (i.id === item.id && i.state === 'TAKING_IN' ? { ...i, state: 'ON_AIR' } : i))
      );
    }, Math.max(duration, 300));
  };

  const handleTakeOut = (item: RundownItem) => {
    // 1. Set state to TAKING_OUT so exit animation runs on Program Output canvas
    setRundown((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, state: 'TAKING_OUT' } : i))
    );
    broadcastClient.send({
      type: 'TAKE_OUT',
      timestamp: Date.now(),
      payload: { id: item.id, graphicId: item.graphic.id },
    });

    // 2. Transition to OFF_AIR once exit completes
    const duration = (item.graphic.animation?.outDuration || 0.45) * 1000;
    setTimeout(() => {
      setRundown((prev) =>
        prev.map((i) => (i.id === item.id && i.state === 'TAKING_OUT' ? { ...i, state: 'OFF_AIR' } : i))
      );
    }, Math.max(duration, 300));
  };

  const handleCutOut = (item: RundownItem) => {
    setRundown((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, state: 'OFF_AIR' } : i))
    );
    broadcastClient.send({
      type: 'CUT_OUT',
      timestamp: Date.now(),
      payload: { id: item.id, graphicId: item.graphic.id },
    });
  };

  const handleClearAll = () => {
    setRundown((prev) =>
      prev.map((i) =>
        i.state === 'ON_AIR' || i.state === 'TAKING_IN' ? { ...i, state: 'TAKING_OUT' } : i
      )
    );
    broadcastClient.send({
      type: 'CLEAR_ALL',
      timestamp: Date.now(),
    });
    setTimeout(() => {
      setRundown((prev) => prev.map((i) => ({ ...i, state: 'OFF_AIR' })));
    }, 500);
  };

  const handleUpdateRundownItemData = (id: string, key: string, value: string) => {
    setRundown((prev) =>
      prev.map((i) => {
        if (i.id === id) {
          const isMediaOverride = i.graphic.layers.some(
            (layer) =>
              layer.id === key &&
              ((layer.type === 'image' && value.startsWith('data:image/')) ||
                (layer.type === 'video' && value.startsWith('data:video/')))
          );
          const updatedLayers = i.graphic.layers.map((l) => {
            if (isMediaOverride && l.id === key) return l;
            const isMatch =
              l.id === key ||
              l.dataFieldKey === key ||
              (l.name && l.name.toLowerCase() === key.toLowerCase()) ||
              (key === 'title' && (l.id === 'layer_title' || l.dataFieldKey === 'title' || (l.name && l.name.toLowerCase().includes('title')))) ||
              (key === 'subtitle' && (l.id === 'layer_subtitle' || l.dataFieldKey === 'subtitle' || (l.name && l.name.toLowerCase().includes('subtitle')))) ||
              (key === 'headline' && (l.id === 'layer_ticker_headline' || l.type === 'ticker_text' || l.dataFieldKey === 'headline')) ||
              ((key === 'breakingLabel' || key === 'tickerTitle' || key === 'badgeLabel') &&
                (l.id === 'layer_ticker_badge_text' || l.dataFieldKey === 'breakingLabel' || l.dataFieldKey === 'tickerTitle'));

            if (isMatch) {
              if (l.type === 'image' || key.startsWith('img_') || (typeof value === 'string' && (value.startsWith('data:image') || value.startsWith('http') || value.startsWith('/')))) {
                return { ...l, imageUrl: value };
              }
              return { ...l, text: value };
            }
            return l;
          });

          const updatedTitle = key === 'title' ? value : i.title;

          const updatedGraphic: GraphicItem = {
            ...i.graphic,
            name: key === 'title' ? value : i.graphic.name,
            dataBindings: isMediaOverride
              ? i.graphic.dataBindings
              : { ...i.graphic.dataBindings, [key]: value },
            layers: updatedLayers,
          };

          return {
            ...i,
            title: updatedTitle,
            overrideData: { ...i.overrideData, [key]: value },
            graphic: updatedGraphic,
          };
        }
        return i;
      })
    );
    broadcastClient.send({
      type: 'UPDATE_DATA',
      timestamp: Date.now(),
      payload: { id, key, value },
    });
  };

  const footballScoreHistoryRef = useRef(new Map<string, Map<string, { home: number; away: number }>>());
  const footballScorePullsInFlightRef = useRef(new Set<string>());
  const footballLBarFixturesRef = useRef(new Map<string, EuropeanFootballFixture[]>());
  const footballLBarPageIndexRef = useRef(new Map<string, number>());
  const footballLBarNewsPullsInFlightRef = useRef(new Set<string>());
  const footballLBarNewsStoriesRef = useRef(new Map<string, string[]>());

  const pullLiveFootballTickerScores = async (itemId: string, selectedCompetitionIdsOverride?: string[]) => {
    if (footballScorePullsInFlightRef.current.has(itemId)) return;
    footballScorePullsInFlightRef.current.add(itemId);
    try {
      const rundownItem = rundown.find((item) => item.id === itemId);
      const selectedRaw = rundownItem?.overrideData.scoreFeedSelectedLeagues ?? rundownItem?.graphic.dataBindings.scoreFeedSelectedLeagues;
      let selectedCompetitionIds: string[] | undefined = selectedCompetitionIdsOverride;
      if (selectedCompetitionIds === undefined && selectedRaw !== undefined) {
        try {
          const parsed = JSON.parse(selectedRaw);
          selectedCompetitionIds = Array.isArray(parsed) ? parsed.map(String) : [];
        } catch {
          selectedCompetitionIds = [];
        }
      }

      const query = new URLSearchParams();
      if (selectedCompetitionIds !== undefined) {
        query.set('competitionIds', selectedCompetitionIds.join(','));
      }
      const queryString = query.toString();
      const response = await fetch(`/api/sports/top-five-europe/fixtures${queryString ? `?${queryString}` : ''}`, { cache: 'no-store' });
      const feed = await response.json() as EuropeanFootballFeedResponse;
      if (!response.ok || !feed.success) throw new Error(feed.error || 'Could not load European football fixtures.');

      const fixtures = feed.fixtures;
      const stories = formatEuropeanFootballTickerStories(fixtures);
      const previousScores = footballScoreHistoryRef.current.get(itemId) || new Map();
      const scoreChanges = fixtures.flatMap((fixture) => {
        const previous = previousScores.get(fixture.id);
        if (!previous) return [];
        if (fixture.homeTeam.score <= previous.home && fixture.awayTeam.score <= previous.away) return [];
        return [{ fixture, previous }];
      });
      footballScoreHistoryRef.current.set(itemId, new Map(fixtures.map((fixture) => [
        fixture.id,
        { home: fixture.homeTeam.score, away: fixture.awayTeam.score },
      ])));
      const goalEvents = scoreChanges.map(({ fixture }) =>
        `GOAL: ${formatFootballCompetitionName(fixture.leagueName, fixture.country)} | ${fixture.homeTeam.name} ${fixture.homeTeam.score}-${fixture.awayTeam.score} ${fixture.awayTeam.name}`
      );
      const pulledAt = Date.now();
      const existingGoalAlertUntil = Number(rundownItem?.overrideData.goalAlertUntil || rundownItem?.graphic.dataBindings.goalAlertUntil || 0);
      const goalAlertText = goalEvents.length > 0
        ? goalEvents.join('  //  ')
        : existingGoalAlertUntil > pulledAt
          ? rundownItem?.overrideData.goalAlertText || rundownItem?.graphic.dataBindings.goalAlertText || ''
          : '';
      const goalAlertStartedAt = goalEvents.length > 0
        ? pulledAt
        : existingGoalAlertUntil > pulledAt
          ? Number(rundownItem?.overrideData.goalAlertStartedAt || rundownItem?.graphic.dataBindings.goalAlertStartedAt || pulledAt)
          : 0;
      const goalAlertUntil = goalEvents.length > 0
        ? pulledAt + 10_000
        : existingGoalAlertUntil > pulledAt
          ? existingGoalAlertUntil
          : 0;
      if (rundownItem?.graphic.id === 'preset_live_europe_football_scores_ticker') {
        handleUpdateRundownItemData(itemId, 'headline', stories);
        handleUpdateRundownItemData(itemId, 'tickerStories', stories);
      }
      const feedMetadata = {
        scoreFeedSource: feed.source,
        scoreFeedUpdatedAt: String(pulledAt),
        scoreFeedError: fixtures.length === 0
          ? selectedCompetitionIds === undefined
            ? 'No live, recent results, or upcoming fixtures were returned in this feed window.'
            : 'No live scores, results, or fixtures were returned for the selected competitions.'
          : '',
        scoreFeedLiveCount: String(fixtures.filter((fixture) => fixture.status === 'LIVE').length),
        scoreFeedResultCount: String(fixtures.filter((fixture) => fixture.status === 'FT').length),
        scoreFeedUpcomingCount: String(fixtures.filter((fixture) => fixture.status === 'UPCOMING').length),
        scoreFeedLeagueSources: JSON.stringify(feed.leagues),
        goalAlertText,
        goalAlertStartedAt: String(goalAlertStartedAt),
        goalAlertUntil: String(goalAlertUntil),
      };
      const lbarFeedData = rundownItem?.graphic.id === FOOTBALL_FIXTURES_LBAR_ID
        ? buildFootballLBarFeedData(fixtures, footballLBarPageIndexRef.current.get(itemId) || 0)
        : undefined;
      const lbarUpdates = lbarFeedData?.updates || {};
      if (rundownItem?.graphic.id === FOOTBALL_FIXTURES_LBAR_ID) {
        footballLBarFixturesRef.current.set(itemId, fixtures);
        footballLBarPageIndexRef.current.set(itemId, lbarFeedData?.pageIndex || 0);
        lbarUpdates.sportsNewsTicker = buildFootballLBarTickerStories(
          footballLBarNewsStoriesRef.current.get(itemId) || []
        );
        lbarUpdates.headline = lbarUpdates.sportsNewsTicker;
        lbarUpdates.tickerStories = lbarUpdates.sportsNewsTicker;
      }
      setRundown((previous) => previous.map((item) => item.id === itemId
        ? {
            ...item,
            overrideData: { ...item.overrideData, ...feedMetadata, ...lbarUpdates },
            graphic: { ...item.graphic, dataBindings: { ...item.graphic.dataBindings, ...feedMetadata, ...lbarUpdates } },
            updatedAt: pulledAt,
          }
        : item));
      for (const [key, value] of Object.entries(lbarUpdates)) {
        broadcastClient.send({
          type: 'UPDATE_DATA',
          timestamp: pulledAt,
          payload: { id: itemId, key, value },
        });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not load European football fixtures.';
      setRundown((previous) => previous.map((item) => item.id === itemId
        ? {
            ...item,
            overrideData: { ...item.overrideData, scoreFeedError: message },
            graphic: { ...item.graphic, dataBindings: { ...item.graphic.dataBindings, scoreFeedError: message } },
          }
        : item));
    } finally {
      footballScorePullsInFlightRef.current.delete(itemId);
    }
  };

  const pullLiveFootballTickerScoresRef = useRef(pullLiveFootballTickerScores);
  pullLiveFootballTickerScoresRef.current = pullLiveFootballTickerScores;
  const pullFootballLBarSportsNews = async (itemId: string) => {
    if (footballLBarNewsPullsInFlightRef.current.has(itemId)) return;
    footballLBarNewsPullsInFlightRef.current.add(itemId);
    try {
      const response = await fetch('/api/news/all-stories?count=50&category=sports', { cache: 'no-store' });
      const result = await response.json() as {
        success?: boolean;
        error?: string;
        sources?: Array<{
          name?: string;
          category?: string;
          status?: string;
          headlines?: string[];
          latestHeadlines?: string[];
        }>;
      };
      if (!response.ok || !result.success || !Array.isArray(result.sources)) {
        throw new Error(result.error || 'Could not load the latest sports news.');
      }

      const sourceStories = result.sources
        .filter((source) => source.status === 'live_internet' || source.status === 'offline_cache')
        .map((source) => ({
          name: (source.name || 'SPORTS NEWS').toUpperCase(),
          headlines: (Array.isArray(source.latestHeadlines) ? source.latestHeadlines : [])
            .map((headline) => headline.trim())
            .filter((headline) => headline.length > 18),
        }))
        .filter((source) => source.headlines.length > 0);
      const headlines: string[] = [];
      const seenHeadlines = new Set<string>();
      for (let index = 0; index < 50; index += 1) {
        for (const source of sourceStories) {
          const headline = source.headlines[index];
          if (!headline) continue;
          const normalizedHeadline = headline.replace(/\s+/g, ' ').toLocaleLowerCase();
          if (seenHeadlines.has(normalizedHeadline)) continue;
          seenHeadlines.add(normalizedHeadline);
          headlines.push(`[${source.name}] ${headline}`);
          if (headlines.length === 50) break;
        }
        if (headlines.length === 50) break;
      }
      if (headlines.length === 0) {
        throw new Error('No current or cached football headlines were returned by the selected news sources.');
      }
      footballLBarNewsStoriesRef.current.set(itemId, headlines);

      const tickerStories = buildFootballLBarTickerStories(headlines);
      const newsUpdates: Record<string, string> = {
        sportsNewsTicker: tickerStories,
        headline: tickerStories,
        tickerStories,
        sportsNewsUpdatedAt: String(Date.now()),
        sportsNewsError: '',
      };
      setRundown((previous) => previous.map((item) => item.id === itemId
        ? {
            ...item,
            overrideData: { ...item.overrideData, ...newsUpdates },
            graphic: { ...item.graphic, dataBindings: { ...item.graphic.dataBindings, ...newsUpdates } },
            updatedAt: Date.now(),
          }
        : item));
      for (const [key, value] of Object.entries(newsUpdates)) {
        broadcastClient.send({
          type: 'UPDATE_DATA',
          timestamp: Date.now(),
          payload: { id: itemId, key, value },
        });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not load the latest sports news.';
      console.error(`[Football L-bar] ${message}`, error);
      const errorUpdate = { sportsNewsError: message };
      setRundown((previous) => previous.map((item) => item.id === itemId
        ? {
            ...item,
            overrideData: { ...item.overrideData, ...errorUpdate },
            graphic: { ...item.graphic, dataBindings: { ...item.graphic.dataBindings, ...errorUpdate } },
          }
        : item));
    } finally {
      footballLBarNewsPullsInFlightRef.current.delete(itemId);
    }
  };
  const pullFootballLBarSportsNewsRef = useRef(pullFootballLBarSportsNews);
  pullFootballLBarSportsNewsRef.current = pullFootballLBarSportsNews;
  const scoreFeedPollingKey = rundown
    .filter((item) => item.graphic.id === 'preset_live_europe_football_scores_ticker' || item.graphic.id === FOOTBALL_FIXTURES_LBAR_ID)
    .map((item) => `${item.id}:${item.overrideData.scoreFeedAutoRefresh ?? item.graphic.dataBindings.scoreFeedAutoRefresh ?? 'true'}:${item.overrideData.scoreFeedLiveCount ?? item.graphic.dataBindings.scoreFeedLiveCount ?? '0'}`)
    .join('|');
  const previousScoreFeedIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const scoreFeedItems = rundown.filter((item) =>
      item.graphic.id === 'preset_live_europe_football_scores_ticker' || item.graphic.id === FOOTBALL_FIXTURES_LBAR_ID
    );
    const currentIds = new Set(scoreFeedItems.map((item) => item.id));
    for (const item of scoreFeedItems) {
      if (!previousScoreFeedIdsRef.current.has(item.id)) {
        void pullLiveFootballTickerScoresRef.current(item.id);
      }
    }
    previousScoreFeedIdsRef.current = currentIds;

    const timers = scoreFeedItems
      .filter((item) => (item.overrideData.scoreFeedAutoRefresh ?? item.graphic.dataBindings.scoreFeedAutoRefresh) !== 'false')
      .map((item) => {
        const liveCount = Number(item.overrideData.scoreFeedLiveCount ?? item.graphic.dataBindings.scoreFeedLiveCount) || 0;
        const interval = liveCount > 0 ? 1_000 : 60_000;
        return window.setInterval(() => void pullLiveFootballTickerScoresRef.current(item.id), interval);
      });
    return () => timers.forEach((timer) => window.clearInterval(timer));
  }, [scoreFeedPollingKey]);

  const footballLBarNewsKey = rundown
    .filter((item) => item.graphic.id === FOOTBALL_FIXTURES_LBAR_ID)
    .map((item) => item.id)
    .join('|');

  useEffect(() => {
    const itemIds = footballLBarNewsKey ? footballLBarNewsKey.split('|') : [];
    itemIds.forEach((itemId) => void pullFootballLBarSportsNewsRef.current(itemId));
    const timer = itemIds.length > 0
      ? window.setInterval(() => {
          itemIds.forEach((itemId) => void pullFootballLBarSportsNewsRef.current(itemId));
        }, 10 * 60_000)
      : undefined;
    return () => {
      if (timer !== undefined) window.clearInterval(timer);
    };
  }, [footballLBarNewsKey]);

  const footballLBarRotationKey = rundown
    .filter((item) => item.graphic.id === FOOTBALL_FIXTURES_LBAR_ID)
    .map((item) => item.id)
    .join('|');

  useEffect(() => {
    const itemIds = footballLBarRotationKey ? footballLBarRotationKey.split('|') : [];
    const activeIds = new Set(itemIds);
    for (const itemId of footballLBarFixturesRef.current.keys()) {
      if (!activeIds.has(itemId)) {
        footballLBarFixturesRef.current.delete(itemId);
        footballLBarPageIndexRef.current.delete(itemId);
      }
    }
    if (itemIds.length === 0) return;

    const timer = window.setInterval(() => {
      const rotatedAt = Date.now();
      for (const itemId of itemIds) {
        const fixtures = footballLBarFixturesRef.current.get(itemId);
        if (!fixtures) continue;
        const current = buildFootballLBarFeedData(
          fixtures,
          footballLBarPageIndexRef.current.get(itemId) || 0
        );
        if (current.pageCount < 2) continue;
        const nextPageIndex = (current.pageIndex + 1) % current.pageCount;
        footballLBarPageIndexRef.current.set(itemId, nextPageIndex);
        const updates = buildFootballLBarFeedData(fixtures, nextPageIndex).updates;
        setRundown((previous) => previous.map((item) => item.id === itemId
          ? {
              ...item,
              overrideData: { ...item.overrideData, ...updates },
              graphic: { ...item.graphic, dataBindings: { ...item.graphic.dataBindings, ...updates } },
              updatedAt: rotatedAt,
            }
          : item));
        broadcastClient.send({
          type: 'UPDATE_DATA_BATCH',
          timestamp: rotatedAt,
          payload: { id: itemId, updates },
        });
      }
    }, FOOTBALL_FIXTURES_LBAR_ROTATION_MS);
    return () => window.clearInterval(timer);
  }, [footballLBarRotationKey]);

  const handleUpdateRundownItemLayerContent = (
    id: string,
    layerId: string,
    updates: Partial<CanvasLayer>
  ) => {
    const sourceLayer = rundown
      .find((item) => item.id === id)
      ?.graphic.layers.find((layer) => layer.id === layerId);
    const sourceArtworkLayer =
      layerId === 'layer_church_event_slideshow' && sourceLayer
        ? rundown
            .find((item) => item.id === id)
            ?.graphic.layers.filter(
              (layer) =>
                layer.type === 'image' &&
                layer.visible !== false
            )
            .sort((left, right) => {
              const distance = (layer: CanvasLayer) =>
                Math.abs(layer.x - sourceLayer.x) +
                Math.abs(layer.y - sourceLayer.y) +
                Math.abs(layer.width - sourceLayer.width) +
                Math.abs(layer.height - sourceLayer.height);
              return distance(left) - distance(right) || right.zIndex - left.zIndex;
            })[0]
        : undefined;
    const churchSlideshowSettings =
      layerId === 'layer_church_event_slideshow' && sourceLayer
        ? {
            x: sourceArtworkLayer?.x ?? sourceLayer.x,
            y: sourceArtworkLayer?.y ?? sourceLayer.y,
            width: sourceArtworkLayer?.width ?? sourceLayer.width,
            height: sourceArtworkLayer?.height ?? sourceLayer.height,
            fitMode: 'contain',
            showCaptions: false,
            slideDuration: updates.slideDuration ?? sourceLayer.slideDuration ?? 5,
            transitionDuration: updates.transitionDuration ?? sourceLayer.transitionDuration ?? 0.8,
            slideshowAutoRotate: updates.slideshowAutoRotate ?? sourceLayer.slideshowAutoRotate ?? true,
            slideshowTransition:
              updates.slideshowTransition ?? sourceLayer.slideshowTransition ?? 'slide_right',
          }
        : undefined;

    setRundown((prev) =>
      prev.map((i) => {
        if (i.id === id) {
          const targetLayer = i.graphic.layers.find((layer) => layer.id === layerId);
          const artworkLayer =
            layerId === 'layer_church_event_slideshow' && targetLayer
              ? i.graphic.layers
                  .filter(
                    (layer) =>
                      layer.type === 'image' &&
                      layer.visible !== false
                  )
                  .sort((left, right) => {
                    const distance = (layer: CanvasLayer) =>
                      Math.abs(layer.x - targetLayer.x) +
                      Math.abs(layer.y - targetLayer.y) +
                      Math.abs(layer.width - targetLayer.width) +
                      Math.abs(layer.height - targetLayer.height);
                    return distance(left) - distance(right) || right.zIndex - left.zIndex;
                  })[0]
              : undefined;
          const layerUpdates =
            layerId === 'layer_church_event_slideshow'
              ? {
                  ...updates,
                  fitMode: 'contain' as const,
                  showCaptions: false,
                  ...(artworkLayer
                    ? {
                        x: artworkLayer.x,
                        y: artworkLayer.y,
                        width: artworkLayer.width,
                        height: artworkLayer.height,
                      }
                    : {}),
                }
              : updates;
          const updatedLayers = i.graphic.layers.map((l) => {
            if (l.id === layerId) {
              return {
                ...l,
                ...layerUpdates,
              };
            }
            return l;
          });

          const newOverrideData = { ...i.overrideData };
          if (churchSlideshowSettings) {
            newOverrideData[`${layerId}_settings`] = JSON.stringify(churchSlideshowSettings);
          }
          const dataBindingKey = targetLayer?.dataFieldKey;
          if (updates.text !== undefined) {
            newOverrideData[layerId] = updates.text;
          }
          if (updates.imageUrl !== undefined) {
            newOverrideData[layerId] = updates.imageUrl;
            if (dataBindingKey) newOverrideData[dataBindingKey] = updates.imageUrl;
          }
          if (updates.videoUrl !== undefined) {
            newOverrideData[layerId] = updates.videoUrl;
            if (dataBindingKey) newOverrideData[dataBindingKey] = updates.videoUrl;
          }

          return {
            ...i,
            overrideData: newOverrideData,
            graphic: {
              ...i.graphic,
              dataBindings: dataBindingKey && (updates.imageUrl !== undefined || updates.videoUrl !== undefined)
                ? { ...i.graphic.dataBindings, [dataBindingKey]: updates.videoUrl ?? updates.imageUrl ?? '' }
                : i.graphic.dataBindings,
              layers: updatedLayers,
            },
          };
        }
        return i;
      })
    );

    if (updates.text !== undefined) {
      broadcastClient.send({
        type: 'UPDATE_DATA',
        timestamp: Date.now(),
        payload: { id, key: layerId, value: updates.text },
      });
    }
    if (updates.imageUrl !== undefined) {
      broadcastClient.send({
        type: 'UPDATE_DATA',
        timestamp: Date.now(),
        payload: { id, key: layerId, value: updates.imageUrl },
      });
    }
    if (updates.videoUrl !== undefined) {
      broadcastClient.send({
        type: 'UPDATE_DATA',
        timestamp: Date.now(),
        payload: { id, key: layerId, value: updates.videoUrl },
      });
    }
    if (updates.slides !== undefined) {
      broadcastClient.send({
        type: 'UPDATE_DATA',
        timestamp: Date.now(),
        payload: { id, key: `${layerId}_slides`, value: JSON.stringify(updates.slides) },
      });
    }
    if (churchSlideshowSettings) {
      broadcastClient.send({
        type: 'UPDATE_DATA',
        timestamp: Date.now(),
        payload: {
          id,
          key: `${layerId}_settings`,
          value: JSON.stringify(churchSlideshowSettings),
        },
      });
    }
  };

  const handleChangeScriptureLayout = (rundownItemId: string, layout: 'lower_third' | 'fullscreen') => {
    const target = rundown.find((item) => item.id === rundownItemId);
    const presetId = layout === 'fullscreen' ? 'preset_scripture_fullscreen' : 'preset_scripture_lower_third';
    const basePreset = presets.find((preset) => preset.id === presetId) || DEFAULT_GRAPHIC_PRESETS.find((preset) => preset.id === presetId);
    if (!target || !basePreset) return;

    const mergedData: Record<string, string> = {
      ...basePreset.dataBindings,
      ...target.graphic.dataBindings,
      ...target.overrideData,
      scriptureLayout: layout,
    };
    const currentBackground = target.graphic.layers.find((layer) => layer.id === 'layer_scripture_bg_media');
    const nextGraphic: GraphicItem = {
      ...basePreset,
      id: target.graphic.id,
      name: target.graphic.name,
      category: 'scripture',
      dataBindings: mergedData,
      layers: basePreset.layers.map((layer) => {
        if (layer.id === 'layer_scripture_bg_media' && currentBackground) {
          const hasVideoBackground = Boolean(currentBackground.videoUrl);
          return {
            ...layer,
            type: hasVideoBackground ? 'video' : 'image',
            imageUrl: hasVideoBackground ? undefined : currentBackground.imageUrl,
            videoUrl: currentBackground.videoUrl,
            videoName: currentBackground.videoName,
            videoFit: layout === 'lower_third' ? 'cover' : currentBackground.videoFit,
            videoLoop: currentBackground.videoLoop,
          };
        }
        const value = layer.dataFieldKey ? mergedData[layer.dataFieldKey] : undefined;
        return value === undefined ? layer : { ...layer, text: value };
      }),
    };
    const updatedItem: RundownItem = {
      ...target,
      title: `Scripture: ${mergedData.reference || target.title}`,
      graphic: nextGraphic,
      overrideData: { ...target.overrideData, ...mergedData, scriptureLayout: layout },
      updatedAt: Date.now(),
    };
    setRundown((previous) => previous.map((item) => item.id === rundownItemId ? updatedItem : item));

    if (target.state === 'ON_AIR' || target.state === 'TAKING_IN') {
      broadcastClient.send({
        type: 'TAKE_IN',
        timestamp: Date.now(),
        payload: {
          id: updatedItem.id,
          graphicId: updatedItem.graphic.id,
          graphic: updatedItem.graphic,
          title: updatedItem.title,
          channel: updatedItem.channel,
          overrideData: updatedItem.overrideData,
        },
      });
    }
  };

  const handleUpdateRundownItemLayer = (id: string, layer: number) => {
    const clampedLayer = Math.max(1, Math.min(10, layer));
    const target = rundown.find((i) => i.id === id);
    const isTargetLive = Boolean(target && (target.state === 'ON_AIR' || target.state === 'TAKING_IN'));

    setRundown((prev) =>
      prev.map((i) => {
        if (i.id === id) {
          return {
            ...i,
            channel: clampedLayer as any,
            layer: clampedLayer,
            graphic: {
              ...i.graphic,
              channel: clampedLayer as any,
              layer: clampedLayer,
            },
          };
        }
        // If the reassigned graphic is currently ON_AIR, replace any other live graphic occupying the new target channel/layer
        const iLayer = i.layer ?? i.channel ?? 1;
        if (isTargetLive && iLayer === clampedLayer && (i.state === 'ON_AIR' || i.state === 'TAKING_IN')) {
          broadcastClient.send({
            type: 'CUT_OUT',
            timestamp: Date.now(),
            payload: { id: i.id, graphicId: i.graphic.id },
          });
          return { ...i, state: 'OFF_AIR' };
        }
        return i;
      })
    );

    if (target) {
      setPresets((prev) =>
        prev.map((p) =>
          p.id === target.graphic.id || p.id === target.graphicId
            ? { ...p, channel: clampedLayer as any, layer: clampedLayer }
            : p
        )
      );
    }

    if (target && isTargetLive) {
      broadcastClient.send({
        type: 'UPDATE_DATA',
        timestamp: Date.now(),
        payload: { id, key: 'layer', value: String(clampedLayer) },
      });
    }
  };

  const handleUpdatePresetChannelLayer = (presetId: string, layer: number) => {
    const clampedLayer = Math.max(1, Math.min(10, layer));
    setPresets((prev) =>
      prev.map((p) =>
        p.id === presetId
          ? { ...p, channel: clampedLayer as any, layer: clampedLayer }
          : p
      )
    );
    setRundown((prev) =>
      prev.map((i) =>
        i.graphic.id === presetId || i.graphicId === presetId
          ? {
              ...i,
              channel: clampedLayer as any,
              layer: clampedLayer,
              graphic: {
                ...i.graphic,
                channel: clampedLayer as any,
                layer: clampedLayer,
              },
            }
          : i
      )
    );
  };

  const handleUpdatePreset = (graphic: GraphicItem) => {
    const updatedGraphic = { ...graphic, isCustom: true, updatedAt: Date.now() };
    const nextPresets = presetsRef.current.map((preset) =>
      preset.id === updatedGraphic.id ? updatedGraphic : preset
    );
    presetsRef.current = nextPresets;
    setPresets(nextPresets);
    persistActiveWorkspace(
      { ...workspaceDataRef.current, presets: nextPresets },
      activeWorkspaceRef.current?.id
    );
    setLastSavedTimestamp(Date.now());
    if (activeGraphicForDesigner.id === updatedGraphic.id) {
      setActiveGraphicForDesigner(updatedGraphic);
    }
  };

  const handleReplaceRundownItemGraphic = (
    rundownItemId: string,
    newPreset: GraphicItem,
    takeImmediately = false
  ) => {
    const target = rundown.find((r) => r.id === rundownItemId);
    if (!target) return;

    const assignedLayer = target.layer ?? target.channel ?? newPreset.layer ?? newPreset.channel ?? 1;
    const wasLive = target.state === 'ON_AIR' || target.state === 'TAKING_IN' || takeImmediately;
    const mergedOverrides = { ...(newPreset.dataBindings || {}) };

    const updatedItem: RundownItem = {
      ...target,
      graphicId: newPreset.id,
      title: newPreset.name,
      subtitle: newPreset.category.toUpperCase().replace('_', ' '),
      channel: assignedLayer as any,
      layer: assignedLayer,
      overrideData: mergedOverrides,
      state: wasLive ? 'ON_AIR' : 'OFF_AIR',
      graphic: {
        ...newPreset,
        channel: assignedLayer as any,
        layer: assignedLayer,
        dataBindings: mergedOverrides,
      },
      updatedAt: Date.now(),
    };

    setRundown((prev) =>
      prev.map((r) => {
        if (r.id === rundownItemId) return updatedItem;
        const rLayer = r.layer ?? r.channel ?? 1;
        if (wasLive && rLayer === assignedLayer && (r.state === 'ON_AIR' || r.state === 'TAKING_IN')) {
          broadcastClient.send({
            type: 'CUT_OUT',
            timestamp: Date.now(),
            payload: { id: r.id, graphicId: r.graphic.id },
          });
          return { ...r, state: 'OFF_AIR' };
        }
        return r;
      })
    );

    setActiveItemId(rundownItemId);

    if (wasLive) {
      broadcastClient.send({
        type: 'TAKE_IN',
        timestamp: Date.now(),
        payload: {
          id: updatedItem.id,
          graphicId: updatedItem.graphic.id,
          graphic: updatedItem.graphic,
          title: updatedItem.title,
          channel: assignedLayer,
          overrideData: updatedItem.overrideData,
        },
      });
    }

    setSaveToast({
      message: `Replaced on CH ${assignedLayer} (L${assignedLayer}): "${newPreset.name}"`,
      sub: wasLive ? 'Live on Program Output' : 'Ready in Rundown',
      visible: true,
    });
    setTimeout(() => setSaveToast((prev) => (prev ? { ...prev, visible: false } : null)), 2400);
  };

  const handleReorderRundown = (newRundown: RundownItem[]) => {
    setRundown(newRundown);
  };

  const handleAddPresetToRundown = (preset: GraphicItem, overrideData?: Record<string, string>) => {
    const mergedOverrides = {
      ...(preset.dataBindings || {}),
      ...(overrideData || {}),
    };
    const updatedGraphic = withClockBackground(applyNewsLowerSegmentStrap(preset), mergedOverrides);

    if (overrideData) {
      const existing = rundown.find((r) => r.graphic.id === preset.id || r.graphicId === preset.id);
      if (existing) {
        setRundown((prev) =>
          prev.map((r) =>
            r.id === existing.id
              ? {
                  ...r,
                  graphic: updatedGraphic,
                  overrideData: { ...r.overrideData, ...mergedOverrides },
                  updatedAt: Date.now(),
                }
              : r
          )
        );
        setActiveItemId(existing.id);
        return;
      }
    }

    const newItem: RundownItem = {
      id: 'rd_' + preset.id + '_' + Math.random().toString(36).substring(2, 6),
      graphicId: preset.id,
      title: preset.name,
      subtitle: preset.category.toUpperCase().replace('_', ' '),
      graphic: updatedGraphic,
      state: 'OFF_AIR',
      overrideData: mergedOverrides,
      activePage: 1,
      totalPages: 1,
      channel: preset.channel || 1,
      layer: preset.layer || preset.channel || 1,
      updatedAt: Date.now(),
    };
    setRundown((prev) => [...prev, newItem]);
    setActiveItemId(newItem.id);
    setSaveToast({
      message: `Added to Rundown: "${preset.name}"`,
      sub: `Channel ${newItem.channel} • Layer ${newItem.layer}`,
      visible: true,
    });
    setTimeout(() => setSaveToast((prev) => (prev ? { ...prev, visible: false } : null)), 2200);
  };

  const handleTakePresetToAir = (preset: GraphicItem, overrideData?: Record<string, string>) => {
    const mergedOverrides = {
      ...(preset.dataBindings || {}),
      ...(overrideData || {}),
    };
    const updatedGraphic = withClockBackground(preset, mergedOverrides);

    const existing = rundown.find((r) => r.graphic.id === preset.id || r.graphicId === preset.id);
    if (existing) {
      if (overrideData) {
        const updatedExisting: RundownItem = {
          ...existing,
          graphic: updatedGraphic,
          overrideData: { ...existing.overrideData, ...mergedOverrides },
          state: existing.state === 'ON_AIR' ? 'ON_AIR' : 'TAKING_IN',
          updatedAt: Date.now(),
        };
        setRundown((prev) => prev.map((r) => (r.id === existing.id ? updatedExisting : r)));
        setActiveItemId(existing.id);
        broadcastClient.send({
          type: 'TAKE_IN',
          timestamp: Date.now(),
          payload: {
            id: updatedExisting.id,
            graphicId: updatedExisting.graphic.id,
            graphic: updatedExisting.graphic,
            title: updatedExisting.title,
            channel: updatedExisting.channel,
            overrideData: updatedExisting.overrideData,
          },
        });
        if (updatedExisting.state === 'TAKING_IN') {
          const duration =
            ((updatedExisting.graphic.animation?.inDuration || 0.6) +
              (updatedExisting.graphic.animation?.inDelay || 0)) *
            1000;
          setTimeout(() => {
            setRundown((prev) =>
              prev.map((i) =>
                i.id === updatedExisting.id && i.state === 'TAKING_IN' ? { ...i, state: 'ON_AIR' } : i
              )
            );
          }, Math.max(duration, 300));
        }
        return;
      }

      if (existing.state === 'ON_AIR' || existing.state === 'TAKING_IN') {
        handleTakeOut(existing);
      } else {
        handleTakeIn(existing);
      }
      return;
    }

    const newItem: RundownItem = {
      id: 'rd_' + preset.id + '_' + Math.random().toString(36).substring(2, 6),
      graphicId: preset.id,
      title: preset.name,
      subtitle: preset.category.toUpperCase().replace('_', ' '),
      graphic: updatedGraphic,
      state: 'TAKING_IN',
      overrideData: mergedOverrides,
      activePage: 1,
      totalPages: 1,
      channel: preset.channel || 1,
      updatedAt: Date.now(),
    };

    setRundown((prev) => [...prev, newItem]);
    setActiveItemId(newItem.id);

    broadcastClient.send({
      type: 'TAKE_IN',
      timestamp: Date.now(),
      payload: {
        id: newItem.id,
        graphicId: newItem.graphic.id,
        graphic: newItem.graphic,
        title: newItem.title,
        channel: newItem.channel,
        overrideData: newItem.overrideData,
      },
    });

    const duration =
      ((newItem.graphic.animation?.inDuration || 0.6) + (newItem.graphic.animation?.inDelay || 0)) * 1000;
    setTimeout(() => {
      setRundown((prev) =>
        prev.map((i) => (i.id === newItem.id && i.state === 'TAKING_IN' ? { ...i, state: 'ON_AIR' } : i))
      );
    }, Math.max(duration, 300));
  };

  const handleCreateProgram = (newProgData: Omit<ProgramProfile, 'id' | 'createdAt'>) => {
    const newProg: ProgramProfile = {
      ...newProgData,
      id: 'prog_' + Math.random().toString(36).substring(2, 9),
      createdAt: Date.now(),
    };
    setPrograms((prev) => [...prev, newProg]);
    setActiveProgramId(newProg.id);
    return newProg;
  };

  const handleUpdateProgram = (id: string, updates: Partial<ProgramProfile>) => {
    setPrograms((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
  };

  const handleDeleteProgram = (id: string) => {
    setPrograms((prev) => prev.filter((p) => p.id !== id));
    if (activeProgramId === id) {
      const remaining = programs.filter((p) => p.id !== id);
      setActiveProgramId(remaining[0]?.id || '');
    }
  };

  const handleCreateNewGraphic = (
    category: GraphicType = 'lower_third',
    name?: string,
    programId?: string
  ) => {
    const id = `custom_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const targetProgramId = programId || activeProgramId || undefined;
    const newGraphic: GraphicItem = {
      id,
      name: name || `Custom ${category.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}`,
      category,
      programId: targetProgramId,
      channel: 1,
      isCustom: true,
      animation: {
        inAnimation: 'fly_left',
        inDuration: 0.6,
        inDelay: 0,
        inEase: 'power2.out',
        loopAnimation: 'none',
        loopSpeed: 1,
        dataChangeAnimation: 'fade_swap',
        dataChangeDuration: 0.3,
        outAnimation: 'fly_right',
        outDuration: 0.45,
        outEase: 'power2.in',
      },
      dataBindings: {
        title: 'New Headline / Presenter',
        subtitle: 'Broadcast Subtitle Details',
      },
      layers: [
        {
          id: 'bg_' + Math.random().toString(36).substring(2, 6),
          name: 'Banner Background',
          type: 'rectangle',
          x: 120,
          y: 860,
          width: 760,
          height: 120,
          opacity: 0.95,
          zIndex: 1,
          visible: true,
          borderRadius: 8,
          backgroundColor: '#0f172a',
          borderColor: '#4f46e5',
          borderWidth: 2,
        },
        {
          id: 'accent_' + Math.random().toString(36).substring(2, 6),
          name: 'Accent Pill',
          type: 'rectangle',
          x: 120,
          y: 860,
          width: 8,
          height: 120,
          opacity: 1,
          zIndex: 2,
          visible: true,
          borderRadius: 4,
          backgroundColor: '#6366f1',
        },
        {
          id: 'text_title_' + Math.random().toString(36).substring(2, 6),
          name: 'Headline Title',
          type: 'text',
          x: 150,
          y: 880,
          width: 700,
          height: 44,
          opacity: 1,
          zIndex: 3,
          visible: true,
          text: 'New Headline / Presenter',
          dataFieldKey: 'title',
          fontSize: 32,
          fontWeight: '700',
          textColor: '#ffffff',
          fontFamily: "'Plus Jakarta Sans', 'Inter', 'Segoe UI', sans-serif",
        },
        {
          id: 'text_sub_' + Math.random().toString(36).substring(2, 6),
          name: 'Subtitle',
          type: 'text',
          x: 150,
          y: 935,
          width: 700,
          height: 32,
          opacity: 1,
          zIndex: 4,
          visible: true,
          text: 'Broadcast Subtitle Details',
          dataFieldKey: 'subtitle',
          fontSize: 20,
          fontWeight: '500',
          textColor: '#94a3b8',
          fontFamily: "'Plus Jakarta Sans', 'Inter', 'Segoe UI', sans-serif",
        },
      ],
    };

    handleSaveNewPreset(newGraphic);
    setActiveGraphicForDesigner(newGraphic);
    setCurrentView('designer');
    return newGraphic;
  };

  const handleDuplicateGraphic = (source: GraphicItem) => {
    const id = `custom_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const duplicated: GraphicItem = {
      ...JSON.parse(JSON.stringify(source)),
      id,
      name: `${source.name} (Copy)`,
      isCustom: true,
    };
    handleSaveNewPreset(duplicated);
    setActiveGraphicForDesigner(duplicated);
    setCurrentView('designer');
    return duplicated;
  };

  const handleDeletePreset = (id: string) => {
    markPresetDeleted(id);
    setPresets((prev) => {
      const next = prev.filter((p) => p.id !== id);
      persistActiveWorkspace(
        {
          ...currentWorkspaceData,
          presets: next,
        },
        activeWorkspace?.id
      );
      return next;
    });
    if (activeGraphicForDesigner.id === id) {
      const remaining = (presets || []).filter((p) => p.id !== id);
      setActiveGraphicForDesigner(remaining[0] || DEFAULT_GRAPHIC_PRESETS[0]);
    }
  };

  const handleOpenInDesigner = (graphic: GraphicItem) => {
    if (designerLocked) return;
    setActiveGraphicForDesigner(graphic);
    setCurrentView('designer');
  };

  const handleRemoveRundownItem = (id: string) => {
    const target = rundown.find((i) => i.id === id);
    if (target && (target.state === 'ON_AIR' || target.state === 'TAKING_IN')) {
      handleCutOut(target);
    }
    setRundown((prev) => prev.filter((i) => i.id !== id));
    if (activeItemId === id) {
      const remaining = (rundown || []).filter((i) => i.id !== id);
      setActiveItemId(remaining[0]?.id || '');
    }
  };

  const handleAddLiveFootballScoreToRundown = () => {
    const graphic = createFootballScoreGraphic(scoreboard);
    const nextPresets = [graphic, ...presets.filter((preset) => preset.id !== graphic.id)];
    setPresets(nextPresets);
    persistActiveWorkspace({ ...currentWorkspaceData, presets: nextPresets }, activeWorkspace?.id);
    handleAddPresetToRundown(graphic, graphic.dataBindings);
  };

  // Push live Scoreboard to on-air Scorebug
  const handlePushScoreboardToAir = () => {
    const minutes = Math.floor(scoreboard.clockSeconds / 60);
    const seconds = scoreboard.clockSeconds % 60;
    const clockFormatted = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    const showAdd = Boolean(scoreboard.stoppageTimeActive && scoreboard.additionalTime);
    const addText = showAdd ? (scoreboard.additionalTime || "+4'") : '';

    const newOverrides = {
      competition: (scoreboard as any).competition || 'PREMIER LEAGUE',
      home_team: scoreboard.homeTeam.name || scoreboard.homeTeam.shortName,
      homeTeam: scoreboard.homeTeam.shortName,
      home_score: String(scoreboard.homeTeam.score),
      homeScore: String(scoreboard.homeTeam.score),
      home_color: scoreboard.homeTeam.color || '#DC0505',
      away_team: scoreboard.awayTeam.name || scoreboard.awayTeam.shortName,
      awayTeam: scoreboard.awayTeam.shortName,
      away_score: String(scoreboard.awayTeam.score),
      awayScore: String(scoreboard.awayTeam.score),
      away_color: scoreboard.awayTeam.color || '#0055FF',
      home_logo: scoreboard.homeLogo || '',
      away_logo: scoreboard.awayLogo || '',
      commentator: scoreboard.commentator || '',
      match_state: scoreboard.matchState || 'KICKOFF',
      match_clock: clockFormatted,
      period: clockFormatted,
      added_time: addText,
      stoppage_time: addText,
      additionalTime: addText,
      show_added_time: showAdd ? 'true' : 'false',
    };

    const scorebugItem = rundown.find((i) => i.graphic.category === 'scorebug');
    if (scorebugItem) {
      setRundown((prev) =>
        prev.map((i) => {
          if (i.id === scorebugItem.id) {
            const updatedLayers = i.graphic.layers.map((l) => {
              if (l.id === 'layer_sb_add_time_bg') {
                return { ...l, visible: showAdd, opacity: showAdd ? 1 : 0 };
              }
              if (l.id === 'layer_sb_add_time_text') {
                return { ...l, visible: showAdd, opacity: showAdd ? 1 : 0, text: addText };
              }
              const k = l.dataFieldKey;
              if (k && newOverrides[k as keyof typeof newOverrides] !== undefined) {
                if (l.type === 'image' && (k === 'home_logo' || k === 'away_logo')) {
                  const imageUrl = String(newOverrides[k as keyof typeof newOverrides]);
                  return { ...l, imageUrl: imageUrl || undefined, visible: Boolean(imageUrl) };
                }
                if (l.type === 'rectangle' && ['home_color', 'away_color', 'home_accent', 'away_accent', 'timer_color'].includes(k)) {
                  return { ...l, backgroundColor: String(newOverrides[k as keyof typeof newOverrides]) };
                }
                if (l.id === 'live_score_home_short') {
                  return { ...l, opacity: scoreboard.homeLogo ? 0 : 1 };
                }
                if (l.id === 'live_score_away_short') {
                  return { ...l, opacity: scoreboard.awayLogo ? 0 : 1 };
                }
                return { ...l, text: String(newOverrides[k as keyof typeof newOverrides]) };
              }
              return l;
            });
            return {
              ...i,
              state: 'ON_AIR' as const,
              overrideData: { ...i.overrideData, ...newOverrides },
              graphic: {
                ...i.graphic,
                dataBindings: { ...i.graphic.dataBindings, ...newOverrides },
                layers: updatedLayers,
              },
            };
          }
          return i;
        })
      );
    } else {
      const preset = presets.find((p) => p.category === 'scorebug') || DEFAULT_GRAPHIC_PRESETS.find((p) => p.category === 'scorebug');
      if (preset) {
        const updatedLayers = preset.layers.map((l) => {
          if (l.id === 'layer_sb_add_time_bg') {
            return { ...l, visible: showAdd, opacity: showAdd ? 1 : 0 };
          }
          if (l.id === 'layer_sb_add_time_text') {
            return { ...l, visible: showAdd, opacity: showAdd ? 1 : 0, text: addText };
          }
          const k = l.dataFieldKey;
          if (k && newOverrides[k as keyof typeof newOverrides] !== undefined) {
            if (l.type === 'image' && (k === 'home_logo' || k === 'away_logo')) {
              return { ...l, imageUrl: String(newOverrides[k as keyof typeof newOverrides]) || undefined };
            }
            return { ...l, text: String(newOverrides[k as keyof typeof newOverrides]) };
          }
          return l;
        });

        const newScorebugItem: RundownItem = {
          id: `rd_scorebug_${Date.now()}`,
          graphicId: preset.id,
          title: `Football Scorebug (${newOverrides.homeTeam} vs ${newOverrides.awayTeam})`,
          graphic: {
            ...preset,
            dataBindings: { ...preset.dataBindings, ...newOverrides },
            layers: updatedLayers,
          },
          state: 'ON_AIR',
          overrideData: newOverrides,
          activePage: 1,
          totalPages: 1,
          channel: preset.channel || 2,
          updatedAt: Date.now(),
        };
        setRundown((prev) => [...prev, newScorebugItem]);
      }
    }

    broadcastClient.send({
      type: 'UPDATE_SCOREBOARD',
      timestamp: Date.now(),
      payload: newOverrides,
    });
  };

  // Push Social Comment directly to air
  const handlePushSocialToAir = (comment: SocialCommentItem) => {
    // Check if social card is in rundown, if not, add it
    let socialItem = rundown.find((i) => i.graphic.category === 'social_card');
    if (!socialItem) {
      const preset = DEFAULT_GRAPHIC_PRESETS.find((p) => p.category === 'social_card');
      if (preset) {
        socialItem = {
          id: 'rd_social_live',
          graphicId: preset.id,
          title: 'Social Media Pop-up',
          graphic: preset,
          state: 'ON_AIR',
          overrideData: {
            author: comment.author,
            handle: `${comment.handle}  •  ${comment.platform.toUpperCase()} Live`,
            message: comment.message,
          },
          activePage: 1,
          totalPages: 1,
          channel: 1,
          updatedAt: Date.now(),
        };
        setRundown((prev) => [...prev, socialItem!]);
      }
    } else {
      setRundown((prev) =>
        prev.map((i) =>
          i.id === socialItem!.id
            ? {
                ...i,
                state: 'ON_AIR',
                overrideData: {
                  ...i.overrideData,
                  author: comment.author,
                  handle: `${comment.handle}  •  ${comment.platform.toUpperCase()} Live`,
                  message: comment.message,
                },
              }
            : i
        )
      );
    }

    broadcastClient.send({
      type: 'TAKE_IN',
      timestamp: Date.now(),
      payload: {
        id: socialItem?.id,
        graphicId: 'preset_social_card',
        overrideData: {
          author: comment.author,
          handle: `${comment.handle}  •  ${comment.platform.toUpperCase()} Live`,
          message: comment.message,
        },
      },
    });
  };

  const handleAddGraphicToRundown = (
    graphic: GraphicItem,
    overrideData?: Record<string, string>,
    takeNow = false
  ) => {
    // Ensure graphic is registered in presets
    setPresets((prev) => {
      if (!prev.some((p) => p.id === graphic.id)) {
        return [graphic, ...prev];
      }
      return prev;
    });

    const newItemId = 'item_' + Date.now();
    const mergedData = { ...graphic.dataBindings, ...(overrideData || {}) };
    const updatedLayers = graphic.layers.map((l) => {
      const k = l.dataFieldKey;
      if (k && mergedData[k] !== undefined) {
        return { ...l, text: mergedData[k] };
      }
      return l;
    });

    const newItem: RundownItem = {
      id: newItemId,
      graphicId: graphic.id,
      title: graphic.name,
      subtitle: mergedData.topic || mergedData.subtitle || graphic.category.toUpperCase().replace('_', ' '),
      graphic: { ...graphic, layers: updatedLayers, dataBindings: mergedData },
      state: takeNow ? 'TAKING_IN' : 'OFF_AIR',
      activePage: 1,
      totalPages: 1,
      channel: graphic.channel || 1,
      overrideData: mergedData,
      updatedAt: Date.now(),
    };

    setRundown((prev) => [newItem, ...prev]);
    setActiveItemId(newItemId);

    if (takeNow) {
      setTimeout(() => {
        setRundown((prev) =>
          prev.map((i) => (i.id === newItemId ? { ...i, state: 'ON_AIR' } : i))
        );
      }, 500);

      broadcastClient.send({
        type: 'TAKE_IN',
        timestamp: Date.now(),
        payload: {
          id: newItemId,
          graphicId: graphic.id,
          graphic: newItem.graphic,
          channel: newItem.channel,
          overrideData: newItem.overrideData,
        },
      });
    }
  };

  const activeOnAirCount = rundown.filter(
    (i) => i.state === 'ON_AIR' || i.state === 'TAKING_IN'
  ).length;

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  // Standalone Time-Zone Scroll Mode (Dedicated OBS Browser Source: 100% transparent, automatic 10s cycle)
  if (isTimezoneMode) {
    return <TimeZoneScrollOverlay />;
  }

  // Standalone Broadcast Alpha Overlay Mode (Dedicated OBS Browser Source)
  if (isOverlayMode) {
    return <OverlayView />;
  }

  if (isFootballScoreOutputMode) {
    return <FootballScoreOutput initialScoreboard={scoreboard} />;
  }

  return (
    <div className="flex flex-col h-screen w-screen bg-[#070b14] text-slate-100 overflow-hidden font-sans">
      {/* Unified Master Broadcast Control Masthead */}
      <Header
        designerOnly={isDesignerEdition}
        hideDesigner={designerLocked}
        hideData={!canDataHub}
        hideOutput={!canOutput}
        outputConfig={outputConfig}
        onClearAll={guard(canPlay, handleClearAll)}
        onToggleFullscreen={toggleFullscreen}
        activeCount={activeOnAirCount}
        channelCount={4}
        wsConnected={wsConnected}
        computerTimezone={computerTimezone}
        currentTimeFormatted={currentTimeFormatted}
        currentView={currentView}
        onSelectView={setCurrentView}
        onNavigateDataHub={(tab) => {
          setActiveDataHubTab(tab);
          setCurrentView('data');
        }}
        activeDataHubTab={activeDataHubTab}
        rundown={rundown}
        onTakeOut={guard(canPlay, handleTakeOut)}
        programs={programs}
        activeProgramId={activeProgramId}
        onSelectProgram={setActiveProgramId}
        onOpenProgramManager={() => setIsProgramManagerOpen(true)}
        activeWorkspaceName={activeWorkspace?.name || 'No Workspace Selected'}
        activeUserName={activeWorkspace?.userName || activeUser?.name || 'Operator'}
        onOpenWorkspaceManager={() => setIsWorkspaceManagerOpen(true)}
        onOpenWelcomeScreen={() => {
          if (activeWorkspace?.id) {
            persistActiveWorkspace(currentWorkspaceData, activeWorkspace.id);
          }
          setStoredWorkspaces(getStoredWorkspaces());
          setIsWelcomeScreenVisible(true);
        }}
        onExitWorkspace={handleExitWorkspace}
        onSaveWorkspaceNow={handleSaveWorkspaceNow}
        onSaveAsWorkspace={handleSaveAsWorkspace}
        onNewWorkspace={handleNewWorkspace}
        onExportActiveWorkspace={handleExportActiveWorkspace}
        onImportWorkspace={handleTriggerImportFile}
        onRenameActiveWorkspace={handleRenameActiveWorkspace}
        onDeleteActiveWorkspace={handleDeleteActiveWorkspace}
        lastSavedTimestamp={lastSavedTimestamp}
        isSavedRecently={isSavedRecently}
      />

      {/* Main Studio Stage: Left Navigation Rail + Dedicated Broadcast Viewport */}
      <div className="flex-1 flex overflow-hidden w-full">
        <Sidebar
          designerOnly={isDesignerEdition}
          hideDesigner={designerLocked}
          hideData={!canDataHub}
          hideOutput={!canOutput}
          currentView={currentView}
          onSelectView={setCurrentView}
          onOpenShowsManager={() => setIsProgramManagerOpen(true)}
          onOpenSettings={() => setIsWorkspaceManagerOpen(true)}
          wsConnected={wsConnected}
        />

        {(currentView === 'playout' || floatingMonitorCount > 0) && (
          <div className={currentView === 'playout' ? 'contents' : 'hidden'}>
          <PlayoutDashboard
            onFloatingMonitorsChange={setFloatingMonitorCount}
            rundown={rundown}
            activeItemId={activeItemId}
            onSelectRundownItem={setActiveItemId}
            onTakeIn={guard(canPlay, handleTakeIn)}
            onTakeOut={guard(canPlay, handleTakeOut)}
            onCutOut={guard(canPlay, handleCutOut)}
            onClearAll={guard(canPlay, handleClearAll)}
            onUpdateRundownItemData={handleUpdateRundownItemData}
            onPullLiveFootballTickerScores={pullLiveFootballTickerScores}
            scoreboard={scoreboard}
            onUpdateScoreboard={canEditRundown ? setScoreboard : undefined}
            onChangeScriptureLayout={handleChangeScriptureLayout}
            onUpdateRundownItemLayerContent={handleUpdateRundownItemLayerContent}
            onAddPresetToRundown={guard(canEditRundown, handleAddPresetToRundown)}
            onRemoveRundownItem={guard(canEditRundown, handleRemoveRundownItem)}
            onReorderRundown={guard(canEditRundown, handleReorderRundown)}
            presets={presets}
            onOpenInDesigner={designerLocked ? undefined : handleOpenInDesigner}
            onCreateNewInDesigner={designerLocked || !canManageTemplates ? undefined : (cat, name, progId) => handleCreateNewGraphic(cat || 'lower_third', name, progId || activeProgramId)}
            onDeletePreset={canManageTemplates ? handleDeletePreset : undefined}
            outputConfig={outputConfig}
            onUpdateOutputConfig={handleUpdateOutputConfig}
            onNavigateDataHub={(section) => {
              setActiveDataHubTab(section as any);
              setCurrentView('data');
            }}
            onUpdateRundownItemLayer={handleUpdateRundownItemLayer}
            onUpdatePresetChannelLayer={handleUpdatePresetChannelLayer}
            onReplaceRundownItemGraphic={handleReplaceRundownItemGraphic}
            programs={programs}
            activeProgramId={activeProgramId}
            onSelectProgram={setActiveProgramId}
            onOpenProgramManager={() => setIsProgramManagerOpen(true)}
            computerTimezone={computerTimezone}
            currentTimeFormatted={currentTimeFormatted}
            onTakePresetToAir={guard(canPlay, handleTakePresetToAir)}
            onNavigateToTemplates={() => setCurrentView('templates')}
            onSaveWorkspaceNow={() => handleSaveWorkspaceNow(true)}
            onImportWorkspace={handleTriggerImportFile}
            onExitWorkspace={handleExitWorkspace}
            activeWorkspaceName={activeWorkspace?.name}
          />
          </div>
        )}

        {currentView === 'designer' && !designerLocked && (
          <DesignerCanvas
            currentGraphic={activeGraphicForDesigner}
            onUpdateGraphic={(updated) => {
              const sourceGraphicId = updated.id;
              const canonicalGraphicId = getCanonicalTemplateId(updated);
              unmarkPresetDeleted(canonicalGraphicId);
              const customGraphic: GraphicItem = {
                ...updated,
                id: canonicalGraphicId,
                isCustom: true,
                updatedAt: Date.now(),
              };
              setActiveGraphicForDesigner(customGraphic);
              setPresets((prev) => {
                const replacementIndex = prev.findIndex(
                  (preset) =>
                    preset.id === canonicalGraphicId ||
                    (sourceGraphicId !== canonicalGraphicId && preset.id === sourceGraphicId)
                );
                const remainingPresets = prev.filter(
                  (preset) =>
                    preset.id !== canonicalGraphicId &&
                    (sourceGraphicId === canonicalGraphicId || preset.id !== sourceGraphicId)
                );
                const nextPresets =
                  replacementIndex >= 0
                    ? [
                        ...remainingPresets.slice(0, replacementIndex),
                        customGraphic,
                        ...remainingPresets.slice(replacementIndex),
                      ]
                    : [customGraphic, ...remainingPresets];
                persistActiveWorkspace(
                  {
                    ...currentWorkspaceData,
                    presets: nextPresets,
                    activeGraphicForDesigner: customGraphic,
                    activeProgramId: customGraphic.programId || activeProgramId,
                  },
                  activeWorkspace?.id
                );
                return nextPresets;
              });
              setRundown((prev) =>
                prev.map((item) =>
                  item.graphic.id === canonicalGraphicId || item.graphic.id === sourceGraphicId
                    ? { ...item, graphic: customGraphic, title: customGraphic.name }
                    : item
                )
              );
            }}
            presets={presets}
            onSelectPreset={setActiveGraphicForDesigner}
            onCreateNewGraphic={handleCreateNewGraphic}
            onDuplicateGraphic={handleDuplicateGraphic}
            onDeletePreset={canManageTemplates ? handleDeletePreset : undefined}
            onAddToRundown={handleAddPresetToRundown}
            onNavigateToPlayout={() => setCurrentView('playout')}
            programs={programs}
            activeProgramId={activeProgramId}
            onSelectProgram={setActiveProgramId}
            onOpenProgramManager={() => setIsProgramManagerOpen(true)}
            onSaveWorkspaceNow={() => handleSaveWorkspaceNow(true)}
            onImportWorkspace={handleTriggerImportFile}
            onExitWorkspace={handleExitWorkspace}
            activeWorkspaceName={activeWorkspace?.name}
          />
        )}

        {currentView === 'templates' && (
          <TemplatesLibrary
            presets={presets}
            rundown={rundown}
            programs={programs}
            activeProgramId={activeProgramId}
            onAddPresetToRundown={guard(canEditRundown, handleAddPresetToRundown)}
            onTakePresetToAir={guard(canPlay, handleTakePresetToAir)}
            onUpdatePresetChannelLayer={handleUpdatePresetChannelLayer}
            onOpenInDesigner={handleOpenInDesigner}
            designerEnabled={!designerLocked}
            onDeletePreset={canManageTemplates ? handleDeletePreset : undefined}
            onNavigateToPlayout={() => setCurrentView('playout')}
            onSaveWorkspaceNow={() => handleSaveWorkspaceNow(true)}
            onImportWorkspace={handleTriggerImportFile}
            onSaveNewPreset={!canManageTemplates ? undefined : handleSaveNewPreset}
          />
        )}

        {currentView === 'data' && (
          <DataHub
            scoreboard={scoreboard}
            onUpdateScoreboard={setScoreboard}
            socialQueue={socialQueue}
            onUpdateSocialQueue={setSocialQueue}
            onPushSocialToAir={handlePushSocialToAir}
            onPushScoreboardToAir={handlePushScoreboardToAir}
            rundown={rundown}
            onAddGraphicToRundown={handleAddGraphicToRundown}
            onUpdatePreset={handleUpdatePreset}
            presets={presets}
            activeTab={activeDataHubTab}
            onTabChange={setActiveDataHubTab}
            programs={programs}
            onUpdatePrograms={setPrograms}
            activeProgramId={activeProgramId}
            onSelectProgram={setActiveProgramId}
            onOpenInDesigner={designerLocked ? undefined : handleOpenInDesigner}
            onDeletePreset={canManageTemplates ? handleDeletePreset : undefined}
            onTakeIn={guard(canPlay, handleTakeIn)}
            onTakeOut={guard(canPlay, handleTakeOut)}
            onSaveWorkspaceNow={() => handleSaveWorkspaceNow(true)}
            onImportWorkspace={handleTriggerImportFile}
            onExitWorkspace={handleExitWorkspace}
          />
        )}

        {currentView === 'live-score' && (
          <LiveFootballScoreEditor
            scoreboard={scoreboard}
            onUpdate={setScoreboard}
            onTakeOnAir={guard(canPlay, handlePushScoreboardToAir)}
            onAddToRundown={handleAddLiveFootballScoreToRundown}
          />
        )}

        {currentView === 'output' && (
          <OutputSettings
            outputConfig={outputConfig}
            rundown={rundown}
            onUpdateOutputConfig={(cfg) => setOutputConfig((prev) => ({ ...prev, ...cfg }))}
            onTakeIn={guard(canPlay, handleTakeIn)}
            onTakeOut={guard(canPlay, handleTakeOut)}
            onClearAll={guard(canPlay, handleClearAll)}
          />
        )}
      </div>

      {/* Broadcast TV Program Profiles Manager Modal */}
      <ProgramManagerModal
        isOpen={isProgramManagerOpen}
        onClose={() => setIsProgramManagerOpen(false)}
        programs={programs}
        activeProgramId={activeProgramId}
        onSelectProgram={(id) => {
          setActiveProgramId(id);
          setIsProgramManagerOpen(false);
        }}
        onCreateProgram={handleCreateProgram}
        onUpdateProgram={handleUpdateProgram}
        onDeleteProgram={handleDeleteProgram}
        graphics={presets}
      />

      {/* User-Based Workspace Persistence & Manager Modal */}
      <WorkspaceManagerModal
        isOpen={isWorkspaceManagerOpen}
        onClose={() => setIsWorkspaceManagerOpen(false)}
        currentData={currentWorkspaceData}
        onLoadWorkspace={handleLoadWorkspace}
        onSaveCurrentNow={handleSaveWorkspaceNow}
        lastSavedTimestamp={lastSavedTimestamp}
        studioTheme={studioTheme}
        onChangeStudioTheme={setStudioTheme}
      />

      {/* Welcome Screen & Workspace Hub Modal */}
      {isWelcomeScreenVisible && (
        <WelcomeWorkspaceModal
          workspaces={storedWorkspaces}
          activeWorkspaceId={activeWorkspace?.id || null}
          onOpenWorkspace={(ws) => {
            handleLoadWorkspace(ws, false);
            setIsWelcomeScreenVisible(false);
          }}
          onRefreshWorkspaces={() => {
            const fresh = getStoredWorkspaces();
            setStoredWorkspaces(fresh);
            if (activeWorkspace && !fresh.some((w) => w.id === activeWorkspace.id)) {
              if (fresh.length > 0) {
                handleLoadWorkspace(fresh[0], false);
              } else {
                setActiveWorkspace(null);
              }
            }
          }}
          onImportWorkspace={handleTriggerImportFile}
          canDismiss={hasEnteredWorkspace && Boolean(activeWorkspace && storedWorkspaces.length > 0)}
          onDismiss={() => {
            if (activeWorkspace) {
              setIsWelcomeScreenVisible(false);
            }
          }}
          onSharePresets={handleSharePresets}
        />
      )}

      {/* Hidden file picker for direct workspace JSON imports from Header quick menu */}
      <input
        ref={importInputRef}
        type="file"
        accept=".json"
        onChange={handleImportFileSelected}
        className="hidden"
      />

      {/* Visual Save Confirmation Toast Notification */}
      {saveToast?.visible && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-900/95 border border-emerald-500/60 shadow-2xl text-white text-xs font-semibold backdrop-blur-md animate-in fade-in slide-in-from-bottom-3 duration-200 pointer-events-none">
          <div className="w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-500/60 flex items-center justify-center text-emerald-400 shrink-0">
            <Check className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="font-bold text-emerald-300">{saveToast.message}</div>
            {saveToast.sub && (
              <div className="text-[11px] text-slate-400 font-normal mt-0.5">{saveToast.sub}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
