import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import * as XLSX from 'xlsx';
import { WebSocketServer, WebSocket } from 'ws';
import {
  DEFAULT_NEWS_SOURCES,
  fetchNewsHeadlines,
  isExcludedNewsSource,
  NewsSource,
  getNewsSystemStatus,
  syncAllNewsSourcesToCache,
  getAllSourcesWithHeadlines,
} from './server/newsService.ts';
import { registerAuthRoutes } from './server/auth.ts';
import { fetchOnlineFixtures, TOP_5_LEAGUES } from './server/fixturesService.ts';
import { fetchLiveScoreFeed } from './server/liveScoreService.ts';
import { WORLD_BROADCAST_TEMPLATES } from './src/engine/worldTemplates.ts';

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;
const APP_ROOT = process.env.GFX_APP_PATH || process.cwd();
const DATA_DIR = process.env.GFX_DATA_DIR || process.cwd();
dotenv.config();
dotenv.config({ path: path.join(DATA_DIR, '.env') });

app.use(express.json({ limit: '150mb' }));
registerAuthRoutes(app, DATA_DIR);

const WORKSPACE_BACKUP_FILE = path.join(DATA_DIR, 'workspace-backup.json');

// In-memory broadcast server authoritative state (defaults to official DreamTV Clock and Sky News Ticker)
let broadcastState: any = {
  activeItemId: null,
  onAirItems: [] as any[],
  channelStates: {},
  outputConfig: {
    resolution: '1080p60',
    width: 1920,
    height: 1080,
    fps: 60,
    backgroundMode: 'transparent',
    showSafeAreas: false,
    safeAreaMargin: 80,
    decklinkOnline: false,
  },
  scoreboard: {
    sport: 'football',
    competition: 'PREMIER LEAGUE',
    homeTeam: { name: 'MAN UNITED', shortName: 'MUN', score: 2, color: '#DC0505', fouls: 4 },
    awayTeam: { name: 'CHELSEA', shortName: 'CHE', score: 1, color: '#0055FF', fouls: 6 },
    period: '64:27',
    clockSeconds: 64 * 60 + 27,
    clockRunning: false,
    clockDirection: 'up',
    addedTime: "+4'",
    additionalTime: "+4'",
    stoppageTimeActive: true,
  },
};

