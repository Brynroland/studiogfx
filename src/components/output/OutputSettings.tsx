import React, { useState, useEffect, useRef } from 'react';
import { 
  Copy, 
  Check, 
  ExternalLink, 
  Video, 
  Layers, 
  Play,
  Square,
  Sparkles,
  HelpCircle,
  ShieldCheck,
  CheckCircle2,
  Globe,
  Monitor,
  Zap,
  Cpu,
  Activity,
  Radio,
  Settings2,
  RotateCcw,
  AlertTriangle,
  Flame,
  Gauge,
  Sliders,
  Terminal,
  CheckCircle,
  XCircle,
  Tv,
  Maximize2,
  X
} from 'lucide-react';
import { BroadcastRenderer } from '../../engine/renderEngine';
import { OutputConfig, RundownItem } from '../../types';
import { broadcastClient } from '../../websocket/client';
import { DEFAULT_GRAPHIC_PRESETS } from '../../engine/presets';
import { outputManager } from '../../outputs/OutputManager';
import { OutputStatus, GpuOutputConfig, GpuAdapterInfo } from '../../outputs/types';
import { OverlayView } from './OverlayView';
import { useBrandLogo, setBrandLogo } from '../../utils/brandLogo';

interface OutputSettingsProps {
  outputConfig: OutputConfig;
  rundown?: RundownItem[];
  onUpdateOutputConfig: (config: Partial<OutputConfig>) => void;
  onTakeIn?: (item: RundownItem) => void;
  onTakeOut?: (item: RundownItem) => void;
  onClearAll?: () => void;
}

