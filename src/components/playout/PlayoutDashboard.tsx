import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { FloatingMonitorWindow, FLOAT_WINDOW_FEATURES, FLOAT_TITLES, type FloatingMode } from './FloatingMonitorWindow';
import { 
  Play, 
  Square, 
  Trash2, 
  Plus, 
  Sparkles, 
  Layers, 
  Edit3, 
  ChevronDown,
  Eye,
  Sliders,
  Check,
  Search,
  Tv,
  ExternalLink,
  Copy,
  Church,
  Upload,
  Image as ImageIcon,
  ArrowUp,
  ArrowDown,
  Newspaper,
  FolderPlus,
  Radio,
  X,
  Film,
  FileSpreadsheet,
  Download,
  Globe,
  Maximize2,
  Minimize2,
  MoreVertical,
  Calendar,
  Link2,
  ChevronRight,
  ChevronLeft,
  ChevronUp,
  RefreshCw
} from 'lucide-react';
import { RundownItem, GraphicItem, OutputConfig, ProgramProfile, CanvasLayer, ScoreboardState, SlideItem } from '../../types';
import { BroadcastRenderer } from '../../engine/renderEngine';
import { animationPipeline } from '../../engine/animationPipeline';
import { frameCaptureEngine } from '../../engine/frameCaptureEngine';
import { NewsTickerManager } from './NewsTickerManager';
import { textOverflows } from '../../utils/textFit';
import { parseStoryCategories } from '../../utils/storyCategory';
import { SlideshowGeneratorModal } from '../designer/SlideshowGeneratorModal';
import { NewsExcelExportMenu } from '../common/NewsExcelExportMenu';
import { GraphicThumbnailCanvas } from './GraphicThumbnailCanvas';
import { PreviewOnlyModal } from './PreviewOnlyModal';
import { FootballScoreRundownSettings } from '../scoreboard/FootballScoreboard';
import { LiveFootballScoresTicker } from './LiveFootballScoresTicker';
import { BIBLE_BOOKS, BIBLE_VERSIONS } from '../data/BibleModule';
import {
  getLowerThirdStoryLayers,
  getLowerThirdStoryValue,
  isLowerThirdStoryGraphic,
  isNewsBoardGraphic,
  isTwoLineStoryGraphic,
} from '../../utils/lowerThirdStories';
import { parseLowerThirdTextLines, parseLowerThirdWorksheet } from '../../utils/lowerThirdImport';
import { isChurchEventsSlideshowGraphic } from '../../utils/churchEventsTemplate';
import {
  WORLD_CITIES,
  getActiveWorldClockCity,
  getWeatherTelemetry,
  triggerForceWeatherUpdate,
} from '../../utils/worldCities';

export type DataHubSectionId = 'church' | 'programs' | 'scripture' | 'social';

export const DATA_HUB_SECTIONS: Array<{
  id: DataHubSectionId;
  label: string;
  description: string;
  badge: string;
  icon: React.FC<{ className?: string }>;
  bgClass: string;
  textClass: string;
}> = [
  {
    id: 'church',
    label: 'Church',
    description: '66 Books Bible scriptures, sermons, tithes & hymns',
    badge: 'CHURCH',
    icon: Church,
    bgClass: 'bg-purple-50',
    textClass: 'text-purple-600',
  },
  {
    id: 'programs',
    label: 'Programs',
    description: 'TV show profiles, schedules, topic straps & promos',
    badge: 'PROGRAMS',
    icon: Radio,
    bgClass: 'bg-cyan-50',
    textClass: 'text-cyan-600',
  },
];

interface PlayoutDashboardProps {
  rundown: RundownItem[];
  activeItemId: string | null;
  onSelectRundownItem: (id: string) => void;
  onTakeIn: (item: RundownItem) => void;
  onTakeOut: (item: RundownItem) => void;
  onCutOut: (item: RundownItem) => void;
  onClearAll: () => void;
  onUpdateRundownItemData: (id: string, key: string, value: string) => void;
  onPullLiveFootballTickerScores?: (itemId: string, competitionIds?: string[]) => Promise<void> | void;
  scoreboard?: ScoreboardState;
  onUpdateScoreboard?: (scoreboard: ScoreboardState) => void;
  onChangeScriptureLayout?: (rundownItemId: string, layout: 'lower_third' | 'fullscreen') => void;
  onUpdateRundownItemLayerContent?: (
    id: string,
    layerId: string,
    updates: Partial<CanvasLayer>
  ) => void;
  onAddPresetToRundown: (preset: GraphicItem) => void;
  onRemoveRundownItem: (id: string) => void;
  onReorderRundown?: (newRundown: RundownItem[]) => void;
  presets: GraphicItem[];
  onOpenInDesigner?: (graphic: GraphicItem) => void;
  onCreateNewInDesigner?: (category?: any, name?: string, programId?: string) => void;
  onDeletePreset?: (id: string) => void;
  outputConfig: OutputConfig;
  onUpdateOutputConfig: (config: Partial<OutputConfig>) => void;
  onNavigateDataHub?: (tab: DataHubSectionId) => void;
  onUpdateRundownItemLayer?: (id: string, layer: number) => void;
  onUpdatePresetChannelLayer?: (presetId: string, layer: number) => void;
  onReplaceRundownItemGraphic?: (rundownItemId: string, newPreset: GraphicItem, takeImmediately?: boolean) => void;
  programs?: ProgramProfile[];
  activeProgramId?: string;
  onSelectProgram?: (id: string) => void;
  onOpenProgramManager?: () => void;
  computerTimezone?: string;
  currentTimeFormatted?: string;
  onTakePresetToAir?: (preset: GraphicItem) => void;
  onNavigateToTemplates?: () => void;
  onFloatingMonitorsChange?: (count: number) => void;
  onSaveWorkspaceNow?: () => void;
  onImportWorkspace?: () => void;
  onExitWorkspace?: () => void;
  activeWorkspaceName?: string;
}


function isScriptureGraphic(graphic: GraphicItem): boolean {
  return graphic.category === 'scripture' ||
    graphic.id.startsWith('scripture_') ||
    graphic.name.toLowerCase().includes('scripture');
}

// Duplicated, renamed, or uploaded copies of a template get a new graphic id, so detect the
// News Lower / Breaking News template families by their distinctive data bindings and layer
// ids (both carried over from the original template on duplication) instead of an exact id
// match. This keeps every copy of these templates behaving like the original in the rundown.
function isNewsLowerGraphic(graphic: GraphicItem): boolean {
  if (graphic.id === 'preset_news_lower_blue') return true;
  const bindings = graphic.dataBindings || {};
  if ('nlActive' in bindings || 'nlHead1' in bindings) return true;
  const layerIds = new Set(graphic.layers.map((l) => l.id));
  return layerIds.has('layer_bn_title') && layerIds.has('layer_bn_detail') && !layerIds.has('layer_bn_subtitle');
}

function isCurrencyRatesGraphic(graphic: GraphicItem): boolean {
  return (
    graphic.id === 'preset_currency_rates_prime_time_bulletin' ||
    graphic.name === 'Currency Rates in Prime Time Bulletin'
  );
}

function isBreakingNewsGraphic(graphic: GraphicItem): boolean {
  // Breaking News lower-thirds are intentionally disabled here to keep the broadcast lower-third
  // workflow standardized around the News Lower structure: segment → headline → description.
  void graphic;
  return false;
}

