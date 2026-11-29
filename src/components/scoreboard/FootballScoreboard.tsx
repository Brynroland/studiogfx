import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  ExternalLink,
  ListPlus,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Save,
  Trophy,
  Upload,
} from 'lucide-react';
import type {
  FootballMatchState,
  FootballScorePreset,
  FootballScoreStyle,
  ScoreboardState,
} from '../../types';

const SCOREBOARD_STORAGE_KEY = 'webcg_football_scoreboard_output';

const DEFAULT_STYLE: FootballScoreStyle = {
  primaryColor: '#e10600',
  barColor: '#101214',
  commentaryColor: '#60666d',
  textColor: '#ffffff',
  homeAccent: '#e10600',
  awayAccent: '#123b85',
  scale: 100,
};

const MATCH_STATES: FootballMatchState[] = [
  'KICKOFF',
  'FIRST HALF',
  'HALF TIME',
  'SECOND HALF',
  'FULL TIME',
];

const readStyle = (scoreboard: ScoreboardState): FootballScoreStyle => ({
  ...DEFAULT_STYLE,
  ...scoreboard.footballStyle,
});

const formatClock = (seconds: number) => {
  const safeSeconds = Math.max(0, Math.floor(seconds || 0));
  return `${Math.floor(safeSeconds / 60).toString().padStart(2, '0')}:${(safeSeconds % 60).toString().padStart(2, '0')}`;
};

const titleCase = (value: string) => value.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());

export const FootballScoreGraphic: React.FC<{ scoreboard: ScoreboardState }> = ({ scoreboard }) => {
  const style = readStyle(scoreboard);
  const clock = formatClock(scoreboard.clockSeconds);
  const stateLabel = scoreboard.matchState || (scoreboard.clockRunning ? 'LIVE' : 'KICKOFF');

  return (
    <div
      className="relative mx-auto w-full"
      style={{ width: `${Math.min(100, Math.max(70, style.scale))}%`, color: style.textColor, fontFamily: "'Plus Jakarta Sans', 'Inter', 'Segoe UI', sans-serif" }}
    >
      <div className="relative flex min-h-[42px] items-stretch overflow-visible" style={{ aspectRatio: '1840 / 128' }}>
        <div className="z-10 flex w-[8.15%] shrink-0 items-center justify-center rounded-l-lg border-r-[5px] bg-white p-1 sm:p-2" style={{ borderColor: style.homeAccent }}>
          {scoreboard.homeLogo ? (
            <img src={scoreboard.homeLogo} alt="Home team logo" className="h-full w-full object-contain" />
          ) : null}
        </div>
        <div className="flex min-w-0 basis-[34.08%] flex-none items-center justify-center px-1 sm:px-3" style={{ background: style.barColor }}>
          <span className="truncate text-center text-[clamp(12px,2.72vw,52px)] font-black uppercase" style={{ color: style.textColor }}>
            {scoreboard.homeTeam.name || scoreboard.homeTeam.shortName || 'HOME TEAM'}
          </span>
        </div>
        <div className="relative z-20 flex w-[15.54%] shrink-0 items-center justify-center bg-white px-1 sm:px-3" style={{ color: '#111111' }}>
          <span className="whitespace-nowrap text-[clamp(20px,3.54vw,68px)] font-black leading-none tabular-nums">
            {scoreboard.homeTeam.score} <span className="text-slate-500">-</span> {scoreboard.awayTeam.score}
          </span>
          <div className="absolute left-1/2 top-[-43%] flex h-[53.125%] w-[52.45%] min-w-[clamp(76px,6.2vw,150px)] -translate-x-1/2 items-center justify-center rounded-t-lg px-2 text-[clamp(14px,1.77vw,34px)] font-black tabular-nums text-white" style={{ top: '-43%', background: style.primaryColor }}>
            {clock}
          </div>
        </div>
        <div className="flex min-w-0 basis-[34.08%] flex-none items-center justify-center px-1 sm:px-3" style={{ background: style.barColor }}>
          <span className="truncate text-center text-[clamp(12px,2.72vw,52px)] font-black uppercase" style={{ color: style.textColor }}>
            {scoreboard.awayTeam.name || scoreboard.awayTeam.shortName || 'AWAY TEAM'}
          </span>
        </div>
        <div className="z-10 flex w-[8.15%] shrink-0 items-center justify-center rounded-r-lg border-l-[5px] bg-white p-1 sm:p-2" style={{ borderColor: style.awayAccent }}>
          {scoreboard.awayLogo ? (
            <img src={scoreboard.awayLogo} alt="Away team logo" className="h-full w-full object-contain" />
          ) : null}
        </div>
      </div>
      <div className="relative mx-[8.15%] flex min-h-[34px] items-center justify-center rounded-b-lg px-3" style={{ aspectRatio: '1540 / 66', background: `${style.commentaryColor}ee` }}>
        <span className="truncate text-center text-[clamp(10px,1.77vw,34px)] font-medium leading-none">{scoreboard.commentator || ' '}</span>
        <span className="absolute right-2 top-1/2 -translate-y-1/2 rounded bg-[#080a0c] px-1.5 py-0.5 text-[clamp(8px,0.52vw,10px)] font-bold uppercase sm:right-3 sm:px-2">
          {titleCase(stateLabel)}
        </span>
      </div>
    </div>
  );
};

