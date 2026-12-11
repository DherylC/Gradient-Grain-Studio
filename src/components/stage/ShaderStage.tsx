import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { ShaderMount } from '@paper-design/shaders';
import {
  Checkerboard,
  CornersOut,
  Lock,
  LockOpen,
  Pause,
  Play,
  Shuffle,
} from '@phosphor-icons/react';
import {
  captureBackdropImage,
  drawLayerOntoArtboard,
  getLayerFillFingerprint,
  isBackdropRefractionLayer,
  renderLayerFillCanvas,
  renderPlainAppleGlassCanvas,
} from '../../engines/layerRenderer.ts';
import { applyEdgeSmoothingToCanvas, compositeArtboardFrame } from '../../engines/postFxPipeline.ts';
import { getLayerWorldBounds, hitTestLayer } from '../../engines/shapeGeometry.ts';
import { hitTestTextCheckbox } from '../../engines/textRenderer.ts';
import {
  buildShaderDescriptor,
  ensureNoiseTextureLoaded,
  resolveShaderBackdropImage,
} from '../../engines/shaderConfig.ts';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion.ts';
import { cn } from '../../lib/cn.ts';
import type { SnapGuide } from '../../lib/snapGuides.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import { STUDIO_COPY, TYPE_SCALE } from '../../styles/Type.ts';
import { CanvasContextMenu } from './CanvasContextMenu.tsx';
import { MultiSelectionOverlay } from './MultiSelectionOverlay.tsx';
import { QuickBar } from './QuickBar.tsx';
import { RandomizeLockPopover } from './RandomizeLockPopover.tsx';
import { SelectionOverlay } from './SelectionOverlay.tsx';

function computeCrispResolution(
  designW: number,
  designH: number,
  fitW: number,
  fitH: number,
): { w: number; h: number } {
  const safeDesignW = Math.max(64, Math.round(designW));
  const safeDesignH = Math.max(64, Math.round(designH));
  const dpr = Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
  const longestDesign = Math.max(safeDesignW, safeDesignH);
  const longestFit = Math.round(Math.max(fitW, fitH) * dpr);
  // Keep canvas raster resolution decoupled from transient zoom to eliminate zoom lag
  const targetLongest = Math.min(1920, Math.max(longestFit, Math.min(longestDesign, 1600)));
  const scale = targetLongest / longestDesign;
  return {
    w: Math.max(64, Math.round(safeDesignW * scale)),
    h: Math.max(64, Math.round(safeDesignH * scale)),
  };
}

interface LayerCacheEntry {
  fingerprint: string;
  canvas: HTMLCanvasElement;
}

interface DrawDraft {
  startX: number;
  startY: number;
  currX: number;
  currY: number;
}

