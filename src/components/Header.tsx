import React, { useState, useRef, useEffect } from 'react';
import { 
  ExternalLink, 
  Trash2, 
  Maximize, 
  PlaySquare, 
  Wand2, 
  Monitor, 
  ChevronDown, 
  Church, 
  Tv, 
  FolderPlus, 
  User, 
  Save, 
  FolderArchive, 
  Check, 
  Download, 
  Copy, 
  LogOut,
  LayoutGrid,
  Settings,
  Calendar,
  Trophy,
} from 'lucide-react';
import { OutputConfig, ProgramProfile, DataHubTab, RundownItem } from '../types';
import { NewsExcelExportMenu } from './common/NewsExcelExportMenu';
import { AccountMenu } from '../auth/AuthContext';

export type StudioView = 'playout' | 'designer' | 'templates' | 'data' | 'output' | 'live-score';
export type DataHubTabId = DataHubTab;

interface HeaderProps {
  designerOnly?: boolean;
  hideDesigner?: boolean;
  hideData?: boolean;
  hideOutput?: boolean;
  outputConfig: OutputConfig;
  onClearAll: () => void;
  onToggleFullscreen: () => void;
  activeCount: number;
  channelCount?: number;
  wsConnected: boolean;
  computerTimezone?: string;
  currentTimeFormatted?: string;
  currentView?: StudioView;
  onSelectView?: (view: StudioView) => void;
  onNavigateDataHub?: (tab: DataHubTabId) => void;
  activeDataHubTab?: DataHubTabId;
  programs?: ProgramProfile[];
  activeProgramId?: string;
  onSelectProgram?: (id: string) => void;
  onOpenProgramManager?: () => void;
  activeWorkspaceName?: string;
  activeUserName?: string;
  onOpenWorkspaceManager?: () => void;
  onOpenWelcomeScreen?: () => void;
  onExitWorkspace?: () => void;
  onSaveWorkspaceNow?: () => void;
  onSaveAsWorkspace?: () => void;
  onNewWorkspace?: () => void;
  onExportActiveWorkspace?: () => void;
  onImportWorkspace?: () => void;
  onRenameActiveWorkspace?: () => void;
  onDeleteActiveWorkspace?: () => void;
  lastSavedTimestamp?: number;
  isSavedRecently?: boolean;
  rundown?: RundownItem[];
  onTakeOut?: (item: RundownItem) => void;
}