const makeRoundedRect = (ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) => {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
};

const drawFittedText = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, size: number, color: string) => {
  ctx.fillStyle = color;
  ctx.font = `900 ${size}px 'Plus Jakarta Sans', 'Inter', 'Segoe UI', sans-serif`;
  let currentSize = size;
  while (ctx.measureText(text).width > maxWidth && currentSize > 12) {
    currentSize -= 2;
    ctx.font = `900 ${currentSize}px 'Plus Jakarta Sans', 'Inter', 'Segoe UI', sans-serif`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y, maxWidth);
};

const drawLogo = async (ctx: CanvasRenderingContext2D, src: string | undefined, x: number, y: number, width: number, height: number) => {
  if (!src) return;
  const image = new Image();
  image.src = src;
  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('Logo could not be loaded'));
    });
    const ratio = Math.min(width / image.width, height / image.height);
    const drawWidth = image.width * ratio;
    const drawHeight = image.height * ratio;
    ctx.drawImage(image, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight);
  } catch {
    // Keep exporting the rest of the graphic if a logo is no longer available.
  }
};

const exportScoreboardPng = async (scoreboard: ScoreboardState) => {
  await document.fonts.load("900 48px 'Plus Jakarta Sans'");
  const canvas = document.createElement('canvas');
  canvas.width = 1920;
  canvas.height = 230;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const style = readStyle(scoreboard);
  const scale = Math.min(1, Math.max(0.7, style.scale / 100));
  const width = 1840 * scale;
  const left = (canvas.width - width) / 2;
  const top = 58;
  const rowHeight = 100;
  const logoWidth = 150 * scale;
  const scoreWidth = 290 * scale;
  const teamWidth = (width - logoWidth * 2 - scoreWidth) / 2;
  const homeX = left;
  const homeTeamX = homeX + logoWidth;
  const scoreX = homeTeamX + teamWidth;
  const awayTeamX = scoreX + scoreWidth;
  const awayLogoX = awayTeamX + teamWidth;

  ctx.fillStyle = '#ffffff';
  makeRoundedRect(ctx, homeX, top, logoWidth, rowHeight, 14);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(homeX, top, logoWidth, rowHeight, 14);
  ctx.clip();
  ctx.fillStyle = style.homeAccent;
  ctx.fillRect(homeX + logoWidth - 12, top, 12, rowHeight);
  await drawLogo(ctx, scoreboard.homeLogo, homeX + 10, top + 10, logoWidth - 30, rowHeight - 20);
  ctx.restore();

  ctx.fillStyle = style.barColor;
  ctx.fillRect(homeTeamX, top, teamWidth, rowHeight);
  ctx.fillRect(awayTeamX, top, teamWidth, rowHeight);
  drawFittedText(ctx, (scoreboard.homeTeam.name || 'HOME TEAM').toUpperCase(), homeTeamX + teamWidth / 2, top + rowHeight / 2, teamWidth - 30, 56 * scale, style.textColor);
  drawFittedText(ctx, (scoreboard.awayTeam.name || 'AWAY TEAM').toUpperCase(), awayTeamX + teamWidth / 2, top + rowHeight / 2, teamWidth - 30, 56 * scale, style.textColor);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(scoreX, top, scoreWidth, rowHeight);
  drawFittedText(ctx, `${scoreboard.homeTeam.score}  -  ${scoreboard.awayTeam.score}`, scoreX + scoreWidth / 2, top + rowHeight / 2, scoreWidth - 20, 66 * scale, '#101214');

  ctx.fillStyle = '#ffffff';
  makeRoundedRect(ctx, awayLogoX, top, logoWidth, rowHeight, 14);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(awayLogoX, top, logoWidth, rowHeight, 14);
  ctx.clip();
  ctx.fillStyle = style.awayAccent;
  ctx.fillRect(awayLogoX, top, 12, rowHeight);
  await drawLogo(ctx, scoreboard.awayLogo, awayLogoX + 20, top + 10, logoWidth - 30, rowHeight - 20);
  ctx.restore();

  ctx.fillStyle = style.primaryColor;
  makeRoundedRect(ctx, scoreX + 58, 14, scoreWidth - 116, 54, 14);
  ctx.fill();
  drawFittedText(ctx, formatClock(scoreboard.clockSeconds), scoreX + scoreWidth / 2, 42, scoreWidth - 128, 36, '#ffffff');

  const subtitleX = left + width * 0.075;
  const subtitleWidth = width * 0.85;
  ctx.fillStyle = `${style.commentaryColor}ee`;
  makeRoundedRect(ctx, subtitleX, top + rowHeight - 1, subtitleWidth, 52, 12);
  ctx.fill();
  drawFittedText(ctx, scoreboard.commentator || '', subtitleX + subtitleWidth / 2, top + rowHeight + 24, subtitleWidth - 300, 30 * scale, style.textColor);
  ctx.fillStyle = '#080a0c';
  makeRoundedRect(ctx, subtitleX + subtitleWidth - 220, top + rowHeight + 14, 200, 30, 6);
  ctx.fill();
  drawFittedText(ctx, titleCase(scoreboard.matchState || 'KICKOFF'), subtitleX + subtitleWidth - 120, top + rowHeight + 29, 186, 16, '#ffffff');

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'live-football-lower-third.png';
  link.click();
  URL.revokeObjectURL(url);
};