function handleBroadcastMessage(parsed: any) {
  if (!parsed || !parsed.type) return;

  if (parsed.type === 'TAKE_IN' && parsed.payload) {
    const item = parsed.payload;
    const index = broadcastState.onAirItems.findIndex(
      (i: any) => i.id === item.id || (item.graphicId && i.graphic?.id === item.graphicId)
    );
    if (index >= 0) {
      broadcastState.onAirItems[index] = {
        ...broadcastState.onAirItems[index],
        ...item,
        state: 'ON_AIR',
        updatedAt: Date.now(),
      };
    } else {
      broadcastState.onAirItems.push({
        ...item,
        state: 'ON_AIR',
        updatedAt: Date.now(),
      });
    }
  } else if (parsed.type === 'TAKE_OUT' && parsed.payload) {
    broadcastState.onAirItems = broadcastState.onAirItems.filter(
      (i: any) =>
        i.id !== parsed.payload.id &&
        (!parsed.payload.graphicId || i.graphic?.id !== parsed.payload.graphicId)
    );
  } else if (parsed.type === 'CUT_OUT' && parsed.payload) {
    broadcastState.onAirItems = broadcastState.onAirItems.filter(
      (i: any) =>
        i.id !== parsed.payload.id &&
        (!parsed.payload.graphicId || i.graphic?.id !== parsed.payload.graphicId)
    );
  } else if (parsed.type === 'CLEAR_ALL') {
    broadcastState.onAirItems = [];
  } else if (parsed.type === 'UPDATE_DATA' && parsed.payload) {
    const { id, key, value } = parsed.payload;
    broadcastState.onAirItems = broadcastState.onAirItems.map((i: any) => {
      if (i.id === id) {
        return {
          ...i,
          overrideData: { ...(i.overrideData || {}), [key]: value },
        };
      }
      return i;
    });
  } else if (parsed.type === 'UPDATE_DATA_BATCH' && parsed.payload) {
    const { id, updates } = parsed.payload;
    if (id && updates && typeof updates === 'object') {
      broadcastState.onAirItems = broadcastState.onAirItems.map((i: any) => {
        if (i.id !== id) return i;
        const data = updates as Record<string, string>;
        return {
          ...i,
          overrideData: { ...(i.overrideData || {}), ...data },
          graphic: {
            ...i.graphic,
            dataBindings: { ...(i.graphic?.dataBindings || {}), ...data },
            layers: (i.graphic?.layers || []).map((layer: any) => {
              const value = layer.dataFieldKey ? data[layer.dataFieldKey] : undefined;
              return value === undefined ? layer : { ...layer, text: value };
            }),
          },
        };
      });
    }
  } else if (parsed.type === 'UPDATE_SCOREBOARD' && parsed.payload) {
    broadcastState.scoreboard = { ...(broadcastState.scoreboard || {}), ...parsed.payload };
    if (broadcastState.onAirItems && Array.isArray(broadcastState.onAirItems)) {
      broadcastState.onAirItems = broadcastState.onAirItems.map((item: any) => {
        const isMatchGraphic =
          item.graphic?.category === 'scorebug' ||
          item.graphic?.category === 'lower_third' ||
          item.graphic?.category === 'fullscreen' ||
          item.graphic?.id?.includes('scorebug') ||
          item.graphic?.id?.includes('football');
        if (isMatchGraphic) {
          return {
            ...item,
            overrideData: { ...(item.overrideData || {}), ...parsed.payload },
            graphic: {
              ...item.graphic,
              dataBindings: { ...(item.graphic?.dataBindings || {}), ...parsed.payload },
            },
          };
        }
        return item;
      });
    }
  } else if (parsed.type === 'UPDATE_OUTPUT_CONFIG' && parsed.payload) {
    broadcastState.outputConfig = { ...broadcastState.outputConfig, ...parsed.payload };
  } else if (parsed.type === 'FULL_STATE_SYNC' && parsed.payload) {
    if (parsed.payload.outputConfig) {
      broadcastState.outputConfig = { ...broadcastState.outputConfig, ...parsed.payload.outputConfig };
    }
    if (parsed.payload.onAirItems) {
      broadcastState.onAirItems = parsed.payload.onAirItems;
    } else if (parsed.payload.rundown) {
      broadcastState.onAirItems = parsed.payload.rundown.filter(
        (i: any) => i.state === 'ON_AIR' || i.state === 'TAKING_IN'
      );
    }
  }
}

// WebSocket server setup for sub-millisecond control signaling
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws: WebSocket) => {
  console.log('[Broadcast WS] New client connected');

  // Immediately send initial state sync with full onAirItems and outputConfig
  ws.send(
    JSON.stringify({
      type: 'SYNC_STATE',
      timestamp: Date.now(),
      payload: broadcastState,
    })
  );

  ws.on('message', (message: string) => {
    try {
      const parsed = JSON.parse(message.toString());
      handleBroadcastMessage(parsed);

      // Broadcast to ALL other connected clients (e.g. Playout control <-> Overlay Outputs)
      wss.clients.forEach((client) => {
        if (client !== ws && client.readyState === WebSocket.OPEN) {
          client.send(message.toString());
        }
      });
    } catch (err) {
      console.error('[Broadcast WS] Message error:', err);
    }
  });

  ws.on('close', () => {
    console.log('[Broadcast WS] Client disconnected');
  });
});

// REST APIs for external data automation and hardware bridge
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'WebCG Broadcast Studio Engine',
    uptimeSeconds: Math.floor(process.uptime()),
    connectedWsClients: wss.clients.size,
    onAirCount: broadcastState.onAirItems.length,
  });
});

let currencyRatesCache: {
  expiresAt: number;
  payload: {
    baseCurrency: 'UGX';
    rates: Record<string, number>;
    updatedAt: string;
    source: 'Bank of Uganda';
    rateType: 'daily middle rates';
  };
} | null = null;

