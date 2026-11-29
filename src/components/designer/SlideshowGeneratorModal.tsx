import React, { useState, useRef, useEffect } from 'react';
import { 
  Film, 
  X, 
  Upload, 
  Plus, 
  Trash2, 
  ArrowUp, 
  ArrowDown, 
  Play, 
  Pause, 
  Sparkles, 
  Check, 
  Image as ImageIcon,
  Sliders,
  Clock,
  Layers,
  Maximize,
  Layout,
  RefreshCw,
  Copy
} from 'lucide-react';
import { CanvasLayer, GraphicItem, SlideItem } from '../../types';

export type { SlideItem };

export type SlideshowTransition = 
  | 'crossfade' 
  | 'slide_left' 
  | 'slide_right' 
  | 'slide_up' 
  | 'slide_down' 
  | 'zoom_in' 
  | 'wipe' 
  | 'pop_in' 
  | 'flip';

interface SlideshowGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInsertToGraphic: (layer: CanvasLayer) => void;
  onCreateNewGraphic?: (graphic: GraphicItem) => void;
  initialLayer?: CanvasLayer | null;
}

const STOCK_SLIDE_PRESETS: { category: string; slides: SlideItem[] }[] = [
  {
    category: 'Breaking News & Summit',
    slides: [
      {
        id: 'stock_news_1',
        url: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1600&auto=format&fit=crop&q=80',
        title: 'GLOBAL SUMMIT CONVOCATION',
        caption: 'Heads of state and key delegates open plenary deliberations on international commerce and energy policy',
      },
      {
        id: 'stock_news_2',
        url: 'https://images.unsplash.com/photo-1517048676732-d65bc937f952?w=1600&auto=format&fit=crop&q=80',
        title: 'BILATERAL ACCORD SIGNING',
        caption: 'Trade representatives ratify comprehensive bilateral market and technological cooperation frameworks',
      },
      {
        id: 'stock_news_3',
        url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1600&auto=format&fit=crop&q=80',
        title: 'DELEGATE PRESS BRIEFING',
        caption: 'Spokesperson fields questions regarding fiscal stimulus schedules and emergency security reserves',
      },
    ],
  },
  {
    category: 'Sports & Match Highlights',
    slides: [
      {
        id: 'stock_sports_1',
        url: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=1600&auto=format&fit=crop&q=80',
        title: 'OPENING MINUTE PRESS',
        caption: 'Fierce battle for midfield control as the referee signals start of crucial championship playoff',
      },
      {
        id: 'stock_sports_2',
        url: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=1600&auto=format&fit=crop&q=80',
        title: 'MATCH-WINNING FINISH',
        caption: 'Curling effort into the top right corner secures landmark victory before packed home stadium',
      },
      {
        id: 'stock_sports_3',
        url: 'https://images.unsplash.com/photo-1518091043644-c1d4457512c6?w=1600&auto=format&fit=crop&q=80',
        title: 'DECISIVE STOPPAGE SAVE',
        caption: 'Acrobatic reflex stop in the 94th minute seals victory and earns clean-sheet honors',
      },
    ],
  },
  {
    category: 'Finance & Technology',
    slides: [
      {
        id: 'stock_tech_1',
        url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=1600&auto=format&fit=crop&q=80',
        title: 'ENTERPRISE AI ARCHITECTURE',
        caption: 'Next-generation semiconductor accelerator nodes deployed across high-density data centres',
      },
      {
        id: 'stock_tech_2',
        url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1600&auto=format&fit=crop&q=80',
        title: 'MARKET LIQUIDITY EXPANSION',
        caption: 'Global trading volume surpasses quarterly benchmarks following technology sector momentum',
      },
    ],
  },
];

