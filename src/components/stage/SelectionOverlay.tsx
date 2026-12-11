import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { hitTestTextCheckbox } from '../../engines/textRenderer.ts';
import { computeSnapGuides, type SnapGuide } from '../../lib/snapGuides.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import type { GradientConfig, ShapeKind, ShapeLayer } from '../../types/studio.ts';

type HandleKind = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';
type SmartHandleKind = 'shape-corner' | 'shape-apex' | 'shape-inner';

export interface SelectionOverlayProps {
  layer: ShapeLayer;
  otherLayers: ShapeLayer[];
  canvasSize: { width: number; height: number };
  artboardLeft: number;
  artboardTop: number;
  displayScale: number;
  onGuidesChange: (guides: SnapGuide[]) => void;
}

interface DragState {
  kind: 'move' | 'rotate' | HandleKind | SmartHandleKind;
  targetLayerId: string;
  altDuplicated: boolean;
  startClientX: number;
  startClientY: number;
  initialLayer: ShapeLayer;
  snapshot: GradientConfig;
}

interface PendingMove {
  clientX: number;
  clientY: number;
  altKey: boolean;
  shiftKey: boolean;
  boxRect: DOMRect | null;
}

const HANDLES: Array<{ id: HandleKind; left: string; top: string; cursor: string }> = [
  { id: 'nw', left: '0%', top: '0%', cursor: 'nwse-resize' },
  { id: 'n', left: '50%', top: '0%', cursor: 'ns-resize' },
  { id: 'ne', left: '100%', top: '0%', cursor: 'nesw-resize' },
  { id: 'e', left: '100%', top: '50%', cursor: 'ew-resize' },
  { id: 'se', left: '100%', top: '100%', cursor: 'nwse-resize' },
  { id: 's', left: '50%', top: '100%', cursor: 'ns-resize' },
  { id: 'sw', left: '0%', top: '100%', cursor: 'nesw-resize' },
  { id: 'w', left: '0%', top: '50%', cursor: 'ew-resize' },
];

function supportsCornerHandle(shape: ShapeKind): boolean {
  return (
    shape === 'rect' ||
    shape === 'rounded-rect' ||
    shape === 'triangle' ||
    shape === 'polygon' ||
    shape === 'star' ||
    shape === 'diamond' ||
    shape === 'cross' ||
    shape === 'arrow'
  );
}

function supportsApexHandle(shape: ShapeKind, sides: number): boolean {
  return (
    shape === 'triangle' ||
    (shape === 'polygon' && sides === 3) ||
    shape === 'diamond' ||
    shape === 'arrow'
  );
}