export const Header: React.FC<HeaderProps> = ({
  designerOnly = false,
  hideDesigner = false,
  hideData = false,
  hideOutput = false,
  outputConfig,
  onClearAll,
  onToggleFullscreen,
  activeCount,
  wsConnected,
  currentView = 'playout',
  onSelectView,
  programs = [],
  activeProgramId,
  onSelectProgram,
  onOpenProgramManager,
  activeWorkspaceName = 'Default Studio',
  activeUserName = 'Broadcast Operator',
  onOpenWorkspaceManager,
  onOpenWelcomeScreen,
  onExitWorkspace,
  onSaveWorkspaceNow,
  onSaveAsWorkspace,
  onNewWorkspace,
  onExportActiveWorkspace,
  onImportWorkspace,
  onRenameActiveWorkspace,
  onDeleteActiveWorkspace,
  lastSavedTimestamp,
  isSavedRecently = false,
  rundown = [],
  onTakeOut,
}) => {
  const [onAirMenuOpen, setOnAirMenuOpen] = useState<boolean>(false);
  const [overlayCopied, setOverlayCopied] = useState<boolean>(false);
  const [liteCopied, setLiteCopied] = useState<boolean>(false);
  const [wsMenuOpen, setWsMenuOpen] = useState<boolean>(false);
  const [savedFlash, setSavedFlash] = useState<boolean>(false);

  // Live system clock & date ticking every second matching the reference format (08:39:27 PM / Tue, 7 Oct 2026)
  const [liveClock, setLiveClock] = useState<{ date: string; time: string }>(() => {
    const now = new Date();
    return {
      time: new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      }).format(now),
      date: new Intl.DateTimeFormat('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(now),
    };
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setLiveClock({
        time: new Intl.DateTimeFormat('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        }).format(now),
        date: new Intl.DateTimeFormat('en-GB', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }).format(now),
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const onAirRef = useRef<HTMLDivElement | null>(null);
  const wsMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isSavedRecently) {
      setSavedFlash(true);
      const t = setTimeout(() => setSavedFlash(false), 2200);
      return () => clearTimeout(t);
    }
  }, [isSavedRecently, lastSavedTimestamp]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (onAirRef.current && !onAirRef.current.contains(e.target as Node)) {
        setOnAirMenuOpen(false);
      }
      if (wsMenuRef.current && !wsMenuRef.current.contains(e.target as Node)) {
        setWsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSaveClick = () => {
    if (onSaveWorkspaceNow) {
      onSaveWorkspaceNow();
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 2200);
    }
  };

  const openOverlayWindow = () => {
    try {
      let bgParam = 'alpha';
      if (outputConfig.backgroundMode === 'chroma_green') bgParam = 'green';
      else if (outputConfig.backgroundMode === 'chroma_magenta') bgParam = 'magenta';
      else if (outputConfig.backgroundMode === 'black') bgParam = 'black';
      window.open(`/?mode=overlay&bg=${bgParam}`, 'WebCG_Overlay_Output', 'width=1920,height=1080,menubar=no,toolbar=no');
    } catch (e) {
      console.warn('Overlay window popup blocked in current environment', e);
    }
  };

  const onAirItems = rundown.filter((i) => i.state === 'ON_AIR' || i.state === 'TAKING_IN');

  return (
    <header className="h-14 bg-[#0b101b] border-b border-[#1b2438] flex items-center justify-between px-3 lg:px-4 z-40 select-none text-slate-100 gap-2 lg:gap-4 shrink-0 overflow-hidden">
      {/* 1. LEFT: Brynetic Logo & Studio Section Navigation */}
      <div className="flex items-center gap-3 lg:gap-5 min-w-0 flex-1 overflow-hidden">
        {/* Brynetic GFX Studio Brand Lockup */}
        <button
          type="button"
          onClick={() => onSelectView?.('playout')}
          className="flex items-center gap-2.5 shrink-0 cursor-pointer group focus:outline-none"
          title="Brynetic GFX Studio — Broadcast Playout Home"
        >
          <img
            src="/brynetic-logo.svg"
            alt="Brynetic Logo"
            className="w-8 h-8 object-contain drop-shadow-sm transition-transform group-hover:scale-105"
          />
          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="font-extrabold text-base tracking-wider text-white uppercase">
              GFX
            </span>
            <span className="font-semibold text-base tracking-widest text-slate-400 uppercase">
              STUDIO
            </span>
          </div>
        </button>

        {/* Primary Section Navigation Tabs: Playout, Designer, Templates, Media Hub, Shows, Output */}
        {onSelectView && (
          <nav className="flex md:hidden items-center gap-1.5 flex-1 min-w-0 overflow-x-auto scrollbar-hide py-1">
            {!designerOnly && (
              <button
                type="button"
                onClick={() => onSelectView('playout')}
                title="Playout [F1]"
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 border ${
                  currentView === 'playout'
                    ? 'bg-[#1d63ed] border-[#3b82f6] text-white shadow-sm'
                    : 'bg-[#121929] border-[#1e293f] text-slate-300 hover:text-white hover:bg-[#172136]'
                }`}
              >
                <PlaySquare className="w-3.5 h-3.5" />
                <span>Playout</span>
              </button>
            )}
            {!designerOnly && (
              <button
                type="button"
                onClick={() => onSelectView('live-score')}
                title="Live Football Score Editor"
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 border ${
                  currentView === 'live-score'
                    ? 'bg-[#1d63ed] border-[#3b82f6] text-white shadow-sm'
                    : 'bg-[#121929] border-[#1e293f] text-slate-300 hover:text-white hover:bg-[#172136]'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Live Score</span>
              </button>
            )}
            {!hideDesigner && (
              <button
                type="button"
                onClick={() => onSelectView('designer')}
                title="Graphic Designer [F2]"
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 border ${
                  currentView === 'designer'
                    ? 'bg-[#1d63ed] border-[#3b82f6] text-white shadow-sm'
                    : 'bg-[#121929] border-[#1e293f] text-slate-300 hover:text-white hover:bg-[#172136]'
                }`}
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Designer</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onSelectView('templates')}
              title="Broadcast Templates [F3]"
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 border ${
                currentView === 'templates'
                  ? 'bg-[#1d63ed] border-[#3b82f6] text-white shadow-sm'
                  : 'bg-[#121929] border-[#1e293f] text-slate-300 hover:text-white hover:bg-[#172136]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Templates</span>
            </button>
            {!designerOnly && !hideData && (
              <button
                type="button"
                onClick={() => onSelectView('data')}
                title="Church Scripture"
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 border ${
                  currentView === 'data'
                    ? 'bg-[#1d63ed] border-[#3b82f6] text-white shadow-sm'
                    : 'bg-[#121929] border-[#1e293f] text-slate-300 hover:text-white hover:bg-[#172136]'
                }`}
              >
                <Church className="w-3.5 h-3.5" />
                <span>Church</span>
              </button>
            )}
            {!designerOnly && onOpenProgramManager && (
              <button
                type="button"
                onClick={onOpenProgramManager}
                title="Manage Broadcast Shows & Profiles"
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#121929] border border-[#1e293f] text-slate-300 hover:text-white hover:bg-[#172136] transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Shows</span>
              </button>
            )}
            {!designerOnly && !hideOutput && (
              <button
                type="button"
                onClick={() => onSelectView('output')}
                title="Output & Keying Configuration [F5]"
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 border ${
                  currentView === 'output'
                    ? 'bg-[#1d63ed] border-[#3b82f6] text-white shadow-sm'
                    : 'bg-[#121929] border-[#1e293f] text-slate-300 hover:text-white hover:bg-[#172136]'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Output</span>
              </button>
            )}
          </nav>
        )}
      </div>

      {/* 2. RIGHT: System Clock & Date, ON AIR Status Indicator, Settings & User Controls */}
      <div className="flex items-center gap-2 lg:gap-3 shrink-0">
        <AccountMenu />
        {/* Copy the overlay link for OBS / browser sources */}
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(`${window.location.origin}/?mode=overlay`);
            setOverlayCopied(true);
            setTimeout(() => setOverlayCopied(false), 2000);
          }}
          title="Copy the overlay link"
          className="flex items-center gap-2 px-2.5 lg:px-3 py-2 rounded-lg border border-[#22314f] bg-[#11192b] hover:bg-[#1a2540] text-xs font-semibold text-slate-200 transition cursor-pointer whitespace-nowrap shrink-0"
        >
          {overlayCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          <span className="hidden 2xl:inline">{overlayCopied ? 'Copied!' : 'Copy Overlay'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(`${window.location.origin}/?mode=overlay&lite=1`);
            setLiteCopied(true);
            setTimeout(() => setLiteCopied(false), 2000);
          }}
          title="Copy the low-GPU, low-latency overlay link for vMix / OBS"
          className="flex items-center gap-2 px-2.5 lg:px-3 py-2 rounded-lg border border-[#22314f] bg-[#11192b] hover:bg-[#1a2540] text-xs font-semibold text-slate-200 transition cursor-pointer whitespace-nowrap shrink-0"
        >
          {liteCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          <span className="hidden 2xl:inline">{liteCopied ? 'Copied!' : 'Low-GPU Overlay'}</span>
        </button>

        {/* System Clock and Date */}
        <div className="hidden sm:flex flex-col items-end justify-center px-2 leading-tight">
          <span className="text-sm font-mono font-bold text-sky-400 tabular-nums tracking-wide">
            {liveClock.time}
          </span>
          <span className="text-[11px] text-slate-400 font-medium whitespace-nowrap">
            {liveClock.date}
          </span>
        </div>

        {/* ON AIR Status Indicator with Live Graphics Count */}
        <div className="relative" ref={onAirRef}>
          <button
            type="button"
            onClick={() => setOnAirMenuOpen((v) => !v)}
            title={activeCount > 0 ? `${activeCount} graphic(s) currently live on Program Output` : 'Program Output is in Standby'}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
              activeCount > 0
                ? 'bg-[#7f1d2d] hover:bg-[#991b2b] border-[#dc2626] text-white shadow-sm'
                : 'bg-[#121929] hover:bg-[#192338] border-[#22304d] text-slate-300'
            }`}
          >
            <span className={`w-2.5 h-2.5 rounded-full ${activeCount > 0 ? 'bg-[#ff3b4e]' : 'bg-slate-500'}`} />
            <span>ON AIR ({activeCount})</span>
          </button>

          {/* On-Air Live Graphics Inspector Dropdown */}
          {onAirMenuOpen && (
            <div className="absolute right-0 top-full mt-1.5 w-72 bg-[#0e1525] border border-[#223354] rounded-xl shadow-2xl py-2 z-50">
              <div className="px-3 pb-2 border-b border-[#1b2844] flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-200">
                  Live Program Graphics ({onAirItems.length})
                </span>
                {onAirItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setOnAirMenuOpen(false);
                    }}
                    className="text-[11px] text-rose-400 hover:text-rose-300 font-bold cursor-pointer"
                  >
                    Take Off All
                  </button>
                )}
              </div>

              <div className="max-h-60 overflow-y-auto p-1.5 space-y-1">
                {onAirItems.length === 0 ? (
                  <div className="py-4 text-center text-xs text-slate-400">
                    No graphics currently live on Program Output
                  </div>
                ) : (
                  onAirItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-2 rounded-lg bg-[#131c31] border border-rose-800/50 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate max-w-[170px]">
                          {item.title}
                        </div>
                        <div className="text-[10px] text-rose-300 font-mono">
                          CH {item.channel} · Layer {item.layer || 1}
                        </div>
                      </div>
                      {onTakeOut && (
                        <button
                          type="button"
                          onClick={() => onTakeOut(item)}
                          title="Take Off Graphic"
                          className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-bold text-[10px] uppercase cursor-pointer shrink-0"
                        >
                          Take Off
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Settings Button */}
        <button
          type="button"
          onClick={() => {
            if (onOpenWorkspaceManager) {
              onOpenWorkspaceManager();
            } else {
              onSelectView?.('output');
            }
          }}
          title="Studio & Workspace Settings"
          className="w-9 h-9 rounded-lg bg-[#121929] hover:bg-[#192338] border border-[#1f2c46] flex items-center justify-center text-slate-300 hover:text-white transition cursor-pointer shrink-0"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* User & Workspace Menu Button */}
        <div className="relative" ref={wsMenuRef}>
          <button
            type="button"
            onClick={() => setWsMenuOpen((v) => !v)}
            id="btn-header-workspace-menu"
            title={`Operator: ${activeUserName} · Workspace: ${activeWorkspaceName}`}
            className={`w-9 h-9 rounded-lg border flex items-center justify-center transition cursor-pointer shrink-0 ${
              wsMenuOpen
                ? 'bg-[#1d63ed] border-[#3b82f6] text-white'
                : 'bg-[#121929] hover:bg-[#192338] border-[#1f2c46] text-slate-300 hover:text-white'
            }`}
          >
            <User className="w-4 h-4" />
          </button>

          {wsMenuOpen && (
            <div className="absolute right-0 top-full mt-1.5 w-72 bg-[#0e1525] border border-[#223354] rounded-xl shadow-2xl py-1.5 z-50">
              <div className="px-3.5 py-2.5 border-b border-[#1b2844] flex items-center justify-between">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">{activeUserName}</div>
                  <div className="text-[11px] text-sky-400 truncate font-medium">
                    Workspace: {activeWorkspaceName}
                  </div>
                </div>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${wsConnected ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/50' : 'bg-amber-950 text-amber-300'}`}>
                  {wsConnected ? 'Connected' : 'Local'}
                </span>
              </div>

              <div className="py-1">
                {onSaveWorkspaceNow && (
                  <button
                    type="button"
                    onClick={() => {
                      handleSaveClick();
                      setWsMenuOpen(false);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs hover:bg-[#16223b] text-emerald-300 flex items-center justify-between cursor-pointer font-semibold transition"
                  >
                    <div className="flex items-center gap-2">
                      <Save className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{savedFlash ? 'Saved Workspace (.json)!' : 'Save & Download Workspace (.json)'}</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">⌘S</span>
                  </button>
                )}

                {onOpenWelcomeScreen && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenWelcomeScreen();
                      setWsMenuOpen(false);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs text-slate-200 hover:bg-[#16223b] flex items-center gap-2 cursor-pointer transition"
                  >
                    <FolderArchive className="w-3.5 h-3.5 text-blue-400" />
                    <span>Switch Workspace Hub</span>
                  </button>
                )}

                {onOpenProgramManager && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenProgramManager();
                      setWsMenuOpen(false);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs text-slate-200 hover:bg-[#16223b] flex items-center gap-2 cursor-pointer transition"
                  >
                    <FolderPlus className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Manage Broadcast Shows</span>
                  </button>
                )}
              </div>

              <div className="border-t border-[#1b2844] py-1">
                {onExportActiveWorkspace && (
                  <button
                    type="button"
                    onClick={() => {
                      onExportActiveWorkspace();
                      setWsMenuOpen(false);
                    }}
                    className="w-full text-left px-3.5 py-1.5 text-xs text-slate-300 hover:bg-[#16223b] flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-400" />
                    <span>Export Workspace Archive</span>
                  </button>
                )}
              </div>

              <div className="border-t border-[#1b2844] py-1">
                <button
                  type="button"
                  onClick={() => {
                    openOverlayWindow();
                    setWsMenuOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-1.5 text-xs text-slate-300 hover:bg-[#16223b] flex items-center gap-2 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                  <span>Open 1080p Overlay Window</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onToggleFullscreen();
                    setWsMenuOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-1.5 text-xs text-slate-300 hover:bg-[#16223b] flex items-center gap-2 cursor-pointer"
                >
                  <Maximize className="w-3.5 h-3.5 text-slate-400" />
                  <span>Toggle Fullscreen</span>
                </button>

                {onDeleteActiveWorkspace && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteActiveWorkspace();
                      setWsMenuOpen(false);
                    }}
                    className="w-full text-left px-3.5 py-1.5 text-xs text-rose-400 hover:bg-rose-950/40 flex items-center gap-2 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                    <span>Delete Workspace</span>
                  </button>
                )}

                {onExitWorkspace && (
                  <button
                    type="button"
                    onClick={() => {
                      onExitWorkspace();
                      setWsMenuOpen(false);
                    }}
                    className="w-full text-left px-3.5 py-1.5 text-xs text-rose-300 hover:bg-rose-950/40 flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 text-rose-400" />
                    <span>Exit to Welcome Hub</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