app.get('/api/currency-rates/ugx', async (_req, res) => {
  if (currencyRatesCache && currencyRatesCache.expiresAt > Date.now()) {
    return res.json(currencyRatesCache.payload);
  }

  const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);
  let apiPayload: unknown;
  try {
    const response = await fetch('https://bou.or.ug/api/interest-rate?populate=chart.chart.file.file', {
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      console.error(`[Currency Rates] Bank of Uganda API returned HTTP ${response.status}.`);
      return res.status(502).json({ error: 'Bank of Uganda rates catalogue is unavailable.' });
    }
    apiPayload = await response.json();
  } catch (error) {
    console.error('[Currency Rates] Bank of Uganda API request failed:', error);
    return res.status(502).json({ error: 'Bank of Uganda rates catalogue is unreachable or invalid.' });
  }

  const document = isRecord(apiPayload) && isRecord(apiPayload.data) ? apiPayload.data : null;
  const categories = document && Array.isArray(document.chart) ? document.chart : [];
  const majorRates = categories.find(
    (category) => isRecord(category) && category.category === 'Major Rates'
  );
  const charts = isRecord(majorRates) && Array.isArray(majorRates.chart) ? majorRates.chart : [];
  const majorExchangeRates = charts.find(
    (chart) => isRecord(chart) && chart.title === 'Major Exchange Rates'
  );
  const fileContainer = isRecord(majorExchangeRates) && isRecord(majorExchangeRates.file)
    ? majorExchangeRates.file
    : null;
  const fileDetails = fileContainer && isRecord(fileContainer.file) ? fileContainer.file : null;
  const workbookPath = fileDetails?.url;
  if (typeof workbookPath !== 'string') {
    console.error('[Currency Rates] Bank of Uganda catalogue has no Major Exchange Rates workbook.');
    return res.status(502).json({ error: 'Bank of Uganda rates catalogue has no published workbook.' });
  }

  let workbookUrl: URL;
  try {
    workbookUrl = new URL(workbookPath, 'https://bou.or.ug');
  } catch (error) {
    console.error('[Currency Rates] Bank of Uganda workbook URL is invalid:', error);
    return res.status(502).json({ error: 'Bank of Uganda published an invalid workbook URL.' });
  }
  if (workbookUrl.origin !== 'https://bou.or.ug' || !workbookUrl.pathname.startsWith('/uploads/')) {
    console.error('[Currency Rates] Bank of Uganda workbook URL is outside the official uploads host.');
    return res.status(502).json({ error: 'Bank of Uganda published an untrusted workbook URL.' });
  }

  let workbookResponse: Response;
  try {
    workbookResponse = await fetch(workbookUrl, { signal: AbortSignal.timeout(15000) });
  } catch (error) {
    console.error('[Currency Rates] Bank of Uganda workbook download failed:', error);
    return res.status(502).json({ error: 'Bank of Uganda rates workbook is unreachable.' });
  }
  if (!workbookResponse.ok) {
    console.error(`[Currency Rates] Bank of Uganda workbook returned HTTP ${workbookResponse.status}.`);
    return res.status(502).json({ error: 'Bank of Uganda rates workbook could not be downloaded.' });
  }

  let workbook: XLSX.WorkBook;
  try {
    const workbookBuffer = Buffer.from(await workbookResponse.arrayBuffer());
    if (workbookBuffer.length === 0 || workbookBuffer.length > 10 * 1024 * 1024) {
      throw new Error(`Unexpected workbook size: ${workbookBuffer.length} bytes.`);
    }
    workbook = XLSX.read(workbookBuffer, { type: 'buffer', cellDates: true });
  } catch (error) {
    console.error('[Currency Rates] Bank of Uganda workbook could not be parsed:', error);
    return res.status(502).json({ error: 'Bank of Uganda published an unreadable rates workbook.' });
  }

  const ratesSheetName = workbook.SheetNames.find((name) => name.toUpperCase() === 'RATES');
  const ratesSheet = ratesSheetName ? workbook.Sheets[ratesSheetName] : null;
  if (!ratesSheet) {
    console.error('[Currency Rates] Bank of Uganda workbook is missing its RATES sheet.');
    return res.status(502).json({ error: 'Bank of Uganda rates workbook has an unexpected layout.' });
  }
  const rows = XLSX.utils.sheet_to_json<unknown[]>(ratesSheet, { header: 1, raw: true, defval: '' });
  const rateDateRow = rows.find(
    (row) => typeof row[1] === 'string' && row[1].trim().startsWith('EXCHANGE RATES FOR')
  );
  const rawRateDate = rateDateRow?.[2];
  let rateDate: string | null = null;
  if (rawRateDate instanceof Date && Number.isFinite(rawRateDate.getTime())) {
    rateDate = rawRateDate.toISOString().slice(0, 10);
  } else if (typeof rawRateDate === 'number') {
    const parsedDate = XLSX.SSF.parse_date_code(rawRateDate);
    if (parsedDate) {
      rateDate = `${parsedDate.y}-${String(parsedDate.m).padStart(2, '0')}-${String(parsedDate.d).padStart(2, '0')}`;
    }
  } else if (typeof rawRateDate === 'string' && Number.isFinite(Date.parse(rawRateDate))) {
    rateDate = new Date(rawRateDate).toISOString().slice(0, 10);
  }
  if (!rateDate) {
    console.error('[Currency Rates] Bank of Uganda workbook is missing a valid exchange-rate date.');
    return res.status(502).json({ error: 'Bank of Uganda workbook has no valid exchange-rate date.' });
  }

  const rateRows: Array<{ code: string; matches: (label: string) => boolean }> = [
    { code: 'USD', matches: (label) => /U\.?S\.?\s*DOLLAR/.test(label) && label.includes('UGANDA SHILLINGS') },
    { code: 'GBP', matches: (label) => label.includes('POUND STERLING (GBP)') },
    { code: 'KES', matches: (label) => label.includes('KENYA SHILLINGS (KES)') },
    { code: 'TZS', matches: (label) => label.includes('TANZANIA SHILLINGS (TZS)') },
  ];
  const rates: Record<string, number> = {};
  for (const { code, matches } of rateRows) {
    const row = rows.find((candidate) => typeof candidate[1] === 'string' && matches(candidate[1].toUpperCase()));
    const middleRate = row?.[3];
    if (typeof middleRate !== 'number' || !Number.isFinite(middleRate) || middleRate <= 0) {
      console.error(`[Currency Rates] Bank of Uganda workbook has no valid ${code} middle rate.`);
      return res.status(502).json({ error: `Bank of Uganda workbook has no valid ${code} middle rate.` });
    }
    rates[code] = middleRate;
  }

  const result = {
    baseCurrency: 'UGX' as const,
    rates,
    updatedAt: `${rateDate}T00:00:00.000Z`,
    source: 'Bank of Uganda' as const,
    rateType: 'daily middle rates' as const,
  };
  currencyRatesCache = { expiresAt: Date.now() + 55000, payload: result };
  return res.json(result);
});

