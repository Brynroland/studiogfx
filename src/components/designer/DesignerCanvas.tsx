import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Layers, 
  Type, 
  Square, 
  QrCode, 
  Sliders, 
  Play, 
  Eye, 
  EyeOff, 
  Trash2, 
  Plus, 
  Move, 
  Sparkles,
  ArrowUp,
  ArrowDown,
  Lock,
  Unlock,
  Maximize2,
  RefreshCw,
  Box,
  Palette,
  Copy,
  Check,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Undo2,
  Redo2,
  ArrowLeft,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignVerticalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  MoveHorizontal,
  MoveVertical,
  FlipHorizontal,
  FlipVertical,
  Link,
  Unlink,
  Hand,
  MousePointer,
  Minus,
  Image as ImageIcon,
  Upload,
  Tv,
  FolderPlus,
  FolderArchive,
  Save,
  CaseUpper,
  CaseLower,
  ArrowLeftRight,
  ArrowRight,
  Edit3,
  X,
  Italic,
  Crop,
  Circle,
  Magnet,
  Film,
  Layers2,
  LogOut,
  Download,
  ChevronDown,
  Search,
} from 'lucide-react';
import { CanvasLayer, GraphicItem, GraphicType, LayerShapeType, EasingCurve, AnimationStoryboard, AnimationType, LayerAnimationConfig, LayerLoopType, ProgramProfile } from '../../types';
import { BroadcastRenderer } from '../../engine/renderEngine';
import { animationPipeline } from '../../engine/animationPipeline';
import { BROADCAST_FONT_LIBRARY, BROADCAST_FONT_CATEGORIES, findBroadcastFont, BroadcastFont } from '../../constants/fontLibrary';
import { SlideshowGeneratorModal } from './SlideshowGeneratorModal';
import { formatComputerTime } from '../../utils/ugandaTime';

interface DesignerCanvasProps {
  currentGraphic: GraphicItem;
  onUpdateGraphic: (updated: GraphicItem) => void;
  presets: GraphicItem[];
  onSelectPreset: (preset: GraphicItem) => void;
  onCreateNewGraphic?: (category?: any, name?: string, programId?: string) => void;
  onDuplicateGraphic?: (source: GraphicItem) => void;
  onDeletePreset?: (id: string) => void;
  onAddToRundown?: (graphic: GraphicItem) => void;
  onNavigateToPlayout?: () => void;
  programs?: ProgramProfile[];
  activeProgramId?: string;
  onSelectProgram?: (id: string) => void;
  onOpenProgramManager?: () => void;
  onSaveWorkspaceNow?: () => void;
  onImportWorkspace?: () => void;
  onExitWorkspace?: () => void;
  activeWorkspaceName?: string;
}

type EditorTool = 'select' | 'text' | 'rect' | 'badge' | 'qr' | 'line' | 'hand' | 'image';
interface UploadedFont {
  id: string;
  name: string;
  family: string;
  dataUrl: string;
}

type ResizeHandle = 
  | 'nw' 
  | 'n' 
  | 'ne' 
  | 'e' 
  | 'se' 
  | 's' 
  | 'sw' 
  | 'w' 
  | 'rotate' 
  | 'move';

interface DragSession {
  type: ResizeHandle;
  startClientX: number;
  startClientY: number;
  startCanvasX: number;
  startCanvasY: number;
  layerSnapshot: {
    x: number;
    y: number;
    width: number;
    height: number;
    rotation: number;
  };
  multiSnapshots?: Array<{
    id: string;
    x: number;
    y: number;
  }>;
  aspectRatio: number;
  centerX: number;
  centerY: number;
}

const IN_ANIMATION_GROUPS = [
  {
    group: 'Fly',
    options: [
      { label: 'Fly In Left', value: 'Fly In Left' },
      { label: 'Fly In Right', value: 'Fly In Right' },
      { label: 'Fly In Up', value: 'Fly In Up' },
      { label: 'Fly In Down', value: 'Fly In Down' },
    ],
  },
  {
    group: 'Slide',
    options: [
      { label: 'Slide In Left', value: 'Slide In Left' },
      { label: 'Slide In Right', value: 'Slide In Right' },
      { label: 'Slide In Up', value: 'Slide In Up' },
      { label: 'Slide In Down', value: 'Slide In Down' },
    ],
  },
  {
    group: 'Fade',
    options: [
      { label: 'Fade In Left', value: 'Fade In Left' },
      { label: 'Fade In Right', value: 'Fade In Right' },
      { label: 'Fade In Up', value: 'Fade In Up' },
      { label: 'Fade In Down', value: 'Fade In Down' },
    ],
  },
  {
    group: 'Scale',
    options: [
      { label: 'Scale In Left', value: 'Scale In Left' },
      { label: 'Scale In Right', value: 'Scale In Right' },
      { label: 'Scale In Up', value: 'Scale In Up' },
      { label: 'Scale In Down', value: 'Scale In Down' },
    ],
  },
  {
    group: 'Pop',
    options: [
      { label: 'Pop In Left', value: 'Pop In Left' },
      { label: 'Pop In Right', value: 'Pop In Right' },
      { label: 'Pop In Up', value: 'Pop In Up' },
      { label: 'Pop In Down', value: 'Pop In Down' },
    ],
  },
  {
    group: 'Wipe Reveal',
    options: [
      { label: 'Wipe Reveal Left', value: 'Wipe Reveal Left' },
      { label: 'Wipe Reveal Right', value: 'Wipe Reveal Right' },
      { label: 'Wipe Reveal Up', value: 'Wipe Reveal Up' },
      { label: 'Wipe Reveal Down', value: 'Wipe Reveal Down' },
    ],
  },
  {
    group: 'Mask Reveal',
    options: [
      { label: 'Mask Reveal Left', value: 'Mask Reveal Left' },
      { label: 'Mask Reveal Right', value: 'Mask Reveal Right' },
      { label: 'Mask Reveal Up', value: 'Mask Reveal Up' },
      { label: 'Mask Reveal Down', value: 'Mask Reveal Down' },
    ],
  },
  {
    group: 'Bounce',
    options: [
      { label: 'Bounce In Left', value: 'Bounce In Left' },
      { label: 'Bounce In Right', value: 'Bounce In Right' },
      { label: 'Bounce In Up', value: 'Bounce In Up' },
      { label: 'Bounce In Down', value: 'Bounce In Down' },
    ],
  },
  {
    group: 'Spin',
    options: [
      { label: 'Spin In Left', value: 'Spin In Left' },
      { label: 'Spin In Right', value: 'Spin In Right' },
      { label: 'Spin In Up', value: 'Spin In Up' },
      { label: 'Spin In Down', value: 'Spin In Down' },
    ],
  },
];

const OUT_ANIMATION_GROUPS = [
  {
    group: 'Fly',
    options: [
      { label: 'Fly Out Left', value: 'Fly Out Left' },
      { label: 'Fly Out Right', value: 'Fly Out Right' },
      { label: 'Fly Out Up', value: 'Fly Out Up' },
      { label: 'Fly Out Down', value: 'Fly Out Down' },
    ],
  },
  {
    group: 'Slide',
    options: [
      { label: 'Slide Out Left', value: 'Slide Out Left' },
      { label: 'Slide Out Right', value: 'Slide Out Right' },
      { label: 'Slide Out Up', value: 'Slide Out Up' },
      { label: 'Slide Out Down', value: 'Slide Out Down' },
    ],
  },
  {
    group: 'Fade',
    options: [
      { label: 'Fade Out Left', value: 'Fade Out Left' },
      { label: 'Fade Out Right', value: 'Fade Out Right' },
      { label: 'Fade Out Up', value: 'Fade Out Up' },
      { label: 'Fade Out Down', value: 'Fade Out Down' },
    ],
  },
  {
    group: 'Scale',
    options: [
      { label: 'Scale Out Left', value: 'Scale Out Left' },
      { label: 'Scale Out Right', value: 'Scale Out Right' },
      { label: 'Scale Out Up', value: 'Scale Out Up' },
      { label: 'Scale Out Down', value: 'Scale Out Down' },
    ],
  },
  {
    group: 'Pop',
    options: [
      { label: 'Pop Out Left', value: 'Pop Out Left' },
      { label: 'Pop Out Right', value: 'Pop Out Right' },
      { label: 'Pop Out Up', value: 'Pop Out Up' },
      { label: 'Pop Out Down', value: 'Pop Out Down' },
    ],
  },
  {
    group: 'Wipe Reveal',
    options: [
      { label: 'Wipe Reveal Left', value: 'Wipe Reveal Left' },
      { label: 'Wipe Reveal Right', value: 'Wipe Reveal Right' },
      { label: 'Wipe Reveal Up', value: 'Wipe Reveal Up' },
      { label: 'Wipe Reveal Down', value: 'Wipe Reveal Down' },
    ],
  },
  {
    group: 'Mask Reveal',
    options: [
      { label: 'Mask Reveal Left', value: 'Mask Reveal Left' },
      { label: 'Mask Reveal Right', value: 'Mask Reveal Right' },
      { label: 'Mask Reveal Up', value: 'Mask Reveal Up' },
      { label: 'Mask Reveal Down', value: 'Mask Reveal Down' },
    ],
  },
  {
    group: 'Bounce',
    options: [
      { label: 'Bounce Out Left', value: 'Bounce Out Left' },
      { label: 'Bounce Out Right', value: 'Bounce Out Right' },
      { label: 'Bounce Out Up', value: 'Bounce Out Up' },
      { label: 'Bounce Out Down', value: 'Bounce Out Down' },
    ],
  },
  {
    group: 'Spin',
    options: [
      { label: 'Spin Out Left', value: 'Spin Out Left' },
      { label: 'Spin Out Right', value: 'Spin Out Right' },
      { label: 'Spin Out Up', value: 'Spin Out Up' },
      { label: 'Spin Out Down', value: 'Spin Out Down' },
    ],
  },
];

const normalizeInAnimation = (val?: string): string => {
  if (!val) return 'Fly In Left';
  const k = val.toLowerCase().replace(/[\s_-]+/g, ' ').trim();
  if (k === 'fly left' || k === 'fly in left') return 'Fly In Left';
  if (k === 'fly right' || k === 'fly in right') return 'Fly In Right';
  if (k === 'fly top' || k === 'fly in up') return 'Fly In Up';
  if (k === 'fly bottom' || k === 'fly in down') return 'Fly In Down';
  if (k === 'scale up' || k === 'scale in up') return 'Scale In Up';
  if (k === 'elastic pop' || k === 'pop in up') return 'Pop In Up';
  if (k === 'fade') return 'Fade In Left';
  return val;
};

const normalizeOutAnimation = (val?: string): string => {
  if (!val) return 'Fly Out Left';
  const k = val.toLowerCase().replace(/[\s_-]+/g, ' ').trim();
  if (k === 'fly left' || k === 'fly out left') return 'Fly Out Left';
  if (k === 'fly right' || k === 'fly out right') return 'Fly Out Right';
  if (k === 'fly top' || k === 'fly out up') return 'Fly Out Up';
  if (k === 'fly bottom' || k === 'fly out down') return 'Fly Out Down';
  if (k === 'scale up' || k === 'scale out up') return 'Scale Out Up';
  if (k === 'elastic pop' || k === 'pop out up') return 'Pop Out Up';
  if (k === 'fade') return 'Fade Out Left';
  return val;
};

