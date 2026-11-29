import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Play, Square, Scissors } from 'lucide-react';

export type FloatingMode = 'program' | 'preview' | 'both';

export const FLOAT_WINDOW_FEATURES: Record<FloatingMode, string> = {
  program: 'popup=yes,width=960,height=560,left=80,top=80',
  preview: 'popup=yes,width=960,height=560,left=120,top=120',
  both: 'popup=yes,width=1280,height=720,left=60,top=60',
};

export const FLOAT_TITLES: Record<FloatingMode, string> = {
  program: 'Studio GFX — Program Output',
  preview: 'Studio GFX — Preview',
  both: 'Studio GFX — Program + Preview',
};

interface FloatingMonitorWindowProps {
  win: Window;
  mode: FloatingMode;
  programCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  previewCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  backgroundMode?: string;
  isLive: boolean;
  previewTitle?: string;
  canTake: boolean;
  canTakeOff: boolean;
  transition: string;
  onTake: () => void;
  onTakeOff: () => void;
  onCut: () => void;
  onClosed: () => void;
}

const bgClass = (mode?: string) =>
  mode === 'chroma_green'
    ? 'bg-[#00FF00]'
    : mode === 'chroma_magenta'
    ? 'bg-[#FF00FF]'
    : mode === 'black'
    ? 'bg-black'
    : 'bg-checkerboard';

// Copies the source canvas into the popup each frame (keeps alpha, unlike captureStream/video)
const MirrorCanvas: React.FC<{
  win: Window;
  sourceRef: React.RefObject<HTMLCanvasElement | null>;
}> = ({ win, sourceRef }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    const draw = () => {
      const src = sourceRef.current;
      const dst = ref.current;
      if (src && dst && src.width > 0 && src.height > 0) {
        if (dst.width !== src.width) dst.width = src.width;
        if (dst.height !== src.height) dst.height = src.height;
        const ctx = dst.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, dst.width, dst.height);
          ctx.drawImage(src, 0, 0);
        }
      }
      raf = win.requestAnimationFrame(draw);
    };
    raf = win.requestAnimationFrame(draw);
    return () => win.cancelAnimationFrame(raf);
  }, [win, sourceRef]);

  return <canvas ref={ref} width={1920} height={1080} className="w-full h-full object-contain block" />;
};

const prepareWindow = (win: Window, title: string): HTMLElement => {
  const doc = win.document;
  doc.title = title;
  let root = doc.getElementById('studio-gfx-float-root');
  if (root) return root;

  doc.head.querySelectorAll('[data-float-clone]').forEach((n) => n.remove());
  document.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => {
    const clone = node.cloneNode(true) as HTMLElement;
    clone.setAttribute('data-float-clone', '1');
    doc.head.appendChild(clone);
  });
  doc.documentElement.className = document.documentElement.className;
  doc.body.className = document.body.className;
  doc.body.style.margin = '0';
  doc.body.style.background = '#080c16';
  doc.body.style.overflow = 'hidden';
  root = doc.createElement('div');
  root.id = 'studio-gfx-float-root';
  root.style.cssText = 'width:100vw;height:100vh;';
  doc.body.appendChild(root);
  return root;
};

export const FloatingMonitorWindow: React.FC<FloatingMonitorWindowProps> = ({
  win,
  mode,
  programCanvasRef,
  previewCanvasRef,
  backgroundMode,
  isLive,
  previewTitle,
  canTake,
  canTakeOff,
  transition,
  onTake,
  onTakeOff,
  onCut,
  onClosed,
}) => {
  const [container] = useState<HTMLElement>(() => prepareWindow(win, FLOAT_TITLES[mode]));
  const closedRef = useRef(onClosed);
  closedRef.current = onClosed;

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (win.closed) closedRef.current();
    }, 500);
    const handler = () => closedRef.current();
    win.addEventListener('pagehide', handler);
    return () => {
      window.clearInterval(timer);
      win.removeEventListener('pagehide', handler);
    };
  }, [win]);

  const frame = (src: React.RefObject<HTMLCanvasElement | null>, border: string) => (
    <div className={`relative w-full aspect-video rounded-lg overflow-hidden border ${border} ${bgClass(backgroundMode)}`}>
      <MirrorCanvas win={win} sourceRef={src} />
    </div>
  );

  let content: React.ReactNode;
  if (mode === 'both') {
    content = (
      <div className="w-full h-full flex flex-col bg-[#080c16] text-slate-200 p-3 gap-3 select-none">
        <div className="grid grid-cols-2 gap-3 flex-1 min-h-0 items-center">
          <div className="min-w-0">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">Preview</span>
              <span className="text-[10px] font-mono text-slate-500 truncate ml-2">{previewTitle || 'EMPTY'}</span>
            </div>
            {frame(previewCanvasRef, 'border-emerald-700/60')}
          </div>
          <div className="min-w-0">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-400">Program</span>
              <span className={`text-[10px] font-mono ${isLive ? 'text-rose-400' : 'text-slate-500'}`}>
                {isLive ? 'LIVE' : 'STANDBY'}
              </span>
            </div>
            {frame(programCanvasRef, isLive ? 'border-rose-600/70' : 'border-[#1d2842]')}
          </div>
        </div>
        <div className="flex items-stretch gap-3 shrink-0">
          <button
            type="button"
            onClick={onTake}
            disabled={!canTake}
            className="flex-1 py-3 rounded-xl bg-[#109868] hover:bg-[#0e865b] disabled:opacity-40 disabled:pointer-events-none text-white font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer border border-emerald-400/30"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Take On Air</span>
          </button>
          <button
            type="button"
            onClick={onTakeOff}
            disabled={!canTakeOff}
            className="flex-1 py-3 rounded-xl bg-[#e11d48] hover:bg-[#be123c] disabled:opacity-40 disabled:pointer-events-none text-white font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer border border-rose-400/30"
          >
            <Square className="w-4 h-4 fill-current" />
            <span>Take Off ({transition})</span>
          </button>
          <button
            type="button"
            onClick={onCut}
            disabled={!canTakeOff}
            className="px-6 py-3 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 disabled:pointer-events-none text-white font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer border border-amber-300/30"
          >
            <Scissors className="w-4 h-4" />
            <span>Cut</span>
          </button>
        </div>
      </div>
    );
  } else {
    const isProgram = mode === 'program';
    content = (
      <div className="w-full h-full bg-black flex items-center justify-center">
        <div className={`w-full max-h-full aspect-video ${bgClass(backgroundMode)}`}>
          <MirrorCanvas win={win} sourceRef={isProgram ? programCanvasRef : previewCanvasRef} />
        </div>
      </div>
    );
  }

  return createPortal(content, container);
};