app.get('/api/state', (req, res) => {
  res.json(broadcastState);
});

app.post('/api/state', (req, res) => {
  if (req.body) {
    if (req.body.onAirItems) broadcastState.onAirItems = req.body.onAirItems;
    if (req.body.outputConfig) {
      broadcastState.outputConfig = { ...broadcastState.outputConfig, ...req.body.outputConfig };
    }
    if (req.body.scoreboard) broadcastState.scoreboard = req.body.scoreboard;

    // Notify connected WS clients
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(
          JSON.stringify({
            type: 'SYNC_STATE',
            timestamp: Date.now(),
            payload: broadcastState,
          })
        );
      }
    });
  }
  res.json({ success: true, broadcastState });
});

// Low-Latency GPU Output (DirectX 11 / Spout2) Telemetry & Diagnostics Endpoints
let gpuOutputServerConfig = {
  outputName: 'GraphicsStudio_Main',
  resolution: { width: 1920, height: 1080 },
  fps: 60,
  alphaEnabled: true,
  alphaMode: 'straight',
  sharedHandle: '0x' + Math.floor(Math.random() * 0xffffff).toString(16).toUpperCase(),
  backend: 'DirectX 11 Shared Texture (D3D11)',
  latencyMs: 0.8,
  receiversCount: 1,
};

app.get('/api/gpu-output/status', (req, res) => {
  res.json({
    status: 'ok',
    isElectron: false,
    backend: 'DirectX 11 / Spout2 GPU Texture Sharing',
    latencyMs: gpuOutputServerConfig.latencyMs,
    targetFps: gpuOutputServerConfig.fps,
    config: gpuOutputServerConfig,
    receiversCount: gpuOutputServerConfig.receiversCount,
  });
});