function parseScriptureTextRecord(line: string) {
  const normalizedLine = line.trim();
  const book = [...BIBLE_BOOKS]
    .sort((left, right) => right.name.length - left.name.length)
    .find((candidate) => normalizedLine.toLowerCase().startsWith(`${candidate.name.toLowerCase()} `));
  if (!book) throw new Error('TXT records must start with a Bible book, chapter, and verse.');

  const remainder = normalizedLine.slice(book.name.length).trim();
  const referenceMatch = remainder.match(/^(\d+)\s+(\d+(?:-\d+)?)(?:\s+|$)/) ||
    remainder.match(/^(\d+):(\d+(?:-\d+)?)(?:\s+|$)/);
  if (!referenceMatch) throw new Error('Use this TXT format: Book Chapter Verse [Version] Scripture text.');

  const reference = `${book.name} ${referenceMatch[1]}:${referenceMatch[2]}`;
  const remainingText = remainder.slice(referenceMatch[0].length).trim();
  const [possibleVersion, ...scriptureWords] = remainingText.split(/\s+/).filter(Boolean);
  const version = BIBLE_VERSIONS.find((candidate) => candidate.code.toLowerCase() === possibleVersion?.toLowerCase());
  return {
    reference,
    version: version?.code.toUpperCase(),
    scriptureText: (version ? scriptureWords : [possibleVersion, ...scriptureWords]).filter(Boolean).join(' '),
  };
}
function formatGraphicTypeLabel(category?: string): string {
  if (!category) return 'Graphic';
  const map: Record<string, string> = {
    lower_third: 'Lower Third',
    scorebug: 'Score Bug',
    ticker: 'News Ticker',
    ticker_flipper: 'Pop Ticker',
    fullscreen: 'Fullscreen',
    slideshow: 'Slideshow',
    scripture: 'Scripture',
    social_card: 'Social Card',
    world_clock: 'World Clock',
  };
  return map[category] || category.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export const PlayoutDashboard: React.FC<PlayoutDashboardProps> = ({
  rundown,
  activeItemId,
  onSelectRundownItem,
  onTakeIn,
  onTakeOut,
  onCutOut,
  onClearAll,
  onUpdateRundownItemData,
  onPullLiveFootballTickerScores,
  scoreboard,
  onUpdateScoreboard,
  onChangeScriptureLayout,
  onUpdateRundownItemLayerContent,
  onAddPresetToRundown,
  onRemoveRundownItem,
  onReorderRundown,
  presets,
  onOpenInDesigner,
  onCreateNewInDesigner,
  onDeletePreset,
  outputConfig,
  onUpdateOutputConfig,
  onUpdateRundownItemLayer,
  onUpdatePresetChannelLayer,
  onReplaceRundownItemGraphic,
  onTakePresetToAir,
  programs = [],
  activeProgramId,
  onSelectProgram,
  onOpenProgramManager,
  onNavigateToTemplates,
  onFloatingMonitorsChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewTargetRef = useRef<RundownItem | null>(null);
  const rendererRef = useRef<BroadcastRenderer | null>(null);

  // Queue Search, Type Filter & Show Filter States
  const [queueSearch, setQueueSearch] = useState<string>('');
  const [queueTypeFilter, setQueueTypeFilter] = useState<string>('all');
  const [rundownProgramFilter, setRundownProgramFilter] = useState<string>('all');

  // Add to Queue Modal States
  const [showPresetModal, setShowPresetModal] = useState<boolean>(false);
  const [selectedProgramFilter, setSelectedProgramFilter] = useState<string>('all');
  const [presetSearch, setPresetSearch] = useState<string>('');
  const [presetFilterCategory, setPresetFilterCategory] = useState<string>('all');
  const [worksheetPicker, setWorksheetPicker] = useState<{
    workbook: XLSX.WorkBook;
    title: string;
    onSelectSheet: (worksheet: XLSX.WorkSheet) => void;
  } | null>(null);
  const [selectedWorksheetName, setSelectedWorksheetName] = useState<string>('');

  // Preview-Only Isolated Rendering State (Never modifies live Program Output)
  const [previewOnlyItem, setPreviewOnlyItem] = useState<{
    item: RundownItem;
    roleLabel: string;
  } | null>(null);

  // Inline Graphic Details & Settings Collapse State (expanded by default for all rundown graphics)
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [replacingItemId, setReplacingItemId] = useState<string | null>(null);
  const [collapsedItemIds, setCollapsedItemIds] = useState<Record<string, boolean>>({});
  const [openMenuRowId, setOpenMenuRowId] = useState<string | null>(null);
  const [focusedLiveItemId, setFocusedLiveItemId] = useState<string | null>(null);
  const [upcomingStepIndex, setUpcomingStepIndex] = useState<number>(0);
  const [showAllQueueDrawer, setShowAllQueueDrawer] = useState<boolean>(false);

  const [copiedOverlayItemId, setCopiedOverlayItemId] = useState<string | null>(null);
  const [rundownSlideshowModalItem, setRundownSlideshowModalItem] = useState<{
    itemId: string;
    layer: CanvasLayer;
  } | null>(null);
  const [slideUrlInputs, setSlideUrlInputs] = useState<Record<string, { url: string; title: string; caption: string }>>({});
  const [showAddSlideUrlForm, setShowAddSlideUrlForm] = useState<Record<string, boolean>>({});
  const [worldClockTick, setWorldClockTick] = useState<number>(() => Date.now());
  const rundownForRotationRef = useRef(rundown);
  rundownForRotationRef.current = rundown;
  const updateRundownItemDataRef = useRef(onUpdateRundownItemData);
  updateRundownItemDataRef.current = onUpdateRundownItemData;
  const hasCurrencyRatesGraphic = rundown.some(
    (item) =>
      isCurrencyRatesGraphic(item.graphic) &&
      (item.state === 'ON_AIR' || item.state === 'TAKING_IN')
  );
  const autoRotateConfig = JSON.stringify(
    rundown.flatMap((item) => {
      if (
        !isLowerThirdStoryGraphic(item.graphic) ||
        item.graphic.id === 'preset_live_football_fixtures_lbar' ||
        isNewsBoardGraphic(item.graphic) ||
        (item.state !== 'ON_AIR' && item.state !== 'TAKING_IN')
      ) {
        return [];
      }
      const data = { ...item.graphic.dataBindings, ...item.overrideData };
      if (data.nlAutoRotate !== 'true') return [];
      const slotCount = Math.max(
        1,
        ...Object.keys(data).flatMap((key) => {
          const match = key.match(/^nl(?:Head|Info)(\d+)$/i);
          return match ? [Number(match[1])] : [];
        })
      );
      const slots = Array.from({ length: slotCount }, (_, index) => String(index + 1))
        .filter((slot) =>
          Boolean(
            getLowerThirdStoryValue(item.graphic, data, Number(slot), 'headline').trim() ||
              getLowerThirdStoryValue(item.graphic, data, Number(slot), 'description').trim()
          )
        );
      return [{ id: item.id, seconds: Math.max(5, Math.min(50, Number(data.nlRotateSeconds) || 15)), slots }];
    })
  );

  // Program Output Monitor Fullscreen, Transition & Live Start Timestamps
  const programContainerRef = useRef<HTMLDivElement | null>(null);
  const [onAirTimestamps, setOnAirTimestamps] = useState<Record<string, number>>({});
  const [selectedTransition, setSelectedTransition] = useState<'CUT' | 'FADE'>('FADE');
  const [transitionDuration, setTransitionDuration] = useState<number>(0.5);
  const [fadeMenuOpen, setFadeMenuOpen] = useState<boolean>(false);
  const [isProgramFullscreen, setIsProgramFullscreen] = useState<boolean>(false);
  const [excelFirstRowHasHeaders, setExcelFirstRowHasHeaders] = useState(false);

  // Close row dropdown menu when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      setOpenMenuRowId(null);
      setFadeMenuOpen(false);
    };
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  const toggleProgramFullscreen = () => {
    if (!programContainerRef.current) return;
    if (!document.fullscreenElement) {
      programContainerRef.current.requestFullscreen().then(() => {
        setIsProgramFullscreen(true);
      }).catch((err) => {
        console.warn('Fullscreen request denied:', err);
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsProgramFullscreen(false);
      }).catch((err) => {
        console.warn('Exit fullscreen error:', err);
      });
    }
  };

  useEffect(() => {
    const handleFsChange = () => {
      setIsProgramFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Track on-air start timestamps for live start time & stopwatch display
  useEffect(() => {
    setOnAirTimestamps((prev) => {
      const next = { ...prev };
      rundown.forEach((item) => {
        if ((item.state === 'ON_AIR' || item.state === 'TAKING_IN') && !next[item.id]) {
          next[item.id] = Date.now();
        } else if (item.state === 'OFF_AIR') {
          delete next[item.id];
        }
      });
      return next;
    });
  }, [rundown]);

  // 1-second live tick for timers and clocks
  useEffect(() => {
    const timer = setInterval(() => {
      setWorldClockTick(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const timers = JSON.parse(autoRotateConfig) as Array<{ id: string; seconds: number; slots: string[] }>;
    const intervalIds = timers
      .filter(({ slots }) => slots.length > 1)
      .map(({ id, seconds, slots }) =>
        window.setInterval(() => {
          const item = rundownForRotationRef.current.find((entry) => entry.id === id);
          if (!item || (item.state !== 'ON_AIR' && item.state !== 'TAKING_IN')) return;
          const data = { ...item.graphic.dataBindings, ...item.overrideData };
          const activeSlot = String(Number(data.nlActive) || 1);
          const activeIndex = slots.indexOf(activeSlot);
          const nextSlot = slots[(activeIndex + 1) % slots.length];
          if (nextSlot !== activeSlot) {
            updateRundownItemDataRef.current(id, 'nlActive', nextSlot);
          }
        }, Math.max(10, Math.min(25, seconds)) * 1000)
      );
    return () => intervalIds.forEach((intervalId) => window.clearInterval(intervalId));
  }, [autoRotateConfig]);

  useEffect(() => {
    if (!hasCurrencyRatesGraphic) return;

    let cancelled = false;
    let refreshing = false;
    const refreshCurrencyRates = async () => {
      if (refreshing) return;
      refreshing = true;
      try {
        const response = await fetch('/api/currency-rates/ugx');
        if (!response.ok) {
          throw new Error(`Currency rate feed returned HTTP ${response.status}.`);
        }
        const payload: unknown = await response.json();
        if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
          throw new Error('Currency rate feed returned an invalid response.');
        }
        const result = payload as {
          rates?: Record<string, unknown>;
          updatedAt?: unknown;
        };
        if (
          !result.rates ||
          typeof result.updatedAt !== 'string' ||
          !Number.isFinite(Date.parse(result.updatedAt))
        ) {
          throw new Error('Currency rate feed response is missing rates or its official rate date.');
        }

        const formatting: Array<{ code: string; key: string; digits: number }> = [
          { code: 'USD', key: 'currencyRateUSD', digits: 0 },
          { code: 'GBP', key: 'currencyRateGBP', digits: 0 },
          { code: 'KES', key: 'currencyRateKES', digits: 2 },
          { code: 'TZS', key: 'currencyRateTZS', digits: 2 },
        ];
        const formattedRates = formatting.map(({ code, key, digits }) => {
          const rate = result.rates?.[code];
          if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
            throw new Error(`Currency rate feed has no valid ${code} value.`);
          }
          return {
            key,
            value: new Intl.NumberFormat('en-UG', { maximumFractionDigits: digits }).format(rate),
          };
        });
        const updatedAt = `BOU RATES AS OF ${new Date(result.updatedAt)
          .toLocaleDateString('en-GB', {
            timeZone: 'Africa/Kampala',
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })
          .toUpperCase()} EAT`;

        if (cancelled) return;
        const currencyItems = rundownForRotationRef.current.filter((item) =>
          isCurrencyRatesGraphic(item.graphic)
        );
        for (const item of currencyItems) {
          for (const rate of formattedRates) {
            if ((item.overrideData[rate.key] ?? item.graphic.dataBindings[rate.key]) !== rate.value) {
              updateRundownItemDataRef.current(item.id, rate.key, rate.value);
            }
          }
          if (
            (item.overrideData.currencyRatesUpdatedAt ?? item.graphic.dataBindings.currencyRatesUpdatedAt) !==
            updatedAt
          ) {
            updateRundownItemDataRef.current(item.id, 'currencyRatesUpdatedAt', updatedAt);
          }
        }
      } catch (error) {
        if (!cancelled) console.error('[Currency Rates] Could not refresh the live graphic data:', error);
      } finally {
        refreshing = false;
      }
    };

    void refreshCurrencyRates();
    const timer = window.setInterval(() => void refreshCurrencyRates(), 60000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [hasCurrencyRatesGraphic]);

  // Keep references for 60fps PGM render loop
  const rundownRef = useRef(rundown);
  rundownRef.current = rundown;
  const outputConfigRef = useRef(outputConfig);
  outputConfigRef.current = outputConfig;

  // Initialize WebGL/Canvas renderer strictly for PROGRAM OUTPUT (PGM)
  useEffect(() => {
    if (!canvasRef.current) return;
    const renderer = new BroadcastRenderer(canvasRef.current);
    rendererRef.current = renderer;

    let animId: number;
    const loop = () => {
      const currentRundown = rundownRef.current;
      const currentConfig = outputConfigRef.current;

      const activeItems: {
        graphic: GraphicItem;
        data: Record<string, string>;
        onAir: boolean;
        layer?: number;
      }[] = [];

      // Program Bus (PGM LIVE ONLY): render ONLY graphics that are ON_AIR or actively transitioning
      currentRundown.forEach((item) => {
        if (item.state === 'ON_AIR' || item.state === 'TAKING_IN' || item.state === 'TAKING_OUT') {
          const transform = renderer.getTransform(item.graphic.id);
          if (item.state === 'ON_AIR') {
            if (!animationPipeline.isAnimating(item.graphic.id)) {
              transform.opacity = 1;
              transform.x = 0;
              transform.y = 0;
              transform.scale = 1;

              item.graphic.layers.forEach((layer) => {
                const lt = renderer.getLayerTransform(`${item.graphic.id}_${layer.id}`);
                lt.opacity = 1;
                lt.x = 0;
                lt.y = 0;
                lt.scale = 1;
              });
            }
          }

          activeItems.push({
            graphic: item.graphic,
            data: { ...item.graphic.dataBindings, ...item.overrideData },
            onAir: true,
            layer: item.layer ?? item.channel ?? 1,
          });
        }
      });

      renderer.renderFrame(activeItems, currentConfig);
      if (canvasRef.current) {
        frameCaptureEngine.captureProgramFrame(canvasRef.current, currentConfig.width, currentConfig.height);
      }
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      animationPipeline.killAll();
      renderer.destroy();
      rendererRef.current = null;
    };
  }, []);

  // Trigger entrance/exit animations on state transitions
  const prevStatesRef = useRef<Map<string, string>>(new Map());

  // Separate renderer for the PREVIEW monitor: shows the graphic that TAKE ON AIR would send, never the live bus
  useEffect(() => {
    if (!previewCanvasRef.current) return;
    const previewRenderer = new BroadcastRenderer(previewCanvasRef.current);
    let animId: number;
    const loop = () => {
      const target = previewTargetRef.current;
      const items = target
        ? [
            {
              graphic: target.graphic,
              data: { ...target.graphic.dataBindings, ...target.overrideData },
              onAir: true,
              layer: target.layer ?? target.channel ?? 1,
            },
          ]
        : [];
      previewRenderer.renderFrame(items, outputConfigRef.current);
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(animId);
      previewRenderer.destroy();
    };
  }, []);

  useEffect(() => {
    if (!rendererRef.current) return;
    const renderer = rendererRef.current;

    rundown.forEach((item) => {
      if (!item || !item.graphic) return;
      const transform = renderer.getTransform(item.graphic.id);
      const prevState = prevStatesRef.current.get(item.id);

      if (prevState === undefined) {
        if (item.state === 'ON_AIR') {
          transform.opacity = 1;
          transform.x = 0;
          transform.y = 0;
          transform.scale = 1;
          (item.graphic.layers || []).forEach((layer) => {
            const lt = renderer.getLayerTransform(`${item.graphic.id}_${layer.id}`);
            lt.opacity = 1;
            lt.x = 0;
            lt.y = 0;
            lt.scale = 1;
          });
        } else if (item.state === 'TAKING_IN') {
          animationPipeline.takeIn(
            item.graphic.id,
            transform,
            item.graphic.animation,
            undefined,
            item.graphic.layers || [],
            (lKey: string) => renderer.getLayerTransform(lKey)
          );
        }
      } else if (
        (item.state === 'TAKING_IN' || item.state === 'ON_AIR') &&
        prevState !== 'TAKING_IN' &&
        prevState !== 'ON_AIR'
      ) {
        animationPipeline.takeIn(
          item.graphic.id,
          transform,
          item.graphic.animation,
          undefined,
          item.graphic.layers || [],
          (lKey: string) => renderer.getLayerTransform(lKey)
        );
      } else if (item.state === 'TAKING_OUT' && prevState !== 'TAKING_OUT') {
        animationPipeline.takeOut(
          item.graphic.id,
          transform,
          item.graphic.animation,
          () => {},
          item.graphic.layers || [],
          (lKey) => renderer.getLayerTransform(lKey)
        );
      } else if (item.state === 'OFF_AIR' && prevState && prevState !== 'OFF_AIR') {
        animationPipeline.cutOut(item.graphic.id, transform);
      }

      prevStatesRef.current.set(item.id, item.state);
    });
  }, [rundown]);

  // Separate Live (ON_AIR) items vs Queued (OFF_AIR) items
  const liveItems = useMemo(() => {
    return rundown.filter((i) => i.state === 'ON_AIR' || i.state === 'TAKING_IN');
  }, [rundown]);

  const filteredRundownItems = useMemo(() => {
    return rundown.filter((item) => {
      const matchSearch =
        !queueSearch.trim() ||
        item.title.toLowerCase().includes(queueSearch.toLowerCase()) ||
        item.graphic.name.toLowerCase().includes(queueSearch.toLowerCase()) ||
        item.graphic.category.toLowerCase().includes(queueSearch.toLowerCase());
      const matchType =
        queueTypeFilter === 'all' ||
        (queueTypeFilter === 'custom' && item.graphic.isCustom) ||
        item.graphic.category === queueTypeFilter;
      const matchProg =
        rundownProgramFilter === 'all' || item.graphic.programId === rundownProgramFilter;
      return matchSearch && matchType && matchProg;
    });
  }, [rundown, queueSearch, queueTypeFilter, rundownProgramFilter]);

  const filteredQueuedItems = useMemo(() => {
    return filteredRundownItems.filter((item) => item.state !== 'ON_AIR' && item.state !== 'TAKING_IN');
  }, [filteredRundownItems]);

  // First off-air graphic ready in rundown
  const nextQueueItem: RundownItem | null = filteredQueuedItems[0] || null;

  // Currently Live graphic on Program Output
  const currentOnAirItem: RundownItem | null = useMemo(() => {
    if (liveItems.length === 0) return null;
    if (focusedLiveItemId) {
      const found = liveItems.find((i) => i.id === focusedLiveItemId);
      if (found) return found;
    }
    if (activeItemId) {
      const foundActive = liveItems.find((i) => i.id === activeItemId);
      if (foundActive) return foundActive;
    }
    return [...liveItems].sort((a, b) => (b.layer ?? b.channel ?? 1) - (a.layer ?? a.channel ?? 1))[0];
  }, [liveItems, focusedLiveItemId, activeItemId]);

  const upcomingCandidates = useMemo(() => {
    return filteredQueuedItems.slice(1);
  }, [filteredQueuedItems]);

  const safeUpcomingIdx = upcomingCandidates.length > 0
    ? Math.min(upcomingStepIndex, upcomingCandidates.length - 1)
    : 0;
  const upcomingQueueItem: RundownItem | null = upcomingCandidates[safeUpcomingIdx] || null;

  const onAirCount = liveItems.length;
  const effectiveProgramId = activeProgramId || (programs.length > 0 ? programs[0].id : '');
  const chosenProgram = programs.find((p) => p.id === effectiveProgramId) || programs[0];

  // Candidate for top-level "TAKE ON AIR" button:
  // If user selected a rundown (OFF_AIR) item, use it; otherwise use first ready item in rundown
  const selectedItem = rundown.find((i) => i.id === activeItemId) || null;
  const targetForTakeOnAir: RundownItem | null =
    selectedItem && selectedItem.state === 'OFF_AIR'
      ? selectedItem
      : nextQueueItem || upcomingQueueItem;
  previewTargetRef.current = targetForTakeOnAir;

  // Candidate for top-level "TAKE OFF" button:
  // Removes the currently focused/selected live graphic
  const targetForTakeOff: RundownItem | null = currentOnAirItem;

  const formatElapsedForItem = (item: RundownItem | null): string => {
    if (!item) return '00:00';
    const startTs = onAirTimestamps[item.id];
    if (!startTs) return '00:00';
    const diffSec = Math.max(0, Math.floor((worldClockTick - startTs) / 1000));
    const m = Math.floor(diffSec / 60);
    const s = diffSec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const formatStartTimeForItem = (item: RundownItem | null): string => {
    if (!item) return '—';
    const startTs = onAirTimestamps[item.id] || item.updatedAt;
    if (!startTs) return '—';
    try {
      return new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      }).format(new Date(startTs));
    } catch {
      return '—';
    }
  };

  // Explicit Take On Air & Take Off handlers respecting CUT / FADE transition
  const handleExplicitTakeOnAir = (item: RundownItem) => {
    onSelectRundownItem(item.id);
    onTakeIn(item);
    setFocusedLiveItemId(item.id);
  };

  const handleExplicitTakeOff = (item: RundownItem) => {
    if (selectedTransition === 'CUT') {
      onCutOut(item);
    } else {
      onTakeOut(item);
    }
  };

  // Floating (pop-out) monitor windows
  const [floatWins, setFloatWins] = useState<Partial<Record<FloatingMode, Window>>>({});
  const floatWinsRef = useRef(floatWins);
  floatWinsRef.current = floatWins;
  const [floatMessage, setFloatMessage] = useState<string | null>(null);

  const closeFloat = (mode: FloatingMode, closeWindow: boolean) => {
    const win = floatWinsRef.current[mode];
    if (closeWindow && win && !win.closed) win.close();
    setFloatWins((prev) => {
      if (!prev[mode]) return prev;
      const next = { ...prev };
      delete next[mode];
      return next;
    });
  };

  const toggleFloat = (mode: FloatingMode) => {
    const existing = floatWinsRef.current[mode];
    if (existing && !existing.closed) {
      closeFloat(mode, true);
      return;
    }
    const win = window.open('', `studio-gfx-float-${mode}`, FLOAT_WINDOW_FEATURES[mode]);
    if (!win) {
      setFloatMessage('Pop-up was blocked. Allow pop-ups for this page and try again.');
      return;
    }
    setFloatMessage(null);
    win.document.title = FLOAT_TITLES[mode];
    setFloatWins((prev) => ({ ...prev, [mode]: win }));
  };

  const floatCount = Object.keys(floatWins).length;
  useEffect(() => {
    onFloatingMonitorsChange?.(floatCount);
  }, [floatCount, onFloatingMonitorsChange]);

  useEffect(() => {
    return () => {
      Object.values(floatWinsRef.current).forEach((w) => {
        if (w && !w.closed) w.close();
      });
      onFloatingMonitorsChange?.(0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Queue Reordering Helpers
  const handlePromoteToNext = (itemId: string) => {
    if (!onReorderRundown) return;
    const target = rundown.find((i) => i.id === itemId);
    if (!target) return;
    const others = rundown.filter((i) => i.id !== itemId);
    // Place right at the front of queued items
    onReorderRundown([target, ...others]);
    setUpcomingStepIndex(0);
    onSelectRundownItem(itemId);
  };

  const handleMoveQueueItem = (itemId: string, direction: 'up' | 'down') => {
    if (!onReorderRundown) return;
    const idx = rundown.findIndex((i) => i.id === itemId);
    if (idx < 0) return;
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= rundown.length) return;
    const copy = [...rundown];
    const [removed] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, removed);
    onReorderRundown(copy);
  };

  const handleSetItemLayer = (itemId: string, newLayer: number) => {
    const clampedLayer = Math.max(1, Math.min(10, newLayer));
    if (onUpdateRundownItemLayer) {
      onUpdateRundownItemLayer(itemId, clampedLayer);
    } else {
      onUpdateRundownItemData(itemId, 'layer', String(clampedLayer));
    }
  };

  const openWorksheetPicker = (
    workbook: XLSX.WorkBook,
    title: string,
    onSelectSheet: (worksheet: XLSX.WorkSheet) => void
  ) => {
    if (workbook.SheetNames.length === 0) throw new Error('The Excel file contains no worksheets.');
    setSelectedWorksheetName(workbook.SheetNames[0]);
    setWorksheetPicker({ workbook, title, onSelectSheet });
  };

  const applyLowerThirdStories = (
    item: RundownItem,
    stories: ReturnType<typeof parseLowerThirdTextLines>,
    isFootballFixturesLBar: boolean
  ) => {
    const defaultGlobalSegment = item.overrideData?.segmentLabel ?? item.graphic.dataBindings?.segmentLabel ?? 'LIVE';
    const existingStorySlotCount = Math.max(
      isFootballFixturesLBar ? 1 : isTwoLineStoryGraphic(item.graphic) ? 2 : 3,
      ...Object.keys({ ...item.graphic.dataBindings, ...item.overrideData }).flatMap((key) => {
        const match = key.match(/^nl(?:Head|Info|Segment)(\d+)$/i);
        return match ? [Number(match[1])] : [];
      })
    );
    const importedSlotCount = Math.max(existingStorySlotCount, stories.length);
    for (let index = 0; index < importedSlotCount; index += 1) {
      const slot = index + 1;
      const story = stories[index];
      onUpdateRundownItemData(item.id, `nlSegment${slot}`, story?.segment || defaultGlobalSegment);
      onUpdateRundownItemData(item.id, `nlHead${slot}`, story?.headline || '');
      onUpdateRundownItemData(item.id, `nlInfo${slot}`, story?.description || '');
    }
    onUpdateRundownItemData(item.id, 'nlActive', '1');
  };

  const importLowerThirdWorksheet = (
    item: RundownItem,
    worksheet: XLSX.WorkSheet,
    firstRowHasHeaders: boolean
  ) => {
    try {
      const isFootballFixturesLBar = item.graphic.id === 'preset_live_football_fixtures_lbar';
      if (isLowerThirdStoryGraphic(item.graphic)) {
        const hasSegmentColumn = !isFootballFixturesLBar && !isTwoLineStoryGraphic(item.graphic);
        const stories = parseLowerThirdWorksheet(worksheet, firstRowHasHeaders, hasSegmentColumn);
        applyLowerThirdStories(item, stories, isFootballFixturesLBar);
        window.alert(`Excel file imported successfully: ${stories.length} records loaded.`);
        return;
      }

      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { defval: '', raw: false });
      const row = rows[0];
      if (!row) throw new Error('The selected worksheet has no data rows.');

      const bindingKeys = new Set([
        ...Object.keys(item.graphic.dataBindings || {}),
        ...item.graphic.layers.map((layer) => layer.dataFieldKey).filter((key): key is string => Boolean(key)),
      ]);
      const normalizedKeys = new Map(Array.from(bindingKeys, (key) => [key.toLowerCase().replace(/[^a-z0-9]/g, ''), key]));
      let importedCount = 0;
      Object.entries(row).forEach(([header, cellValue]) => {
        const normalizedHeader = header.toLowerCase().replace(/[^a-z0-9]/g, '');
        let key = normalizedKeys.get(normalizedHeader);
        const numberedLine = normalizedHeader.match(/^(?:headline|head|title)(\d+)$/);
        const numberedInfo = normalizedHeader.match(/^(?:storyinfo|information|info)(\d+)$/);
        if (isLowerThirdStoryGraphic(item.graphic)) {
          if (numberedLine) key = `nlHead${numberedLine[1]}`;
          else if (numberedInfo) key = `nlInfo${numberedInfo[1]}`;
          else if (['headline', 'head', 'title', 'mainheadline'].includes(normalizedHeader)) key = 'nlHead1';
          else if (['description', 'story', 'storyinfo', 'storyinformation', 'detail', 'subtitle'].includes(normalizedHeader)) key = 'nlInfo1';
        }
        if (!key && numberedLine) {
          const line = numberedLine[1];
          key = normalizedKeys.get(`text${line}`);
        }
        if (!key && numberedInfo) {
          const line = numberedInfo[1];
          key = normalizedKeys.get(`text${Number(line) + 2}`);
        }
        if (!key) {
          const aliases: Record<string, string> = {
            headline: 'title',
            mainheadline: 'title',
            subhead: 'subtitle',
            strap: 'subtitle',
            story: 'detail',
            storyinformation: 'detail',
            location: 'city',
          };
          key = normalizedKeys.get(aliases[normalizedHeader] || '');
        }
        const value = String(cellValue ?? '').trim();
        if (key && value) {
          onUpdateRundownItemData(item.id, key, value);
          importedCount += 1;
        }
      });

      if (importedCount === 0) {
        throw new Error('No spreadsheet headers matched this graphic’s data fields.');
      }
    } catch (error: any) {
      window.alert(error?.message || 'Could not import lower-third data from this spreadsheet.');
    }
  };

  const importLowerThirdSheet = (item: RundownItem, file: File, firstRowHasHeaders = false) => {
    const reader = new FileReader();
    const isFootballFixturesLBar = item.graphic.id === 'preset_live_football_fixtures_lbar';
    reader.onload = () => {
      try {
        if (file.name.toLowerCase().endsWith('.txt')) {
          const lines = String(reader.result || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
          if (lines.length === 0) throw new Error('The TXT file has no data lines.');

          if (isLowerThirdStoryGraphic(item.graphic)) {
            const validStories = parseLowerThirdTextLines(lines, !isFootballFixturesLBar);
            applyLowerThirdStories(item, validStories, isFootballFixturesLBar);
            return;
          }

          const scriptureGraphic = isScriptureGraphic(item.graphic);
          const textKeys = Array.from(new Set(item.graphic.layers
            .filter((layer) => layer.type === 'text' && layer.dataFieldKey)
            .sort((left, right) => left.y - right.y || left.x - right.x || left.zIndex - right.zIndex)
            .map((layer) => layer.dataFieldKey!)));
          const records = lines.map((line) => {
            if (scriptureGraphic) {
              const scriptureRecord = parseScriptureTextRecord(line);
              return {
                reference: scriptureRecord.reference,
                ...(scriptureRecord.version ? { version: scriptureRecord.version } : {}),
                ...(scriptureRecord.scriptureText ? { scripture_text: scriptureRecord.scriptureText } : {}),
              };
            }

            const values = line.split(/\s+/);
            if (values.length > textKeys.length) {
              throw new Error(
                `TXT line has ${values.length} values, but this graphic has only ${textKeys.length} text lines. Separate one value per text line with spaces.`
              );
            }
            return Object.fromEntries(textKeys.map((key, index) => [key, values[index] || '']));
          });
          if (!scriptureGraphic && Object.keys(records[0]).length === 0) {
            throw new Error('This lower third has no text lines with data fields to import into.');
          }

          Object.entries(records[0]).forEach(([key, value]) => onUpdateRundownItemData(item.id, key, value));
          const importedAt = Date.now();
          records.slice(1).reverse().forEach((record, index) => {
            onAddPresetToRundown({
              ...item.graphic,
              id: `${item.graphic.id}_txt_${importedAt}_${records.length - index - 1}`,
              dataBindings: { ...item.graphic.dataBindings, ...record },
            });
          });
          return;
        }

        let workbook: XLSX.WorkBook;
        try {
          workbook = XLSX.read(reader.result, { type: 'array' });
        } catch {
          throw new Error('This Excel file could not be read. Please select a valid .xlsx file.');
        }
        openWorksheetPicker(workbook, 'Select a worksheet to import', (worksheet) => {
          importLowerThirdWorksheet(item, worksheet, firstRowHasHeaders);
        });
      } catch (error: any) {
        window.alert(error?.message || 'Could not import lower-third data from this spreadsheet.');
      }
    };
    reader.onerror = () => window.alert('Could not read the selected import file.');
    if (file.name.toLowerCase().endsWith('.txt')) reader.readAsText(file);
    else reader.readAsArrayBuffer(file);
  };

  const handleImportLowerThirdSheet = (item: RundownItem) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.xlsx,.xls,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv,text/plain';
    input.onchange = () => {
      const file = input.files?.[0];
      if (file) importLowerThirdSheet(item, file, excelFirstRowHasHeaders);
    };
    input.click();
  };

  const handleImportSportsNewsTabData = (item: RundownItem) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.txt,.csv,.xlsx,.xls,text/plain,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      const isWorkbook = /\.(xlsx|xls)$/i.test(file.name);
      const reader = new FileReader();
      reader.onerror = () => window.alert('Could not read the detached tab data file.');
      reader.onload = () => {
        try {
          let value = '';
          if (isWorkbook) {
            if (!(reader.result instanceof ArrayBuffer)) throw new Error('Could not read the selected spreadsheet.');
            const workbook = XLSX.read(reader.result, { type: 'array' });
            openWorksheetPicker(workbook, 'Select a worksheet for sports tab text', (worksheet) => {
              const selectedValue = String(XLSX.utils.sheet_to_json<unknown[]>(worksheet, { header: 1, raw: false })
                .flat()
                .find((cell) => String(cell ?? '').trim()) ?? '').trim();
              if (!selectedValue) {
                window.alert('The selected worksheet contains no tab text.');
                return;
              }
              onUpdateRundownItemData(item.id, 'sportsNewsTabText', selectedValue);
            });
            return;
          } else {
            value = String(reader.result ?? '').split(/\r?\n/).map((line) => line.trim()).find(Boolean) || '';
          }
          if (!value) throw new Error('The selected file contains no tab text.');
          onUpdateRundownItemData(item.id, 'sportsNewsTabText', value);
        } catch (error) {
          window.alert(error instanceof Error ? error.message : 'Could not import detached tab data.');
        }
      };
      if (isWorkbook) reader.readAsArrayBuffer(file);
      else reader.readAsText(file);
    };
    input.click();
  };

  // Slideshow & Layer Content Helpers for Inline Editor
  const handleFileUploadForSlideshow = async (
    files: FileList | null,
    itemId: string,
    layer: CanvasLayer
  ) => {
    if (!files || files.length === 0) return;
    const currentSlides = [...(layer.slides || [])];
    try {
      const newSlidesToAdd = await Promise.all(
        Array.from(files).map(
          (file) =>
            new Promise<SlideItem>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => {
                const result = reader.result;
                if (typeof result !== 'string' || !result) {
                  reject(new Error(`Could not read image file "${file.name}".`));
                  return;
                }
                const cleanName = file.name.replace(/\.[^/.]+$/, '').toUpperCase();
                resolve({
                  id: `slide_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
                  url: result,
                  title: cleanName,
                  caption: cleanName,
                });
              };
              reader.onerror = () => reject(new Error(`Could not read image file "${file.name}".`));
              reader.onabort = () => reject(new Error(`Reading image file "${file.name}" was cancelled.`));
              reader.readAsDataURL(file);
            })
        )
      );

      if (onUpdateRundownItemLayerContent) {
        onUpdateRundownItemLayerContent(itemId, layer.id, {
          slides: [...currentSlides, ...newSlidesToAdd],
        });
      }
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Could not add the selected slideshow images.');
    }
  };

  const handleAddUrlSlideToLayer = (itemId: string, layer: CanvasLayer) => {
    const input = slideUrlInputs[layer.id];
    if (!input || !input.url.trim()) return;
    const currentSlides = [...(layer.slides || [])];
    const newSlide = {
      id: `url_slide_${Date.now()}`,
      url: input.url.trim(),
      title: input.title.trim() || 'PHOTO ASSET',
      caption: input.caption.trim() || 'Custom media source',
    };
    if (onUpdateRundownItemLayerContent) {
      onUpdateRundownItemLayerContent(itemId, layer.id, { slides: [...currentSlides, newSlide] });
    }
    setSlideUrlInputs((prev) => ({
      ...prev,
      [layer.id]: { url: '', title: '', caption: '' },
    }));
    setShowAddSlideUrlForm((prev) => ({ ...prev, [layer.id]: false }));
  };

  const handleUpdateSlideField = (
    itemId: string,
    layer: CanvasLayer,
    slideIndex: number,
    field: 'title' | 'caption',
    value: string
  ) => {
    const currentSlides = [...(layer.slides || [])];
    if (slideIndex < 0 || slideIndex >= currentSlides.length) return;
    currentSlides[slideIndex] = {
      ...currentSlides[slideIndex],
      [field]: value,
    };
    if (onUpdateRundownItemLayerContent) {
      onUpdateRundownItemLayerContent(itemId, layer.id, { slides: currentSlides });
    }
  };

  const handleMoveSlideInLayer = (
    itemId: string,
    layer: CanvasLayer,
    index: number,
    direction: 'up' | 'down'
  ) => {
    const currentSlides = [...(layer.slides || [])];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= currentSlides.length) return;
    const temp = currentSlides[index];
    currentSlides[index] = currentSlides[targetIndex];
    currentSlides[targetIndex] = temp;
    if (onUpdateRundownItemLayerContent) {
      onUpdateRundownItemLayerContent(itemId, layer.id, { slides: currentSlides });
    }
  };

  const handleDeleteSlideFromLayer = (
    itemId: string,
    layer: CanvasLayer,
    index: number
  ) => {
    const currentSlides = (layer.slides || []).filter((_, i) => i !== index);
    if (onUpdateRundownItemLayerContent) {
      onUpdateRundownItemLayerContent(itemId, layer.id, { slides: currentSlides });
    }
  };

  const handleUpdateSlideshowSetting = (
    itemId: string,
    layer: CanvasLayer,
    updates: Partial<CanvasLayer>
  ) => {
    if (onUpdateRundownItemLayerContent) {
      onUpdateRundownItemLayerContent(itemId, layer.id, updates);
    }
  };

  const handleFileUploadForLayer = (
    file: File | undefined,
    itemId: string,
    layerId: string,
    mediaType: 'image' | 'video'
  ) => {
    if (!file) return;
    if (file.type && mediaType === 'image' && !file.type.startsWith('image/')) {
      window.alert('Choose an image file to replace this layer.');
      return;
    }
    if (file.type && mediaType === 'video' && !file.type.startsWith('video/')) {
      window.alert('Choose a video file to replace this layer.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        onUpdateRundownItemData(itemId, layerId, result);
      }
    };
    reader.onerror = () => window.alert(`Could not read ${mediaType} file "${file.name}".`);
    reader.readAsDataURL(file);
  };

  const handleUpdateLayerText = (
    itemId: string,
    layer: CanvasLayer,
    text: string
  ) => {
    if (onUpdateRundownItemLayerContent) {
      onUpdateRundownItemLayerContent(itemId, layer.id, { text });
    }
    onUpdateRundownItemData(itemId, layer.id, text);
    if (layer.dataFieldKey) {
      onUpdateRundownItemData(itemId, layer.dataFieldKey, text);
    }
  };

  const editingItem = editingItemId ? rundown.find((i) => i.id === editingItemId) || null : null;

  const handleCopyOverlayLink = async (itemId: string) => {
    const overlayUrl = new URL('/?mode=overlay', window.location.origin);
    overlayUrl.searchParams.set('rundownItemId', itemId);

    try {
      await navigator.clipboard.writeText(overlayUrl.toString());
      setCopiedOverlayItemId(itemId);
      window.setTimeout(() => {
        setCopiedOverlayItemId((currentId) => (currentId === itemId ? null : currentId));
      }, 2000);
    } catch (error) {
      console.error('[Playout] Failed to copy rundown alpha overlay link:', error);
      window.alert('Could not copy the alpha overlay link. Check browser clipboard permissions and try again.');
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto bg-[#080c16] text-slate-100 p-3.5 gap-3.5 select-none">
      {/* =====================================================================
          TOP SECTION: SINGLE PROGRAM OUTPUT (PGM) + CONTROLS + INFO PANEL
         ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 shrink-0">
        {/* LEFT 8 COLUMNS: PROGRAM OUTPUT (PGM) WINDOW & BESIDE CONTROLS */}
        <div className="lg:col-span-12 bg-[#0d1322] border border-[#1c273e] rounded-xl p-3.5 flex flex-col justify-between shadow-lg">
          {/* Monitor Header Bar */}
          <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[#182238]">
            <div className="flex items-center gap-2.5">
              <span className="w-3.5 h-3.5 rounded-xs bg-[#ef4444] inline-block shrink-0" />
              <h2 className="text-sm font-bold text-white tracking-wide uppercase">
                PROGRAM OUTPUT (PGM)
              </h2>
              {onAirCount > 0 ? (
                <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#691926] border border-[#dc2626] text-white text-[11px] font-bold tracking-wider uppercase">
                  <span className="w-2 h-2 rounded-full bg-[#ff3b4e]" />
                  <span>LIVE</span>
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-md bg-[#151e32] border border-[#253454] text-slate-400 text-[11px] font-semibold uppercase">
                  STANDBY
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-slate-400 hidden sm:inline tabular-nums">
                {outputConfig.width || 1920}x{outputConfig.height || 1080} · {outputConfig.fps || 60}fps
              </span>
              {([
                ['program', 'Float PGM', 'Pop out the Program output in its own window'],
                ['preview', 'Float PVW', 'Pop out the Preview in its own window'],
                ['both', 'Float PGM+PVW', 'Pop out Program + Preview with Take On Air / Take Off / Cut buttons'],
              ] as [FloatingMode, string, string][]).map(([mode, label, tip]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => toggleFloat(mode)}
                  className={`px-2.5 py-1 rounded-lg border transition cursor-pointer text-xs flex items-center gap-1.5 ${
                    floatWins[mode]
                      ? 'bg-sky-600/30 border-sky-400/60 text-sky-100'
                      : 'bg-[#131c31] hover:bg-[#1a2744] text-slate-300 hover:text-white border-[#22314f]'
                  }`}
                  title={floatWins[mode] ? `Close floating window (${label})` : tip}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="text-[11px] font-medium hidden lg:inline">{label}</span>
                </button>
              ))}
              {floatMessage && <span className="text-[10px] text-amber-400">{floatMessage}</span>}
              {(Object.entries(floatWins) as [FloatingMode, Window][]).map(([mode, win]) => (
                <FloatingMonitorWindow
                  key={mode}
                  win={win}
                  mode={mode}
                  programCanvasRef={canvasRef}
                  previewCanvasRef={previewCanvasRef}
                  backgroundMode={outputConfig.backgroundMode}
                  isLive={onAirCount > 0}
                  previewTitle={targetForTakeOnAir?.title}
                  canTake={!!targetForTakeOnAir}
                  canTakeOff={onAirCount > 0}
                  transition={selectedTransition}
                  onTake={() => targetForTakeOnAir && handleExplicitTakeOnAir(targetForTakeOnAir)}
                  onTakeOff={() => (targetForTakeOff ? handleExplicitTakeOff(targetForTakeOff) : onClearAll())}
                  onCut={() => (targetForTakeOff ? onCutOut(targetForTakeOff) : onClearAll())}
                  onClosed={() => closeFloat(mode, false)}
                />
              ))}
              <button
                type="button"
                onClick={toggleProgramFullscreen}
                className="px-2.5 py-1 rounded-lg bg-[#131c31] hover:bg-[#1a2744] text-slate-300 hover:text-white border border-[#22314f] transition cursor-pointer text-xs flex items-center gap-1.5"
                title="Toggle Fullscreen Program Output"
              >
                {isProgramFullscreen ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5" />
                    <span className="text-[11px] font-medium">Exit</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span className="text-[11px] font-medium hidden sm:inline">Fullscreen</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Monitor + Program Controls Split */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr_200px] xl:grid-cols-[1fr_215px] gap-3.5 items-stretch">
            {/* PREVIEW + PROGRAM monitors side by side */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
              <div className="min-w-0">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">PREVIEW (PVW)</span>
                  <span className="text-[10px] font-mono text-slate-500 truncate ml-2">
                    {targetForTakeOnAir ? targetForTakeOnAir.title : 'EMPTY'}
                  </span>
                </div>
                <div
                  className={`relative w-full aspect-video rounded-xl overflow-hidden border border-emerald-700/50 ${
                    outputConfig.backgroundMode === 'chroma_green'
                      ? 'bg-[#00FF00]'
                      : outputConfig.backgroundMode === 'chroma_magenta'
                      ? 'bg-[#FF00FF]'
                      : outputConfig.backgroundMode === 'black'
                      ? 'bg-black'
                      : 'bg-checkerboard'
                  }`}
                >
                  <canvas
                    ref={previewCanvasRef}
                    width={1920}
                    height={1080}
                    className="w-full h-full object-contain block"
                  />
                  {!targetForTakeOnAir && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/25">
                      <div className="px-3 py-1 rounded-lg bg-[#0b101b]/85 border border-[#1e2c4a] text-[11px] font-mono text-slate-400">
                        NO GRAPHIC QUEUED
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="min-w-0">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-rose-400">PROGRAM (PGM)</span>
                  <span className="text-[10px] font-mono text-slate-500">{onAirCount > 0 ? 'LIVE' : 'STANDBY'}</span>
                </div>
            {/* 16:9 Live Program Output Canvas */}
            <div
              ref={programContainerRef}
              className={`relative w-full aspect-video rounded-xl overflow-hidden border transition-colors shadow-inner ${
                onAirCount > 0 ? 'border-[#2b3c5e]' : 'border-[#1d2842]'
              } ${
                outputConfig.backgroundMode === 'transparent' || outputConfig.backgroundMode === 'checkerboard'
                  ? 'bg-checkerboard'
                  : outputConfig.backgroundMode === 'chroma_green'
                  ? 'bg-[#00FF00]'
                  : outputConfig.backgroundMode === 'chroma_magenta'
                  ? 'bg-[#FF00FF]'
                  : 'bg-black'
              }`}
            >
              <canvas
                ref={canvasRef}
                width={1920}
                height={1080}
                className="w-full h-full object-contain block"
              />

              {/* Subtle Empty Standby Overlay when 0 graphics on air */}
              {onAirCount === 0 && (
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none bg-black/25">
                  <div className="px-3 py-1 rounded-lg bg-[#0b101b]/85 border border-[#1e2c4a] text-[11px] font-mono text-slate-400">
                    STANDBY — NOTHING ON AIR
                  </div>
                </div>
              )}
            </div>
              </div>
            </div>

            {/* Program Controls Column Beside Monitor */}
            <div className="bg-[#101829] border border-[#1d2a44] rounded-xl p-3 flex flex-col justify-between gap-2.5">
              <div className="space-y-2.5">
                {/* TAKE ON AIR — Green Primary Action */}
                <button
                  type="button"
                  onClick={() => {
                    if (targetForTakeOnAir) {
                      handleExplicitTakeOnAir(targetForTakeOnAir);
                    }
                  }}
                  disabled={!targetForTakeOnAir}
                  title={
                    targetForTakeOnAir
                      ? `Activate "${targetForTakeOnAir.title}" on the live Program Output`
                      : 'No queued graphic available to take on air'
                  }
                  className="w-full py-3.5 px-4 rounded-xl bg-[#109868] hover:bg-[#0e865b] active:bg-[#0b704c] disabled:opacity-40 disabled:pointer-events-none text-white font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition cursor-pointer border border-emerald-400/30 whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span>TAKE ON AIR</span>
                </button>

                {/* TAKE OFF — Red Action */}
                <button
                  type="button"
                  onClick={() => {
                    if (targetForTakeOff) {
                      handleExplicitTakeOff(targetForTakeOff);
                    } else {
                      onClearAll();
                    }
                  }}
                  disabled={onAirCount === 0}
                  title={
                    targetForTakeOff
                      ? `Remove "${targetForTakeOff.title}" from Program Output`
                      : 'No active graphic on air'
                  }
                  className="w-full py-3.5 px-4 rounded-xl bg-[#e11d48] hover:bg-[#be123c] active:bg-[#9f1239] disabled:opacity-40 disabled:pointer-events-none text-white font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition cursor-pointer border border-rose-400/30 whitespace-nowrap"
                >
                  <Square className="w-4 h-4 fill-current shrink-0" />
                  <span>TAKE OFF</span>
                </button>
              </div>

              <div className="border-t border-[#1c2842] my-0.5" />

              {/* Transition Controls: FADE Dropdown & CUT Button */}
              <div className="space-y-2">
                {/* FADE Selector with Duration Dropdown */}
                <div className="relative" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTransition('FADE');
                      setFadeMenuOpen((v) => !v);
                    }}
                    className={`w-full py-2.5 px-3.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-between transition cursor-pointer border ${
                      selectedTransition === 'FADE'
                        ? 'bg-[#17233b] border-sky-500/70 text-white'
                        : 'bg-[#131c30] border-[#22304d] text-slate-300 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                      <span>FADE ({transitionDuration}s)</span>
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  </button>

                  {fadeMenuOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1 rounded-xl bg-[#0e1525] border border-[#243556] shadow-xl py-1 z-30">
                      {[0.3, 0.5, 0.8, 1.2].map((dur) => (
                        <button
                          key={dur}
                          type="button"
                          onClick={() => {
                            setSelectedTransition('FADE');
                            setTransitionDuration(dur);
                            setFadeMenuOpen(false);
                          }}
                          className={`w-full px-3 py-1.5 text-left text-xs font-mono flex items-center justify-between hover:bg-[#17233b] cursor-pointer ${
                            transitionDuration === dur ? 'text-sky-400 font-bold' : 'text-slate-300'
                          }`}
                        >
                          <span>Fade Transition</span>
                          <span>{dur}s</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* CUT Button */}
                <button
                  type="button"
                  onClick={() => setSelectedTransition('CUT')}
                  className={`w-full py-2.5 px-3.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition cursor-pointer border ${
                    selectedTransition === 'CUT'
                      ? 'bg-[#17233b] border-sky-500/70 text-white'
                      : 'bg-[#131c30] border-[#22304d] text-slate-300 hover:text-white'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 text-slate-400" />
                  <span>CUT</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT 4 COLUMNS: BLANK CONTAINER (RESERVED FOR FUTURE MODULE) */}
      </div>

      <div className="bg-[#0d1322] border border-[#1c273e] rounded-xl p-4 space-y-3.5 shadow-lg">
        {/* Rundown Header & Filter Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-sm font-bold text-white tracking-wider uppercase">
              RUNDOWN
            </h2>
            <span className="px-2.5 py-0.5 rounded-md bg-[#131d33] border border-[#223254] text-xs font-mono text-slate-300 tabular-nums">
              {filteredRundownItems.length} {filteredRundownItems.length === 1 ? 'Graphic' : 'Graphics'}
            </span>
            {liveItems.length > 0 && (
              <div className="flex items-center gap-1.5 text-xs flex-wrap">
                <span className="text-slate-400">Live Channels:</span>
                {liveItems.map((li, lIdx) => (
                  <button
                    key={`${li.id}_${lIdx}`}
                    type="button"
                    onClick={() => {
                      setFocusedLiveItemId(li.id);
                      onSelectRundownItem(li.id);
                    }}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold transition cursor-pointer border ${
                      currentOnAirItem?.id === li.id
                        ? 'bg-rose-950/90 border-rose-500 text-rose-200'
                        : 'bg-[#121929] border-[#22314f] text-slate-400 hover:text-white'
                    }`}
                  >
                    CH{li.layer ?? li.channel ?? 1}/L{li.layer ?? li.channel ?? 1}: {li.title.slice(0, 16)}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search rundown..."
                value={queueSearch}
                onChange={(e) => setQueueSearch(e.target.value)}
                className="bg-[#11192b] border border-[#22314f] rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-sky-500 w-44 sm:w-52"
              />
            </div>

            {/* Show Filter */}
            {programs.length > 0 && (
              <div className="relative">
                <select
                  value={rundownProgramFilter}
                  onChange={(e) => setRundownProgramFilter(e.target.value)}
                  className="bg-[#11192b] border border-[#22314f] rounded-lg px-3 py-1.5 text-xs text-slate-200 font-medium focus:outline-none focus:border-sky-500 cursor-pointer"
                >
                  <option value="all">All Shows</option>
                  {programs.map((prog) => (
                    <option key={prog.id} value={prog.id}>
                      {prog.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Graphic Type Filter */}
            <div className="relative">
              <select
                value={queueTypeFilter}
                onChange={(e) => setQueueTypeFilter(e.target.value)}
                className="bg-[#11192b] border border-[#22314f] rounded-lg px-3 py-1.5 text-xs text-slate-200 font-medium focus:outline-none focus:border-sky-500 cursor-pointer"
              >
                <option value="all">All Types</option>
                <option value="lower_third">Lower Third</option>
                <option value="scorebug">Score Bug</option>
                <option value="ticker">News Ticker</option>
                <option value="ticker_flipper">Pop Ticker</option>
                <option value="fullscreen">Fullscreen</option>
                <option value="slideshow">Slideshow</option>
                <option value="custom">Custom Designer</option>
              </select>
            </div>

            {/* Manage Shows Button */}
            {onOpenProgramManager && (
              <button
                type="button"
                onClick={onOpenProgramManager}
                className="px-3 py-1.5 rounded-lg bg-[#131c30] hover:bg-[#1a2640] border border-[#22314f] text-slate-200 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
              >
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Manage Shows</span>
              </button>
            )}

            {/* Add Graphic to Rundown Button */}
            <button
              type="button"
              onClick={() => {
                setSelectedProgramFilter('all');
                setShowPresetModal(true);
              }}
              className="px-3.5 py-1.5 rounded-lg bg-[#1d63ed] hover:bg-[#1954cc] text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-sm whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Graphic</span>
            </button>
          </div>
        </div>

        {/* =================================================================
            RUNDOWN ITEMS LIST — EACH ITEM SHOWS ITS DETAILS, SETTINGS, SOURCES & EXPORTS BELOW
           ================================================================= */}
        {filteredRundownItems.length === 0 ? (
          <div className="rounded-xl bg-[#11192b] border border-dashed border-[#243454] p-8 flex flex-col items-center justify-center text-center gap-3">
            <div className="text-sm font-bold text-slate-200">
              No graphics in this Rundown view
            </div>
            <p className="text-xs text-slate-400 max-w-md">
              Add graphics from your saved show templates or create a new graphic in the Designer to build your broadcast rundown.
            </p>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedProgramFilter('all');
                  setShowPresetModal(true);
                }}
                className="px-4 py-2 rounded-lg bg-[#1d63ed] hover:bg-[#1954cc] text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Graphic to Rundown</span>
              </button>
              {onCreateNewInDesigner && (
                <button
                  type="button"
                  onClick={onCreateNewInDesigner}
                  className="px-4 py-2 rounded-lg bg-[#162035] hover:bg-[#1e2d4a] border border-[#28395c] text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-sky-400" />
                  <span>Create New Graphic</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {filteredRundownItems.map((rItem, idx) => {
              const isLive = rItem.state === 'ON_AIR' || rItem.state === 'TAKING_IN';
              const isSelected = activeItemId === rItem.id;
              const isNextReady = !isLive && nextQueueItem?.id === rItem.id;
              const fullRundownIdx = rundown.findIndex((x) => x.id === rItem.id);
              const isDetailsExpanded = !collapsedItemIds[rItem.id];
              const isLiveFootballGraphic = rItem.graphic.id === 'preset_live_football_lower_third';
              const isLiveFootballTicker = rItem.graphic.id === 'preset_live_europe_football_scores_ticker';
              const isFootballFixturesLBar = rItem.graphic.id === 'preset_live_football_fixtures_lbar';
              const isTvBugGraphic = !isFootballFixturesLBar && (
                rItem.graphic.id.includes('dreamtv_world_city_clock') ||
                rItem.graphic.layers.some((layer) => layer.id.startsWith('layer_dreamtv_'))
              );
              const isReplacingThisItem = replacingItemId === rItem.id;
              const currentAssignedLayer = rItem.layer ?? rItem.channel ?? 1;
              const otherLiveOnSameChannel = liveItems.find(
                (li) => li.id !== rItem.id && (li.layer ?? li.channel ?? 1) === currentAssignedLayer
              );
              const mergedData = { ...rItem.graphic.dataBindings, ...rItem.overrideData };
              const scoreFeedLeagueSources = (() => {
                try {
                  const parsed = JSON.parse(mergedData.scoreFeedLeagueSources || '[]');
                  return Array.isArray(parsed) ? parsed as Array<{ leagueId: string; leagueName: string; country?: string; source: string; aliasLeagueIds?: string[] }> : [];
                } catch {
                  return [];
                }
              })();
              const scoreFeedSelectedLeagues = (() => {
                const raw = mergedData.scoreFeedSelectedLeagues;
                if (raw === undefined) return undefined;
                try {
                  const parsed = JSON.parse(raw);
                  return Array.isArray(parsed) ? parsed.map(String) : [];
                } catch {
                  return [];
                }
              })();

              return (
                <div
                  key={`${rItem.id}_${idx}`}
                  onClick={() => onSelectRundownItem(rItem.id)}
                  className={`relative rounded-xl bg-[#11192b] border transition overflow-hidden ${
                    isLive
                      ? 'border-[#991b2b] ring-1 ring-rose-500/20'
                      : isSelected
                      ? 'border-[#3b82f6] ring-1 ring-[#3b82f6]/30'
                      : 'border-[#1f2d47] hover:border-[#2c4066]'
                  }`}
                >
                  {/* TOP ROW OF RUNDOWN CARD */}
                  <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between">
                    {/* Left Accent Strip */}
                    <div
                      className={`hidden xl:block w-1.5 self-stretch shrink-0 ${
                        isLive
                          ? 'bg-[#ef4444]'
                          : isNextReady || isSelected
                          ? 'bg-[#2563eb]'
                          : 'bg-[#64748b]'
                      }`}
                    />

                    <div className="flex-1 flex flex-col gap-3 p-3 min-w-0">
                      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 min-w-0">
                        {/* Rundown Index, Thumbnail & Title */}
                        <div className="flex items-center gap-3.5 min-w-0 flex-1">
                          <div className="flex items-center gap-2.5 w-24 shrink-0">
                            <span
                              className={`w-7 h-7 rounded-lg font-mono font-bold text-xs flex items-center justify-center shrink-0 tabular-nums border ${
                                isLive
                                  ? 'bg-[#4c1420] border-rose-500/50 text-rose-400'
                                  : isNextReady || isSelected
                                  ? 'bg-[#172b52] border-[#2563eb]/50 text-sky-400'
                                  : 'bg-[#1c2638] border-slate-600/50 text-slate-200'
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <div className="leading-tight">
                              <div
                                className={`text-xs font-extrabold uppercase tracking-wide ${
                                  isLive
                                    ? 'text-[#f87171]'
                                    : isNextReady
                                    ? 'text-sky-400'
                                    : 'text-white'
                                }`}
                              >
                                {isLive ? 'ON AIR' : isNextReady ? 'NEXT' : 'RUNDOWN'}
                              </div>
                              <div className="text-[11px] text-slate-400 whitespace-nowrap">
                                {isLive
                                  ? formatElapsedForItem(rItem)
                                  : isNextReady
                                  ? 'Ready Next'
                                  : `Item #${idx + 1}`}
                              </div>
                            </div>
                          </div>

                          <GraphicThumbnailCanvas
                            graphic={rItem.graphic}
                            overrideData={rItem.overrideData}
                            badgeText={
                              isLive
                                ? formatElapsedForItem(rItem)
                                : rItem.graphic.animation?.autoOutDuration
                                ? `00:${String(rItem.graphic.animation.autoOutDuration).padStart(2, '0')}`
                                : '00:10'
                            }
                            isOnAir={isLive}
                            className="w-36 sm:w-40 shrink-0"
                          />

                          {/* Title, Type & Live Status */}
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className="text-sm font-bold text-white truncate"
                                title={rItem.title}
                              >
                                {rItem.title}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-[#18233b] border border-[#26385e] text-[10px] font-mono font-bold text-sky-300 uppercase">
                                {formatGraphicTypeLabel(rItem.graphic.category)}
                              </span>
                              {isLive ? (
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-rose-950/90 border border-rose-500/60 text-[11px] font-bold text-rose-300">
                                  <span className="w-2 h-2 rounded-full bg-[#ef4444] animate-pulse" />
                                  <span>LIVE ON CH {currentAssignedLayer} · L{currentAssignedLayer}</span>
                                </span>
                              ) : otherLiveOnSameChannel ? (
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-950/80 border border-amber-500/50 text-[11px] font-semibold text-amber-300">
                                  <span>Will Replace &ldquo;{otherLiveOnSameChannel.title.slice(0, 22)}&rdquo; on CH {currentAssignedLayer}</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                                  <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                                  <span>Standby on CH {currentAssignedLayer} · L{currentAssignedLayer}</span>
                                </span>
                              )}
                            </div>

                            {/* PROMINENT VISIBLE CHANNEL / LAYER ASSIGNMENT BAR + REPLACE GRAPHIC BUTTON */}
                            <div
                              className="flex flex-wrap items-center gap-1.5 pt-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider mr-1">
                                Assign Channel / Layer:
                              </span>
                              {[1, 2, 3, 4, 5].map((lNum) => {
                                const isAssigned = currentAssignedLayer === lNum;
                                const liveOnThisChannel = liveItems.find(
                                  (li) => (li.layer ?? li.channel ?? 1) === lNum
                                );
                                return (
                                  <button
                                    key={lNum}
                                    type="button"
                                    onClick={() => handleSetItemLayer(rItem.id, lNum)}
                                    className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold transition cursor-pointer border flex items-center gap-1.5 ${
                                      isAssigned
                                        ? 'bg-[#1d63ed] border-sky-400 text-white shadow-sm'
                                        : 'bg-[#0b111e] hover:bg-[#17243f] border-[#26385e] text-slate-300 hover:text-white'
                                    }`}
                                    title={
                                      liveOnThisChannel
                                        ? `Assign to Channel ${lNum} / Layer ${lNum} (Currently Live: ${liveOnThisChannel.title})`
                                        : `Assign to Channel ${lNum} / Layer ${lNum}`
                                    }
                                  >
                                    {liveOnThisChannel && (
                                      <span
                                        className={`w-1.5 h-1.5 rounded-full ${
                                          liveOnThisChannel.id === rItem.id ? 'bg-white' : 'bg-rose-500'
                                        }`}
                                      />
                                    )}
                                    <span>CH{lNum} · L{lNum}</span>
                                  </button>
                                );
                              })}

                              <button
                                type="button"
                                onClick={() =>
                                  setReplacingItemId((prev) => (prev === rItem.id ? null : rItem.id))
                                }
                                className={`ml-1 px-2.5 py-1 rounded-md text-xs font-bold transition cursor-pointer border flex items-center gap-1.5 ${
                                  isReplacingThisItem
                                    ? 'bg-amber-600 border-amber-400 text-white'
                                    : 'bg-[#16223b] hover:bg-[#1f3154] border-[#2b406b] text-sky-300 hover:text-white'
                                }`}
                                title="Replace this graphic with any other graphic on this Channel / Layer"
                              >
                                <RefreshCw className="w-3 h-3" />
                                <span>Replace Graphic</span>
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Row Action Controls: Preview, Take On Air / Take Off, Collapse/Expand Details, More */}
                        <div
                          className="flex items-center gap-2 shrink-0 self-end lg:self-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewOnlyItem({
                                item: rItem,
                                roleLabel: `RUNDOWN #${idx + 1} — ${isLive ? 'ON AIR' : 'STANDBY'}`,
                              })
                            }
                            className="px-3.5 py-2 rounded-lg bg-[#162035] hover:bg-[#1e2d4a] border border-[#28395c] text-slate-200 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                            title="Preview this graphic in isolated Preview-Only surface without changing Program Output"
                          >
                            <Eye className="w-3.5 h-3.5 text-sky-400" />
                            <span>Preview</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleCopyOverlayLink(rItem.id)}
                            className={`px-3 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                              copiedOverlayItemId === rItem.id
                                ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
                                : 'bg-[#162035] hover:bg-[#1e2d4a] border-[#28395c] text-slate-200 hover:text-white'
                            }`}
                            title={`Copy transparent alpha overlay link for Rundown #${idx + 1}: ${rItem.title}`}
                          >
                            {copiedOverlayItemId === rItem.id ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-cyan-400" />
                            )}
                            <span>{copiedOverlayItemId === rItem.id ? 'Copied' : `Alpha #${idx + 1}`}</span>
                          </button>

                          {isLive ? (
                            <button
                              type="button"
                              onClick={() => handleExplicitTakeOff(rItem)}
                              className="px-4 py-2 rounded-lg bg-[#e11d48] hover:bg-[#be123c] text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-sm whitespace-nowrap"
                              title="Remove this graphic from the live Program Output"
                            >
                              <Square className="w-3.5 h-3.5 fill-current" />
                              <span>Take Off (CH{currentAssignedLayer})</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleExplicitTakeOnAir(rItem)}
                              className="px-4 py-2 rounded-lg bg-[#109868] hover:bg-[#0d855a] text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-sm whitespace-nowrap"
                              title={
                                otherLiveOnSameChannel
                                  ? `Replace "${otherLiveOnSameChannel.title}" on Channel ${currentAssignedLayer} / Layer ${currentAssignedLayer}`
                                  : `Activate this graphic on Channel ${currentAssignedLayer} / Layer ${currentAssignedLayer}`
                              }
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                              <span>
                                {otherLiveOnSameChannel
                                  ? `Replace CH${currentAssignedLayer}`
                                  : `Take On Air (CH${currentAssignedLayer})`}
                              </span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              setCollapsedItemIds((prev) => ({
                                ...prev,
                                [rItem.id]: !prev[rItem.id],
                              }))
                            }
                            className={`px-2.5 h-9 rounded-lg border flex items-center gap-1.5 text-xs font-semibold transition cursor-pointer ${
                              isDetailsExpanded
                                ? 'bg-[#1d63ed] border-sky-400 text-white'
                                : 'bg-[#162035] hover:bg-[#1e2d4a] border-[#28395c] text-slate-300 hover:text-white'
                            }`}
                            title={isDetailsExpanded
                              ? (isTvBugGraphic ? 'Hide TV Bug Settings' : 'Hide Details, Settings & Sources')
                              : (isTvBugGraphic ? 'Show TV Bug Settings' : 'Show Details, Settings & Sources')}
                          >
                            <Sliders className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Settings</span>
                            {isDetailsExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <div className="relative">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenMenuRowId((prev) =>
                                  prev === `rundown_${rItem.id}` ? null : `rundown_${rItem.id}`
                                )
                              }
                              className="w-9 h-9 rounded-lg bg-[#162035] hover:bg-[#1e2d4a] border border-[#28395c] text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
                              title="Rundown Item Options"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>

                            {openMenuRowId === `rundown_${rItem.id}` && (
                              <div className="absolute right-0 top-full mt-1 w-56 rounded-xl bg-[#0e1525] border border-[#243556] shadow-2xl py-1.5 z-40 text-xs">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuRowId(null);
                                    setReplacingItemId(rItem.id);
                                  }}
                                  className="w-full px-3 py-1.5 text-left text-sky-300 hover:bg-[#17233b] flex items-center gap-2 cursor-pointer font-semibold"
                                >
                                  <RefreshCw className="w-3.5 h-3.5" />
                                  <span>Replace with Another Graphic...</span>
                                </button>
                                {fullRundownIdx > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleMoveQueueItem(rItem.id, 'up');
                                      setOpenMenuRowId(null);
                                    }}
                                    className="w-full px-3 py-1.5 text-left text-slate-200 hover:bg-[#17233b] flex items-center gap-2 cursor-pointer"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5 text-slate-400" />
                                    <span>Move Up in Rundown</span>
                                  </button>
                                )}
                                {fullRundownIdx < rundown.length - 1 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleMoveQueueItem(rItem.id, 'down');
                                      setOpenMenuRowId(null);
                                    }}
                                    className="w-full px-3 py-1.5 text-left text-slate-200 hover:bg-[#17233b] flex items-center gap-2 cursor-pointer"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5 text-slate-400" />
                                    <span>Move Down in Rundown</span>
                                  </button>
                                )}
                                {onOpenInDesigner && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuRowId(null);
                                      onOpenInDesigner(rItem.graphic);
                                    }}
                                    className="w-full px-3 py-1.5 text-left text-slate-200 hover:bg-[#17233b] flex items-center gap-2 cursor-pointer"
                                  >
                                    <Sliders className="w-3.5 h-3.5 text-sky-400" />
                                    <span>Open in Graphic Designer</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuRowId(null);
                                    onRemoveRundownItem(rItem.id);
                                  }}
                                  className="w-full px-3 py-1.5 text-left text-rose-400 hover:bg-rose-950/40 flex items-center gap-2 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Remove from Rundown</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* INLINE REPLACE GRAPHIC DRAWER FOR THIS RUNDOWN SLOT / CHANNEL */}
                      {isReplacingThisItem && (
                        <div
                          className="rounded-xl bg-[#090f1d] border border-sky-500/50 p-3 space-y-2.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <RefreshCw className="w-3.5 h-3.5 text-sky-400" />
                              <span className="text-xs font-bold text-white">
                                Replace Graphic on Channel {currentAssignedLayer} / Layer {currentAssignedLayer}
                              </span>
                              <span className="text-[11px] text-slate-400">
                                Select any graphic below to swap into this slot:
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setReplacingItemId(null)}
                              className="px-2 py-0.5 rounded bg-[#152036] hover:bg-[#1f3050] text-slate-300 text-xs font-semibold cursor-pointer"
                            >
                              Close
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1">
                            {presets.map((preset) => {
                              const isCurrent = preset.id === rItem.graphic.id;
                              return (
                                <div
                                  key={preset.id}
                                  className={`p-2 rounded-lg border flex items-center justify-between gap-2 ${
                                    isCurrent
                                      ? 'bg-[#16243e] border-sky-500/60'
                                      : 'bg-[#11192b] border-[#1f2d47] hover:border-sky-500/40'
                                  }`}
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="text-xs font-bold text-white truncate" title={preset.name}>
                                      {preset.name}
                                    </div>
                                    <div className="text-[10px] text-slate-400 font-mono">
                                      {formatGraphicTypeLabel(preset.category)}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (onReplaceRundownItemGraphic) {
                                          onReplaceRundownItemGraphic(rItem.id, preset, false);
                                        }
                                        setReplacingItemId(null);
                                      }}
                                      className="px-2 py-1 rounded bg-[#1d63ed] hover:bg-[#1954cc] text-white text-[11px] font-bold cursor-pointer"
                                      title="Replace graphic in Rundown on this Channel/Layer"
                                    >
                                      Replace
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (onReplaceRundownItemGraphic) {
                                          onReplaceRundownItemGraphic(rItem.id, preset, true);
                                        }
                                        setReplacingItemId(null);
                                      }}
                                      className="px-2 py-1 rounded bg-[#109868] hover:bg-[#0d855a] text-white text-[11px] font-bold cursor-pointer"
                                      title="Replace and immediately Take On Air on this Channel/Layer"
                                    >
                                      Air Now
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* ===========================================================
                      DETAILS, SETTINGS, DATA SOURCES & EXPORT FEATURES BELOW GRAPHIC
                     =========================================================== */}
                  {(isLiveFootballTicker || isFootballFixturesLBar) && (
                    <LiveFootballScoresTicker
                      itemId={rItem.id}
                      autoRefreshEnabled={mergedData.scoreFeedAutoRefresh !== 'false'}
                      showControls={isDetailsExpanded}
                      isOnAir={isLive}
                      feedSource={mergedData.scoreFeedSource}
                      feedUpdatedAt={mergedData.scoreFeedUpdatedAt}
                      feedError={mergedData.scoreFeedError}
                      liveCount={Number(mergedData.scoreFeedLiveCount) || 0}
                      resultCount={Number(mergedData.scoreFeedResultCount) || 0}
                      upcomingCount={Number(mergedData.scoreFeedUpcomingCount) || 0}
                      leagueSources={scoreFeedLeagueSources}
                      selectedCompetitionIds={scoreFeedSelectedLeagues}
                      onAutoRefreshChange={(itemId, enabled) =>
                        onUpdateRundownItemData(itemId, 'scoreFeedAutoRefresh', String(enabled))
                      }
                      onCompetitionSelectionChange={(itemId, competitionIds) =>
                        (() => {
                          onUpdateRundownItemData(itemId, 'scoreFeedSelectedLeagues', JSON.stringify(competitionIds));
                          return onPullLiveFootballTickerScores?.(itemId, competitionIds);
                        })()
                      }
                      onPullScores={(itemId) => onPullLiveFootballTickerScores?.(itemId)}
                    />
                  )}
                  {isFootballFixturesLBar && isDetailsExpanded && (
                    <p className="rounded-md border border-amber-800/50 bg-amber-950/20 px-3 py-2 text-[10px] leading-relaxed text-amber-200/80">
                      Fixture feed facts are calculated from live scores and match status. The connected feed does not provide Opta possession, shots, or other advanced match statistics.
                    </p>
                  )}
                  {isDetailsExpanded && !isTvBugGraphic && (
                    <div
                      className="border-t border-[#1e2c46] bg-[#0a101d] p-4 space-y-4"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {/* Subheader Bar inside Graphic Details */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#18233a]">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded bg-[#16243e] border border-[#273d66] text-sky-300 text-[10px] font-bold uppercase tracking-wider">
                            Graphic Details, Sources &amp; Export
                          </span>
                          <span className="text-xs text-slate-400 font-mono">
                            {isLive ? '● Live Updates Active on Air' : '● Ready to Air (Offline Safe Edit)'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          {isLowerThirdStoryGraphic(rItem.graphic) && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleImportLowerThirdSheet(rItem)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-950/70 hover:bg-emerald-900 border border-emerald-700/50 text-emerald-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                                title={rItem.graphic.id === 'preset_live_football_fixtures_lbar'
                                  ? 'Import headline/description pairs: TXT uses two lines per story; spreadsheets use column A for headline and column B for description'
                                  : 'Import TXT lines or Excel columns A–C into the existing lower-third story lines'}
                              >
                                <FileSpreadsheet className="w-3.5 h-3.5" />
                                <span>Import Data</span>
                              </button>
                              <label className="flex items-center gap-1.5 text-[10px] text-slate-400">
                                <input
                                  type="checkbox"
                                  checked={excelFirstRowHasHeaders}
                                  onChange={(event) => setExcelFirstRowHasHeaders(event.target.checked)}
                                  className="h-3.5 w-3.5 accent-emerald-500"
                                />
                                Force first non-empty row as column headings
                              </label>
                            </>
                          )}
                          {onOpenInDesigner && (
                            <button
                              type="button"
                              onClick={() => onOpenInDesigner(rItem.graphic)}
                              className="px-2.5 py-1 rounded-lg bg-[#152036] hover:bg-[#1c2b48] border border-[#26385e] text-sky-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                            >
                              <Sliders className="w-3.5 h-3.5" />
                              <span>Edit Layout in Designer</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {isLiveFootballGraphic && scoreboard && onUpdateScoreboard && (
                        <FootballScoreRundownSettings scoreboard={scoreboard} onUpdate={onUpdateScoreboard} />
                      )}

                      {!isLiveFootballGraphic && <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {isScriptureGraphic(rItem.graphic) && (
                          <div className="md:col-span-2 rounded-xl border border-purple-800/50 bg-[#141021] p-3 space-y-3">
                            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-200">
                              <Church className="w-3.5 h-3.5 text-purple-400" /> Scripture Settings
                                    <select
                                      aria-label="Scripture graphic layout"
                                      value={mergedData.scriptureLayout || (rItem.graphic.layers.some((layer) => layer.id === 'layer_scripture_fullscreen_headline') ? 'fullscreen' : 'lower_third')}
                                      onChange={(event) => onChangeScriptureLayout?.(rItem.id, event.target.value as 'lower_third' | 'fullscreen')}
                                      className="ml-auto rounded border border-purple-800/60 bg-[#090e1a] px-2 py-1 text-[10px] font-semibold normal-case text-white"
                                    >
                                      <option value="lower_third">Lower Third</option>
                                      <option value="fullscreen">Full Screen</option>
                                    </select>
                            </div>
                            {(() => {
                              const match = String(mergedData.reference || 'John 3:16').match(/^(.+?)\s+(\d+):(\d+)(?:-(\d+))?$/);
                              const selectedBook = BIBLE_BOOKS.find((book) => book.name.toLowerCase() === (match?.[1] || 'John').toLowerCase()) || BIBLE_BOOKS.find((book) => book.name === 'John')!;
                              const chapter = Number(match?.[2]) || 1;
                              const verseStart = Number(match?.[3]) || 1;
                              const verseEnd = Number(match?.[4]) || 0;
                              const updateReference = (book: typeof BIBLE_BOOKS[number], nextChapter: number, startVerse: number, endVerse: number) => {
                                const range = endVerse > startVerse ? `${startVerse}-${endVerse}` : String(startVerse);
                                onUpdateRundownItemData(rItem.id, 'reference', `${book.name} ${nextChapter}:${range}`);
                              };
                              const fetchPassage = async () => {
                                const versionCode = String(mergedData.version || 'KJV').toUpperCase();
                                const version = BIBLE_VERSIONS.find((item) => item.code.toUpperCase() === versionCode) || BIBLE_VERSIONS[0];
                                try {
                                  const response = await fetch(`https://bible-api.com/${encodeURIComponent(mergedData.reference || 'John 3:16')}?translation=${version.apiTranslation}`);
                                  if (!response.ok) throw new Error('Passage could not be loaded.');
                                  const result = await response.json();
                                  const text = String(result.text || '').trim().replace(/\s+/g, ' ');
                                  if (!text) throw new Error('No text was returned for that passage.');
                                  onUpdateRundownItemData(rItem.id, 'scripture_text', text);
                                } catch (error: any) {
                                  window.alert(error?.message || 'Could not load that Bible passage.');
                                }
                              };
                              return (
                                <>
                                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                    <label className="space-y-1 text-[10px] font-semibold text-slate-400">
                                      Book
                                      <select value={selectedBook.id} onChange={(event) => {
                                        const book = BIBLE_BOOKS.find((item) => item.id === event.target.value) || selectedBook;
                                        updateReference(book, Math.min(chapter, book.chapters), 1, 0);
                                      }} className="w-full bg-[#090e1a] border border-[#302444] rounded px-2 py-1.5 text-xs text-white">
                                        {BIBLE_BOOKS.map((book) => <option key={book.id} value={book.id}>{book.name}</option>)}
                                      </select>
                                    </label>
                                    <label className="space-y-1 text-[10px] font-semibold text-slate-400">
                                      Chapter
                                      <input type="number" min="1" max={selectedBook.chapters} value={chapter} onChange={(event) => updateReference(selectedBook, Math.max(1, Math.min(selectedBook.chapters, Number(event.target.value) || 1)), verseStart, verseEnd)} className="w-full bg-[#090e1a] border border-[#302444] rounded px-2 py-1.5 text-xs text-white" />
                                    </label>
                                    <label className="space-y-1 text-[10px] font-semibold text-slate-400">
                                      Verse
                                      <input type="number" min="1" value={verseStart} onChange={(event) => updateReference(selectedBook, chapter, Math.max(1, Number(event.target.value) || 1), verseEnd)} className="w-full bg-[#090e1a] border border-[#302444] rounded px-2 py-1.5 text-xs text-white" />
                                    </label>
                                    <label className="space-y-1 text-[10px] font-semibold text-slate-400">
                                      End Verse (optional)
                                      <input type="number" min="1" value={verseEnd || ''} onChange={(event) => updateReference(selectedBook, chapter, verseStart, Number(event.target.value) || 0)} className="w-full bg-[#090e1a] border border-[#302444] rounded px-2 py-1.5 text-xs text-white" />
                                    </label>
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
                                    <label className="space-y-1 text-[10px] font-semibold text-slate-400">
                                      Bible Version
                                      <select value={String(mergedData.version || 'KJV').toUpperCase()} onChange={(event) => onUpdateRundownItemData(rItem.id, 'version', event.target.value)} className="w-full bg-[#090e1a] border border-[#302444] rounded px-2 py-1.5 text-xs text-white">
                                        {BIBLE_VERSIONS.map((version) => <option key={version.code} value={version.code.toUpperCase()}>{version.label}</option>)}
                                      </select>
                                    </label>
                                    <label className="space-y-1 text-[10px] font-semibold text-slate-400">
                                      Service / Sermon Topic
                                      <input type="text" value={mergedData.topic ?? ''} onChange={(event) => onUpdateRundownItemData(rItem.id, 'topic', event.target.value)} className="w-full bg-[#090e1a] border border-[#302444] rounded px-2.5 py-1.5 text-xs text-white" />
                                    </label>
                                    <button type="button" onClick={fetchPassage} className="px-3 py-2 rounded bg-purple-700 hover:bg-purple-600 text-white text-xs font-bold">Load Passage</button>
                                  </div>
                                </>
                              );
                            })()}
                            <label className="block space-y-1 text-[10px] font-semibold text-slate-400">
                              Scripture Text
                              <textarea
                                rows={3}
                                value={mergedData.scripture_text ?? ''}
                                onChange={(e) => onUpdateRundownItemData(rItem.id, 'scripture_text', e.target.value)}
                                className="w-full bg-[#090e1a] border border-[#302444] rounded px-2.5 py-2 text-xs text-white resize-y"
                              />
                            </label>
                          </div>
                        )}

                        {/* 1. Standard Text, Image & Slideshow Layers */}
                        {(() => {
                          const isChurchEventsGraphic = isChurchEventsSlideshowGraphic(rItem.graphic);
                          const isSpecialGraphic =
                            rItem.graphic.id.includes('dreamtv_world_city_clock') ||
                            rItem.graphic.layers.some((l) => l.id.startsWith('layer_dreamtv_')) ||
                            isBreakingNewsGraphic(rItem.graphic) ||
                            isNewsLowerGraphic(rItem.graphic) ||
                            isLowerThirdStoryGraphic(rItem.graphic) ||
                            rItem.graphic.category === 'ticker' ||
                            rItem.graphic.category === 'ticker_flipper';

                          const editableLayers = rItem.graphic.layers.filter(
                            (l) =>
                              !isSpecialGraphic &&
                              (l.type === 'text' || l.type === 'slideshow') &&
                              !l.id.startsWith('layer_dreamtv_') &&
                              l.id !== 'layer_ticker_headline' &&
                              l.id !== 'layer_ticker_badge_text'
                          );

                          const mediaLayers = rItem.graphic.layers.filter(
                            (layer) =>
                              (layer.type === 'image' || layer.type === 'video') &&
                              !layer.locked
                          );

                          if (editableLayers.length === 0 && mediaLayers.length === 0) return null;

                          const textLayers = editableLayers.filter((l) => l.type === 'text');
                          const slideshowLayers = editableLayers.filter((l) => l.type === 'slideshow');

                          return (
                            <div className="md:col-span-2 space-y-3">
                              {textLayers.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                  {textLayers.map((layer) => {
                                    const currentVal =
                                      rItem.overrideData?.[layer.id] ??
                                      (layer.dataFieldKey ? rItem.overrideData?.[layer.dataFieldKey] : undefined) ??
                                      (layer.dataFieldKey ? rItem.graphic.dataBindings?.[layer.dataFieldKey] : undefined) ??
                                      layer.text ??
                                      '';

                                    const layerFamily = layer.fontFamily || 'Roboto';
                                    const overflow = textOverflows(
                                      currentVal,
                                      { width: layer.width, height: layer.height, lineHeight: 1 },
                                      layer.fontSize || 24,
                                      (s) =>
                                        `${layer.fontStyle === 'italic' ? 'italic ' : ''}${layer.fontWeight || '600'} ${s}px ${
                                          /[,'"]/.test(layerFamily) ? layerFamily : `'${layerFamily}', sans-serif`
                                        }`,
                                      Boolean(layer.textWrap || currentVal.includes('\n') || layer.height > (layer.fontSize || 24) * 1.8)
                                    );

                                    return (
                                      <div
                                        key={layer.id}
                                        className={`bg-[#11192b] p-2.5 rounded-lg border ${
                                          overflow ? 'border-red-500' : 'border-[#1f2d47]'
                                        }`}
                                      >
                                        <label className="text-[10px] font-bold text-slate-300 uppercase block mb-1">
                                          {layer.name || 'Text Layer'}
                                        </label>
                                        <input
                                          type="text"
                                          value={currentVal}
                                          onChange={(e) => handleUpdateLayerText(rItem.id, layer, e.target.value)}
                                          className={`w-full bg-[#090e1a] border rounded px-2.5 py-1.5 text-xs text-white focus:outline-none ${
                                            overflow ? 'border-red-500 focus:border-red-500' : 'border-[#22314f] focus:border-sky-500'
                                          }`}
                                        />
                                        {overflow && (
                                          <div className="mt-1 text-[10px] font-bold text-red-400">
                                            ALERT: text exceeds the template space and will be shrunk.
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}

                              {mediaLayers.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  {mediaLayers.map((layer) => {
                                    const currentMedia =
                                      rItem.overrideData?.[layer.id] ??
                                      (layer.dataFieldKey ? rItem.overrideData?.[layer.dataFieldKey] : undefined) ??
                                      (layer.type === 'video' ? layer.videoUrl : layer.imageUrl) ??
                                      '';
                                    const isVideo = layer.type === 'video';
                                    return (
                                      <div
                                        key={layer.id}
                                        className="bg-[#11192b] p-2.5 rounded-lg border border-[#1f2d47] flex items-center gap-3"
                                      >
                                        <div className="w-12 h-12 rounded bg-black border border-slate-700 overflow-hidden shrink-0 flex items-center justify-center">
                                          {currentMedia && !isVideo ? (
                                            <img src={currentMedia} alt="" className="w-full h-full object-contain" />
                                          ) : currentMedia ? (
                                            <Film className="w-4 h-4 text-slate-300" />
                                          ) : (
                                            isVideo
                                              ? <Film className="w-4 h-4 text-slate-500" />
                                              : <ImageIcon className="w-4 h-4 text-slate-500" />
                                          )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <div className="text-xs font-bold text-slate-200 truncate mb-1">
                                            {layer.name || (isVideo ? 'Video Asset' : 'Image Asset')}
                                          </div>
                                          <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#1d63ed] hover:bg-[#1954cc] text-white text-[11px] font-semibold cursor-pointer">
                                            <Upload className="w-3 h-3" />
                                            <span>Replace {isVideo ? 'Video' : 'Image'}</span>
                                            <input
                                              type="file"
                                              accept={isVideo ? 'video/*' : 'image/*'}
                                              className="hidden"
                                              onChange={(e) => {
                                                handleFileUploadForLayer(
                                                  e.target.files?.[0],
                                                  rItem.id,
                                                  layer.id,
                                                  isVideo ? 'video' : 'image'
                                                );
                                                e.target.value = '';
                                              }}
                                            />
                                          </label>
                                          <div className="mt-1 text-[10px] text-slate-500">
                                            Replaces media for this rundown item only.
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}

                              {slideshowLayers.length > 0 && (
                                <div className="space-y-3">
                                  {slideshowLayers.map((layer) => {
                                    const currentSlides = layer.slides || [];
                                    const isFormOpen = Boolean(showAddSlideUrlForm[layer.id]);
                                    const urlState = slideUrlInputs[layer.id] || { url: '', title: '', caption: '' };

                                    return (
                                      <div
                                        key={layer.id}
                                        className="bg-[#11192b] p-3 rounded-xl border border-[#22314f] space-y-3"
                                      >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          <span className="text-xs font-bold text-white flex items-center gap-2">
                                            <Film className="w-4 h-4 text-sky-400" />
                                            <span>
                                              {isChurchEventsGraphic ? 'Image Sources' : layer.name || 'Slideshow'}
                                              {' '}({currentSlides.length})
                                            </span>
                                          </span>
                                          <div className="flex items-center gap-2">
                                            <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#1d63ed] text-white text-xs font-semibold cursor-pointer">
                                              <Upload className="w-3.5 h-3.5" />
                                              <span>Add Images</span>
                                              <input
                                                type="file"
                                                accept="image/*"
                                                multiple
                                                className="hidden"
                                                onChange={(e) => {
                                                  handleFileUploadForSlideshow(e.target.files, rItem.id, layer);
                                                  e.target.value = '';
                                                }}
                                              />
                                            </label>
                                            {!isChurchEventsGraphic && (
                                              <>
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    setShowAddSlideUrlForm((prev) => ({
                                                      ...prev,
                                                      [layer.id]: !prev[layer.id],
                                                    }))
                                                  }
                                                  className="px-2.5 py-1 rounded-lg bg-[#16223b] border border-[#26385e] text-xs text-slate-200 cursor-pointer"
                                                >
                                                  {isFormOpen ? 'Close URL' : '+ Image URL'}
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    setRundownSlideshowModalItem({ itemId: rItem.id, layer })
                                                  }
                                                  className="px-2.5 py-1 rounded-lg bg-[#16223b] border border-[#26385e] text-xs text-sky-300 cursor-pointer"
                                                >
                                                  Studio Modal
                                                </button>
                                              </>
                                            )}
                                          </div>
                                        </div>

                                        {!isChurchEventsGraphic && isFormOpen && (
                                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-2.5 rounded-lg bg-[#090e1a] border border-[#1f2d47]">
                                            <input
                                              type="text"
                                              placeholder="Image URL (https://...)"
                                              value={urlState.url}
                                              onChange={(e) =>
                                                setSlideUrlInputs((prev) => ({
                                                  ...prev,
                                                  [layer.id]: { ...urlState, url: e.target.value },
                                                }))
                                              }
                                              className="bg-[#11192b] border border-[#22314f] rounded px-2 py-1 text-xs text-white"
                                            />
                                            <input
                                              type="text"
                                              placeholder="Slide Title"
                                              value={urlState.title}
                                              onChange={(e) =>
                                                setSlideUrlInputs((prev) => ({
                                                  ...prev,
                                                  [layer.id]: { ...urlState, title: e.target.value },
                                                }))
                                              }
                                              className="bg-[#11192b] border border-[#22314f] rounded px-2 py-1 text-xs text-white"
                                            />
                                            <button
                                              type="button"
                                              onClick={() => handleAddUrlSlideToLayer(rItem.id, layer)}
                                              className="px-3 py-1 rounded bg-[#1d63ed] text-white text-xs font-bold cursor-pointer"
                                            >
                                              Insert Slide
                                            </button>
                                          </div>
                                        )}

                                        {isChurchEventsGraphic ? (
                                          currentSlides.length > 0 ? (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                              {currentSlides.map((slide, sIdx) => (
                                                <div
                                                  key={slide.id || sIdx}
                                                  className="overflow-hidden rounded-lg border border-[#26385e] bg-[#090e1a]"
                                                >
                                                  <div
                                                    className="h-28 flex items-center justify-center bg-[linear-gradient(45deg,#11192b_25%,transparent_25%,transparent_75%,#11192b_75%),linear-gradient(45deg,#11192b_25%,transparent_25%,transparent_75%,#11192b_75%)] bg-[length:16px_16px] bg-[position:0_0,8px_8px]"
                                                  >
                                                    <img
                                                      src={slide.url}
                                                      alt={slide.title || `Image ${sIdx + 1}`}
                                                      className="h-full w-full object-contain"
                                                    />
                                                  </div>
                                                  <div className="p-2">
                                                    <div className="flex items-center justify-between text-[10px] font-semibold text-slate-400">
                                                      <span>Image {sIdx + 1}</span>
                                                      <div className="flex items-center gap-1">
                                                        <button
                                                          type="button"
                                                          onClick={() =>
                                                            handleMoveSlideInLayer(rItem.id, layer, sIdx, 'up')
                                                          }
                                                          disabled={sIdx === 0}
                                                          aria-label={`Move image ${sIdx + 1} earlier`}
                                                          className="p-1 text-slate-400 hover:text-white disabled:opacity-30"
                                                        >
                                                          <ArrowUp className="h-3.5 w-3.5" />
                                                        </button>
                                                        <button
                                                          type="button"
                                                          onClick={() =>
                                                            handleMoveSlideInLayer(rItem.id, layer, sIdx, 'down')
                                                          }
                                                          disabled={sIdx === currentSlides.length - 1}
                                                          aria-label={`Move image ${sIdx + 1} later`}
                                                          className="p-1 text-slate-400 hover:text-white disabled:opacity-30"
                                                        >
                                                          <ArrowDown className="h-3.5 w-3.5" />
                                                        </button>
                                                        <button
                                                          type="button"
                                                          onClick={() =>
                                                            handleDeleteSlideFromLayer(rItem.id, layer, sIdx)
                                                          }
                                                          aria-label={`Remove image ${sIdx + 1}`}
                                                          className="p-1 text-rose-400 hover:text-rose-300"
                                                        >
                                                          <Trash2 className="h-3.5 w-3.5" />
                                                        </button>
                                                      </div>
                                                    </div>
                                                  </div>
                                                </div>
                                              ))}
                                            </div>
                                          ) : (
                                            <div className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[#35496f] bg-[#090e1a] px-4 py-5 text-center">
                                              <ImageIcon className="h-5 w-5 text-sky-400" />
                                              <span className="text-xs text-slate-300">
                                                Add images here to replace the banner artwork in the slideshow frame.
                                              </span>
                                              <span className="text-[10px] text-slate-500">
                                                Transparent areas reveal the original artwork.
                                              </span>
                                            </div>
                                          )
                                        ) : currentSlides.length > 0 && (
                                          <div className="space-y-1.5 max-h-48 overflow-y-auto">
                                            {currentSlides.map((slide, sIdx) => (
                                              <div
                                                key={slide.id || sIdx}
                                                className="flex items-center gap-2 p-1.5 rounded bg-[#090e1a] border border-[#1c2842]"
                                              >
                                                <img
                                                  src={slide.url}
                                                  alt=""
                                                  className="w-12 h-8 rounded object-contain shrink-0"
                                                />
                                                <input
                                                  type="text"
                                                  value={slide.title || ''}
                                                  onChange={(e) =>
                                                    handleUpdateSlideField(rItem.id, layer, sIdx, 'title', e.target.value)
                                                  }
                                                  placeholder="Title"
                                                  className="flex-1 bg-[#11192b] border border-[#22314f] rounded px-2 py-1 text-xs text-white"
                                                />
                                                <input
                                                  type="text"
                                                  value={slide.caption || ''}
                                                  onChange={(e) =>
                                                    handleUpdateSlideField(rItem.id, layer, sIdx, 'caption', e.target.value)
                                                  }
                                                  placeholder="Caption"
                                                  className="flex-1 bg-[#11192b] border border-[#22314f] rounded px-2 py-1 text-xs text-slate-300"
                                                />
                                                <button
                                                  type="button"
                                                  onClick={() => handleMoveSlideInLayer(rItem.id, layer, sIdx, 'up')}
                                                  disabled={sIdx === 0}
                                                  className="p-1 text-slate-400 hover:text-white disabled:opacity-30"
                                                >
                                                  <ArrowUp className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => handleMoveSlideInLayer(rItem.id, layer, sIdx, 'down')}
                                                  disabled={sIdx === currentSlides.length - 1}
                                                  className="p-1 text-slate-400 hover:text-white disabled:opacity-30"
                                                >
                                                  <ArrowDown className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => handleDeleteSlideFromLayer(rItem.id, layer, sIdx)}
                                                  className="p-1 text-rose-400 hover:text-rose-300"
                                                >
                                                  <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                              </div>
                                            ))}
                                          </div>
                                        )}

                                        <div className={`grid grid-cols-2 ${isChurchEventsGraphic ? 'sm:grid-cols-3' : 'sm:grid-cols-4'} gap-2 pt-2 border-t border-[#1c2842] text-xs`}>
                                          <div>
                                            {isChurchEventsGraphic ? (
                                              <>
                                                <label className="text-[10px] text-slate-400 block mb-1">
                                                  Transition
                                                </label>
                                                <div className="rounded border border-[#22314f] px-2 py-1 text-xs text-slate-200">
                                                  Fly right (in and out)
                                                </div>
                                              </>
                                            ) : (
                                              <>
                                                <label className="text-[10px] text-slate-400 block mb-1">
                                                  Transition
                                                </label>
                                                <select
                                                  value={layer.slideshowTransition || 'crossfade'}
                                                  onChange={(e) =>
                                                    handleUpdateSlideshowSetting(rItem.id, layer, {
                                                      slideshowTransition: e.target.value as any,
                                                    })
                                                  }
                                                  className="w-full bg-[#090e1a] border border-[#22314f] rounded px-2 py-1 text-xs text-white"
                                                >
                                                  <option value="crossfade">Crossfade</option>
                                                  <option value="slide_left">Slide Left</option>
                                                  <option value="slide_right">Slide Right</option>
                                                  <option value="zoom_in">Zoom In</option>
                                                </select>
                                              </>
                                            )}
                                          </div>
                                          <div>
                                            <label className="text-[10px] text-slate-400 block mb-1">
                                              Dwell ({layer.slideDuration || 5}s)
                                            </label>
                                            <input
                                              type="range"
                                              min="1.5"
                                              max="15"
                                              step="0.5"
                                              value={layer.slideDuration || 5}
                                              onChange={(e) =>
                                                handleUpdateSlideshowSetting(rItem.id, layer, {
                                                  slideDuration: Number(e.target.value),
                                                })
                                              }
                                              className="w-full accent-sky-500"
                                            />
                                          </div>
                                          {!isChurchEventsGraphic && (
                                            <div className="flex items-center justify-between pt-3">
                                              <span className="text-xs text-slate-300">Captions</span>
                                              <input
                                                type="checkbox"
                                                checked={layer.showCaptions !== false}
                                                onChange={(e) =>
                                                  handleUpdateSlideshowSetting(rItem.id, layer, {
                                                    showCaptions: e.target.checked,
                                                  })
                                                }
                                                className="w-4 h-4 accent-sky-500"
                                              />
                                            </div>
                                          )}
                                          <div className="flex items-center justify-between pt-3">
                                            <span className="text-xs text-slate-300">Auto rotate</span>
                                            <input
                                              type="checkbox"
                                              checked={layer.slideshowAutoRotate !== false}
                                              onChange={(e) =>
                                                handleUpdateSlideshowSetting(rItem.id, layer, {
                                                  slideshowAutoRotate: e.target.checked,
                                                })
                                              }
                                              className="w-4 h-4 accent-sky-500"
                                            />
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        {isLowerThirdStoryGraphic(rItem.graphic) && (() => {
                          const active = mergedData.nlActive || '1';
                          const isNewsBoard = isNewsBoardGraphic(rItem.graphic);
                          const isTwoLineTemplate = isTwoLineStoryGraphic(rItem.graphic);
                          const hasSegmentField =
                            !isTwoLineTemplate &&
                            rItem.graphic.id !== 'preset_entertainment_lower' &&
                            rItem.graphic.name !== 'Entertainment Lower';
                          const isAutoRotating =
                            !isFootballFixturesLBar && mergedData.nlAutoRotate === 'true';
                          const sportsNewsTabVisible = mergedData.sportsNewsTabVisible !== 'false';
                          const rotateSeconds = Math.max(5, Math.min(50, Number(mergedData.nlRotateSeconds) || 15));
                          const storyLayers = getLowerThirdStoryLayers(rItem.graphic);
                          const storySlotCount = isNewsBoard || isFootballFixturesLBar ? 1 : Math.max(
                            isTwoLineTemplate ? 2 : 3,
                            ...Object.keys(mergedData).flatMap((key) => {
                              const match = key.match(/^nl(?:Head|Info)(\d+)$/i);
                              return match ? [Number(match[1])] : [];
                            })
                          );
                          const inputCls =
                            'w-full bg-[#090e1a] border border-[#22314f] rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500';
                          const over = (text: string, l?: CanvasLayer) => {
                            if (!l || !text) return false;
                            return textOverflows(
                              text,
                              { width: l.width - 10, height: l.height },
                              Math.min(l.fontSize || 40, l.height),
                              (s) => `${l.fontWeight || '800'} ${s}px 'Plus Jakarta Sans', 'Inter', 'Segoe UI', sans-serif`
                            );
                          };
                          return (
                            <div className="md:col-span-2 space-y-2 overflow-x-auto">
                              {isFootballFixturesLBar && (
                                <div className="flex min-w-[560px] flex-wrap items-end gap-2 rounded-lg border border-blue-800/60 bg-[#11192b] p-3">
                                  <div className="flex min-w-[220px] flex-1 flex-col gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                                    Detached Sports News Tab (Independent Content)
                                    <input
                                      type="text"
                                      aria-label="Detached sports news tab content"
                                      value={mergedData.sportsNewsTabText ?? 'SPORTS NEWS'}
                                      onChange={(event) =>
                                        onUpdateRundownItemData(rItem.id, 'sportsNewsTabText', event.target.value)
                                      }
                                      className={inputCls}
                                    />
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleImportSportsNewsTabData(rItem)}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-700/60 bg-emerald-950/60 px-3 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-900"
                                  >
                                    <FileSpreadsheet className="h-3.5 w-3.5" />
                                    IMPORT TAB DATA
                                  </button>
                                  <button
                                    type="button"
                                    aria-pressed={sportsNewsTabVisible}
                                    onClick={() =>
                                      onUpdateRundownItemData(
                                        rItem.id,
                                        'sportsNewsTabVisible',
                                        sportsNewsTabVisible ? 'false' : 'true'
                                      )
                                    }
                                    className={`rounded-lg border px-3 py-2 text-xs font-bold ${
                                      sportsNewsTabVisible
                                        ? 'border-blue-400 bg-blue-700 text-white'
                                        : 'border-[#334766] bg-[#090e1a] text-slate-300 hover:text-white'
                                    }`}
                                  >
                                    {sportsNewsTabVisible ? 'TAB SHOWN' : 'SHOW TAB'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onUpdateRundownItemData(rItem.id, 'sportsNewsTabVisible', 'true');
                                    }}
                                    className="rounded-lg border border-emerald-500/70 bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-600"
                                  >
                                    SHOW CONTENT
                                  </button>
                                  <span className="basis-full text-[10px] text-slate-500">
                                    This tab text is separate from the imported lower-third headline and description.
                                  </span>
                                </div>
                              )}
                              {!isNewsBoard && !isFootballFixturesLBar && <div className="flex min-w-[560px] flex-wrap items-center gap-3 rounded-lg border border-[#1f2d47] bg-[#11192b] px-3 py-2">
                                <button
                                  type="button"
                                  aria-pressed={isAutoRotating}
                                  onClick={() =>
                                    onUpdateRundownItemData(rItem.id, 'nlAutoRotate', isAutoRotating ? 'false' : 'true')
                                  }
                                  className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                                    isAutoRotating
                                      ? 'border-emerald-400 bg-emerald-600 text-white'
                                      : 'border-[#334766] bg-[#090e1a] text-slate-300 hover:text-white'
                                  }`}
                                >
                                  Auto-Rotate {isAutoRotating ? 'ON' : 'OFF'}
                                </button>
                                <label className="flex min-w-0 flex-1 items-center gap-2 text-xs text-slate-300">
                                  <span className="whitespace-nowrap">Rotation interval</span>
                                  <input
                                    type="range"
                                    min="5"
                                    max="50"
                                    step="5"
                                    value={rotateSeconds}
                                    aria-label="Lower-third story rotation interval"
                                    onChange={(event) =>
                                      onUpdateRundownItemData(rItem.id, 'nlRotateSeconds', event.target.value)
                                    }
                                    className="min-w-24 flex-1 accent-sky-500"
                                  />
                                  <span className="w-10 whitespace-nowrap text-right font-mono font-bold text-sky-300">
                                    {rotateSeconds}s
                                  </span>
                                </label>
                                <span className="text-[10px] text-slate-500">5–50s · rotates filled lines while on air</span>
                              </div>}
                              {isFootballFixturesLBar && (
                                <div className="min-w-[560px] space-y-2 rounded-lg border border-[#1f2d47] bg-[#11192b] p-3">
                                  <label className="flex items-center gap-3 text-xs text-slate-300">
                                    <span className="w-36 shrink-0 font-bold uppercase tracking-wide">Line 1 · Headline</span>
                                    <input
                                      type="text"
                                      aria-label="Line 1 headline"
                                      placeholder="Enter headline"
                                      value={mergedData.nlHead1 ?? ''}
                                      onChange={(event) =>
                                        onUpdateRundownItemData(rItem.id, 'nlHead1', event.target.value)
                                      }
                                      className={`${inputCls} ${over(mergedData.nlHead1 ?? '', storyLayers[0]) ? 'border-red-500' : ''}`}
                                    />
                                  </label>
                                  <label className="flex items-center gap-3 text-xs text-slate-300">
                                    <span className="w-36 shrink-0 font-bold uppercase tracking-wide">Line 2 · Description</span>
                                    <input
                                      type="text"
                                      aria-label="Line 2 description"
                                      placeholder="Enter description"
                                      value={mergedData.nlInfo1 ?? ''}
                                      onChange={(event) =>
                                        onUpdateRundownItemData(rItem.id, 'nlInfo1', event.target.value)
                                      }
                                      className={`${inputCls} ${over(mergedData.nlInfo1 ?? '', storyLayers[1]) ? 'border-red-500' : ''}`}
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() => onUpdateRundownItemData(rItem.id, 'nlActive', '1')}
                                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                                  >
                                    SHOW LOWER THIRD
                                  </button>
                                </div>
                              )}
                              {!isFootballFixturesLBar && Array.from({ length: storySlotCount }, (_, index) => String(index + 1)).map((n) => {
                                const head = getLowerThirdStoryValue(rItem.graphic, mergedData, Number(n), 'headline');
                                const info = getLowerThirdStoryValue(rItem.graphic, mergedData, Number(n), 'description');
                                const hOver = over(head, storyLayers[0]);
                                const iOver = over(info, storyLayers[1]);
                                const isActive = active === n;
                                return (
                                  <div
                                    key={n}
                                    className={`grid min-w-[560px] ${
                                      isNewsBoard
                                        ? 'grid-cols-2'
                                        : hasSegmentField
                                        ? 'grid-cols-[3.5rem_minmax(120px,1fr)_minmax(0,1.25fr)_minmax(0,1.25fr)_auto]'
                                        : 'grid-cols-[3.5rem_minmax(0,1.25fr)_minmax(0,1.25fr)_auto]'
                                    } items-center gap-2 bg-[#11192b] p-2 rounded-lg border ${
                                      isActive ? 'border-sky-500' : 'border-[#1f2d47]'
                                    }`}
                                  >
                                    {!isNewsBoard && (
                                      <label className="truncate text-[10px] font-bold uppercase text-slate-300">
                                        {isFootballFixturesLBar ? `Story ${n}` : `Line ${n}`}
                                      </label>
                                    )}
                                    {hasSegmentField && <label className="flex min-w-0 items-center gap-1.5">
                                      <span className="shrink-0 text-[9px] font-bold uppercase tracking-wide text-slate-500">
                                          Location / Segment
                                      </span>
                                      <input
                                        type="text"
                                        aria-label={`Line ${n} location or segment`}
                                        placeholder="LIVE"
                                        value={mergedData[`nlSegment${n}`] ?? mergedData.segmentLabel ?? 'LIVE'}
                                        onChange={(e) => onUpdateRundownItemData(rItem.id, `nlSegment${n}`, e.target.value)}
                                        className={`${inputCls} min-w-0`}
                                      />
                                    </label>}
                                    <label className="flex min-w-0 items-center gap-1.5">
                                      <span className="shrink-0 text-[9px] font-bold uppercase tracking-wide text-slate-500">
                                          Headline
                                      </span>
                                      <input
                                        type="text"
                                        aria-label={`Line ${n} headline`}
                                        placeholder="Enter headline"
                                        value={head}
                                        onChange={(e) => onUpdateRundownItemData(rItem.id, `nlHead${n}`, e.target.value)}
                                        className={`${inputCls} min-w-0 ${hOver ? 'border-red-500' : ''}`}
                                      />
                                    </label>
                                    <label className="flex min-w-0 items-center gap-1.5">
                                      <span className="shrink-0 text-[9px] font-bold uppercase tracking-wide text-slate-500">
                                          Description
                                      </span>
                                      <input
                                        type="text"
                                        aria-label={`Line ${n} description`}
                                        placeholder="Enter description"
                                        value={info}
                                        onChange={(e) => onUpdateRundownItemData(rItem.id, `nlInfo${n}`, e.target.value)}
                                        className={`${inputCls} min-w-0 ${iOver ? 'border-red-500' : ''}`}
                                      />
                                    </label>
                                    {!isNewsBoard && !isFootballFixturesLBar && <button
                                      type="button"
                                      onClick={() => onUpdateRundownItemData(rItem.id, 'nlActive', n)}
                                      className={`whitespace-nowrap px-3 py-1 rounded text-[11px] font-bold ${
                                        isActive ? 'bg-emerald-600 text-white' : 'bg-[#1d63ed] hover:bg-[#1954cc] text-white'
                                      }`}
                                    >
                                      {isActive ? 'SHOWING' : 'SHOW'}
                                    </button>}
                                    {(hOver || iOver) && (
                                      <div className={`${hasSegmentField ? 'col-span-4' : 'col-span-3'} text-[10px] font-bold text-red-400`}>
                                        ALERT: text exceeds the template space and will be shrunk.
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                              {!isNewsBoard && <button
                                type="button"
                                onClick={() => {
                                  const nextSlot = storySlotCount + 1;
                                  onUpdateRundownItemData(rItem.id, `nlHead${nextSlot}`, '');
                                  onUpdateRundownItemData(rItem.id, `nlInfo${nextSlot}`, '');
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1d63ed] hover:bg-[#1954cc] text-white text-xs font-semibold"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Add Story Line</span>
                              </button>}
                            </div>
                          );
                        })()}


                        {/* 2. News Ticker & Pop-Ticker Story Headlines + RSS/Web Sources + Excel Export */}
                        {!isLiveFootballTicker && !isScriptureGraphic(rItem.graphic) &&
                          (rItem.graphic.category === 'ticker' ||
                          rItem.graphic.category === 'ticker_flipper' ||
                          rItem.graphic.id.includes('ticker') ||
                          isFootballFixturesLBar ||
                          rItem.graphic.layers.some((l) => l.type === 'ticker_text') ||
                          mergedData.headline !== undefined ||
                          mergedData.tickerStories !== undefined) && (() => {
                          const rawHeadline = isFootballFixturesLBar
                            ? mergedData.sportsNewsTicker ?? mergedData.tickerStories ?? mergedData.headline ?? ''
                            : mergedData.headline ?? mergedData.tickerStories ?? '';
                          const parsedStoryLines =
                            rawHeadline.length > 0
                              ? rawHeadline.split(/\s*(?:\/{2}|\|{2}|•|\n)\s*/)
                              : [''];
                          const storyLines = parsedStoryLines.length > 0 ? parsedStoryLines : [''];

                          const updateAllStories = (newStories: string[], newCats?: string[]) => {
                            // Keep categories aligned with stories; manual edits keep the category of unchanged lines
                            const oldCats = parseStoryCategories(mergedData.storyCategories);
                            const oldMap = new Map<string, string>();
                            storyLines.forEach((s, i) => oldMap.set(s, oldCats[i] || ''));
                            const pairs = newStories
                              .map((s, i) => ({ s, c: newCats ? newCats[i] || '' : oldMap.get(s) || '' }))
                              .filter((p) => !p.s.includes('?') && !p.s.includes('？'));
                            const joined = pairs.map((p) => p.s).join(' // ');
                            onUpdateRundownItemData(rItem.id, 'headline', joined);
                            onUpdateRundownItemData(rItem.id, 'tickerStories', joined);
                            if (isFootballFixturesLBar) {
                              onUpdateRundownItemData(rItem.id, 'sportsNewsTicker', joined);
                            }
                            onUpdateRundownItemData(rItem.id, 'storyCategories', pairs.map((p) => p.c).join(' // '));
                          };

                          const activeMode =
                            (mergedData.tickerMode as 'scroll' | 'flipper') ??
                            (rItem.graphic.category === 'ticker_flipper' || isFootballFixturesLBar ? 'flipper' : 'scroll');
                          const heldIndex =
                            mergedData.holdStoryIndex !== undefined && mergedData.holdStoryIndex !== ''
                              ? Number(mergedData.holdStoryIndex)
                              : undefined;

                          const tickerLayer = rItem.graphic.layers.find(
                            (l) => l.type === 'ticker_text' || l.id === 'layer_ticker_headline'
                          );
                          const tickerFont = (s: number) => `600 ${s}px 'Plus Jakarta Sans', 'Inter', 'Segoe UI', sans-serif`;
                          // Pop tickers show one story at a time; leave room for the badge and clock
                          const longStories =
                            activeMode === 'flipper' && tickerLayer
                              ? storyLines
                                  .map((s, i) => ({ s: s.toUpperCase(), i }))
                                  .filter(({ s }) =>
                                    textOverflows(
                                      s,
                                      { width: Math.max(200, tickerLayer.width - 420), height: tickerLayer.height },
                                      tickerLayer.fontSize || 28,
                                      tickerFont
                                    )
                                  )
                              : [];

                          return (
                            <div className="md:col-span-2 space-y-3">
                              {longStories.length > 0 && (
                                <div className="rounded-lg border border-red-500 bg-red-950/60 px-3 py-2 text-xs font-semibold text-red-300">
                                  ALERT: story {longStories.map((x) => x.i + 1).join(', ')} exceeds the ticker space and
                                  will be shrunk on air. Shorten it to keep full size.
                                </div>
                              )}
                              {mergedData.manualTicker !== 'true' && <NewsTickerManager
                                itemId={rItem.id}
                                isOnAir={isLive}
                                currentStoryCount={storyLines.length}
                                sourceFilterId={mergedData.newsSourceFilterId}
                                sportsOnly={isFootballFixturesLBar}
                                onUpdateStories={updateAllStories}
                                tickerMode={activeMode}
                                onUpdateTickerMode={(mode) => onUpdateRundownItemData(rItem.id, 'tickerMode', mode)}
                                cycleDuration={mergedData.cycleDuration ? Number(mergedData.cycleDuration) : 5.5}
                                onUpdateCycleDuration={(dur) =>
                                  onUpdateRundownItemData(rItem.id, 'cycleDuration', String(dur))
                                }
                                showCounter={
                                  mergedData.showCounter !== undefined ? mergedData.showCounter === 'true' : true
                                }
                                onUpdateShowCounter={(sc) =>
                                  onUpdateRundownItemData(rItem.id, 'showCounter', String(sc))
                                }
                                holdStoryIndex={heldIndex}
                                onUpdateHoldStoryIndex={(idx) =>
                                  onUpdateRundownItemData(
                                    rItem.id,
                                    'holdStoryIndex',
                                    idx !== undefined ? String(idx) : ''
                                  )
                                }
                                storyLines={storyLines}
                                breakingLabel={
                                  mergedData.breakingLabel ??
                                  mergedData.tickerTitle ??
                                  (isFootballFixturesLBar ? 'SPORTS NEWS' : 'BREAKING')
                                }
                                onUpdateBreakingLabel={(val) =>
                                  onUpdateRundownItemData(rItem.id, 'breakingLabel', val)
                                }
                                separatorImage={mergedData.separatorImage || '/ticker-separator.svg'}
                                onUpdateSeparatorImage={(url) =>
                                  onUpdateRundownItemData(rItem.id, 'separatorImage', url)
                                }
                              />}

                              {/* Individual Story Lines Editor + Excel (.xlsx) Export */}
                              <div className="bg-[#11192b] p-3 rounded-xl border border-[#22314f] space-y-2">
                                {mergedData.manualTicker === 'true' && (
                                  <label className="flex items-center gap-3 text-xs font-semibold text-slate-300">
                                    <span className="w-24 shrink-0">Tag Text</span>
                                    <input
                                      type="text"
                                      value={mergedData.breakingLabel ?? ''}
                                      onChange={(e) => onUpdateRundownItemData(rItem.id, 'breakingLabel', e.target.value)}
                                      placeholder="Ticker tag..."
                                      className="flex-1 min-w-0 bg-[#090e1a] border border-[#22314f] rounded px-2.5 py-1.5 text-xs text-white"
                                    />
                                  </label>
                                )}
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-xs font-bold text-white flex items-center gap-2">
                                    <Newspaper className="w-4 h-4 text-sky-400" />
                                    <span>Ticker Headlines ({storyLines.length})</span>
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <NewsExcelExportMenu
                                      activeStories={storyLines.filter(Boolean)}
                                      breakingLabel={mergedData.breakingLabel ?? 'BREAKING'}
                                      activeMode={activeMode}
                                      customFilenamePrefix="ticker_stories"
                                      label="Export Stories (.xlsx)"
                                      buttonClassName="px-2.5 py-1 text-xs"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => updateAllStories([...storyLines, ''])}
                                      className="px-2.5 py-1 rounded bg-[#1d63ed] text-white text-xs font-bold cursor-pointer"
                                    >
                                      + Add Story Line
                                    </button>
                                  </div>
                                </div>

                                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                                  {storyLines.map((story, sIdx) => (
                                    <div key={sIdx} className="flex items-center gap-2">
                                      <span className="text-[10px] font-mono text-slate-400 w-6">#{sIdx + 1}</span>
                                      <input
                                        type="text"
                                        value={story}
                                        onChange={(e) => {
                                          const next = [...storyLines];
                                          next[sIdx] = e.target.value;
                                          updateAllStories(next);
                                        }}
                                        placeholder={`Headline #${sIdx + 1}...`}
                                        className="flex-1 bg-[#090e1a] border border-[#22314f] rounded px-2.5 py-1.5 text-xs text-white"
                                      />
                                      {storyLines.length > 1 && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateAllStories(storyLines.filter((_, i) => i !== sIdx))
                                          }
                                          className="p-1 text-rose-400 hover:text-rose-300 cursor-pointer"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          );
                        })()}

                        {/* 4. Football Scorebug Quick Overrides */}
                        {mergedData.homeTeam !== undefined && (
                          <div className="md:col-span-2 bg-[#11192b] p-3 rounded-xl border border-[#22314f] flex flex-wrap items-center gap-3">
                            <div className="flex-1 min-w-[140px]">
                              <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                                Home Team
                              </label>
                              <input
                                type="text"
                                value={mergedData.homeTeam}
                                onChange={(e) => onUpdateRundownItemData(rItem.id, 'homeTeam', e.target.value)}
                                className="w-full bg-[#090e1a] border border-[#22314f] rounded px-2.5 py-1.5 text-xs text-white"
                              />
                            </div>
                            <div className="w-24">
                              <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                                Home Score
                              </label>
                              <input
                                type="text"
                                value={mergedData.homeScore}
                                onChange={(e) => onUpdateRundownItemData(rItem.id, 'homeScore', e.target.value)}
                                className="w-full text-center bg-[#090e1a] border border-[#22314f] rounded px-2 py-1.5 text-xs font-bold text-white tabular-nums"
                              />
                            </div>
                            <div className="w-24">
                              <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                                Away Score
                              </label>
                              <input
                                type="text"
                                value={mergedData.awayScore}
                                onChange={(e) => onUpdateRundownItemData(rItem.id, 'awayScore', e.target.value)}
                                className="w-full text-center bg-[#090e1a] border border-[#22314f] rounded px-2 py-1.5 text-xs font-bold text-white tabular-nums"
                              />
                            </div>
                            <div className="flex-1 min-w-[140px]">
                              <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                                Away Team
                              </label>
                              <input
                                type="text"
                                value={mergedData.awayTeam}
                                onChange={(e) => onUpdateRundownItemData(rItem.id, 'awayTeam', e.target.value)}
                                className="w-full bg-[#090e1a] border border-[#22314f] rounded px-2.5 py-1.5 text-xs text-white"
                              />
                            </div>
                          </div>
                        )}

                        {isDetailsExpanded && isTvBugGraphic && (() => {
                          const activeCityInfo = getActiveWorldClockCity(mergedData, worldClockTick);
                          const isAutoRotate = mergedData.autoRotateCities !== 'false';
                          const rotateSec = Number(mergedData.cityRotateSeconds ?? 20) || 20;
                          const telemetry = getWeatherTelemetry();

                          return (
                            <div className="border-t border-[#1e2c46] bg-[#0a101d] p-4">
                              <div className="bg-[#11192b] p-3.5 rounded-xl border border-[#22314f] space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#1c2944]">
                                  <div className="flex items-center gap-2">
                                    <Globe className="w-4 h-4 text-sky-400" />
                                    <span className="text-xs font-bold text-white uppercase">TV Bug Settings</span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => triggerForceWeatherUpdate()}
                                    className="px-2.5 py-1 rounded bg-[#16233d] hover:bg-[#1e3052] border border-sky-500/40 text-sky-300 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                                    title={`5-Hour Auto-Sync Active (Next in ${telemetry.nextSyncFormatted})`}
                                  >
                                    <RefreshCw className={`w-3.5 h-3.5 ${telemetry.isUpdating ? 'animate-spin' : ''}`} />
                                    <span>Sync Weather ({telemetry.nextSyncFormatted})</span>
                                  </button>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onUpdateRundownItemData(
                                          rItem.id,
                                          'autoRotateCities',
                                          isAutoRotate ? 'false' : 'true'
                                        )
                                      }
                                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer border ${
                                        isAutoRotate
                                          ? 'bg-emerald-600 border-emerald-400 text-white'
                                          : 'bg-[#090e1a] border-[#22314f] text-slate-300'
                                      }`}
                                    >
                                      {isAutoRotate
                                        ? `Auto-Rotate 25 Cities (${activeCityInfo.secondsRemaining}s)`
                                        : 'Single City Hold'}
                                    </button>

                                    <div className="flex items-center gap-1.5 bg-[#090e1a] border border-[#22314f] rounded-lg px-2.5 py-1">
                                      <span className="text-[11px] text-slate-400">Interval:</span>
                                      {[5, 10, 15, 20, 30, 60].map((sec) => (
                                        <button
                                          key={sec}
                                          type="button"
                                          onClick={() =>
                                            onUpdateRundownItemData(rItem.id, 'cityRotateSeconds', String(sec))
                                          }
                                          className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-bold cursor-pointer ${
                                            rotateSec === sec
                                              ? 'bg-[#1d63ed] text-white'
                                              : 'text-slate-400 hover:text-white'
                                          }`}
                                        >
                                          {sec}s
                                        </button>
                                      ))}
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <span className="text-xs text-slate-400">Active City:</span>
                                    <select
                                      value={activeCityInfo.city.name}
                                      onChange={(e) => {
                                        const chosen = e.target.value;
                                        onUpdateRundownItemData(rItem.id, 'autoRotateCities', 'false');
                                        onUpdateRundownItemData(rItem.id, 'selectedCity', chosen);
                                        onUpdateRundownItemData(rItem.id, 'city', chosen);
                                        onUpdateRundownItemData(rItem.id, 'layer_dreamtv_city', chosen);
                                      }}
                                      className="bg-[#090e1a] border border-[#22314f] rounded-lg px-2.5 py-1.5 text-xs text-white font-semibold"
                                    >
                                      {WORLD_CITIES.map((city) => (
                                        <option key={city.name} value={city.name}>
                                          {city.name} ({city.country})
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })()}
                      </div>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* =====================================================================
          ISOLATED PREVIEW-ONLY MODAL (SEPARATE RENDERER FROM LIVE OUTPUT)
         ===================================================================== */}
      {previewOnlyItem && (
        <PreviewOnlyModal
          item={rundown.find((i) => i.id === previewOnlyItem.item.id) || previewOnlyItem.item}
          queueRoleLabel={previewOnlyItem.roleLabel}
          onClose={() => setPreviewOnlyItem(null)}
          onTakeOnAir={(updatedItem) => {
            handleExplicitTakeOnAir(updatedItem);
          }}
          onSaveStagedEdits={(itemId, updatedOverrides, updatedLayer) => {
            Object.entries(updatedOverrides).forEach(([k, v]) => {
              onUpdateRundownItemData(itemId, k, v);
            });
            if (updatedLayer !== undefined) {
              handleSetItemLayer(itemId, updatedLayer);
            }
          }}
          onOpenInDesigner={
            onOpenInDesigner
              ? (it) => onOpenInDesigner(it.graphic)
              : undefined
          }
          onOpenInlineEditor={(itemId) => setEditingItemId(itemId)}
        />
      )}
      {worksheetPicker && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4" role="presentation">
          <div
            className="w-full max-w-md rounded-lg border border-[#26385e] bg-[#0a101d] p-5 shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="worksheet-picker-title"
          >
            <div className="mb-4 flex items-center gap-2 text-white">
              <FileSpreadsheet className="h-4 w-4 text-emerald-300" />
              <h2 id="worksheet-picker-title" className="text-sm font-semibold">{worksheetPicker.title}</h2>
            </div>
            <label htmlFor="worksheet-picker-select" className="mb-1.5 block text-xs text-slate-300">Worksheet</label>
            <select
              id="worksheet-picker-select"
              autoFocus
              value={selectedWorksheetName}
              onChange={(event) => setSelectedWorksheetName(event.target.value)}
              className="w-full rounded border border-[#26385e] bg-[#090e1a] px-3 py-2 text-sm text-white"
            >
              {worksheetPicker.workbook.SheetNames.map((sheetName) => (
                <option key={sheetName} value={sheetName}>{sheetName}</option>
              ))}
            </select>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setWorksheetPicker(null)}
                className="rounded border border-[#26385e] px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-[#152036]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const worksheet = worksheetPicker.workbook.Sheets[selectedWorksheetName];
                  setWorksheetPicker(null);
                  if (worksheet) worksheetPicker.onSelectSheet(worksheet);
                }}
                className="rounded border border-emerald-700 bg-emerald-900/60 px-3 py-1.5 text-xs font-semibold text-emerald-100 hover:bg-emerald-800"
              >
                Import Worksheet
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          ADD GRAPHIC TO RUNDOWN MODAL
         ===================================================================== */}
      {showPresetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4">
          <div className="bg-[#0d1424] border border-[#22314f] rounded-2xl w-full max-w-3xl p-5 shadow-2xl flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#1b2844]">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Plus className="w-4 h-4 text-sky-400" />
                  <span>Add Graphic to Rundown</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Add any saved graphic or template into your Rundown without interrupting the live Program Output.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPresetModal(false)}
                className="w-8 h-8 rounded-lg bg-[#152036] hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Show & Category Filters */}
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search saved graphics..."
                  value={presetSearch}
                  onChange={(e) => setPresetSearch(e.target.value)}
                  className="w-full bg-[#10182b] border border-[#22314f] rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-sky-500"
                />
              </div>

              <select
                value={selectedProgramFilter}
                onChange={(e) => setSelectedProgramFilter(e.target.value)}
                className="bg-[#10182b] border border-[#22314f] rounded-lg px-3 py-1.5 text-xs text-slate-200 font-semibold cursor-pointer"
              >
                <option value="all">All Shows ({presets.length})</option>
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>

              <select
                value={presetFilterCategory}
                onChange={(e) => setPresetFilterCategory(e.target.value)}
                className="bg-[#10182b] border border-[#22314f] rounded-lg px-3 py-1.5 text-xs text-slate-200 font-semibold cursor-pointer"
              >
                <option value="all">All Categories</option>
                <option value="lower_third">Lower Third</option>
                <option value="scorebug">Score Bug</option>
                <option value="ticker">Ticker</option>
                <option value="fullscreen">Fullscreen</option>
                <option value="custom">Custom Designer</option>
              </select>

              {onCreateNewInDesigner && (
                <button
                  type="button"
                  onClick={() => {
                    setShowPresetModal(false);
                    onCreateNewInDesigner();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#16233d] hover:bg-[#1e3052] border border-sky-500/40 text-sky-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>New in Designer</span>
                </button>
              )}
            </div>

            {/* Saved Graphics List */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {presets
                .filter((preset) => {
                  const matchSearch =
                    preset.name.toLowerCase().includes(presetSearch.toLowerCase()) ||
                    preset.category.toLowerCase().includes(presetSearch.toLowerCase());
                  const matchCat =
                    presetFilterCategory === 'all' ||
                    (presetFilterCategory === 'custom' && preset.isCustom) ||
                    preset.category === presetFilterCategory;
                  const matchProg =
                    selectedProgramFilter === 'all' || preset.programId === selectedProgramFilter;
                  return matchSearch && matchCat && matchProg;
                })
                .map((preset) => {
                  const countInRundown = rundown.filter(
                    (r) => r.graphic.id === preset.id || r.graphicId === preset.id
                  ).length;

                  const presetAssignedLayer = preset.layer || preset.channel || 1;
                  const liveOnPresetLayer = liveItems.find(
                    (li) => (li.layer ?? li.channel ?? 1) === presetAssignedLayer
                  );

                  return (
                    <div
                      key={preset.id}
                      className="p-3 rounded-xl bg-[#11192b] border border-[#1f2d47] hover:border-[#2e4369] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <GraphicThumbnailCanvas
                          graphic={preset}
                          overrideData={preset.dataBindings}
                          className="w-32 shrink-0"
                        />
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="text-xs font-bold text-white truncate">{preset.name}</h4>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {formatGraphicTypeLabel(preset.category)}
                            </span>
                            {countInRundown > 0 && (
                              <span className="text-[10px] font-semibold text-sky-400">
                                ● {countInRundown} in Rundown
                              </span>
                            )}
                          </div>

                          {/* Visible Channel / Layer Buttons in Add Graphic Modal */}
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase mr-1">
                              Channel / Layer:
                            </span>
                            {[1, 2, 3, 4, 5].map((lNum) => {
                              const isAssigned = presetAssignedLayer === lNum;
                              return (
                                <button
                                  key={lNum}
                                  type="button"
                                  onClick={() => {
                                    if (onUpdatePresetChannelLayer) {
                                      onUpdatePresetChannelLayer(preset.id, lNum);
                                    }
                                  }}
                                  className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold transition cursor-pointer border ${
                                    isAssigned
                                      ? 'bg-[#1d63ed] border-sky-400 text-white'
                                      : 'bg-[#0b111e] hover:bg-[#17243f] border-[#26385e] text-slate-300 hover:text-white'
                                  }`}
                                  title={`Assign to Channel ${lNum} / Layer ${lNum}`}
                                >
                                  CH{lNum}·L{lNum}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        <button
                          type="button"
                          onClick={() => {
                            onAddPresetToRundown(preset);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#1d63ed] hover:bg-[#1954cc] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add (CH{presetAssignedLayer})</span>
                        </button>

                        {onTakePresetToAir && (
                          <button
                            type="button"
                            onClick={() => {
                              onTakePresetToAir(preset);
                              setShowPresetModal(false);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#109868] hover:bg-[#0d855a] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                            title={
                              liveOnPresetLayer
                                ? `Take On Air & Replace "${liveOnPresetLayer.title}" on CH${presetAssignedLayer}`
                                : `Take On Air on CH${presetAssignedLayer}`
                            }
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>
                              {liveOnPresetLayer
                                ? `Replace CH${presetAssignedLayer}`
                                : `Air CH${presetAssignedLayer}`}
                            </span>
                          </button>
                        )}

                        {onOpenInDesigner && (
                          <button
                            type="button"
                            onClick={() => {
                              setShowPresetModal(false);
                              onOpenInDesigner(preset);
                            }}
                            className="p-1.5 rounded-lg bg-[#162035] hover:bg-[#1e2d4a] border border-[#28395c] text-slate-300 hover:text-white cursor-pointer"
                            title="Edit in Designer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {onDeletePreset && preset.isCustom && (
                          <button
                            type="button"
                            onClick={() => onDeletePreset(preset.id)}
                            className="p-1.5 rounded-lg bg-[#162035] hover:bg-rose-950 border border-[#28395c] text-slate-400 hover:text-rose-400 cursor-pointer"
                            title="Delete Saved Graphic"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>

            <div className="pt-3 mt-3 border-t border-[#1b2844] flex items-center justify-between">
              {onNavigateToTemplates ? (
                <button
                  type="button"
                  onClick={() => {
                    setShowPresetModal(false);
                    onNavigateToTemplates();
                  }}
                  className="text-xs text-sky-400 hover:text-sky-300 font-semibold cursor-pointer"
                >
                  Browse Full Templates Library →
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setShowPresetModal(false)}
                className="px-4 py-1.5 rounded-lg bg-[#162035] hover:bg-[#1e2d4a] text-slate-200 text-xs font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Slideshow Studio Modal */}
      {rundownSlideshowModalItem && (
        <SlideshowGeneratorModal
          isOpen={true}
          onClose={() => setRundownSlideshowModalItem(null)}
          initialLayer={rundownSlideshowModalItem.layer}
          onInsertToGraphic={(updatedLayer) => {
            if (onUpdateRundownItemLayerContent) {
              onUpdateRundownItemLayerContent(
                rundownSlideshowModalItem.itemId,
                rundownSlideshowModalItem.layer.id,
                updatedLayer
              );
            }
            setRundownSlideshowModalItem(null);
          }}
        />
      )}
    </div>
  );
};