const updateTeam = (scoreboard: ScoreboardState, team: 'homeTeam' | 'awayTeam', updates: Partial<ScoreboardState['homeTeam']>) => ({
  ...scoreboard,
  [team]: { ...scoreboard[team], ...updates },
});

const Field: React.FC<{ label: string; children: React.ReactNode; className?: string }> = ({ label, children, className = '' }) => (
  <label className={`block min-w-0 ${className}`}>
    <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</span>
    {children}
  </label>
);

const inputClass = 'w-full min-w-0 rounded border border-[#334050] bg-[#101820] px-3 py-2 text-sm text-white outline-none transition focus:border-sky-500';

export const FootballScoreRundownSettings: React.FC<{
  scoreboard: ScoreboardState;
  onUpdate: (scoreboard: ScoreboardState) => void;
}> = ({ scoreboard, onUpdate }) => {
  const [logoTarget, setLogoTarget] = useState<'homeLogo' | 'awayLogo' | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const style = readStyle(scoreboard);
  const update = (updates: Partial<ScoreboardState>) => onUpdate({ ...scoreboard, ...updates });
  const updateStyle = (updates: Partial<FootballScoreStyle>) => update({ footballStyle: { ...style, ...updates } });

  const requestLogoUpload = (target: 'homeLogo' | 'awayLogo') => {
    setLogoTarget(target);
    window.requestAnimationFrame(() => logoInputRef.current?.click());
  };

  const handleLogo = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !logoTarget) return;
    const reader = new FileReader();
    reader.onload = () => update({ [logoTarget]: String(reader.result) });
    reader.readAsDataURL(file);
    event.target.value = '';
    setLogoTarget(null);
  };

  return (
    <section className="rounded border border-emerald-800/60 bg-[#10191d] p-3">
      <div className="mb-3 flex items-center justify-between border-b border-[#2e3b45] pb-2">
        <h3 className="text-xs font-bold uppercase tracking-wide text-emerald-200">Live Football Score Settings</h3>
        <span className="text-[10px] text-slate-500">Shared with Live Score</span>
      </div>
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.25fr)_minmax(280px,0.75fr)]">
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {(['homeTeam', 'awayTeam'] as const).map((side) => {
              const isHome = side === 'homeTeam';
              const logoKey = isHome ? 'homeLogo' : 'awayLogo';
              const team = scoreboard[side];
              const logo = scoreboard[logoKey];
              return (
                <div key={side} className="space-y-2 rounded border border-[#2e3b45] bg-[#0d1419] p-2.5">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-300">
                    {isHome ? 'Home Team' : 'Away Team'}
                    <span className="h-3.5 w-3.5 rounded-sm" style={{ backgroundColor: team.color }} />
                  </div>
                  <input aria-label={`${isHome ? 'Home' : 'Away'} team name`} className={inputClass} value={team.name} onChange={(event) => onUpdate(updateTeam(scoreboard, side, { name: event.target.value }))} />
                  <div className="grid grid-cols-[minmax(0,1fr)_84px] gap-2">
                    <input aria-label={`${isHome ? 'Home' : 'Away'} team abbreviation`} className={inputClass} maxLength={5} value={team.shortName} onChange={(event) => onUpdate(updateTeam(scoreboard, side, { shortName: event.target.value.toUpperCase() }))} />
                    <input aria-label={`${isHome ? 'Home' : 'Away'} score`} type="number" min="0" className={`${inputClass} text-center font-mono font-bold`} value={team.score} onChange={(event) => onUpdate(updateTeam(scoreboard, side, { score: Math.max(0, Number(event.target.value)) }))} />
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => requestLogoUpload(logoKey)} className="flex items-center gap-1 rounded border border-[#3b4a55] px-2 py-1.5 text-[10px] text-slate-200 hover:bg-[#202d35]"><Upload className="h-3 w-3" /> {logo ? 'Replace logo' : 'Upload logo'}</button>
                    {logo && <button type="button" onClick={() => update({ [logoKey]: '' })} className="text-[10px] text-rose-300">Remove</button>}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="space-y-2 rounded border border-[#2e3b45] bg-[#0d1419] p-2.5">
              <span className="block text-[10px] font-bold uppercase text-slate-300">Match Clock</span>
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <input aria-label="Clock minutes" type="number" min="0" className={inputClass} value={Math.floor(scoreboard.clockSeconds / 60)} onChange={(event) => update({ clockSeconds: Math.max(0, Number(event.target.value) * 60 + scoreboard.clockSeconds % 60) })} />
                <span className="text-slate-500">:</span>
                <input aria-label="Clock seconds" type="number" min="0" max="59" className={inputClass} value={scoreboard.clockSeconds % 60} onChange={(event) => update({ clockSeconds: Math.floor(scoreboard.clockSeconds / 60) * 60 + Math.min(59, Number(event.target.value)) })} />
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={() => update({ clockRunning: !scoreboard.clockRunning })} className="flex items-center gap-1 rounded bg-emerald-700 px-2 py-1.5 text-[10px] font-bold text-white">{scoreboard.clockRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}{scoreboard.clockRunning ? 'Pause' : 'Start'}</button>
                <button type="button" onClick={() => update({ clockSeconds: 0, clockRunning: false })} className="flex items-center gap-1 rounded border border-[#3b4a55] px-2 py-1.5 text-[10px] text-slate-200"><RotateCcw className="h-3 w-3" /> Reset</button>
                <button type="button" onClick={() => update({ clockDirection: scoreboard.clockDirection === 'up' ? 'down' : 'up' })} className="rounded border border-[#3b4a55] px-2 py-1.5 text-[10px] text-slate-200">Count {scoreboard.clockDirection === 'up' ? 'up' : 'down'}</button>
              </div>
            </div>
            <div className="space-y-2 rounded border border-[#2e3b45] bg-[#0d1419] p-2.5">
              <span className="block text-[10px] font-bold uppercase text-slate-300">Match State &amp; Commentary</span>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {MATCH_STATES.map((state) => <button key={state} type="button" onClick={() => update({ matchState: state })} className={`rounded border px-1.5 py-1.5 text-[9px] font-bold ${scoreboard.matchState === state ? 'border-[#e10600] bg-[#e10600] text-white' : 'border-[#3b4a55] text-slate-300'}`}>{state}</button>)}
              </div>
              <input aria-label="Commentator text" className={inputClass} value={scoreboard.commentator || ''} onChange={(event) => update({ commentator: event.target.value })} placeholder="Commentator / venue" />
            </div>
          </div>
        </div>
        <div className="rounded border border-[#2e3b45] bg-[#0d1419] p-2.5">
          <span className="mb-2 block text-[10px] font-bold uppercase text-slate-300">Design Settings</span>
          <div className="grid grid-cols-2 gap-2">
            {([
              ['primaryColor', 'Score / Timer'],
              ['barColor', 'Team Bar'],
              ['commentaryColor', 'Commentator Bar'],
              ['textColor', 'Text'],
              ['homeAccent', 'Home Accent'],
              ['awayAccent', 'Away Accent'],
            ] as const).map(([key, label]) => (
              <label key={key} className="flex items-center justify-between gap-2 rounded border border-[#2e3b45] px-2 py-1.5 text-[9px] text-slate-300">
                <span className="truncate">{label}</span><input type="color" aria-label={label} value={style[key]} onChange={(event) => updateStyle({ [key]: event.target.value })} className="h-6 w-8 shrink-0 cursor-pointer border-0 bg-transparent p-0" />
              </label>
            ))}
            <label className="col-span-2 text-[9px] text-slate-400">Graphic Scale · {style.scale}%<input type="range" min="70" max="100" value={style.scale} onChange={(event) => updateStyle({ scale: Number(event.target.value) })} className="mt-1 w-full accent-[#e10600]" /></label>
          </div>
        </div>
      </div>
      <input ref={logoInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" onChange={handleLogo} />
    </section>
  );
};

export const LiveFootballScoreEditor: React.FC<{
  scoreboard: ScoreboardState;
  onUpdate: (scoreboard: ScoreboardState) => void;
  onTakeOnAir: () => void;
  onAddToRundown: () => void;
}> = ({ scoreboard, onUpdate, onTakeOnAir, onAddToRundown }) => {
  const [logoTarget, setLogoTarget] = useState<'homeLogo' | 'awayLogo' | null>(null);
  const [selectedPresetId, setSelectedPresetId] = useState('');
  const [urlCopied, setUrlCopied] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const style = useMemo(() => readStyle(scoreboard), [scoreboard.footballStyle]);
  const presets = scoreboard.footballPresets || [];

  const update = (updates: Partial<ScoreboardState>) => onUpdate({ ...scoreboard, ...updates });
  const updateStyle = (updates: Partial<FootballScoreStyle>) => update({ footballStyle: { ...style, ...updates } });

  useEffect(() => {
    try {
      localStorage.setItem(SCOREBOARD_STORAGE_KEY, JSON.stringify(scoreboard));
    } catch {}
  }, [scoreboard]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (event.code === 'Space') {
        event.preventDefault();
        update({ clockRunning: !scoreboard.clockRunning });
      } else if (event.key.toLowerCase() === 'h') {
        event.preventDefault();
        updateTeam(scoreboard, 'homeTeam', { score: Math.max(0, scoreboard.homeTeam.score + (event.shiftKey ? -1 : 1)) });
      } else if (event.key.toLowerCase() === 'a') {
        event.preventDefault();
        updateTeam(scoreboard, 'awayTeam', { score: Math.max(0, scoreboard.awayTeam.score + (event.shiftKey ? -1 : 1)) });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [scoreboard]);

  const handleLogo = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !logoTarget) return;
    const reader = new FileReader();
    reader.onload = () => update({ [logoTarget]: String(reader.result) });
    reader.readAsDataURL(file);
    event.target.value = '';
    setLogoTarget(null);
  };

  const requestLogoUpload = (target: 'homeLogo' | 'awayLogo') => {
    setLogoTarget(target);
    window.requestAnimationFrame(() => logoInputRef.current?.click());
  };

  const savePreset = () => {
    const name = window.prompt('Preset name', `${scoreboard.homeTeam.shortName} vs ${scoreboard.awayTeam.shortName}`)?.trim();
    if (!name) return;
    const preset: FootballScorePreset = {
      id: `football-preset-${Date.now()}`,
      name,
      homeTeam: scoreboard.homeTeam,
      awayTeam: scoreboard.awayTeam,
      homeLogo: scoreboard.homeLogo,
      awayLogo: scoreboard.awayLogo,
      commentator: scoreboard.commentator,
      matchState: scoreboard.matchState,
      footballStyle: style,
    };
    update({ footballPresets: [preset, ...presets] });
    setSelectedPresetId(preset.id);
  };

  const loadPreset = (id: string) => {
    setSelectedPresetId(id);
    const preset = presets.find((item) => item.id === id);
    if (!preset) return;
    update({
      homeTeam: preset.homeTeam,
      awayTeam: preset.awayTeam,
      homeLogo: preset.homeLogo,
      awayLogo: preset.awayLogo,
      commentator: preset.commentator,
      matchState: preset.matchState,
      footballStyle: preset.footballStyle,
    });
  };

  const deletePreset = () => {
    if (!selectedPresetId) return;
    update({ footballPresets: presets.filter((item) => item.id !== selectedPresetId) });
    setSelectedPresetId('');
  };

  const outputUrl = `${window.location.origin}${window.location.pathname}?mode=football-scoreboard`;
  const copyOutputUrl = async () => {
    try {
      await navigator.clipboard.writeText(outputUrl);
      setUrlCopied(true);
      window.setTimeout(() => setUrlCopied(false), 1800);
    } catch {
      window.prompt('Copy Browser Source URL', outputUrl);
    }
  };

  return (
    <main className="flex-1 min-w-0 overflow-y-auto bg-[#10171d] text-slate-100">
      <div className="mx-auto max-w-[1680px] p-4 md:p-6">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#2b3843] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#e10600] text-white"><Trophy className="h-5 w-5" /></div>
            <div>
              <h1 className="text-lg font-bold text-white">Live Football Score</h1>
              <p className="text-xs text-slate-400">Lower-third editor and transparent output</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => void exportScoreboardPng(scoreboard)} className="flex items-center gap-2 rounded border border-[#3b4a55] bg-[#1b2830] px-3 py-2 text-xs font-bold text-white hover:bg-[#25343d]">
              <Download className="h-4 w-4" /> Export PNG
            </button>
            <button onClick={onTakeOnAir} className="flex items-center gap-2 rounded bg-[#e10600] px-3 py-2 text-xs font-bold text-white hover:bg-[#f32119]">
              <Radio className="h-4 w-4" /> Send to Playout
            </button>
            <button onClick={onAddToRundown} className="flex items-center gap-2 rounded border border-emerald-700 bg-emerald-950/60 px-3 py-2 text-xs font-bold text-emerald-100 hover:bg-emerald-900">
              <ListPlus className="h-4 w-4" /> Add to Rundown
            </button>
            <button onClick={() => window.open(outputUrl, 'football-score-output', 'noopener,noreferrer')} className="flex items-center gap-2 rounded border border-sky-700 bg-sky-950/50 px-3 py-2 text-xs font-bold text-sky-100 hover:bg-sky-900">
              <ExternalLink className="h-4 w-4" /> Browser Output
            </button>
            <button onClick={() => void copyOutputUrl()} className="flex items-center gap-2 rounded border border-[#3b4a55] px-3 py-2 text-xs font-bold text-slate-200 hover:bg-[#202d35]">
              <Copy className="h-4 w-4" /> {urlCopied ? 'Copied' : 'Copy Source URL'}
            </button>
          </div>
        </header>

        <section className="mb-5 overflow-hidden rounded-md border border-[#33404a] bg-[#0a1015]">
          <div className="flex items-center justify-between border-b border-[#2b3843] px-4 py-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-200"><span className="h-2 w-2 rounded-full bg-emerald-500" /> ON-AIR GRAPHIC PREVIEW</div>
            <span className="text-[10px] font-mono text-slate-500">TRANSPARENT • 1920 × 230 PNG</span>
          </div>
          <div className="min-h-36 overflow-hidden p-5 sm:p-8" style={{ backgroundColor: '#161d22', backgroundImage: 'linear-gradient(45deg,#20292f 25%,transparent 25%),linear-gradient(-45deg,#20292f 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#20292f 75%),linear-gradient(-45deg,transparent 75%,#20292f 75%)', backgroundSize: '20px 20px', backgroundPosition: '0 0,0 10px,10px -10px,-10px 0' }}>
            <div className="mx-auto max-w-[1840px] py-4"><FootballScoreGraphic scoreboard={scoreboard} /></div>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(310px,0.72fr)]">
          <section className="overflow-hidden rounded-md border border-[#33404a] bg-[#151e24]">
            <div className="border-b border-[#2b3843] px-4 py-3 text-sm font-bold text-white">Match Controls</div>
            <div className="grid gap-4 p-4 md:grid-cols-2">
              <div className="space-y-3 rounded border border-[#2e3b45] bg-[#10171c] p-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-bold uppercase text-slate-200">Home Team</h2>
                  <span className="h-4 w-4 rounded-sm" style={{ background: scoreboard.homeTeam.color }} />
                </div>
                <Field label="Team Name"><input className={inputClass} value={scoreboard.homeTeam.name} onChange={(event) => onUpdate(updateTeam(scoreboard, 'homeTeam', { name: event.target.value }))} /></Field>
                <div className="grid grid-cols-[1fr_96px] gap-3">
                  <Field label="Short Name"><input className={inputClass} maxLength={5} value={scoreboard.homeTeam.shortName} onChange={(event) => onUpdate(updateTeam(scoreboard, 'homeTeam', { shortName: event.target.value.toUpperCase() }))} /></Field>
                  <Field label="Score"><input type="number" min="0" className={`${inputClass} text-center font-mono text-lg font-bold`} value={scoreboard.homeTeam.score} onChange={(event) => onUpdate(updateTeam(scoreboard, 'homeTeam', { score: Math.max(0, Number(event.target.value)) }))} /></Field>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex h-12 w-16 items-center justify-center overflow-hidden rounded border border-[#34424d] bg-white p-1">
                    {scoreboard.homeLogo ? <img src={scoreboard.homeLogo} alt="Home logo preview" className="h-full w-full object-contain" /> : <span className="text-[10px] font-bold text-slate-700">LOGO</span>}
                  </div>
                  <button onClick={() => requestLogoUpload('homeLogo')} className="flex items-center gap-1.5 rounded border border-[#3b4a55] px-2.5 py-2 text-xs text-slate-200 hover:bg-[#202d35]"><Upload className="h-3.5 w-3.5" /> Upload logo</button>
                  {scoreboard.homeLogo && <button onClick={() => update({ homeLogo: '' })} className="text-xs text-rose-300 hover:text-rose-200">Remove</button>}
                </div>
              </div>

              <div className="space-y-3 rounded border border-[#2e3b45] bg-[#10171c] p-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-bold uppercase text-slate-200">Away Team</h2>
                  <span className="h-4 w-4 rounded-sm" style={{ background: scoreboard.awayTeam.color }} />
                </div>
                <Field label="Team Name"><input className={inputClass} value={scoreboard.awayTeam.name} onChange={(event) => onUpdate(updateTeam(scoreboard, 'awayTeam', { name: event.target.value }))} /></Field>
                <div className="grid grid-cols-[1fr_96px] gap-3">
                  <Field label="Short Name"><input className={inputClass} maxLength={5} value={scoreboard.awayTeam.shortName} onChange={(event) => onUpdate(updateTeam(scoreboard, 'awayTeam', { shortName: event.target.value.toUpperCase() }))} /></Field>
                  <Field label="Score"><input type="number" min="0" className={`${inputClass} text-center font-mono text-lg font-bold`} value={scoreboard.awayTeam.score} onChange={(event) => onUpdate(updateTeam(scoreboard, 'awayTeam', { score: Math.max(0, Number(event.target.value)) }))} /></Field>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex h-12 w-16 items-center justify-center overflow-hidden rounded border border-[#34424d] bg-white p-1">
                    {scoreboard.awayLogo ? <img src={scoreboard.awayLogo} alt="Away logo preview" className="h-full w-full object-contain" /> : <span className="text-[10px] font-bold text-slate-700">LOGO</span>}
                  </div>
                  <button onClick={() => requestLogoUpload('awayLogo')} className="flex items-center gap-1.5 rounded border border-[#3b4a55] px-2.5 py-2 text-xs text-slate-200 hover:bg-[#202d35]"><Upload className="h-3.5 w-3.5" /> Upload logo</button>
                  {scoreboard.awayLogo && <button onClick={() => update({ awayLogo: '' })} className="text-xs text-rose-300 hover:text-rose-200">Remove</button>}
                </div>
              </div>

              <div className="space-y-3 rounded border border-[#2e3b45] bg-[#10171c] p-3">
                <h2 className="text-xs font-bold uppercase text-slate-200">Match Clock</h2>
                <Field label="Clock (MM:SS)">
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                    <input type="number" min="0" className={`${inputClass} font-mono text-lg tabular-nums`} aria-label="Clock minutes" value={Math.floor(scoreboard.clockSeconds / 60)} onChange={(event) => update({ clockSeconds: Math.max(0, Number(event.target.value) * 60 + scoreboard.clockSeconds % 60) })} />
                    <span className="font-mono text-lg text-slate-400">:</span>
                    <input type="number" min="0" max="59" className={`${inputClass} font-mono text-lg tabular-nums`} aria-label="Clock seconds" value={scoreboard.clockSeconds % 60} onChange={(event) => update({ clockSeconds: Math.max(0, Math.floor(scoreboard.clockSeconds / 60) * 60 + Math.min(59, Number(event.target.value))) })} />
                  </div>
                </Field>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => update({ clockRunning: !scoreboard.clockRunning })} className={`flex items-center gap-1.5 rounded px-3 py-2 text-xs font-bold text-white ${scoreboard.clockRunning ? 'bg-amber-600 hover:bg-amber-500' : 'bg-emerald-600 hover:bg-emerald-500'}`}>
                    {scoreboard.clockRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}{scoreboard.clockRunning ? 'Pause' : 'Start'}
                  </button>
                  <button onClick={() => update({ clockSeconds: 0, clockRunning: false })} className="flex items-center gap-1.5 rounded border border-[#3b4a55] px-3 py-2 text-xs text-slate-200 hover:bg-[#202d35]"><RotateCcw className="h-3.5 w-3.5" /> Reset</button>
                  <button onClick={() => update({ clockDirection: scoreboard.clockDirection === 'up' ? 'down' : 'up' })} className="rounded border border-[#3b4a55] px-3 py-2 text-xs text-slate-200 hover:bg-[#202d35]">{scoreboard.clockDirection === 'up' ? 'Count up' : 'Count down'}</button>
                </div>
              </div>

              <div className="space-y-3 rounded border border-[#2e3b45] bg-[#10171c] p-3">
                <h2 className="text-xs font-bold uppercase text-slate-200">Match State & Commentary</h2>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {MATCH_STATES.map((state) => (
                    <button key={state} onClick={() => update({ matchState: state })} className={`rounded border px-2 py-2 text-[10px] font-bold ${scoreboard.matchState === state ? 'border-[#e10600] bg-[#e10600] text-white' : 'border-[#3b4a55] bg-[#172127] text-slate-300 hover:border-slate-500'}`}>
                      {state}
                    </button>
                  ))}
                </div>
                <Field label="Commentator / Bottom Text"><input className={inputClass} value={scoreboard.commentator || ''} onChange={(event) => update({ commentator: event.target.value })} placeholder="Commentators, venue, or competition" /></Field>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <div className="rounded-md border border-[#33404a] bg-[#151e24]">
              <div className="border-b border-[#2b3843] px-4 py-3 text-sm font-bold text-white">Design Settings</div>
              <div className="grid grid-cols-2 gap-3 p-4">
                {([
                  ['primaryColor', 'Timer / Score Accent'],
                  ['barColor', 'Team Bar'],
                  ['commentaryColor', 'Commentator Bar'],
                  ['textColor', 'Text'],
                  ['homeAccent', 'Home Accent'],
                  ['awayAccent', 'Away Accent'],
                ] as const).map(([key, label]) => (
                  <label key={key} className="flex min-w-0 items-center justify-between gap-2 rounded border border-[#2e3b45] bg-[#10171c] px-2.5 py-2 text-[10px] text-slate-300">
                    <span className="truncate">{label}</span>
                    <input type="color" value={style[key]} onChange={(event) => updateStyle({ [key]: event.target.value })} className="h-7 w-9 shrink-0 cursor-pointer border-0 bg-transparent p-0" />
                  </label>
                ))}
                <Field label={`Graphic Scale ${style.scale}%`} className="col-span-2">
                  <input type="range" min="70" max="100" value={style.scale} onChange={(event) => updateStyle({ scale: Number(event.target.value) })} className="w-full accent-[#e10600]" />
                </Field>
              </div>
            </div>

            <div className="rounded-md border border-[#33404a] bg-[#151e24]">
              <div className="border-b border-[#2b3843] px-4 py-3 text-sm font-bold text-white">Presets</div>
              <div className="space-y-3 p-4">
                <button onClick={savePreset} className="flex w-full items-center justify-center gap-2 rounded bg-[#25343d] px-3 py-2 text-xs font-bold text-white hover:bg-[#30424d]"><Save className="h-4 w-4" /> Save Current Preset</button>
                <Field label="Saved Match Preset">
                  <select className={inputClass} value={selectedPresetId} onChange={(event) => loadPreset(event.target.value)}>
                    <option value="">Choose a saved preset</option>
                    {presets.map((preset) => <option key={preset.id} value={preset.id}>{preset.name}</option>)}
                  </select>
                </Field>
                {selectedPresetId && <button onClick={deletePreset} className="text-xs text-rose-300 hover:text-rose-200">Delete selected preset</button>}
              </div>
            </div>

            <div className="rounded-md border border-[#33404a] bg-[#151e24] p-4">
              <h2 className="mb-2 text-xs font-bold uppercase text-slate-200">Operator Keys</h2>
              <p className="text-xs leading-5 text-slate-400"><kbd className="rounded border border-[#43515c] bg-[#10171c] px-1.5 py-0.5 text-slate-200">Space</kbd> start or pause clock</p>
              <p className="text-xs leading-5 text-slate-400"><kbd className="rounded border border-[#43515c] bg-[#10171c] px-1.5 py-0.5 text-slate-200">H</kbd> / <kbd className="rounded border border-[#43515c] bg-[#10171c] px-1.5 py-0.5 text-slate-200">A</kbd> add a goal; Shift + key removes one</p>
            </div>
          </section>
        </div>
      </div>
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="hidden"
        ref={logoInputRef}
        onChange={handleLogo}
      />
    </main>
  );
};