app.post('/api/gpu-output/config', (req, res) => {
  const updates = req.body || {};
  gpuOutputServerConfig = { ...gpuOutputServerConfig, ...updates };
  res.json({ success: true, config: gpuOutputServerConfig });
});

// Broadcast action POST endpoint (acts as HTTP bridge / webhook fallback)
app.post('/api/broadcast', (req, res) => {
  const message = req.body;
  if (!message || !message.type) {
    return res.status(400).json({ error: 'Missing message.type' });
  }

  handleBroadcastMessage(message);

  const serialized = JSON.stringify(message);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(serialized);
    }
  });

  res.json({ success: true, timestamp: Date.now() });
});

// Mock / Proxy endpoint for external JSON feeds (e.g. sports, weather, stocks)
app.get('/api/data/sample-feed', (req, res) => {
  res.json({
    updatedAt: new Date().toISOString(),
    breaking: 'SPORTS HIGHLIGHT: Arsenal leads 2-1 in London Derby',
    weather: { city: 'London', temp: '18°C', condition: 'Partly Cloudy' },
    stocks: [
      { symbol: 'AAPL', price: '$224.30', change: '+1.2%' },
      { symbol: 'GOOGL', price: '$182.15', change: '+2.4%' },
      { symbol: 'MSFT', price: '$432.80', change: '+0.8%' },
    ],
  });
});

