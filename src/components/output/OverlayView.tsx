import React, { useEffect, useRef, useState } from 'react';
import { RundownItem, OutputConfig } from '../../types';
import { BroadcastRenderer } from '../../engine/renderEngine';
import { animationPipeline } from '../../engine/animationPipeline';
import {
  isNewsBoardGraphic,
  shouldAnimateGraphicDataChange,
} from '../../utils/lowerThirdStories';
import { broadcastClient } from '../../websocket/client';
import { DEFAULT_GRAPHIC_PRESETS } from '../../engine/presets';
import { TimeZoneScrollOverlay } from './TimeZoneScrollOverlay';
import { frameCaptureEngine } from '../../engine/frameCaptureEngine';

export const OverlayView: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<BroadcastRenderer | null>(null);

  // Parse URL search parameters - Everything is strictly Alpha Output
  const [urlParams] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const rawChannel = (params.get('channel') || params.get('stream') || params.get('feed') || params.get('mode') || '').toLowerCase();
      let namedChannel: 'program' | 'preview' | 'clean' | 'fill' | 'key' = 'program';
      let numericChannel: number | null = null;

      if (['program', 'preview', 'clean', 'fill', 'key'].includes(rawChannel)) {
        namedChannel = rawChannel as any;
      } else if (rawChannel === 'alpha_mask' || rawChannel === 'mask') {
        namedChannel = 'key';
      } else if (params.get('channel') && !isNaN(parseInt(params.get('channel')!, 10))) {
        numericChannel = parseInt(params.get('channel')!, 10);
      }

      return {
        forcedBg: 'transparent' as const,
        namedChannel,
        numericChannel,
        lite: ['1', 'true'].includes((params.get('lite') || '').toLowerCase()),
        graphicId: params.get('graphicId') || '',
        rundownItemId: params.get('rundownItemId') || '',
        isTimezone: params.get('mode') === 'timezone' || params.get('type') === 'timezone' || params.get('view') === 'timezone',
      };
    }
    return { forcedBg: 'transparent' as const, namedChannel: 'program' as const, numericChannel: null, lite: false, graphicId: '', rundownItemId: '', isTimezone: false };
  });

  const [outputConfig, setOutputConfig] = useState<OutputConfig>(() => {
    return {
      resolution: '1080p60',
      width: 1920,
      height: 1080,
      fps: 60,
      backgroundMode: 'transparent',
      showSafeAreas: false,
      safeAreaMargin: 80,
      decklinkOnline: false,
    };
  });

  // Track active on-air rundown items & cued item (defaults to DreamTV Clock & Sky News Ticker)
  const [onAirItems, setOnAirItems] = useState<RundownItem[]>(() => {
    // The overlay starts blank and only shows what the studio takes on air
    return [];
  });
  const [rundownItems, setRundownItems] = useState<RundownItem[]>([]);
  const [cuedItem, setCuedItem] = useState<RundownItem | null>(null);

  const [wsOnline, setWsOnline] = useState<boolean>(true);

  const onAirItemsRef = useRef<RundownItem[]>(onAirItems);
  onAirItemsRef.current = onAirItems;

  const rundownItemsRef = useRef<RundownItem[]>(rundownItems);
  rundownItemsRef.current = rundownItems;

  const cuedItemRef = useRef<RundownItem | null>(cuedItem);
  cuedItemRef.current = cuedItem;

  const outputConfigRef = useRef<OutputConfig>(outputConfig);
  outputConfigRef.current = outputConfig;

  const urlParamsRef = useRef(urlParams);
  urlParamsRef.current = urlParams;

  // Only replace state when it actually changed and nothing on air is mid-animation,
  // otherwise periodic syncs restart or flash the graphics.
  const onAirSignature = (items: any[]) =>
    JSON.stringify(items.map((i) => [i.id, i.graphic?.id, i.overrideData, i.graphic?.layers]));
  const applyOnAir = (incoming: any[]) => {
    const next = incoming.map((item: any) => ({ ...item, state: 'ON_AIR' }));
    const current = onAirItemsRef.current;
    if (onAirSignature(next) === onAirSignature(current)) return;
    const animating = current.some((i) => i.graphic?.id && animationPipeline.isAnimating(i.graphic.id));
    if (animating) return;
    setOnAirItems(next);
  };
  const applyRundown = (incoming: any[]) => {
    if (JSON.stringify(incoming) === JSON.stringify(rundownItemsRef.current)) return;
    setRundownItems(incoming);
  };

  // Set explicit document and body background style to 100% alpha transparent for broadcast video mixing
  useEffect(() => {
    const prevBodyBg = document.body.style.backgroundColor;
    const prevHtmlBg = document.documentElement.style.backgroundColor;

    // Everything is 100% straight alpha transparent output
    document.body.style.backgroundColor = 'transparent';
    document.documentElement.style.backgroundColor = 'transparent';
    document.body.style.margin = '0';
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.backgroundColor = prevBodyBg;
      document.documentElement.style.backgroundColor = prevHtmlBg;
    };
  }, []);

  // Initial fetch from /api/state and send REQUEST_FULL_STATE
  useEffect(() => {
    const isItemPage = Boolean(urlParamsRef.current.rundownItemId);

    const fetchServerState = async () => {
      try {
        const res = await fetch('/api/state');
        if (res.ok) {
          const data = await res.json();
          if (data.rundown && Array.isArray(data.rundown)) {
            applyRundown(data.rundown);
          }
          if (data.onAirItems && Array.isArray(data.onAirItems) && !isItemPage) {
            applyOnAir(data.onAirItems);
          }
        }
      } catch (err) {
        console.warn('[Overlay] Failed to fetch server state', err);
      }
    };

    fetchServerState();

    const requestFullState = () => {
      broadcastClient.send({
        type: 'REQUEST_FULL_STATE',
        timestamp: Date.now(),
      });
    };
    requestFullState();

    // Safety resync only. Live changes arrive over the socket, and replacing state while
    // an animation runs made the output blink, so applyOnAir/applyRundown skip no-op updates.
    const interval = setInterval(() => {
      fetchServerState();
      if (!isItemPage) requestFullState();
    }, isItemPage ? 3000 : 15000);
    return () => clearInterval(interval);
  }, []);

  // Handle real-time broadcast signaling
  useEffect(() => {
    const unsubscribe = broadcastClient.subscribe((msg) => {
      setWsOnline(true);

      // Per-item alpha links always show their graphic steadily, so program take/clear
      // animations must not restart or fade them.
      if (
        urlParamsRef.current.rundownItemId &&
        (msg.type === 'TAKE_IN' || msg.type === 'TAKE_OUT' || msg.type === 'CUT_OUT' || msg.type === 'CLEAR_ALL')
      ) {
        return;
      }
      if (msg.type === 'TAKE_IN' && msg.payload) {
        const payload = msg.payload;
        let graphic = payload.graphic;

        // If graphic not directly in payload, search presets
        if (!graphic && payload.graphicId) {
          graphic = DEFAULT_GRAPHIC_PRESETS.find((p) => p.id === payload.graphicId);
        }

        if (graphic) {
          const newItem: RundownItem = {
            id: payload.id || 'item_' + graphic.id,
            graphicId: graphic.id,
            title: payload.title || graphic.name,
            graphic: graphic,
            state: 'ON_AIR',
            overrideData: payload.overrideData || {},
            activePage: 1,
            totalPages: 1,
            channel: payload.channel || graphic.channel || 1,
            updatedAt: Date.now(),
          };

          setOnAirItems((prev) => {
            const filtered = prev.filter(
              (i) => i.id !== newItem.id && i.graphic.id !== newItem.graphic.id
            );
            return [...filtered, newItem];
          });

          // Trigger entrance animation
          if (rendererRef.current) {
            const transform = rendererRef.current.getTransform(graphic.id);
            animationPipeline.takeIn(
              graphic.id,
              transform,
              graphic.animation,
              undefined,
              graphic.layers,
              (lKey: string) => rendererRef.current?.getLayerTransform(lKey)
            );
          }
        }
      } else if (msg.type === 'TAKE_OUT' && msg.payload) {
        const { id, graphicId } = msg.payload;
        setOnAirItems((prev) => {
          const target = prev.find((i) => i.id === id || (graphicId && i.graphic.id === graphicId));
          if (target && rendererRef.current) {
            const transform = rendererRef.current.getTransform(target.graphic.id);
            animationPipeline.takeOut(
              target.graphic.id,
              transform,
              target.graphic.animation,
              () => {
                setOnAirItems((latest) =>
                  latest.filter((i) => i.id !== id && (!graphicId || i.graphic.id !== graphicId))
                );
              },
              target.graphic.layers,
              (lKey) => rendererRef.current!.getLayerTransform(lKey)
            );
          }
          return prev;
        });
      } else if (msg.type === 'CUT_OUT' && msg.payload) {
        const { id, graphicId } = msg.payload;
        if (rendererRef.current && graphicId) {
          const transform = rendererRef.current.getTransform(graphicId);
          animationPipeline.cutOut(graphicId, transform);
        }
        setOnAirItems((prev) =>
          prev.filter((i) => i.id !== id && (!graphicId || i.graphic.id !== graphicId))
        );
      } else if (msg.type === 'CLEAR_ALL') {
        if (rendererRef.current) {
          onAirItemsRef.current.forEach((item) => {
            const transform = rendererRef.current?.getTransform(item.graphic.id);
            if (transform) {
              animationPipeline.takeOut(item.graphic.id, transform, item.graphic.animation);
            }
          });
        }
        setTimeout(() => {
          setOnAirItems([]);
        }, 500);
      } else if (msg.type === 'UPDATE_DATA_BATCH' && msg.payload) {
        const { id, updates } = msg.payload as {
          id?: string;
          updates?: Record<string, string>;
        };
        if (!id || !updates || typeof updates !== 'object') return;
        const target = onAirItemsRef.current.find(
          (item) => item.id === id || item.graphicId === id || item.graphic.id === id
        );
        if (!target || target.graphic.id !== 'preset_live_football_fixtures_lbar') return;

        const applyUpdates = () => {
          setOnAirItems((previous) => previous.map((item) => {
            if (item.id !== target.id) return item;
            const updatedLayers = item.graphic.layers.map((layer) => {
              const value = layer.dataFieldKey ? updates[layer.dataFieldKey] : undefined;
              return value === undefined ? layer : { ...layer, text: value };
            });
            return {
              ...item,
              overrideData: { ...item.overrideData, ...updates },
              graphic: {
                ...item.graphic,
                dataBindings: { ...item.graphic.dataBindings, ...updates },
                layers: updatedLayers,
              },
            };
          }));
        };

        const fixtureLayers = target.graphic.layers
          .filter((layer) => /^fixtures_lbar_(?:row|status_bg|comp|score_bg|home|score|away)_/.test(layer.id))
          .map((layer) => ({
            id: layer.id,
            target: rendererRef.current?.getLayerTransform(`${target.graphic.id}_${layer.id}`),
          }));
        animationPipeline.flyLayersOutThenInFromRight(
          target.graphic.id,
          fixtureLayers,
          applyUpdates
        );
      } else if ((msg.type === 'UPDATE_DATA' || msg.type === 'UPDATE_LAYER') && msg.payload) {
        const { id, key, value } = msg.payload;
        setOnAirItems((prev) =>
          prev.map((item) => {
            if (!id || item.id === id || item.graphicId === id || item.graphic?.id === id || item.graphic.category === 'scorebug') {
              const isMediaOverride = item.graphic.layers.some(
                (layer) =>
                  layer.id === key &&
                  ((layer.type === 'image' && value.startsWith('data:image/')) ||
                    (layer.type === 'video' && value.startsWith('data:video/')))
              );
              const updatedLayers = item.graphic.layers.map((l) => {
                if (isMediaOverride && l.id === key) return l;
                const isMatch =
                  l.id === key ||
                  l.dataFieldKey === key ||
                  (l.name && l.name.toLowerCase() === key.toLowerCase()) ||
                  (l.type === 'ticker_text' && (key === 'headline' || key === 'ticker')) ||
                  ((l.id === 'layer_ticker_badge_text' || l.dataFieldKey === 'breakingLabel') &&
                    (key === 'breakingLabel' || key === 'tickerTitle' || key === 'badgeLabel')) ||
                  (key === 'title' && (l.id === 'layer_title' || l.dataFieldKey === 'title' || (l.name && l.name.toLowerCase().includes('title')))) ||
                  (key === 'subtitle' && (l.id === 'layer_subtitle' || l.dataFieldKey === 'subtitle' || (l.name && l.name.toLowerCase().includes('subtitle'))));

                if (isMatch) {
                  if (l.type === 'rectangle' && (key.includes('color') || key === 'home_color' || key === 'away_color')) {
                    return { ...l, backgroundColor: value };
                  }
                  if (l.type === 'image' || key.startsWith('img_') || (typeof value === 'string' && (value.startsWith('data:image') || value.startsWith('http') || value.startsWith('/')))) {
                    return { ...l, imageUrl: value };
                  }
                  return { ...l, text: value };
                }
                return l;
              });
              const updated = {
                ...item,
                overrideData: { ...item.overrideData, [key]: value },
                graphic: {
                  ...item.graphic,
                  dataBindings: isMediaOverride
                    ? item.graphic.dataBindings
                    : { ...item.graphic.dataBindings, [key]: value },
                  layers: updatedLayers,
                },
              };
              const isClockOrTimeKey =
                key === 'match_clock' ||
                key === 'period' ||
                key === 'time' ||
                key === 'timestamp' ||
                key === 'clock' ||
                key === 'clockSeconds';

              const isSlideshowControlUpdate =
                key.endsWith('_slides') || key.endsWith('_settings');
              if (
                rendererRef.current &&
                !isClockOrTimeKey &&
                !isSlideshowControlUpdate &&
                shouldAnimateGraphicDataChange(item.graphic)
              ) {
                const transform = rendererRef.current.getTransform(item.graphic.id);
                const isTvBug = item.graphic.id === 'preset_dreamtv_world_city_clock';
                const storyboard = {
                  ...item.graphic.animation,
                  dataChangeAnimation: isTvBug
                    ? 'fade_swap'
                    : item.graphic.animation.dataChangeAnimation,
                };
                animationPipeline.dataChange(
                  item.graphic.id,
                  transform,
                  storyboard,
                  () => {},
                  item.graphic.layers,
                  (lKey) => rendererRef.current?.getLayerTransform(lKey)
                );
              }
              return updated;
            }
            return item;
          })
        );
      } else if (msg.type === 'CUE' && msg.payload) {
        setCuedItem(msg.payload);
      } else if (msg.type === 'UPDATE_SCOREBOARD' && msg.payload) {
        const scoreboardOverrides = msg.payload;
        setOnAirItems((prev) =>
          prev.map((item) => {
            const isMatchGraphic =
              item.graphic.category === 'scorebug' ||
              item.graphic.category === 'ticker' ||
              item.graphic.category === 'lower_third' ||
              item.graphic.category === 'fullscreen' ||
              item.graphic.id.includes('scorebug') ||
              item.graphic.id.includes('football') ||
              item.graphic.tags?.some((t: string) => t.toLowerCase().includes('score') || t.toLowerCase().includes('sport'));

            if (isMatchGraphic) {
              const updatedLayers = item.graphic.layers.map((l) => {
                const k = l.dataFieldKey;
                // Direct key match
                if (k && scoreboardOverrides[k] !== undefined) {
                  if (l.type === 'image' && (k === 'home_logo' || k === 'away_logo')) {
                    const imageUrl = String(scoreboardOverrides[k]);
                    return { ...l, imageUrl: imageUrl || undefined, visible: Boolean(imageUrl) };
                  }
                  if (l.type === 'rectangle' && (k.includes('color') || k === 'home_color' || k === 'away_color')) {
                    return { ...l, backgroundColor: String(scoreboardOverrides[k]) };
                  }
                  if (l.type === 'text' && l.id !== 'live_score_score') {
                    return {
                      ...l,
                      text: String(scoreboardOverrides[k]),
                      textColor: l.id.endsWith('_short') ? '#17212b' : String(scoreboardOverrides.text_color || l.textColor),
                    };
                  }
                  return { ...l, text: String(scoreboardOverrides[k]) };
                }
                // Check home color / away color by layer id or name
                if (l.type === 'rectangle') {
                  if (scoreboardOverrides.home_color && (l.id.includes('home_color') || (l.name && l.name.toLowerCase().includes('home color')))) {
                    return { ...l, backgroundColor: String(scoreboardOverrides.home_color) };
                  }
                  if (scoreboardOverrides.away_color && (l.id.includes('away_color') || (l.name && l.name.toLowerCase().includes('away color')))) {
                    return { ...l, backgroundColor: String(scoreboardOverrides.away_color) };
                  }
                }
                // Check clock and added time text by id
                if (l.type === 'text') {
                  if (scoreboardOverrides.match_clock && (l.id.includes('clock_text') || l.id.includes('clock_digits') || (l.name && l.name.toLowerCase().includes('clock')))) {
                    return { ...l, text: String(scoreboardOverrides.match_clock) };
                  }
                  if (scoreboardOverrides.added_time && (l.id.includes('add_time_text') || (l.name && l.name.toLowerCase().includes('added time')))) {
                    return { ...l, text: String(scoreboardOverrides.added_time) };
                  }
                }
                return l;
              });

              return {
                ...item,
                overrideData: { ...item.overrideData, ...scoreboardOverrides },
                graphic: {
                  ...item.graphic,
                  dataBindings: { ...item.graphic.dataBindings, ...scoreboardOverrides },
                  layers: updatedLayers,
                },
              };
            }
            return item;
          })
        );
      } else if (msg.type === 'UPDATE_OUTPUT_CONFIG' && msg.payload) {
        // Output remains transparent unless forced
        setOutputConfig((prev) => ({ ...prev, ...msg.payload }));
      } else if ((msg.type === 'SYNC_STATE' || msg.type === 'FULL_STATE_SYNC') && msg.payload) {
        const payload = msg.payload;
        if (payload.rundown && Array.isArray(payload.rundown)) {
          applyRundown(payload.rundown);
        }
        if (payload.onAirItems && Array.isArray(payload.onAirItems) && !urlParamsRef.current.rundownItemId) {
          applyOnAir(payload.onAirItems);
        }
        if (payload.cuedItem) {
          setCuedItem(payload.cuedItem);
        }
      }
    });

    return () => unsubscribe();
  }, [urlParams.forcedBg]);

  // Initialize Canvas Renderer loop ONCE
  useEffect(() => {
    if (!canvasRef.current) return;
    const lite = urlParamsRef.current.lite;
    const renderer = new BroadcastRenderer(canvasRef.current, lite);
    rendererRef.current = renderer;

    // Low-GPU mode: 30fps cap, no frame-capture readback, paused while hidden
    const frameInterval = 1000 / 30;
    let lastFrame = 0;
    let animId: number;
    const loop = (now: number = performance.now()) => {
      if (lite) {
        if (document.hidden || now - lastFrame < frameInterval - 2) {
          animId = requestAnimationFrame(loop);
          return;
        }
        lastFrame = now;
      }
      const currentItems = onAirItemsRef.current;
      const currentRundownItems = rundownItemsRef.current;
      const currentCued = cuedItemRef.current;
      const currentConfig = outputConfigRef.current;
      const currentParams = urlParamsRef.current;

      // Select items according to requested broadcast channel
      let itemsToRender: RundownItem[] = [];

      if (currentParams.rundownItemId) {
        const rundownItem = currentRundownItems.find((item) => item.id === currentParams.rundownItemId);
        const liveItem = currentItems.find((item) => item.id === currentParams.rundownItemId);
        const targetItem = liveItem || rundownItem;
        itemsToRender = targetItem ? [targetItem] : [];
      } else if (currentParams.namedChannel === 'preview') {
        // Preview Output (PVW): Render the cued item for technical preview
        itemsToRender = currentCued ? [currentCued] : [];
      } else {
        // Program / Clean / Fill / Key: Render on-air items
        itemsToRender = currentItems;
        if (currentParams.numericChannel !== null) {
          itemsToRender = itemsToRender.filter((i) => i.channel === currentParams.numericChannel);
        }

        // Nothing on air: leave the output blank

        if (currentParams.namedChannel === 'clean') {
          // Clean Feed Output: Filter out station bugs, logos, news tickers, clocks
          itemsToRender = itemsToRender.map((item) => ({
            ...item,
            graphic: {
              ...item.graphic,
              layers: item.graphic.layers.filter((l) => {
                const name = (l.name || '').toLowerCase();
                const isBug = name.includes('bug') || name.includes('logo') || l.id.includes('bug');
                const isTicker = l.type === 'ticker_text' || name.includes('ticker');
                const isClock = name.includes('time') || name.includes('clock');
                return !isBug && !isTicker && !isClock;
              }),
            },
          }));
        }
      }

      if (!currentParams.rundownItemId && currentParams.graphicId) {
        itemsToRender = itemsToRender.filter(
          (item) => item.graphic?.id === currentParams.graphicId || item.graphicId === currentParams.graphicId
        );
      }

      const activeList = itemsToRender
        .filter((item) => item && item.graphic && item.graphic.id)
        .map((item) => {
          const transform = renderer.getTransform(item.graphic.id);
          if (!animationPipeline.isAnimating(item.graphic.id) && transform.opacity < 0.1) {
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
              if (lt && !animationPipeline.isAnimating(lKey) && lt.opacity < 0.1) {
                lt.opacity = 1;
                lt.scale = 1;
                lt.scaleX = 1;
                lt.scaleY = 1;
                lt.x = 0;
                lt.y = 0;
              }
            });
          }

          return {
            graphic: item.graphic,
            data: {
              ...item.graphic.dataBindings,
              ...item.overrideData,
              ...(isNewsBoardGraphic(item.graphic) ? { __newsBoardGraphic: 'true' } : {}),
            },
            onAir: true,
            layer: item.layer ?? item.channel ?? 1,
          };
        });

      // Everything is strictly alpha output
      const frameConfig: OutputConfig = { ...currentConfig, backgroundMode: 'transparent' };
      if (currentParams.namedChannel === 'key') {
        frameConfig.backgroundMode = 'black';
      }

      try {
        renderer.renderFrame(activeList, frameConfig);
      } catch (err) {
        console.error('[Broadcast Output Canvas] renderFrame error:', err);
      }

      // Key Output Post-Processing: Convert graphic to pure white luminance mask over black
      if (currentParams.namedChannel === 'key' && canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          ctx.globalCompositeOperation = 'source-in';
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
          ctx.globalCompositeOperation = 'source-over';
        }
      }

      if (canvasRef.current && !lite) {
        frameCaptureEngine.captureProgramFrame(canvasRef.current, currentConfig.width, currentConfig.height);
      }
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      renderer.destroy();
      rendererRef.current = null;
    };
  }, []);

  if (urlParams.isTimezone) {
    return <TimeZoneScrollOverlay />;
  }

  return (
    <div
      className="fixed inset-0 w-screen h-screen overflow-hidden flex items-center justify-center select-none pointer-events-none"
      style={{ backgroundColor: 'transparent' }}
    >
      {/* Native 1920x1080 32-Bit RGBA Straight Alpha Broadcast Output Canvas */}
      <canvas
        ref={canvasRef}
        width={outputConfig.width || 1920}
        height={outputConfig.height || 1080}
        className="w-full h-full object-contain block pointer-events-none"
      />
    </div>
  );
};
