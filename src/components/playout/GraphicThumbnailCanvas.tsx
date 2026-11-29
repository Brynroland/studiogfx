import React, { useEffect, useRef } from 'react';
import { GraphicItem, OutputConfig } from '../../types';
import { BroadcastRenderer } from '../../engine/renderEngine';

interface GraphicThumbnailCanvasProps {
  graphic: GraphicItem;
  overrideData?: Record<string, string>;
  badgeText?: string;
  isOnAir?: boolean;
  className?: string;
}

const THUMB_CONFIG: OutputConfig = {
  resolution: '1080p60',
  width: 1920,
  height: 1080,
  fps: 30,
  backgroundMode: 'transparent',
  showSafeAreas: false,
  safeAreaMargin: 80,
  decklinkOnline: false,
};

export const GraphicThumbnailCanvas: React.FC<GraphicThumbnailCanvasProps> = ({
  graphic,
  overrideData = {},
  badgeText,
  isOnAir = false,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !graphic) return;

    const renderer = new BroadcastRenderer(canvas);
    const transform = renderer.getTransform(graphic.id);
    transform.opacity = 1;
    transform.x = 0;
    transform.y = 0;
    transform.scale = 1;

    (graphic.layers || []).forEach((layer) => {
      const lt = renderer.getLayerTransform(`${graphic.id}_${layer.id}`);
      lt.opacity = 1;
      lt.x = 0;
      lt.y = 0;
      lt.scale = 1;
    });

    const renderOnce = () => {
      renderer.renderFrame(
        [
          {
            graphic,
            data: { ...(graphic.dataBindings || {}), ...overrideData },
            onAir: true,
            layer: graphic.layer ?? graphic.channel ?? 1,
          },
        ],
        THUMB_CONFIG
      );
    };

    renderOnce();
    // Re-render once after 300ms in case any image assets finish loading
    const timer = setTimeout(renderOnce, 300);

    return () => {
      clearTimeout(timer);
      renderer.destroy();
    };
  }, [graphic, overrideData]);

  return (
    <div
      className={`relative aspect-video rounded-lg overflow-hidden bg-gradient-to-br from-[#0e1b38] via-[#0b1326] to-[#060a14] border ${
        isOnAir ? 'border-rose-500/70' : 'border-[#22304d]'
      } shrink-0 select-none ${className}`}
    >
      {/* Subtle studio stadium/newsroom ambient lighting backdrop so alpha graphics pop */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(56,189,248,0.18),_transparent_70%)] pointer-events-none" />
      <canvas
        ref={canvasRef}
        width={1920}
        height={1080}
        className="relative z-10 w-full h-full object-contain block"
      />
      {badgeText && (
        <span className="absolute bottom-1 right-1.5 z-20 px-1.5 py-0.5 rounded bg-black/80 text-[10px] font-mono font-semibold text-slate-200 tabular-nums border border-white/10">
          {badgeText}
        </span>
      )}
    </div>
  );
};