export const SlideshowGeneratorModal: React.FC<SlideshowGeneratorModalProps> = ({
  isOpen,
  onClose,
  onInsertToGraphic,
  onCreateNewGraphic,
  initialLayer,
}) => {
  const [slides, setSlides] = useState<SlideItem[]>(() => {
    if (initialLayer?.slides && initialLayer.slides.length > 0) {
      return initialLayer.slides.map((s) => ({
        id: s.id || `slide_${Date.now()}_${Math.random()}`,
        url: s.url,
        title: s.title || '',
        caption: s.caption || '',
        duration: s.duration,
      }));
    }
    return STOCK_SLIDE_PRESETS[0].slides;
  });

  const [transition, setTransition] = useState<SlideshowTransition>(() => {
    return initialLayer?.slideshowTransition || 'crossfade';
  });

  const [slideDuration, setSlideDuration] = useState<number>(() => {
    return initialLayer?.slideDuration || 5;
  });

  const [transitionDuration, setTransitionDuration] = useState<number>(() => {
    return initialLayer?.transitionDuration || 0.8;
  });

  const [fitMode, setFitMode] = useState<'cover' | 'contain' | 'fill'>(() => {
    return initialLayer?.fitMode || 'cover';
  });

  const [showCaptions, setShowCaptions] = useState<boolean>(() => {
    return initialLayer?.showCaptions !== undefined ? initialLayer.showCaptions : true;
  });

  const [layerName, setLayerName] = useState<string>(() => {
    return initialLayer?.name || 'Image Slideshow Carousel';
  });

  const [layoutPreset, setLayoutPreset] = useState<
    | 'broadcast_box'
    | 'fullscreen'
    | 'quarter_top_right'
    | 'quarter_bottom_right'
    | 'quarter_bottom_left'
    | 'pip_corner'
    | 'mini_widget'
    | 'lower_third'
    | 'top_banner'
    | 'bottom_banner'
    | 'vertical_sidebar'
    | 'lbar_squeeze_top_right'
  >('broadcast_box');
  const [urlInput, setUrlInput] = useState<string>('');
  const [activePreviewSlideIndex, setActivePreviewSlideIndex] = useState<number>(0);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState<boolean>(true);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Sync when initialLayer changes
  useEffect(() => {
    if (initialLayer) {
      if (initialLayer.slides && initialLayer.slides.length > 0) {
        setSlides(initialLayer.slides.map((s) => ({
          id: s.id || `slide_${Date.now()}_${Math.random()}`,
          url: s.url,
          title: s.title || '',
          caption: s.caption || '',
          duration: s.duration,
        })));
      }
      if (initialLayer.slideshowTransition) setTransition(initialLayer.slideshowTransition);
      if (initialLayer.slideDuration) setSlideDuration(initialLayer.slideDuration);
      if (initialLayer.transitionDuration) setTransitionDuration(initialLayer.transitionDuration);
      if (initialLayer.fitMode) setFitMode(initialLayer.fitMode);
      if (initialLayer.showCaptions !== undefined) setShowCaptions(initialLayer.showCaptions);
      if (initialLayer.name) setLayerName(initialLayer.name);
    }
  }, [initialLayer]);

  // Handle uploading multiple image files
  const handleFilesUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        if (dataUrl) {
          const fileNameClean = file.name.replace(/\.[^/.]+$/, '').toUpperCase();
          setSlides((prev) => [
            ...prev,
            {
              id: `upload_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
              url: dataUrl,
              title: fileNameClean,
              caption: 'Uploaded broadcast visual asset',
            },
          ]);
        }
      };
      reader.readAsDataURL(file);
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAddUrl = () => {
    if (!urlInput.trim()) return;
    setSlides((prev) => [
      ...prev,
      {
        id: `url_${Date.now()}`,
        url: urlInput.trim(),
        title: 'PHOTO ASSET',
        caption: 'Custom broadcast network media source',
      },
    ]);
    setUrlInput('');
  };

  const handleLoadStockCategory = (catSlides: SlideItem[]) => {
    setSlides(catSlides.map((s) => ({ ...s, id: `stock_${Date.now()}_${Math.random()}` })));
  };

  const handleMoveSlide = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= slides.length) return;
    const updated = [...slides];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    setSlides(updated);
  };

  const handleDeleteSlide = (index: number) => {
    setSlides((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdateSlideField = (index: number, field: 'title' | 'caption', value: string) => {
    setSlides((prev) =>
      prev.map((s, i) => (i === index ? { ...s, [field]: value } : s))
    );
  };

  // Preview cycle simulation
  useEffect(() => {
    if (!isPreviewPlaying || slides.length <= 1) return;
    const interval = setInterval(() => {
      setActivePreviewSlideIndex((prev) => (prev + 1) % slides.length);
    }, slideDuration * 1000);
    return () => clearInterval(interval);
  }, [isPreviewPlaying, slideDuration, slides.length]);

  if (!isOpen) return null;

  const getPresetDimensions = () => {
    switch (layoutPreset) {
      case 'fullscreen':
        return { x: 0, y: 0, width: 1920, height: 1080 };
      case 'quarter_top_right':
        return { x: 980, y: 50, width: 880, height: 495 };
      case 'quarter_bottom_right':
        return { x: 980, y: 520, width: 880, height: 495 };
      case 'quarter_bottom_left':
        return { x: 60, y: 520, width: 880, height: 495 };
      case 'pip_corner':
        return { x: 1360, y: 50, width: 500, height: 290 };
      case 'mini_widget':
        return { x: 1440, y: 760, width: 420, height: 240 };
      case 'lbar_squeeze_top_right':
        return { x: 1465, y: 52, width: 440, height: 263 };
      case 'lower_third':
        return { x: 60, y: 660, width: 540, height: 340 };
      case 'top_banner':
        return { x: 60, y: 30, width: 1800, height: 160 };
      case 'bottom_banner':
        return { x: 40, y: 840, width: 1840, height: 190 };
      case 'vertical_sidebar':
        return { x: 1440, y: 40, width: 440, height: 960 };
      case 'broadcast_box':
      default:
        return { x: 300, y: 180, width: 1320, height: 720 };
    }
  };

  const handleInsertToCanvas = () => {
    const coords = getPresetDimensions();
    const newLayer: CanvasLayer = {
      id: initialLayer?.id || `slideshow_${Date.now()}`,
      name: layerName,
      type: 'slideshow',
      x: initialLayer?.x !== undefined ? initialLayer.x : coords.x,
      y: initialLayer?.y !== undefined ? initialLayer.y : coords.y,
      width: initialLayer?.width || coords.width,
      height: initialLayer?.height || coords.height,
      opacity: 1,
      zIndex: initialLayer?.zIndex || 10,
      visible: true,
      slideshowTransition: transition,
      slideDuration: Number(slideDuration) || 5,
      transitionDuration: Number(transitionDuration) || 0.8,
      fitMode: fitMode,
      showCaptions: showCaptions,
      borderRadius: 8,
      slides: slides.map((s) => ({
        id: s.id,
        url: s.url,
        title: s.title,
        caption: s.caption,
        duration: s.duration,
      })),
      dropShadow: {
        enabled: true,
        blur: 16,
        offsetX: 0,
        offsetY: 8,
        color: 'rgba(0, 0, 0, 0.65)',
      },
    };

    onInsertToGraphic(newLayer);
    onClose();
  };

  const handleCreateGraphicItem = () => {
    if (!onCreateNewGraphic) return;
    const coords = getPresetDimensions();
    const newGraphic: GraphicItem = {
      id: `slideshow_graphic_${Date.now()}`,
      name: layerName || 'Broadcast Photo Gallery',
      category: 'slideshow',
      channel: 2,
      layer: 2,
      tags: ['Slideshow', 'Gallery', 'Photos', transition],
      animation: {
        inAnimation: 'fly_right',
        inDuration: 0.6,
        inDelay: 0,
        inEase: 'power2.out',
        loopAnimation: 'none',
        loopSpeed: 1,
        dataChangeAnimation: 'fade_swap',
        dataChangeDuration: 0.4,
        outAnimation: 'fly_left',
        outDuration: 0.5,
        outEase: 'power2.inOut',
      },
      dataBindings: {
        slideshowTitle: layerName.toUpperCase(),
      },
      layers: [
        {
          id: `bg_frame_${Date.now()}`,
          name: 'Slideshow Frame',
          type: 'rectangle',
          x: Math.max(0, coords.x - 20),
          y: Math.max(0, coords.y - 60),
          width: Math.min(1920, coords.width + 40),
          height: Math.min(1080, coords.height + 80),
          opacity: 0.98,
          zIndex: 1,
          visible: true,
          backgroundColor: '#070b14',
          borderColor: '#1e293b',
          borderWidth: 2,
          borderRadius: 12,
          boxShadow: '0 20px 45px rgba(0,0,0,0.8)',
        },
        {
          id: `tag_${Date.now()}`,
          name: 'Category Tag',
          type: 'badge',
          x: Math.max(0, coords.x - 20),
          y: Math.max(0, coords.y - 60),
          width: 280,
          height: 48,
          opacity: 1,
          zIndex: 2,
          visible: true,
          text: 'PHOTO SHOWCASE',
          backgroundColor: '#0284c7',
          textColor: '#ffffff',
          fontSize: 16,
          fontWeight: '900',
          borderRadius: 8,
        },
        {
          id: `slide_main_${Date.now()}`,
          name: 'Photo Carousel Layer',
          type: 'slideshow',
          x: coords.x,
          y: coords.y,
          width: coords.width,
          height: coords.height,
          opacity: 1,
          zIndex: 3,
          visible: true,
          slideshowTransition: transition,
          slideDuration: Number(slideDuration) || 5,
          transitionDuration: Number(transitionDuration) || 0.8,
          fitMode: fitMode,
          showCaptions: showCaptions,
          borderRadius: 8,
          slides: slides,
        },
      ],
    };

    onCreateNewGraphic(newGraphic);
    onClose();
  };

  const activeSlide = slides[activePreviewSlideIndex] || slides[0];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 select-none animate-in fade-in duration-200">
      <div className="bg-[#0a0f1d] border border-indigo-500/40 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-slate-100">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#1b253b] bg-[#0c1326] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 text-white">
              <Film className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-wide">
                  Image Slideshow Generator
                </h2>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-900/60 text-indigo-300 border border-indigo-700/50">
                  Broadcast CG Studio
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Upload image reels, configure animations, dwell times, and lower-third captions.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* 1. TOP ACTIONS & UPLOAD DROPZONE */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Upload Box */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-indigo-500/40 hover:border-indigo-400 rounded-xl p-4 bg-indigo-950/20 hover:bg-indigo-950/40 transition cursor-pointer flex flex-col items-center justify-center text-center group"
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                onChange={handleFilesUpload}
                className="hidden"
              />
              <div className="w-10 h-10 rounded-lg bg-indigo-600/30 group-hover:bg-indigo-600/50 text-indigo-300 flex items-center justify-center mb-2 transition">
                <Upload className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-white group-hover:text-indigo-200">
                Upload Image Slides
              </span>
              <span className="text-[10px] text-slate-400 mt-0.5">
                PNG, JPG, WebP (Select multiple files)
              </span>
            </div>

            {/* Quick URL Adder */}
            <div className="p-3.5 rounded-xl bg-[#0e1629] border border-[#1b253b] flex flex-col justify-between">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Add Image from URL
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="https://example.com/photo.jpg"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddUrl()}
                  className="flex-1 px-3 py-1.5 text-xs bg-[#080d19] border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={handleAddUrl}
                  disabled={!urlInput.trim()}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-bold transition cursor-pointer"
                >
                  Add
                </button>
              </div>
              <span className="text-[10px] text-slate-500 mt-1">
                Direct image link from cloud storage or news agency
              </span>
            </div>

            {/* Quick Presets Picker */}
            <div className="p-3.5 rounded-xl bg-[#0e1629] border border-[#1b253b] flex flex-col justify-between">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Load Preset Packs
              </label>
              <div className="flex flex-wrap gap-1.5">
                {STOCK_SLIDE_PRESETS.map((pack) => (
                  <button
                    key={pack.category}
                    type="button"
                    onClick={() => handleLoadStockCategory(pack.slides)}
                    className="px-2.5 py-1 rounded bg-[#16213b] hover:bg-indigo-600 text-slate-300 hover:text-white text-[11px] font-medium border border-slate-700/60 transition cursor-pointer"
                  >
                    {pack.category}
                  </button>
                ))}
              </div>
              <span className="text-[10px] text-slate-500 mt-1">
                High-res broadcast curated photo albums
              </span>
            </div>
          </div>

          {/* 2. LIVE PREVIEW & CONTROLS SECTION */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Live Mini Preview (Left 7 cols) */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <Play className="w-3.5 h-3.5 text-indigo-400" />
                  Live Broadcast Preview
                </span>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setIsPreviewPlaying(!isPreviewPlaying)}
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center gap-1 font-mono text-[11px]"
                  >
                    {isPreviewPlaying ? <Pause className="w-3 h-3 text-amber-400" /> : <Play className="w-3 h-3 text-emerald-400" />}
                    <span>{isPreviewPlaying ? 'Pause Cycle' : 'Play Cycle'}</span>
                  </button>
                  <span className="text-[11px] font-mono text-slate-400">
                    Live Broadcast Feed
                  </span>
                </div>
              </div>

              {/* Preview Screen - Clean outer boundary only, no image labels or numbers */}
              <div className="relative aspect-video rounded-xl overflow-hidden bg-black border-2 border-indigo-500 shadow-2xl flex items-center justify-center">
                {activeSlide ? (
                  <img
                    src={activeSlide.url}
                    alt={activeSlide.title || 'Slide'}
                    className={`w-full h-full ${
                      fitMode === 'cover'
                        ? 'object-cover'
                        : fitMode === 'contain'
                        ? 'object-contain'
                        : 'object-fill'
                    } transition-all duration-700`}
                  />
                ) : (
                  <div className="text-slate-500 text-xs flex flex-col items-center gap-2">
                    <ImageIcon className="w-8 h-8 opacity-40" />
                    <span>No slides uploaded. Upload files or select a preset pack above.</span>
                  </div>
                )}
              </div>

              {/* Slide thumbnail bar - Clean outer boundary only, no slide number overlays */}
              <div className="flex gap-2 overflow-x-auto pb-1">
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActivePreviewSlideIndex(idx)}
                    className={`relative w-20 h-12 rounded-lg overflow-hidden shrink-0 border-2 transition ${
                      activePreviewSlideIndex === idx
                        ? 'border-indigo-500 shadow-md shadow-indigo-500/30'
                        : 'border-slate-800 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={s.url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>

            {/* Animation & Timing Settings (Right 5 cols) */}
            <div className="lg:col-span-5 space-y-4 bg-[#0c1326] p-4 rounded-xl border border-[#1b253b]">
              
              <div className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2 pb-2 border-b border-[#1b253b]">
                <Sliders className="w-3.5 h-3.5 text-indigo-400" />
                Slideshow Motion & Settings
              </div>

              {/* Title & Name */}
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Layer Display Name
                </label>
                <input
                  type="text"
                  value={layerName}
                  onChange={(e) => setLayerName(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-[#080d19] border border-slate-700 rounded-lg text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Animation Transition Selection */}
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Slide Transition Animation
                </label>
                <select
                  value={transition}
                  onChange={(e) => setTransition(e.target.value as SlideshowTransition)}
                  className="w-full px-3 py-1.5 text-xs bg-[#080d19] border border-slate-700 rounded-lg text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="crossfade">✨ Smooth Crossfade (Broadcast Standard)</option>
                  <option value="slide_left">⬅️ Slide Left (Action & Sports)</option>
                  <option value="slide_right">➡️ Slide Right (Sequential)</option>
                  <option value="slide_up">⬆️ Slide Up (News Briefing)</option>
                  <option value="slide_down">⬇️ Slide Down</option>
                  <option value="zoom_in">🔍 Cinematic Zoom In (Ken Burns)</option>
                  <option value="wipe">✂️ Wipe Reveal</option>
                  <option value="pop_in">💥 Elastic Pop In</option>
                  <option value="flip">🔄 3D Card Flip</option>
                </select>
              </div>

              {/* Slide Dwell Duration & Transition Duration */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Slide Dwell Time
                    </label>
                    <span className="text-[10px] font-mono text-indigo-400 font-bold">{slideDuration}s</span>
                  </div>
                  <input
                    type="range"
                    min="1.5"
                    max="15"
                    step="0.5"
                    value={slideDuration}
                    onChange={(e) => setSlideDuration(Number(e.target.value))}
                    className="w-full accent-indigo-500 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Transition Speed
                    </label>
                    <span className="text-[10px] font-mono text-indigo-400 font-bold">{transitionDuration}s</span>
                  </div>
                  <input
                    type="range"
                    min="0.2"
                    max="2.0"
                    step="0.1"
                    value={transitionDuration}
                    onChange={(e) => setTransitionDuration(Number(e.target.value))}
                    className="w-full accent-indigo-500 cursor-pointer"
                  />
                </div>
              </div>

              {/* Image Fit Mode */}
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Image Scaling / Fit Mode
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['cover', 'contain', 'fill'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setFitMode(mode)}
                      className={`py-1.5 px-2 rounded-lg text-xs font-semibold uppercase tracking-wider border transition cursor-pointer text-center ${
                        fitMode === mode
                          ? 'bg-indigo-600 text-white border-indigo-400'
                          : 'bg-[#16213b] text-slate-300 border-slate-700 hover:bg-slate-800'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              {/* Show Captions Toggle */}
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#0e172a] border border-slate-800">
                <div>
                  <div className="text-xs font-semibold text-white">Slide Captions Bar</div>
                  <div className="text-[10px] text-slate-400">Show title & text overlay at bottom</div>
                </div>
                <input
                  type="checkbox"
                  checked={showCaptions}
                  onChange={(e) => setShowCaptions(e.target.checked)}
                  className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                />
              </div>

              {/* Layout Placement Preset */}
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Placement Dimension Preset
                </label>
                <div className="grid grid-cols-2 gap-1.5 text-center">
                  {[
                    { id: 'broadcast_box', label: 'Broadcast Box (1320x720)' },
                    { id: 'fullscreen', label: 'Fullscreen (1920x1080)' },
                    { id: 'quarter_top_right', label: 'Quarter Top-Right (880x495)' },
                    { id: 'quarter_bottom_right', label: 'Quarter Bottom-Right (880x495)' },
                    { id: 'quarter_bottom_left', label: 'Quarter Bottom-Left (880x495)' },
                    { id: 'pip_corner', label: 'Corner PIP (500x290)' },
                    { id: 'mini_widget', label: 'Mini Widget (420x240)' },
                    { id: 'lbar_squeeze_top_right', label: 'L-Bar Top-Right Slide (440x263)' },
                    { id: 'lower_third', label: 'L3 Media Card (540x340)' },
                    { id: 'top_banner', label: 'Top Banner (1800x160)' },
                    { id: 'bottom_banner', label: 'Bottom Banner Strap (1840x190)' },
                    { id: 'vertical_sidebar', label: 'Vertical Pillar (440x960)' },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setLayoutPreset(p.id as any)}
                      className={`p-1.5 rounded-lg text-[10px] font-medium border transition cursor-pointer ${
                        layoutPreset === p.id
                          ? 'bg-indigo-900/60 text-white border-indigo-500 font-bold'
                          : 'bg-[#121c33] text-slate-400 border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 3. SLIDES LIST & CAPTION EDITORS */}
          <div className="space-y-3 pt-4 border-t border-[#1b253b]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-indigo-400" />
                Slides Deck ({slides.length} Images)
              </span>
              <span className="text-[11px] text-slate-400">
                Drag or use arrows to reorder. Edit headline and caption for each slide.
              </span>
            </div>

            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {slides.map((s, idx) => (
                <div
                  key={s.id}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-[#0c1326] border border-[#1b253b] hover:border-indigo-500/50 transition group"
                >
                  {/* Thumbnail */}
                  <div className="w-16 h-12 rounded-lg bg-black border border-slate-700 overflow-hidden shrink-0">
                    <img src={s.url} alt="" className="w-full h-full object-cover" />
                  </div>

                  {/* Inputs */}
                  <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Slide Title / Tag (e.g. BREAKING NEWS)"
                      value={s.title}
                      onChange={(e) => handleUpdateSlideField(idx, 'title', e.target.value)}
                      className="px-2.5 py-1 text-xs bg-[#080d19] border border-slate-700 rounded-lg text-sky-400 font-bold focus:outline-none focus:border-indigo-500"
                    />
                    <input
                      type="text"
                      placeholder="Slide Caption Description..."
                      value={s.caption}
                      onChange={(e) => handleUpdateSlideField(idx, 'caption', e.target.value)}
                      className="px-2.5 py-1 text-xs bg-[#080d19] border border-slate-700 rounded-lg text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  {/* Ordering & Delete */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleMoveSlide(idx, 'up')}
                      disabled={idx === 0}
                      title="Move slide up"
                      className="w-7 h-7 rounded bg-[#16213b] hover:bg-slate-700 disabled:opacity-30 text-slate-300 flex items-center justify-center transition cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveSlide(idx, 'down')}
                      disabled={idx === slides.length - 1}
                      title="Move slide down"
                      className="w-7 h-7 rounded bg-[#16213b] hover:bg-slate-700 disabled:opacity-30 text-slate-300 flex items-center justify-center transition cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSlide(idx)}
                      title="Remove slide"
                      className="w-7 h-7 rounded bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 flex items-center justify-center transition cursor-pointer ml-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {slides.length === 0 && (
                <div className="p-8 text-center text-slate-500 border border-dashed border-slate-800 rounded-xl">
                  No slides in deck. Upload files or select a preset above.
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Footer Buttons */}
        <div className="px-6 py-4 border-t border-[#1b253b] bg-[#0c1326] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <span>Ready to render with GPU accelerated hardware transitions</span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition cursor-pointer"
            >
              Cancel
            </button>

            {onCreateNewGraphic && (
              <button
                type="button"
                onClick={handleCreateGraphicItem}
                disabled={slides.length === 0}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-lg shadow-purple-600/20"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Save as New Graphic</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleInsertToCanvas}
              disabled={slides.length === 0}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-lg shadow-indigo-600/30"
            >
              <Check className="w-4 h-4" />
              <span>Insert Slideshow Layer</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