function supportsInnerHandle(shape: ShapeKind): boolean {
  return (
    shape === 'star' ||
    shape === 'ring' ||
    shape === 'cross' ||
    shape === 'arrow' ||
    shape === 'arch' ||
    shape === 'blob' ||
    shape === 'heart' ||
    shape === 'crescent'
  );
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function SelectionOverlay({
  layer,
  otherLayers,
  canvasSize,
  artboardLeft,
  artboardTop,
  displayScale,
  onGuidesChange,
}: SelectionOverlayProps) {
  const editingTextLayerId = useStudioStore((s) => s.editingTextLayerId);
  const updateLayer = useStudioStore((s) => s.updateLayer);
  const cloneLayerInPlace = useStudioStore((s) => s.cloneLayerInPlace);
  const commitHistorySnapshot = useStudioStore((s) => s.commitHistorySnapshot);
  const setEditingTextLayerId = useStudioStore((s) => s.setEditingTextLayerId);
  const cleanupEmptyTextLayer = useStudioStore((s) => s.cleanupEmptyTextLayer);
  const setIsInteractingLayer = useStudioStore((s) => s.setIsInteractingLayer);

  const inlineEditing = editingTextLayerId === layer.id && layer.kind === 'text';

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const editMountedAtRef = useRef<number>(0);
  const dragRef = useRef<DragState | null>(null);
  const pendingMoveRef = useRef<PendingMove | null>(null);
  const rafRef = useRef<number | null>(null);
  const textSnapshotRef = useRef<GradientConfig | null>(null);
  const [activeMode, setActiveMode] = useState<DragState['kind'] | null>(null);

  useEffect(() => {
    if (!inlineEditing) return;
    editMountedAtRef.current = performance.now();
    textSnapshotRef.current = useStudioStore.getState().config;
    const id = requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    });
    return () => cancelAnimationFrame(id);
  }, [inlineEditing]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
      setIsInteractingLayer(false);
    };
  }, [setIsInteractingLayer]);

  const screenX = artboardLeft + layer.x * displayScale;
  const screenY = artboardTop + layer.y * displayScale;
  const screenW = Math.max(4, layer.width * displayScale);
  const screenH = Math.max(4, layer.height * displayScale);

  const isDiagonal = (kind: DragState['kind']) =>
    kind === 'nw' || kind === 'ne' || kind === 'se' || kind === 'sw';

  const applyPendingDragFrame = () => {
    rafRef.current = null;
    const drag = dragRef.current;
    const pending = pendingMoveRef.current;
    if (!drag || !pending) return;

    const init = drag.initialLayer;
    const dxArt = (pending.clientX - drag.startClientX) / Math.max(0.0001, displayScale);
    const dyArt = (pending.clientY - drag.startClientY) / Math.max(0.0001, displayScale);

    if (drag.kind === 'move') {
      const rawX = init.x + dxArt;
      const rawY = init.y + dyArt;
      if (pending.altKey && !drag.altDuplicated) {
        onGuidesChange([]);
        updateLayer(
          drag.targetLayerId,
          (curr) => ({ ...curr, x: Math.round(rawX), y: Math.round(rawY) }),
          false,
        );
      } else {
        const snapThreshold = 8 / Math.max(0.05, displayScale);
        const snap = computeSnapGuides(
          init,
          rawX,
          rawY,
          otherLayers,
          canvasSize,
          snapThreshold,
        );
        onGuidesChange(snap.guides);
        updateLayer(
          drag.targetLayerId,
          (curr) => ({ ...curr, x: snap.x, y: snap.y }),
          false,
        );
      }
      return;
    }

    if (drag.kind === 'rotate') {
      const box = pending.boxRect;
      const centerClientX = box ? box.left + box.width * 0.5 : drag.startClientX;
      const centerClientY = box ? box.top + box.height * 0.5 : drag.startClientY;
      const angleRad = Math.atan2(pending.clientY - centerClientY, pending.clientX - centerClientX);
      let deg = (angleRad * 180) / Math.PI + 90;
      if (pending.shiftKey) {
        deg = Math.round(deg / 15) * 15;
      }
      while (deg > 180) deg -= 360;
      while (deg < -180) deg += 360;
      updateLayer(
        drag.targetLayerId,
        (curr) => ({ ...curr, rotation: Math.round(deg) }),
        false,
      );
      return;
    }

    // Rotate pointer delta into layer's local axes
    const rad = (init.rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const localDx = dxArt * cos + dyArt * sin;
    const localDy = -dxArt * sin + dyArt * cos;

    if (drag.kind === 'shape-corner') {
      const maxRad = Math.round(Math.min(init.width, init.height) * 0.5);
      const diagProj = (localDx + localDy) * 0.707;
      const nextRadius = Math.round(clamp(init.cornerRadius + diagProj, 0, maxRad));
      updateLayer(
        drag.targetLayerId,
        (curr) => ({ ...curr, cornerRadius: nextRadius }),
        false,
      );
      return;
    }

    if (drag.kind === 'shape-apex') {
      if (init.shape === 'diamond') {
        let nextWaist = clamp(init.apexOffset + localDy / Math.max(16, init.height), 0.15, 0.85);
        if (Math.abs(nextWaist - 0.5) < 0.025) nextWaist = 0.5;
        updateLayer(
          drag.targetLayerId,
          (curr) => ({ ...curr, apexOffset: Number(nextWaist.toFixed(2)) }),
          false,
        );
      } else {
        const minLimit = init.shape === 'arrow' ? 0.2 : 0.05;
        const maxLimit = init.shape === 'arrow' ? 0.85 : 0.95;
        let nextApex = clamp(init.apexOffset + localDx / Math.max(16, init.width), minLimit, maxLimit);
        if (init.shape !== 'arrow' && Math.abs(nextApex - 0.5) < 0.025) nextApex = 0.5;
        updateLayer(
          drag.targetLayerId,
          (curr) => ({ ...curr, apexOffset: Number(nextApex.toFixed(2)) }),
          false,
        );
      }
      return;
    }

    if (drag.kind === 'shape-inner') {
      let nextRatio = init.innerRadiusRatio;
      if (init.shape === 'star' || init.shape === 'ring') {
        const delta = (localDx - localDy * 0.5) / Math.max(16, Math.min(init.width, init.height) * 0.45);
        nextRatio = clamp(init.innerRadiusRatio + delta, init.shape === 'ring' ? 0.1 : 0.15, 0.92);
      } else if (init.shape === 'cross' || init.shape === 'arrow') {
        const delta = -localDy / Math.max(16, init.height * 0.5);
        nextRatio = clamp(init.innerRadiusRatio + delta, 0.12, 0.85);
      } else if (init.shape === 'arch') {
        nextRatio = clamp(init.innerRadiusRatio + localDy / Math.max(16, init.height), 0.1, 1);
      } else if (init.shape === 'heart') {
        nextRatio = clamp(init.innerRadiusRatio + localDy / Math.max(16, init.height * 0.4), 0.15, 0.85);
      } else if (init.shape === 'crescent') {
        nextRatio = clamp(init.innerRadiusRatio - localDx / Math.max(16, init.width * 0.45), 0.15, 0.9);
      } else if (init.shape === 'blob') {
        nextRatio = clamp(init.innerRadiusRatio - localDx / Math.max(16, init.width * 0.45), 0.05, 0.45);
      }
      updateLayer(
        drag.targetLayerId,
        (curr) => ({ ...curr, innerRadiusRatio: Number(nextRatio.toFixed(2)) }),
        false,
      );
      return;
    }

    let left = -init.width * 0.5;
    let right = init.width * 0.5;
    let top = -init.height * 0.5;
    let bottom = init.height * 0.5;

    const minSize = 24;
    if (drag.kind.includes('e')) right = Math.max(left + minSize, right + localDx);
    if (drag.kind.includes('w')) left = Math.min(right - minSize, left + localDx);
    if (drag.kind.includes('s')) bottom = Math.max(top + minSize, bottom + localDy);
    if (drag.kind.includes('n')) top = Math.min(bottom - minSize, top + localDy);

    let nextW = right - left;
    let nextH = bottom - top;

    const isCanvaTextScale = init.kind === 'text' && isDiagonal(drag.kind);
    const preserveAspect = isCanvaTextScale || pending.shiftKey;

    if (preserveAspect && init.width > 0 && init.height > 0) {
      const aspect = init.width / init.height;
      if (drag.kind === 'n' || drag.kind === 's') {
        nextW = nextH * aspect;
      } else if (drag.kind === 'e' || drag.kind === 'w') {
        nextH = nextW / aspect;
      } else {
        const scale = Math.max(
          minSize / Math.min(init.width, init.height),
          Math.max(nextW / init.width, nextH / init.height),
        );
        nextW = Math.max(minSize, init.width * scale);
        nextH = Math.max(minSize, init.height * scale);
        if (drag.kind.includes('w')) left = right - nextW;
        else right = left + nextW;
        if (drag.kind.includes('n')) top = bottom - nextH;
        else bottom = top + nextH;
      }
    }

    const localCenterShiftX = (left + right) * 0.5;
    const localCenterShiftY = (top + bottom) * 0.5;
    const worldShiftX = localCenterShiftX * cos - localCenterShiftY * sin;
    const worldShiftY = localCenterShiftX * sin + localCenterShiftY * cos;

    if (isCanvaTextScale) {
      const fontRatio = nextW / Math.max(1, init.width);
      const nextFontSize = Math.max(12, Math.min(1200, Math.round(init.text.fontSize * fontRatio)));
      const nextSpacing = Number((init.text.letterSpacing * fontRatio).toFixed(1));
      updateLayer(
        drag.targetLayerId,
        (curr) => ({
          ...curr,
          x: Math.round(init.x + worldShiftX),
          y: Math.round(init.y + worldShiftY),
          width: Math.round(nextW),
          height: Math.round(nextH),
          text: {
            ...curr.text,
            fontSize: nextFontSize,
            letterSpacing: nextSpacing,
          },
        }),
        false,
      );
      return;
    }

    updateLayer(
      drag.targetLayerId,
      (curr) => ({
        ...curr,
        x: Math.round(init.x + worldShiftX),
        y: Math.round(init.y + worldShiftY),
        width: Math.round(nextW),
        height: Math.round(nextH),
      }),
      false,
    );
  };

  const beginDrag = (
    e: ReactPointerEvent<HTMLElement>,
    kind: DragState['kind'],
  ) => {
    if (e.button !== 0 || layer.locked || inlineEditing) return;

    if (
      kind === 'move' &&
      !e.altKey &&
      layer.kind === 'text' &&
      layer.text.listStyle === 'checkbox' &&
      layer.text.textShape === 'none'
    ) {
      const vpRect = e.currentTarget.parentElement?.getBoundingClientRect();
      if (vpRect) {
        const artX = (e.clientX - vpRect.left - artboardLeft) / Math.max(0.0001, displayScale);
        const artY = (e.clientY - vpRect.top - artboardTop) / Math.max(0.0001, displayScale);
        const hitLine = hitTestTextCheckbox(layer, artX, artY);
        if (hitLine !== null) {
          e.stopPropagation();
          updateLayer(layer.id, (curr) => {
            const currChecked = curr.text.checkedLines ?? [];
            const nextChecked = currChecked.includes(hitLine)
              ? currChecked.filter((n) => n !== hitLine)
              : [...currChecked, hitLine];
            return {
              ...curr,
              text: { ...curr.text, checkedLines: nextChecked },
            };
          });
          return;
        }
      }
    }

    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const snapshot = useStudioStore.getState().config;
    setIsInteractingLayer(true);

    let targetId = layer.id;
    let initial = { ...layer, text: { ...layer.text } };
    let altDuplicated = false;
    if (kind === 'move' && e.altKey) {
      const cloned = cloneLayerInPlace(layer.id);
      if (cloned) {
        targetId = cloned.id;
        initial = { ...cloned, text: { ...cloned.text } };
        altDuplicated = true;
      }
    }

    dragRef.current = {
      kind,
      targetLayerId: targetId,
      altDuplicated,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initialLayer: initial,
      snapshot,
    };
    setActiveMode(kind);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (!dragRef.current) return;
    e.stopPropagation();
    pendingMoveRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      altKey: e.altKey,
      shiftKey: e.shiftKey,
      boxRect:
        dragRef.current.kind === 'rotate'
          ? (e.currentTarget.closest('[data-selection-root]')?.getBoundingClientRect() ?? null)
          : null,
    };
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(applyPendingDragFrame);
    }
  };

  const endDrag = (e: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    e.stopPropagation();
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      applyPendingDragFrame();
    }
    pendingMoveRef.current = null;
    onGuidesChange([]);
    setIsInteractingLayer(false);
    commitHistorySnapshot(drag.snapshot);
    dragRef.current = null;
    setActiveMode(null);
  };

  const finishTextEditing = () => {
    const latest = useStudioStore.getState().config.layers.find((l) => l.id === layer.id);
    const content = latest?.text.content ?? layer.text.content;
    const isEmpty = layer.kind === 'text' && content.trim().length === 0;
    if (textSnapshotRef.current && !isEmpty) {
      commitHistorySnapshot(textSnapshotRef.current);
    }
    textSnapshotRef.current = null;
    if (isEmpty) {
      cleanupEmptyTextLayer(layer.id);
    } else {
      setEditingTextLayerId(null);
    }
  };

  const t = layer.text;
  const padPx = Math.min(screenW * 0.04, 12 * displayScale);
  const inlineTextColor =
    layer.fillType === 'solid'
      ? layer.solidColor
      : (layer.surface.colors[0]?.hex ?? '#FFFFFF');
  const cssAlign = t.textAlign === 'justify-all' ? 'justify' : t.textAlign;

  const showSmartHandles =
    layer.kind === 'shape' &&
    !layer.locked &&
    !inlineEditing &&
    (layer.booleanOps?.length ?? 0) === 0 &&
    screenW >= 44 &&
    screenH >= 44;

  const cornerInsetPx = clamp(
    Math.max(12, layer.cornerRadius * displayScale * 0.72),
    12,
    Math.max(12, Math.min(screenW, screenH) * 0.42),
  );

  const getApexPos = (): { left: number; top: number; cursor: string } => {
    if (layer.shape === 'diamond') {
      return { left: screenW - 6, top: clamp(layer.apexOffset * screenH, 10, screenH - 10), cursor: 'ns-resize' };
    }
    if (layer.shape === 'arrow') {
      return { left: clamp(layer.apexOffset * screenW, 12, screenW - 12), top: Math.max(8, screenH * 0.16), cursor: 'ew-resize' };
    }
    return { left: clamp(layer.apexOffset * screenW, 8, screenW - 8), top: 6, cursor: 'ew-resize' };
  };

  const getInnerPos = (): { left: number; top: number; cursor: string } => {
    switch (layer.shape) {
      case 'star': {
        const valleyAngle = -Math.PI * 0.5 + Math.PI / Math.max(4, layer.sides);
        const rx = Math.cos(valleyAngle) * layer.innerRadiusRatio * (screenW * 0.5);
        const ry = Math.sin(valleyAngle) * layer.innerRadiusRatio * (screenH * 0.5);
        return { left: screenW * 0.5 + rx, top: screenH * 0.5 + ry, cursor: 'nesw-resize' };
      }
      case 'ring':
        return { left: screenW * (0.5 + layer.innerRadiusRatio * 0.5), top: screenH * 0.5, cursor: 'ew-resize' };
      case 'cross':
        return {
          left: screenW * (0.5 + layer.innerRadiusRatio * 0.5),
          top: screenH * (0.5 - layer.innerRadiusRatio * 0.5),
          cursor: 'ns-resize',
        };
      case 'arrow':
        return {
          left: screenW * 0.22,
          top: screenH * (0.5 - layer.innerRadiusRatio * 0.5),
          cursor: 'ns-resize',
        };
      case 'arch':
        return { left: screenW - 6, top: clamp(layer.innerRadiusRatio * screenH, 8, screenH - 6), cursor: 'ns-resize' };
      case 'heart':
        return { left: screenW * 0.5, top: clamp(screenH * (0.18 + layer.innerRadiusRatio * 0.2), 10, screenH * 0.45), cursor: 'ns-resize' };
      case 'crescent':
        return {
          left: clamp(screenW * (0.5 + (0.45 - layer.innerRadiusRatio * 0.4)), 10, screenW - 10),
          top: screenH * 0.5,
          cursor: 'ew-resize',
        };
      case 'blob':
        return {
          left: clamp(screenW * (0.5 + (0.42 - layer.innerRadiusRatio * 0.4)), 10, screenW - 10),
          top: screenH * 0.5,
          cursor: 'ew-resize',
        };
      default:
        return { left: screenW * 0.5, top: screenH * 0.5, cursor: 'pointer' };
    }
  };

  const renderHudLabel = (): string => {
    switch (activeMode) {
      case 'rotate':
        return `${layer.rotation}°`;
      case 'move':
        return `${layer.x}, ${layer.y}`;
      case 'shape-corner':
        return `Radius ${layer.cornerRadius}px`;
      case 'shape-apex':
        return layer.shape === 'diamond'
          ? `Waist ${Math.round(layer.apexOffset * 100)}%`
          : layer.shape === 'arrow'
            ? `Head ${Math.round((1 - layer.apexOffset) * 100)}%`
            : `Apex ${Math.round(layer.apexOffset * 100)}%`;
      case 'shape-inner':
        return `${Math.round(layer.innerRadiusRatio * 100)}%`;
      default:
        return activeMode && layer.kind === 'text' && isDiagonal(activeMode)
          ? `${layer.text.fontSize}px`
          : `${layer.width} × ${layer.height}`;
    }
  };

  const apexPos = getApexPos();
  const innerPos = getInnerPos();

  return (
    <div
      data-selection-root
      style={{
        position: 'absolute',
        left: `${screenX}px`,
        top: `${screenY}px`,
        width: `${screenW}px`,
        height: `${screenH}px`,
        transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
        transformOrigin: 'center center',
      }}
      className="pointer-events-auto z-20 select-none"
      onPointerDown={(e) => beginDrag(e, 'move')}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onDoubleClick={(e) => {
        if (layer.kind === 'text' && !layer.locked) {
          e.stopPropagation();
          textSnapshotRef.current = useStudioStore.getState().config;
          setEditingTextLayerId(layer.id);
        }
      }}
    >
      <div
        className={`h-full w-full border-[1.5px] ${
          layer.locked ? 'border-ink-subtle border-dashed' : 'border-signal'
        } ${inlineEditing ? 'cursor-text' : 'cursor-move'}`}
      />

      {inlineEditing && (
        <textarea
          ref={textareaRef}
          value={t.content}
          onChange={(e) => {
            const val = e.target.value;
            updateLayer(
              layer.id,
              (l) => ({
                ...l,
                name: val.trim().slice(0, 28) || 'Text',
                text: { ...l.text, content: val },
              }),
              false,
            );
          }}
          onPointerDown={(e) => e.stopPropagation()}
          onBlur={() => {
            if (performance.now() - editMountedAtRef.current < 160) {
              requestAnimationFrame(() => textareaRef.current?.focus());
              return;
            }
            finishTextEditing();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' || ((e.metaKey || e.ctrlKey) && e.key === 'Enter')) {
              e.stopPropagation();
              e.preventDefault();
              finishTextEditing();
            }
          }}
          style={{
            fontFamily: `${t.fontFamily}, system-ui, sans-serif`,
            fontSize: `${Math.max(4, t.fontSize * displayScale)}px`,
            fontWeight: t.fontWeight,
            fontStyle: t.italic ? 'italic' : 'normal',
            lineHeight: t.lineHeight,
            letterSpacing: `${t.letterSpacing * displayScale}px`,
            textAlign: cssAlign,
            textTransform: t.textTransform === 'none' ? undefined : t.textTransform,
            padding: `${padPx}px`,
            color: inlineTextColor,
            caretColor: '#3B82F6',
            overflow: t.overflow === 'clip' ? 'hidden' : 'visible',
          }}
          aria-label="Edit text content inline"
          placeholder="Type text..."
          className="placeholder:text-ink-subtle/60 absolute inset-0 h-full w-full resize-none whitespace-pre-wrap break-words bg-transparent outline-hidden"
        />
      )}

      {!layer.locked && !inlineEditing && (
        <>
          <div className="pointer-events-none absolute -top-7 left-1/2 flex -translate-x-1/2 flex-col items-center">
            <button
              type="button"
              aria-label="Rotate element"
              onPointerDown={(e) => beginDrag(e, 'rotate')}
              onPointerMove={handlePointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              className="pointer-events-auto h-3 w-3 rounded-full border-[1.5px] border-signal bg-panel transition-transform hover:scale-125 cursor-grab active:cursor-grabbing"
            />
            <div className="h-4 w-[1.5px] bg-signal" />
          </div>

          {HANDLES.map((h) => {
            const isCorner = isDiagonal(h.id);
            return (
              <button
                key={h.id}
                type="button"
                aria-label={`Resize ${h.id}`}
                style={{ left: h.left, top: h.top, cursor: h.cursor }}
                onPointerDown={(e) => beginDrag(e, h.id)}
                onPointerMove={handlePointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                className={`absolute -translate-x-1/2 -translate-y-1/2 border-[1.5px] border-signal bg-ink transition-transform hover:scale-125 ${
                  layer.kind === 'text' && isCorner
                    ? 'h-2.5 w-2.5 rounded-full'
                    : 'h-2.5 w-2.5 rounded-[2px]'
                }`}
              />
            );
          })}

          {showSmartHandles && supportsCornerHandle(layer.shape) && (
            <button
              type="button"
              aria-label="Drag corner roundness"
              title="Drag to adjust corner roundness"
              style={{ left: `${cornerInsetPx}px`, top: `${cornerInsetPx}px`, cursor: 'nwse-resize' }}
              onPointerDown={(e) => beginDrag(e, 'shape-corner')}
              onPointerMove={handlePointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-signal bg-panel shadow-xs transition-transform hover:scale-125"
            />
          )}

          {showSmartHandles && supportsApexHandle(layer.shape, layer.sides) && (
            <button
              type="button"
              aria-label="Drag shape apex point"
              title="Drag to adjust shape apex"
              style={{ left: `${apexPos.left}px`, top: `${apexPos.top}px`, cursor: apexPos.cursor }}
              onPointerDown={(e) => beginDrag(e, 'shape-apex')}
              onPointerMove={handlePointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-amber-400 bg-panel shadow-xs transition-transform hover:scale-125"
            />
          )}

          {showSmartHandles && supportsInnerHandle(layer.shape) && (
            <button
              type="button"
              aria-label="Drag inner shape geometry"
              title="Drag to adjust inner shape ratio"
              style={{ left: `${innerPos.left}px`, top: `${innerPos.top}px`, cursor: innerPos.cursor }}
              onPointerDown={(e) => beginDrag(e, 'shape-inner')}
              onPointerMove={handlePointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-emerald-400 bg-panel shadow-xs transition-transform hover:scale-125"
            />
          )}
        </>
      )}

      {activeMode && (
        <div
          style={{ transform: `rotate(${-layer.rotation}deg)` }}
          className="pointer-events-none absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-xs border border-border-strong bg-panel px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-ink shadow-xs"
        >
          {renderHudLabel()}
        </div>
      )}
    </div>
  );
}
