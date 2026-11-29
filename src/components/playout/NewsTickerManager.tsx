import React, { useState, useEffect, useRef } from 'react';
import { 
  Globe, 
  Rss, 
  RefreshCw, 
  Clock, 
  Plus, 
  Check, 
  AlertCircle, 
  Trash2, 
  Sparkles, 
  ChevronDown,
  ChevronUp,
  Radio,
  Sliders,
  CheckCircle2,
  Wifi,
  WifiOff,
  CloudDownload,
  Gauge,
  Layers,
  ArrowUpDown,
  SlidersHorizontal,
  Pause,
  Play,
  SkipForward,
  SkipBack,
  Layers2,
  Newspaper,
  Tag,
  Eye,
  Shuffle,
  FileSpreadsheet,
  Download,
  Upload
} from 'lucide-react';
import { broadcastClient } from '../../websocket/client';
import { exportNewsToExcel } from '../../utils/newsExcelExport';
import { formatSourceCategory } from '../../utils/storyCategory';
import { NewsExcelExportMenu } from '../common/NewsExcelExportMenu';

export interface NewsSourceItem {
  id: string;
  name: string;
  url: string;
  category?: string;
  isCustom?: boolean;
}

const isExcludedSource = (s: { id?: string; name?: string; url?: string; category?: string }) => {
  const combined = `${s.id || ''} ${s.name || ''} ${s.url || ''} ${s.category || ''}`.toLowerCase();
  return (
    combined.includes('npr') ||
    combined.includes('cnn') ||
    combined.includes('fox') ||
    combined.includes('cbs') ||
    combined.includes('cnbc') ||
    combined.includes('bloomberg')
  );
};

const isSportsNewsSource = (source: { id?: string; name?: string; url?: string; category?: string }) => {
  const combined = `${source.id || ''} ${source.name || ''} ${source.url || ''} ${source.category || ''}`.toLowerCase();
  return /sport|football|soccer|espn/.test(combined);
};

const DEFAULT_SOURCES: NewsSourceItem[] = [
  {
    id: 'bbc',
    name: 'BBC News',
    url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
    category: 'World',
  },
  {
    id: 'ap',
    name: 'AP News',
    url: 'https://news.google.com/rss/search?q=site:apnews.com&hl=en-US&gl=US&ceid=US:en',
    category: 'Global',
  },
  {
    id: 'reuters',
    name: 'Reuters',
    url: 'https://news.google.com/rss/search?q=site:reuters.com&hl=en-US&gl=US&ceid=US:en',
    category: 'Business & World',
  },
  {
    id: 'aljazeera',
    name: 'Al Jazeera',
    url: 'https://www.aljazeera.com/xml/rss/all.xml',
    category: 'International',
  },
  {
    id: 'guardian',
    name: 'The Guardian',
    url: 'https://www.theguardian.com/world/rss',
    category: 'World',
  },
  {
    id: 'christian_entertainment',
    name: 'Christian Entertainment News',
    url: 'https://news.google.com/rss/search?q=%28Christian+entertainment+OR+Christian+music+OR+Gospel+music+OR+faith-based+film%29&hl=en-US&gl=US&ceid=US:en',
    category: 'Christian Entertainment',
  },
  // Sports News Sources
  {
    id: 'espn',
    name: 'ESPN',
    url: 'https://news.google.com/rss/search?q=site:espn.com&hl=en-US&gl=US&ceid=US:en',
    category: 'Sports',
  },
  {
    id: 'bbc_football',
    name: 'BBC Sport Football',
    url: 'https://feeds.bbci.co.uk/sport/football/rss.xml',
    category: 'Sports',
  },
  {
    id: 'bbc_premier_league',
    name: 'BBC Sport Premier League',
    url: 'https://feeds.bbci.co.uk/sport/football/premier-league/rss.xml',
    category: 'Sports',
  },
  {
    id: 'bbc_world_cup',
    name: 'BBC Sport FIFA World Cup',
    url: 'https://feeds.bbci.co.uk/sport/football/world-cup/rss.xml',
    category: 'Sports',
  },
  {
    id: 'guardian_football',
    name: 'The Guardian Football',
    url: 'https://www.theguardian.com/football/rss',
    category: 'Sports',
  },
  {
    id: 'guardian_premier_league',
    name: 'The Guardian Premier League',
    url: 'https://www.theguardian.com/football/premierleague/rss',
    category: 'Sports',
  },
  {
    id: 'guardian_fifa',
    name: 'The Guardian FIFA',
    url: 'https://www.theguardian.com/football/fifa/rss',
    category: 'Sports',
  },
  {
    id: 'guardian_uefa',
    name: 'The Guardian UEFA Europa League',
    url: 'https://www.theguardian.com/football/uefa-europa-league/rss',
    category: 'Sports',
  },
  {
    id: 'guardian_champions_league',
    name: 'The Guardian UEFA Champions League',
    url: 'https://www.theguardian.com/football/championsleague/rss',
    category: 'Sports',
  },
  {
    id: 'espn_football',
    name: 'ESPN Soccer',
    url: 'https://www.espn.com/espn/rss/soccer/news',
    category: 'Sports',
  },
  {
    id: 'sky_sports_football',
    name: 'Sky Sports Football',
    url: 'https://www.skysports.com/rss/11095',
    category: 'Sports',
  },
  {
    id: 'fufa_football',
    name: 'FUFA Uganda Football',
    url: 'https://fufa.co.ug/feed/',
    category: 'Sports',
  },
  {
    id: 'kawowo_sports',
    name: 'Kawowo Uganda and CAF Football',
    url: 'https://kawowo.com/feed/',
    category: 'Football News',
  },
  {
    id: 'bbc_sport',
    name: 'BBC Sport',
    url: 'https://feeds.bbci.co.uk/sport/rss.xml',
    category: 'Sports',
  },
  {
    id: 'sky_sports',
    name: 'Sky Sports',
    url: 'https://www.skysports.com/rss/12040',
    category: 'Sports',
  },
  {
    id: 'sports_mole',
    name: 'Sports Mole Football',
    url: 'https://www.sportsmole.co.uk/football/news/',
    category: 'Sports',
  },
];

