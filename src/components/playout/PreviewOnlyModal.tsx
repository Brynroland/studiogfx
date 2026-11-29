import React, { useEffect, useRef, useState } from 'react';
import { 
  Eye, 
  X, 
  Play, 
  Edit3, 
  RotateCcw, 
  Check, 
  Layers,
  Sliders
} from 'lucide-react';
import { RundownItem, OutputConfig } from '../../types';
import { BroadcastRenderer } from '../../engine/renderEngine';
import { animationPipeline } from '../../engine/animationPipeline';

interface PreviewOnlyModalProps {
  item: RundownItem | null;
  queueRoleLabel?: string;
  onClose: () => void;
  onTakeOnAir: (item: RundownItem) => void;
  onSaveStagedEdits: (itemId: string, updatedOverrides: Record<string, string>, updatedLayer?: number) => void;
  onOpenInDesigner?: (item: RundownItem) => void;
  onOpenInlineEditor?: (itemId: string) => void;
}

export const PreviewOnlyModal: React.FC<PreviewOnlyModalProps> = ({
  item,
  queueRoleLabel = 'QUEUED GRAPHIC',
  onClose,
  onTakeOnAir,
  onSaveStagedEdits,
  onOpenInDesigner,
  onOpenInlineEditor,
}) => {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<BroadcastRenderer | null>(null);

  const [previewBgMode, setPreviewBgMode] = useState<'transparent' | 'black' | 'chroma_green' | 'chroma_magenta'>('transparent');
  const [stagedOverrides, setStagedOverrides] = useState<Record<string, string>>({});
  const [stagedLayer, setStagedLayer] = useState<number>(1);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  // Sync local staged overrides when item changes (isolated from live output until applied)
  useEffect(() => {
    if (!item) return;
    setStagedOverrides({
      ...(item.graphic.dataBindings || {}),
      ...(item.overrideData || {}),
    });
    setStagedLayer(item.layer ?? item.channel ?? 1);
    setSavedNotice(false);
  }, [item]);

  const stagedOverridesRef = useRef(stagedOverrides);
  stagedOverridesRef.current = stagedOverrides;
  const previewBgModeRef = useRef(previewBgMode);
  previewBgModeRef.current = previewBgMode;

  useEffect(() => {
    if (!item || !previewCanvasRef.current) return;

    const pvwRenderer = new BroadcastRenderer(previewCanvasRef.current);
    rendererRef.current = pvwRenderer;
    const previewKey = `pvw_only_${item.graphic.id}`;

    const transform = pvwRenderer.getTransform(item.graphic.id);
    transform.opacity = 1;
    transform.x = 0;
    transform.y = 0;
    transform.scale = 1;

    (item.graphic.layers || []).forEach((l) => {
      const lt = pvwRenderer.getLayerTransform(`${item.graphic.id}_${l.id}`);
      lt.opacity = 1;
      lt.x = 0;
      lt.y = 0;
      lt.scale = 1;
    });

    let animId: number;
    const loop = () => {
      const pvwConfig: OutputConfig = {
        resolution: '1080p60',
        width: 1920,
        height: 1080,
        fps: 60,
        backgroundMode: previewBgModeRef.current,
        showSafeAreas: true,
        safeAreaMargin: 80,
        decklinkOnline: false,
      };

      // Build preview graphic with staged overrides applied locally
      const currentData = stagedOverridesRef.current;
      const previewLayers = (item.graphic.layers || []).map((l) => {
        const key = l.dataFieldKey || l.id;
        if (key && currentData[key] !== undefined && l.type === 'text') {
          return { ...l, text: currentData[key] };
        }
        return l;
      });

      pvwRenderer.renderFrame(
        [
          {
            graphic: {
              ...item.graphic,
              layers: previewLayers,
              dataBindings: currentData,
            },
            data: currentData,
            onAir: true,
            layer: stagedLayer,
          },
        ],
        pvwConfig
      );
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      animationPipeline.cutOut(previewKey, transform);
      pvwRenderer.destroy();
      rendererRef.current = null;
    };
  }, [item, stagedLayer]);

  if (!item) return null;

  const handleReplayEntrance = () => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    const transform = renderer.getTransform(item.graphic.id);
    animationPipeline.takeIn(
      item.graphic.id,
      transform,
      item.graphic.animation,
      undefined,
      item.graphic.layers || [],
      (lKey: string) => renderer.getLayerTransform(lKey)
    );
  };

  const handleApplyStagedChanges = () => {
    onSaveStagedEdits(item.id, stagedOverrides, stagedLayer);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const editableKeys = Object.entries(stagedOverrides).filter(
    ([k, v]) =>
      typeof v === 'string' &&
      !v.startsWith('data:image') &&
      !k.toLowerCase().includes('slides') &&
      k !== 'separatorImage' &&
      k !== 'clockBgImage'
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 select-none">
      <div className="bg-[#0d1424] border-2 border-sky-500/70 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-slate-100">
        {/* Top Modal Header with Clear PREVIEW ONLY Label */}
        <div className="px-5 py-3.5 bg-[#0a101d] border-b border-[#1c2942] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="px-3 py-1 rounded-md bg-amber-500/20 border border-amber-400/70 text-amber-300 text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 shrink-0">
              <Eye className="w-3.5 h-3.5 text-amber-400" />
              <span>PREVIEW ONLY</span>
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white truncate">
                  {item.title}
                </h3>
                <span className="text-xs text-slate-400 font-mono shrink-0">
                  · {queueRoleLabel} · CH {item.channel} • Layer {stagedLayer}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Isolated preview renderer — inspecting or editing here does not affect the live Program Output.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleReplayEntrance}
              className="px-3 py-1.5 rounded-lg bg-[#141e33] hover:bg-[#1c2a48] border border-[#26385e] text-xs font-semibold text-sky-300 flex items-center gap-1.5 transition cursor-pointer"
              title="Test Entrance Animation in Preview Only"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Test In-Animation</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-[#141e33] hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
              title="Close Preview Only"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body: Left 16:9 Isolated Preview Canvas + Right Staged Inspector & Quick Edit */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 8 Cols: Isolated Preview Surface */}
          <div className="lg:col-span-8 space-y-3">
            <div
              className={`relative w-full aspect-video rounded-xl overflow-hidden border-2 border-amber-500/60 shadow-2xl ${
                previewBgMode === 'transparent'
                  ? 'bg-checkerboard'
                  : previewBgMode === 'chroma_green'
                  ? 'bg-[#00FF00]'
                  : previewBgMode === 'chroma_magenta'
                  ? 'bg-[#FF00FF]'
                  : 'bg-black'
              }`}
            >
              <canvas
                ref={previewCanvasRef}
                width={1920}
                height={1080}
                className="w-full h-full object-contain block"
              />

              {/* Top-left PREVIEW ONLY Watermark Badge */}
              <div className="absolute top-3 left-3 flex items-center gap-2 pointer-events-none">
                <span className="px-2.5 py-1 rounded bg-amber-500 text-slate-950 text-[10px] font-extrabold font-mono uppercase tracking-wider shadow-md">
                  PREVIEW ONLY — NOT ON AIR
                </span>
                <span className="px-2 py-0.5 rounded bg-black/75 text-slate-200 text-[10px] font-mono border border-white/10">
                  1920x1080 Preview Surface
                </span>
              </div>
            </div>

            {/* Preview Surface Background Switcher (Local to Preview Only) */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0a101d] px-3.5 py-2.5 rounded-xl border border-[#1b263e]">
              <span className="text-xs font-semibold text-slate-400">
                Preview Surface Backdrop (Does not change live output mode):
              </span>
              <div className="flex items-center gap-1.5">
                {[
                  { id: 'transparent', label: 'Alpha Grid' },
                  { id: 'black', label: 'Black' },
                  { id: 'chroma_green', label: 'Green' },
                  { id: 'chroma_magenta', label: 'Magenta' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPreviewBgMode(m.id as any)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer border ${
                      previewBgMode === m.id
                        ? 'bg-[#1d63ed] border-[#3b82f6] text-white'
                        : 'bg-[#121929] border-[#1f2c46] text-slate-400 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right 4 Cols: Staged Graphic Metadata & Content Editor */}
          <div className="lg:col-span-4 bg-[#0a101d] border border-[#1b263e] rounded-xl p-4 space-y-4">
            <div className="pb-2.5 border-b border-[#182338] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sliders className="w-3.5 h-3.5 text-sky-400" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Staged Content &amp; Layer
                </span>
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                {item.graphic.category.replace('_', ' ')}
              </span>
            </div>

            {/* Layer Selector */}
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1.5">
                Target Broadcast Layer (CH {item.channel})
              </label>
              <div className="grid grid-cols-5 gap-1">
                {[1, 2, 3, 4, 5].map((lNum) => (
                  <button
                    key={lNum}
                    type="button"
                    onClick={() => setStagedLayer(lNum)}
                    className={`py-1 rounded text-xs font-mono font-bold border transition cursor-pointer ${
                      stagedLayer === lNum
                        ? 'bg-[#1d63ed] border-sky-400 text-white'
                        : 'bg-[#121929] border-[#1f2c46] text-slate-400 hover:text-white'
                    }`}
                  >
                    L{lNum}
                  </button>
                ))}
              </div>
            </div>

            {/* Editable Text Bindings */}
            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {editableKeys.length === 0 ? (
                <div className="text-xs text-slate-500 py-3 text-center">
                  No text fields bound on this graphic.
                </div>
              ) : (
                editableKeys.slice(0, 8).map(([key, val]) => (
                  <div key={key}>
                    <label className="text-[10px] font-mono font-semibold text-slate-400 uppercase block mb-1">
                      {key.replace(/([A-Z])/g, ' $1')}
                    </label>
                    <input
                      type="text"
                      value={val}
                      onChange={(e) =>
                        setStagedOverrides((prev) => ({
                          ...prev,
                          [key]: e.target.value,
                        }))
                      }
                      className="w-full bg-[#11192c] border border-[#22314f] rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                ))
              )}
            </div>

            {/* Save Staged Edits Button (Updates Queue Item Without Taking On Air) */}
            <div className="pt-2 border-t border-[#182338] space-y-2">
              <button
                type="button"
                onClick={handleApplyStagedChanges}
                className="w-full py-2 px-3 rounded-lg bg-[#16233b] hover:bg-[#1e3050] border border-sky-500/40 text-sky-300 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                {savedNotice ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Saved to Queue (Output Unchanged)</span>
                  </>
                ) : (
                  <>
                    <Layers className="w-3.5 h-3.5" />
                    <span>Apply Edits to Queued Graphic</span>
                  </>
                )}
              </button>

              <div className="grid grid-cols-2 gap-2">
                {onOpenInlineEditor && (
                  <button
                    type="button"
                    onClick={() => {
                      handleApplyStagedChanges();
                      onClose();
                      onOpenInlineEditor(item.id);
                    }}
                    className="py-1.5 px-2.5 rounded-lg bg-[#121929] hover:bg-[#192338] border border-[#22314f] text-slate-300 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Full Data Editor</span>
                  </button>
                )}

                {onOpenInDesigner && (
                  <button
                    type="button"
                    onClick={() => {
                      handleApplyStagedChanges();
                      onClose();
                      onOpenInDesigner(item);
                    }}
                    className="py-1.5 px-2.5 rounded-lg bg-[#121929] hover:bg-[#192338] border border-[#22314f] text-slate-300 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Designer Canvas</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer: Close Preview (Safe Default) or Explicitly Take On Air */}
        <div className="px-5 py-3.5 bg-[#0a101d] border-t border-[#1c2942] flex items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-slate-400">
            Closing this preview restores the normal playout interface without affecting the live Program Output.
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-[#162035] hover:bg-[#1e2c47] border border-[#28395c] text-slate-200 text-xs font-bold transition cursor-pointer"
            >
              Close Preview
            </button>

            <button
              type="button"
              onClick={() => {
                onSaveStagedEdits(item.id, stagedOverrides, stagedLayer);
                onClose();
                onTakeOnAir({
                  ...item,
                  layer: stagedLayer,
                  overrideData: { ...item.overrideData, ...stagedOverrides },
                });
              }}
              className="px-4 py-2 rounded-lg bg-[#109868] hover:bg-[#0d855a] border border-emerald-400/50 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition cursor-pointer shadow-md"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Take On Air</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