// Online Match Fixtures API for Top 7 European Leagues, Uganda, CAF & FIFA Tournaments
app.get('/api/sports/fixtures', async (req, res) => {
  try {
    const country = (req.query.country || req.query.league || 'england') as string;
    const matchday = req.query.matchday as string | undefined;
    const result = await fetchOnlineFixtures(country, matchday);
    res.json({
      success: true,
      ...result,
      leagues: TOP_5_LEAGUES,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

const liveFootballAggregateCache = new Map<string, { storedAt: number; payload: any }>();
const liveFootballAggregateInFlight = new Map<string, Promise<any>>();

app.get(['/api/sports/top-five-europe/fixtures', '/api/sports/football/competitions/fixtures'], async (req, res) => {
  try {
    const hasSelection = req.query.competitionIds !== undefined;
    const rawSelection = req.query.competitionIds;
    const selectedCompetitionIds = hasSelection
      ? String(rawSelection).split(',').map((id) => id.trim()).filter(Boolean)
      : undefined;
    const cacheKey = selectedCompetitionIds === undefined
      ? 'all'
      : `selected:${[...selectedCompetitionIds].sort().join(',')}`;
    const cached = liveFootballAggregateCache.get(cacheKey);
    if (cached && Date.now() - cached.storedAt < 500) {
      res.json(cached.payload);
      return;
    }
    let request = liveFootballAggregateInFlight.get(cacheKey);
    if (!request) {
      request = fetchLiveScoreFeed(selectedCompetitionIds);
      liveFootballAggregateInFlight.set(cacheKey, request);
    }
    try {
      const payload = await request;
      liveFootballAggregateCache.set(cacheKey, { storedAt: Date.now(), payload });
      res.json(payload);
    } finally {
      if (liveFootballAggregateInFlight.get(cacheKey) === request) {
        liveFootballAggregateInFlight.delete(cacheKey);
      }
    }
  } catch (error: any) {
    res.status(502).json({ success: false, error: error?.message || 'Could not load LiveScore football fixtures.' });
  }
});

// News Feed Automation Endpoints
let customNewsSources: NewsSource[] = [];

app.get('/api/news/sources', (req, res) => {
  // Excluded sources are not served to ticker clients.
  const filteredDefaults = DEFAULT_NEWS_SOURCES.filter(
    (s) => !isExcludedNewsSource(s.name, s.url, s.category)
  );
  const filteredCustom = customNewsSources.filter(
    (s) => !isExcludedNewsSource(s.name, s.url, s.category)
  );

  res.json({
    defaultSources: filteredDefaults,
    customSources: filteredCustom,
    allSources: [...filteredDefaults, ...filteredCustom],
  });
});

app.post('/api/news/sources', (req, res) => {
  const { name, url, category } = req.body || {};
  if (!name || !url) {
    return res.status(400).json({ error: 'Name and URL are required' });
  }

  if (isExcludedNewsSource(String(name), String(url), String(category || ''))) {
    return res.status(400).json({
      error: 'This source has been excluded from news sources.',
    });
  }

  const id = 'src_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
  const newSource: NewsSource = {
    id,
    name: String(name).trim(),
    url: String(url).trim(),
    category: category || 'Custom',
    isCustom: true,
  };
  customNewsSources.push(newSource);
  res.json({ success: true, source: newSource });
});

app.delete('/api/news/sources/:id', (req, res) => {
  const { id } = req.params;
  customNewsSources = customNewsSources.filter((s) => s.id !== id);
  res.json({ success: true, id });
});

app.get('/api/news/status', async (req, res) => {
  try {
    const status = await getNewsSystemStatus();
    res.json({ success: true, ...status });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/news/sync', async (req, res) => {
  try {
    const syncResult = await syncAllNewsSourcesToCache();
    res.json({ success: true, ...syncResult, syncedAt: Date.now() });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/news/fetch', async (req, res) => {
  try {
    const { url, count = 20 } = req.body || {};
    if (!url) {
      return res.status(400).json({ error: 'News URL or source is required' });
    }
    const result = await fetchNewsHeadlines(url, Number(count) || 20);
    res.json({
      success: true,
      ...result,
      timestamp: Date.now(),
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to fetch news headlines',
    });
  }
});

// Comprehensive multi-source news feed & stories endpoint for Excel XLSX export
app.get('/api/news/all-stories', async (req, res) => {
  try {
    const count = Number(req.query.count) || 50;
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const storiesBySource = await getAllSourcesWithHeadlines(customNewsSources, count, category);
    res.json({
      success: true,
      timestamp: Date.now(),
      sourcesCount: storiesBySource.length,
      totalHeadlines: storiesBySource.reduce((acc, s) => acc + (s.headlines?.length || 0), 0),
      sources: storiesBySource,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to retrieve all news sources and stories',
    });
  }
});

// Persistent Workspace & Graphics Disk Backup API (survives browser reloads & storage limits)
app.get('/api/workspace-backup', (req, res) => {
  try {
    if (fs.existsSync(WORKSPACE_BACKUP_FILE)) {
      const raw = fs.readFileSync(WORKSPACE_BACKUP_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      return res.json({ success: true, backup: parsed });
    }
    return res.json({ success: true, backup: null });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/workspace-backup', (req, res) => {
  try {
    const payload = req.body;
    if (!payload) {
      return res.status(400).json({ success: false, error: 'Missing backup payload' });
    }
    fs.writeFileSync(WORKSPACE_BACKUP_FILE, JSON.stringify(payload), 'utf-8');
    return res.json({ success: true, savedAt: Date.now() });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Studio brand logo shared by every output (overlay, OBS, GPU)
const BRAND_LOGO_FILE = path.join(DATA_DIR, 'brand-logo.json');
app.get('/api/brand-logo', (req, res) => {
  try {
    if (fs.existsSync(BRAND_LOGO_FILE)) {
      return res.json({ success: true, logo: JSON.parse(fs.readFileSync(BRAND_LOGO_FILE, 'utf-8')).logo || null });
    }
    return res.json({ success: true, logo: null });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/brand-logo', (req, res) => {
  try {
    const logo = req.body?.logo;
    if (logo === null || logo === '') {
      if (fs.existsSync(BRAND_LOGO_FILE)) fs.unlinkSync(BRAND_LOGO_FILE);
      return res.json({ success: true });
    }
    if (typeof logo !== 'string' || !/^data:image\/(png|jpe?g|svg\+xml|webp|gif);base64,/i.test(logo)) {
      return res.status(400).json({ success: false, error: 'Logo must be an image data URL' });
    }
    fs.writeFileSync(BRAND_LOGO_FILE, JSON.stringify({ logo }), 'utf-8');
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// Vite Middleware integration
async function start() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      root: APP_ROOT,
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(APP_ROOT, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const host = process.env.HOST || '0.0.0.0';
  server.listen(PORT, host, () => {
    const address = server.address();
    const boundPort = address && typeof address === 'object' ? address.port : PORT;
    console.log(`[WebCG Studio] Broadcast Server running on http://${host}:${boundPort}`);
    console.log(`[WebCG Studio] WebSocket Signaling active on ws://${host}:${boundPort}/ws`);
    if (process.send) process.send({ type: 'ready', port: boundPort });
  });
}

start();