export function ShaderStage() {
  const realConfig = useStudioStore((s) => s.config);
  const hoverPreviewConfig = useStudioStore((s) => s.hoverPreviewConfig);
  const config = hoverPreviewConfig ?? realConfig;
  const locks = useStudioStore((s) => s.locks);
  const lockPopoverOpen = useStudioStore((s) => s.lockPopoverOpen);
  const selectedLayerIds = useStudioStore((s) => s.selectedLayerIds);
  const editingTextLayerId = useStudioStore((s) => s.editingTextLayerId);
  const isInteractingLayer = useStudioStore((s) => s.isInteractingLayer);
  const activeTool = useStudioStore((s) => s.activeTool);
  const activeDrawShape = useStudioStore((s) => s.activeDrawShape);
  const activeDrawSides = useStudioStore((s) => s.activeDrawSides);
  const showCheckerboard = useStudioStore((s) => s.showCheckerboard);
  const zoom = useStudioStore((s) => s.zoom);
  const panX = useStudioStore((s) => s.panX);
  const panY = useStudioStore((s) => s.panY);

  const updateConfig = useStudioStore((s) => s.updateConfig);
  const updateLayer = useStudioStore((s) => s.updateLayer);
  const randomize = useStudioStore((s) => s.randomize);
  const setLockPopoverOpen = useStudioStore((s) => s.setLockPopoverOpen);
  const setSelectedLayerId = useStudioStore((s) => s.setSelectedLayerId);
  const setSelectedLayerIds = useStudioStore((s) => s.setSelectedLayerIds);
  const toggleLayerSelection = useStudioStore((s) => s.toggleLayerSelection);
  const setEditingTextLayerId = useStudioStore((s) => s.setEditingTextLayerId);
  const addShapeLayer = useStudioStore((s) => s.addShapeLayer);
  const addTextLayer = useStudioStore((s) => s.addTextLayer);
  const setShowCheckerboard = useStudioStore((s) => s.setShowCheckerboard);
  const setZoom = useStudioStore((s) => s.setZoom);
  const setPan = useStudioStore((s) => s.setPan);
  const resetViewport = useStudioStore((s) => s.resetViewport);
  const openContextMenu = useStudioStore((s) => s.openContextMenu);
  const closeContextMenu = useStudioStore((s) => s.closeContextMenu);

  const prefersReducedMotion = usePrefersReducedMotion();
  const isAnimating =
    config.motion.isPlaying && config.motion.speed !== 0 && !prefersReducedMotion;

  const viewportRef = useRef<HTMLDivElement>(null);
  const hiddenHostRef = useRef<HTMLDivElement>(null);
  const outputCanvasRef = useRef<HTMLCanvasElement>(null);
  const bgBufferRef = useRef<HTMLCanvasElement | null>(null);
  const plainBgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const layerCacheRef = useRef<Map<string, LayerCacheEntry>>(new Map());
  const mountRef = useRef<ShaderMount | null>(null);
  const configRef = useRef(config);
  configRef.current = config;
  const editingTextIdRef = useRef(editingTextLayerId);
  editingTextIdRef.current = editingTextLayerId;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  const [noiseReady, setNoiseReady] = useState(false);
  const [spacePressed, setSpacePressed] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const panOriginRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const [viewportBox, setViewportBox] = useState<{ w: number; h: number }>({ w: 900, h: 640 });
  const [snapGuides, setSnapGuides] = useState<SnapGuide[]>([]);
  const [layerRevision, setLayerRevision] = useState(0);
  const [bgVersion, setBgVersion] = useState(0);
  const [drawDraft, setDrawDraft] = useState<DrawDraft | null>(null);
  const [marqueeDraft, setMarqueeDraft] = useState<DrawDraft | null>(null);

  const lockedCount = Object.values(locks).filter(Boolean).length;

  const artboardDisplaySize = useMemo(() => {
    const availW = Math.max(180, viewportBox.w - 88);
    const availH = Math.max(160, viewportBox.h - 148);
    const ratio = config.canvasSize.width / Math.max(1, config.canvasSize.height);
    if (availW / availH > ratio) {
      return { width: Math.round(availH * ratio), height: Math.round(availH) };
    }
    return { width: Math.round(availW), height: Math.round(availW / ratio) };
  }, [viewportBox.w, viewportBox.h, config.canvasSize.width, config.canvasSize.height]);

  const artboardScreenW = Math.max(40, Math.round(artboardDisplaySize.width * zoom));
  const artboardScreenH = Math.max(40, Math.round(artboardDisplaySize.height * zoom));
  const artboardLeft = Math.round(viewportBox.w * 0.5 + panX - artboardScreenW * 0.5);
  const artboardTop = Math.round(viewportBox.h * 0.5 + panY - artboardScreenH * 0.5);
  const displayScale = artboardScreenW / Math.max(1, config.canvasSize.width);

  const previewSize = useMemo(
    () =>
      computeCrispResolution(
        config.canvasSize.width,
        config.canvasSize.height,
        artboardDisplaySize.width,
        artboardDisplaySize.height,
      ),
    [
      config.canvasSize.width,
      config.canvasSize.height,
      artboardDisplaySize.width,
      artboardDisplaySize.height,
    ],
  );

  // Key excluding config.layers so dragging/resizing/editing layers never re-runs the background WebGL shader
  const bgSurfaceKey = useMemo(
    () =>
      JSON.stringify({
        e: config.engineMode,
        cb: config.colorBack,
        tb: config.transparentBg,
        c: config.colors.map((x) => x.hex),
        co: config.contour,
        wa: config.warp,
        me: config.mesh,
        ri: config.risograph,
        li: config.liquid,
        sm: config.smoke,
        sw: config.swirl,
        ne: config.neuro,
        fl: config.fluted,
        wt: config.water,
        ln: config.lens,
        tf: config.transform,
        mo: config.motion,
        ed: config.edgeSmoothing,
        fx: config.postFx,
        cw: config.canvasSize.width,
        ch: config.canvasSize.height,
      }),
    [
      config.engineMode,
      config.colorBack,
      config.transparentBg,
      config.colors,
      config.contour,
      config.warp,
      config.mesh,
      config.risograph,
      config.liquid,
      config.smoke,
      config.swirl,
      config.neuro,
      config.fluted,
      config.water,
      config.lens,
      config.transform,
      config.motion,
      config.edgeSmoothing,
      config.postFx,
      config.canvasSize.width,
      config.canvasSize.height,
    ],
  );

  // Non-passive native wheel listener avoids React passive-event warning on preventDefault()
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return undefined;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const factor = event.deltaY < 0 ? 1.08 : 0.92;
      setZoom(zoomRef.current * factor);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [setZoom]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      setViewportBox({
        w: Math.max(240, entry.contentRect.width),
        h: Math.max(200, entry.contentRect.height),
      });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    ensureNoiseTextureLoaded().then(() => {
      if (active) setNoiseReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' &&
        !(
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement
        )
      ) {
        setSpacePressed(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpacePressed(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const drawSceneToOutput = useCallback((refreshBg: boolean) => {
    const mount = mountRef.current;
    const outCanvas = outputCanvasRef.current;
    if (!mount || !outCanvas) return;
    if (mount.canvasElement.width === 0 || mount.canvasElement.height === 0) return;

    const outCtx = outCanvas.getContext('2d', { willReadFrequently: true });
    if (!outCtx) return;

    const latest = configRef.current;
    const skipBgEdge = latest.edgeSmoothing.scope === 'all';
    const plainBgCanvas =
      latest.engineMode === 'liquid' && latest.liquid.plainGlass
        ? plainBgCanvasRef.current
        : null;
    let bgBuf = bgBufferRef.current;
    if (!bgBuf) {
      bgBuf = document.createElement('canvas');
      bgBufferRef.current = bgBuf;
    }
    if (bgBuf.width !== outCanvas.width || bgBuf.height !== outCanvas.height) {
      bgBuf.width = outCanvas.width;
      bgBuf.height = outCanvas.height;
      refreshBg = true;
    }

    if (refreshBg) {
      const bgCtx = bgBuf.getContext('2d', { willReadFrequently: true });
      if (bgCtx) {
        compositeArtboardFrame({
          sourceCanvas: plainBgCanvas ?? mount.canvasElement,
          targetCtx: bgCtx,
          width: bgBuf.width,
          height: bgBuf.height,
          surface: latest,
          designWidth: latest.canvasSize.width,
          skipEdgeSmoothing: skipBgEdge,
        });
      }
    }

    outCtx.clearRect(0, 0, outCanvas.width, outCanvas.height);
    outCtx.drawImage(bgBuf, 0, 0);

    const scaleX = outCanvas.width / Math.max(1, latest.canvasSize.width);
    const scaleY = outCanvas.height / Math.max(1, latest.canvasSize.height);
    const activeEditId = editingTextIdRef.current;

    for (const layer of latest.layers) {
      if (!layer.visible || layer.opacity <= 0) continue;
      if (
        activeEditId === layer.id &&
        layer.kind === 'text' &&
        layer.text.textShape === 'none'
      ) {
        continue;
      }
      const entry = layerCacheRef.current.get(layer.id);
      if (!entry) continue;
      drawLayerOntoArtboard(outCtx, layer, entry.canvas, scaleX, scaleY);
    }

    if (skipBgEdge) {
      applyEdgeSmoothingToCanvas(
        outCtx,
        outCanvas.width,
        outCanvas.height,
        latest.edgeSmoothing,
        latest.transparentBg,
        latest.colorBack,
        Math.round(latest.motion.seed),
      );
    }
  }, []);

  // Refresh individual layer caches; skipped while dragging/resizing so drag stays locked to monitor refresh rate
  useEffect(() => {
    if (isInteractingLayer) return undefined;
    let cancelled = false;

    const run = async () => {
      const latest = configRef.current;
      const activeIds = new Set(latest.layers.map((l) => l.id));
      for (const key of layerCacheRef.current.keys()) {
        if (!activeIds.has(key)) {
          layerCacheRef.current.delete(key);
        }
      }

      const scaleX = previewSize.w / Math.max(1, latest.canvasSize.width);
      const scaleY = previewSize.h / Math.max(1, latest.canvasSize.height);
      const zoomTag = Math.round(scaleX * 100);

      let updatedAny = false;

      // Pass 1: standard layers
      const standardTasks: Array<Promise<void>> = [];
      for (const layer of latest.layers) {
        if (!layer.visible || isBackdropRefractionLayer(layer)) continue;
        const fp = `${getLayerFillFingerprint(layer)}|${zoomTag}`;
        const existing = layerCacheRef.current.get(layer.id);
        if (existing && existing.fingerprint === fp) continue;

        const pixelW = Math.min(1440, Math.max(32, Math.round(layer.width * scaleX)));
        const pixelH = Math.min(1440, Math.max(32, Math.round(layer.height * scaleY)));
        standardTasks.push(
          renderLayerFillCanvas(layer, pixelW, pixelH).then((canvas) => {
            if (cancelled) return;
            layerCacheRef.current.set(layer.id, { fingerprint: fp, canvas });
            updatedAny = true;
          }),
        );
      }

      if (standardTasks.length > 0) {
        await Promise.all(standardTasks);
      }
      if (cancelled) return;

      // Pass 2: backdrop-refracting layers (Fluted Glass, Water, Lens Distortion, Transparent Liquid Glass)
      const bgBuf = bgBufferRef.current;
      const hasRefraction = latest.layers.some((l) => l.visible && isBackdropRefractionLayer(l));
      if (hasRefraction && bgBuf && bgBuf.width > 0 && bgBuf.height > 0) {
        const comp = document.createElement('canvas');
        comp.width = previewSize.w;
        comp.height = previewSize.h;
        const compCtx = comp.getContext('2d');
        if (compCtx) {
          compCtx.drawImage(bgBuf, 0, 0, previewSize.w, previewSize.h);

          for (const layer of latest.layers) {
            if (!layer.visible) continue;
            const refracts = isBackdropRefractionLayer(layer);
            const fp = `${getLayerFillFingerprint(layer)}|bg${bgVersion}|${zoomTag}`;
            const existing = layerCacheRef.current.get(layer.id);

            if (refracts && (!existing || existing.fingerprint !== fp)) {
              const pixelW = Math.min(1440, Math.max(32, Math.round(layer.width * scaleX)));
              const pixelH = Math.min(1440, Math.max(32, Math.round(layer.height * scaleY)));
              const backdropImg = await captureBackdropImage(
                comp,
                layer,
                scaleX,
                scaleY,
                Math.min(960, Math.max(pixelW, pixelH)),
              );
              if (cancelled) return;
              const canvas = await renderLayerFillCanvas(layer, pixelW, pixelH, backdropImg);
              if (cancelled) return;
              layerCacheRef.current.set(layer.id, { fingerprint: fp, canvas });
              updatedAny = true;
            }

            const drawEntry = layerCacheRef.current.get(layer.id);
            if (drawEntry) {
              drawLayerOntoArtboard(compCtx, layer, drawEntry.canvas, scaleX, scaleY);
            }
          }
        }
      }

      if (updatedAny && !cancelled) {
        setLayerRevision((r) => r + 1);
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [
    config.layers,
    config.canvasSize.width,
    config.canvasSize.height,
    previewSize.w,
    previewSize.h,
    isInteractingLayer,
    bgVersion,
  ]);

  // Mount WebGL shader host once per background engineMode change
  useEffect(() => {
    const host = hiddenHostRef.current;
    if (!host || !noiseReady) return undefined;

    let cancelled = false;
    let rafId = 0;

    const initMount = async () => {
      const latest = configRef.current;
      const backdrop = await resolveShaderBackdropImage(latest, previewSize.w, previewSize.h);
      if (cancelled) return;

      plainBgCanvasRef.current =
        latest.engineMode === 'liquid' && latest.liquid.plainGlass
          ? renderPlainAppleGlassCanvas(
              latest,
              previewSize.w,
              previewSize.h,
              latest.canvasSize.width,
              backdrop,
            )
          : null;

      const descriptor = buildShaderDescriptor(
        latest,
        {
          renderWidth: previewSize.w,
          renderHeight: previewSize.h,
          designWidth: latest.canvasSize.width,
          designHeight: latest.canvasSize.height,
        },
        undefined,
        backdrop,
      );
      const frameTime = latest.motion.frame + latest.motion.seed * 1000;
      const initialSpeed =
        latest.motion.isPlaying && !prefersReducedMotion ? latest.motion.speed : 0;

      const mount = new ShaderMount(
        host,
        descriptor.fragmentShader,
        descriptor.uniforms,
        { preserveDrawingBuffer: true, alpha: true, premultipliedAlpha: true },
        initialSpeed,
        frameTime,
        1,
        previewSize.w * previewSize.h,
      );
      mountRef.current = mount;

      const syncInitial = () => {
        if (cancelled) return;
        if (
          Math.abs(mount.canvasElement.width - previewSize.w) <= 3 &&
          Math.abs(mount.canvasElement.height - previewSize.h) <= 3
        ) {
          drawSceneToOutput(true);
          setBgVersion((v) => v + 1);
        } else {
          rafId = requestAnimationFrame(syncInitial);
        }
      };
      rafId = requestAnimationFrame(syncInitial);
    };

    void initMount();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (mountRef.current) {
        mountRef.current.dispose();
        mountRef.current = null;
      }
    };
  }, [config.engineMode, noiseReady, prefersReducedMotion, drawSceneToOutput]);

  // Sync background shader uniforms ONLY when background state or resolution changes (never when layers move)
  useEffect(() => {
    const mount = mountRef.current;
    const host = hiddenHostRef.current;
    if (!mount || !host) return undefined;

    let cancelled = false;
    let rafId = 0;

    const syncUniforms = async () => {
      const latest = configRef.current;
      const backdrop = await resolveShaderBackdropImage(latest, previewSize.w, previewSize.h);
      if (cancelled || mountRef.current !== mount) return;

      plainBgCanvasRef.current =
        latest.engineMode === 'liquid' && latest.liquid.plainGlass
          ? renderPlainAppleGlassCanvas(
              latest,
              previewSize.w,
              previewSize.h,
              latest.canvasSize.width,
              backdrop,
            )
          : null;

      host.style.width = `${previewSize.w}px`;
      host.style.height = `${previewSize.h}px`;
      mount.setMaxPixelCount(previewSize.w * previewSize.h);

      const descriptor = buildShaderDescriptor(
        latest,
        {
          renderWidth: previewSize.w,
          renderHeight: previewSize.h,
          designWidth: latest.canvasSize.width,
          designHeight: latest.canvasSize.height,
        },
        undefined,
        backdrop,
      );
      mount.setUniforms(descriptor.uniforms);
      mount.setSpeed(isAnimating ? latest.motion.speed : 0);

      if (!isAnimating) {
        mount.setFrame(latest.motion.frame + latest.motion.seed * 1000);
      }

      const syncFrame = () => {
        if (cancelled) return;
        if (
          Math.abs(mount.canvasElement.width - previewSize.w) <= 3 &&
          Math.abs(mount.canvasElement.height - previewSize.h) <= 3
        ) {
          drawSceneToOutput(true);
          setBgVersion((v) => v + 1);
        } else {
          rafId = requestAnimationFrame(syncFrame);
        }
      };
      rafId = requestAnimationFrame(syncFrame);
    };

    void syncUniforms();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [bgSurfaceKey, previewSize.w, previewSize.h, isAnimating, drawSceneToOutput]);

  // Fast-path compositing for layers & inline editing toggles
  useEffect(() => {
    drawSceneToOutput(false);
  }, [config.layers, layerRevision, editingTextLayerId, drawSceneToOutput]);

  useEffect(() => {
    if (!isAnimating) return undefined;
    let rafId = 0;
    const tick = () => {
      drawSceneToOutput(true);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isAnimating, drawSceneToOutput]);

  const clientToArtboard = (clientX: number, clientY: number): { x: number; y: number } => {
    const vp = viewportRef.current;
    if (!vp) return { x: config.canvasSize.width * 0.5, y: config.canvasSize.height * 0.5 };
    const rect = vp.getBoundingClientRect();
    const vx = clientX - rect.left;
    const vy = clientY - rect.top;
    return {
      x: (vx - artboardLeft) / Math.max(0.0001, displayScale),
      y: (vy - artboardTop) / Math.max(0.0001, displayScale),
    };
  };

  const handleTogglePlay = () => {
    updateConfig(
      (prev) => ({
        ...prev,
        motion: { ...prev.motion, isPlaying: !prev.motion.isPlaying },
      }),
      false,
    );
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    closeContextMenu();

    const isMiddle = event.button === 1;
    if (spacePressed || isMiddle || (event.button === 0 && activeTool === 'hand')) {
      event.currentTarget.setPointerCapture(event.pointerId);
      setIsPanning(true);
      panOriginRef.current = { x: event.clientX, y: event.clientY, panX, panY };
      return;
    }

    if (event.button !== 0) return;

    if (activeTool === 'zoom') {
      const nextZoom = event.altKey ? zoom / 1.25 : zoom * 1.25;
      setZoom(nextZoom);
      return;
    }

    const pt = clientToArtboard(event.clientX, event.clientY);

    if (activeTool === 'shape' || activeTool === 'text') {
      event.currentTarget.setPointerCapture(event.pointerId);
      setSelectedLayerId(null);
      setDrawDraft({ startX: pt.x, startY: pt.y, currX: pt.x, currY: pt.y });
      return;
    }

    // Allow checking/unchecking text list checkboxes directly without selecting the layer
    if (!event.ctrlKey && !event.metaKey && !event.shiftKey) {
      for (let i = config.layers.length - 1; i >= 0; i -= 1) {
        const candidate = config.layers[i];
        if (
          !candidate ||
          !candidate.visible ||
          candidate.locked ||
          candidate.kind !== 'text' ||
          candidate.text.listStyle !== 'checkbox' ||
          candidate.text.textShape !== 'none'
        ) {
          continue;
        }
        const hitLine = hitTestTextCheckbox(candidate, pt.x, pt.y);
        if (hitLine !== null) {
          updateLayer(candidate.id, (curr) => {
            const prevLines = curr.text.checkedLines ?? [];
            const nextLines = prevLines.includes(hitLine)
              ? prevLines.filter((n) => n !== hitLine)
              : [...prevLines, hitLine];
            return {
              ...curr,
              text: { ...curr.text, checkedLines: nextLines },
            };
          });
          return;
        }
      }
    }

    let hitLayer = null;
    for (let i = config.layers.length - 1; i >= 0; i -= 1) {
      const candidate = config.layers[i];
      if (!candidate || !candidate.visible || candidate.locked) continue;
      if (hitTestLayer(candidate, pt.x, pt.y)) {
        hitLayer = candidate;
        break;
      }
    }

    if (hitLayer) {
      if (hitLayer.groupId && !event.ctrlKey && !event.metaKey) {
        if (selectedLayerIds.length === 1 && selectedLayerIds[0] === hitLayer.id) {
          return;
        }
        const groupMemberIds = config.layers
          .filter((l) => l.visible && !l.locked && l.groupId === hitLayer.groupId)
          .map((l) => l.id);
        if (event.shiftKey) {
          const allSelected = groupMemberIds.every((gid) => selectedLayerIds.includes(gid));
          if (allSelected) {
            setSelectedLayerIds(selectedLayerIds.filter((sid) => !groupMemberIds.includes(sid)));
          } else {
            setSelectedLayerIds([...selectedLayerIds, ...groupMemberIds]);
          }
        } else if (!groupMemberIds.every((gid) => selectedLayerIds.includes(gid))) {
          setSelectedLayerIds(groupMemberIds);
        }
        return;
      }

      if (event.shiftKey) {
        toggleLayerSelection(hitLayer.id);
      } else if (
        !selectedLayerIds.includes(hitLayer.id) ||
        event.ctrlKey ||
        event.metaKey
      ) {
        setSelectedLayerId(hitLayer.id);
      }
      return;
    }

    // Empty area drag starts marquee multi-selection (touching any layer selects it)
    event.currentTarget.setPointerCapture(event.pointerId);
    setSelectedLayerIds([]);
    setMarqueeDraft({ startX: pt.x, startY: pt.y, currX: pt.x, currY: pt.y });
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (drawDraft) {
      const pt = clientToArtboard(event.clientX, event.clientY);
      let nextX = pt.x;
      let nextY = pt.y;
      if (event.shiftKey) {
        const dx = nextX - drawDraft.startX;
        const dy = nextY - drawDraft.startY;
        const side = Math.max(Math.abs(dx), Math.abs(dy));
        nextX = drawDraft.startX + (dx >= 0 ? side : -side);
        nextY = drawDraft.startY + (dy >= 0 ? side : -side);
      }
      setDrawDraft((prev) => (prev ? { ...prev, currX: nextX, currY: nextY } : null));
      return;
    }

    if (marqueeDraft) {
      const pt = clientToArtboard(event.clientX, event.clientY);
      const nextDraft = { ...marqueeDraft, currX: pt.x, currY: pt.y };
      setMarqueeDraft(nextDraft);

      const minX = Math.min(nextDraft.startX, nextDraft.currX);
      const maxX = Math.max(nextDraft.startX, nextDraft.currX);
      const minY = Math.min(nextDraft.startY, nextDraft.currY);
      const maxY = Math.max(nextDraft.startY, nextDraft.currY);
      if (maxX - minX >= 3 || maxY - minY >= 3) {
        const touchedSet = new Set<string>();
        for (const layer of config.layers) {
          if (!layer.visible || layer.locked) continue;
          const b = getLayerWorldBounds(layer);
          if (b.maxX >= minX && b.minX <= maxX && b.maxY >= minY && b.minY <= maxY) {
            if (layer.groupId) {
              for (const member of config.layers) {
                if (member.visible && !member.locked && member.groupId === layer.groupId) {
                  touchedSet.add(member.id);
                }
              }
            } else {
              touchedSet.add(layer.id);
            }
          }
        }
        setSelectedLayerIds([...touchedSet]);
      }
      return;
    }

    if (!isPanning || !panOriginRef.current) return;
    const dx = event.clientX - panOriginRef.current.x;
    const dy = event.clientY - panOriginRef.current.y;
    setPan(panOriginRef.current.panX + dx, panOriginRef.current.panY + dy);
  };

  const handlePointerUp = () => {
    if (drawDraft) {
      const w = Math.abs(drawDraft.currX - drawDraft.startX);
      const h = Math.abs(drawDraft.currY - drawDraft.startY);
      const hasDragSize = w >= 8 && h >= 8;
      const centerPos = hasDragSize
        ? {
            x: (drawDraft.startX + drawDraft.currX) * 0.5,
            y: (drawDraft.startY + drawDraft.currY) * 0.5,
          }
        : { x: drawDraft.startX, y: drawDraft.startY };

      if (activeTool === 'shape') {
        addShapeLayer(activeDrawShape, centerPos, {
          sides:
            activeDrawShape === 'polygon' || activeDrawShape === 'star'
              ? activeDrawSides
              : undefined,
          width: hasDragSize ? w : undefined,
          height: hasDragSize ? h : undefined,
        });
      } else if (activeTool === 'text') {
        addTextLayer(
          centerPos,
          hasDragSize ? { width: w, height: h } : undefined,
        );
      }

      setDrawDraft(null);
      return;
    }

    if (marqueeDraft) {
      const mw = Math.abs(marqueeDraft.currX - marqueeDraft.startX);
      const mh = Math.abs(marqueeDraft.currY - marqueeDraft.startY);
      if (mw < 4 && mh < 4) {
        setSelectedLayerIds([]);
      }
      setMarqueeDraft(null);
      return;
    }

    setIsPanning(false);
    panOriginRef.current = null;
  };

  const handleContextMenu = (event: ReactMouseEvent<HTMLDivElement>) => {
    event.preventDefault();
    const pt = clientToArtboard(event.clientX, event.clientY);
    openContextMenu({
      screenX: event.clientX,
      screenY: event.clientY,
      artboardX: pt.x,
      artboardY: pt.y,
    });
  };

  const selectedLayers = useMemo(
    () => config.layers.filter((l) => selectedLayerIds.includes(l.id)),
    [config.layers, selectedLayerIds],
  );

  const checkerboardVisible = showCheckerboard || config.transparentBg;

  const cursorClass =
    spacePressed || isPanning || activeTool === 'hand'
      ? 'cursor-grab active:cursor-grabbing'
      : activeTool === 'shape' || activeTool === 'text'
        ? 'cursor-crosshair'
        : activeTool === 'zoom'
          ? 'cursor-zoom-in'
          : 'cursor-default';

  return (
    <div
      ref={viewportRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onContextMenu={handleContextMenu}
      className={cn(
        'relative flex-1 overflow-hidden bg-canvas select-none',
        cursorClass,
      )}
    >
      <div
        ref={hiddenHostRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: 0,
          top: 0,
          width: `${previewSize.w}px`,
          height: `${previewSize.h}px`,
          opacity: 0,
          pointerEvents: 'none',
          zIndex: -1,
        }}
      />

      {/* Top-left Play & Fully Randomize controls */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute top-3 left-3 z-30 flex items-center gap-1.5"
      >
        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label={isAnimating ? STUDIO_COPY.quickBar.pause : STUDIO_COPY.quickBar.play}
          title={isAnimating ? STUDIO_COPY.quickBar.pause : STUDIO_COPY.quickBar.play}
          className={cn(
            'inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors cursor-pointer',
            isAnimating
              ? 'border-signal/60 bg-signal/15 text-signal'
              : 'border-border bg-panel/90 text-ink-muted hover:bg-surface hover:text-ink',
          )}
        >
          {isAnimating ? (
            <Pause size={14} weight="duotone" aria-hidden="true" />
          ) : (
            <Play size={14} weight="duotone" aria-hidden="true" />
          )}
        </button>

        <div className="relative flex items-center gap-1">
          <button
            type="button"
            onClick={randomize}
            title="Fully Randomize (R)"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border-strong bg-panel/90 px-2.5 text-xs font-medium text-ink transition-colors hover:bg-surface cursor-pointer"
          >
            <Shuffle size={14} weight="duotone" aria-hidden="true" />
            <span className="hidden sm:inline">{STUDIO_COPY.quickBar.randomize}</span>
            <kbd className="hidden rounded-xs border border-border-strong px-1 font-mono text-[10px] text-ink-muted md:inline">
              R
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => setLockPopoverOpen(!lockPopoverOpen)}
            aria-expanded={lockPopoverOpen}
            aria-label={STUDIO_COPY.quickBar.locks}
            title={STUDIO_COPY.quickBar.locks}
            className={cn(
              'inline-flex h-8 items-center gap-1 rounded-md border px-2 text-xs transition-colors cursor-pointer',
              lockedCount > 0 || lockPopoverOpen
                ? 'border-signal/60 bg-signal/15 text-signal'
                : 'border-border bg-panel/90 text-ink-muted hover:bg-surface hover:text-ink',
            )}
          >
            {lockedCount > 0 ? (
              <Lock size={14} weight="duotone" aria-hidden="true" />
            ) : (
              <LockOpen size={14} aria-hidden="true" />
            )}
            {lockedCount > 0 && (
              <span className="font-mono text-[11px] tabular-nums">{lockedCount}</span>
            )}
          </button>

          <RandomizeLockPopover />
        </div>
      </div>

      {/* Top-right Alpha grid & Fit controls */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute top-3 right-3 z-30 flex items-center gap-1.5"
      >
        <button
          type="button"
          onClick={() => setShowCheckerboard(!showCheckerboard)}
          aria-pressed={checkerboardVisible}
          title="Toggle transparency checkerboard"
          className={cn(
            'inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs transition-colors cursor-pointer',
            checkerboardVisible
              ? 'border-signal/60 bg-signal/15 text-signal'
              : 'border-border bg-panel/90 text-ink-muted hover:bg-surface hover:text-ink',
          )}
        >
          <Checkerboard size={14} weight="duotone" aria-hidden="true" />
          <span className="hidden sm:inline">Alpha grid</span>
        </button>

        <button
          type="button"
          onClick={resetViewport}
          title="Fit canvas to screen (0)"
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-panel/90 px-2.5 text-xs text-ink-muted transition-colors hover:bg-surface hover:text-ink cursor-pointer"
        >
          <CornersOut size={14} aria-hidden="true" />
          <span className="hidden sm:inline">Fit</span>
        </button>
      </div>

      {/* Exact screen-pixel artboard surface (no CSS transform scale blur) */}
      <div
        style={{
          position: 'absolute',
          left: `${artboardLeft}px`,
          top: `${artboardTop}px`,
          width: `${artboardScreenW}px`,
          height: `${artboardScreenH}px`,
        }}
        className={cn(
          'overflow-hidden border border-border-strong',
          checkerboardVisible ? 'checkerboard-bg' : 'bg-panel',
        )}
      >
        <canvas
          ref={outputCanvasRef}
          width={previewSize.w}
          height={previewSize.h}
          className="block h-full w-full"
        />
      </div>

      {/* Drag-to-draw rubber band preview */}
      {drawDraft && (
        <div
          style={{
            position: 'absolute',
            left: `${artboardLeft + Math.min(drawDraft.startX, drawDraft.currX) * displayScale}px`,
            top: `${artboardTop + Math.min(drawDraft.startY, drawDraft.currY) * displayScale}px`,
            width: `${Math.max(2, Math.abs(drawDraft.currX - drawDraft.startX) * displayScale)}px`,
            height: `${Math.max(2, Math.abs(drawDraft.currY - drawDraft.startY) * displayScale)}px`,
          }}
          className="pointer-events-none z-25 border-[1.5px] border-signal bg-signal/10"
        >
          <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-xs border border-border-strong bg-panel px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-ink">
            {Math.round(Math.abs(drawDraft.currX - drawDraft.startX))} ×{' '}
            {Math.round(Math.abs(drawDraft.currY - drawDraft.startY))}
          </span>
        </div>
      )}

      {/* Smart alignment snap guides */}
      {snapGuides.map((guide, index) => {
        if (guide.axis === 'x') {
          const sx = artboardLeft + guide.pos * displayScale;
          const sy = artboardTop + guide.start * displayScale;
          const len = Math.max(4, (guide.end - guide.start) * displayScale);
          return (
            <div
              key={`gx-${index}`}
              style={{
                position: 'absolute',
                left: `${sx}px`,
                top: `${sy}px`,
                width: '1px',
                height: `${len}px`,
              }}
              className="pointer-events-none z-25 bg-rose-500"
            />
          );
        }
        const sx = artboardLeft + guide.start * displayScale;
        const sy = artboardTop + guide.pos * displayScale;
        const len = Math.max(4, (guide.end - guide.start) * displayScale);
        return (
          <div
            key={`gy-${index}`}
            style={{
              position: 'absolute',
              left: `${sx}px`,
              top: `${sy}px`,
              width: `${len}px`,
              height: '1px',
            }}
            className="pointer-events-none z-25 bg-rose-500"
          />
        );
      })}

      {/* Marquee multi-selection box */}
      {marqueeDraft && (
        <div
          style={{
            position: 'absolute',
            left: `${artboardLeft + Math.min(marqueeDraft.startX, marqueeDraft.currX) * displayScale}px`,
            top: `${artboardTop + Math.min(marqueeDraft.startY, marqueeDraft.currY) * displayScale}px`,
            width: `${Math.max(2, Math.abs(marqueeDraft.currX - marqueeDraft.startX) * displayScale)}px`,
            height: `${Math.max(2, Math.abs(marqueeDraft.currY - marqueeDraft.startY) * displayScale)}px`,
          }}
          className="pointer-events-none z-25 border border-signal bg-signal/15"
        />
      )}

      {/* Unclipped Figma-style single & multi-layer selection overlays */}
      {hoverPreviewConfig && (
        <div className="pointer-events-none absolute top-3 left-1/2 z-30 -translate-x-1/2 rounded-sm border border-signal/50 bg-panel/90 px-2 py-0.5 text-[11px] font-medium text-ink">
          Previewing
        </div>
      )}
      {selectedLayers.length === 1 && selectedLayers[0] && (
        <SelectionOverlay
          layer={selectedLayers[0]}
          otherLayers={config.layers}
          canvasSize={config.canvasSize}
          artboardLeft={artboardLeft}
          artboardTop={artboardTop}
          displayScale={displayScale}
          onGuidesChange={setSnapGuides}
        />
      )}
      {selectedLayers.length >= 2 && (
        <MultiSelectionOverlay
          layers={selectedLayers}
          allLayers={config.layers}
          canvasSize={config.canvasSize}
          artboardLeft={artboardLeft}
          artboardTop={artboardTop}
          displayScale={displayScale}
          onGuidesChange={setSnapGuides}
          onDeepSelect={(layerId, editText) => {
            setSelectedLayerId(layerId);
            if (editText) {
              setEditingTextLayerId(layerId);
            }
          }}
        />
      )}

      <CanvasContextMenu />

      <div className="pointer-events-none absolute bottom-4 left-4 z-10 hidden items-center gap-2 rounded-sm border border-border bg-panel/90 px-2.5 py-1 md:flex">
        <span className={TYPE_SCALE.monoReadout}>
          {config.canvasSize.width} × {config.canvasSize.height}
        </span>
      </div>

      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="pointer-events-none absolute inset-x-0 bottom-3 z-30 flex justify-center px-3"
      >
        <QuickBar />
      </div>
    </div>
  );
}