interface NewsTickerManagerProps {
  itemId: string;
  isOnAir: boolean;
  currentStoryCount: number;
  sourceFilterId?: string;
  sportsOnly?: boolean;
  onUpdateStories: (stories: string[], categories?: string[]) => void;
  tickerMode?: 'scroll' | 'flipper';
  onUpdateTickerMode?: (mode: 'scroll' | 'flipper') => void;
  cycleDuration?: number;
  onUpdateCycleDuration?: (duration: number) => void;
  showCounter?: boolean;
  onUpdateShowCounter?: (show: boolean) => void;
  holdStoryIndex?: number;
  onUpdateHoldStoryIndex?: (index: number | undefined) => void;
  storyLines?: string[];
  breakingLabel?: string;
  onUpdateBreakingLabel?: (label: string) => void;
  separatorImage?: string;
  onUpdateSeparatorImage?: (url: string) => void;
}

export const NewsTickerManager: React.FC<NewsTickerManagerProps> = ({
  itemId,
  isOnAir,
  currentStoryCount,
  sourceFilterId,
  sportsOnly = false,
  onUpdateStories,
  tickerMode,
  onUpdateTickerMode,
  cycleDuration,
  onUpdateCycleDuration,
  showCounter,
  onUpdateShowCounter,
  holdStoryIndex,
  onUpdateHoldStoryIndex,
  storyLines = [],
  breakingLabel,
  onUpdateBreakingLabel,
  separatorImage = '/ticker-separator.svg',
  onUpdateSeparatorImage,
}) => {
  const [sources, setSources] = useState<NewsSourceItem[]>(() => {
    try {
      const saved = localStorage.getItem('studio_news_sources');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const filtered = parsed.filter((s) => !isExcludedSource(s));
          const existingIds = new Set<string>();
          const existingUrls = new Set<string>();
          const deduped: NewsSourceItem[] = [];

          filtered.forEach((s) => {
            const id = s.id || s.name.toLowerCase().replace(/[^a-z0-9]/g, '_');
            const normUrl = s.url?.trim().toLowerCase();
            const updated = id === 'ap' && s.url === 'https://apnews.com'
              ? { ...s, url: DEFAULT_SOURCES.find((d) => d.id === 'ap')?.url || s.url }
              : s;
            if (!existingIds.has(updated.id) && !existingUrls.has(normUrl)) {
              existingIds.add(updated.id);
              existingUrls.add(normUrl);
              deduped.push(updated);
            }
          });

          DEFAULT_SOURCES.forEach((d) => {
            const normUrl = d.url.trim().toLowerCase();
            if (!existingIds.has(d.id) && !existingUrls.has(normUrl)) {
              existingIds.add(d.id);
              existingUrls.add(normUrl);
              deduped.push(d);
            }
          });

          if (deduped.length > 0) return deduped;
        }
      }
    } catch (e) {}
    return DEFAULT_SOURCES;
  });

  const [selectedSourceUrl, setSelectedSourceUrl] = useState<string>(() => {
    return (
      sources.find((source) => source.id === sourceFilterId && (!sportsOnly || isSportsNewsSource(source)))?.url ||
      (sportsOnly
        ? sources.find((source) => source.id === 'bbc_football')?.url ||
          sources.find((source) => source.id === 'sky_sports_football')?.url ||
          sources.find(isSportsNewsSource)?.url
        : undefined) ||
      sources[0]?.url ||
      'https://feeds.bbci.co.uk/news/world/rss.xml'
    );
  });

  const [isLoading, setIsLoading] = useState(false);
  const [isCombiningAll, setIsCombiningAll] = useState(false);
  const [lastFetchedTime, setLastFetchedTime] = useState<number | null>(null);
  const [lastFetchedSourceName, setLastFetchedSourceName] = useState<string>('');
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true);
  const [refreshIntervalMinutes, setRefreshIntervalMinutes] = useState(20);
  const [secondsUntilRefresh, setSecondsUntilRefresh] = useState(20 * 60);
  const [notificationMsg, setNotificationMsg] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'world' | 'business' | 'sports'>('all');
  const [isMultiFeedActive, setIsMultiFeedActive] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [showSourceOptions, setShowSourceOptions] = useState(false);
  const [showSeparatorOptions, setShowSeparatorOptions] = useState(false);

  // Export news sources and stories to Excel workbook (.xlsx) with category filtering
  const handleExportExcel = async (category: 'all' | 'sports' | 'business' = 'all') => {
    setIsExportingExcel(true);
    const catLabel = category === 'sports' ? 'Sports News' : category === 'business' ? 'Business News' : 'All News';
    setNotificationMsg(`Compiling Excel workbook (.xlsx) for ${catLabel}...`);
    try {
      const res = await exportNewsToExcel({
        activeStories: storyLines && storyLines.length > 0 ? storyLines : undefined,
        activeMode: activeTickerMode,
        breakingLabel: breakingLabel || 'BREAKING',
        customFilenamePrefix: category === 'sports' ? 'sports_news_ticker' : category === 'business' ? 'business_news_ticker' : 'broadcast_news_ticker',
        categoryFilter: category,
        format: 'xlsx',
      });
      setNotificationMsg(`Downloaded: ${res.filename} (${res.sheetsCount} tabs, ${res.totalStories} stories)!`);
    } catch (err: any) {
      setNotificationMsg(`Excel export failed: ${err?.message || 'Error creating sheet'}`);
    } finally {
      setIsExportingExcel(false);
      setTimeout(() => setNotificationMsg(null), 5000);
    }
  };

  // Ticker Motion Mode State (Continuous Scroll vs Vertical Story Pop-up / Flipper)
  const [internalMode, setInternalMode] = useState<'scroll' | 'flipper'>(() => {
    try {
      const saved = localStorage.getItem('studio_ticker_mode');
      return (saved === 'flipper' || saved === 'scroll') ? saved : 'scroll';
    } catch (e) {
      return 'scroll';
    }
  });
  const activeTickerMode = tickerMode !== undefined ? tickerMode : internalMode;

  const [internalDuration, setInternalDuration] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('studio_ticker_cycle_duration');
      return saved ? Number(saved) : 5.5;
    } catch (e) {
      return 5.5;
    }
  });
  const activeDuration = cycleDuration !== undefined ? cycleDuration : internalDuration;

  const [internalCounter, setInternalCounter] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('studio_ticker_show_counter');
      return saved !== null ? saved === 'true' : false;
    } catch (e) {
      return false;
    }
  });
  const activeShowCounter = showCounter !== undefined ? showCounter : internalCounter;

  // Broadcast Ticker Crawl Speed
  const [tickerSpeed, setTickerSpeed] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('studio_ticker_speed');
      return saved ? Number(saved) : 105;
    } catch (e) {
      return 105;
    }
  });

  // Story Logo Separator State (Displayed between stories across all categories)
  const [currentSeparatorImage, setCurrentSeparatorImage] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('studio_ticker_separator');
      return saved || separatorImage || '/ticker-separator.svg';
    } catch (e) {
      return separatorImage || '/ticker-separator.svg';
    }
  });

  useEffect(() => {
    if (separatorImage && separatorImage !== currentSeparatorImage) {
      setCurrentSeparatorImage(separatorImage);
    }
  }, [separatorImage]);

  const handleUpdateSeparator = (url: string) => {
    setCurrentSeparatorImage(url);
    try {
      localStorage.setItem('studio_ticker_separator', url);
    } catch (e) {}
    onUpdateSeparatorImage?.(url);
    broadcastClient.send({
      type: 'UPDATE_DATA',
      timestamp: Date.now(),
      payload: {
        key: 'separatorImage',
        value: url,
      },
    });
    setNotificationMsg('Updated logo separator between stories!');
    setTimeout(() => setNotificationMsg(null), 3000);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        handleUpdateSeparator(dataUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  const [internalHoldIndex, setInternalHoldIndex] = useState<number | undefined>(undefined);
  const activeHoldIndex = holdStoryIndex !== undefined ? holdStoryIndex : internalHoldIndex;

  const handleUpdateTickerMode = (newMode: 'scroll' | 'flipper') => {
    setInternalMode(newMode);
    try {
      localStorage.setItem('studio_ticker_mode', newMode);
    } catch (e) {}
    onUpdateTickerMode?.(newMode);
    broadcastClient.send({
      type: 'UPDATE_DATA',
      timestamp: Date.now(),
      payload: {
        key: 'tickerMode',
        value: newMode,
      },
    });
  };

  const handleUpdateDuration = (duration: number) => {
    setInternalDuration(duration);
    try {
      localStorage.setItem('studio_ticker_cycle_duration', String(duration));
    } catch (e) {}
    onUpdateCycleDuration?.(duration);
    broadcastClient.send({
      type: 'UPDATE_DATA',
      timestamp: Date.now(),
      payload: {
        key: 'cycleDuration',
        value: String(duration),
      },
    });
  };

  const handleToggleCounter = () => {
    const nextVal = !activeShowCounter;
    setInternalCounter(nextVal);
    try {
      localStorage.setItem('studio_ticker_show_counter', String(nextVal));
    } catch (e) {}
    onUpdateShowCounter?.(nextVal);
    broadcastClient.send({
      type: 'UPDATE_DATA',
      timestamp: Date.now(),
      payload: {
        key: 'showCounter',
        value: String(nextVal),
      },
    });
  };

  const handleSetHoldIndex = (idx: number | undefined) => {
    setInternalHoldIndex(idx);
    onUpdateHoldStoryIndex?.(idx);
    broadcastClient.send({
      type: 'UPDATE_DATA',
      timestamp: Date.now(),
      payload: {
        key: 'holdStoryIndex',
        value: idx !== undefined ? String(idx) : '',
      },
    });
  };

  const handlePrevStory = () => {
    const total = storyLines.length || currentStoryCount || 1;
    const current = activeHoldIndex !== undefined ? activeHoldIndex : 0;
    const prev = (current - 1 + total) % total;
    handleSetHoldIndex(prev);
  };

  const handleNextStory = () => {
    const total = storyLines.length || currentStoryCount || 1;
    const current = activeHoldIndex !== undefined ? activeHoldIndex : 0;
    const next = (current + 1) % total;
    handleSetHoldIndex(next);
  };

  const handleToggleHold = () => {
    if (activeHoldIndex !== undefined) {
      handleSetHoldIndex(undefined);
    } else {
      handleSetHoldIndex(0);
    }
  };

  const handleUpdateTickerSpeed = (speed: number) => {
    setTickerSpeed(speed);
    try {
      localStorage.setItem('studio_ticker_speed', String(speed));
    } catch (e) {}
    broadcastClient.send({
      type: 'UPDATE_DATA',
      timestamp: Date.now(),
      payload: {
        key: 'tickerSpeed',
        value: String(speed),
      },
    });
  };

  // Connection & Offline Resilience States
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    return typeof navigator !== 'undefined' ? navigator.onLine : true;
  });
  const [isSyncingAll, setIsSyncingAll] = useState(false);

  // Add Source Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newSourceName, setNewSourceName] = useState('');
  const [newSourceUrl, setNewSourceUrl] = useState('');
  const [newSourceCategory, setNewSourceCategory] = useState('General');
  const [isTestingSource, setIsTestingSource] = useState(false);
  const [addSourceError, setAddSourceError] = useState<string | null>(null);

  const activeSourceFilterId = !sportsOnly ? sourceFilterId : undefined;
  const availableSources = sources.filter((source) =>
    (!sportsOnly || isSportsNewsSource(source)) &&
    (!activeSourceFilterId || source.id === activeSourceFilterId)
  );
  const activeSource = availableSources.find((s) => s.url === selectedSourceUrl) || availableSources[0];
  const preferredSportsSource = (sourceList: NewsSourceItem[]) =>
    sourceList.find((source) => source.id === 'bbc_football') ||
    sourceList.find((source) => source.id === 'sky_sports_football') ||
    sourceList.find(isSportsNewsSource);

  useEffect(() => {
    if (sportsOnly && categoryFilter !== 'sports') setCategoryFilter('sports');
  }, [categoryFilter, sportsOnly]);

  // Monitor network connectivity and ping /api/news/status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const checkStatus = () => {
      fetch('/api/news/status')
        .then((r) => r.json())
        .then((data) => {
          if (data && typeof data.isOnline === 'boolean') {
            setIsOnline(data.isOnline);
          }
        })
        .catch(() => {
          setIsOnline(false);
        });
    };

    checkStatus();
    const interval = setInterval(checkStatus, 30000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, []);

  // Synchronize sources with server / local storage
  useEffect(() => {
    fetch('/api/news/sources')
      .then((r) => r.json())
      .then((data) => {
        if (data.allSources && Array.isArray(data.allSources) && data.allSources.length > 0) {
          setSources((prev) => {
            const existingIds = new Set<string>();
            const existingUrls = new Set<string>();
            const merged: NewsSourceItem[] = [];

            [...DEFAULT_SOURCES, ...prev, ...data.allSources]
              .filter((s) => !isExcludedSource(s))
              .forEach((s) => {
                const id = s.id || s.name.toLowerCase().replace(/[^a-z0-9]/g, '_');
                const normUrl = s.url?.trim().toLowerCase();
                const updated = id === 'ap' && s.url === 'https://apnews.com'
                  ? { ...s, url: DEFAULT_SOURCES.find((d) => d.id === 'ap')?.url || s.url }
                  : s;
                if (!existingIds.has(updated.id) && !existingUrls.has(normUrl)) {
                  existingIds.add(updated.id);
                  existingUrls.add(normUrl);
                  merged.push(updated);
                }
              });

            localStorage.setItem('studio_news_sources', JSON.stringify(merged));
            return merged;
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const selectedSource = availableSources.find((source) => source.url === selectedSourceUrl);
    const preferredSource = activeSourceFilterId
      ? availableSources.find((source) => source.id === activeSourceFilterId)
      : sportsOnly
        ? preferredSportsSource(availableSources)
        : availableSources[0];
    if (!selectedSource && preferredSource) {
      setSelectedSourceUrl(preferredSource.url);
    }
  }, [activeSourceFilterId, availableSources, selectedSourceUrl, sportsOnly]);

  // Trigger full internet synchronization of all feeds
  const handleSyncAllFeeds = async () => {
    setIsSyncingAll(true);
    setNotificationMsg('Connecting to internet to synchronize all news sources...');
    try {
      const res = await fetch('/api/news/sync', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setIsOnline(true);
        setNotificationMsg(`Synced ${data.successCount || 11} feeds with live internet!`);
        await fetchStories(selectedSourceUrl, true);
      } else {
        setNotificationMsg('Local server: All feeds remain active via persistent cache.');
      }
    } catch (e) {
      setNotificationMsg('Local offline server: Feeds remain 100% active via cache.');
    } finally {
      setIsSyncingAll(false);
      setTimeout(() => setNotificationMsg(null), 5000);
    }
  };

  // MULTI-FEED AUTOMATION: Combine stories from all active sources
  const handleCombineAllSources = async () => {
    setIsCombiningAll(true);
    setNotificationMsg('Syndicating headlines across all active sources...');
    try {
      const topSources = sportsOnly ? availableSources : availableSources.slice(0, 6);
      const combinedStories: string[] = [];
      const combinedCats: string[] = [];

      for (const src of topSources) {
        try {
          const res = await fetch('/api/news/fetch', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: src.url, count: 4 }),
          });
          const data = await res.json();
          if (data.success && Array.isArray(data.headlines)) {
            const tag = src.id.toUpperCase().replace('_', ' ');
            data.headlines.slice(0, 4).forEach((h: string) => {
              if (!h.includes('?') && !h.includes('？')) {
                combinedStories.push(`[${tag}] ${h.trim()}`);
                combinedCats.push(formatSourceCategory(src.category, src.name));
              }
            });
          }
        } catch (err) {}
      }

      if (combinedStories.length > 0) {
        setIsMultiFeedActive(true);
        onUpdateStories(combinedStories, combinedCats);
        setLastFetchedTime(Date.now());
        setLastFetchedSourceName(`All Sources (${combinedStories.length} Combined)`);
        setNotificationMsg(`Syndicated ${combinedStories.length} stories across all feeds!`);
      } else {
        await fetchStories(selectedSourceUrl, true);
      }
    } catch (e) {
      setNotificationMsg('Fallback to single source.');
    } finally {
      setIsCombiningAll(false);
      setTimeout(() => setNotificationMsg(null), 4000);
    }
  };

  // MULTI-FEED AUTOMATION: Combine stories specifically for the chosen category
  const handleCombineCategorySources = async (category: 'all' | 'world' | 'business' | 'sports') => {
    setIsCombiningAll(true);
    const catLabel = category === 'world' ? 'World News' : category === 'business' ? 'Business News' : category === 'sports' ? 'Sports News' : 'All Feeds';
    setNotificationMsg(`Syndicating live stories across ${catLabel}...`);
    try {
      const matchingSources = availableSources.filter((s) => {
        const isSports = (s.category || '').toLowerCase().includes('sport') || s.id.includes('sport') || s.id === 'espn' || s.id === 'sports_mole' || s.url.includes('sportsmole');
        const isBusiness = (s.category || '').toLowerCase().includes('business') || s.id === 'reuters';
        const isWorld = !isSports && !isBusiness;

        if (category === 'sports') return isSports;
        if (category === 'business') return isBusiness;
        if (category === 'world') return isWorld;
        return true;
      });
      const filteredSources = sportsOnly && category === 'sports'
        ? matchingSources
        : matchingSources.slice(0, 8);

      const combinedStories: string[] = [];
      const combinedCats: string[] = [];
      for (const src of filteredSources) {
        try {
          const res = await fetch('/api/news/fetch', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: src.url, count: 4 }),
          });
          const data = await res.json();
          if (data.success && Array.isArray(data.headlines)) {
            const tag = src.id.toUpperCase().replace('_', ' ');
            data.headlines.slice(0, 4).forEach((h: string) => {
              if (!h.includes('?') && !h.includes('？')) {
                combinedStories.push(`[${tag}] ${h.trim()}`);
                combinedCats.push(formatSourceCategory(src.category, src.name));
              }
            });
          }
        } catch (err) {}
      }

      if (combinedStories.length > 0) {
        setIsMultiFeedActive(true);
        onUpdateStories(combinedStories, combinedCats);
        setLastFetchedTime(Date.now());
        setLastFetchedSourceName(`${catLabel} (${combinedStories.length} Combined)`);
        setNotificationMsg(`Syndicated ${combinedStories.length} stories across ${catLabel} with logo separators!`);
      } else {
        await fetchStories(selectedSourceUrl, true);
      }
    } catch (e) {
      setNotificationMsg('Fallback to single source.');
    } finally {
      setIsCombiningAll(false);
      setTimeout(() => setNotificationMsg(null), 4000);
    }
  };

  // Core fetch function for stories from a single source
  const fetchStories = async (sourceUrl: string, isManual = true) => {
    if (!sourceUrl) return;
    setIsLoading(true);
    setIsMultiFeedActive(false);
    try {
      const res = await fetch('/api/news/fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: sourceUrl, count: 20 }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.headlines) && data.headlines.length > 0) {
        const cleanHeadlines = data.headlines
          .filter((h: string) => !h.includes('?') && !h.includes('？'))
          .filter(
            (h: string) =>
              !/^(how to watch|where to watch|live stream|odds|prediction:|predictions:|betting|sign up|subscribe)/i.test(
                h.trim()
              )
          );
        onUpdateStories(cleanHeadlines, cleanHeadlines.map(() => formatSourceCategory(data.category || activeSource?.category, data.sourceName || activeSource?.name)));
        setLastFetchedTime(Date.now());
        const srcName = data.sourceName || activeSource?.name || 'News Source';
        setLastFetchedSourceName(srcName);
        setSecondsUntilRefresh(refreshIntervalMinutes * 60);

        try {
          localStorage.setItem(`studio_news_cache_${sourceUrl}`, JSON.stringify(cleanHeadlines));
          localStorage.setItem(`studio_news_cache_name_${sourceUrl}`, srcName);
        } catch (e) {}

        if (data.isOffline) {
          setNotificationMsg(`Offline Mode: Loaded ${cleanHeadlines.length} active stories from ${srcName}`);
        } else {
          setNotificationMsg(`Internet Live: Loaded ${cleanHeadlines.length} stories from ${srcName}`);
        }
        setTimeout(() => setNotificationMsg(null), 4000);
        return;
      }
    } catch (err) {
      try {
        const cached = localStorage.getItem(`studio_news_cache_${sourceUrl}`);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            onUpdateStories(parsed, parsed.map(() => formatSourceCategory(activeSource?.category, activeSource?.name)));
            setLastFetchedTime(Date.now());
            const srcName = localStorage.getItem(`studio_news_cache_name_${sourceUrl}`) || activeSource?.name || 'News Source';
            setLastFetchedSourceName(srcName);
            setSecondsUntilRefresh(refreshIntervalMinutes * 60);
            setNotificationMsg(`Offline Cache: Loaded ${parsed.length} stories for ${srcName}`);
            setTimeout(() => setNotificationMsg(null), 4000);
            return;
          }
        }
      } catch (e) {}
    } finally {
      setIsLoading(false);
    }
  };

  // Initial smart populate: if ticker only has placeholder / 1 story, fetch 20 stories automatically
  const hasAutoPopulated = useRef(false);
  useEffect(() => {
    if (!hasAutoPopulated.current && currentStoryCount <= 1) {
      hasAutoPopulated.current = true;
      if (sportsOnly) {
        handleCombineAllSources();
      } else {
        fetchStories(selectedSourceUrl, false);
      }
    }
  }, [currentStoryCount, selectedSourceUrl, sportsOnly]);

  // Auto-refresh countdown effect (refreshes at 20 min)
  useEffect(() => {
    if (!autoRefreshEnabled) return;

    const interval = setInterval(() => {
      setSecondsUntilRefresh((prev) => {
        if (prev <= 1) {
          if (isMultiFeedActive) {
            handleCombineAllSources();
          } else {
            fetchStories(selectedSourceUrl, false);
          }
          return refreshIntervalMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [autoRefreshEnabled, refreshIntervalMinutes, selectedSourceUrl, isMultiFeedActive]);

  const formatCountdown = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    return `${mins}:${remainder.toString().padStart(2, '0')}`;
  };

  // Handle adding custom source
  const handleAddCustomSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSourceName.trim() || !newSourceUrl.trim()) {
      setAddSourceError('Please provide both a source name and website URL / RSS feed.');
      return;
    }

    if (isExcludedSource({ name: newSourceName, url: newSourceUrl, category: newSourceCategory })) {
      setAddSourceError('This source has been excluded from news tickers.');
      return;
    }

    setIsTestingSource(true);
    setAddSourceError(null);

    try {
      const testRes = await fetch('/api/news/fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: newSourceUrl.trim(), count: 20 }),
      });
      const testData = await testRes.json();

      if (!testData.success || !testData.headlines || testData.headlines.length === 0) {
        throw new Error(
          'Could not extract headlines from this URL. Please verify the web address (e.g. apnews.com, bbc.com, or RSS feed URL).'
        );
      }

      let newSourceObj: NewsSourceItem = {
        id: 'src_' + Date.now(),
        name: newSourceName.trim(),
        url: newSourceUrl.trim(),
        category: newSourceCategory || 'Custom',
        isCustom: true,
      };

      try {
        const saveRes = await fetch('/api/news/sources', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: newSourceName.trim(),
            url: newSourceUrl.trim(),
            category: newSourceCategory,
          }),
        });
        const saveData = await saveRes.json();
        if (saveData.source) {
          newSourceObj = saveData.source;
        }
      } catch (err) {}

      const updatedSources = [...sources, newSourceObj];
      setSources(updatedSources);
      localStorage.setItem('studio_news_sources', JSON.stringify(updatedSources));

      setSelectedSourceUrl(newSourceObj.url);
      onUpdateStories(testData.headlines, testData.headlines.map(() => formatSourceCategory(newSourceObj.category, newSourceObj.name)));
      setLastFetchedTime(Date.now());
      setLastFetchedSourceName(newSourceObj.name);
      setSecondsUntilRefresh(refreshIntervalMinutes * 60);

      setIsAddModalOpen(false);
      setNewSourceName('');
      setNewSourceUrl('');
      setNotificationMsg(`Added ${newSourceObj.name} and loaded 20 stories!`);
      setTimeout(() => setNotificationMsg(null), 4000);
    } catch (err: any) {
      setAddSourceError(err.message || 'Failed to connect to news source');
    } finally {
      setIsTestingSource(false);
    }
  };

  const handleDeleteSource = (sourceId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const filtered = sources.filter((s) => s.id !== sourceId);
    setSources(filtered);
    localStorage.setItem('studio_news_sources', JSON.stringify(filtered));
    fetch(`/api/news/sources/${sourceId}`, { method: 'DELETE' }).catch(() => {});
    if (activeSource?.id === sourceId && filtered.length > 0) {
      setSelectedSourceUrl(filtered[0].url);
    }
  };

  return (
    <div className="bg-[#080d1a] border border-cyan-900/60 rounded-lg p-3 space-y-3 shadow-md">
      {/* 1. TOP HEADER & AUTOMATION STATUS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-cyan-950/80">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-gradient-to-br from-cyan-500 to-indigo-600 flex items-center justify-center text-white shadow-xs">
            <Globe className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-cyan-200 tracking-wide uppercase">
                Smart Ticker Automation
              </span>
              <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                activeTickerMode === 'flipper'
                  ? 'bg-rose-950/90 text-rose-300 border border-rose-700/80'
                  : 'bg-cyan-950/90 text-cyan-300 border border-cyan-700/80'
              }`}>
                {activeTickerMode === 'flipper' ? 'POP TICKER (FLIPPER)' : 'SCROLL TICKER (CRAWL)'}
              </span>
              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-900 text-slate-300 border border-slate-700">
                {currentStoryCount} Stories
              </span>
            </div>
          </div>
        </div>

        {/* Keep the frequent fetch action visible; place feed administration in its own disclosure. */}
        <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => setShowSourceOptions((shown) => !shown)}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#131f38] hover:bg-[#1a2b4d] text-slate-300 hover:text-white border border-slate-700 text-[11px] font-semibold transition cursor-pointer"
          >
            <Rss className="w-3.5 h-3.5" />
            <span>Sources{showSourceOptions ? ' ▲' : ' ▼'}</span>
          </button>

          <button
            type="button"
            onClick={() => fetchStories(selectedSourceUrl, true)}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3 py-1 rounded bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-700 text-white text-[11px] font-bold transition cursor-pointer shadow-sm disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{isLoading ? 'Fetching...' : 'Fetch Headlines'}</span>
          </button>
        </div>
      </div>

      {/* 2. TICKER MOTION CONTROLLER & POP-UP FLIPPER AUTOMATION */}
      <div className="p-2.5 rounded-lg bg-[#050914] border border-[#162238] space-y-2 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-slate-300">Ticker style</span>
          </div>

          {/* Mode Switcher Buttons */}
          <div className="flex items-center gap-1 bg-[#0b101c] p-0.5 rounded-lg border border-[#1c2944]">
            <button
              type="button"
              onClick={() => handleUpdateTickerMode('flipper')}
              title="Show stories one at a time"
              className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-bold transition cursor-pointer ${
                activeTickerMode === 'flipper'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>Story by Story</span>
            </button>

            <button
              type="button"
              onClick={() => handleUpdateTickerMode('scroll')}
              title="Scroll headlines continuously"
              className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-bold transition cursor-pointer ${
                activeTickerMode === 'scroll'
                  ? 'bg-cyan-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Gauge className="w-3.5 h-3.5" />
              <span>Scroll</span>
            </button>
          </div>
        </div>

        {/* Dynamic Motion Controls based on selected mode */}
        {activeTickerMode === 'flipper' ? (
          /* Pop-Up Flipper Controls: Dwell Time, Counter & LIVE STEERING */
          <div className="space-y-2 pt-0.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label htmlFor={`ticker-duration-${itemId}`} className="text-[11px] font-semibold text-slate-300">Seconds per story</label>
                <span className="font-mono text-[11px] text-white">{activeDuration.toFixed(1)}s</span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <input
                  id={`ticker-duration-${itemId}`}
                  type="range"
                  min={2}
                  max={15}
                  step={0.5}
                  value={activeDuration}
                  onChange={(e) => handleUpdateDuration(Number(e.target.value))}
                  className="w-36 accent-rose-500 cursor-pointer"
                  title={`Set story duration: ${activeDuration} seconds`}
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleHold}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold transition cursor-pointer border ${
                    activeHoldIndex !== undefined
                      ? 'bg-amber-600 hover:bg-amber-500 text-white border-amber-400'
                      : 'bg-rose-950/80 hover:bg-rose-900 text-rose-200 border-rose-700 hover:text-white'
                  }`}
                  title={activeHoldIndex !== undefined ? 'Resume automatic story rotation' : 'Pause on current story'}
                >
                  {activeHoldIndex !== undefined ? (
                    <>
                      <Play className="w-3 h-3" />
                      <span>Resume</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-3 h-3" />
                      <span>Pause</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleNextStory}
                  className="flex items-center gap-1 px-2 py-1 rounded bg-[#10182b] hover:bg-slate-800 text-slate-300 hover:text-white text-[11px] font-semibold border border-slate-700 cursor-pointer"
                  title="Show next story"
                >
                  <span>Next</span>
                  <SkipForward className="w-3 h-3" />
                </button>
            </div>
          </div>
        ) : (
          /* Continuous scroll speed */
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-2">
              <label htmlFor={`ticker-speed-${itemId}`} className="text-[11px] font-semibold text-slate-300">Scroll speed</label>
              <span className="font-mono text-[11px] text-white">{tickerSpeed}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                id={`ticker-speed-${itemId}`}
                type="range"
                min={50}
                max={250}
                step={5}
                value={tickerSpeed}
                onChange={(e) => handleUpdateTickerSpeed(Number(e.target.value))}
                className="w-36 accent-cyan-500 cursor-pointer"
                title={`Set scroll speed: ${tickerSpeed}`}
              />
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => setShowSeparatorOptions((shown) => !shown)}
        className="flex items-center justify-between w-full px-2.5 py-1.5 rounded-lg bg-[#050914] border border-[#162238] text-[11px] font-semibold text-slate-300 hover:text-white"
      >
        <span>Logo between stories</span>
        <span>{showSeparatorOptions ? 'Hide' : 'Customize'}</span>
      </button>
      {showSeparatorOptions && <div className="p-2.5 rounded-lg bg-[#050914] border border-[#162238] space-y-2 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded bg-slate-900 border border-slate-700 flex items-center justify-center p-0.5 shrink-0 overflow-hidden shadow-xs">
              <img
                src={currentSeparatorImage || '/ticker-separator.svg'}
                alt="Logo Separator"
                className="w-full h-full object-contain"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-200 uppercase tracking-wider">
                  Story Logo Separator:
                </span>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-rose-950 text-rose-300 border border-rose-800/60 uppercase">
                  ACTIVE BETWEEN STORIES
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                Rendered between every story for all feed categories in continuous scroll &amp; story flipper
              </p>
            </div>
          </div>

          {/* Quick Separator Logo Options & Upload */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => handleUpdateSeparator('/ticker-separator.svg')}
              className={`px-2.5 py-1 rounded text-[10px] font-bold transition cursor-pointer border ${
                currentSeparatorImage === '/ticker-separator.svg'
                  ? 'bg-blue-600 text-white border-blue-400 shadow-xs'
                  : 'bg-slate-900 text-slate-300 hover:text-white border-slate-700'
              }`}
              title="Official Brynetic African Seal Stamp Logo Separator"
            >
              Brynetic Africa Seal
            </button>
            <button
              type="button"
              onClick={() => handleUpdateSeparator('/dreamtv-logo.svg')}
              className={`px-2.5 py-1 rounded text-[10px] font-bold transition cursor-pointer border ${
                currentSeparatorImage === '/dreamtv-logo.svg'
                  ? 'bg-rose-600 text-white border-rose-400 shadow-xs'
                  : 'bg-slate-900 text-slate-300 hover:text-white border-slate-700'
              }`}
              title="DreamTV Network Broadcast Logo Separator"
            >
              DreamTV Logo
            </button>
            <label className="flex items-center gap-1 px-2.5 py-1 rounded text-[10px] font-bold bg-indigo-950/90 hover:bg-indigo-900 text-indigo-300 hover:text-white border border-indigo-700/60 cursor-pointer shadow-xs transition">
              <Upload className="w-3 h-3 text-indigo-300" />
              <span>Upload Custom Logo</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>}

      {showSourceOptions && <div className="space-y-2 p-2.5 rounded-lg bg-[#050914] border border-[#162238]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-300">
            Active source: {isMultiFeedActive ? 'Combined feeds' : activeSource?.name || 'Selected'}
          </span>
          {!sportsOnly && <button
            type="button"
            onClick={() => {
              setAddSourceError(null);
              setIsAddModalOpen(true);
            }}
            className="px-2.5 py-1 rounded bg-[#131f38] hover:bg-[#1a2b4d] text-cyan-300 hover:text-white border border-cyan-800/60 text-[11px] font-semibold cursor-pointer"
          >
            + Add source
          </button>}
          <button
            type="button"
            onClick={handleSyncAllFeeds}
            disabled={isSyncingAll || isLoading}
            className="px-2.5 py-1 rounded bg-indigo-950/80 hover:bg-indigo-900 disabled:bg-slate-800 text-indigo-300 hover:text-white border border-indigo-700/60 text-[11px] font-semibold cursor-pointer disabled:cursor-not-allowed"
          >
            {isSyncingAll ? 'Syncing...' : 'Sync feeds'}
          </button>
          <button
            type="button"
            onClick={handleCombineAllSources}
            disabled={isCombiningAll || isLoading}
            className="px-2.5 py-1 rounded bg-purple-950/80 hover:bg-purple-900 disabled:bg-slate-800 text-purple-200 hover:text-white border border-purple-700/60 text-[11px] font-semibold cursor-pointer disabled:cursor-not-allowed"
          >
            {isCombiningAll ? 'Combining...' : 'Combine all'}
          </button>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
          <div className="flex items-center gap-1 flex-wrap">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1.5">
              Available Feed Sources:
            </span>
            {!sportsOnly && <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`px-2 py-0.5 rounded text-[10px] font-bold transition cursor-pointer ${
                categoryFilter === 'all'
                  ? 'bg-cyan-600 text-white shadow-xs'
                  : 'bg-slate-900/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              All ({sources.length})
            </button>}
            {!sportsOnly && <button
              type="button"
              onClick={() => setCategoryFilter('world')}
              className={`px-2 py-0.5 rounded text-[10px] font-bold transition cursor-pointer ${
                categoryFilter === 'world'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-900/80 text-blue-400/80 hover:text-blue-300'
              }`}
            >
              World News ({sources.filter((s) => !((s.category || '').toLowerCase().includes('sport') || s.id.includes('sport') || s.id === 'espn' || s.id === 'sports_mole' || s.url.includes('sportsmole') || (s.category || '').toLowerCase().includes('business') || s.id === 'reuters')).length})
            </button>}
            {!sportsOnly && <button
              type="button"
              onClick={() => setCategoryFilter('business')}
              className={`px-2 py-0.5 rounded text-[10px] font-bold transition cursor-pointer ${
                categoryFilter === 'business'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-900/80 text-emerald-400/80 hover:text-emerald-300'
              }`}
            >
              Business News ({sources.filter((s) => (s.category || '').toLowerCase().includes('business') || s.id === 'reuters').length})
            </button>}
            <button
              type="button"
              onClick={() => setCategoryFilter('sports')}
              className={`px-2 py-0.5 rounded text-[10px] font-bold transition cursor-pointer flex items-center gap-1 ${
                categoryFilter === 'sports'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-slate-900/80 text-amber-400/80 hover:text-amber-300'
              }`}
            >
              <span>Sports News ({sources.filter((s) => (s.category || '').toLowerCase().includes('sport') || s.id.includes('sport') || s.id === 'espn' || s.id === 'sports_mole' || s.url.includes('sportsmole')).length})</span>
            </button>

          </div>

        </div>

        <div className="flex flex-wrap gap-1.5">
          {availableSources
            .filter((s) => {
              const isSports = isSportsNewsSource(s);
              const isBusiness = (s.category || '').toLowerCase().includes('business') || s.id === 'reuters';
              const isWorld = !isSports && !isBusiness;

              if (categoryFilter === 'sports') return isSports;
              if (categoryFilter === 'business') return isBusiness;
              if (categoryFilter === 'world') return isWorld;
              return true;
            })
            .map((src, sIdx) => {
              const isSelected = !isMultiFeedActive && src.url === selectedSourceUrl;
              return (
                <div
                  key={`${src.id || 'src'}-${src.url || sIdx}`}
                  onClick={() => {
                    setSelectedSourceUrl(src.url);
                    fetchStories(src.url, true);
                  }}
                  className={`group flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition cursor-pointer border ${
                    isSelected
                      ? 'bg-cyan-950/90 text-cyan-200 border-cyan-500/80 shadow-xs'
                      : 'bg-[#0f172a] text-slate-300 hover:text-white border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {src.id === 'bbc' && (
                    <span className="font-extrabold text-[9px] bg-red-600 text-white px-1 rounded-xs tracking-tighter">
                      BBC
                    </span>
                  )}
                  {src.id === 'ap' && (
                    <span className="font-extrabold text-[9px] bg-amber-500 text-black px-1 rounded-xs tracking-tighter">
                      AP
                    </span>
                  )}
                  {src.id === 'reuters' && (
                    <span className="font-extrabold text-[9px] bg-orange-600 text-white px-1 rounded-xs tracking-tighter">
                      REUTERS
                    </span>
                  )}
                  {src.id === 'aljazeera' && (
                    <span className="font-extrabold text-[9px] bg-emerald-600 text-white px-1 rounded-xs tracking-tighter">
                      AJ
                    </span>
                  )}
                  {src.id === 'espn' && (
                    <span className="font-extrabold text-[9px] bg-red-600 text-white px-1 rounded-xs tracking-tighter">
                      ESPN
                    </span>
                  )}
                  {src.id === 'bbc_sport' && (
                    <span className="font-extrabold text-[9px] bg-amber-400 text-black px-1 rounded-xs tracking-tighter">
                      BBC SPORT
                    </span>
                  )}
                  {src.id === 'sky_sports' && (
                    <span className="font-extrabold text-[9px] bg-sky-600 text-white px-1 rounded-xs tracking-tighter">
                      SKY SPORT
                    </span>
                  )}
                  {src.id === 'sports_mole' && (
                    <span className="font-extrabold text-[9px] bg-emerald-600 text-white px-1 rounded-xs tracking-tighter">
                      SPORTS MOLE
                    </span>
                  )}
                  {src.isCustom && (
                    <span className="font-extrabold text-[9px] bg-purple-600 text-white px-1 rounded-xs tracking-tighter">
                      CUSTOM
                    </span>
                  )}
                  <span>{src.name}</span>
                  {isSelected && <Check className="w-3 h-3 text-cyan-400 ml-0.5" />}
                  {src.isCustom && (
                    <button
                      type="button"
                      title="Delete custom source"
                      onClick={(e) => handleDeleteSource(src.id, e)}
                      className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-red-400 transition ml-1"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              );
            })}
        </div>

      </div>
      }

      {/* 4. AUTO-REFRESH & LIVE STATUS BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2 rounded-md bg-[#050914] border border-[#1b253b]">
        {/* Left: Auto Refresh Toggle and Countdown */}
        <div className="flex items-center gap-3 flex-wrap">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoRefreshEnabled}
              onChange={(e) => setAutoRefreshEnabled(e.target.checked)}
              className="rounded bg-slate-900 border-slate-700 text-cyan-500 focus:ring-cyan-500/50 w-3.5 h-3.5 cursor-pointer"
            />
            <span className="text-[11px] font-semibold text-slate-200">Auto-refresh</span>
          </label>

          <div className="flex items-center gap-1.5">
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-1.5 border ${
                autoRefreshEnabled
                  ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60'
                  : 'bg-slate-900 text-slate-500 border-slate-800'
              }`}
            >
              <Clock className="w-3 h-3 text-emerald-400" />
              <span>Every {refreshIntervalMinutes} min</span>
            </span>

            {/* Quick interval switcher */}
            <select
              value={refreshIntervalMinutes}
              onChange={(e) => {
                const val = Number(e.target.value);
                setRefreshIntervalMinutes(val);
                setSecondsUntilRefresh(val * 60);
              }}
              className="bg-[#0b1222] border border-slate-800 text-slate-300 text-[10px] rounded px-1.5 py-0.5 focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option value={10}>10 min</option>
              <option value={20}>20 min</option>
              <option value={30}>30 min</option>
              <option value={60}>60 min</option>
            </select>
          </div>

        </div>

        {/* Last sync status */}
        <div className="flex items-center gap-2 text-[10px] text-slate-400">
          {notificationMsg ? (
            <span className="text-emerald-400 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              {notificationMsg}
            </span>
          ) : lastFetchedTime ? (
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              <span>Updated {new Date(lastFetchedTime).toLocaleTimeString()} · {lastFetchedSourceName}</span>
            </span>
          ) : (
            <span className="text-slate-500">{currentStoryCount} Stories active</span>
          )}

        </div>
      </div>

      {/* Add Custom Source Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0d1527] border border-cyan-700/60 rounded-xl max-w-md w-full p-4 space-y-4 shadow-2xl text-slate-200">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Rss className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Add News Feed Source
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-white text-xs px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <form onSubmit={handleAddCustomSource} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-300 block mb-1">
                  Source Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bloomberg, Sky News, France 24, Local Times"
                  value={newSourceName}
                  onChange={(e) => setNewSourceName(e.target.value)}
                  className="w-full bg-[#080d1a] border border-slate-700 rounded px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-300 block mb-1">
                  Website URL or RSS Feed
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. apnews.com, bbc.com, or https://example.com/rss.xml"
                  value={newSourceUrl}
                  onChange={(e) => setNewSourceUrl(e.target.value)}
                  className="w-full bg-[#080d1a] border border-slate-700 rounded px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
                <span className="text-[10px] text-slate-400 block mt-1">
                  Enter any website URL or RSS feed. 20 headlines will be automatically extracted and loaded into the Pop Ticker!
                </span>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-300 block mb-1">
                  Category (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. World, Politics, Tech, Financial, Sports"
                  value={newSourceCategory}
                  onChange={(e) => setNewSourceCategory(e.target.value)}
                  className="w-full bg-[#080d1a] border border-slate-700 rounded px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              {addSourceError && (
                <div className="flex items-center gap-2 p-2 rounded bg-rose-950/70 border border-rose-800/80 text-rose-200 text-xs">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{addSourceError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isTestingSource}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs shadow-md transition disabled:bg-slate-700 cursor-pointer"
                >
                  {isTestingSource ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Testing &amp; Extracting...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Add &amp; Load 20 Stories</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