export const DesignerCanvas: React.FC<DesignerCanvasProps> = ({
  currentGraphic: sourceGraphic,
  onUpdateGraphic,
  presets,
  onSelectPreset,
  onCreateNewGraphic,
  onDuplicateGraphic,
  onDeletePreset,
  onAddToRundown,
  onNavigateToPlayout,
  programs = [],
  activeProgramId,
  onSelectProgram,
  onOpenProgramManager,
  onSaveWorkspaceNow,
  onImportWorkspace,
  onExitWorkspace,
  activeWorkspaceName = 'Default Studio',
}) => {
  const [dragPreview, setDragPreview] = useState<GraphicItem | null>(null);
  const currentGraphic = dragPreview?.id === sourceGraphic.id ? dragPreview : sourceGraphic;
  const [workspaceSavedFlash, setWorkspaceSavedFlash] = useState<boolean>(false);

  const handleSaveWorkspaceClick = () => {
    if (onSaveWorkspaceNow) {
      onSaveWorkspaceNow();
      setWorkspaceSavedFlash(true);
      setTimeout(() => setWorkspaceSavedFlash(false), 2200);
    }
  };

  // Layer Selection & Tools
  const graphicLayers = Array.isArray(currentGraphic?.layers) ? currentGraphic.layers : [];
  const [selectedLayerId, setSelectedLayerId] = useState<string>(
    graphicLayers[0]?.id || ''
  );
  const [selectedLayerIds, setSelectedLayerIds] = useState<string[]>(() =>
    graphicLayers[0]?.id ? [graphicLayers[0].id] : []
  );

  // Mouse marquee rubber-band selection state
  const [rubberBand, setRubberBand] = useState<{
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
  } | null>(null);
  const isRubberBandingRef = useRef<boolean>(false);
  const rubberBandStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const rubberBandPointerRef = useRef<{ clientX: number; clientY: number } | null>(null);
  const rubberBandFrameRef = useRef<number | null>(null);

  const selectSingleLayer = useCallback((id: string) => {
    setSelectedLayerIds(id ? [id] : []);
    setSelectedLayerId(id || '');
  }, []);

  const toggleLayerMultiSelect = useCallback((id: string) => {
    if (!id) return;
    setSelectedLayerIds((prev) => {
      if (prev.includes(id)) {
        const next = prev.filter((item) => item !== id);
        setSelectedLayerId(next[next.length - 1] || '');
        return next;
      } else {
        const next = [...prev, id];
        setSelectedLayerId(id);
        return next;
      }
    });
  }, []);

  const selectAllLayers = useCallback(() => {
    const allIds = graphicLayers.map((l) => l.id);
    setSelectedLayerIds(allIds);
    setSelectedLayerId(allIds[0] || '');
  }, [graphicLayers]);

  const clearLayerSelection = useCallback(() => {
    setSelectedLayerIds([]);
    setSelectedLayerId('');
  }, []);
  const [designerProgramFilter, setDesignerProgramFilter] = useState<string>('all');
  const [activeTool, setActiveTool] = useState<EditorTool>('select');
  const [activeTab, setActiveTab] = useState<'properties' | 'animation' | 'styles'>('properties');
  
  // Transform & Snapping Options
  const [snapToGrid, setSnapToGrid] = useState<boolean>(true);
  const [gridSize, setGridSize] = useState<number>(16);
  const [aspectLock, setAspectLock] = useState<boolean>(false);
  const [showSafeGuides, setShowSafeGuides] = useState<boolean>(true);
  
  // Viewport Zoom & Pan
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [showTransformMenu, setShowTransformMenu] = useState<boolean>(false);
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pendingPanRef = useRef<{ x: number; y: number } | null>(null);
  const panFrameRef = useRef<number | null>(null);

  // Undo / Redo History Stack
  const [history, setHistory] = useState<GraphicItem[]>([currentGraphic]);
  const [historyIdx, setHistoryIdx] = useState<number>(0);

  // Active Drag / Resize State
  const [dragSession, setDragSession] = useState<DragSession | null>(null);
  const dragPreviewRef = useRef<GraphicItem | null>(null);
  const dragPreviewFrameRef = useRef<number | null>(null);
  
  // Save Graphic Modal & Name Option State
  const [isSaveNameModalOpen, setIsSaveNameModalOpen] = useState<boolean>(false);
  const [saveGraphicNameInput, setSaveGraphicNameInput] = useState<string>('');
  const [saveGraphicTargetProgramId, setSaveGraphicTargetProgramId] = useState<string>('');
  const [saveGraphicCategory, setSaveGraphicCategory] = useState<GraphicType>(
    currentGraphic?.category || 'lower_third'
  );
  const [saveAsNewTemplateCopy, setSaveAsNewTemplateCopy] = useState<boolean>(false);
  const [saveToast, setSaveToast] = useState<{
    open: boolean;
    progName: string;
    graphicName?: string;
    categoryLabel?: string;
  }>({
    open: false,
    progName: '',
    graphicName: '',
    categoryLabel: '',
  });

  const [showLayersMobile, setShowLayersMobile] = useState<boolean>(false);
  const [showPropertiesMobile, setShowPropertiesMobile] = useState<boolean>(false);
  const [uploadedFonts, setUploadedFonts] = useState<UploadedFont[]>(() => {
    try {
      const saved = localStorage.getItem('studio_uploaded_fonts_v1');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed.filter((font) => font?.id && font?.family && font?.dataUrl) : [];
    } catch {
      return [];
    }
  });

  // Slideshow Generator Modal State
  const [isSlideshowGeneratorOpen, setIsSlideshowGeneratorOpen] = useState<boolean>(false);
  const [editingSlideshowLayer, setEditingSlideshowLayer] = useState<CanvasLayer | null>(null);

  // Refs & DOM Nodes
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<BroadcastRenderer | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const currentGraphicRef = useRef(currentGraphic);
  currentGraphicRef.current = currentGraphic;
  const queueDragPreview = useCallback((updated: GraphicItem) => {
    currentGraphicRef.current = updated;
    dragPreviewRef.current = updated;
    if (dragPreviewFrameRef.current !== null) return;
    dragPreviewFrameRef.current = requestAnimationFrame(() => {
      dragPreviewFrameRef.current = null;
      setDragPreview(dragPreviewRef.current);
    });
  }, []);
  useEffect(
    () => () => {
      if (dragPreviewFrameRef.current !== null) cancelAnimationFrame(dragPreviewFrameRef.current);
      if (panFrameRef.current !== null) cancelAnimationFrame(panFrameRef.current);
    },
    []
  );
  const showSafeGuidesRef = useRef(showSafeGuides);
  showSafeGuidesRef.current = showSafeGuides;
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({ width: 1280, height: 720 });

  const selectedLayer = graphicLayers.find((l) => l.id === selectedLayerId);

  const safeGraphicAnimation: AnimationStoryboard = {
    inAnimation: currentGraphic?.animation?.inAnimation || 'fly_left',
    inDuration: currentGraphic?.animation?.inDuration ?? 0.6,
    inDelay: currentGraphic?.animation?.inDelay ?? 0,
    inEase: currentGraphic?.animation?.inEase || 'power2.out',
    loopAnimation: currentGraphic?.animation?.loopAnimation || 'none',
    loopSpeed: currentGraphic?.animation?.loopSpeed ?? 1,
    dataChangeAnimation: currentGraphic?.animation?.dataChangeAnimation || 'flash_highlight',
    dataChangeDuration: currentGraphic?.animation?.dataChangeDuration ?? 0.35,
    outAnimation: currentGraphic?.animation?.outAnimation || 'fly_left',
    outDuration: currentGraphic?.animation?.outDuration ?? 0.45,
    outEase: currentGraphic?.animation?.outEase || 'power2.inOut',
    autoOutDuration: currentGraphic?.animation?.autoOutDuration ?? 0,
  };

  const safeLayerAnimation: LayerAnimationConfig = {
    enabled: Boolean(selectedLayer?.animation?.enabled),
    inAnimation: selectedLayer?.animation?.inAnimation || 'fly_left',
    inDuration: selectedLayer?.animation?.inDuration ?? 0.5,
    inDelay: selectedLayer?.animation?.inDelay ?? 0,
    inEase: selectedLayer?.animation?.inEase || 'power2.out',
    outAnimation: selectedLayer?.animation?.outAnimation || 'fly_left',
    outDuration: selectedLayer?.animation?.outDuration ?? 0.4,
    outDelay: selectedLayer?.animation?.outDelay ?? 0,
    outEase: selectedLayer?.animation?.outEase || 'power2.in',
    loop: selectedLayer?.animation?.loop || 'none',
    loopSpeed: selectedLayer?.animation?.loopSpeed ?? 1,
    loopIntensity: selectedLayer?.animation?.loopIntensity ?? 1,
    loopDelay: selectedLayer?.animation?.loopDelay ?? 0,
    loopDuration: selectedLayer?.animation?.loopDuration ?? 0,
  };

  // Ensure active selection stays valid if layers change
  useEffect(() => {
    if (graphicLayers.length === 0) {
      setSelectedLayerIds([]);
      setSelectedLayerId('');
      return;
    }
    setSelectedLayerIds((prev) => {
      const valid = prev.filter((id) => graphicLayers.some((l) => l.id === id));
      if (valid.length === 0 && graphicLayers[0]?.id) {
        setSelectedLayerId(graphicLayers[0].id);
        return [graphicLayers[0].id];
      }
      if (!valid.includes(selectedLayerId)) {
        setSelectedLayerId(valid[valid.length - 1] || '');
      }
      return valid;
    });
  }, [currentGraphic?.id, graphicLayers, selectedLayerId]);

  // Push state to Undo History
  const commitToHistory = useCallback((newGraphic: GraphicItem) => {
    setHistory((prev) => {
      const upToCurrent = prev.slice(0, historyIdx + 1);
      return [...upToCurrent, newGraphic];
    });
    setHistoryIdx((prev) => prev + 1);
    onUpdateGraphic(newGraphic);
  }, [historyIdx, onUpdateGraphic]);

  const updateLayerBinding = (
    graphic: GraphicItem,
    layers: CanvasLayer[],
    previousLayer: CanvasLayer | undefined,
    updatedLayer: CanvasLayer | undefined,
    updateTextValue = false
  ): GraphicItem => {
    const dataBindings = { ...(graphic.dataBindings || {}) };
    const previousKey = previousLayer?.dataFieldKey;
    const nextKey = updatedLayer?.dataFieldKey;

    if (previousKey && previousKey !== nextKey && !layers.some((layer) => layer.dataFieldKey === previousKey)) {
      delete dataBindings[previousKey];
    }
    if (nextKey && (updateTextValue || (previousKey !== nextKey && dataBindings[nextKey] === undefined))) {
      dataBindings[nextKey] = updatedLayer?.text || '';
    }

    return { ...graphic, dataBindings, layers };
  };

  // Reset history stack when active graphic changes
  useEffect(() => {
    if (currentGraphic) {
      setHistory([currentGraphic]);
      setHistoryIdx(0);
    }
  }, [currentGraphic?.id]);

  const handleUndo = useCallback(() => {
    if (historyIdx > 0) {
      const newIdx = historyIdx - 1;
      setHistoryIdx(newIdx);
      onUpdateGraphic(history[newIdx]);
    }
  }, [historyIdx, history, onUpdateGraphic]);

  const handleRedo = useCallback(() => {
    if (historyIdx < history.length - 1) {
      const newIdx = historyIdx + 1;
      setHistoryIdx(newIdx);
      onUpdateGraphic(history[newIdx]);
    }
  }, [historyIdx, history, onUpdateGraphic]);

  // Global Designer Keyboard Shortcuts (Undo, Redo, Duplicate, Delete)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        if (selectedLayerId) handleDuplicateLayer(selectedLayerId);
      } else if (e.key === 'Delete') {
        if (selectedLayerId) {
          e.preventDefault();
          handleDeleteLayer(selectedLayerId);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, handleRedo, selectedLayerId]);

  // Keep 16:9 stage sized accurately within the viewport container
  useEffect(() => {
    const updateStageSize = () => {
      if (!viewportRef.current) return;
      const rect = viewportRef.current.getBoundingClientRect();
      const padding = 12;
      const maxW = Math.max(320, rect.width - padding);
      const maxH = Math.max(180, rect.height - padding);

      let w = maxW;
      let h = (w * 9) / 16;
      if (h > maxH) {
        h = maxH;
        w = (h * 16) / 9;
      }
      setStageSize({ width: Math.round(w), height: Math.round(h) });
    };

    updateStageSize();
    const observer = new ResizeObserver(updateStageSize);
    if (viewportRef.current) observer.observe(viewportRef.current);
    return () => observer.disconnect();
  }, []);

  // Initialize Canvas Renderer Loop
  useEffect(() => {
    if (!canvasRef.current) return;
    const renderer = new BroadcastRenderer(canvasRef.current);
    rendererRef.current = renderer;

    let animId: number;
    let renderedGraphicId = '';
    const loop = () => {
      const graphic = currentGraphicRef.current;
      if (graphic.id !== renderedGraphicId) {
        renderer.setTransform(graphic.id, {
          x: 0,
          y: 0,
          scale: 1,
          opacity: 1,
          rotation: 0,
        });
        renderedGraphicId = graphic.id;
      }
      renderer.renderFrame(
        [
          {
            graphic,
            data: graphic.dataBindings,
            onAir: true,
          },
        ],
        {
          resolution: '1080p60',
          width: 1920,
          height: 1080,
          fps: 60,
          backgroundMode: 'checkerboard',
          showSafeAreas: showSafeGuidesRef.current,
          safeAreaMargin: 80,
          gpuOutputOnline: true,
          decklinkOnline: false,
        }
      );
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      renderer.destroy();
      rendererRef.current = null;
    };
  }, []);

  // Open Save Graphic Modal to name the graphic, select program, and select template category
  const handleSaveGraphicClick = () => {
    setSaveGraphicNameInput(currentGraphic.name || 'New Custom Graphic');
    setSaveGraphicTargetProgramId(
      currentGraphic.programId || activeProgramId || (programs[0]?.id ?? '')
    );
    setSaveGraphicCategory(currentGraphic.category || 'lower_third');
    setSaveAsNewTemplateCopy(false);
    setIsSaveNameModalOpen(true);
  };

  const handleExportTemplate = () => {
    const payload = {
      format: 'graphics-studio-template',
      version: '1.0',
      exportedAt: new Date().toISOString(),
      template: currentGraphic,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const safeName = currentGraphic.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeName || 'broadcast-template'}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirmSaveGraphic = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const finalName = saveGraphicNameInput.trim() || currentGraphic.name || 'Custom Graphic';
    const targetProgId =
      saveGraphicTargetProgramId || currentGraphic.programId || activeProgramId || (programs[0]?.id ?? '');
    const targetCategory: GraphicType = saveGraphicCategory || currentGraphic.category || 'lower_third';
    const prog = programs.find((p) => p.id === targetProgId);
    const progName = prog ? prog.name : 'Program';
    const categoryLabel = targetCategory.replace(/_/g, ' ').toUpperCase();

    const finalId = saveAsNewTemplateCopy
      ? `custom_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`
      : currentGraphic.id;

    const existingTags = Array.isArray(currentGraphic.tags) ? currentGraphic.tags : [];
    const mergedTags = Array.from(
      new Set([
        ...existingTags,
        prog ? prog.name : 'Custom',
        categoryLabel,
        'Saved Template',
      ])
    );

    const updated: GraphicItem = {
      ...currentGraphic,
      id: finalId,
      name: finalName,
      category: targetCategory,
      programId: targetProgId || undefined,
      tags: mergedTags,
      isCustom: true,
      updatedAt: Date.now(),
    };

    onUpdateGraphic(updated);
    if (targetProgId && onSelectProgram) {
      onSelectProgram(targetProgId);
    }

    setIsSaveNameModalOpen(false);
    setSaveToast({ open: true, progName, graphicName: finalName, categoryLabel });
    setTimeout(
      () => setSaveToast({ open: false, progName: '', graphicName: '', categoryLabel: '' }),
      4500
    );
  };

  // Dedicated button handler to toggle text between uppercase and lowercase
  const handleToggleTextCase = () => {
    if (!selectedLayer) return;
    const isCurrentlyUpper =
      selectedLayer.textTransform === 'uppercase' ||
      (selectedLayer.text &&
        selectedLayer.text === selectedLayer.text.toUpperCase() &&
        selectedLayer.text !== selectedLayer.text.toLowerCase());

    const nextTransform = isCurrentlyUpper ? 'lowercase' : 'uppercase';
    const currentText = selectedLayer.text || '';
    const nextText = isCurrentlyUpper ? currentText.toLowerCase() : currentText.toUpperCase();

    updateSelectedLayer(
      {
        textTransform: nextTransform,
        text: nextText,
      },
      true
    );
  };

  const handleSetTextCasing = (casing: 'uppercase' | 'lowercase' | 'none') => {
    if (!selectedLayer) return;
    const currentText = selectedLayer.text || '';
    let nextText = currentText;
    if (casing === 'uppercase') nextText = currentText.toUpperCase();
    if (casing === 'lowercase') nextText = currentText.toLowerCase();

    updateSelectedLayer(
      {
        textTransform: casing,
        text: nextText,
      },
      true
    );
  };

  // Preview animations via GSAP pipeline
  const handlePreviewAnimation = () => {
    if (!rendererRef.current) return;
    const transform = rendererRef.current.getTransform(currentGraphic.id);
    animationPipeline.takeIn(
      currentGraphic.id,
      transform,
      safeGraphicAnimation
    );
  };

  const handlePreviewTakeOut = () => {
    if (!rendererRef.current) return;
    const transform = rendererRef.current.getTransform(currentGraphic.id);
    animationPipeline.takeOut(currentGraphic.id, transform, safeGraphicAnimation);
  };

  // Optical width calculation for responsive red ticker badge with padding matching renderEngine
  const computeResponsiveBadgeWidth = (text: string, fontSize = 28): number => {
    const scrollLayer = currentGraphic?.layers?.find(
      (l) => l.type === 'ticker_text' || l.id === 'layer_ticker_headline' || l.dataFieldKey === 'headline'
    );
    const effectiveSize = scrollLayer?.fontSize || fontSize;
    const clean = (text || 'BREAKING').toUpperCase();
    let approxW = 0;
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      if (ch === ' ' || ch === 'I' || ch === 'l' || ch === '1' || ch === '!') {
        approxW += effectiveSize * 0.4;
      } else if (ch === 'W' || ch === 'M') {
        approxW += effectiveSize * 1.05;
      } else {
        approxW += effectiveSize * 0.72;
      }
    }
    const letterSpacing = clean.length > 1 ? (clean.length - 1) * 1 : 0;
    const padX = Math.max(32, Math.round(effectiveSize * 1.2));
    const minWidth = Math.max(150, Math.round(effectiveSize * 4.5));
    return Math.max(minWidth, Math.round(approxW * 1.1 + letterSpacing + padX * 2));
  };

  // Directly update any specific layer by its unique ID (e.g. instant visibility or lock toggles from layers list)
  const updateLayerById = (layerId: string, updates: Partial<CanvasLayer>, recordHistory = true) => {
    const currentList = Array.isArray(currentGraphic?.layers) ? currentGraphic.layers : [];
    const previousLayer = currentList.find((layer) => layer.id === layerId);
    const updatedLayers = currentList.map((layer) => {
      if (layer.id === layerId) {
        return { ...layer, ...updates };
      }
      return layer;
    });
    const updated = updateLayerBinding(
      currentGraphic,
      updatedLayers,
      previousLayer,
      updatedLayers.find((layer) => layer.id === layerId),
      updates.text !== undefined
    );
    if (recordHistory) {
      commitToHistory(updated);
    } else {
      onUpdateGraphic(updated);
    }
  };

  // Update specific property on selected layer
  const updateSelectedLayer = (updates: Partial<CanvasLayer>, recordHistory = false) => {
    if (!selectedLayerId) return;
    const currentList = Array.isArray(currentGraphic?.layers) ? currentGraphic.layers : [];

    // If updating the ticker badge text, dynamically resize the red background badge
    // and reposition the headline crawl so everything stays responsive, seamless and maximises ends
    if ((selectedLayerId === 'layer_ticker_badge_text' || selectedLayer?.dataFieldKey === 'breakingLabel') && updates.text !== undefined) {
      const newWidth = computeResponsiveBadgeWidth(updates.text);
      const newCrawlX = 45 + newWidth + 6;
      const clockBarrier = currentList.find(
        (l) => l.visible && (l.id === 'layer_ticker_separator_line' || l.id === 'layer_ticker_time_bg' || l.id === 'layer_ticker_time')
      );
      const clockX = clockBarrier ? clockBarrier.x : 1630;
      const newCrawlWidth = Math.max(80, (clockX - 4) - newCrawlX);

      const updatedLayers = currentList.map((layer) => {
        if (layer.id === selectedLayerId) {
          return { ...layer, ...updates };
        }
        if (layer.id === 'layer_ticker_badge') {
          return { ...layer, width: newWidth };
        }
        if (layer.id === 'layer_ticker_headline' || layer.type === 'ticker_text') {
          return { ...layer, x: newCrawlX, width: newCrawlWidth };
        }
        return layer;
      });
      const updated = updateLayerBinding(
        {
          ...currentGraphic,
          dataBindings: { ...currentGraphic.dataBindings, breakingLabel: updates.text },
        },
        updatedLayers,
        selectedLayer,
        updatedLayers.find((layer) => layer.id === selectedLayerId),
        true
      );
      if (recordHistory) {
        commitToHistory(updated);
      } else {
        onUpdateGraphic(updated);
      }
      return;
    }

    const updatedLayers = currentList.map((layer) => {
      if (layer.id === selectedLayerId) {
        return { ...layer, ...updates };
      }
      return layer;
    });
    const updated = updateLayerBinding(
      currentGraphic,
      updatedLayers,
      selectedLayer,
      updatedLayers.find((layer) => layer.id === selectedLayerId),
      updates.text !== undefined
    );
    if (recordHistory) {
      commitToHistory(updated);
    } else {
      onUpdateGraphic(updated);
    }
  };

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceImageInputRef = useRef<HTMLInputElement | null>(null);
  const videoFileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceVideoFileInputRef = useRef<HTMLInputElement | null>(null);
  const fontFileInputRef = useRef<HTMLInputElement | null>(null);
  const tickerSeparatorInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    uploadedFonts.forEach((font) => {
      if (document.fonts.check(`16px "${font.family}"`)) return;
      const fontFace = new FontFace(font.family, `url(${font.dataUrl})`);
      fontFace.load().then((loaded) => document.fonts.add(loaded)).catch(() => {});
    });
    try {
      localStorage.setItem('studio_uploaded_fonts_v1', JSON.stringify(uploadedFonts));
    } catch {
      // Font files remain in the current session if browser storage is full.
    }
  }, [uploadedFonts]);

  const handleFontFileSelected = (file?: File) => {
    if (!file) return;
    if (!/\.(woff2?|ttf|otf)$/i.test(file.name)) {
      window.alert('Choose a WOFF2, WOFF, TTF, or OTF font file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      window.alert('Font uploads are limited to 10 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[^a-z0-9]+/gi, ' ').trim();
      const family = `Studio ${baseName || 'Uploaded Font'}`;
      const id = `uploaded_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const font = new FontFace(family, `url(${dataUrl})`);
      font.load()
        .then((loaded) => {
          document.fonts.add(loaded);
          setUploadedFonts((previous) => [...previous, { id, name: baseName || file.name, family, dataUrl }]);
        })
        .catch(() => window.alert('This font could not be loaded by the browser.'));
    };
    reader.onerror = () => window.alert('Could not read the selected font file.');
    reader.readAsDataURL(file);
  };

  const handleVideoFileSelected = (file: File, isReplace = false) => {
    const supportedTypes = ['video/mp4', 'video/quicktime', 'video/webm', 'video/x-msvideo', 'video/x-matroska', 'video/ogg'];
    const supportedExtension = /\.(mp4|m4v|mov|webm|avi|mkv|ogv)$/i.test(file.name);
    if (!supportedTypes.includes(file.type) && !supportedExtension) {
      window.alert('Choose an MP4, MOV, WebM, AVI, MKV, or OGV video file.');
      return;
    }
    if (file.size > 30 * 1024 * 1024) {
      window.alert('Video uploads are limited to 30 MB so the graphic can be saved with your workspace.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const videoUrl = String(reader.result || '');
      if (!videoUrl) return;
      const videoName = file.name.replace(/\.[^/.]+$/, '');

      if (isReplace && selectedLayerId) {
        updateSelectedLayer({ type: 'video', videoUrl, videoName, videoFit: selectedLayer?.videoFit || 'cover', videoLoop: true }, true);
        return;
      }

      const layers = Array.isArray(currentGraphic?.layers) ? currentGraphic.layers : [];
      const layerId = `video_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const nextLayer: CanvasLayer = {
        id: layerId,
        name: `Video: ${videoName.substring(0, 24)}`,
        type: 'video',
        x: 0,
        y: 0,
        width: 1920,
        height: 1080,
        opacity: 1,
        zIndex: layers.reduce((lowest, layer) => Math.min(lowest, layer.zIndex), 1) - 1,
        visible: true,
        locked: false,
        videoUrl,
        videoName,
        videoFit: 'cover',
        videoLoop: true,
      };
      commitToHistory({ ...currentGraphic, layers: [...layers, nextLayer] });
      setSelectedLayerId(layerId);
      setSelectedLayerIds([layerId]);
      setActiveTool('select');
    };
    reader.onerror = () => window.alert('Could not read the selected video file.');
    reader.readAsDataURL(file);
  };

  const handleTickerSeparatorSelected = (file: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (dataUrl && selectedLayerId) {
        updateSelectedLayer({ separatorImage: dataUrl }, true);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleImageFileSelected = (file: File, isReplace = false) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (!dataUrl) return;

      if (isReplace && selectedLayerId) {
        updateSelectedLayer({ imageUrl: dataUrl, type: 'image' }, true);
        return;
      }

      const img = new Image();
      img.onload = () => {
        const currentList = Array.isArray(currentGraphic?.layers) ? currentGraphic.layers : [];
        const maxZ = currentList.reduce((max, l) => Math.max(max, l.zIndex), 0);
        const newId = 'layer_' + Math.random().toString(36).substring(2, 9);
        
        // Maintain exact native dimensions of the uploaded image (capped only if larger than 1080p canvas)
        let w = img.naturalWidth || img.width || 320;
        let h = img.naturalHeight || img.height || 240;
        if (w > 1920 || h > 1080) {
          const ratio = Math.min(1920 / w, 1080 / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }

        const newLayer: CanvasLayer = {
          id: newId,
          name: `Image: ${file.name.replace(/\.[^/.]+$/, '').substring(0, 16)}`,
          type: 'image',
          x: 400,
          y: 400,
          width: w,
          height: h,
          opacity: 1,
          zIndex: maxZ + 1,
          visible: true,
          locked: false,
          rotation: 0,
          backgroundColor: 'transparent',
          imageUrl: dataUrl,
          borderRadius: 4,
        };

        const nextGraphic = {
          ...currentGraphic,
          layers: [...currentList, newLayer],
        };
        commitToHistory(nextGraphic);
        setSelectedLayerId(newId);
        setActiveTool('select');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  // Add new layer to current graphic
  const handleAddLayer = (type: LayerShapeType) => {
    const newId = 'layer_' + Math.random().toString(36).substring(2, 9);
    const currentList = Array.isArray(currentGraphic?.layers) ? currentGraphic.layers : [];
    const maxZ = currentList.reduce((max, l) => Math.max(max, l.zIndex), 0);

    let defaultWidth = 400;
    let defaultHeight = 80;
    let defaultText = 'Broadcast Headline';
    let defaultBg = '#1e293b';
    let borderRadius = 8;

    if (type === 'text') {
      defaultWidth = 500;
      defaultHeight = 60;
      defaultText = 'Broadcast Lower Third Text';
      defaultBg = 'transparent';
    } else if (type === 'rectangle') {
      defaultWidth = 600;
      defaultHeight = 90;
      defaultBg = '#0f172a';
    } else if (type === 'badge') {
      defaultWidth = 200;
      defaultHeight = 44;
      defaultBg = '#dc2626';
      borderRadius = 22;
    } else if (type === 'qr') {
      defaultWidth = 180;
      defaultHeight = 180;
      defaultBg = '#ffffff';
    } else if (type === 'image') {
      defaultWidth = 320;
      defaultHeight = 240;
      defaultBg = 'transparent';
    } else if (type === 'slideshow') {
      defaultWidth = 1320;
      defaultHeight = 720;
      defaultBg = '#070b14';
      borderRadius = 8;
    } else if (type === 'ticker_text') {
      defaultWidth = 1400;
      defaultHeight = 60;
      defaultText = 'BREAKING NEWS: Global markets surge after landmark trade accord // Weather forecast predicts clear skies // Sports highlights at top of the hour';
      defaultBg = '#0b1020';
      borderRadius = 4;
    }

    const newLayer: CanvasLayer = {
      id: newId,
      name: `New ${type.toUpperCase()}`,
      type,
      x: 300,
      y: 400,
      width: defaultWidth,
      height: defaultHeight,
      opacity: 1,
      zIndex: maxZ + 1,
      visible: true,
      locked: false,
      rotation: 0,
      backgroundColor: defaultBg,
      textColor: '#ffffff',
      fontSize: type === 'text' ? 32 : type === 'ticker_text' ? 24 : 20,
      fontFamily: "'Plus Jakarta Sans', 'Inter', 'Segoe UI', sans-serif",
      fontWeight: type === 'ticker_text' ? '500' : type === 'badge' ? '800' : '700',
      text: type === 'text' || type === 'ticker_text' ? defaultText : undefined,
      qrPayload: type === 'qr' ? 'https://broadcast.studio' : undefined,
      imageUrl: type === 'image' ? 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80' : undefined,
      slides: type === 'slideshow' ? [
        {
          id: 'slide_1',
          url: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1600&auto=format&fit=crop&q=80',
          title: 'GLOBAL SUMMIT',
          caption: 'Deliberations on international climate and economic development',
        },
        {
          id: 'slide_2',
          url: 'https://images.unsplash.com/photo-1517048676732-d65bc937f952?w=1600&auto=format&fit=crop&q=80',
          title: 'DELEGATE SESSION',
          caption: 'Ministers negotiate collaborative energy and digital infrastructure agreements',
        },
      ] : undefined,
      slideshowTransition: type === 'slideshow' ? 'crossfade' : undefined,
      slideDuration: type === 'slideshow' ? 5 : undefined,
      transitionDuration: type === 'slideshow' ? 0.8 : undefined,
      fitMode: type === 'slideshow' ? 'cover' : undefined,
      showCaptions: type === 'slideshow' ? true : undefined,
      separatorImage: type === 'ticker_text' ? '/ticker-separator.svg' : undefined,
      dataFieldKey: type === 'ticker_text' ? 'ticker' : undefined,
      borderRadius: borderRadius,
    };

    const nextGraphic = {
      ...currentGraphic,
      layers: [...currentList, newLayer],
    };
    commitToHistory(nextGraphic);
    setSelectedLayerId(newId);
    setActiveTool('select');
  };

  // Add Complete News Pop-Up Ticker (Flipper with Breaking Badge and Live Clock)
  const handleAddPopTicker = () => {
    const currentList = Array.isArray(currentGraphic?.layers) ? currentGraphic.layers : [];
    let maxZ = currentList.reduce((max, l) => Math.max(max, l.zIndex), 0);
    const baseId = `pop_ticker_${Date.now()}`;
    const liveTime = formatComputerTime();

    const bgLayer: CanvasLayer = {
      id: `${baseId}_bg`,
      name: 'Pop Ticker Background',
      type: 'rectangle',
      x: 0,
      y: 990,
      width: 1920,
      height: 90,
      opacity: 0.98,
      zIndex: maxZ + 1,
      visible: true,
      backgroundColor: '#0a0f1d',
      borderColor: '#1e293b',
      borderWidth: 2,
    };

    const badgeLayer: CanvasLayer = {
      id: `${baseId}_badge`,
      name: 'Breaking Badge',
      type: 'badge',
      x: 0,
      y: 990,
      width: 240,
      height: 90,
      opacity: 1,
      zIndex: maxZ + 2,
      visible: true,
      text: 'BREAKING NEWS',
      dataFieldKey: 'breakingLabel',
      backgroundColor: '#dc2626',
      textColor: '#ffffff',
      fontSize: 20,
      fontWeight: '900',
      fontFamily: "'Plus Jakarta Sans', 'Inter', 'Segoe UI', sans-serif",
      borderRadius: 0,
    };

    const textLayer: CanvasLayer = {
      id: `${baseId}_text`,
      name: 'Flip Story Stream',
      type: 'ticker_text',
      x: 250,
      y: 990,
      width: 1470,
      height: 90,
      opacity: 1,
      zIndex: maxZ + 3,
      visible: true,
      text: 'Cabinet emergency session concludes with major energy policy announcement // International monetary summit agrees on inflation stabilization framework // Global technology index surges 2.4% following quarterly corporate earnings rally // Major international airport resumes normal flight operations',
      dataFieldKey: 'tickerStories',
      fontFamily: "'Plus Jakarta Sans', 'Inter', 'Segoe UI', sans-serif",
      fontSize: 26,
      fontWeight: '500',
      textColor: '#f8fafc',
    };

    const clockLayer: CanvasLayer = {
      id: `${baseId}_clock`,
      name: 'Pop Ticker Clock',
      type: 'badge',
      x: 1730,
      y: 990,
      width: 190,
      height: 90,
      opacity: 1,
      zIndex: maxZ + 4,
      visible: true,
      text: liveTime,
      dataFieldKey: 'clockTime',
      backgroundColor: '#0d1527',
      textColor: '#38bdf8',
      fontSize: 22,
      fontWeight: '900',
      fontFamily: "'Plus Jakarta Sans', 'Inter', 'Segoe UI', sans-serif",
      borderRadius: 0,
      borderColor: '#1e293b',
      borderWidth: 1,
    };

    const nextGraphic = {
      ...currentGraphic,
      category: (currentGraphic.category === 'custom' || currentGraphic.category === 'lower_third') ? 'ticker_flipper' as any : currentGraphic.category,
      dataBindings: {
        ...currentGraphic.dataBindings,
        tickerMode: 'flipper',
        breakingLabel: currentGraphic.dataBindings?.breakingLabel || 'BREAKING NEWS',
        clockTime: liveTime,
        cycleDuration: '5.5',
        showCounter: 'false',
        tickerStories: textLayer.text || '',
      },
      layers: [...currentList, bgLayer, badgeLayer, textLayer, clockLayer],
    };

    commitToHistory(nextGraphic);
    setSelectedLayerId(textLayer.id);
  };

  // Duplicate Selected Layer(s)
  const handleDuplicateLayer = (layerIdToDup?: string) => {
    const currentList = Array.isArray(currentGraphic?.layers) ? currentGraphic.layers : [];
    const idsToDup = layerIdToDup
      ? (selectedLayerIds.includes(layerIdToDup) ? selectedLayerIds : [layerIdToDup])
      : (selectedLayerIds.length > 0 ? selectedLayerIds : (selectedLayerId ? [selectedLayerId] : []));

    if (idsToDup.length === 0) return;
    let maxZ = currentList.reduce((max, l) => Math.max(max, l.zIndex), 0);
    const newLayers: CanvasLayer[] = [];
    const newIds: string[] = [];

    idsToDup.forEach((id) => {
      const source = currentList.find((l) => l.id === id);
      if (!source) return;
      const newId = 'layer_' + Math.random().toString(36).substring(2, 9);
      maxZ += 1;
      newIds.push(newId);
      newLayers.push({
        ...JSON.parse(JSON.stringify(source)),
        id: newId,
        name: `${source.name} Copy`,
        x: source.x + 30,
        y: source.y + 30,
        zIndex: maxZ,
      });
    });

    const next = {
      ...currentGraphic,
      layers: [...currentList, ...newLayers],
    };
    commitToHistory(next);
    setSelectedLayerIds(newIds);
    setSelectedLayerId(newIds[newIds.length - 1] || '');
  };

  // Delete layer(s)
  const handleDeleteLayer = (idToDel?: string) => {
    const currentList = Array.isArray(currentGraphic?.layers) ? currentGraphic.layers : [];
    const idsToDelete = idToDel
      ? (selectedLayerIds.includes(idToDel) ? selectedLayerIds : [idToDel])
      : (selectedLayerIds.length > 0 ? selectedLayerIds : (selectedLayerId ? [selectedLayerId] : []));

    if (idsToDelete.length === 0) return;
    const filtered = currentList.filter((l) => !idsToDelete.includes(l.id));
    filtered.forEach((l, idx) => {
      l.zIndex = idx + 1;
    });
    const dataBindings = { ...(currentGraphic.dataBindings || {}) };
    const remainingBindingKeys = new Set(filtered.map((layer) => layer.dataFieldKey).filter(Boolean));
    currentList
      .filter((layer) => idsToDelete.includes(layer.id))
      .map((layer) => layer.dataFieldKey)
      .filter((key): key is string => Boolean(key))
      .forEach((key) => {
        if (!remainingBindingKeys.has(key)) delete dataBindings[key];
      });
    const next = { ...currentGraphic, dataBindings, layers: filtered };
    commitToHistory(next);
    const newActiveId = filtered[0]?.id || '';
    setSelectedLayerIds(newActiveId ? [newActiveId] : []);
    setSelectedLayerId(newActiveId);
  };

  // Reorder layer Z-index
  const handleMoveLayerZ = (id: string, direction: 'up' | 'down' | 'front' | 'back') => {
    const currentList = Array.isArray(currentGraphic?.layers) ? currentGraphic.layers : [];
    const index = currentList.findIndex((l) => l.id === id);
    if (index < 0) return;
    const newLayers = [...currentList];
    const target = newLayers[index];

    if (direction === 'up' && index < newLayers.length - 1) {
      newLayers[index] = newLayers[index + 1];
      newLayers[index + 1] = target;
    } else if (direction === 'down' && index > 0) {
      newLayers[index] = newLayers[index - 1];
      newLayers[index - 1] = target;
    } else if (direction === 'front') {
      newLayers.splice(index, 1);
      newLayers.push(target);
    } else if (direction === 'back') {
      newLayers.splice(index, 1);
      newLayers.unshift(target);
    }

    // Normalize zIndexes
    newLayers.forEach((l, idx) => {
      l.zIndex = idx + 1;
    });

    commitToHistory({ ...currentGraphic, layers: newLayers });
  };

  // Alignments (Photoshop alignment bar for single or multiple layers)
  const handleAlign = (type: 'left' | 'center-h' | 'right' | 'top' | 'center-v' | 'bottom') => {
    if (selectedLayerIds.length > 1) {
      const selectedLayers = graphicLayers.filter((l) => selectedLayerIds.includes(l.id));
      if (selectedLayers.length === 0) return;

      let targetCoord = 0;
      if (type === 'left') {
        targetCoord = Math.min(...selectedLayers.map((l) => l.x));
      } else if (type === 'right') {
        targetCoord = Math.max(...selectedLayers.map((l) => l.x + l.width));
      } else if (type === 'top') {
        targetCoord = Math.min(...selectedLayers.map((l) => l.y));
      } else if (type === 'bottom') {
        targetCoord = Math.max(...selectedLayers.map((l) => l.y + l.height));
      } else if (type === 'center-h') {
        const minX = Math.min(...selectedLayers.map((l) => l.x));
        const maxX = Math.max(...selectedLayers.map((l) => l.x + l.width));
        targetCoord = (minX + maxX) / 2;
      } else if (type === 'center-v') {
        const minY = Math.min(...selectedLayers.map((l) => l.y));
        const maxY = Math.max(...selectedLayers.map((l) => l.y + l.height));
        targetCoord = (minY + maxY) / 2;
      }

      const updatedLayers = graphicLayers.map((l) => {
        if (!selectedLayerIds.includes(l.id) || l.locked) return l;
        switch (type) {
          case 'left':
            return { ...l, x: targetCoord };
          case 'right':
            return { ...l, x: targetCoord - l.width };
          case 'center-h':
            return { ...l, x: Math.round(targetCoord - l.width / 2) };
          case 'top':
            return { ...l, y: targetCoord };
          case 'bottom':
            return { ...l, y: targetCoord - l.height };
          case 'center-v':
            return { ...l, y: Math.round(targetCoord - l.height / 2) };
          default:
            return l;
        }
      });

      const nextGraphic = { ...currentGraphic, layers: updatedLayers };
      commitToHistory(nextGraphic);
      return;
    }

    if (!selectedLayer) return;
    let newX = selectedLayer.x;
    let newY = selectedLayer.y;

    switch (type) {
      case 'left':
        newX = showSafeGuides ? 96 : 0;
        break;
      case 'center-h':
        newX = Math.round((1920 - selectedLayer.width) / 2);
        break;
      case 'right':
        newX = showSafeGuides ? 1920 - 96 - selectedLayer.width : 1920 - selectedLayer.width;
        break;
      case 'top':
        newY = showSafeGuides ? 54 : 0;
        break;
      case 'center-v':
        newY = Math.round((1080 - selectedLayer.height) / 2);
        break;
      case 'bottom':
        newY = showSafeGuides ? 1080 - 54 - selectedLayer.height : 1080 - selectedLayer.height;
        break;
    }

    updateSelectedLayer({ x: newX, y: newY }, true);
  };

  // Distribute spacing evenly between selected layers
  const handleDistribute = (direction: 'horizontal' | 'vertical') => {
    const selectedLayers = graphicLayers.filter((l) => selectedLayerIds.includes(l.id));
    if (selectedLayers.length < 2) return;

    if (direction === 'horizontal') {
      const sorted = [...selectedLayers].sort((a, b) => a.x - b.x);
      const minX = sorted[0].x;
      const maxX = sorted[sorted.length - 1].x;
      const totalSpacing = maxX - minX;
      const step = sorted.length > 1 ? totalSpacing / (sorted.length - 1) : 0;

      const updatedLayers = graphicLayers.map((l) => {
        const idx = sorted.findIndex((s) => s.id === l.id);
        if (idx !== -1 && !l.locked) {
          return { ...l, x: Math.round(minX + idx * step) };
        }
        return l;
      });
      commitToHistory({ ...currentGraphic, layers: updatedLayers });
    } else {
      const sorted = [...selectedLayers].sort((a, b) => a.y - b.y);
      const minY = sorted[0].y;
      const maxY = sorted[sorted.length - 1].y;
      const totalSpacing = maxY - minY;
      const step = sorted.length > 1 ? totalSpacing / (sorted.length - 1) : 0;

      const updatedLayers = graphicLayers.map((l) => {
        const idx = sorted.findIndex((s) => s.id === l.id);
        if (idx !== -1 && !l.locked) {
          return { ...l, y: Math.round(minY + idx * step) };
        }
        return l;
      });
      commitToHistory({ ...currentGraphic, layers: updatedLayers });
    }
  };

  const fitToScreen = () => {
    setZoomLevel(1);
    setPanOffset({ x: 0, y: 0 });
  };

  const getUnlockedSelection = () => {
    const selectedIds = selectedLayerIds.length > 0 ? selectedLayerIds : selectedLayer ? [selectedLayer.id] : [];
    return graphicLayers.filter((layer) => selectedIds.includes(layer.id) && !layer.locked);
  };

  const centerSelectionOnCanvas = () => {
    const selection = getUnlockedSelection();
    if (selection.length === 0) return;
    const minX = Math.min(...selection.map((layer) => layer.x));
    const maxX = Math.max(...selection.map((layer) => layer.x + layer.width));
    const minY = Math.min(...selection.map((layer) => layer.y));
    const maxY = Math.max(...selection.map((layer) => layer.y + layer.height));
    const deltaX = Math.round(960 - (minX + maxX) / 2);
    const deltaY = Math.round(540 - (minY + maxY) / 2);
    const selectedIds = new Set(selection.map((layer) => layer.id));
    const layers = graphicLayers.map((layer) =>
      selectedIds.has(layer.id) ? { ...layer, x: layer.x + deltaX, y: layer.y + deltaY } : layer
    );
    commitToHistory({ ...currentGraphic, layers });
  };

  const zoomToSelection = () => {
    const selection = getUnlockedSelection();
    if (selection.length === 0) return;
    const minX = Math.min(...selection.map((layer) => layer.x));
    const maxX = Math.max(...selection.map((layer) => layer.x + layer.width));
    const minY = Math.min(...selection.map((layer) => layer.y));
    const maxY = Math.max(...selection.map((layer) => layer.y + layer.height));
    const boundsWidth = Math.max(1, maxX - minX);
    const boundsHeight = Math.max(1, maxY - minY);
    const zoom = Math.min(3, Math.max(0.2, Math.min(0.8 * 1920 / boundsWidth, 0.8 * 1080 / boundsHeight)));
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    setZoomLevel(zoom);
    setPanOffset({
      x: -((centerX - 960) * stageSize.width) / 1920,
      y: -((centerY - 540) * stageSize.height) / 1080,
    });
  };

  const rotateSelectionBy = (degrees: number) => {
    const selection = getUnlockedSelection();
    if (selection.length === 0) return;
    const minX = Math.min(...selection.map((layer) => layer.x));
    const maxX = Math.max(...selection.map((layer) => layer.x + layer.width));
    const minY = Math.min(...selection.map((layer) => layer.y));
    const maxY = Math.max(...selection.map((layer) => layer.y + layer.height));
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    const radians = (degrees * Math.PI) / 180;
    const selectedIds = new Set(selection.map((layer) => layer.id));
    const layers = graphicLayers.map((layer) => {
      if (!selectedIds.has(layer.id)) return layer;
      const layerCenterX = layer.x + layer.width / 2 - centerX;
      const layerCenterY = layer.y + layer.height / 2 - centerY;
      const rotatedCenterX = centerX + layerCenterX * Math.cos(radians) - layerCenterY * Math.sin(radians);
      const rotatedCenterY = centerY + layerCenterX * Math.sin(radians) + layerCenterY * Math.cos(radians);
      return {
        ...layer,
        x: Math.round(rotatedCenterX - layer.width / 2),
        y: Math.round(rotatedCenterY - layer.height / 2),
        rotation: (((layer.rotation || 0) + degrees) % 360 + 360) % 360,
      };
    });
    commitToHistory({ ...currentGraphic, layers });
  };

  // Flip artwork around the selected group center, preserving relative arrangement.
  const handleFlip = (axis: 'horizontal' | 'vertical') => {
    const selection = getUnlockedSelection();
    if (selection.length === 0) return;
    const minX = Math.min(...selection.map((layer) => layer.x));
    const maxX = Math.max(...selection.map((layer) => layer.x + layer.width));
    const minY = Math.min(...selection.map((layer) => layer.y));
    const maxY = Math.max(...selection.map((layer) => layer.y + layer.height));
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    const selectedIds = new Set(selection.map((layer) => layer.id));
    const layers = graphicLayers.map((layer) => {
      if (!selectedIds.has(layer.id)) return layer;
      const updates: Partial<CanvasLayer> = axis === 'horizontal'
        ? { x: Math.round(2 * centerX - layer.x - layer.width), flipX: !layer.flipX }
        : { y: Math.round(2 * centerY - layer.y - layer.height), flipY: !layer.flipY };
      return { ...layer, ...updates };
    });
    commitToHistory({ ...currentGraphic, layers });
  };

  // Toggle lock for selected layer(s)
  const handleToggleLock = () => {
    if (selectedLayerIds.length > 1) {
      const anyUnlocked = graphicLayers.some((l) => selectedLayerIds.includes(l.id) && !l.locked);
      const updatedLayers = graphicLayers.map((l) =>
        selectedLayerIds.includes(l.id) ? { ...l, locked: anyUnlocked } : l
      );
      commitToHistory({ ...currentGraphic, layers: updatedLayers });
    } else if (selectedLayer) {
      updateSelectedLayer({ locked: !selectedLayer.locked }, true);
    }
  };

  // Convert Client viewport mouse position to 1920x1080 Canvas Coordinates
  const getCanvasCoords = useCallback((clientX: number, clientY: number): { x: number; y: number } => {
    if (!stageRef.current) return { x: 0, y: 0 };
    const rect = stageRef.current.getBoundingClientRect();
    const scaleFactorX = 1920 / rect.width;
    const scaleFactorY = 1080 / rect.height;
    const x = (clientX - rect.left) * scaleFactorX;
    const y = (clientY - rect.top) * scaleFactorY;
    return { x, y };
  }, []);

  // Handle Drag/Transform Initialization on Mouse Down
  const startTransformDrag = (e: React.MouseEvent, handle: ResizeHandle) => {
    e.stopPropagation();
    e.preventDefault();
    if (!selectedLayer || selectedLayer.locked) return;

    const { x, y } = getCanvasCoords(e.clientX, e.clientY);
    const initialAspect = selectedLayer.width / Math.max(1, selectedLayer.height);
    const cx = selectedLayer.x + selectedLayer.width / 2;
    const cy = selectedLayer.y + selectedLayer.height / 2;

    const multiSnapshots =
      selectedLayerIds.length > 1 && handle === 'move'
        ? graphicLayers
            .filter((l) => selectedLayerIds.includes(l.id) && !l.locked)
            .map((l) => ({ id: l.id, x: l.x, y: l.y }))
        : undefined;

    setDragSession({
      type: handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startCanvasX: x,
      startCanvasY: y,
      layerSnapshot: {
        x: selectedLayer.x,
        y: selectedLayer.y,
        width: selectedLayer.width,
        height: selectedLayer.height,
        rotation: selectedLayer.rotation || 0,
      },
      multiSnapshots,
      aspectRatio: initialAspect,
      centerX: cx,
      centerY: cy,
    });
  };

  // Global mousemove and mouseup listeners for seamless drag handling & rubber-band selection
  useEffect(() => {
    const renderRubberBand = () => {
      const pointer = rubberBandPointerRef.current;
      if (!pointer) return;
      rubberBandPointerRef.current = null;
      const { x, y } = getCanvasCoords(pointer.clientX, pointer.clientY);
      setRubberBand({
        startX: rubberBandStartRef.current.x,
        startY: rubberBandStartRef.current.y,
        currentX: x,
        currentY: y,
      });

      const minX = Math.min(rubberBandStartRef.current.x, x);
      const maxX = Math.max(rubberBandStartRef.current.x, x);
      const minY = Math.min(rubberBandStartRef.current.y, y);
      const maxY = Math.max(rubberBandStartRef.current.y, y);
      const hitIds = graphicLayers
        .filter((layer) => {
          if (!layer.visible || layer.locked) return false;
          const right = layer.x + layer.width;
          const bottom = layer.y + layer.height;
          return !(layer.x > maxX || right < minX || layer.y > maxY || bottom < minY);
        })
        .map((layer) => layer.id);

      setSelectedLayerIds((previous) =>
        previous.length === hitIds.length && previous.every((id, index) => id === hitIds[index])
          ? previous
          : hitIds
      );
      if (hitIds.length > 0) setSelectedLayerId(hitIds[hitIds.length - 1]);
    };

    const handleWindowMouseMove = (e: MouseEvent) => {
      if (isPanning) {
        pendingPanRef.current = {
          x: e.clientX - panStartRef.current.x,
          y: e.clientY - panStartRef.current.y,
        };
        if (panFrameRef.current === null) {
          panFrameRef.current = requestAnimationFrame(() => {
            panFrameRef.current = null;
            if (pendingPanRef.current) setPanOffset(pendingPanRef.current);
          });
        }
        return;
      }

      // Handle Marquee Rubber-Band Drag Selection
      if (isRubberBandingRef.current) {
        rubberBandPointerRef.current = { clientX: e.clientX, clientY: e.clientY };
        if (rubberBandFrameRef.current === null) {
          rubberBandFrameRef.current = requestAnimationFrame(() => {
            rubberBandFrameRef.current = null;
            renderRubberBand();
          });
        }
        return;
      }

      if (!dragSession || !selectedLayerId) return;

      const { x: curCanvasX, y: curCanvasY } = getCanvasCoords(e.clientX, e.clientY);
      const dx = curCanvasX - dragSession.startCanvasX;
      const dy = curCanvasY - dragSession.startCanvasY;
      const snap = snapToGrid;
      const grid = gridSize;

      // Simultaneous dragging for multiple selected layers
      if (dragSession.type === 'move' && dragSession.multiSnapshots && dragSession.multiSnapshots.length > 1) {
        let deltaX = dx;
        let deltaY = dy;
        if (snap) {
          deltaX = Math.round(deltaX / grid) * grid;
          deltaY = Math.round(deltaY / grid) * grid;
        }

        const latestGraphic = currentGraphicRef.current;
        const snapshotById = new Map(dragSession.multiSnapshots.map((snapshot) => [snapshot.id, snapshot]));
        const newLayers = latestGraphic.layers.map((l) => {
          const snapItem = snapshotById.get(l.id);
          if (snapItem) {
            return {
              ...l,
              x: Math.round(snapItem.x + deltaX),
              y: Math.round(snapItem.y + deltaY),
            };
          }
          return l;
        });

        queueDragPreview({ ...latestGraphic, layers: newLayers });
        return;
      }

      const init = dragSession.layerSnapshot;

      let newX = init.x;
      let newY = init.y;
      let newW = init.width;
      let newH = init.height;
      let newRot = init.rotation;

      const isRectangle = selectedLayer?.type === 'rectangle' || selectedLayer?.type === 'badge';
      // When a rectangle is chosen, allow width and height extension freely without aspect lock (unless Shift is held)
      const maintainAspect = isRectangle ? Boolean(e.shiftKey) : Boolean(aspectLock || e.shiftKey);

      switch (dragSession.type) {
        case 'move': {
          newX = init.x + dx;
          newY = init.y + dy;
          if (snap) {
            newX = Math.round(newX / grid) * grid;
            newY = Math.round(newY / grid) * grid;
          }
          break;
        }
        case 'e': {
          newW = Math.max(5, init.width + dx);
          if (snap) newW = Math.round(newW / grid) * grid;
          break;
        }
        case 'w': {
          const delta = Math.min(init.width - 5, dx);
          newX = init.x + delta;
          newW = Math.max(5, init.width - delta);
          if (snap) {
            newX = Math.round(newX / grid) * grid;
            newW = Math.round(newW / grid) * grid;
          }
          break;
        }
        case 's': {
          newH = Math.max(5, init.height + dy);
          if (snap) newH = Math.round(newH / grid) * grid;
          break;
        }
        case 'n': {
          const delta = Math.min(init.height - 5, dy);
          newY = init.y + delta;
          newH = Math.max(5, init.height - delta);
          if (snap) {
            newY = Math.round(newY / grid) * grid;
            newH = Math.round(newH / grid) * grid;
          }
          break;
        }
        case 'se': {
          if (maintainAspect) {
            const scale = Math.max(0.05, (init.width + dx) / init.width);
            newW = Math.max(5, Math.round(init.width * scale));
            newH = Math.max(5, Math.round(init.height * scale));
          } else {
            newW = Math.max(5, init.width + dx);
            newH = Math.max(5, init.height + dy);
          }
          if (snap) {
            newW = Math.round(newW / grid) * grid;
            newH = Math.round(newH / grid) * grid;
          }
          break;
        }
        case 'sw': {
          if (maintainAspect) {
            const scale = Math.max(0.05, (init.width - dx) / init.width);
            newW = Math.max(5, Math.round(init.width * scale));
            newH = Math.max(5, Math.round(init.height * scale));
            newX = init.x + (init.width - newW);
          } else {
            const delta = Math.min(init.width - 5, dx);
            newX = init.x + delta;
            newW = Math.max(5, init.width - delta);
            newH = Math.max(5, init.height + dy);
          }
          if (snap) {
            newX = Math.round(newX / grid) * grid;
            newW = Math.round(newW / grid) * grid;
            newH = Math.round(newH / grid) * grid;
          }
          break;
        }
        case 'ne': {
          if (maintainAspect) {
            const scale = Math.max(0.05, (init.width + dx) / init.width);
            newW = Math.max(5, Math.round(init.width * scale));
            newH = Math.max(5, Math.round(init.height * scale));
            newY = init.y + (init.height - newH);
          } else {
            newW = Math.max(5, init.width + dx);
            const delta = Math.min(init.height - 5, dy);
            newY = init.y + delta;
            newH = Math.max(5, init.height - delta);
          }
          if (snap) {
            newW = Math.round(newW / grid) * grid;
            newH = Math.round(newH / grid) * grid;
            newY = Math.round(newY / grid) * grid;
          }
          break;
        }
        case 'nw': {
          if (maintainAspect) {
            const scale = Math.max(0.05, (init.width - dx) / init.width);
            newW = Math.max(5, Math.round(init.width * scale));
            newH = Math.max(5, Math.round(init.height * scale));
            newX = init.x + (init.width - newW);
            newY = init.y + (init.height - newH);
          } else {
            const deltaX = Math.min(init.width - 5, dx);
            const deltaY = Math.min(init.height - 5, dy);
            newX = init.x + deltaX;
            newW = Math.max(5, init.width - deltaX);
            newY = init.y + deltaY;
            newH = Math.max(5, init.height - deltaY);
          }
          if (snap) {
            newX = Math.round(newX / grid) * grid;
            newW = Math.round(newW / grid) * grid;
            newY = Math.round(newY / grid) * grid;
            newH = Math.round(newH / grid) * grid;
          }
          break;
        }
        case 'rotate': {
          const angleNow = Math.atan2(curCanvasY - dragSession.centerY, curCanvasX - dragSession.centerX) * (180 / Math.PI);
          const angleStart = Math.atan2(dragSession.startCanvasY - dragSession.centerY, dragSession.startCanvasX - dragSession.centerX) * (180 / Math.PI);
          const angleDiff = angleNow - angleStart;
          newRot = Math.round((init.rotation + angleDiff) % 360);
          if (e.shiftKey) {
            newRot = Math.round(newRot / 15) * 15;
          }
          break;
        }
      }

      const latestGraphic = currentGraphicRef.current;
      queueDragPreview({
        ...latestGraphic,
        layers: latestGraphic.layers.map((layer) =>
          layer.id === selectedLayerId
            ? {
                ...layer,
                x: Math.round(newX),
                y: Math.round(newY),
                width: Math.round(newW),
                height: Math.round(newH),
                rotation: newRot,
              }
            : layer
        ),
      });
    };

    const handleWindowMouseUp = () => {
      if (isPanning) {
        setIsPanning(false);
        if (panFrameRef.current !== null) {
          cancelAnimationFrame(panFrameRef.current);
          panFrameRef.current = null;
        }
        if (pendingPanRef.current) {
          setPanOffset(pendingPanRef.current);
          pendingPanRef.current = null;
        }
      }
      if (isRubberBandingRef.current) {
        if (rubberBandFrameRef.current !== null) {
          cancelAnimationFrame(rubberBandFrameRef.current);
          rubberBandFrameRef.current = null;
        }
        renderRubberBand();
        isRubberBandingRef.current = false;
        setRubberBand(null);
      }
      if (dragSession) {
        setDragSession(null);
        if (dragPreviewFrameRef.current !== null) {
          cancelAnimationFrame(dragPreviewFrameRef.current);
          dragPreviewFrameRef.current = null;
        }
        const finalGraphic = dragPreviewRef.current || currentGraphicRef.current;
        dragPreviewRef.current = null;
        currentGraphicRef.current = finalGraphic;
        setDragPreview(null);
        commitToHistory(finalGraphic);
      }
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);
      if (rubberBandFrameRef.current !== null) cancelAnimationFrame(rubberBandFrameRef.current);
    };
  }, [dragSession, isPanning, getCanvasCoords, selectedLayerId, selectedLayerIds, snapToGrid, gridSize, aspectLock, updateSelectedLayer, commitToHistory, currentGraphic, graphicLayers, onUpdateGraphic]);

  // Canvas Click / Direct Layer Selection (Supports Mouse drag marquee, Right Click, and Ctrl + Click)
  const handleStageMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (activeTool === 'hand') {
      setIsPanning(true);
      panStartRef.current = {
        x: e.clientX - panOffset.x,
        y: e.clientY - panOffset.y,
      };
      return;
    }

    const { x: clickX, y: clickY } = getCanvasCoords(e.clientX, e.clientY);

    // If a tool like Text or Rect was selected, place layer at click position!
    if (activeTool === 'text') {
      handleAddLayer('text');
      return;
    } else if (activeTool === 'rect') {
      handleAddLayer('rectangle');
      return;
    } else if (activeTool === 'badge') {
      handleAddLayer('badge');
      return;
    } else if (activeTool === 'qr') {
      handleAddLayer('qr');
      return;
    }

    const isRightClick = e.button === 2;
    const isMultiModifier = Boolean(e.ctrlKey || e.metaKey || isRightClick);

    // Find clicked layer (top-most z-index first)
    const reversed = [...graphicLayers].sort((a, b) => b.zIndex - a.zIndex);
    const hit = reversed.find((l) => {
      if (!l.visible || l.locked) return false;
      return (
        clickX >= l.x &&
        clickX <= l.x + l.width &&
        clickY >= l.y &&
        clickY <= l.y + l.height
      );
    });

    if (isMultiModifier && hit) {
      if (isRightClick) {
        e.preventDefault();
      }
      e.stopPropagation();
      toggleLayerMultiSelect(hit.id);
      return;
    }

    if (hit) {
      if (selectedLayerIds.includes(hit.id) && selectedLayerIds.length > 1) {
        setSelectedLayerId(hit.id);
        startTransformDrag(e, 'move');
      } else {
        selectSingleLayer(hit.id);
        startTransformDrag(e, 'move');
      }
    } else {
      if (isRightClick) {
        e.preventDefault();
        return;
      }
      // Clicked on empty canvas: Start Rubber-Band Marquee Selection or clear
      if (!isMultiModifier && activeTool === 'select') {
        clearLayerSelection();
        rubberBandStartRef.current = { x: clickX, y: clickY };
        isRubberBandingRef.current = true;
        setRubberBand({
          startX: clickX,
          startY: clickY,
          currentX: clickX,
          currentY: clickY,
        });
      } else if (!isMultiModifier) {
        clearLayerSelection();
      }
    }
  };

  // Keyboard Shortcuts (Photoshop muscle memory + Multi-Layer Support)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }

      // Select All Layers (Ctrl+A / Cmd+A)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        selectAllLayers();
        return;
      }

      // Deselect All on Escape
      if (e.key === 'Escape') {
        e.preventDefault();
        clearLayerSelection();
        return;
      }

      // Undo / Redo
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }

      // Duplicate (Ctrl+D / Cmd+D)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        handleDuplicateLayer();
        return;
      }

      // Delete / Backspace
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedLayerIds.length > 0 || selectedLayerId) {
          e.preventDefault();
          handleDeleteLayer();
        }
        return;
      }

      // Arrow keys: Nudge layer(s)
      if (selectedLayerIds.length > 0) {
        const step = e.shiftKey ? 10 : 1;
        let dx = 0;
        let dy = 0;
        if (e.key === 'ArrowLeft') dx = -step;
        else if (e.key === 'ArrowRight') dx = step;
        else if (e.key === 'ArrowUp') dy = -step;
        else if (e.key === 'ArrowDown') dy = step;

        if (dx !== 0 || dy !== 0) {
          e.preventDefault();
          const nextLayers = graphicLayers.map((l) => {
            if (selectedLayerIds.includes(l.id) && !l.locked) {
              return { ...l, x: l.x + dx, y: l.y + dy };
            }
            return l;
          });
          commitToHistory({ ...currentGraphic, layers: nextLayers });
          return;
        }
      }

      // Tool Switching
      if (e.key.toLowerCase() === 'v') setActiveTool('select');
      if (e.key.toLowerCase() === 't') setActiveTool('text');
      if (e.key.toLowerCase() === 'u') setActiveTool('rect');
      if (e.key.toLowerCase() === 'h') setActiveTool('hand');
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedLayerId, selectedLayerIds, selectedLayer, historyIdx, history, graphicLayers, currentGraphic, selectAllLayers, clearLayerSelection, commitToHistory]);

  return (
    <div className="flex-1 flex flex-col h-full bg-[#080c15] text-slate-200 select-none overflow-hidden">
      {/* Hidden File Inputs for Layer Image Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            handleImageFileSelected(file, false);
            e.target.value = '';
          }
        }}
      />
      <input
        ref={replaceImageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            handleImageFileSelected(file, true);
            e.target.value = '';
          }
        }}
      />
      <input
        ref={videoFileInputRef}
        type="file"
        accept=".mp4,.m4v,.mov,.webm,.avi,.mkv,.ogv,video/mp4,video/quicktime,video/webm,video/x-msvideo,video/x-matroska,video/ogg"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleVideoFileSelected(file);
          e.target.value = '';
        }}
      />
      <input
        ref={fontFileInputRef}
        type="file"
        accept=".woff2,.woff,.ttf,.otf,font/woff2,font/woff,font/ttf,font/otf"
        className="hidden"
        onChange={(e) => {
          handleFontFileSelected(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={replaceVideoFileInputRef}
        type="file"
        accept=".mp4,.m4v,.mov,.webm,.avi,.mkv,.ogv,video/mp4,video/quicktime,video/webm,video/x-msvideo,video/x-matroska,video/ogg"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleVideoFileSelected(file, true);
          e.target.value = '';
        }}
      />
      <input
        ref={tickerSeparatorInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            handleTickerSeparatorSelected(file);
            e.target.value = '';
          }
        }}
      />

      {/* Top Application Bar: Photoshop Options & Control Header */}
      <div className="h-12 border-b border-[#1b253b] bg-[#0c1220] px-3 flex items-center justify-between gap-3 text-xs shrink-0">
        {/* Left: Undo / Redo, Snap to Grid & Safe Guides */}
        <div className="flex items-center gap-2">
          {onNavigateToPlayout && (
            <button
              onClick={onNavigateToPlayout}
              title="Return to Playout Rundown"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#131b2e] hover:bg-[#1a253f] text-slate-300 hover:text-white border border-slate-700/60 font-medium transition cursor-pointer text-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-indigo-400" />
              <span className="hidden sm:inline">Back to Playout</span>
            </button>
          )}

          <div className="flex items-center gap-1 bg-[#131b2e] p-1 rounded border border-slate-700/60">
            <button
              onClick={handleUndo}
              disabled={historyIdx <= 0}
              title="Undo (Ctrl+Z)"
              className="p-1 rounded hover:bg-slate-700 disabled:opacity-30 disabled:hover:bg-transparent text-slate-300 transition cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleRedo}
              disabled={historyIdx >= history.length - 1}
              title="Redo (Ctrl+Shift+Z)"
              className="p-1 rounded hover:bg-slate-700 disabled:opacity-30 disabled:hover:bg-transparent text-slate-300 transition cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Graphic Name with quick edit */}
        <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded bg-[#10182b] border border-slate-700/60 max-w-[200px] md:max-w-[240px]">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider shrink-0">Graphic:</span>
          <button
            type="button"
            id="btn-topbar-edit-name"
            onClick={handleSaveGraphicClick}
            className="text-xs text-white font-bold truncate hover:text-indigo-300 flex items-center gap-1 cursor-pointer"
            title="Click to rename graphic and save"
          >
            <span className="truncate">{currentGraphic.name || 'Custom Graphic'}</span>
            <Edit3 className="w-3 h-3 text-slate-400 shrink-0" />
          </button>
        </div>

        {/* TV Program Profile Assignment Bar */}
        {programs.length > 0 && (
          <div className="hidden md:flex items-center gap-1.5 bg-[#121b30] px-2.5 py-1 rounded-lg border border-[#1e2a47]">
            <Tv className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span className="text-[11px] font-semibold text-slate-400">Program:</span>
            <select
              value={currentGraphic.programId || ''}
              onChange={(e) => {
                const newProgId = e.target.value;
                const updated: GraphicItem = {
                  ...currentGraphic,
                  programId: newProgId || undefined,
                  isCustom: true,
                };
                onUpdateGraphic(updated);
                if (newProgId && onSelectProgram) {
                  onSelectProgram(newProgId);
                }
              }}
              className="bg-transparent text-xs text-white font-bold focus:outline-hidden cursor-pointer max-w-[150px] truncate"
              title="Assign this graphic to a TV Program Profile"
            >
              <option value="" className="bg-[#0b1120] text-slate-400">
                (No Program Assigned)
              </option>
              {programs.map((prog) => (
                <option key={prog.id} value={prog.id} className="bg-[#0b1120] text-white">
                  {prog.name}
                </option>
              ))}
            </select>
            {currentGraphic.programId && (
              (() => {
                const prog = programs.find((p) => p.id === currentGraphic.programId);
                if (!prog) return null;
                return (
                  <span
                    style={{ backgroundColor: prog.color }}
                    className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs"
                    title={`Assigned to: ${prog.name}`}
                  />
                );
              })()
            )}
            {onOpenProgramManager && (
              <button
                onClick={onOpenProgramManager}
                title="Manage TV Program Profiles"
                className="p-1 text-slate-400 hover:text-indigo-300 rounded hover:bg-slate-700/50 transition cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Center: Mobile View Switcher (Visible only on < lg screens) */}
        <div className="flex lg:hidden items-center bg-[#131b2e] p-0.5 rounded-lg border border-slate-700/60 text-[11px]">
          <button
            onClick={() => {
              setShowLayersMobile(true);
              setShowPropertiesMobile(false);
            }}
            className={`px-2 py-1 rounded-md font-medium transition cursor-pointer ${
              showLayersMobile ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
            }`}
          >
            Layers
          </button>
          <button
            onClick={() => {
              setShowLayersMobile(false);
              setShowPropertiesMobile(false);
            }}
            className={`px-2 py-1 rounded-md font-medium transition cursor-pointer ${
              !showLayersMobile && !showPropertiesMobile ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
            }`}
          >
            Canvas
          </button>
          <button
            onClick={() => {
              setShowPropertiesMobile(true);
              setShowLayersMobile(false);
            }}
            className={`px-2 py-1 rounded-md font-medium transition cursor-pointer ${
              showPropertiesMobile ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
            }`}
          >
            Inspector
          </button>
        </div>

        {/* Right: Snapping, Safe Areas & Zoom Controls */}
        <div className="flex items-center gap-2">
          {/* Zoom Level Select */}
          <div className="flex items-center gap-1 bg-[#131b2e] px-1.5 py-1 rounded border border-slate-700/60 text-slate-300">
            <button
              onClick={() => setZoomLevel((z) => Math.max(0.5, Math.round((z - 0.25) * 100) / 100))}
              className="hover:text-white cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono text-[11px] min-w-[36px] text-center">
              {Math.round(zoomLevel * 100)}%
            </span>
            <button
              onClick={() => setZoomLevel((z) => Math.min(2.5, Math.round((z + 0.25) * 100) / 100))}
              className="hover:text-white cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={fitToScreen}
              title="Fit the 16:9 canvas to the Designer viewport"
              className="ml-1 text-[10px] uppercase font-bold text-indigo-400 hover:text-indigo-300 cursor-pointer"
            >
              Fit
            </button>
          </div>

          <div className="relative">
            <button
              type="button"
              aria-expanded={showTransformMenu}
              onClick={() => setShowTransformMenu((open) => !open)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#131b2e] hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60 font-semibold transition cursor-pointer"
              title="View and selection transform actions"
            >
              <Move className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden sm:inline">Transform</span>
              <ChevronDown className={`w-3 h-3 transition-transform ${showTransformMenu ? 'rotate-180' : ''}`} />
            </button>
            {showTransformMenu && (
              <div className="absolute top-full right-0 mt-2 z-50 w-56 rounded-lg border border-slate-700 bg-[#0b1122] shadow-2xl p-1.5 space-y-1">
                <div className="px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-slate-500">View</div>
                {[
                  { label: 'Fit Canvas to Screen', action: fitToScreen, icon: Maximize2 },
                  { label: 'Actual Size (100%)', action: () => { setZoomLevel(1); setPanOffset({ x: 0, y: 0 }); }, icon: ZoomIn },
                  { label: 'Zoom to Selection', action: zoomToSelection, icon: Search, disabled: selectedLayerIds.length === 0 && !selectedLayer },
                ].map(({ label, action, icon: Icon, disabled }) => (
                  <button
                    key={label}
                    type="button"
                    disabled={disabled}
                    onClick={() => { action(); setShowTransformMenu(false); }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-left text-xs text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-40 disabled:hover:bg-transparent"
                  >
                    <Icon className="w-3.5 h-3.5 text-sky-400" />{label}
                  </button>
                ))}
                <div className="px-2 pt-2 pb-1 text-[9px] font-bold uppercase tracking-wider text-slate-500 border-t border-slate-800">Selection</div>
                {[
                  { label: 'Center on Canvas', action: centerSelectionOnCanvas, icon: AlignVerticalJustifyCenter, disabled: selectedLayerIds.length === 0 && !selectedLayer },
                  { label: 'Rotate 90° Clockwise', action: () => rotateSelectionBy(90), icon: RotateCw, disabled: selectedLayerIds.length === 0 && !selectedLayer },
                  { label: 'Rotate 90° Counterclockwise', action: () => rotateSelectionBy(-90), icon: RotateCw, disabled: selectedLayerIds.length === 0 && !selectedLayer },
                  { label: 'Flip Horizontal', action: () => handleFlip('horizontal'), icon: FlipHorizontal, disabled: selectedLayerIds.length === 0 && !selectedLayer },
                  { label: 'Flip Vertical', action: () => handleFlip('vertical'), icon: FlipVertical, disabled: selectedLayerIds.length === 0 && !selectedLayer },
                ].map(({ label, action, icon: Icon, disabled }) => (
                  <button
                    key={label}
                    type="button"
                    disabled={disabled}
                    onClick={() => { action(); setShowTransformMenu(false); }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-left text-xs text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-40 disabled:hover:bg-transparent"
                  >
                    <Icon className="w-3.5 h-3.5 text-cyan-400" />{label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="h-5 w-px bg-slate-700/50" />

          {/* Save Graphic Preset Button */}
          <button
            onClick={handleSaveGraphicClick}
            id="btn-designer-save-graphic"
            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md transition cursor-pointer flex items-center gap-1.5"
            title="Save this graphic with custom name to chosen program"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Save Graphic</span>
            <span className="sm:hidden">Graphic</span>
          </button>

          <button
            type="button"
            onClick={handleExportTemplate}
            id="btn-designer-export-template"
            className="px-3 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-600 text-white font-bold text-xs shadow-md transition cursor-pointer flex items-center gap-1.5"
            title="Download this graphic as a reusable template JSON for another installation"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Template</span>
          </button>

          {/* Prominent Save Entire Workspace (.json) Button */}
          {onSaveWorkspaceNow && (
            <button
              type="button"
              id="btn-designer-save-workspace"
              onClick={handleSaveWorkspaceClick}
              className={`px-3.5 py-1.5 rounded-lg font-bold text-xs shadow-md transition cursor-pointer flex items-center gap-1.5 select-none ${
                workspaceSavedFlash
                  ? 'bg-emerald-500 text-white ring-2 ring-emerald-400/50 shadow-emerald-500/40'
                  : 'bg-emerald-600 hover:bg-emerald-500 border border-emerald-500 text-white shadow-emerald-950/40'
              }`}
              title="Save and download the entire workspace as a JSON file (all designs, templates, rundown, programs, and settings) [Ctrl+S / Cmd+S]"
            >
              {workspaceSavedFlash ? (
                <>
                  <Check className="w-3.5 h-3.5 text-white animate-in zoom-in-75 duration-150" />
                  <span>Saved (.json)!</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5 text-emerald-100" />
                  <span>Save Workspace</span>
                  <span className="hidden md:inline text-[9px] font-mono bg-emerald-800/80 px-1 py-0.2 rounded text-emerald-100">
                    .JSON
                  </span>
                </>
              )}
            </button>
          )}

          {/* Upload Workspace (.json) Button */}
          {onImportWorkspace && (
            <button
              type="button"
              id="btn-designer-upload-workspace"
              onClick={onImportWorkspace}
              className="px-3 py-1.5 rounded-lg bg-sky-950/60 hover:bg-sky-900/80 border border-sky-600/60 hover:border-sky-400 text-sky-200 hover:text-white font-bold text-xs shadow-md transition cursor-pointer flex items-center gap-1.5 select-none"
              title="Upload a saved Workspace JSON file (.json) for reuse"
            >
              <Upload className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden sm:inline">Upload (.json)</span>
              <span className="sm:hidden">Upload</span>
            </button>
          )}

          {/* Exit Workspace Button */}
          {onExitWorkspace && (
            <button
              type="button"
              id="btn-designer-exit-workspace"
              onClick={onExitWorkspace}
              className="px-3 py-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/60 hover:border-rose-600 text-rose-200 hover:text-white font-bold text-xs shadow-md transition cursor-pointer flex items-center gap-1.5 select-none"
              title="Exit current workspace and return to Welcome Screen to switch or choose another workspace"
            >
              <LogOut className="w-3.5 h-3.5 text-rose-400" />
              <span className="hidden sm:inline">Exit Workspace</span>
              <span className="sm:hidden">Exit</span>
            </button>
          )}
        </div>
      </div>

      {/* TOP SECTION: Prominent Broadcast Canvas Stage on Top with ONLY Layers Beside It */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Panel: Layers Panel Beside the Canvas (compact & space-efficient) */}
        <div
          className={`${showLayersMobile ? 'flex w-full' : 'hidden'} lg:flex w-48 xl:w-52 2xl:w-56 border-r border-[#1b253b] flex-col h-full bg-[#0a0f1c] shrink-0 select-none`}
        >
          {/* Photoshop Layers Tree Header with Add Layer Provision */}
          <div className="p-1.5 border-b border-[#1b253b] bg-[#0d1424] flex items-center justify-between">
            <div className="flex items-center gap-1 text-[11px] font-bold text-slate-300 uppercase tracking-wider">
              <Layers className="w-3 h-3 text-indigo-400 shrink-0" />
              <span className="truncate">Layers</span>
              <span className="text-[9px] px-1 py-0.2 rounded-full bg-slate-800 text-slate-400">
                {graphicLayers.length}
              </span>
            </div>

            {/* Select All, Add Layer and Z-order buttons */}
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={selectAllLayers}
                title="Select All Layers (Ctrl+A)"
                className="px-1 py-0.5 rounded text-[9px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer transition"
              >
                All
              </button>

              {/* Add Layer Dropdown Selector */}
              <button
                type="button"
                onClick={() => handleAddLayer('text')}
                title="Add New Layer"
                className="p-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer transition"
              >
                <Plus className="w-3 h-3" />
              </button>

              {/* Z-order arrange buttons */}
              <button
                onClick={() => selectedLayerId && handleMoveLayerZ(selectedLayerId, 'up')}
                disabled={!selectedLayer}
                title="Bring Forward"
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white disabled:opacity-20 cursor-pointer"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                onClick={() => selectedLayerId && handleMoveLayerZ(selectedLayerId, 'down')}
                disabled={!selectedLayer}
                title="Send Backward"
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white disabled:opacity-20 cursor-pointer"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Multi-Selection Counter Banner when multiple layers are active */}
          {selectedLayerIds.length > 1 && (
            <div className="px-2 py-1 bg-indigo-950/80 border-b border-indigo-700/50 flex items-center justify-between text-[10px] text-indigo-200">
              <span className="font-semibold">{selectedLayerIds.length} layers selected</span>
              <button
                onClick={clearLayerSelection}
                className="text-indigo-400 hover:text-white underline cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}

          {/* Layer Items List (sorted by highest z-index on top like Photoshop) */}
          <div className="flex-1 overflow-y-auto p-1 space-y-1 custom-scrollbar">
            {[...graphicLayers]
              .sort((a, b) => b.zIndex - a.zIndex)
              .map((layer) => {
                const isSelected = selectedLayerIds.includes(layer.id);
                return (
                  <div
                    key={layer.id}
                    onClick={(e) => {
                      if (e.ctrlKey || e.metaKey || e.shiftKey) {
                        toggleLayerMultiSelect(layer.id);
                      } else {
                        selectSingleLayer(layer.id);
                      }
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      toggleLayerMultiSelect(layer.id);
                    }}
                    className={`flex items-center gap-1 p-1 rounded text-[11px] transition cursor-pointer border ${
                      isSelected
                        ? 'bg-indigo-600/30 border-indigo-500 text-white font-medium shadow'
                        : 'bg-[#0d1424]/40 hover:bg-[#131d33] border-transparent text-slate-300'
                    }`}
                  >
                    {/* Visibility Eyeball */}
                    <button
                      type="button"
                      id={`btn-layer-vis-${layer.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        updateLayerById(layer.id, { visible: !layer.visible }, true);
                      }}
                      className="p-0.5 cursor-pointer transition rounded hover:bg-slate-700/50"
                      title={layer.visible ? 'Visible (Click to Hide)' : 'Hidden (Click to Show)'}
                    >
                      {layer.visible ? (
                        <Eye className="w-3.5 h-3.5 text-indigo-400 hover:text-indigo-300" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5 text-rose-400 hover:text-rose-300" />
                      )}
                    </button>

                    {/* Lock Toggle */}
                    <button
                      type="button"
                      id={`btn-layer-lock-${layer.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        updateLayerById(layer.id, { locked: !layer.locked }, true);
                      }}
                      className="p-0.5 cursor-pointer transition rounded hover:bg-slate-700/50"
                      title={layer.locked ? 'Locked (Click to Unlock)' : 'Unlocked (Click to Lock)'}
                    >
                      {layer.locked ? (
                        <Lock className="w-3.5 h-3.5 text-amber-400" />
                      ) : (
                        <Unlock className="w-3.5 h-3.5 text-slate-500 opacity-60 hover:opacity-100" />
                      )}
                    </button>

                    {/* Layer Type Icon */}
                    <div className="text-slate-400">
                      {layer.type === 'text' && <Type className="w-3.5 h-3.5" />}
                      {layer.type === 'rectangle' && <Square className="w-3.5 h-3.5" />}
                      {layer.type === 'badge' && <Box className="w-3.5 h-3.5" />}
                      {layer.type === 'qr' && <QrCode className="w-3.5 h-3.5" />}
                      {layer.type === 'image' && <ImageIcon className="w-3.5 h-3.5" />}
                      {layer.type === 'video' && <Film className="w-3.5 h-3.5 text-emerald-400" />}
                      {layer.type === 'ticker_text' && <Tv className="w-3.5 h-3.5 text-amber-400" />}
                    </div>

                    {/* Layer Name */}
                    <span className="flex-1 truncate text-xs">{layer.name}</span>

                    {/* Skew Badge */}
                    {Boolean(layer.skewX || layer.skewY) && (
                      <span className="text-[8px] font-mono px-1 rounded bg-cyan-950/80 border border-cyan-700/60 text-cyan-300 font-bold" title={`Skew: X=${layer.skewX || 0}° Y=${layer.skewY || 0}°`}>
                        {layer.skewX || 0}°
                      </span>
                    )}

                    {/* Crop Badge */}
                    {layer.crop?.enabled && (
                      <span className="text-[8px] font-mono px-1 rounded bg-amber-950/80 border border-amber-600/70 text-amber-300 font-bold" title="Layer cropped">
                        CROP
                      </span>
                    )}

                    {/* Z-Index Badge */}
                    <span className="text-[10px] font-mono text-slate-500">
                      z{layer.zIndex}
                    </span>
                  </div>
                );
              })}
          </div>

          {/* Pinned Work Presets at bottom of left column */}
          <div className="border-t border-[#1b253b] bg-[#090e1a] p-2 space-y-1.5 shrink-0">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Work Presets
              </span>
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-950/80 border border-indigo-700/50 text-indigo-300 font-mono uppercase">
                {currentGraphic.category || 'GFX'}
              </span>
            </div>

            {/* Program Filter */}
            {programs.length > 0 && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="flex items-center gap-1 font-semibold">
                    <Tv className="w-3 h-3 text-indigo-400" />
                    <span>Show Filter:</span>
                  </span>
                  {onOpenProgramManager && (
                    <button
                      onClick={onOpenProgramManager}
                      className="text-[9px] text-indigo-400 hover:underline cursor-pointer"
                    >
                      + Manage
                    </button>
                  )}
                </div>
                <select
                  value={designerProgramFilter}
                  onChange={(e) => setDesignerProgramFilter(e.target.value)}
                  className="w-full bg-[#050811] border border-slate-700 text-slate-200 rounded px-1.5 py-1 text-[11px] focus:border-indigo-500 focus:outline-none cursor-pointer"
                >
                  <option value="all">All Programs ({presets.length})</option>
                  {programs.map((p) => {
                    const count = presets.filter((g) => g.programId === p.id).length;
                    return (
                      <option key={p.id} value={p.id}>
                        {p.name} ({count})
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            {(() => {
              const filteredPresets = presets.filter(
                (p) => designerProgramFilter === 'all' || p.programId === designerProgramFilter
              );
              return (
                <select
                  value={currentGraphic.id}
                  onChange={(e) => {
                    const found = presets.find((p) => p.id === e.target.value);
                    if (found) onSelectPreset(found);
                  }}
                  className="w-full bg-[#050811] border border-slate-700 text-white rounded px-2 py-1.5 text-xs focus:border-indigo-500 focus:outline-none cursor-pointer"
                >
                  {filteredPresets.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.isCustom ? '✨ ' : ''}{p.name}
                    </option>
                  ))}
                  {filteredPresets.length === 0 && (
                    <option value="" disabled>No graphics in this show</option>
                  )}
                </select>
              );
            })()}

            <div className="flex items-center gap-1.5">
              {onCreateNewGraphic && (
                <button
                  onClick={() => {
                    const progId = designerProgramFilter !== 'all' ? designerProgramFilter : (activeProgramId || currentGraphic.programId);
                    onCreateNewGraphic('lower_third', undefined, progId);
                  }}
                  title="New custom template in this program"
                  className="flex-1 py-1 px-2 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition shadow-xs"
                >
                  <Plus className="w-3 h-3" />
                  <span>New</span>
                </button>
              )}
              {onDuplicateGraphic && (
                <button
                  onClick={() => onDuplicateGraphic(currentGraphic)}
                  title="Duplicate current template"
                  className="py-1 px-2.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium flex items-center gap-1 cursor-pointer transition border border-slate-700"
                >
                  <Copy className="w-3 h-3" />
                  <span>Copy</span>
                </button>
              )}
            </div>
            {currentGraphic.isCustom && onDeletePreset && (
              <button
                onClick={() => onDeletePreset(currentGraphic.id)}
                title="Delete this custom preset"
                className="w-full py-1 text-[10px] text-rose-400 hover:text-rose-300 hover:bg-rose-950/30 rounded border border-rose-900/40 transition cursor-pointer"
              >
                Delete Custom Template
              </button>
            )}
          </div>
        </div>

        {/* CENTER COLUMN: Left-side Vertical Tools Strip + Scaled Interactive Broadcast Canvas Stage */}
        <div
          className={`${!showLayersMobile && !showPropertiesMobile ? 'flex' : 'hidden'} lg:flex flex-1 flex-row h-full min-w-0 min-h-0 overflow-hidden`}
        >
          {/* VERTICAL TOOLBAR: Left side of the canvas running top to bottom in rows across, fitting the height of canvas */}
          <div className="w-56 xl:w-60 border-r border-[#1b253b] bg-[#090d18] flex flex-col h-full shrink-0 select-none overflow-y-auto no-scrollbar p-2 space-y-2.5 z-10 shadow-lg text-slate-300">
            {/* Header: Title & Undo/Redo */}
            <div className="flex items-center justify-between px-1 pb-1 border-b border-[#1b253b]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Canvas Tools
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={handleUndo}
                  disabled={historyIdx <= 0}
                  title="Undo (Ctrl+Z)"
                  className="p-1 rounded bg-[#131b2e] hover:bg-slate-700 text-slate-300 hover:text-white disabled:opacity-25 cursor-pointer transition"
                >
                  <Undo2 className="w-3 h-3 text-sky-400" />
                </button>
                <button
                  onClick={handleRedo}
                  disabled={historyIdx >= history.length - 1}
                  title="Redo (Ctrl+Y)"
                  className="p-1 rounded bg-[#131b2e] hover:bg-slate-700 text-slate-300 hover:text-white disabled:opacity-25 cursor-pointer transition"
                >
                  <Redo2 className="w-3 h-3 text-sky-400" />
                </button>
              </div>
            </div>

            {/* 1. CREATION TOOLS (3 across per row) */}
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1 px-1 flex items-center justify-between">
                <span>Tools</span>
                <span className="text-[9px] text-slate-500 font-mono">3 across</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  onClick={() => setActiveTool('select')}
                  title="Select & Transform Tool (V)"
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded text-center transition cursor-pointer ${
                    activeTool === 'select'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-[#131b2e] text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <MousePointer className="w-3.5 h-3.5" />
                  <span className="text-[9px] font-medium truncate w-full">Select (V)</span>
                </button>

                <button
                  onClick={selectAllLayers}
                  title="Select All Layers (Ctrl+A)"
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded text-center transition cursor-pointer ${
                    selectedLayerIds.length === graphicLayers.length && graphicLayers.length > 0
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-[#131b2e] text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 text-indigo-400" />
                  <span className="text-[9px] font-medium truncate w-full">Select All</span>
                </button>

                <button
                  onClick={() => setActiveTool(activeTool === 'hand' ? 'select' : 'hand')}
                  title="Hand / Pan Viewport (H)"
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded text-center transition cursor-pointer ${
                    activeTool === 'hand'
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'bg-[#131b2e] text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Hand className="w-3.5 h-3.5" />
                  <span className="text-[9px] font-medium truncate w-full">Pan (H)</span>
                </button>

                <button
                  onClick={() => {
                    setActiveTool('text');
                    handleAddLayer('text');
                  }}
                  title="Horizontal Text Layer (T)"
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded text-center transition cursor-pointer ${
                    activeTool === 'text'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-[#131b2e] text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Type className="w-3.5 h-3.5 text-indigo-400" />
                  <span className="text-[9px] font-medium truncate w-full">Text (T)</span>
                </button>

                <button
                  onClick={() => {
                    setActiveTool('rect');
                    handleAddLayer('rectangle');
                  }}
                  title="Rectangle Shape Layer (U)"
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded text-center transition cursor-pointer ${
                    activeTool === 'rect'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-[#131b2e] text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Square className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="text-[9px] font-medium truncate w-full">Rect (U)</span>
                </button>

                <button
                  onClick={() => {
                    const currentList = Array.isArray(currentGraphic?.layers) ? currentGraphic.layers : [];
                    const maxZ = currentList.reduce((max, l) => Math.max(max, l.zIndex), 0);
                    const newId = `layer-${Date.now()}`;
                    const newCircleLayer: CanvasLayer = {
                      id: newId,
                      name: `Circle ${currentList.length + 1}`,
                      type: 'rectangle',
                      x: 200,
                      y: 200,
                      width: 140,
                      height: 140,
                      borderRadius: 9999,
                      backgroundColor: '#38bdf8',
                      opacity: 1,
                      zIndex: maxZ + 1,
                      visible: true,
                      locked: false,
                    };
                    commitToHistory({
                      ...currentGraphic,
                      layers: [...currentList, newCircleLayer],
                    });
                    setSelectedLayerId(newId);
                    setSelectedLayerIds([newId]);
                  }}
                  title="Circle / Ellipse Shape Layer (O)"
                  className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded text-center transition cursor-pointer bg-[#131b2e] text-slate-300 hover:text-white hover:bg-slate-800"
                >
                  <Circle className="w-3.5 h-3.5 text-sky-400" />
                  <span className="text-[9px] font-medium truncate w-full">Circle (O)</span>
                </button>

                <button
                  onClick={() => {
                    setActiveTool('badge');
                    handleAddLayer('badge');
                  }}
                  title="Rounded Badge / Pill Tool"
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded text-center transition cursor-pointer ${
                    activeTool === 'badge'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-[#131b2e] text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Box className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-[9px] font-medium truncate w-full">Badge</span>
                </button>

                <button
                  onClick={() => {
                    setActiveTool('qr');
                    handleAddLayer('qr');
                  }}
                  title="Dynamic QR Code Layer"
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded text-center transition cursor-pointer ${
                    activeTool === 'qr'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-[#131b2e] text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-[9px] font-medium truncate w-full">QR Code</span>
                </button>

                <button
                  onClick={() => {
                    setActiveTool('image');
                    fileInputRef.current?.click();
                  }}
                  title="Upload Image / Logo Layer"
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded text-center transition cursor-pointer ${
                    activeTool === 'image'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-[#131b2e] text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5 text-rose-400" />
                  <span className="text-[9px] font-medium truncate w-full">Image</span>
                </button>

                <button
                  onClick={() => videoFileInputRef.current?.click()}
                  title="Upload MP4, MOV, WebM, AVI, MKV, or OGV video as a full-frame layer"
                  className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded text-center transition cursor-pointer bg-[#131b2e] text-slate-300 hover:text-white hover:bg-slate-800"
                >
                  <Film className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-[9px] font-medium truncate w-full">Video</span>
                </button>

                {/* News Ticker Tools: Continuous Crawl and Pop Ticker */}
                <div className="grid grid-cols-2 gap-1.5 col-span-3">
                  <button
                    onClick={() => {
                      handleAddLayer('ticker_text');
                    }}
                    title="News Ticker Crawl (Continuous Crawling Marquee)"
                    className="flex items-center justify-center gap-1 py-1.5 px-1 rounded text-center transition cursor-pointer bg-[#131b2e] text-slate-300 hover:text-white hover:bg-slate-800 border border-amber-950/40"
                  >
                    <Tv className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="text-[9px] font-semibold truncate">Ticker Crawl</span>
                  </button>

                  <button
                    onClick={() => {
                      handleAddPopTicker();
                    }}
                    title="News Pop Ticker (Story-by-Story Vertical Pop Flipper with live clock on right)"
                    className="flex items-center justify-center gap-1 py-1.5 px-1 rounded text-center transition cursor-pointer bg-[#131b2e] text-slate-300 hover:text-white hover:bg-slate-800 border border-rose-950/40"
                  >
                    <Layers2 className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    <span className="text-[9px] font-semibold truncate">Pop Ticker</span>
                  </button>
                </div>

                {/* Image Slideshow Tool Button */}
                <button
                  onClick={() => {
                    setEditingSlideshowLayer(null);
                    setIsSlideshowGeneratorOpen(true);
                  }}
                  title="Generate Broadcast Image Slideshow with animations, timers & captions"
                  className="col-span-3 flex items-center justify-center gap-1.5 py-2 px-2 rounded text-center transition cursor-pointer bg-gradient-to-r from-indigo-950/90 to-purple-950/90 hover:from-indigo-900 hover:to-purple-900 text-indigo-200 hover:text-white border border-indigo-600/40 shadow-xs"
                >
                  <Film className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span className="text-[9px] font-bold tracking-wide uppercase truncate">Image Slideshow</span>
                </button>
              </div>
            </div>

            {/* 2. LAYER ACTIONS (3 across per row) */}
            <div className="pt-2 border-t border-[#1b253b]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1 px-1 flex items-center justify-between">
                <span>Actions</span>
                {selectedLayer && (
                  <span className="text-[9px] text-cyan-400 font-mono truncate max-w-[80px]">
                    {selectedLayer.name}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-1">
                {([['rotate','Rotate'],['rotate_reverse','Rotate ↺'],['swing','Swing'],['pulse','Pulse'],['float','Float'],['bounce','Bounce'],['crawl_left','Crawl ←'],['crawl_right','Crawl →'],['none','Stop']] as [LayerLoopType, string][]).map(([loop, label]) => (
                  <button
                    key={loop}
                    onClick={() => selectedLayer && updateSelectedLayer({ animation: { ...safeLayerAnimation, loop } }, true)}
                    disabled={!selectedLayer}
                    title={loop === 'none' ? 'Stop continuous motion' : `Continuous ${label}`}
                    className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded transition cursor-pointer disabled:opacity-30 ${
                      selectedLayer && (selectedLayer.animation?.loop || 'none') === loop && loop !== 'none'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#131b2e] text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <RefreshCw className="w-3 h-3 text-emerald-400" />
                    <span className="text-[9px] font-medium truncate w-full text-center">{label}</span>
                  </button>
                ))}
                {selectedLayer && safeLayerAnimation.loop && safeLayerAnimation.loop !== 'none' && (
                  <div className="col-span-3 grid grid-cols-2 gap-1 text-[10px] text-slate-300">
                    {([['loopSpeed', 'Speed', 0.1, 0.1], ['loopIntensity', 'Intensity', 0.1, 0.1], ['loopDelay', 'Delay s', 0, 0.5], ['loopDuration', 'Run s', 0, 0.5]] as [keyof LayerAnimationConfig, string, number, number][]).map(([key, label, min, step]) => (
                      <label key={key} className="flex items-center justify-between gap-1 bg-[#131b2e] px-1.5 py-1 rounded border border-emerald-900/50" title={key === 'loopDuration' ? 'Seconds to run (0 = forever)' : label}>
                        <span>{label}</span>
                        <input
                          type="number" min={min} step={step}
                          value={(safeLayerAnimation[key] as number) ?? 0}
                          onChange={(e) => updateSelectedLayer({ animation: { ...safeLayerAnimation, [key]: Math.max(min, Number(e.target.value)) } })}
                          className="w-10 bg-transparent text-white text-right font-mono focus:outline-none"
                        />
                      </label>
                    ))}
                  </div>
                )}
                <button
                  onClick={() => handleDuplicateLayer()}
                  disabled={selectedLayerIds.length === 0 && !selectedLayer}
                  title="Duplicate Layer"
                  className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded bg-[#131b2e] text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer transition"
                >
                  <Copy className="w-3 h-3 text-indigo-400" />
                  <span className="text-[9px] font-medium truncate w-full text-center">Duplicate</span>
                </button>

                <button
                  onClick={() => handleFlip('horizontal')}
                  disabled={!selectedLayer}
                  title="Flip Horizontal (Invert Skew/Slant)"
                  className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded bg-[#131b2e] text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer transition"
                >
                  <FlipHorizontal className="w-3 h-3 text-cyan-400" />
                  <span className="text-[9px] font-medium truncate w-full text-center">Flip H</span>
                </button>

                <button
                  onClick={() => handleFlip('vertical')}
                  disabled={!selectedLayer}
                  title="Flip Vertical"
                  className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded bg-[#131b2e] text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer transition"
                >
                  <FlipVertical className="w-3 h-3 text-cyan-400" />
                  <span className="text-[9px] font-medium truncate w-full text-center">Flip V</span>
                </button>

                <button
                  onClick={() => selectedLayerId && handleMoveLayerZ(selectedLayerId, 'up')}
                  disabled={!selectedLayer}
                  title="Bring Forward"
                  className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded bg-[#131b2e] text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer transition"
                >
                  <ArrowUp className="w-3 h-3 text-amber-400" />
                  <span className="text-[9px] font-medium truncate w-full text-center">Bring Up</span>
                </button>

                <button
                  onClick={() => selectedLayerId && handleMoveLayerZ(selectedLayerId, 'down')}
                  disabled={!selectedLayer}
                  title="Send Backward"
                  className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded bg-[#131b2e] text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer transition"
                >
                  <ArrowDown className="w-3 h-3 text-amber-400" />
                  <span className="text-[9px] font-medium truncate w-full text-center">Send Down</span>
                </button>

                <button
                  onClick={() => {
                    if (!selectedLayer) return;
                    const isCurrentlyEnabled = selectedLayer.crop?.enabled || false;
                    const defaultCrop = selectedLayer.crop || { top: 0, right: 0, bottom: 0, left: 0 };
                    updateSelectedLayer({
                      crop: {
                        ...defaultCrop,
                        enabled: !isCurrentlyEnabled,
                      },
                    }, true);
                  }}
                  disabled={!selectedLayer}
                  title={selectedLayer?.crop?.enabled ? 'Crop Active (Click to disable)' : 'Enable Crop on layer'}
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded transition cursor-pointer disabled:opacity-30 ${
                    selectedLayer?.crop?.enabled
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'bg-[#131b2e] text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Crop className="w-3 h-3 text-amber-400" />
                  <span className="text-[9px] font-medium truncate w-full text-center">Crop</span>
                </button>

                <button
                  onClick={() => selectedLayer && updateSelectedLayer({ locked: !selectedLayer.locked }, true)}
                  disabled={!selectedLayer && selectedLayerIds.length === 0}
                  title={selectedLayer?.locked ? 'Unlock Layer' : 'Lock Layer (Prevent Movement)'}
                  className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded bg-[#131b2e] text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer transition"
                >
                  {selectedLayer?.locked ? <Lock className="w-3 h-3 text-amber-400" /> : <Unlock className="w-3 h-3 text-slate-400" />}
                  <span className="text-[9px] font-medium truncate w-full text-center">{selectedLayer?.locked ? 'Locked' : 'Lock'}</span>
                </button>

                <button
                  onClick={() => handleDeleteLayer()}
                  disabled={selectedLayerIds.length === 0 && !selectedLayer}
                  title="Delete Selected Layer(s) (Del)"
                  className="col-span-2 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded bg-[#131b2e] text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 disabled:opacity-30 cursor-pointer text-xs font-semibold transition"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                  <span className="text-[10px]">Delete Layer</span>
                </button>
              </div>
            </div>

            {/* 3. ALIGN & DISTRIBUTE (3 across per row) */}
            <div className="pt-2 border-t border-[#1b253b]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1 px-1 flex items-center justify-between">
                <span>Align & Distribute</span>
                {selectedLayerIds.length > 1 && (
                  <span className="text-[9px] text-indigo-400 font-mono">
                    {selectedLayerIds.length} sel
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  onClick={() => handleAlign('left')}
                  disabled={selectedLayerIds.length === 0 && !selectedLayer}
                  title="Align Left"
                  className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded bg-[#131b2e] hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer transition"
                >
                  <AlignLeft className="w-3 h-3 text-indigo-400" />
                  <span className="text-[9px] font-medium truncate w-full text-center">Left</span>
                </button>

                <button
                  onClick={() => handleAlign('center-h')}
                  disabled={selectedLayerIds.length === 0 && !selectedLayer}
                  title="Align Centre Horizontal"
                  className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded bg-[#131b2e] hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer transition"
                >
                  <AlignCenter className="w-3 h-3 text-indigo-400" />
                  <span className="text-[9px] font-medium truncate w-full text-center">Center</span>
                </button>

                <button
                  onClick={() => handleAlign('right')}
                  disabled={selectedLayerIds.length === 0 && !selectedLayer}
                  title="Align Right"
                  className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded bg-[#131b2e] hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer transition"
                >
                  <AlignRight className="w-3 h-3 text-indigo-400" />
                  <span className="text-[9px] font-medium truncate w-full text-center">Right</span>
                </button>

                <button
                  onClick={() => handleAlign('top')}
                  disabled={selectedLayerIds.length === 0 && !selectedLayer}
                  title="Align Top"
                  className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded bg-[#131b2e] hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer transition"
                >
                  <MoveVertical className="w-3 h-3 text-cyan-400" />
                  <span className="text-[9px] font-medium truncate w-full text-center">Top</span>
                </button>

                <button
                  onClick={() => handleAlign('center-v')}
                  disabled={selectedLayerIds.length === 0 && !selectedLayer}
                  title="Align Middle Vertical"
                  className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded bg-[#131b2e] hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer transition"
                >
                  <MoveHorizontal className="w-3 h-3 text-cyan-400" />
                  <span className="text-[9px] font-medium truncate w-full text-center">Mid V</span>
                </button>

                <button
                  onClick={() => handleAlign('bottom')}
                  disabled={selectedLayerIds.length === 0 && !selectedLayer}
                  title="Align Bottom"
                  className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded bg-[#131b2e] hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer transition"
                >
                  <ArrowDown className="w-3 h-3 text-cyan-400" />
                  <span className="text-[9px] font-medium truncate w-full text-center">Bottom</span>
                </button>

                <button
                  onClick={() => {
                    handleAlign('center-h');
                    handleAlign('center-v');
                  }}
                  disabled={selectedLayerIds.length === 0 && !selectedLayer}
                  title="Center Both (Screen Center)"
                  className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded bg-[#131b2e] hover:bg-indigo-600 text-indigo-300 hover:text-white disabled:opacity-30 cursor-pointer transition font-semibold"
                >
                  <Maximize2 className="w-3 h-3" />
                  <span className="text-[9px] font-bold truncate w-full text-center">Center Both</span>
                </button>

                <button
                  onClick={() => handleDistribute('horizontal')}
                  disabled={selectedLayerIds.length < 2}
                  title="Distribute Spacing Horizontally"
                  className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded bg-[#131b2e] hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer transition"
                >
                  <span className="text-[10px] font-bold">H↔H</span>
                  <span className="text-[9px] font-medium truncate w-full text-center">Dist H</span>
                </button>

                <button
                  onClick={() => handleDistribute('vertical')}
                  disabled={selectedLayerIds.length < 2}
                  title="Distribute Spacing Vertically"
                  className="flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded bg-[#131b2e] hover:bg-slate-700 text-slate-300 disabled:opacity-30 cursor-pointer transition"
                >
                  <span className="text-[10px] font-bold">V↕V</span>
                  <span className="text-[9px] font-medium truncate w-full text-center">Dist V</span>
                </button>
              </div>
            </div>

            {/* 4. COORDINATES & SIZE (Compact inputs & 3 across transforms) */}
            <div className="pt-2 border-t border-[#1b253b]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1 px-1">
                Coordinates & Size
              </div>
              {selectedLayer ? (
                <div className="space-y-1.5">
                  <div className="grid grid-cols-2 gap-1 text-[11px] font-mono">
                    <div className="flex items-center justify-between bg-[#131b2e] px-1.5 py-1 rounded border border-slate-700/60">
                      <span className="text-slate-400 font-sans text-[10px] font-bold">X</span>
                      <input
                        type="number"
                        value={Math.round(selectedLayer.x)}
                        onChange={(e) => updateSelectedLayer({ x: Number(e.target.value) }, true)}
                        className="w-14 bg-transparent text-white text-right text-xs focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center justify-between bg-[#131b2e] px-1.5 py-1 rounded border border-slate-700/60">
                      <span className="text-slate-400 font-sans text-[10px] font-bold">Y</span>
                      <input
                        type="number"
                        value={Math.round(selectedLayer.y)}
                        onChange={(e) => updateSelectedLayer({ y: Number(e.target.value) }, true)}
                        className="w-14 bg-transparent text-white text-right text-xs focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center justify-between bg-[#131b2e] px-1.5 py-1 rounded border border-slate-700/60">
                      <span className="text-slate-400 font-sans text-[10px] font-bold">W</span>
                      <input
                        type="number"
                        value={Math.round(selectedLayer.width)}
                        onChange={(e) => updateSelectedLayer({ width: Number(e.target.value) }, true)}
                        className="w-14 bg-transparent text-white text-right text-xs focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center justify-between bg-[#131b2e] px-1.5 py-1 rounded border border-slate-700/60">
                      <span className="text-slate-400 font-sans text-[10px] font-bold">H</span>
                      <input
                        type="number"
                        value={Math.round(selectedLayer.height)}
                        onChange={(e) => updateSelectedLayer({ height: Number(e.target.value) }, true)}
                        className="w-14 bg-transparent text-white text-right text-xs focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Transforms: 3 Across */}
                  <div className="grid grid-cols-3 gap-1 text-[11px] font-mono">
                    <button
                      onClick={() => setAspectLock(!aspectLock)}
                      className={`flex items-center justify-center gap-1 py-1 px-1 rounded text-[10px] font-sans border cursor-pointer ${
                        aspectLock
                          ? 'text-indigo-300 bg-indigo-950/80 border-indigo-600 font-bold'
                          : 'text-slate-400 bg-[#131b2e] border-slate-700 hover:text-white'
                      }`}
                      title={aspectLock ? 'Aspect ratio locked' : 'Lock aspect ratio'}
                    >
                      {aspectLock ? <Link className="w-3 h-3 text-indigo-400" /> : <Unlink className="w-3 h-3" />}
                      <span>{aspectLock ? 'Lock' : 'Ratio'}</span>
                    </button>

                    <div className="flex items-center justify-between bg-[#131b2e] px-1.5 py-1 rounded border border-slate-700/60" title="Rotation Angle (degrees)">
                      <span className="text-slate-400 font-sans text-[10px]">∠</span>
                      <input
                        type="number"
                        value={Math.round(selectedLayer.rotation || 0)}
                        onChange={(e) => updateSelectedLayer({ rotation: Number(e.target.value) }, true)}
                        className="w-8 bg-transparent text-white text-right text-xs focus:outline-none"
                      />
                      <span className="text-slate-500 font-bold text-[10px]">°</span>
                    </div>

                    <button
                      onClick={() => updateSelectedLayer({ rotation: 0, skewX: 0, skewY: 0 }, true)}
                      title="Reset Rotation & Skew to 0°"
                      className="py-1 px-1 rounded text-[10px] font-sans bg-[#131b2e] hover:bg-slate-700 text-slate-400 hover:text-white border border-slate-700/60 cursor-pointer text-center"
                    >
                      Reset
                    </button>
                  </div>

                  {/* Scale (non-destructive size multiplier) */}
                  <div className="flex items-center gap-2 bg-[#131b2e] px-1.5 py-1 rounded border border-slate-700/60" title="Scale: resize the layer around its centre">
                    <span className="text-slate-400 font-sans text-[10px] font-bold">Scale</span>
                    <input
                      type="range" min="10" max="300" step="1"
                      value={Math.round((selectedLayer.scale ?? 1) * 100)}
                      onChange={(e) => updateSelectedLayer({ scale: Number(e.target.value) / 100 })}
                      className="flex-1 min-w-0 cursor-pointer"
                    />
                    <input
                      type="number" min="10" max="1000"
                      value={Math.round((selectedLayer.scale ?? 1) * 100)}
                      onChange={(e) => updateSelectedLayer({ scale: Math.max(0.1, Number(e.target.value) / 100) }, true)}
                      className="w-10 bg-transparent text-white text-right text-xs font-mono focus:outline-none"
                    />
                    <span className="text-slate-500 font-bold text-[10px]">%</span>
                    <button
                      onClick={() => updateSelectedLayer({ scale: 1 }, true)}
                      className="px-1 text-[10px] text-slate-400 hover:text-white cursor-pointer"
                      title="Reset scale to 100%"
                    >
                      ↺
                    </button>
                  </div>

                  {/* Skew X & Y */}
                  <div className="grid grid-cols-2 gap-1 text-[11px] font-mono">
                    <div className="flex items-center justify-between bg-[#131b2e] px-1.5 py-1 rounded border border-cyan-900/50" title="Skew X (horizontal slant in degrees, e.g. -15° for sports)">
                      <span className="text-cyan-400 font-sans text-[10px] font-bold">SkX</span>
                      <input
                        type="number"
                        value={Math.round(selectedLayer.skewX || 0)}
                        onChange={(e) => updateSelectedLayer({ skewX: Number(e.target.value) }, true)}
                        className="w-10 bg-transparent text-white text-right text-xs focus:outline-none"
                      />
                      <span className="text-cyan-600 font-bold text-[10px]">°</span>
                    </div>
                    <div className="flex items-center justify-between bg-[#131b2e] px-1.5 py-1 rounded border border-cyan-900/50" title="Skew Y (vertical slant in degrees)">
                      <span className="text-cyan-400 font-sans text-[10px] font-bold">SkY</span>
                      <input
                        type="number"
                        value={Math.round(selectedLayer.skewY || 0)}
                        onChange={(e) => updateSelectedLayer({ skewY: Number(e.target.value) }, true)}
                        className="w-10 bg-transparent text-white text-right text-xs focus:outline-none"
                      />
                      <span className="text-cyan-600 font-bold text-[10px]">°</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-slate-500 text-[10px] italic bg-[#0b101d] p-2 rounded border border-[#182338] text-center">
                  Select a layer to adjust coords & transforms
                </div>
              )}
            </div>

            {/* 5. CANVAS & VIEWPORT (3 across) */}
            <div className="pt-2 border-t border-[#1b253b]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1 px-1">
                Canvas & Viewport
              </div>
              <div className="grid grid-cols-2 gap-1 mb-1">
                <button
                  onClick={() => setShowSafeGuides(!showSafeGuides)}
                  title={showSafeGuides ? 'Hide Safe Area (16:9 Broadcast)' : 'Show Broadcast Safe Area (EBU/SMPTE)'}
                  className={`py-1.5 px-1 rounded text-[10px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer ${
                    showSafeGuides
                      ? 'bg-indigo-950/80 text-indigo-300 border border-indigo-700/60'
                      : 'bg-[#131b2e] text-slate-400 hover:text-white'
                  }`}
                >
                  <span>Safe Area</span>
                </button>

                <button
                  onClick={() => setSnapToGrid(!snapToGrid)}
                  title={snapToGrid ? 'Snapping enabled (magnetic grid)' : 'Snapping disabled'}
                  className={`py-1.5 px-1 rounded text-[10px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer ${
                    snapToGrid
                      ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-700/60'
                      : 'bg-[#131b2e] text-slate-400 hover:text-white'
                  }`}
                >
                  <Magnet className="w-3 h-3" />
                  <span>Snap Grid</span>
                </button>
              </div>

              {/* Zoom Controls: 3 across */}
              <div className="grid grid-cols-3 gap-1">
                <button
                  onClick={() => setZoomLevel((z) => Math.max(0.2, Number((z - 0.1).toFixed(1))))}
                  title="Zoom Out (Ctrl+-)"
                  className="py-1 rounded bg-[#131b2e] hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer flex items-center justify-center gap-0.5 text-[10px]"
                >
                  <ZoomOut className="w-3 h-3" />
                  <span>Out</span>
                </button>

                <button
                  onClick={() => setZoomLevel(1)}
                  title="Click to reset zoom to 100%"
                  className="py-1 font-mono text-[10px] font-bold text-slate-300 bg-[#131b2e] rounded border border-slate-700/50 hover:text-white cursor-pointer text-center"
                >
                  {Math.round(zoomLevel * 100)}%
                </button>

                <button
                  onClick={() => setZoomLevel((z) => Math.min(3, Number((z + 0.1).toFixed(1))))}
                  title="Zoom In (Ctrl++)"
                  className="py-1 rounded bg-[#131b2e] hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer flex items-center justify-center gap-0.5 text-[10px]"
                >
                  <ZoomIn className="w-3 h-3" />
                  <span>In</span>
                </button>
              </div>
            </div>
          </div>

          {/* Scaled Interactive Broadcast Canvas Viewport (takes all remaining space) */}
          <div
            ref={viewportRef}
            className="flex-1 min-h-0 relative flex items-center justify-center overflow-auto p-2 sm:p-4 bg-[#05080f] select-none min-w-0"
          >
            {/* Toast on save to program */}
            {saveToast.open && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs shadow-2xl flex items-center gap-2.5">
                <Check className="w-4 h-4" />
                <span>
                  Saved &quot;{saveToast.graphicName || 'Graphic'}&quot; to {saveToast.progName}!
                </span>
                {onNavigateToPlayout && (
                  <button
                    onClick={onNavigateToPlayout}
                    className="ml-2 px-2.5 py-1 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-[10px] font-bold uppercase tracking-wider transition cursor-pointer"
                  >
                    View in Playout →
                  </button>
                )}
              </div>
            )}

          {/* Exactly 16:9 Interactive Stage Container */}
          <div
            ref={stageRef}
            onMouseDown={handleStageMouseDown}
            onContextMenu={(e) => e.preventDefault()}
            className="relative shadow-2xl rounded-lg overflow-hidden border border-slate-700/80 bg-checkerboard transition-transform duration-75"
            style={{
              width: stageSize.width,
              height: stageSize.height,
              transform: `scale(${zoomLevel}) translate(${panOffset.x}px, ${panOffset.y}px)`,
              transformOrigin: 'center center',
              cursor: activeTool === 'hand' ? (isPanning ? 'grabbing' : 'grab') : 'default',
            }}
          >
            {/* The 1920x1080 Real-Time Canvas */}
            <canvas
              ref={canvasRef}
              width={1920}
              height={1080}
              className="w-full h-full block pointer-events-none"
            />

            {/* Mouse Drag Rubber-Band Marquee Selection Rectangle */}
            {rubberBand && (
              <div
                className="absolute border border-indigo-400 bg-indigo-500/20 pointer-events-none z-40 rounded-xs shadow-xs"
                style={{
                  left: `${(Math.min(rubberBand.startX, rubberBand.currentX) / 1920) * 100}%`,
                  top: `${(Math.min(rubberBand.startY, rubberBand.currentY) / 1080) * 100}%`,
                  width: `${(Math.abs(rubberBand.currentX - rubberBand.startX) / 1920) * 100}%`,
                  height: `${(Math.abs(rubberBand.currentY - rubberBand.startY) / 1080) * 100}%`,
                }}
              />
            )}

            {/* Multi-Selection Secondary Outlines (for all other selected layers) */}
            {selectedLayerIds
              .filter((id) => id !== selectedLayerId)
              .map((id) => {
                const layer = graphicLayers.find((l) => l.id === id);
                if (!layer) return null;
                return (
                  <div
                    key={`multi-select-${layer.id}`}
                    className="absolute border-2 border-dashed border-indigo-400/90 bg-indigo-500/10 pointer-events-auto cursor-move z-15"
                    onMouseDown={(e) => startTransformDrag(e, 'move')}
                    style={{
                      left: `${(layer.x / 1920) * 100}%`,
                      top: `${(layer.y / 1080) * 100}%`,
                      width: `${(layer.width / 1920) * 100}%`,
                      height: `${(layer.height / 1080) * 100}%`,
                      transform: [
                        layer.rotation ? `rotate(${layer.rotation}deg)` : '',
                        (layer.skewX || layer.skewY)
                          ? `skew(${layer.skewX || 0}deg, ${layer.skewY || 0}deg)`
                          : '',
                      ]
                        .filter(Boolean)
                        .join(' ') || undefined,
                      transformOrigin: 'center center',
                    }}
                  >
                    <div className="absolute -top-6 left-0 px-1.5 py-0.2 rounded bg-indigo-700/90 text-white text-[9px] font-mono font-bold whitespace-nowrap shadow pointer-events-none">
                      {layer.name}
                    </div>
                  </div>
                );
              })}

            {/* Interactive Free Transform Selection Box & 8 Resizing Handles */}
            {selectedLayer && (
              <div
                className={`absolute border-2 ${
                  selectedLayer.locked
                    ? 'border-amber-500/80 pointer-events-none'
                    : 'border-indigo-400 shadow-lg shadow-indigo-500/20'
                }`}
                style={{
                  left: `${(selectedLayer.x / 1920) * 100}%`,
                  top: `${(selectedLayer.y / 1080) * 100}%`,
                  width: `${(selectedLayer.width / 1920) * 100}%`,
                  height: `${(selectedLayer.height / 1080) * 100}%`,
                  transform: [
                    selectedLayer.rotation ? `rotate(${selectedLayer.rotation}deg)` : '',
                    (selectedLayer.skewX || selectedLayer.skewY) ? `skew(${selectedLayer.skewX || 0}deg, ${selectedLayer.skewY || 0}deg)` : '',
                  ].filter(Boolean).join(' ') || undefined,
                  transformOrigin: 'center center',
                }}
              >
                {/* Floating Dimension & Label Tag */}
                <div className="absolute -top-7 left-0 px-2 py-0.5 rounded bg-indigo-600 text-white text-[10px] font-mono font-bold whitespace-nowrap shadow-md flex items-center gap-1.5">
                  <span>{selectedLayer.name}</span>
                  <span className="text-indigo-200">
                    ({Math.round(selectedLayer.width)}×{Math.round(selectedLayer.height)})
                  </span>
                  {selectedLayer.locked && <Lock className="w-2.5 h-2.5 text-amber-300" />}
                  {selectedLayer.crop?.enabled && (
                    <span className="text-amber-300 font-mono text-[9px] px-1 bg-amber-950/80 rounded border border-amber-600/60">
                      CROP
                    </span>
                  )}
                  {Boolean(selectedLayer.skewX || selectedLayer.skewY) && (
                    <span className="text-cyan-300 font-mono text-[9px] px-1 bg-cyan-950/80 rounded border border-cyan-600/60">
                      SKEW {selectedLayer.skewX || 0}°
                    </span>
                  )}
                </div>

                {/* Visual Crop Guidelines Overlay if Crop is enabled */}
                {selectedLayer.crop?.enabled && (
                  <div
                    className="absolute border border-dashed border-amber-400 bg-amber-500/15 pointer-events-none z-10"
                    style={{
                      top: `${selectedLayer.crop.top || 0}%`,
                      right: `${selectedLayer.crop.right || 0}%`,
                      bottom: `${selectedLayer.crop.bottom || 0}%`,
                      left: `${selectedLayer.crop.left || 0}%`,
                    }}
                  >
                    <span className="absolute top-0.5 left-1 px-1 py-0.2 bg-amber-600 text-white text-[8px] font-mono font-bold rounded">
                      CROP ({100 - (selectedLayer.crop.left || 0) - (selectedLayer.crop.right || 0)}% × {100 - (selectedLayer.crop.top || 0) - (selectedLayer.crop.bottom || 0)}%)
                    </span>
                  </div>
                )}

                {!selectedLayer.locked && (
                  <>
                    {/* Move Drag Surface */}
                    <div
                      onMouseDown={(e) => startTransformDrag(e, 'move')}
                      className="absolute inset-0 cursor-move z-0"
                      title="Click and drag to reposition layer"
                    />

                    {/* Rotation Arm & Handle (extends above top center) */}
                    <div className="absolute -top-7 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-auto z-20">
                      <div
                        onMouseDown={(e) => startTransformDrag(e, 'rotate')}
                        title="Rotate Layer (Hold Shift for 15° snap)"
                        className="w-3.5 h-3.5 rounded-full bg-white border-2 border-indigo-600 hover:scale-125 cursor-crosshair shadow-md transition-transform"
                      />
                      <div className="w-0.5 h-3.5 bg-indigo-500" />
                    </div>

                    {/* 8-Point Select Points for Extending Width & Height Freely */}
                    {/* Corner Select Points (Adjust width and height simultaneously) */}
                    <div
                      onMouseDown={(e) => startTransformDrag(e, 'nw')}
                      className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-indigo-600 rounded-xs shadow-md cursor-nwse-resize hover:scale-130 z-20 pointer-events-auto transition-transform"
                      title="Adjust width and height freely (Top-Left)"
                    />
                    <div
                      onMouseDown={(e) => startTransformDrag(e, 'ne')}
                      className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-indigo-600 rounded-xs shadow-md cursor-nesw-resize hover:scale-130 z-20 pointer-events-auto transition-transform"
                      title="Adjust width and height freely (Top-Right)"
                    />
                    <div
                      onMouseDown={(e) => startTransformDrag(e, 'se')}
                      className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-indigo-600 rounded-xs shadow-md cursor-nwse-resize hover:scale-130 z-20 pointer-events-auto transition-transform"
                      title="Adjust width and height freely (Bottom-Right)"
                    />
                    <div
                      onMouseDown={(e) => startTransformDrag(e, 'sw')}
                      className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-indigo-600 rounded-xs shadow-md cursor-nesw-resize hover:scale-130 z-20 pointer-events-auto transition-transform"
                      title="Adjust width and height freely (Bottom-Left)"
                    />

                    {/* Edge Select Points (Extend width or height freely) */}
                    <div
                      onMouseDown={(e) => startTransformDrag(e, 'n')}
                      className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-2 border-indigo-600 rounded-xs shadow-md cursor-ns-resize hover:scale-130 z-20 pointer-events-auto transition-transform"
                      title="Extend height freely (Top)"
                    />
                    <div
                      onMouseDown={(e) => startTransformDrag(e, 's')}
                      className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-2 border-indigo-600 rounded-xs shadow-md cursor-ns-resize hover:scale-130 z-20 pointer-events-auto transition-transform"
                      title="Extend height freely (Bottom)"
                    />
                    <div
                      onMouseDown={(e) => startTransformDrag(e, 'w')}
                      className="absolute top-1/2 -translate-y-1/2 -left-1.5 w-3 h-3 bg-white border-2 border-indigo-600 rounded-xs shadow-md cursor-ew-resize hover:scale-130 z-20 pointer-events-auto transition-transform"
                      title="Extend width freely (Left)"
                    />
                    <div
                      onMouseDown={(e) => startTransformDrag(e, 'e')}
                      className="absolute top-1/2 -translate-y-1/2 -right-1.5 w-3 h-3 bg-white border-2 border-indigo-600 rounded-xs shadow-md cursor-ew-resize hover:scale-130 z-20 pointer-events-auto transition-transform"
                      title="Extend width freely (Right)"
                    />
                  </>
                )}
              </div>
            )}
          </div>
          </div>

        </div>

        {/* RIGHT COLUMN (Box 4): Area 3 (Properties, Styles & FX, Timeline Inspector - streamlined) */}
        <div
          className={`${showPropertiesMobile ? 'flex w-full' : 'hidden'} lg:flex w-64 xl:w-72 2xl:w-80 border-l border-[#1b253b] flex-col h-full bg-[#0a0f1c] shrink-0 select-none overflow-hidden`}
        >
          {/* Tabs: Properties / Styles / Timeline */}
          <div className="flex border-b border-[#1b253b] bg-[#0d1424] shrink-0">
            <button
              onClick={() => setActiveTab('properties')}
              className={`flex-1 py-2 px-1 text-[11px] font-bold text-center border-b-2 transition cursor-pointer truncate ${
                activeTab === 'properties'
                  ? 'border-indigo-500 text-white bg-indigo-950/30'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
              title="Properties"
            >
              Properties
            </button>
            <button
              onClick={() => setActiveTab('styles')}
              className={`flex-1 py-2 px-1 text-[11px] font-bold text-center border-b-2 transition cursor-pointer truncate ${
                activeTab === 'styles'
                  ? 'border-indigo-500 text-white bg-indigo-950/30'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
              title="Styles & FX"
            >
              Styles
            </button>
            <button
              onClick={() => setActiveTab('animation')}
              className={`flex-1 py-2 px-1 text-[11px] font-bold text-center border-b-2 transition cursor-pointer truncate ${
                activeTab === 'animation'
                  ? 'border-indigo-500 text-white bg-indigo-950/30'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
              title="Timeline"
            >
              Timeline
            </button>
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto p-2 space-y-2.5 custom-scrollbar">
            {/* Graphic Template & Program Profile Info */}
            {activeTab === 'properties' && (
              <div className="p-2 rounded-lg bg-[#0d1424] border border-[#1b253b] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Tv className="w-3 h-3 text-indigo-400" />
                    <span>TV Program Profile</span>
                  </span>
                  {onOpenProgramManager && (
                    <button
                      onClick={onOpenProgramManager}
                      className="text-[9px] text-indigo-400 hover:underline cursor-pointer"
                    >
                      + Manage
                    </button>
                  )}
                </div>
                <select
                  value={currentGraphic.programId || ''}
                  onChange={(e) => {
                    const newProgId = e.target.value;
                    onUpdateGraphic({
                      ...currentGraphic,
                      programId: newProgId || undefined,
                      isCustom: true,
                    });
                    if (newProgId && onSelectProgram) {
                      onSelectProgram(newProgId);
                    }
                  }}
                  className="w-full bg-[#050811] border border-slate-700 text-white rounded px-2 py-1 text-xs focus:border-indigo-500 focus:outline-hidden cursor-pointer"
                  title="Assign graphic to TV Program"
                >
                  <option value="">(No Program Assigned)</option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Ticker Title / Badge (Word in Red) Customizer */}
            {activeTab === 'properties' &&
              (currentGraphic.category === 'ticker' ||
                currentGraphic.layers?.some(
                  (l) => l.id === 'layer_ticker_badge_text' || l.id === 'layer_ticker_badge'
                )) && (
                <div className="p-2.5 rounded-lg bg-[#0d1424] border border-rose-900/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-xs bg-rose-600 inline-block" />
                      <span>Ticker Title (Word in Red)</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] font-mono text-emerald-400 bg-emerald-950/70 border border-emerald-800/60 px-1.5 py-0.5 rounded">
                        Size: 28px (Matched to Scroll Text)
                      </span>
                      <div className="px-2 py-0.5 rounded bg-rose-600 text-white font-extrabold text-[10px] uppercase tracking-wider shadow-xs">
                        {currentGraphic.dataBindings?.breakingLabel || 'BREAKING'}
                      </div>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={currentGraphic.dataBindings?.breakingLabel || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      const newWidth = computeResponsiveBadgeWidth(val);
                      const newCrawlX = 45 + newWidth + 20;
                      const updatedLayers = (currentGraphic.layers || []).map((layer) => {
                        if (layer.id === 'layer_ticker_badge_text' || layer.dataFieldKey === 'breakingLabel') {
                          return { ...layer, text: val };
                        }
                        if (layer.id === 'layer_ticker_badge') {
                          return { ...layer, width: newWidth };
                        }
                        if (layer.id === 'layer_ticker_headline' || layer.type === 'ticker_text') {
                          return { ...layer, x: newCrawlX, width: Math.max(80, 1533 - newCrawlX) };
                        }
                        return layer;
                      });
                      const updated = {
                        ...currentGraphic,
                        dataBindings: { ...currentGraphic.dataBindings, breakingLabel: val },
                        layers: updatedLayers,
                      };
                      onUpdateGraphic(updated);
                    }}
                    placeholder="e.g. BREAKING, LIVE, NEWS ALERT, SPORTS..."
                    className="w-full bg-[#050811] border border-rose-900/60 rounded px-2.5 py-1 text-white font-semibold text-xs focus:border-rose-500 focus:outline-none placeholder-slate-500"
                  />
                  <div className="flex items-center gap-1 flex-wrap pt-0.5">
                    {['BREAKING', 'LIVE', 'NEWS ALERT', 'DEVELOPING', 'UPDATE', 'SPECIAL REPORT', 'SPORTS'].map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          const newWidth = computeResponsiveBadgeWidth(t);
                          const newCrawlX = 45 + newWidth + 20;
                          const updatedLayers = (currentGraphic.layers || []).map((layer) => {
                            if (layer.id === 'layer_ticker_badge_text' || layer.dataFieldKey === 'breakingLabel') {
                              return { ...layer, text: t };
                            }
                            if (layer.id === 'layer_ticker_badge') {
                              return { ...layer, width: newWidth };
                            }
                            if (layer.id === 'layer_ticker_headline' || layer.type === 'ticker_text') {
                              return { ...layer, x: newCrawlX, width: Math.max(80, 1533 - newCrawlX) };
                            }
                            return layer;
                          });
                          const updated = {
                            ...currentGraphic,
                            dataBindings: { ...currentGraphic.dataBindings, breakingLabel: t },
                            layers: updatedLayers,
                          };
                          commitToHistory(updated);
                        }}
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold transition cursor-pointer ${
                          (currentGraphic.dataBindings?.breakingLabel || 'BREAKING') === t
                            ? 'bg-rose-600 text-white'
                            : 'bg-[#10182b] text-slate-300 hover:bg-rose-950/60 hover:text-white border border-slate-700'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <span className="text-[9px] text-slate-400 block">
                    The red background automatically expands or contracts to fit this word in real-time.
                  </span>
                </div>
              )}

            {!selectedLayer && activeTab !== 'animation' && (
              <div className="flex flex-col items-center justify-center h-48 text-center p-4 text-slate-500">
                <Layers className="w-8 h-8 text-slate-600 mb-2" />
                <span className="text-xs font-medium text-slate-400">No Layer Selected</span>
                <p className="text-[11px] text-slate-500 mt-1 max-w-xs">
                  Click any layer on the canvas or in the Layers list to customize its properties and visual styling.
                </p>
              </div>
            )}
              {/* PROPERTIES TAB */}
              {activeTab === 'properties' && selectedLayer && (
              <div className="space-y-4 text-xs">
                {/* Layer Name & Type */}
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Layer Name
                  </label>
                  <input
                    type="text"
                    value={selectedLayer.name}
                    onChange={(e) => updateSelectedLayer({ name: e.target.value }, true)}
                    className="w-full bg-[#050811] border border-slate-700 rounded-md px-2.5 py-1.5 text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                {/* Uniform layer scale */}
                <div className="p-2.5 rounded-lg bg-[#0d1424] border border-indigo-900/50 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Scale
                    </label>
                    <span className="font-mono text-indigo-300">
                      {Math.round((selectedLayer.scale ?? 1) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="300"
                    step="1"
                    aria-label="Selected object scale"
                    value={Math.round((selectedLayer.scale ?? 1) * 100)}
                    onChange={(e) => updateSelectedLayer({ scale: Number(e.target.value) / 100 })}
                    className="w-full accent-indigo-500 cursor-pointer"
                  />
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] text-slate-500">10%</span>
                    <button
                      type="button"
                      onClick={() => updateSelectedLayer({ scale: 1 }, true)}
                      disabled={(selectedLayer.scale ?? 1) === 1}
                      className="text-[9px] text-indigo-300 hover:text-white disabled:text-slate-600 disabled:cursor-default"
                    >
                      Reset to 100%
                    </button>
                    <span className="text-[9px] text-slate-500">300%</span>
                  </div>
                </div>

                {/* Opacity Slider (Photoshop style) */}
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Opacity
                    </label>
                    <span className="font-mono text-slate-300">
                      {Math.round((selectedLayer.opacity ?? 1) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={selectedLayer.opacity ?? 1}
                    onChange={(e) => updateSelectedLayer({ opacity: Number(e.target.value) })}
                    className="w-full accent-indigo-500 cursor-pointer"
                  />
                </div>

                {/* 2D SKEW & SLANT (X & Y AXIS) */}
                <div className="p-2.5 rounded-lg bg-[#0d1424] border border-cyan-900/50 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-cyan-300">
                      <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                      <span className="text-[10px] font-bold uppercase tracking-wider">
                        2D Skew & Slant (X / Y)
                      </span>
                    </div>
                    {Boolean(selectedLayer.skewX || selectedLayer.skewY) && (
                      <button
                        type="button"
                        onClick={() => updateSelectedLayer({ skewX: 0, skewY: 0 }, true)}
                        className="text-[9px] text-cyan-400 hover:text-cyan-200 cursor-pointer underline"
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  {/* Skew X */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="text-slate-400 font-semibold">Skew X (Horizontal Slant)</span>
                      <div className="flex items-center gap-1 font-mono text-cyan-300 font-bold bg-[#070b14] px-1.5 py-0.5 rounded border border-cyan-900/60">
                        <input
                          type="number"
                          min="-60"
                          max="60"
                          value={Math.round(selectedLayer.skewX || 0)}
                          onChange={(e) => updateSelectedLayer({ skewX: Number(e.target.value) }, true)}
                          className="w-8 bg-transparent text-right text-xs focus:outline-none"
                        />
                        <span>°</span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min="-45"
                      max="45"
                      step="1"
                      value={selectedLayer.skewX || 0}
                      onChange={(e) => updateSelectedLayer({ skewX: Number(e.target.value) })}
                      className="w-full accent-cyan-400 cursor-pointer"
                    />
                  </div>

                    {/* Quick Sports Slant Presets */}
                    <div className="space-y-1 pt-1">
                      <span className="text-[9px] text-slate-400 block font-semibold">Sports & Broadcast Slants:</span>
                      <div className="grid grid-cols-5 gap-1 text-[9px] font-mono">
                        {[
                          { label: '-15°', title: '-15° Sports Slant', val: -15 },
                          { label: '-10°', title: '-10° Slant', val: -10 },
                          { label: '0°', title: '0° Flat', val: 0 },
                          { label: '+10°', title: '+10° Slant', val: 10 },
                          { label: '+15°', title: '+15° Slant', val: 15 },
                        ].map((item) => (
                          <button
                            key={item.label}
                            type="button"
                            title={item.title}
                            onClick={() => updateSelectedLayer({ skewX: item.val }, true)}
                            className={`py-1 rounded border text-center font-bold transition cursor-pointer ${
                              Math.round(selectedLayer.skewX || 0) === item.val
                                ? 'bg-cyan-600 text-white border-cyan-400 shadow-xs'
                                : 'bg-[#10192e] text-slate-300 hover:bg-cyan-950/60 hover:text-white border-slate-700'
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>

                  {/* Skew Y */}
                  <div className="space-y-1 pt-1 border-t border-cyan-950/80">
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="text-slate-400 font-semibold">Skew Y (Vertical Slant)</span>
                      <div className="flex items-center gap-1 font-mono text-cyan-300 font-bold bg-[#070b14] px-1.5 py-0.5 rounded border border-cyan-900/60">
                        <input
                          type="number"
                          min="-60"
                          max="60"
                          value={Math.round(selectedLayer.skewY || 0)}
                          onChange={(e) => updateSelectedLayer({ skewY: Number(e.target.value) }, true)}
                          className="w-8 bg-transparent text-right text-xs focus:outline-none"
                        />
                        <span>°</span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min="-45"
                      max="45"
                      step="1"
                      value={selectedLayer.skewY || 0}
                      onChange={(e) => updateSelectedLayer({ skewY: Number(e.target.value) })}
                      className="w-full accent-cyan-400 cursor-pointer"
                    />
                  </div>
                </div>

                {/* LAYER CROP (EDGE INSETS & MASKS) */}
                <div className="p-2.5 rounded-lg bg-[#0d1424] border border-amber-900/50 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-amber-300">
                      <Crop className="w-3.5 h-3.5 text-amber-400" />
                      <span className="text-[10px] font-bold uppercase tracking-wider">
                        Layer Crop & Insets
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const isCropOn = selectedLayer.crop?.enabled ?? false;
                        updateSelectedLayer(
                          {
                            crop: {
                              enabled: !isCropOn,
                              top: selectedLayer.crop?.top ?? 0,
                              right: selectedLayer.crop?.right ?? 0,
                              bottom: selectedLayer.crop?.bottom ?? 0,
                              left: selectedLayer.crop?.left ?? 0,
                            },
                          },
                          true
                        );
                      }}
                      className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase transition cursor-pointer border ${
                        selectedLayer.crop?.enabled
                          ? 'bg-amber-600 text-white border-amber-500 shadow-xs'
                          : 'bg-[#10192e] text-slate-400 border-slate-700 hover:text-white'
                      }`}
                    >
                      {selectedLayer.crop?.enabled ? 'Active' : 'Disabled'}
                    </button>
                  </div>

                  {selectedLayer.crop?.enabled ? (
                    <div className="space-y-2.5">
                      {/* Crop Quick Buttons */}
                      <div className="space-y-1">
                        <span className="text-[9px] text-slate-400 block font-semibold">Crop Preset Buttons:</span>
                        <div className="grid grid-cols-2 gap-1 text-[9px]">
                          <button
                            type="button"
                            onClick={() => {
                              const current = selectedLayer.crop || { top: 0, right: 0, bottom: 0, left: 0 };
                              updateSelectedLayer(
                                {
                                  crop: {
                                    ...current,
                                    enabled: true,
                                    left: Math.min(80, (current.left || 0) + 25),
                                  },
                                },
                                true
                              );
                            }}
                            className="py-1 px-1.5 rounded bg-[#10192e] hover:bg-amber-950/60 text-slate-300 hover:text-white border border-slate-700 font-semibold flex items-center justify-between cursor-pointer"
                          >
                            <span>Crop Left</span>
                            <span className="text-amber-400 font-mono">+25%</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const current = selectedLayer.crop || { top: 0, right: 0, bottom: 0, left: 0 };
                              updateSelectedLayer(
                                {
                                  crop: {
                                    ...current,
                                    enabled: true,
                                    right: Math.min(80, (current.right || 0) + 25),
                                  },
                                },
                                true
                              );
                            }}
                            className="py-1 px-1.5 rounded bg-[#10192e] hover:bg-amber-950/60 text-slate-300 hover:text-white border border-slate-700 font-semibold flex items-center justify-between cursor-pointer"
                          >
                            <span>Crop Right</span>
                            <span className="text-amber-400 font-mono">+25%</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const current = selectedLayer.crop || { top: 0, right: 0, bottom: 0, left: 0 };
                              updateSelectedLayer(
                                {
                                  crop: {
                                    ...current,
                                    enabled: true,
                                    top: Math.min(80, (current.top || 0) + 25),
                                  },
                                },
                                true
                              );
                            }}
                            className="py-1 px-1.5 rounded bg-[#10192e] hover:bg-amber-950/60 text-slate-300 hover:text-white border border-slate-700 font-semibold flex items-center justify-between cursor-pointer"
                          >
                            <span>Crop Top</span>
                            <span className="text-amber-400 font-mono">+25%</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const current = selectedLayer.crop || { top: 0, right: 0, bottom: 0, left: 0 };
                              updateSelectedLayer(
                                {
                                  crop: {
                                    ...current,
                                    enabled: true,
                                    bottom: Math.min(80, (current.bottom || 0) + 25),
                                  },
                                },
                                true
                              );
                            }}
                            className="py-1 px-1.5 rounded bg-[#10192e] hover:bg-amber-950/60 text-slate-300 hover:text-white border border-slate-700 font-semibold flex items-center justify-between cursor-pointer"
                          >
                            <span>Crop Bottom</span>
                            <span className="text-amber-400 font-mono">+25%</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateSelectedLayer(
                                {
                                  crop: {
                                    enabled: true,
                                    top: 15,
                                    bottom: 15,
                                    left: 0,
                                    right: 0,
                                  },
                                },
                                true
                              );
                            }}
                            className="py-1 px-1.5 rounded bg-[#10192e] hover:bg-amber-950/60 text-slate-300 hover:text-white border border-slate-700 font-semibold flex items-center justify-between cursor-pointer"
                          >
                            <span>Letterbox</span>
                            <span className="text-amber-400 font-mono">15% T/B</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateSelectedLayer(
                                {
                                  crop: {
                                    enabled: true,
                                    top: 0,
                                    bottom: 0,
                                    left: 15,
                                    right: 15,
                                  },
                                },
                                true
                              );
                            }}
                            className="py-1 px-1.5 rounded bg-[#10192e] hover:bg-amber-950/60 text-slate-300 hover:text-white border border-slate-700 font-semibold flex items-center justify-between cursor-pointer"
                          >
                            <span>Pillarbox</span>
                            <span className="text-amber-400 font-mono">15% L/R</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateSelectedLayer(
                                {
                                  crop: {
                                    enabled: true,
                                    top: 15,
                                    bottom: 15,
                                    left: 15,
                                    right: 15,
                                  },
                                },
                                true
                              );
                            }}
                            className="py-1 px-1.5 rounded bg-[#10192e] hover:bg-amber-950/60 text-slate-300 hover:text-white border border-slate-700 font-semibold flex items-center justify-between cursor-pointer"
                          >
                            <span>Center Inset</span>
                            <span className="text-amber-400 font-mono">15% All</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateSelectedLayer(
                                {
                                  crop: {
                                    enabled: true,
                                    top: 0,
                                    bottom: 0,
                                    left: 0,
                                    right: 0,
                                  },
                                },
                                true
                              );
                            }}
                            className="py-1 px-1.5 rounded bg-[#10192e] hover:bg-rose-950/60 text-slate-300 hover:text-rose-300 border border-slate-700 font-semibold flex items-center justify-between cursor-pointer"
                          >
                            <span>Reset Full</span>
                            <span className="text-slate-500 font-mono">0%</span>
                          </button>
                        </div>
                      </div>

                      {/* Directional Inset Sliders (Top, Bottom, Left, Right) */}
                      <div className="space-y-2 pt-1 border-t border-amber-950/80">
                        {/* Top Inset */}
                        <div className="space-y-0.5">
                          <div className="flex justify-between items-center text-[10px]">
                            <span className="text-slate-400 font-medium">Top Crop Inset</span>
                            <span className="font-mono text-amber-300 font-bold">
                              {Math.round(selectedLayer.crop?.top || 0)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="90"
                            step="1"
                            value={selectedLayer.crop?.top || 0}
                            onChange={(e) => {
                              const current = selectedLayer.crop || { top: 0, right: 0, bottom: 0, left: 0 };
                              updateSelectedLayer({
                                crop: { ...current, enabled: true, top: Number(e.target.value) },
                              });
                            }}
                            className="w-full accent-amber-500 cursor-pointer"
                          />
                        </div>

                        {/* Bottom Inset */}
                        <div className="space-y-0.5">
                          <div className="flex justify-between items-center text-[10px]">
                            <span className="text-slate-400 font-medium">Bottom Crop Inset</span>
                            <span className="font-mono text-amber-300 font-bold">
                              {Math.round(selectedLayer.crop?.bottom || 0)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="90"
                            step="1"
                            value={selectedLayer.crop?.bottom || 0}
                            onChange={(e) => {
                              const current = selectedLayer.crop || { top: 0, right: 0, bottom: 0, left: 0 };
                              updateSelectedLayer({
                                crop: { ...current, enabled: true, bottom: Number(e.target.value) },
                              });
                            }}
                            className="w-full accent-amber-500 cursor-pointer"
                          />
                        </div>

                        {/* Left Inset */}
                        <div className="space-y-0.5">
                          <div className="flex justify-between items-center text-[10px]">
                            <span className="text-slate-400 font-medium">Left Crop Inset</span>
                            <span className="font-mono text-amber-300 font-bold">
                              {Math.round(selectedLayer.crop?.left || 0)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="90"
                            step="1"
                            value={selectedLayer.crop?.left || 0}
                            onChange={(e) => {
                              const current = selectedLayer.crop || { top: 0, right: 0, bottom: 0, left: 0 };
                              updateSelectedLayer({
                                crop: { ...current, enabled: true, left: Number(e.target.value) },
                              });
                            }}
                            className="w-full accent-amber-500 cursor-pointer"
                          />
                        </div>

                        {/* Right Inset */}
                        <div className="space-y-0.5">
                          <div className="flex justify-between items-center text-[10px]">
                            <span className="text-slate-400 font-medium">Right Crop Inset</span>
                            <span className="font-mono text-amber-300 font-bold">
                              {Math.round(selectedLayer.crop?.right || 0)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max="90"
                            step="1"
                            value={selectedLayer.crop?.right || 0}
                            onChange={(e) => {
                              const current = selectedLayer.crop || { top: 0, right: 0, bottom: 0, left: 0 };
                              updateSelectedLayer({
                                crop: { ...current, enabled: true, right: Number(e.target.value) },
                              });
                            }}
                            className="w-full accent-amber-500 cursor-pointer"
                          />
                        </div>
                      </div>

                      {/* Visible Area Summary */}
                      <div className="flex items-center justify-between text-[9px] bg-[#070b14] px-2 py-1 rounded border border-amber-950/80 font-mono">
                        <span className="text-slate-400">Visible Layer Area:</span>
                        <span className="text-amber-400 font-bold">
                          {Math.max(0, 100 - (selectedLayer.crop?.left || 0) - (selectedLayer.crop?.right || 0))}% W ×{' '}
                          {Math.max(0, 100 - (selectedLayer.crop?.top || 0) - (selectedLayer.crop?.bottom || 0))}% H
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-2 rounded bg-[#070b14] text-[10px] text-slate-400 text-center">
                      <span>Click <strong>Disabled</strong> above or the <strong>Crop button</strong> to enable cropping and edge insets on this layer.</span>
                    </div>
                  )}
                </div>

                {/* Typography Controls (if Text or Ticker Text layer) */}
                {(selectedLayer.type === 'text' || selectedLayer.type === 'ticker_text') && (
                  <div className="space-y-3 pt-3 border-t border-slate-800">
                    <h5 className="text-[11px] font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1">
                      <Type className="w-3.5 h-3.5" />
                      <span>Typography</span>
                    </h5>

                    {(selectedLayer.type as string) === 'ticker_text' ||
                    selectedLayer.dataFieldKey === 'headline' ||
                    selectedLayer.dataFieldKey === 'ticker' ||
                    (selectedLayer.name && selectedLayer.name.toLowerCase().includes('ticker')) ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-bold text-slate-400 block">
                            Ticker Stories & Lines
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              const raw = selectedLayer.text || '';
                              const current = raw ? raw.split(/\s*(?:\/{2}|\|{2}|•|\n)\s*/) : [];
                              updateSelectedLayer({ text: [...current, ''].join(' // ') }, true);
                            }}
                            className="text-[10px] text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add Line</span>
                          </button>
                        </div>

                        {/* Each Story Line */}
                        <div className="space-y-1.5">
                          {(() => {
                            const rawText = selectedLayer.text || '';
                            const lines = rawText ? rawText.split(/\s*(?:\/{2}|\|{2}|•|\n)\s*/) : [''];
                            const storyList = lines.length > 0 ? lines : [''];

                            return storyList.map((story, sIdx) => (
                              <React.Fragment key={sIdx}>
                                {sIdx > 0 && (
                                  <div className="flex items-center gap-1.5 py-0.5 px-2 bg-[#060a14] border border-indigo-950 rounded text-[9px] text-indigo-300">
                                    <span className="w-1 h-1 rounded-full bg-indigo-400" />
                                    <span>Crawl Separator</span>
                                    <div className="w-5 h-3 rounded bg-black/40 border border-indigo-500/30 overflow-hidden flex items-center justify-center p-0.5 ml-auto">
                                      <img
                                        src={selectedLayer.separatorImage || '/ticker-separator.svg'}
                                        alt=""
                                        className="w-full h-full object-contain"
                                      />
                                    </div>
                                  </div>
                                )}
                                <div className="flex items-center gap-1">
                                  <span className="text-[9px] font-mono font-bold text-slate-500 shrink-0">
                                    #{sIdx + 1}
                                  </span>
                                  <input
                                    type="text"
                                    value={story}
                                    onChange={(e) => {
                                      const updated = [...storyList];
                                      updated[sIdx] = e.target.value;
                                      updateSelectedLayer({ text: updated.join(' // ') }, true);
                                    }}
                                    placeholder={sIdx === 0 ? "Headline story..." : `Story #${sIdx + 1}...`}
                                    className="flex-1 bg-[#050811] border border-slate-700 rounded px-2 py-1 text-xs text-white focus:border-indigo-500 focus:outline-none"
                                  />
                                  {storyList.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const updated = storyList.filter((_, i) => i !== sIdx);
                                        updateSelectedLayer({ text: updated.join(' // ') }, true);
                                      }}
                                      title="Remove Line"
                                      className="p-1 text-slate-500 hover:text-red-400 cursor-pointer transition"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              </React.Fragment>
                            ));
                          })()}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const raw = selectedLayer.text || '';
                            const current = raw ? raw.split(/\s*(?:\/{2}|\|{2}|•|\n)\s*/) : [];
                            updateSelectedLayer({ text: [...current, ''].join(' // ') }, true);
                          }}
                          className="w-full py-1.5 px-2 rounded bg-indigo-950/40 hover:bg-indigo-900/40 border border-indigo-700/40 text-indigo-300 hover:text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition"
                        >
                          <Plus className="w-3 h-3 text-indigo-400" />
                          <span>+ Add More Line Below (Separated by Separator)</span>
                        </button>
                      </div>
                    ) : (
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 block mb-1">
                          Text Content
                        </label>
                        <textarea
                          value={selectedLayer.text || ''}
                          onChange={(e) => updateSelectedLayer({ text: e.target.value }, true)}
                          rows={2}
                          className="w-full bg-[#050811] border border-slate-700 rounded-md p-2 text-white focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                    )}

                    {/* TV Broadcast Font Library Selection */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                          <Type className="w-3 h-3 text-indigo-400" />
                          <span>TV Broadcast Font Library</span>
                        </label>
                        <div className="flex items-center gap-2">
                          {(() => {
                            const isUploaded = uploadedFonts.some((font) => selectedLayer.fontFamily?.includes(font.family));
                            const activeFont = findBroadcastFont(selectedLayer.fontFamily) || BROADCAST_FONT_LIBRARY[0];
                            return (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-950/80 border border-indigo-700/50 text-indigo-300 font-mono">
                                {isUploaded ? 'UPLOADED' : activeFont.category.replace(' & ', ' • ')}
                              </span>
                            );
                          })()}
                          <button
                            type="button"
                            onClick={() => fontFileInputRef.current?.click()}
                            className="px-2 py-1 rounded bg-indigo-950/70 hover:bg-indigo-900 border border-indigo-700/50 text-[10px] font-semibold text-indigo-200 flex items-center gap-1"
                            title="Upload WOFF2, WOFF, TTF, or OTF font"
                          >
                            <Upload className="w-3 h-3" />Upload Font
                          </button>
                        </div>
                      </div>

                      <select
                        id="select-broadcast-font"
                        value={(() => {
                          const uploaded = uploadedFonts.find((font) => selectedLayer.fontFamily?.includes(font.family));
                          if (uploaded) return `uploaded:${uploaded.id}`;
                          const active = findBroadcastFont(selectedLayer.fontFamily);
                          return active ? active.id : 'helvetica-neue';
                        })()}
                        onChange={(e) => {
                          const uploaded = uploadedFonts.find((font) => `uploaded:${font.id}` === e.target.value);
                          if (uploaded) {
                            updateSelectedLayer({ fontFamily: `'${uploaded.family}', sans-serif` }, true);
                            return;
                          }
                          const chosen = BROADCAST_FONT_LIBRARY.find((f) => f.id === e.target.value);
                          if (!chosen) return;
                          const updates: Partial<CanvasLayer> = {
                            fontFamily: chosen.family,
                          };
                          if (chosen.defaultWeight) {
                            updates.fontWeight = chosen.defaultWeight;
                          }
                          updateSelectedLayer(updates, true);
                        }}
                        className="w-full bg-[#050811] border border-slate-700 focus:border-indigo-500 rounded px-2.5 py-2 text-white focus:outline-none text-xs font-medium cursor-pointer"
                      >
                        {BROADCAST_FONT_CATEGORIES.map((categoryName) => {
                          const groupFonts = BROADCAST_FONT_LIBRARY.filter((f) => f.category === categoryName);
                          return (
                            <optgroup key={categoryName} label={categoryName} className="bg-[#0b1120] text-indigo-300 font-bold">
                              {groupFonts.map((font) => (
                                <option
                                  key={font.id}
                                  value={font.id}
                                  className="bg-[#050811] text-white font-normal"
                                  style={{ fontFamily: font.family }}
                                >
                                  {font.name}
                                </option>
                              ))}
                            </optgroup>
                          );
                        })}
                        {uploadedFonts.length > 0 && (
                          <optgroup label="Uploaded Fonts" className="bg-[#0b1120] text-emerald-300 font-bold">
                            {uploadedFonts.map((font) => (
                              <option key={font.id} value={`uploaded:${font.id}`} className="bg-[#050811] text-white">
                                {font.name}
                              </option>
                            ))}
                          </optgroup>
                        )}
                      </select>

                      {/* Active Broadcast Font Info & Specimen Strip */}
                      {(() => {
                        const uploaded = uploadedFonts.find((font) => selectedLayer.fontFamily?.includes(font.family));
                        const activeFont = findBroadcastFont(selectedLayer.fontFamily) || BROADCAST_FONT_LIBRARY[0];
                        return (
                          <div className="bg-[#0b1120] border border-slate-800 rounded-lg p-2.5 space-y-1.5">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-bold text-slate-200">{uploaded?.name || activeFont.name}</span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                {selectedLayer.fontWeight || '700'}{selectedLayer.fontStyle === 'italic' ? ' Italic' : ''}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-400 leading-snug">
                              {uploaded ? 'Uploaded font stored on this device.' : activeFont.description}
                            </p>
                            {!uploaded && activeFont.legalFallbackNote && (
                              <div className="text-[9px] text-slate-400 font-mono flex items-center gap-1 pt-0.5">
                                <span className="text-emerald-400 font-bold">Legal Equivalent:</span>
                                <span className="truncate">{activeFont.legalFallbackNote}</span>
                              </div>
                            )}
                            {/* Live Specimen Preview */}
                            <div
                              className="mt-1.5 py-1.5 px-2 bg-[#050811] border border-slate-800/80 rounded text-center text-xs text-white overflow-hidden whitespace-nowrap text-ellipsis tracking-wide"
                              style={{
                                fontFamily: activeFont.family,
                                fontWeight: selectedLayer.fontWeight || '700',
                                fontStyle: selectedLayer.fontStyle || 'normal',
                                letterSpacing: `${selectedLayer.letterSpacing || 0}px`,
                              }}
                            >
                              {selectedLayer.text ? selectedLayer.text.slice(0, 36) : 'LIVE BROADCAST 24/7 HD'}
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 block mb-1">Font Size (px)</label>
                        <input
                          type="number"
                          value={selectedLayer.fontSize || 28}
                          onChange={(e) => updateSelectedLayer({ fontSize: Number(e.target.value) }, true)}
                          className="w-full bg-[#050811] border border-slate-700 rounded px-2 py-1 text-white text-xs focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 block mb-1">Weight & Style</label>
                        <select
                          id="select-font-weight"
                          value={
                            selectedLayer.fontStyle === 'italic'
                              ? `${selectedLayer.fontWeight || '400'}_italic`
                              : selectedLayer.fontWeight || '700'
                          }
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val.endsWith('_italic')) {
                              const weight = val.replace('_italic', '');
                              updateSelectedLayer({ fontWeight: weight, fontStyle: 'italic' }, true);
                            } else {
                              updateSelectedLayer({ fontWeight: val, fontStyle: 'normal' }, true);
                            }
                          }}
                          className="w-full bg-[#050811] border border-slate-700 rounded px-2 py-1 text-white text-xs focus:border-indigo-500 focus:outline-none"
                        >
                          <option value="100">Thin (100)</option>
                          <option value="300">Light (300)</option>
                          <option value="400">Regular (400)</option>
                          <option value="500">Medium (500)</option>
                          <option value="600">SemiBold (600)</option>
                          <option value="700">Bold (700)</option>
                          <option value="800">ExtraBold (800)</option>
                          <option value="900">Black (900)</option>
                          <optgroup label="Italic Styles" className="bg-[#0b1120] text-indigo-300 font-bold">
                            <option value="100_italic" className="bg-[#050811] text-white font-normal">Thin Italic (100)</option>
                            <option value="300_italic" className="bg-[#050811] text-white font-normal">Light Italic (300)</option>
                            <option value="400_italic" className="bg-[#050811] text-white font-normal">Italic (400)</option>
                            <option value="500_italic" className="bg-[#050811] text-white font-normal">Medium Italic (500)</option>
                            <option value="600_italic" className="bg-[#050811] text-white font-normal">SemiBold Italic (600)</option>
                            <option value="700_italic" className="bg-[#050811] text-white font-normal">Bold Italic (700)</option>
                            <option value="800_italic" className="bg-[#050811] text-white font-normal">ExtraBold Italic (800)</option>
                            <option value="900_italic" className="bg-[#050811] text-white font-normal">Black Italic (900)</option>
                          </optgroup>
                        </select>
                      </div>
                    </div>

                    {/* Text Color & Font Style */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 block mb-1">Text Color</label>
                        <div className="flex items-center gap-2 bg-[#050811] border border-slate-700 rounded p-1">
                          <input
                            type="color"
                            value={selectedLayer.textColor || '#ffffff'}
                            onChange={(e) => updateSelectedLayer({ textColor: e.target.value })}
                            className="w-6 h-6 rounded cursor-pointer bg-transparent border-0"
                          />
                          <span className="font-mono text-[10px] text-slate-300">
                            {selectedLayer.textColor || '#ffffff'}
                          </span>
                        </div>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 block mb-1">Font Style</label>
                        <button
                          type="button"
                          id="btn-toggle-font-italic"
                          title={selectedLayer.fontStyle === 'italic' ? 'Disable Italic' : 'Enable Italic (Italicize text)'}
                          onClick={() =>
                            updateSelectedLayer(
                              { fontStyle: selectedLayer.fontStyle === 'italic' ? 'normal' : 'italic' },
                              true
                            )
                          }
                          className={`w-full py-1.5 px-2 rounded border flex items-center justify-center gap-1.5 cursor-pointer transition ${
                            selectedLayer.fontStyle === 'italic'
                              ? 'bg-amber-500/20 border-amber-500/60 text-amber-300 font-bold'
                              : 'bg-[#050811] border-slate-700 text-slate-300 hover:text-white hover:border-slate-600'
                          }`}
                        >
                          <Italic className="w-3.5 h-3.5 text-amber-400" />
                          <span className="text-xs font-semibold">Italic</span>
                          {selectedLayer.fontStyle === 'italic' && (
                            <span className="text-[8px] bg-amber-500 text-slate-950 font-black px-1 rounded">ON</span>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Align & Style: Horizontal (Left, Center, Right) + Vertical (Top, Middle, Bottom) */}
                    <div className="space-y-2 pt-2 border-t border-slate-800/80">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Align & Style
                        </label>
                        <div className="flex items-center gap-1.5 text-[9px] font-mono">
                          <span className="text-indigo-400 font-bold uppercase">
                            H: {selectedLayer.textAlign || 'left'}
                          </span>
                          <span className="text-slate-600">|</span>
                          <span className="text-cyan-400 font-bold uppercase">
                            V: {selectedLayer.verticalAlign || 'middle'}
                          </span>
                        </div>
                      </div>

                      {/* Align Icon Buttons: Horizontal & Vertical Top/Middle/Bottom */}
                      <div className="grid grid-cols-2 gap-2">
                        {/* Horizontal Alignment */}
                        <div>
                          <span className="text-[9px] text-slate-400 font-medium block mb-1">Horizontal</span>
                          <div className="flex border border-slate-700 rounded bg-[#050811] overflow-hidden">
                            <button
                              type="button"
                              title="Align Left"
                              onClick={() => updateSelectedLayer({ textAlign: 'left' }, true)}
                              className={`flex-1 py-1.5 flex items-center justify-center cursor-pointer transition ${
                                (selectedLayer.textAlign || 'left') === 'left' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                              }`}
                            >
                              <AlignLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Align Center"
                              onClick={() => updateSelectedLayer({ textAlign: 'center' }, true)}
                              className={`flex-1 py-1.5 border-l border-slate-700 flex items-center justify-center cursor-pointer transition ${
                                selectedLayer.textAlign === 'center' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                              }`}
                            >
                              <AlignCenter className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Align Right"
                              onClick={() => updateSelectedLayer({ textAlign: 'right' }, true)}
                              className={`flex-1 py-1.5 border-l border-slate-700 flex items-center justify-center cursor-pointer transition ${
                                selectedLayer.textAlign === 'right' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                              }`}
                            >
                              <AlignRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Vertical Alignment (Top, Middle, Bottom) */}
                        <div>
                          <span className="text-[9px] text-slate-400 font-medium block mb-1">Vertical</span>
                          <div className="flex border border-slate-700 rounded bg-[#050811] overflow-hidden">
                            <button
                              type="button"
                              title="Align Top"
                              onClick={() => updateSelectedLayer({ verticalAlign: 'top' }, true)}
                              className={`flex-1 py-1.5 flex items-center justify-center cursor-pointer transition ${
                                selectedLayer.verticalAlign === 'top' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                              }`}
                            >
                              <AlignVerticalJustifyStart className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Align Middle (Center Vertical)"
                              onClick={() => updateSelectedLayer({ verticalAlign: 'middle' }, true)}
                              className={`flex-1 py-1.5 border-l border-slate-700 flex items-center justify-center cursor-pointer transition ${
                                (selectedLayer.verticalAlign || 'middle') === 'middle' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                              }`}
                            >
                              <AlignVerticalJustifyCenter className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Align Bottom"
                              onClick={() => updateSelectedLayer({ verticalAlign: 'bottom' }, true)}
                              className={`flex-1 py-1.5 border-l border-slate-700 flex items-center justify-center cursor-pointer transition ${
                                selectedLayer.verticalAlign === 'bottom' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                              }`}
                            >
                              <AlignVerticalJustifyEnd className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Explicit Named Buttons for Top and Bottom for Text */}
                      <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                        <button
                          type="button"
                          id="btn-align-text-top"
                          title="Align text to Top of bounding box"
                          onClick={() => updateSelectedLayer({ verticalAlign: 'top' }, true)}
                          className={`py-1.5 px-2 rounded border text-[10px] flex items-center justify-center gap-1.5 cursor-pointer transition ${
                            selectedLayer.verticalAlign === 'top'
                              ? 'bg-cyan-600/30 border-cyan-500 text-cyan-300 font-bold shadow-sm'
                              : 'bg-[#050811] border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                          }`}
                        >
                          <AlignVerticalJustifyStart className="w-3.5 h-3.5 text-cyan-400" />
                          <span className="font-semibold">Top</span>
                        </button>
                        <button
                          type="button"
                          id="btn-align-text-middle"
                          title="Align text to Middle of bounding box"
                          onClick={() => updateSelectedLayer({ verticalAlign: 'middle' }, true)}
                          className={`py-1.5 px-2 rounded border text-[10px] flex items-center justify-center gap-1.5 cursor-pointer transition ${
                            (selectedLayer.verticalAlign || 'middle') === 'middle'
                              ? 'bg-cyan-600/30 border-cyan-500 text-cyan-300 font-bold shadow-sm'
                              : 'bg-[#050811] border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                          }`}
                        >
                          <AlignVerticalJustifyCenter className="w-3.5 h-3.5 text-cyan-400" />
                          <span className="font-semibold">Middle</span>
                        </button>
                        <button
                          type="button"
                          id="btn-align-text-bottom"
                          title="Align text to Bottom of bounding box"
                          onClick={() => updateSelectedLayer({ verticalAlign: 'bottom' }, true)}
                          className={`py-1.5 px-2 rounded border text-[10px] flex items-center justify-center gap-1.5 cursor-pointer transition ${
                            selectedLayer.verticalAlign === 'bottom'
                              ? 'bg-cyan-600/30 border-cyan-500 text-cyan-300 font-bold shadow-sm'
                              : 'bg-[#050811] border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                          }`}
                        >
                          <AlignVerticalJustifyEnd className="w-3.5 h-3.5 text-cyan-400" />
                          <span className="font-semibold">Bottom</span>
                        </button>
                      </div>
                    </div>


                    {/* Text Casing & Case Toggle Button */}
                    <div className="space-y-2 pt-2 border-t border-slate-800/80">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Text Casing & Case Switcher
                        </label>
                        <span className="text-[10px] text-indigo-400 font-mono font-bold">
                          {selectedLayer.textTransform === 'uppercase'
                            ? 'UPPERCASE'
                            : selectedLayer.textTransform === 'lowercase'
                            ? 'lowercase'
                            : 'Normal'}
                        </span>
                      </div>

                      {/* Primary Dedicated Toggle Button: Changes from Uppercase to Lowercase or vice versa */}
                      <button
                        type="button"
                        id="btn-toggle-text-case"
                        onClick={handleToggleTextCase}
                        className={`w-full py-1.5 px-3 rounded-lg text-xs font-bold transition flex items-center justify-between border cursor-pointer ${
                          selectedLayer.textTransform === 'uppercase'
                            ? 'bg-amber-500/20 border-amber-500/50 text-amber-200 hover:bg-amber-500/30'
                            : 'bg-indigo-600/20 border-indigo-500/50 text-indigo-200 hover:bg-indigo-600/30'
                        }`}
                        title="Click to toggle between UPPERCASE and lowercase"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-black/40 border border-white/10 font-black">
                            {selectedLayer.textTransform === 'uppercase' ? 'AA' : 'aa'}
                          </span>
                          <span>
                            {selectedLayer.textTransform === 'uppercase' ? 'Change to lowercase' : 'Change to UPPERCASE'}
                          </span>
                        </div>
                        <ArrowLeftRight className="w-3.5 h-3.5 opacity-80" />
                      </button>

                      {/* Casing Options: UPPERCASE, lowercase, Normal */}
                      <div className="grid grid-cols-3 gap-1">
                        <button
                          type="button"
                          id="btn-set-uppercase"
                          onClick={() => handleSetTextCasing('uppercase')}
                          className={`py-1 px-1.5 rounded text-[10px] font-bold transition border cursor-pointer text-center ${
                            selectedLayer.textTransform === 'uppercase'
                              ? 'bg-indigo-600 border-indigo-400 text-white shadow-xs'
                              : 'bg-[#050811] border-slate-700 text-slate-300 hover:border-slate-500'
                          }`}
                          title="Transform text to ALL UPPERCASE"
                        >
                          UPPERCASE
                        </button>
                        <button
                          type="button"
                          id="btn-set-lowercase"
                          onClick={() => handleSetTextCasing('lowercase')}
                          className={`py-1 px-1.5 rounded text-[10px] font-bold transition border cursor-pointer text-center ${
                            selectedLayer.textTransform === 'lowercase'
                              ? 'bg-indigo-600 border-indigo-400 text-white shadow-xs'
                              : 'bg-[#050811] border-slate-700 text-slate-300 hover:border-slate-500'
                          }`}
                          title="Transform text to all lowercase"
                        >
                          lowercase
                        </button>
                        <button
                          type="button"
                          id="btn-set-normalcase"
                          onClick={() => handleSetTextCasing('none')}
                          className={`py-1 px-1.5 rounded text-[10px] font-bold transition border cursor-pointer text-center ${
                            !selectedLayer.textTransform || selectedLayer.textTransform === 'none'
                              ? 'bg-indigo-600 border-indigo-400 text-white shadow-xs'
                              : 'bg-[#050811] border-slate-700 text-slate-300 hover:border-slate-500'
                          }`}
                          title="Preserve original typing"
                        >
                          Original
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 block mb-1">
                            Vertical Line Spacing
                          </label>
                          <input
                            type="number"
                            step="0.05"
                            min="0.5"
                            max="3"
                            value={selectedLayer.lineHeight ?? 1.3}
                            onChange={(e) => {
                              const value = Number(e.target.value);
                              if (Number.isFinite(value)) {
                                updateSelectedLayer({ lineHeight: Math.min(3, Math.max(0.5, value)) }, true);
                              }
                            }}
                            className="w-full bg-[#050811] border border-slate-700 rounded px-2 py-1 text-white text-xs font-mono"
                          />
                          <span className="mt-1 block text-[9px] text-slate-500">Line-height ratio</span>
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 block mb-1">
                            Horizontal Letter Spacing
                          </label>
                          <input
                            type="number"
                            step="0.5"
                            min="-10"
                            max="50"
                            value={selectedLayer.letterSpacing ?? 0}
                            onChange={(e) => {
                              const value = Number(e.target.value);
                              if (Number.isFinite(value)) {
                                updateSelectedLayer({ letterSpacing: Math.min(50, Math.max(-10, value)) }, true);
                              }
                            }}
                            className="w-full bg-[#050811] border border-slate-700 rounded px-2 py-1 text-white text-xs font-mono"
                          />
                          <span className="mt-1 block text-[9px] text-slate-500">Spacing in pixels</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Shape Fill & Border */}
                {(selectedLayer.type === 'rectangle' || selectedLayer.type === 'badge') && (
                  <div className="space-y-3 pt-3 border-t border-slate-800">
                    <h5 className="text-[11px] font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1">
                      <Square className="w-3.5 h-3.5" />
                      <span>Shape Properties</span>
                    </h5>

                    <div>
                      <label className="text-[10px] font-bold text-slate-400 block mb-1">Background Fill</label>
                      <div className="flex items-center gap-2 bg-[#050811] border border-slate-700 rounded p-1">
                        <input
                          type="color"
                          value={selectedLayer.backgroundColor || '#1e293b'}
                          onChange={(e) => updateSelectedLayer({ backgroundColor: e.target.value })}
                          className="w-6 h-6 rounded cursor-pointer bg-transparent border-0"
                        />
                        <span className="font-mono text-[10px] text-slate-300">
                          {selectedLayer.backgroundColor || '#1e293b'}
                        </span>
                      </div>
                    </div>

                    {/* Overall Radius & Border Width */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 block mb-1">Global Radius</label>
                        <input
                          type="number"
                          value={selectedLayer.borderRadius || 0}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            updateSelectedLayer({ 
                              borderRadius: val,
                              cornerRadii: { topLeft: val, topRight: val, bottomRight: val, bottomLeft: val }
                            }, true);
                          }}
                          className="w-full bg-[#050811] border border-slate-700 rounded px-2 py-1 text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 block mb-1">Border Width</label>
                        <input
                          type="number"
                          value={selectedLayer.borderWidth || 0}
                          onChange={(e) => updateSelectedLayer({ borderWidth: Number(e.target.value) }, true)}
                          className="w-full bg-[#050811] border border-slate-700 rounded px-2 py-1 text-white"
                        />
                      </div>
                    </div>

                    {/* Individual Corner Points (Change any corner alone) */}
                    <div className="p-2.5 rounded-lg bg-[#050811] border border-slate-800 space-y-2">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                          Individual Corner Radii Points
                        </label>
                        <span className="text-[9px] text-slate-500 font-mono">TL • TR • BR • BL</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5 text-center">
                        <div>
                          <span className="text-[9px] text-slate-400 block mb-0.5" title="Top-Left">TL</span>
                          <input
                            type="number"
                            min="0"
                            value={selectedLayer.cornerRadii?.topLeft ?? selectedLayer.borderRadius ?? 0}
                            onChange={(e) => {
                              const v = Math.max(0, Number(e.target.value));
                              const current = selectedLayer.cornerRadii || {
                                topLeft: selectedLayer.borderRadius || 0,
                                topRight: selectedLayer.borderRadius || 0,
                                bottomRight: selectedLayer.borderRadius || 0,
                                bottomLeft: selectedLayer.borderRadius || 0,
                              };
                              updateSelectedLayer({ cornerRadii: { ...current, topLeft: v } }, true);
                            }}
                            className="w-full bg-[#0a0f1c] border border-slate-700 rounded px-1.5 py-1 text-white text-center text-xs font-mono"
                          />
                        </div>
                        <div>
                          <span className="text-[9px] text-slate-400 block mb-0.5" title="Top-Right">TR</span>
                          <input
                            type="number"
                            min="0"
                            value={selectedLayer.cornerRadii?.topRight ?? selectedLayer.borderRadius ?? 0}
                            onChange={(e) => {
                              const v = Math.max(0, Number(e.target.value));
                              const current = selectedLayer.cornerRadii || {
                                topLeft: selectedLayer.borderRadius || 0,
                                topRight: selectedLayer.borderRadius || 0,
                                bottomRight: selectedLayer.borderRadius || 0,
                                bottomLeft: selectedLayer.borderRadius || 0,
                              };
                              updateSelectedLayer({ cornerRadii: { ...current, topRight: v } }, true);
                            }}
                            className="w-full bg-[#0a0f1c] border border-slate-700 rounded px-1.5 py-1 text-white text-center text-xs font-mono"
                          />
                        </div>
                        <div>
                          <span className="text-[9px] text-slate-400 block mb-0.5" title="Bottom-Right">BR</span>
                          <input
                            type="number"
                            min="0"
                            value={selectedLayer.cornerRadii?.bottomRight ?? selectedLayer.borderRadius ?? 0}
                            onChange={(e) => {
                              const v = Math.max(0, Number(e.target.value));
                              const current = selectedLayer.cornerRadii || {
                                topLeft: selectedLayer.borderRadius || 0,
                                topRight: selectedLayer.borderRadius || 0,
                                bottomRight: selectedLayer.borderRadius || 0,
                                bottomLeft: selectedLayer.borderRadius || 0,
                              };
                              updateSelectedLayer({ cornerRadii: { ...current, bottomRight: v } }, true);
                            }}
                            className="w-full bg-[#0a0f1c] border border-slate-700 rounded px-1.5 py-1 text-white text-center text-xs font-mono"
                          />
                        </div>
                        <div>
                          <span className="text-[9px] text-slate-400 block mb-0.5" title="Bottom-Left">BL</span>
                          <input
                            type="number"
                            min="0"
                            value={selectedLayer.cornerRadii?.bottomLeft ?? selectedLayer.borderRadius ?? 0}
                            onChange={(e) => {
                              const v = Math.max(0, Number(e.target.value));
                              const current = selectedLayer.cornerRadii || {
                                topLeft: selectedLayer.borderRadius || 0,
                                topRight: selectedLayer.borderRadius || 0,
                                bottomRight: selectedLayer.borderRadius || 0,
                                bottomLeft: selectedLayer.borderRadius || 0,
                              };
                              updateSelectedLayer({ cornerRadii: { ...current, bottomLeft: v } }, true);
                            }}
                            className="w-full bg-[#0a0f1c] border border-slate-700 rounded px-1.5 py-1 text-white text-center text-xs font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Image Properties & Upload Section */}
                {(selectedLayer.type === 'image' || selectedLayer.imageUrl) && (
                  <div className="space-y-3 pt-3 border-t border-slate-700/60">
                    <h5 className="text-[11px] font-bold uppercase tracking-wider text-indigo-400 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>Image Layer Media</span>
                      </span>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-indigo-900/60 text-indigo-300 font-mono">
                        IMAGE
                      </span>
                    </h5>

                    {/* Image Preview & Upload Controls */}
                    <div className="p-3 rounded-xl bg-[#0b101d] border border-slate-700/80 space-y-3">
                      {selectedLayer.imageUrl ? (
                        <div className="relative group rounded-lg overflow-hidden bg-slate-900/80 border border-slate-700 h-28 flex items-center justify-center">
                          <img
                            src={selectedLayer.imageUrl}
                            alt="Layer Preview"
                            className="max-h-full max-w-full object-contain"
                          />
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                            <button
                              onClick={() => replaceImageInputRef.current?.click()}
                              className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded shadow cursor-pointer flex items-center gap-1"
                            >
                              <Upload className="w-3 h-3" />
                              <span>Replace</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          onClick={() => replaceImageInputRef.current?.click()}
                          className="border-2 border-dashed border-slate-700 hover:border-indigo-500 rounded-lg p-4 text-center cursor-pointer transition bg-[#080d1a]"
                        >
                          <Upload className="w-6 h-6 text-slate-500 mx-auto mb-1" />
                          <span className="text-xs font-semibold text-slate-300 block">Click to upload image</span>
                          <span className="text-[10px] text-slate-500">PNG, JPG, SVG, WebP, GIF</span>
                        </div>
                      )}

                      <div className="flex gap-2">
                        <button
                          onClick={() => replaceImageInputRef.current?.click()}
                          className="flex-1 py-1.5 px-3 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 font-semibold text-xs rounded-lg border border-indigo-500/40 transition cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>{selectedLayer.imageUrl ? 'Upload New Image' : 'Upload Image'}</span>
                        </button>
                        {selectedLayer.imageUrl && (
                          <button
                            onClick={() => updateSelectedLayer({ imageUrl: undefined }, true)}
                            className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg border border-slate-700 hover:bg-rose-950/30 transition cursor-pointer"
                            title="Clear image"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-400 block mb-1">Image URL / Data Source</label>
                        <input
                          type="text"
                          value={selectedLayer.imageUrl || ''}
                          onChange={(e) => updateSelectedLayer({ imageUrl: e.target.value, type: 'image' }, true)}
                          placeholder="https://example.com/image.png"
                          className="w-full bg-[#050811] border border-slate-700 rounded px-2 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      {/* Corner Radius for image */}
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 block mb-1">Corner Radius (px)</label>
                        <input
                          type="number"
                          value={selectedLayer.borderRadius || 0}
                          onChange={(e) => updateSelectedLayer({ borderRadius: Number(e.target.value) }, true)}
                          className="w-full bg-[#050811] border border-slate-700 rounded px-2 py-1 text-xs text-white"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {(selectedLayer.type === 'video' || selectedLayer.videoUrl) && (
                  <div className="space-y-3 pt-3 border-t border-slate-700/60">
                    <h5 className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                      <Film className="w-3.5 h-3.5" /> Video Layer Media
                    </h5>
                    <div className="p-3 rounded-xl bg-[#0b101d] border border-slate-700/80 space-y-3">
                      {selectedLayer.videoUrl ? (
                        <video
                          key={selectedLayer.videoUrl}
                          src={selectedLayer.videoUrl}
                          controls
                          muted
                          loop={selectedLayer.videoLoop !== false}
                          playsInline
                          className="w-full max-h-40 rounded bg-black object-contain"
                        />
                      ) : (
                        <div className="text-xs text-slate-400">No video selected.</div>
                      )}
                      {selectedLayer.videoName && (
                        <div className="truncate text-[10px] text-slate-400" title={selectedLayer.videoName}>
                          {selectedLayer.videoName}
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => replaceVideoFileInputRef.current?.click()}
                          className="flex-1 py-1.5 px-3 bg-emerald-700 hover:bg-emerald-600 text-white font-semibold text-xs rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Upload className="w-3.5 h-3.5" /> Replace Video
                        </button>
                        {selectedLayer.videoUrl && (
                          <button
                            type="button"
                            onClick={() => updateSelectedLayer({ videoUrl: undefined, videoName: undefined }, true)}
                            title="Clear video from this layer"
                            className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg border border-slate-700 hover:bg-rose-950/30 transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      <label className="flex items-center justify-between gap-2 text-xs text-slate-300">
                        <span>Fit</span>
                        <select
                          value={selectedLayer.videoFit || 'cover'}
                          onChange={(e) => updateSelectedLayer({ videoFit: e.target.value as CanvasLayer['videoFit'] }, true)}
                          className="bg-[#050811] border border-slate-700 rounded px-2 py-1 text-xs text-white"
                        >
                          <option value="cover">Cover</option>
                          <option value="contain">Contain</option>
                          <option value="fill">Stretch</option>
                        </select>
                      </label>
                      <label className="flex items-center gap-2 text-xs text-slate-300">
                        <input
                          type="checkbox"
                          checked={selectedLayer.videoLoop !== false}
                          onChange={(e) => updateSelectedLayer({ videoLoop: e.target.checked }, true)}
                        />
                        Loop playback
                      </label>
                      <p className="text-[10px] text-slate-500">Muted, looping clip. MP4 H.264 and WebM have the broadest browser support.</p>
                    </div>
                  </div>
                )}

                {/* Dynamic Data Binding */}
                <div className="pt-3 border-t border-slate-800">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Playout Data Binding Field
                  </label>
                  <input
                    type="text"
                    value={selectedLayer.dataFieldKey || ''}
                    onChange={(e) => updateSelectedLayer({ dataFieldKey: e.target.value }, true)}
                    placeholder="e.g. title, subtitle, score"
                    className="w-full bg-[#050811] border border-slate-700 rounded px-2 py-1.5 text-xs text-white"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Overrides layer value dynamically from live playout rundown
                  </span>
                </div>

                {/* Slideshow Properties Panel */}
                {(selectedLayer.type === 'slideshow' || (selectedLayer.slides && selectedLayer.slides.length > 0)) && (
                  <div className="pt-3 border-t border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                        <Film className="w-3.5 h-3.5" />
                        <span>Slideshow Studio Settings</span>
                      </label>
                      <span className="text-[10px] font-mono text-slate-400">
                        {selectedLayer.slides?.length || 0} slides
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingSlideshowLayer(selectedLayer);
                        setIsSlideshowGeneratorOpen(true);
                      }}
                      className="w-full py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-sm"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      <span>Open Slideshow Generator</span>
                    </button>

                    {/* Transition Animation */}
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                        Transition Animation
                      </label>
                      <select
                        value={selectedLayer.slideshowTransition || 'crossfade'}
                        onChange={(e) => updateSelectedLayer({ slideshowTransition: e.target.value as any }, true)}
                        className="w-full bg-[#050811] border border-slate-700 rounded px-2 py-1.5 text-xs text-white"
                      >
                        <option value="crossfade">Smooth Crossfade</option>
                        <option value="slide_left">Slide Left (Sports / Dynamic)</option>
                        <option value="slide_right">Slide Right</option>
                        <option value="slide_up">Slide Up (Briefing)</option>
                        <option value="slide_down">Slide Down</option>
                        <option value="zoom_in">Cinematic Zoom In</option>
                        <option value="wipe">Wipe Reveal</option>
                        <option value="pop_in">Elastic Pop</option>
                        <option value="flip">3D Card Flip</option>
                      </select>
                    </div>

                    {/* Timing */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                          <span>Dwell Time</span>
                          <span className="font-mono text-indigo-400 font-bold">{selectedLayer.slideDuration || 5}s</span>
                        </div>
                        <input
                          type="range"
                          min="1.5"
                          max="15"
                          step="0.5"
                          value={selectedLayer.slideDuration || 5}
                          onChange={(e) => updateSelectedLayer({ slideDuration: Number(e.target.value) }, true)}
                          className="w-full accent-indigo-500"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                          <span>Trans Speed</span>
                          <span className="font-mono text-indigo-400 font-bold">{selectedLayer.transitionDuration || 0.8}s</span>
                        </div>
                        <input
                          type="range"
                          min="0.2"
                          max="2.0"
                          step="0.1"
                          value={selectedLayer.transitionDuration || 0.8}
                          onChange={(e) => updateSelectedLayer({ transitionDuration: Number(e.target.value) }, true)}
                          className="w-full accent-indigo-500"
                        />
                      </div>
                    </div>

                    {/* Fit Mode */}
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                        Scaling Mode
                      </label>
                      <div className="grid grid-cols-3 gap-1">
                        {(['cover', 'contain', 'fill'] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => updateSelectedLayer({ fitMode: m }, true)}
                            className={`py-1 px-1.5 rounded text-[10px] font-bold uppercase border transition cursor-pointer ${
                              (selectedLayer.fitMode || 'cover') === m
                                ? 'bg-indigo-600 text-white border-indigo-400'
                                : 'bg-[#0f172a] text-slate-400 border-slate-800'
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Show Captions */}
                    <div className="flex items-center justify-between p-2 rounded bg-[#090e1c] border border-slate-800">
                      <span className="text-[11px] text-slate-300">Show Lower Captions</span>
                      <input
                        type="checkbox"
                        checked={selectedLayer.showCaptions !== false}
                        onChange={(e) => updateSelectedLayer({ showCaptions: e.target.checked }, true)}
                        className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                      />
                    </div>
                  </div>
                )}

                {/* News Ticker Story Separator Image (Rectangle) */}
                {(selectedLayer.type === 'ticker_text' ||
                  selectedLayer.dataFieldKey === 'ticker' ||
                  currentGraphic?.category === 'ticker' ||
                  selectedLayer.name.toLowerCase().includes('ticker') ||
                  selectedLayer.name.toLowerCase().includes('crawl')) && (
                  <div className="pt-3 border-t border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
                        Ticker Story Separator (Rectangle)
                      </label>
                      <span className="text-[9px] font-mono text-slate-400">Badge / Logo</span>
                    </div>

                    <div className="flex items-center gap-3 bg-[#060a14] p-2.5 rounded-lg border border-slate-800">
                      {/* Current Separator Preview (Explicitly a Rectangle, not a square) */}
                      <div className="w-16 h-9 rounded bg-[#0b101f] border border-indigo-500/40 flex items-center justify-center p-1 shrink-0 overflow-hidden shadow-inner">
                        <img
                          src={selectedLayer.separatorImage || '/ticker-separator.svg'}
                          alt="Story Separator"
                          className="w-full h-full object-contain"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5 flex-1">
                        <button
                          type="button"
                          onClick={() => tickerSeparatorInputRef.current?.click()}
                          className="px-2.5 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[11px] transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          <Upload className="w-3 h-3" />
                          <span>Upload Separator Image</span>
                        </button>

                        {selectedLayer.separatorImage && selectedLayer.separatorImage !== '/ticker-separator.svg' && (
                          <button
                            type="button"
                            onClick={() => updateSelectedLayer({ separatorImage: '/ticker-separator.svg' }, true)}
                            className="px-2 py-0.5 rounded bg-[#131d35] hover:bg-[#1a2744] text-slate-300 text-[10px] border border-[#1e293b] transition cursor-pointer"
                          >
                            Reset to Default Seal
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-500">
                      Horizontal rectangular badge that scrolls seamlessly between individual news ticker stories.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* STYLES & FX TAB */}
            {activeTab === 'styles' && selectedLayer && (
              <div className="space-y-4 text-xs">
                {/* Linear Gradient Fill */}
                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] font-bold text-slate-200 uppercase tracking-wider">
                      Linear Gradient
                    </span>
                    <input
                      type="checkbox"
                      checked={Boolean(selectedLayer.gradient)}
                      onChange={(e) =>
                        updateSelectedLayer(
                          {
                            gradient: e.target.checked
                              ? {
                                  type: 'linear',
                                  from: selectedLayer.backgroundColor || '#3b82f6',
                                  to: '#1d4ed8',
                                  direction: 'to-r',
                                }
                              : undefined,
                          },
                          true
                        )
                      }
                      className="cursor-pointer"
                    />
                  </div>

                  {selectedLayer.gradient && (
                    <div className="space-y-2 pt-2">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] text-slate-400 block">From</label>
                          <input
                            type="color"
                            value={selectedLayer.gradient.from}
                            onChange={(e) =>
                              updateSelectedLayer({
                                gradient: { ...selectedLayer.gradient!, from: e.target.value },
                              })
                            }
                            className="w-full h-7 rounded cursor-pointer bg-transparent"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 block">To</label>
                          <input
                            type="color"
                            value={selectedLayer.gradient.to}
                            onChange={(e) =>
                              updateSelectedLayer({
                                gradient: { ...selectedLayer.gradient!, to: e.target.value },
                              })
                            }
                            className="w-full h-7 rounded cursor-pointer bg-transparent"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Drop Shadow Effect */}
                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] font-bold text-slate-200 uppercase tracking-wider">
                      Drop Shadow FX
                    </span>
                    <input
                      type="checkbox"
                      checked={Boolean(selectedLayer.dropShadow?.enabled)}
                      onChange={(e) =>
                        updateSelectedLayer(
                          {
                            dropShadow: {
                              enabled: e.target.checked,
                              blur: 10,
                              offsetX: 0,
                              offsetY: 6,
                              color: 'rgba(0,0,0,0.8)',
                            },
                          },
                          true
                        )
                      }
                      className="cursor-pointer"
                    />
                  </div>

                  {selectedLayer.dropShadow?.enabled && (
                    <div className="grid grid-cols-2 gap-2 pt-2">
                      <div>
                        <label className="text-[10px] text-slate-400 block">Blur (px)</label>
                        <input
                          type="number"
                          value={selectedLayer.dropShadow.blur}
                          onChange={(e) =>
                            updateSelectedLayer({
                              dropShadow: { ...selectedLayer.dropShadow!, blur: Number(e.target.value) },
                            })
                          }
                          className="w-full bg-[#050811] border border-slate-700 rounded px-2 py-1 text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block">Offset Y</label>
                        <input
                          type="number"
                          value={selectedLayer.dropShadow.offsetY}
                          onChange={(e) =>
                            updateSelectedLayer({
                              dropShadow: { ...selectedLayer.dropShadow!, offsetY: Number(e.target.value) },
                            })
                          }
                          className="w-full bg-[#050811] border border-slate-700 rounded px-2 py-1 text-white"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* 3D Extrusion Effect (for Text) */}
                {selectedLayer.type === 'text' && (
                  <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-bold text-slate-200 uppercase tracking-wider">
                        3D Extrusion Bevel
                      </span>
                      <input
                        type="checkbox"
                        checked={Boolean(selectedLayer.extrusion3D?.enabled)}
                        onChange={(e) =>
                          updateSelectedLayer(
                            {
                              extrusion3D: {
                                enabled: e.target.checked,
                                depth: 4,
                                color: '#000000',
                                directionAngle: 45,
                              },
                            },
                            true
                          )
                        }
                        className="cursor-pointer"
                      />
                    </div>

                    {selectedLayer.extrusion3D?.enabled && (
                      <div className="grid grid-cols-2 gap-2 pt-2">
                        <div>
                          <label className="text-[10px] text-slate-400 block">Depth</label>
                          <input
                            type="number"
                            value={selectedLayer.extrusion3D.depth}
                            onChange={(e) =>
                              updateSelectedLayer({
                                extrusion3D: {
                                  ...selectedLayer.extrusion3D!,
                                  depth: Number(e.target.value),
                                },
                              })
                            }
                            className="w-full bg-[#050811] border border-slate-700 rounded px-2 py-1 text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 block">Color</label>
                          <input
                            type="color"
                            value={selectedLayer.extrusion3D.color}
                            onChange={(e) =>
                              updateSelectedLayer({
                                extrusion3D: {
                                  ...selectedLayer.extrusion3D!,
                                  color: e.target.value,
                                },
                              })
                            }
                            className="w-full h-7 rounded cursor-pointer bg-transparent"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ANIMATION TIMELINE TAB */}
            {activeTab === 'animation' && (
              <div className="space-y-4 text-xs">
                {/* Preview Play Buttons */}
                <div className="flex gap-2">
                  <button
                    onClick={handlePreviewAnimation}
                    className="flex-1 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Test In</span>
                  </button>
                  <button
                    onClick={handlePreviewTakeOut}
                    className="flex-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[11px] cursor-pointer"
                  >
                    Test Out
                  </button>
                </div>

                {/* Transition IN */}
                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2.5">
                  <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider block">
                    Entrance Transition (IN)
                  </span>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Motion Style</label>
                    <select
                      value={normalizeInAnimation(safeGraphicAnimation.inAnimation)}
                      onChange={(e) =>
                        commitToHistory({
                          ...currentGraphic,
                          animation: {
                            ...safeGraphicAnimation,
                            inAnimation: e.target.value as any,
                          },
                        })
                      }
                      className="w-full bg-[#050811] border border-slate-700 text-white rounded px-2 py-1 text-xs"
                    >
                      {IN_ANIMATION_GROUPS.map((grp) => (
                        <optgroup key={grp.group} label={grp.group}>
                          {grp.options.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">Duration (s)</label>
                      <input
                        type="number"
                        step="0.05"
                        value={safeGraphicAnimation.inDuration}
                        onChange={(e) =>
                          commitToHistory({
                            ...currentGraphic,
                            animation: {
                              ...safeGraphicAnimation,
                              inDuration: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full bg-[#050811] border border-slate-700 rounded px-2 py-1 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">GSAP Easing</label>
                      <select
                        value={safeGraphicAnimation.inEase}
                        onChange={(e) =>
                          commitToHistory({
                            ...currentGraphic,
                            animation: {
                              ...safeGraphicAnimation,
                              inEase: e.target.value as EasingCurve,
                            },
                          })
                        }
                        className="w-full bg-[#050811] border border-slate-700 text-white rounded px-2 py-1"
                      >
                        <option value="power2.out">Power2 Out</option>
                        <option value="back.out(1.7)">Back Out (Overshoot)</option>
                        <option value="elastic.out(1, 0.3)">Elastic Broadcast</option>
                        <option value="expo.out">Expo Snappy</option>
                        <option value="linear">Linear</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Transition OUT */}
                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2.5">
                  <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider block">
                    Exit Transition (OUT)
                  </span>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">Exit Style</label>
                    <select
                      value={normalizeOutAnimation(safeGraphicAnimation.outAnimation)}
                      onChange={(e) =>
                        commitToHistory({
                          ...currentGraphic,
                          animation: {
                            ...safeGraphicAnimation,
                            outAnimation: e.target.value as any,
                          },
                        })
                      }
                      className="w-full bg-[#050811] border border-slate-700 text-white rounded px-2 py-1 text-xs"
                    >
                      {OUT_ANIMATION_GROUPS.map((grp) => (
                        <optgroup key={grp.group} label={grp.group}>
                          {grp.options.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                </div>

                {/* CONTINUOUS MOTION (Selected Layer) */}
                <div className="p-3 rounded-xl bg-slate-900/80 border border-emerald-900/60 space-y-2">
                  <span className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider block">
                    Continuous Motion
                  </span>
                  {selectedLayer ? (
                    <>
                      <select
                        value={safeLayerAnimation.loop || 'none'}
                        onChange={(e) =>
                          updateSelectedLayer({ animation: { ...safeLayerAnimation, loop: e.target.value as LayerLoopType } }, true)
                        }
                        className="w-full bg-[#050811] border border-slate-700 text-white rounded px-2 py-1 text-xs"
                      >
                        <option value="none">None</option>
                        <optgroup label="Rotation">
                          <option value="rotate">Rotate (clockwise)</option>
                          <option value="rotate_reverse">Rotate (counter-clockwise)</option>
                          <option value="swing">Swing</option>
                          <option value="wiggle">Wiggle</option>
                          <option value="flip">Flip (turn around)</option>
                        </optgroup>
                        <optgroup label="Scale & Fade">
                          <option value="pulse">Pulse</option>
                          <option value="breathe">Breathe (fade)</option>
                          <option value="blink">Blink</option>
                        </optgroup>
                        <optgroup label="Position">
                          <option value="float">Float</option>
                          <option value="bounce">Bounce</option>
                          <option value="drift">Drift</option>
                          <option value="shake">Shake</option>
                        </optgroup>
                        <optgroup label="Crawl (scrolls across screen)">
                          <option value="crawl_left">Crawl Left</option>
                          <option value="crawl_right">Crawl Right</option>
                          <option value="crawl_up">Crawl Up</option>
                          <option value="crawl_down">Crawl Down</option>
                        </optgroup>
                      </select>
                      {safeLayerAnimation.loop && safeLayerAnimation.loop !== 'none' && (
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[9px] text-slate-400 block mb-0.5">Speed</label>
                            <input
                              type="number" step="0.1" min="0.1" max="10"
                              value={safeLayerAnimation.loopSpeed}
                              onChange={(e) => updateSelectedLayer({ animation: { ...safeLayerAnimation, loopSpeed: Math.max(0.1, Number(e.target.value)) } })}
                              className="w-full bg-[#050811] border border-slate-700 rounded px-2 py-1 text-white text-xs"
                            />
                          </div>
                          <div>
                            <label className="text-[9px] text-slate-400 block mb-0.5">Intensity</label>
                            <input
                              type="number" step="0.1" min="0.1" max="5"
                              value={safeLayerAnimation.loopIntensity}
                              onChange={(e) => updateSelectedLayer({ animation: { ...safeLayerAnimation, loopIntensity: Math.max(0.1, Number(e.target.value)) } })}
                              className="w-full bg-[#050811] border border-slate-700 rounded px-2 py-1 text-white text-xs"
                            />
                          </div>
                        </div>
                      )}
                      {safeLayerAnimation.loop && safeLayerAnimation.loop !== 'none' && (
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[9px] text-slate-400 block mb-0.5">Start delay (s)</label>
                            <input
                              type="number" step="0.5" min="0"
                              value={safeLayerAnimation.loopDelay ?? 0}
                              onChange={(e) => updateSelectedLayer({ animation: { ...safeLayerAnimation, loopDelay: Math.max(0, Number(e.target.value)) } })}
                              className="w-full bg-[#050811] border border-slate-700 rounded px-2 py-1 text-white text-xs"
                            />
                          </div>
                          <div>
                            <label className="text-[9px] text-slate-400 block mb-0.5">Run for (s, 0 = forever)</label>
                            <input
                              type="number" step="0.5" min="0"
                              value={safeLayerAnimation.loopDuration ?? 0}
                              onChange={(e) => updateSelectedLayer({ animation: { ...safeLayerAnimation, loopDuration: Math.max(0, Number(e.target.value)) } })}
                              className="w-full bg-[#050811] border border-slate-700 rounded px-2 py-1 text-white text-xs"
                            />
                          </div>
                        </div>
                      )}
                      <span className="text-[10px] text-slate-500">Runs continuously on text, images and shapes while the graphic is on screen.</span>
                    </>
                  ) : (
                    <span className="text-[10px] text-slate-400">Select a layer to add continuous motion.</span>
                  )}
                </div>

                {/* PER-LAYER ANIMATION CHOREOGRAPHY (Selected Layer) */}
                <div className="p-3 rounded-xl bg-slate-900/80 border border-indigo-900/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-bold text-indigo-300 uppercase tracking-wider block">
                        Per-Layer Choreography
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {selectedLayer ? `Layer: ${selectedLayer.name}` : 'Select a layer to customize timing'}
                      </span>
                    </div>
                    {selectedLayer && (
                      <input
                        type="checkbox"
                        checked={Boolean(safeLayerAnimation.enabled)}
                        onChange={(e) =>
                          updateSelectedLayer(
                            {
                              animation: {
                                ...safeLayerAnimation,
                                enabled: e.target.checked,
                              },
                            },
                            true
                          )
                        }
                        className="cursor-pointer"
                        title="Enable independent animation timing for this layer"
                      />
                    )}
                  </div>

                  {selectedLayer && safeLayerAnimation.enabled ? (
                    <div className="space-y-3 pt-2 border-t border-indigo-900/40">
                      {/* Layer IN Choreography */}
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">
                          Layer Entrance (IN)
                        </span>
                        <div>
                          <label className="text-[9px] text-slate-400 block mb-0.5">Motion Type</label>
                          <select
                            value={normalizeInAnimation(safeLayerAnimation.inAnimation)}
                            onChange={(e) =>
                              updateSelectedLayer({
                                animation: {
                                  ...safeLayerAnimation,
                                  inAnimation: e.target.value as AnimationType,
                                },
                              })
                            }
                            className="w-full bg-[#050811] border border-slate-700 text-white rounded px-2 py-1 text-xs"
                          >
                            {IN_ANIMATION_GROUPS.map((grp) => (
                              <optgroup key={grp.group} label={grp.group}>
                                {grp.options.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </optgroup>
                            ))}
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[9px] text-slate-400 block mb-0.5">Duration (s)</label>
                            <input
                              type="number"
                              step="0.05"
                              min="0"
                              value={safeLayerAnimation.inDuration}
                              onChange={(e) =>
                                updateSelectedLayer({
                                  animation: {
                                    ...safeLayerAnimation,
                                    inDuration: Number(e.target.value),
                                  },
                                })
                              }
                              className="w-full bg-[#050811] border border-slate-700 rounded px-2 py-1 text-white text-xs"
                            />
                          </div>
                          <div>
                            <label className="text-[9px] text-slate-400 block mb-0.5">Delay (s)</label>
                            <input
                              type="number"
                              step="0.05"
                              min="0"
                              value={safeLayerAnimation.inDelay}
                              onChange={(e) =>
                                updateSelectedLayer({
                                  animation: {
                                    ...safeLayerAnimation,
                                    inDelay: Number(e.target.value),
                                  },
                                })
                              }
                              className="w-full bg-[#050811] border border-slate-700 text-amber-300 font-mono rounded px-2 py-1 text-xs"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Layer OUT Choreography */}
                      <div className="space-y-1.5 pt-2 border-t border-slate-800">
                        <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">
                          Layer Exit (OUT)
                        </span>
                        <div>
                          <label className="text-[9px] text-slate-400 block mb-0.5">Exit Motion</label>
                          <select
                            value={normalizeOutAnimation(safeLayerAnimation.outAnimation)}
                            onChange={(e) =>
                              updateSelectedLayer({
                                animation: {
                                  ...safeLayerAnimation,
                                  outAnimation: e.target.value as AnimationType,
                                },
                              })
                            }
                            className="w-full bg-[#050811] border border-slate-700 text-white rounded px-2 py-1 text-xs"
                          >
                            {OUT_ANIMATION_GROUPS.map((grp) => (
                              <optgroup key={grp.group} label={grp.group}>
                                {grp.options.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </optgroup>
                            ))}
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[9px] text-slate-400 block mb-0.5">Duration (s)</label>
                            <input
                              type="number"
                              step="0.05"
                              min="0"
                              value={safeLayerAnimation.outDuration}
                              onChange={(e) =>
                                updateSelectedLayer({
                                  animation: {
                                    ...safeLayerAnimation,
                                    outDuration: Number(e.target.value),
                                  },
                                })
                              }
                              className="w-full bg-[#050811] border border-slate-700 rounded px-2 py-1 text-white text-xs"
                            />
                          </div>
                          <div>
                            <label className="text-[9px] text-slate-400 block mb-0.5">Delay (s)</label>
                            <input
                              type="number"
                              step="0.05"
                              min="0"
                              value={safeLayerAnimation.outDelay}
                              onChange={(e) =>
                                updateSelectedLayer({
                                  animation: {
                                    ...safeLayerAnimation,
                                    outDelay: Number(e.target.value),
                                  },
                                })
                              }
                              className="w-full bg-[#050811] border border-slate-700 text-amber-300 font-mono rounded px-2 py-1 text-xs"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-[10px] text-slate-500 bg-[#050811] p-2 rounded border border-slate-800">
                      {selectedLayer 
                        ? 'Check the box above to customize independent entrance delay, exit delay, and motion for this layer.' 
                        : 'Select any layer on canvas to configure individual delay and animation choreography.'}
                    </div>
                  )}
                </div>
              </div>
            )}
            {/* End of Properties Inspector */}
          </div>
        </div>
      </div>
      {/* Save Graphic Modal with Custom Name Option */}
      {isSaveNameModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0b1120] border border-slate-700/80 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-[#0e1628]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                  <Save className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Save Graphic</h3>
                  <p className="text-[11px] text-slate-400">Assign a name and TV program profile</p>
                </div>
              </div>
              <button
                type="button"
                id="btn-close-save-modal"
                onClick={() => setIsSaveNameModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleConfirmSaveGraphic} className="p-5 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1.5 flex items-center justify-between">
                  <span>Graphic Name</span>
                  <span className="text-[10px] text-slate-500 font-normal">Shown in Playout Rundown</span>
                </label>
                <input
                  type="text"
                  id="input-save-graphic-name"
                  autoFocus
                  value={saveGraphicNameInput}
                  onChange={(e) => setSaveGraphicNameInput(e.target.value)}
                  placeholder="e.g. Breaking News Lower Third, Sponsor Banner..."
                  className="w-full bg-[#050811] border border-slate-700 focus:border-emerald-500 rounded-lg px-3 py-2 text-sm text-white font-medium focus:outline-none transition"
                />
              </div>

              {/* TV Program Profile Assignment */}
              {programs.length > 0 && (
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1.5 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Tv className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Save in TV Program Profile</span>
                    </span>
                    <span className="text-[10px] text-emerald-400 font-normal">Kept until deleted</span>
                  </label>
                  <select
                    id="select-save-program"
                    value={saveGraphicTargetProgramId}
                    onChange={(e) => setSaveGraphicTargetProgramId(e.target.value)}
                    className="w-full bg-[#050811] border border-slate-700 focus:border-indigo-500 rounded-lg px-3 py-2 text-xs text-white font-medium focus:outline-none transition cursor-pointer"
                  >
                    {programs.map((prog) => (
                      <option key={prog.id} value={prog.id} className="bg-[#0b1120] text-white">
                        {prog.name} ({prog.code || prog.category})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Template Category Selection */}
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Save to Template Category</span>
                  </span>
                  <span className="text-[10px] text-cyan-400 font-normal">Added to Templates Library</span>
                </label>
                <select
                  id="select-save-category"
                  value={saveGraphicCategory}
                  onChange={(e) => setSaveGraphicCategory(e.target.value as GraphicType)}
                  className="w-full bg-[#050811] border border-slate-700 focus:border-cyan-500 rounded-lg px-3 py-2 text-xs text-white font-medium focus:outline-none transition cursor-pointer"
                >
                  <option value="lower_third" className="bg-[#0b1120] text-white">Lower Thirds</option>
                  <option value="ticker" className="bg-[#0b1120] text-white">News Tickers (Crawl / Scroll)</option>
                  <option value="ticker_flipper" className="bg-[#0b1120] text-white">Pop-Up Flipper Tickers</option>
                  <option value="l_bar" className="bg-[#0b1120] text-white">L-Bar &amp; Squeeze Graphics</option>
                  <option value="breaking_news" className="bg-[#0b1120] text-white">Breaking News Alerts</option>
                  <option value="slideshow" className="bg-[#0b1120] text-white">Image Slideshows</option>
                  <option value="social_card" className="bg-[#0b1120] text-white">Social Media Cards</option>
                  <option value="qr_code" className="bg-[#0b1120] text-white">QR Code Bugs</option>
                  <option value="fullscreen" className="bg-[#0b1120] text-white">Full Screen Graphics</option>
                  <option value="scripture" className="bg-[#0b1120] text-white">Bible &amp; Scripture</option>
                  <option value="scorebug" className="bg-[#0b1120] text-white">Live Sports Scorebugs</option>
                  <option value="custom" className="bg-[#0b1120] text-white">Custom Broadcast Graphics</option>
                </select>
              </div>

              {/* Save as new template copy toggle */}
              <label className="bg-[#0e1628] rounded-lg p-3 border border-slate-800/80 flex items-center justify-between text-xs cursor-pointer hover:border-slate-700 transition">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={saveAsNewTemplateCopy}
                    onChange={(e) => setSaveAsNewTemplateCopy(e.target.checked)}
                    className="rounded border-slate-600 text-emerald-500 focus:ring-0 cursor-pointer"
                  />
                  <div>
                    <span className="text-slate-200 font-semibold block">Save as new template entry</span>
                    <span className="text-[10px] text-slate-400">
                      Creates a separate template in {saveGraphicCategory.replace(/_/g, ' ')} &amp; selected program. Leave unchecked to replace an app template with the same name.
                    </span>
                  </div>
                </div>
                <span className="text-slate-400 text-[11px] font-mono shrink-0">
                  {graphicLayers.length} layers
                </span>
              </label>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  id="btn-cancel-save-modal"
                  onClick={() => setIsSaveNameModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  id="btn-confirm-save-graphic"
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md transition cursor-pointer flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Graphic</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Broadcast Image Slideshow Generator Modal */}
      {isSlideshowGeneratorOpen && (
        <SlideshowGeneratorModal
          isOpen={isSlideshowGeneratorOpen}
          initialLayer={editingSlideshowLayer}
          onClose={() => {
            setIsSlideshowGeneratorOpen(false);
            setEditingSlideshowLayer(null);
          }}
          onInsertToGraphic={(newLayer) => {
            if (editingSlideshowLayer) {
              updateSelectedLayer(newLayer, true);
            } else {
              const currentList = Array.isArray(currentGraphic?.layers) ? currentGraphic.layers : [];
              let maxZ = currentList.reduce((max, l) => Math.max(max, l.zIndex), 0);
              const layerWithZ = { ...newLayer, zIndex: maxZ + 1 };
              commitToHistory({
                ...currentGraphic,
                layers: [...currentList, layerWithZ],
              });
              setSelectedLayerId(layerWithZ.id);
            }
          }}
          onCreateNewGraphic={(newGraphic) => {
            if (onCreateNewGraphic) {
              onCreateNewGraphic(newGraphic.category, newGraphic.name);
            }
          }}
        />
      )}
    </div>
  );
};