const getStoredScoreboard = (): ScoreboardState | null => {
  try {
    const raw = localStorage.getItem(SCOREBOARD_STORAGE_KEY);
    return raw ? JSON.parse(raw) as ScoreboardState : null;
  } catch {
    return null;
  }
};

export const FootballScoreOutput: React.FC<{ initialScoreboard?: ScoreboardState }> = ({ initialScoreboard }) => {
  const [scoreboard, setScoreboard] = useState<ScoreboardState | null>(() => initialScoreboard || getStoredScoreboard());

  useEffect(() => {
    const previousHtmlBackground = document.documentElement.style.background;
    const previousBodyBackground = document.body.style.background;
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    const handleStorage = (event: StorageEvent) => {
      if (event.key === SCOREBOARD_STORAGE_KEY) setScoreboard(getStoredScoreboard());
    };
    window.addEventListener('storage', handleStorage);
    return () => {
      document.documentElement.style.background = previousHtmlBackground;
      document.body.style.background = previousBodyBackground;
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  return (
    <div className="fixed inset-0 flex items-end justify-center overflow-hidden bg-transparent px-[2.5vw] pb-[7.8vh]">
      {scoreboard && <div className="w-full max-w-[1840px]"><FootballScoreGraphic scoreboard={scoreboard} /></div>}
    </div>
  );
};