export const OutputSettings: React.FC<OutputSettingsProps> = ({
  outputConfig,
  rundown = [],
  onUpdateOutputConfig,
  onTakeIn,
  onTakeOut,
  onClearAll,
}) => {
  // Output Selection: Browser Overlay vs Low-Latency GPU Output
  const [selectedMethod, setSelectedMethod] = useState<'browser' | 'gpu'>('browser');
  const brandLogo = useBrandLogo();

  // Copy notification state
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [testPlaying, setTestPlaying] = useState<boolean>(false);
  const [isProgramModalOpen, setIsProgramModalOpen] = useState<boolean>(false);
  const [selectedOverlayGraphicId, setSelectedOverlayGraphicId] = useState<string>('');

  // GPU Output State & Telemetry
  const gpuOutput = outputManager.getGpuOutput();
  const [gpuConfig, setGpuConfig] = useState<GpuOutputConfig>(() => gpuOutput.getConfig());
  const [gpuStatus, setGpuStatus] = useState<OutputStatus>(() => gpuOutput.getStatus());
  const [browserStatus, setBrowserStatus] = useState<OutputStatus>(() => outputManager.getBrowserOutput().getStatus());
  const [adapters, setAdapters] = useState<GpuAdapterInfo[]>(() => gpuOutput.getAvailableAdapters());
  const [isStartingGpu, setIsStartingGpu] = useState<boolean>(false);

  // Subscribe to OutputManager status updates
  useEffect(() => {
    const unsub = outputManager.subscribe((type, status) => {
      if (type === 'gpu') {
        setGpuStatus({ ...status });
      } else {
        setBrowserStatus({ ...status });
      }
    });
    return unsub;
  }, []);

  // Poll adapters if initial list was empty
  useEffect(() => {
    const timer = setInterval(() => {
      const currentAdapters = gpuOutput.getAvailableAdapters();
      if (currentAdapters.length > 0 && adapters.length === 0) {
        setAdapters(currentAdapters);
      }
      setGpuStatus(gpuOutput.getStatus());
    }, 1000);
    return () => clearInterval(timer);
  }, [gpuOutput, adapters.length]);

  const getOverlayUrl = () => {
    if (typeof window === 'undefined') return '';
    const url = new URL(`${window.location.origin}/?mode=overlay`);
    if (selectedOverlayGraphicId) url.searchParams.set('graphicId', selectedOverlayGraphicId);
    return url.toString();
  };

  const getObsOverlayUrl = () => {
    if (typeof window === 'undefined') return '';
    const url = new URL(`${window.location.origin}/?mode=overlay&obs=1&bg=transparent`);
    if (selectedOverlayGraphicId) url.searchParams.set('graphicId', selectedOverlayGraphicId);
    return url.toString();
  };

  const getLiteOverlayUrl = () => {
    if (typeof window === 'undefined') return '';
    const url = new URL(`${window.location.origin}/?mode=overlay&lite=1`);
    if (selectedOverlayGraphicId) url.searchParams.set('graphicId', selectedOverlayGraphicId);
    return url.toString();
  };

  const getTimeZoneUrl = () => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}/?mode=timezone`;
  };

  const currentOverlayUrl = getOverlayUrl();
  const currentObsOverlayUrl = getObsOverlayUrl();
  const currentLiteOverlayUrl = getLiteOverlayUrl();
  const currentTimeZoneUrl = getTimeZoneUrl();
  const overlayGraphicOptions = Array.from(new Map(rundown.map((item) => [item.graphic.id, item.graphic])).values());

  const handleCopyUrl = (url: string, key: string) => {
    navigator.clipboard.writeText(url);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleOpenPopout = () => {
    try {
      const url = getOverlayUrl();
      window.open(
        url,
        `WebCG_Studio_Output_${selectedOverlayGraphicId || 'all'}`,
        'width=1920,height=1080,menubar=no,toolbar=no,location=no,status=no'
      );
    } catch (e) {
      console.warn('Popout blocked or not permitted in iframe', e);
    }
  };

  const handleOpenTimeZonePopout = () => {
    try {
      const url = getTimeZoneUrl();
      window.open(
        url,
        'WebCG_TimeZone_Scroll',
        'width=800,height=300,menubar=no,toolbar=no,location=no,status=no'
      );
    } catch (e) {
      console.warn('Popout blocked or not permitted in iframe', e);
    }
  };

  const handleTriggerTestGraphic = () => {
    const preset = DEFAULT_GRAPHIC_PRESETS[0];
    if (!testPlaying) {
      setTestPlaying(true);
      outputManager.dispatchPlayoutCommand('TAKE', {
        id: 'test_rd_' + Date.now(),
        graphicId: preset.id,
        graphic: preset,
        title: preset.name,
        channel: 1,
        overrideData: {
          title: 'Output Connection Verified',
          subtitle: selectedMethod === 'gpu' ? 'Spout DirectX 11 GPU Shared Texture' : '32-Bit Alpha Transparent Stream Active',
        },
      });
    } else {
      setTestPlaying(false);
      outputManager.dispatchPlayoutCommand('CLEAR');
    }
  };

  // Live Browser Overlay Monitor State
  const monitorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const monitorRendererRef = useRef<BroadcastRenderer | null>(null);
  const [monitorBgMode, setMonitorBgMode] = useState<'checkerboard' | 'black' | 'chroma_green' | 'transparent'>('checkerboard');
  const [monitorFps, setMonitorFps] = useState<number>(60);

  // Check if DreamTV Clock & Sky News Ticker are currently taken on air
  const isDreamTvClockOnAir = rundown.some(
    (r) =>
      (r.state === 'ON_AIR' || r.state === 'TAKING_IN') &&
      (r.graphicId === 'preset_dreamtv_world_city_clock' ||
        r.graphicId === 'preset_dreamtv_countdown_days' ||
        r.graphic?.id === 'preset_dreamtv_world_city_clock' ||
        r.graphic?.id === 'preset_dreamtv_countdown_days' ||
        r.graphic?.name?.toLowerCase().includes('dreamtv') ||
        r.graphic?.name?.toLowerCase().includes('tv bug'))
  );

  const isSkyNewsTickerOnAir = rundown.some(
    (r) =>
      (r.state === 'ON_AIR' || r.state === 'TAKING_IN') &&
      (r.graphicId === 'preset_ticker_flipper_skynews' ||
        r.graphic?.id === 'preset_ticker_flipper_skynews' ||
        r.graphic?.category === 'ticker_flipper' ||
        r.graphic?.category === 'ticker' ||
        r.graphic?.name?.toLowerCase().includes('sky news'))
  );

  // Live 60 FPS Browser Overlay Preview Render Loop
  useEffect(() => {
    if (!monitorCanvasRef.current) return;
    const renderer = new BroadcastRenderer(monitorCanvasRef.current);
    monitorRendererRef.current = renderer;

    let animId: number;
    let frames = 0;
    let lastTime = performance.now();

    const loop = () => {
      // Gather active on-air items, or default to the official DreamTV Clock and Sky News Ticker if idle
      let activeItems = rundown
        .filter((i) => i && i.graphic && i.graphic.id && (i.state === 'ON_AIR' || i.state === 'TAKING_IN'))
        .map((i) => ({
          graphic: i.graphic,
          data: { ...i.graphic.dataBindings, ...i.overrideData },
          onAir: true,
          layer: i.layer || i.channel || 1,
        }));

      // If no rundown items currently marked ON_AIR, preview official templates so screen is never blank!
      if (activeItems.length === 0) {
        activeItems = DEFAULT_GRAPHIC_PRESETS.map((preset, idx) => ({
          graphic: preset,
          data: { ...preset.dataBindings },
          onAir: true,
          layer: preset.layer || idx + 1,
        }));
      }

      // Ensure transform & layer transforms are 100% visible
      activeItems.forEach((item) => {
        if (!item.graphic || !item.graphic.id) return;
        const transform = renderer.getTransform(item.graphic.id);
        if (transform.opacity < 0.1) {
          transform.opacity = 1;
          transform.scale = 1;
          transform.scaleX = 1;
          transform.scaleY = 1;
          transform.x = 0;
          transform.y = 0;
          transform.rotation = 0;
        }

        if (item.graphic.layers && Array.isArray(item.graphic.layers)) {
          item.graphic.layers.forEach((l) => {
            const lKey = `${item.graphic.id}_${l.id}`;
            const lt = renderer.getLayerTransform(lKey);
            if (lt && lt.opacity < 0.1) {
              lt.opacity = 1;
              lt.scale = 1;
              lt.scaleX = 1;
              lt.scaleY = 1;
              lt.x = 0;
              lt.y = 0;
            }
          });
        }
      });

      // Everything is strictly alpha output
      const frameConfig: OutputConfig = {
        ...outputConfig,
        backgroundMode: 'transparent',
      };

      try {
        renderer.renderFrame(activeItems, frameConfig);
      } catch (err) {
        console.error('[Browser Monitor Canvas] renderFrame error:', err);
      }

      frames++;
      const now = performance.now();
      if (now - lastTime >= 1000) {
        setMonitorFps(Math.round((frames * 1000) / (now - lastTime)));
        frames = 0;
        lastTime = now;
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      renderer.destroy();
      monitorRendererRef.current = null;
    };
  }, [rundown, outputConfig, selectedMethod]);

  // Quick Action: Take DreamTV Clock On-Air
  const handleToggleDreamTvClock = () => {
    const clockPreset = DEFAULT_GRAPHIC_PRESETS.find((p) => p.id === 'preset_dreamtv_world_city_clock') || DEFAULT_GRAPHIC_PRESETS[0];
    const existingInRundown = rundown.find(
      (r) => r.graphicId === clockPreset.id || r.graphic?.id === clockPreset.id || r.id === 'default_onair_' + clockPreset.id
    );

    if (isDreamTvClockOnAir) {
      if (onTakeOut && existingInRundown) {
        onTakeOut(existingInRundown);
      }
      broadcastClient.send({
        type: 'TAKE_OUT',
        timestamp: Date.now(),
        payload: { id: existingInRundown?.id || ('default_onair_' + clockPreset.id), graphicId: clockPreset.id },
      });
    } else {
      const itemToAir: RundownItem = existingInRundown || {
        id: 'default_onair_' + clockPreset.id,
        graphicId: clockPreset.id,
        graphic: clockPreset,
        title: clockPreset.name,
        state: 'ON_AIR',
        overrideData: {},
        activePage: 1,
        totalPages: 1,
        channel: 1,
        layer: 4,
        updatedAt: Date.now(),
      };
      if (onTakeIn) {
        onTakeIn(itemToAir);
      }
      broadcastClient.send({
        type: 'TAKE_IN',
        timestamp: Date.now(),
        payload: {
          id: itemToAir.id,
          graphicId: clockPreset.id,
          graphic: clockPreset,
          title: clockPreset.name,
          channel: 1,
          layer: 4,
          overrideData: {},
        },
      });
    }
  };

  // Quick Action: Take Sky News Ticker On-Air
  const handleToggleSkyNewsTicker = () => {
    const tickerPreset = DEFAULT_GRAPHIC_PRESETS.find((p) => p.id === 'preset_ticker_flipper_skynews') || DEFAULT_GRAPHIC_PRESETS[1] || DEFAULT_GRAPHIC_PRESETS[0];
    const existingInRundown = rundown.find(
      (r) => r.graphicId === tickerPreset.id || r.graphic?.id === tickerPreset.id || r.id === 'default_onair_' + tickerPreset.id
    );

    if (isSkyNewsTickerOnAir) {
      if (onTakeOut && existingInRundown) {
        onTakeOut(existingInRundown);
      }
      broadcastClient.send({
        type: 'TAKE_OUT',
        timestamp: Date.now(),
        payload: { id: existingInRundown?.id || ('default_onair_' + tickerPreset.id), graphicId: tickerPreset.id },
      });
    } else {
      const itemToAir: RundownItem = existingInRundown || {
        id: 'default_onair_' + tickerPreset.id,
        graphicId: tickerPreset.id,
        graphic: tickerPreset,
        title: tickerPreset.name,
        state: 'ON_AIR',
        overrideData: {},
        activePage: 1,
        totalPages: 1,
        channel: 1,
        layer: 1,
        updatedAt: Date.now(),
      };
      if (onTakeIn) {
        onTakeIn(itemToAir);
      }
      broadcastClient.send({
        type: 'TAKE_IN',
        timestamp: Date.now(),
        payload: {
          id: itemToAir.id,
          graphicId: tickerPreset.id,
          graphic: tickerPreset,
          title: tickerPreset.name,
          channel: 1,
          layer: 1,
          overrideData: {},
        },
      });
    }
  };

  const handleClearAllOutput = () => {
    if (onClearAll) {
      onClearAll();
    }
    broadcastClient.send({
      type: 'CLEAR_ALL',
      timestamp: Date.now(),
    });
  };

  // GPU Output Handlers
  const handleStartGpuOutput = async () => {
    setIsStartingGpu(true);
    try {
      await gpuOutput.start();
      setGpuStatus(gpuOutput.getStatus());
    } finally {
      setIsStartingGpu(false);
    }
  };

  const handleStopGpuOutput = async () => {
    await gpuOutput.stop();
    setGpuStatus(gpuOutput.getStatus());
  };

  const handleGpuConfigChange = (partial: Partial<GpuOutputConfig>) => {
    setGpuConfig((prev) => {
      const updated = { ...prev, ...partial };
      gpuOutput.updateConfig(partial);
      return updated;
    });
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-[#090d16] text-slate-100 select-none">
      <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8 pb-12">
        {/* Top Header & Output Method Switcher */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-[#1b253b]">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-indigo-950 text-indigo-300 border border-indigo-700/50">
                Broadcast Playout Center
              </span>
              <span className="text-xs font-mono text-slate-400">
                {selectedMethod === 'gpu' ? 'Spout DX11 Shared Texture' : '32-Bit Alpha Overlay'}
              </span>
            </div>
            <h2 className="text-xl font-extrabold text-white tracking-tight mt-1">
              Program Output Routing & Settings
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Choose between Low-Latency GPU Output (DirectX 11 / Spout2) for local vision mixers and the standard Browser Overlay.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {selectedMethod === 'browser' ? (
              <>
                <button
                  onClick={handleOpenPopout}
                  className="flex items-center gap-2 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition shadow-sm cursor-pointer whitespace-nowrap"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Launch Dedicated Window</span>
                </button>
                <a
                  href={currentOverlayUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 sm:py-2.5 rounded-xl bg-[#131d35] hover:bg-[#1a2744] text-slate-200 text-xs font-medium transition border border-[#1e293b] shadow-sm whitespace-nowrap"
                  title="Direct link in new tab"
                >
                  Open Tab
                </a>
              </>
            ) : (
              <div className="flex items-center gap-2">
                {gpuStatus.running ? (
                  <button
                    onClick={handleStopGpuOutput}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition shadow-sm cursor-pointer whitespace-nowrap"
                  >
                    <Square className="w-4 h-4 fill-current" />
                    <span>Stop Output</span>
                  </button>
                ) : (
                  <button
                    onClick={handleStartGpuOutput}
                    disabled={isStartingGpu}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 text-white text-xs font-bold transition shadow-sm cursor-pointer whitespace-nowrap"
                  >
                    <Zap className="w-4 h-4" />
                    <span>{isStartingGpu ? 'Starting...' : 'Start Output'}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* OUTPUT SELECTOR: BROWSER OVERLAY vs LOW-LATENCY GPU OUTPUT                 */}
        {/* ========================================================================= */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#0b1120] border border-[#1e2d4a] shadow-md space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-300 font-mono flex items-center gap-2">
              <Sliders className="w-3.5 h-3.5 text-indigo-400" />
              <span>Select Output Method</span>
            </span>
            <span className="text-[10px] font-mono text-slate-400">
              Both methods support full alpha transparency & real-time playout
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Option 1: Browser Overlay */}
            <div
              onClick={() => {
                setSelectedMethod('browser');
                outputManager.setSelectedOutputType('browser');
              }}
              className={`p-4 rounded-xl border transition-all cursor-pointer select-none flex flex-col justify-between ${
                selectedMethod === 'browser'
                  ? 'bg-[#121c33] border-indigo-500 ring-2 ring-indigo-500/30 text-white shadow-lg'
                  : 'bg-[#0e1628] border-[#1b253b] hover:border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    selectedMethod === 'browser' ? 'border-indigo-400 bg-indigo-600' : 'border-slate-600'
                  }`}>
                    {selectedMethod === 'browser' && <span className="w-2 h-2 rounded-full bg-white" />}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white flex items-center gap-2">
                      <Video className="w-4 h-4 text-indigo-400" />
                      <span>Browser Overlay</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Standard OBS Studio & vMix Browser Source. Dedicated 1920x1080 32-bit RGBA HTML5 overlay.
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-950/80 text-indigo-300 border border-indigo-700/40 shrink-0">
                  Universal
                </span>
              </div>

              <div className="mt-4 pt-3 border-t border-[#1b253b] flex items-center justify-between text-[11px] font-mono">
                <span className="text-slate-400">Pacing: 60 FPS Browser V-Sync</span>
                <span className="text-emerald-400 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Active
                </span>
              </div>
            </div>

            {/* Option 2: Low-Latency GPU Output */}
            <div
              onClick={() => {
                setSelectedMethod('gpu');
                outputManager.setSelectedOutputType('gpu');
              }}
              className={`p-4 rounded-xl border transition-all cursor-pointer select-none flex flex-col justify-between ${
                selectedMethod === 'gpu'
                  ? 'bg-[#121c33] border-cyan-500 ring-2 ring-cyan-500/30 text-white shadow-lg'
                  : 'bg-[#0e1628] border-[#1b253b] hover:border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    selectedMethod === 'gpu' ? 'border-cyan-400 bg-cyan-600' : 'border-slate-600'
                  }`}>
                    {selectedMethod === 'gpu' && <span className="w-2 h-2 rounded-full bg-white" />}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white flex items-center gap-2">
                      <Zap className="w-4 h-4 text-cyan-400" />
                      <span>Low-Latency GPU Output</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      DirectX 11 / Spout2 shared GPU texture. Zero-copy hardware VRAM transfer into vMix, OBS, Resolume, Notch & Unreal.
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-950/80 text-cyan-300 border border-cyan-700/40 shrink-0">
                  Sub-1ms Latency
                </span>
              </div>

              <div className="mt-4 pt-3 border-t border-[#1b253b] flex items-center justify-between text-[11px] font-mono">
                <span className="text-slate-400">Protocol: Spout DirectX 11</span>
                <span className={`font-semibold flex items-center gap-1 ${
                  gpuStatus.running ? 'text-cyan-400' : 'text-slate-500'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${gpuStatus.running ? 'bg-cyan-400 animate-pulse' : 'bg-slate-600'}`} />
                  {gpuStatus.running ? 'Running' : 'Stopped'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* VIEW A: LOW-LATENCY GPU OUTPUT (SPOUT) CONTROL CENTER                     */}
        {/* ========================================================================= */}
        {selectedMethod === 'gpu' && (
          <div className="space-y-6">
            {/* 1. Low-Latency GPU Output Status & Configuration */}
            <div className="p-6 rounded-2xl bg-[#0b1120] border border-cyan-900/50 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#1b253b]">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-cyan-950/90 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
                    <Zap className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                      Low-Latency GPU Output (Spout DirectX 11)
                    </h3>
                    <p className="text-xs text-slate-400">
                      High-performance Windows GPU shared texture output with 32-bit straight alpha channel.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold border ${
                    gpuStatus.running
                      ? 'bg-cyan-950 border-cyan-500/60 text-cyan-300'
                      : 'bg-slate-900 border-slate-700 text-slate-400'
                  }`}>
                    <span className={`w-2 h-2 rounded-full ${gpuStatus.running ? 'bg-cyan-400 animate-ping' : 'bg-slate-500'}`} />
                    <span>Status: {gpuStatus.running ? '● Running' : '○ Stopped'}</span>
                  </span>
                </div>
              </div>

              {/* Real-time Hardware Telemetry Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-[#0e1628] rounded-xl border border-[#1e293b]">
                  <div className="text-[10px] text-slate-400 uppercase font-mono flex items-center justify-between">
                    <span>Frame Rate</span>
                    <Activity className="w-3 h-3 text-cyan-400" />
                  </div>
                  <div className="text-base font-bold text-white font-mono mt-1">
                    {gpuStatus.running ? `${gpuStatus.fps.toFixed(1)} FPS` : '0.0 FPS'}
                  </div>
                  <div className="text-[10px] text-emerald-400 font-mono">Target: {gpuConfig.fps} FPS</div>
                </div>

                <div className="p-3 bg-[#0e1628] rounded-xl border border-[#1e293b]">
                  <div className="text-[10px] text-slate-400 uppercase font-mono flex items-center justify-between">
                    <span>Latency</span>
                    <Gauge className="w-3 h-3 text-emerald-400" />
                  </div>
                  <div className="text-base font-bold text-emerald-400 font-mono mt-1">
                    {gpuStatus.running ? `< ${gpuStatus.latencyMs} ms` : '0.0 ms'}
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">Zero CPU Copies</div>
                </div>

                <div className="p-3 bg-[#0e1628] rounded-xl border border-[#1e293b]">
                  <div className="text-[10px] text-slate-400 uppercase font-mono flex items-center justify-between">
                    <span>Alpha Mode</span>
                    <Layers className="w-3 h-3 text-indigo-400" />
                  </div>
                  <div className="text-base font-bold text-white font-mono mt-1">
                    {gpuConfig.alphaEnabled ? '32-Bit RGBA' : 'RGB Solid'}
                  </div>
                  <div className="text-[10px] text-indigo-300 font-mono capitalize">{gpuConfig.alphaMode} Alpha</div>
                </div>

                <div className="p-3 bg-[#0e1628] rounded-xl border border-[#1e293b]">
                  <div className="text-[10px] text-slate-400 uppercase font-mono flex items-center justify-between">
                    <span>Receivers</span>
                    <Radio className="w-3 h-3 text-cyan-400" />
                  </div>
                  <div className="text-base font-bold text-cyan-300 font-mono mt-1">
                    {gpuStatus.running ? `${gpuStatus.receiverCount} Active` : 'Standby'}
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">vMix / OBS / Resolume</div>
                </div>
              </div>

              {/* Form Controls: Output Name, Resolution, Frame Rate, Alpha, GPU Adapter */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {/* 1. Output Name */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
                    <span>Output Name:</span>
                    <span className="text-[10px] font-mono text-cyan-400">Discoverable in vMix & OBS</span>
                  </label>
                  <input
                    type="text"
                    value={gpuConfig.outputName}
                    onChange={(e) => handleGpuConfigChange({ outputName: e.target.value.trim() || 'GraphicsStudio_Main' })}
                    placeholder="GraphicsStudio_Main"
                    className="w-full bg-[#0e1628] border border-[#1e293b] focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none"
                  />
                  <p className="text-[11px] text-slate-400">
                    Spout sender name displayed in compatible receivers on this Windows PC.
                  </p>
                </div>

                {/* 2. Resolution */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
                    <span>Resolution:</span>
                    <span className="text-[10px] font-mono text-slate-400">{gpuConfig.resolution.width} × {gpuConfig.resolution.height}</span>
                  </label>
                  <select
                    value={gpuConfig.resolutionLabel}
                    onChange={(e) => {
                      const val = e.target.value as any;
                      let width = 1920;
                      let height = 1080;
                      if (val === '4K60') {
                        width = 3840;
                        height = 2160;
                      } else if (val === '720p60') {
                        width = 1280;
                        height = 720;
                      }
                      handleGpuConfigChange({
                        resolutionLabel: val,
                        resolution: { width, height },
                      });
                      onUpdateOutputConfig({ width, height });
                    }}
                    className="w-full bg-[#0e1628] border border-[#1e293b] focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none cursor-pointer"
                  >
                    <option value="1080p60">1920 × 1080 (1080p60 - Broadcast Standard)</option>
                    <option value="4K60">3840 × 2160 (4K60 Ultra-HD)</option>
                    <option value="720p60">1280 × 720 (720p60 High Definition)</option>
                  </select>
                  <p className="text-[11px] text-slate-400">
                    DirectX 11 texture surface dimensions allocated in GPU VRAM.
                  </p>
                </div>

                {/* 3. Frame Rate */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Frame Rate:
                  </label>
                  <select
                    value={gpuConfig.fps}
                    onChange={(e) => handleGpuConfigChange({ fps: Number(e.target.value) })}
                    className="w-full bg-[#0e1628] border border-[#1e293b] focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none cursor-pointer"
                  >
                    <option value={60}>60 FPS (Ultra Smooth 60.00 Hz)</option>
                    <option value={59.94}>59.94 FPS (SMPTE / NTSC Broadcast)</option>
                    <option value={50}>50 FPS (EBU / PAL Broadcast)</option>
                    <option value={30}>30 FPS (Standard 30.00 Hz)</option>
                  </select>
                </div>

                {/* 4. Alpha Controls */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
                    <span>Alpha / Transparency:</span>
                    <span className="text-[10px] font-mono text-emerald-400 font-bold">
                      {gpuConfig.alphaEnabled ? 'ALPHA: ON' : 'ALPHA: OFF'}
                    </span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleGpuConfigChange({ alphaEnabled: !gpuConfig.alphaEnabled })}
                      className={`px-3 py-2 rounded-xl text-xs font-bold font-mono transition cursor-pointer border ${
                        gpuConfig.alphaEnabled
                          ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300'
                          : 'bg-[#0e1628] border-[#1e293b] text-slate-400'
                      }`}
                    >
                      {gpuConfig.alphaEnabled ? 'Alpha: ON (Transparent)' : 'Alpha: OFF (Solid Black)'}
                    </button>
                    <select
                      value={gpuConfig.alphaMode}
                      onChange={(e) => handleGpuConfigChange({ alphaMode: e.target.value as any })}
                      disabled={!gpuConfig.alphaEnabled}
                      className="bg-[#0e1628] border border-[#1e293b] rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none cursor-pointer disabled:opacity-50"
                    >
                      <option value="straight">Straight Alpha (vMix/OBS)</option>
                      <option value="premultiplied">Premultiplied Alpha (Resolume/Notch)</option>
                    </select>
                  </div>
                </div>

                {/* 5. GPU Adapter */}
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
                    <span>GPU Adapter:</span>
                    <span className="text-[10px] font-mono text-slate-400">DirectX 11 Hardware Rendering Engine</span>
                  </label>
                  <select
                    value={gpuConfig.selectedGpuAdapter}
                    onChange={(e) => handleGpuConfigChange({ selectedGpuAdapter: e.target.value })}
                    className="w-full bg-[#0e1628] border border-[#1e293b] focus:border-cyan-500 rounded-xl px-3 py-2.5 text-xs text-white font-mono focus:outline-none cursor-pointer"
                  >
                    {adapters.map((adapter, idx) => (
                      <option key={idx} value={adapter.name}>
                        {adapter.name} ({adapter.backend})
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-slate-400">
                    Detected graphics hardware with direct VRAM memory mapping for Spout shared textures.
                  </p>
                </div>
              </div>

              {/* Start / Stop Controls Banner */}
              <div className="pt-4 border-t border-[#1b253b] flex flex-col sm:flex-row items-center justify-between gap-4 bg-[#0e1628] p-4 rounded-xl">
                <div>
                  <div className="text-xs font-bold text-white flex items-center gap-2">
                    <Zap className="w-4 h-4 text-cyan-400" />
                    <span>Control Spout GPU Sender</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {gpuStatus.running
                      ? `Sharing GPU texture "${gpuConfig.outputName}" at ${gpuConfig.fps} FPS directly via DirectX 11.`
                      : 'Output is currently idle. Click START OUTPUT to begin transmitting GPU texture.'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {gpuStatus.running ? (
                    <button
                      onClick={handleStopGpuOutput}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold uppercase tracking-wider transition cursor-pointer shadow-md"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>Stop Output</span>
                    </button>
                  ) : (
                    <button
                      onClick={handleStartGpuOutput}
                      disabled={isStartingGpu}
                      className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-700 text-white text-xs font-bold uppercase tracking-wider transition cursor-pointer shadow-md shadow-cyan-950"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>{isStartingGpu ? 'Starting Output...' : 'Start Output'}</span>
                    </button>
                  )}
                  <button
                    onClick={handleTriggerTestGraphic}
                    className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#131d35] hover:bg-[#1c2a4c] text-slate-200 text-xs font-semibold transition cursor-pointer border border-[#1e293b]"
                    title="Send test lower third graphic to verify output"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>{testPlaying ? 'Clear Test' : 'Test Graphic'}</span>
                  </button>
                </div>
              </div>

              {/* Error / Diagnostic Notice */}
              {gpuStatus.error && (
                <div className="p-3.5 rounded-xl bg-rose-950/70 border border-rose-500/50 text-xs text-rose-200 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-rose-100">GPU Output Error</div>
                    <div className="text-[11px] text-rose-300 mt-0.5">{gpuStatus.error}</div>
                  </div>
                </div>
              )}

              {gpuStatus.diagnosticNotice && (
                <div className="p-3.5 rounded-xl bg-cyan-950/40 border border-cyan-800/40 text-xs text-cyan-200 flex items-start gap-2.5">
                  <CheckCircle className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-cyan-100">DirectX 11 Spout Texture Engine Ready</div>
                    <div className="text-[11px] text-cyan-300 mt-0.5 leading-relaxed">
                      {gpuStatus.diagnosticNotice}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 2. Spout Receiver Quick-Start Guide (vMix, OBS Studio, Resolume, Unreal Engine) */}
            <div className="p-6 rounded-2xl bg-[#0b1120] border border-[#1b253b] shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Tv className="w-4 h-4 text-cyan-400" />
                  <span>How to Connect Compatible Spout Receivers</span>
                </div>
                <span className="text-[10px] font-mono text-cyan-300 bg-cyan-950/80 px-2.5 py-0.5 rounded border border-cyan-500/40 font-semibold">
                  Zero Network Overhead • Local PC
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono text-slate-300">
                <div className="p-4 bg-[#0e1628] rounded-xl border border-[#1e293b] space-y-2">
                  <div className="font-bold text-cyan-400 flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5" />
                    <span>vMix Setup (Input & Overlay):</span>
                  </div>
                  <ul className="space-y-1.5 text-slate-300 list-disc list-inside text-[11px]">
                    <li>Click <strong className="text-white">Add Input</strong> in vMix</li>
                    <li>Select <strong className="text-white">Desktop Capture / Spout</strong></li>
                    <li>Pick <strong className="text-cyan-300">{gpuConfig.outputName}</strong> from local senders</li>
                    <li>Alpha Channel: Automatically keyed! No color key required</li>
                    <li>Assign to any Overlay channel (1, 2, 3, or 4)</li>
                  </ul>
                </div>

                <div className="p-4 bg-[#0e1628] rounded-xl border border-[#1e293b] space-y-2">
                  <div className="font-bold text-indigo-400 flex items-center gap-1.5">
                    <Monitor className="w-3.5 h-3.5" />
                    <span>OBS Studio (Spout2 Source Plugin):</span>
                  </div>
                  <ul className="space-y-1.5 text-slate-300 list-disc list-inside text-[11px]">
                    <li>Install the free <strong className="text-white">obs-spout2</strong> plugin for OBS</li>
                    <li>Add Source: <strong className="text-white">Spout2 Capture</strong></li>
                    <li>Select Spout Sender: <strong className="text-indigo-300">{gpuConfig.outputName}</strong></li>
                    <li>Composite mode: <strong className="text-white">Default (Straight Alpha)</strong></li>
                    <li>Enjoy 0.8ms ultra-low latency graphics without browser load!</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW B: BROWSER OVERLAY (KEEP EXISTING IMPLEMENTATION EXACTLY)            */}
        {/* ========================================================================= */}
        {selectedMethod === 'browser' && (
          <div className="space-y-6">
            {/* 0. BROADCAST OUTPUT WINDOW - 100% ALPHA OUTPUT (ZERO BUTTONS ON WINDOW) */}
            <div className="p-6 rounded-2xl bg-[#0b1120] border border-indigo-900/50 shadow-md space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#1b253b]">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-950/90 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
                    <Monitor className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <span>Broadcast Output Window</span>
                      <span className="flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/40">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                        100% ALPHA OUTPUT
                      </span>
                    </h3>
                    <p className="text-xs text-slate-400">
                      Standard 32-Bit RGBA Straight Alpha transparent broadcast feed synced to OBS Studio, vision mixers, and browser sources.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsProgramModalOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-600/80 hover:bg-indigo-600 text-white text-xs font-semibold transition cursor-pointer"
                    title="Fullscreen Preview Modal"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Fullscreen Modal</span>
                  </button>
                  <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-3 py-1 rounded-lg">
                    1080p60 · Straight Alpha Keyed
                  </span>
                </div>
              </div>

              {/* 16:9 Canvas Stage - Clean Alpha Output Viewport with Zero Buttons */}
              <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-[#1e293b] shadow-2xl bg-[#070b14] flex items-center justify-center">
                <canvas
                  ref={monitorCanvasRef}
                  width={1920}
                  height={1080}
                  className="w-full h-full object-contain block pointer-events-none"
                />
              </div>
            </div>

            {/* 1. Alpha Transparency Verification Card */}
            <div className="p-6 rounded-2xl bg-[#0b1120] border border-[#1b253b] shadow-sm space-y-4 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5 text-sm font-bold text-white">
                  <Layers className="w-4 h-4 text-indigo-400" />
                  <span>1. Output Keying Format: Alpha Transparent (Fixed 32-Bit RGBA)</span>
                </div>
                <span className="flex items-center gap-1.5 text-xs font-mono font-bold px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-500/50 text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  ALPHA LOCKED (100% TRANSPARENT)
                </span>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
                The broadcast output is configured strictly in <strong className="text-white">Alpha Transparency mode</strong>. All background elements are eliminated, leaving only the graphic pixels with exact per-pixel alpha blending. No green screen or chroma keying is needed.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="p-3 bg-[#0e1628] rounded-xl border border-[#1e293b] flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-indigo-500 animate-ping" />
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-mono">Format</div>
                    <div className="text-xs font-bold text-white font-mono">32-Bit RGBA Straight Alpha</div>
                  </div>
                </div>
                <div className="p-3 bg-[#0e1628] rounded-xl border border-[#1e293b] flex items-center gap-3">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-mono">Keying Quality</div>
                    <div className="text-xs font-bold text-emerald-300 font-mono">Zero Spill • Crystal Edges</div>
                  </div>
                </div>
                <div className="p-3 bg-[#0e1628] rounded-xl border border-[#1e293b] flex items-center gap-3">
                  <Video className="w-4 h-4 text-indigo-400" />
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-mono">Compatibility</div>
                    <div className="text-xs font-bold text-indigo-300 font-mono">Universal Browser Source</div>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Output Safe Margins Verification Card */}
            <div className="p-6 rounded-2xl bg-[#0b1120] border border-[#1b253b] shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <ShieldCheck className="w-4 h-4 text-indigo-400" />
                  <span>2. Output Safe Margins (EBU / SMPTE Broadcast Standards)</span>
                </div>
                <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950/80 px-2.5 py-0.5 rounded border border-emerald-500/50 font-bold">
                  SAFE MARGINS APPLIED
                </span>
              </div>

              <p className="text-xs text-slate-300">
                Safe margins ensure graphics, text, lower thirds, and scorebugs remain 100% visible across all displays, televisions, and streaming platforms without edge clipping or cutoff.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="p-3.5 bg-[#0e1628] rounded-xl border border-[#1e293b] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">Title Safe Area (80% Inner Boundary)</span>
                    <span className="text-[10px] font-mono text-indigo-400">96px H / 54px V</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    All primary typography, names, book/chapter references, and score counts are constrained within SMPTE Title Safe boundaries.
                  </p>
                </div>

                <div className="p-3.5 bg-[#0e1628] rounded-xl border border-[#1e293b] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">Action Safe Area (90% Outer Boundary)</span>
                    <span className="text-[10px] font-mono text-cyan-400">48px H / 27px V</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Background plates, accent banners, and edge gradients scale out to Action Safe zones to guarantee edge-to-edge television composition.
                  </p>
                </div>
              </div>
            </div>

            {/* 3. Generated Output Link & Quick Copy Buttons */}
            <div className="p-6 rounded-2xl bg-[#0b1120] border border-[#1b253b] shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Video className="w-4 h-4 text-indigo-400" />
                  <span>3. Dedicated Output Stream &amp; OBS URLs</span>
                </div>
                <span className="text-[10px] font-mono text-indigo-300 bg-indigo-950/80 px-2.5 py-0.5 rounded border border-indigo-500/40 font-semibold">
                  60 FPS • Real-time Broadcast Sync
                </span>
              </div>

              {/* Studio logo: replaces the default logo in every section, clock and scroll */}
              <div className="space-y-2 pb-3 border-b border-[#1b253b]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white">Logo for TV Bug, scrolls &amp; tickers</span>
                  <span className="text-[10px] text-slate-400 font-mono">PNG / SVG / JPG / WebP, max 2 MB</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-24 h-14 rounded-lg bg-[#0e1628] border border-[#1e293b] flex items-center justify-center overflow-hidden">
                    <img src={brandLogo || '/dreamtv-logo.svg'} alt="Uploaded logo" className="max-w-full max-h-full object-contain" />
                  </div>
                  <label className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap">
                    Upload Logo
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/svg+xml,image/webp,image/gif"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        if (file.size > 2 * 1024 * 1024) {
                          alert('Logo must be smaller than 2 MB.');
                          return;
                        }
                        const reader = new FileReader();
                        reader.onload = () => setBrandLogo(String(reader.result));
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                  {brandLogo && (
                    <button
                      type="button"
                      onClick={() => setBrandLogo(null)}
                      className="px-4 py-2.5 rounded-xl bg-[#1f2d47] hover:bg-red-600 text-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              {/* Option A: Dedicated Browser Window (Studio Mode with Dark Broadcast Backdrop) */}
              <div className="space-y-1.5 pt-1">
                <label className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-300">
                  <span>Overlay target:</span>
                  <select
                    value={selectedOverlayGraphicId}
                    onChange={(e) => setSelectedOverlayGraphicId(e.target.value)}
                    className="min-w-0 max-w-full bg-[#0e1628] border border-[#1e293b] rounded-lg px-2.5 py-1.5 text-xs text-white"
                  >
                    <option value="">All live graphics</option>
                    {overlayGraphicOptions.map((graphic) => (
                      <option key={graphic.id} value={graphic.id}>{graphic.name}</option>
                    ))}
                  </select>
                </label>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <Monitor className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Dedicated Browser Window (Studio View):</span>
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">Use for external monitors &amp; displays</span>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={currentOverlayUrl}
                    className="flex-1 bg-[#0e1628] border border-[#1e293b] rounded-xl px-3 sm:px-4 py-2.5 text-xs text-slate-200 font-mono focus:outline-none selection:bg-indigo-900"
                  />
                  <button
                    onClick={() => handleCopyUrl(currentOverlayUrl, 'current')}
                    className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition cursor-pointer shadow-sm whitespace-nowrap"
                  >
                    {copiedKey === 'current' ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedKey === 'current' ? 'Copied!' : 'Copy Window URL'}</span>
                  </button>
                </div>
              </div>

              {/* Option B: OBS Studio Browser Source (100% Straight Alpha Transparent) */}
              <div className="space-y-1.5 pt-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 text-emerald-400" />
                    <span>OBS Studio / vMix Browser Source (Straight Alpha Keyed):</span>
                  </span>
                  <span className="text-[10px] text-emerald-400/80 font-mono">100% Alpha Transparent</span>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={currentObsOverlayUrl}
                    className="flex-1 bg-[#0e1628] border border-emerald-900/40 rounded-xl px-3 sm:px-4 py-2.5 text-xs text-emerald-200 font-mono focus:outline-none selection:bg-emerald-950"
                  />
                  <button
                    onClick={() => handleCopyUrl(currentObsOverlayUrl, 'obs')}
                    className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition cursor-pointer shadow-sm whitespace-nowrap"
                  >
                    {copiedKey === 'obs' ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedKey === 'obs' ? 'Copied OBS URL!' : 'Copy OBS Alpha URL'}</span>
                  </button>
                </div>
              </div>

              {/* Low-GPU overlay for vMix / OBS */}
              <div className="mt-3 p-4 rounded-xl bg-[#0e1628] border border-sky-900/40">
                <div className="text-xs font-bold text-white mb-2">Low-GPU Overlay (vMix / OBS, low latency)</div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={currentLiteOverlayUrl}
                    className="flex-1 bg-[#0b1222] border border-sky-900/40 rounded-xl px-3 py-2.5 text-xs text-sky-200 font-mono focus:outline-none"
                  />
                  <button
                    onClick={() => handleCopyUrl(currentLiteOverlayUrl, 'lite')}
                    className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                  >
                    {copiedKey === 'lite' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedKey === 'lite' ? 'Copied!' : 'Copy Low-GPU URL'}</span>
                  </button>
                </div>
              </div>

              {/* Playout Test Action */}
              <div className="mt-4 pt-4 border-t border-[#1b253b] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-[#0e1628] p-4 rounded-xl border border-[#1e293b]">
                <div>
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>Test Graphic Playout on Output Window</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Send a test graphic to your browser source or dedicated output window to verify alpha transparency and safe margins.
                  </p>
                </div>

                <button
                  onClick={handleTriggerTestGraphic}
                  className={`flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                    testPlaying
                      ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-sm'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm'
                  }`}
                >
                  {testPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                  <span>{testPlaying ? 'Clear Test Graphic' : 'Send Test Graphic to Output'}</span>
                </button>
              </div>
            </div>

            {/* 4. Dedicated World Time-Zone Broadcast Scroll (OBS Browser Source) */}
            <div className="p-6 rounded-2xl bg-[#0b1120] border border-sky-900/50 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Globe className="w-4 h-4 text-sky-400" />
                  <span>4. World Time-Zone Broadcast Scroll (Dedicated OBS Source)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono text-sky-300 bg-sky-950/80 px-2.5 py-0.5 rounded border border-sky-500/40 font-semibold">
                    20 World Cities • 10s Loop • Smooth Crossfade
                  </span>
                  <button
                    onClick={handleOpenTimeZonePopout}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Test Popout</span>
                  </button>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                A broadcast-grade, 100% transparent overlay displaying <strong>CITY NAME</strong> and <strong>CURRENT LOCAL TIME</strong> (HH:MM AM/PM) calculated via precise IANA timezones and daylight-saving time. Automatically transitions every 10 seconds across Kampala, Nairobi, Johannesburg, Cairo, Lagos, London, Paris, Dubai, Mumbai, Singapore, Tokyo, Beijing, Seoul, Sydney, Auckland, Moscow, New York, Toronto, Los Angeles, and São Paulo.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={currentTimeZoneUrl}
                  className="flex-1 bg-[#0e1628] border border-sky-900/40 rounded-xl px-3 sm:px-4 py-2.5 text-xs text-sky-200 font-mono focus:outline-none selection:bg-sky-900"
                />
                <button
                  onClick={() => handleCopyUrl(currentTimeZoneUrl, 'timezone')}
                  className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition cursor-pointer shadow-sm whitespace-nowrap"
                >
                  {copiedKey === 'timezone' ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedKey === 'timezone' ? 'Copied Link!' : 'Copy Time-Zone URL'}</span>
                </button>
              </div>

              <div className="p-3 bg-[#0e1628] rounded-xl border border-sky-900/30 text-xs font-mono text-slate-300 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-sky-400 font-bold">Recommended OBS Browser Settings: </span>
                  <span>Width: 600px | Height: 250px | FPS: 60 | Body background: rgba(0,0,0,0)</span>
                </div>
                <span className="text-[11px] text-emerald-400 font-semibold">Zero borders • Crisp text-shadow</span>
              </div>
            </div>

            {/* 5. Universal Browser Source Configuration */}
            <div className="p-4 sm:p-6 rounded-2xl bg-[#0b1120] border border-[#1b253b] shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <HelpCircle className="w-4 h-4 text-indigo-400" />
                <span>5. Universal Browser Source Configuration</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono text-slate-300">
                <div className="p-4 bg-[#0e1628] rounded-xl border border-[#1e293b] space-y-2">
                  <div className="font-bold text-indigo-400">OBS Studio Browser Source Setup:</div>
                  <ul className="space-y-1 text-slate-300 list-disc list-inside">
                    <li>Width: <strong className="text-white">1920</strong></li>
                    <li>Height: <strong className="text-white">1080</strong></li>
                    <li>FPS: <strong className="text-white">60</strong></li>
                    <li>Custom CSS: <code className="text-indigo-400 font-semibold">body &#123; background-color: rgba(0, 0, 0, 0); &#125;</code></li>
                    <li>Uncheck: <span className="text-amber-400 font-medium">Shutdown source when not visible</span></li>
                    <li>Check: <span className="text-emerald-400 font-medium">Refresh browser when scene becomes active</span></li>
                  </ul>
                </div>

                <div className="p-4 bg-[#0e1628] rounded-xl border border-[#1e293b] space-y-2">
                  <div className="font-bold text-emerald-400">vMix Web Browser Input Setup:</div>
                  <ul className="space-y-1 text-slate-300 list-disc list-inside">
                    <li>Input Type: <strong className="text-white">Web Browser</strong></li>
                    <li>Resolution: <strong className="text-white">1920 × 1080</strong></li>
                    <li>Alpha Key: Set to <strong className="text-white">Straight Alpha</strong> (premultiplied off)</li>
                    <li>Hardware Acceleration: <strong className="text-white">Enabled</strong></li>
                    <li>No chroma filter or color keying filter required!</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* In-Studio Full Screen Program Output Modal */}
      {isProgramModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-2 sm:p-4 select-none animate-in fade-in duration-200">
          <div className="w-full max-w-6xl bg-[#080d1a] border border-indigo-500/50 rounded-2xl flex flex-col shadow-2xl overflow-hidden h-[92vh]">
            {/* Modal Header */}
            <div className="px-5 py-3 border-b border-[#1b253b] bg-[#0c1426] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded border border-emerald-500/40">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>PROGRAM OUT · 1080p60</span>
                </span>
                <span className="text-sm font-bold text-white tracking-wide">
                  Live Master Broadcast Output Viewport
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleOpenPopout}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Dedicated Window</span>
                </button>
                <button
                  onClick={() => setIsProgramModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                  title="Close Window"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Live Overlay Viewport */}
            <div className="flex-1 relative overflow-hidden bg-black flex items-center justify-center">
              <OverlayView />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
