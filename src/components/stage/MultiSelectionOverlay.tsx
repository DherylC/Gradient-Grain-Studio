import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  AlignBottom,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignLeft,
  AlignRight,
  AlignTop,
  Columns,
  Exclude,
  FolderOpen,
  Folders,
  Intersect,
  Rows,
  Subtract,
  Unite,
} from '@phosphor-icons/react';
import { getLayerWorldBounds, hitTestLayer } from '../../engines/shapeGeometry.ts';
import { computeGroupSnapGuides, type SnapGuide } from '../../lib/snapGuides.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import type { BooleanOp, GradientConfig, ShapeLayer } from '../../types/studio.ts';

type CornerHandle = 'nw' | 'ne' | 'se' | 'sw';

export interface MultiSelectionOverlayProps {
  layers: ShapeLayer[];
  allLayers: ShapeLayer[];
  canvasSize: { width: number; height: number };
  artboardLeft: number;
  artboardTop: number;
  displayScale: number;
  onGuidesChange: (guides: SnapGuide[]) => void;
  onDeepSelect?: (layerId: string, editText: boolean) => void;
}

interface GroupDragState {
  kind: 'move' | CornerHandle;
  startClientX: number;
  startClientY: number;
  initBounds: { minX: number; maxX: number; minY: number; maxY: number };
  initLayers: ShapeLayer[];
  snapshot: GradientConfig;
}

interface PendingPointer {
  clientX: number;
  clientY: number;
  altKey: boolean;
}

const CORNERS: Array<{ id: CornerHandle; left: string; top: string; cursor: string }> = [
  { id: 'nw', left: '0%', top: '0%', cursor: 'nwse-resize' },
  { id: 'ne', left: '100%', top: '0%', cursor: 'nesw-resize' },
  { id: 'se', left: '100%', top: '100%', cursor: 'nwse-resize' },
  { id: 'sw', left: '0%', top: '100%', cursor: 'nesw-resize' },
];

const BOOL_BUTTONS: Array<{ op: BooleanOp; label: string; title: string }> = [
  { op: 'subtract', label: 'Cut', title: 'Subtract top shape(s) from bottom layer' },
  { op: 'intersect', label: 'Crop', title: 'Intersect bottom layer with top shape(s)' },
  { op: 'union', label: 'Merge', title: 'Union / Merge selected layers' },
  { op: 'exclude', label: 'Exclude', title: 'Exclude overlapping area (XOR)' },
];

export function MultiSelectionOverlay({
  layers,
  allLayers,
  canvasSize,
  artboardLeft,
  artboardTop,
  displayScale,
  onGuidesChange,
  onDeepSelect,
}: MultiSelectionOverlayProps) {
  const updateLayers = useStudioStore((s) => s.updateLayers);
  const commitHistorySnapshot = useStudioStore((s) => s.commitHistorySnapshot);
  const setIsInteractingLayer = useStudioStore((s) => s.setIsInteractingLayer);
  const applyBooleanOp = useStudioStore((s) => s.applyBooleanOp);
  const alignLayers = useStudioStore((s) => s.alignLayers);
  const distributeLayers = useStudioStore((s) => s.distributeLayers);
  const groupSelectedLayers = useStudioStore((s) => s.groupSelectedLayers);
  const ungroupSelectedLayers = useStudioStore((s) => s.ungroupSelectedLayers);

  const dragRef = useRef<GroupDragState | null>(null);
  const pendingRef = useRef<PendingPointer | null>(null);
  const rafRef = useRef<number | null>(null);
  const [dragging, setDragging] = useState<GroupDragState['kind'] | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      onGuidesChange([]);
      setIsInteractingLayer(false);
    };
  }, [setIsInteractingLayer, onGuidesChange]);

  const groupBounds = useMemo(() => {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const layer of layers) {
      const b = getLayerWorldBounds(layer);
      if (b.minX < minX) minX = b.minX;
      if (b.maxX > maxX) maxX = b.maxX;
      if (b.minY < minY) minY = b.minY;
      if (b.maxY > maxY) maxY = b.maxY;
    }
    return { minX, maxX, minY, maxY };
  }, [layers]);

  const applyPendingFrame = () => {
    rafRef.current = null;
    const drag = dragRef.current;
    const pending = pendingRef.current;
    if (!drag || !pending) return;

    const dxArt = (pending.clientX - drag.startClientX) / Math.max(0.0001, displayScale);
    const dyArt = (pending.clientY - drag.startClientY) / Math.max(0.0001, displayScale);
    const initMap = new Map(drag.initLayers.map((l) => [l.id, l]));
    const ids = drag.initLayers.map((l) => l.id);

    if (drag.kind === 'move') {
      let finalDx = Math.round(dxArt);
      let finalDy = Math.round(dyArt);
      if (pending.altKey) {
        onGuidesChange([]);
      } else {
        const snapThreshold = 8 / Math.max(0.05, displayScale);
        const snap = computeGroupSnapGuides(
          drag.initBounds,
          dxArt,
          dyArt,
          new Set(ids),
          allLayers,
          canvasSize,
          snapThreshold,
        );
        finalDx = snap.dx;
        finalDy = snap.dy;
        onGuidesChange(snap.guides);
      }
      updateLayers(
        ids,
        (curr) => {
          const init = initMap.get(curr.id);
          if (!init || curr.locked) return curr;
          return { ...curr, x: init.x + finalDx, y: init.y + finalDy };
        },
        false,
      );
      return;
    }

    const b = drag.initBounds;
    const bw = Math.max(12, b.maxX - b.minX);
    const bh = Math.max(12, b.maxY - b.minY);
    const anchorX = drag.kind.includes('w') ? b.maxX : b.minX;
    const anchorY = drag.kind.includes('n') ? b.maxY : b.minY;

    const rawScaleX = drag.kind.includes('w') ? (bw - dxArt) / bw : (bw + dxArt) / bw;
    const rawScaleY = drag.kind.includes('n') ? (bh - dyArt) / bh : (bh + dyArt) / bh;
    const scale = Math.max(0.1, Math.min(8, Math.max(rawScaleX, rawScaleY)));

    updateLayers(
      ids,
      (curr) => {
        const init = initMap.get(curr.id);
        if (!init || curr.locked) return curr;
        const nextW = Math.max(24, Math.round(init.width * scale));
        const nextH = Math.max(24, Math.round(init.height * scale));
        const nextX = Math.round(anchorX + (init.x - anchorX) * scale);
        const nextY = Math.round(anchorY + (init.y - anchorY) * scale);
        if (init.kind === 'text') {
          return {
            ...curr,
            x: nextX,
            y: nextY,
            width: nextW,
            height: nextH,
            text: {
              ...curr.text,
              fontSize: Math.max(12, Math.min(1200, Math.round(init.text.fontSize * scale))),
            },
          };
        }
        return { ...curr, x: nextX, y: nextY, width: nextW, height: nextH };
      },
      false,
    );
  };

  const beginDrag = (e: ReactPointerEvent<HTMLElement>, kind: GroupDragState['kind']) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsInteractingLayer(true);
    dragRef.current = {
      kind,
      startClientX: e.clientX,
      startClientY: e.clientY,
      initBounds: { ...groupBounds },
      initLayers: layers.map((l) => ({ ...l, text: { ...l.text } })),
      snapshot: useStudioStore.getState().config,
    };
    setDragging(kind);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (!dragRef.current) return;
    e.stopPropagation();
    pendingRef.current = { clientX: e.clientX, clientY: e.clientY, altKey: e.altKey };
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(applyPendingFrame);
    }
  };

  const endDrag = (e: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    e.stopPropagation();
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      applyPendingFrame();
    }
    pendingRef.current = null;
    onGuidesChange([]);
    setIsInteractingLayer(false);
    commitHistorySnapshot(drag.snapshot);
    dragRef.current = null;
    setDragging(null);
  };

  const boxLeft = artboardLeft + groupBounds.minX * displayScale;
  const boxTop = artboardTop + groupBounds.minY * displayScale;
  const boxW = Math.max(8, (groupBounds.maxX - groupBounds.minX) * displayScale);
  const boxH = Math.max(8, (groupBounds.maxY - groupBounds.minY) * displayScale);

  const renderBoolIcon = (op: BooleanOp) => {
    switch (op) {
      case 'subtract':
        return <Subtract size={13} weight="duotone" aria-hidden="true" />;
      case 'intersect':
        return <Intersect size={13} weight="duotone" aria-hidden="true" />;
      case 'union':
        return <Unite size={13} weight="duotone" aria-hidden="true" />;
      case 'exclude':
        return <Exclude size={13} weight="duotone" aria-hidden="true" />;
    }
  };

  const firstGroupId = layers[0]?.groupId;
  const allSameGroup =
    Boolean(firstGroupId) &&
    layers.every((l) => l.groupId === firstGroupId) &&
    allLayers.filter((l) => l.groupId === firstGroupId).length === layers.length;
  const hasAnyGroup = layers.some((l) => Boolean(l.groupId));

  return (
    <>
      {layers.map((layer) => (
        <div
          key={`sel-${layer.id}`}
          style={{
            position: 'absolute',
            left: `${artboardLeft + layer.x * displayScale}px`,
            top: `${artboardTop + layer.y * displayScale}px`,
            width: `${Math.max(4, layer.width * displayScale)}px`,
            height: `${Math.max(4, layer.height * displayScale)}px`,
            transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
          }}
          className="pointer-events-none z-15 border border-signal/55"
        />
      ))}

      <div
        style={{
          position: 'absolute',
          left: `${boxLeft}px`,
          top: `${boxTop}px`,
          width: `${boxW}px`,
          height: `${boxH}px`,
        }}
        className="pointer-events-auto z-20 select-none"
        onPointerDown={(e) => beginDrag(e, 'move')}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={(e) => {
          if (!onDeepSelect) return;
          const vpRect = e.currentTarget.parentElement?.getBoundingClientRect();
          if (!vpRect) return;
          const artX = (e.clientX - vpRect.left - artboardLeft) / Math.max(0.0001, displayScale);
          const artY = (e.clientY - vpRect.top - artboardTop) / Math.max(0.0001, displayScale);
          for (let i = layers.length - 1; i >= 0; i -= 1) {
            const candidate = layers[i];
            if (!candidate || !candidate.visible || candidate.locked) continue;
            if (hitTestLayer(candidate, artX, artY)) {
              e.stopPropagation();
              onDeepSelect(candidate.id, candidate.kind === 'text');
              break;
            }
          }
        }}
      >
        <div className="h-full w-full border-[1.5px] border-signal cursor-move" />

        {/* Boolean / Mask + Group + Align toolbar */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute -top-11 left-1/2 flex -translate-x-1/2 items-center gap-0.5 whitespace-nowrap rounded-md border border-border-strong bg-panel/95 px-1.5 py-1 shadow-lg"
        >
          <span className="px-1 font-mono text-[10px] text-ink-muted">
            {layers.length}
          </span>
          <span className="mx-0.5 h-4 w-px bg-border" aria-hidden="true" />
          {!allSameGroup && (
            <button
              type="button"
              onClick={groupSelectedLayers}
              title="Group selection (Ctrl+G)"
              className="inline-flex h-6 items-center gap-1 rounded-xs px-1.5 text-[11px] font-medium text-ink hover:bg-surface hover:text-signal cursor-pointer"
            >
              <Folders size={13} weight="duotone" aria-hidden="true" />
              <span>Group</span>
            </button>
          )}
          {hasAnyGroup && (
            <button
              type="button"
              onClick={ungroupSelectedLayers}
              title="Ungroup (Ctrl+Shift+G)"
              className="inline-flex h-6 items-center gap-1 rounded-xs px-1.5 text-[11px] font-medium text-ink hover:bg-surface hover:text-signal cursor-pointer"
            >
              <FolderOpen size={13} weight="duotone" aria-hidden="true" />
              <span>Ungroup</span>
            </button>
          )}
          <span className="mx-0.5 h-4 w-px bg-border" aria-hidden="true" />
          {BOOL_BUTTONS.map((btn) => (
            <button
              key={btn.op}
              type="button"
              onClick={() => applyBooleanOp(btn.op)}
              title={btn.title}
              className="inline-flex h-6 items-center gap-1 rounded-xs px-1.5 text-[11px] font-medium text-ink hover:bg-surface hover:text-signal cursor-pointer"
            >
              {renderBoolIcon(btn.op)}
              <span>{btn.label}</span>
            </button>
          ))}
          <span className="mx-0.5 h-4 w-px bg-border" aria-hidden="true" />
          {(
            [
              { mode: 'left', icon: <AlignLeft size={12} aria-hidden="true" />, title: 'Align left edges' },
              { mode: 'center-h', icon: <AlignCenterHorizontal size={12} aria-hidden="true" />, title: 'Align horizontal centers' },
              { mode: 'right', icon: <AlignRight size={12} aria-hidden="true" />, title: 'Align right edges' },
              { mode: 'top', icon: <AlignTop size={12} aria-hidden="true" />, title: 'Align top edges' },
              { mode: 'center-v', icon: <AlignCenterVertical size={12} aria-hidden="true" />, title: 'Align vertical centers' },
              { mode: 'bottom', icon: <AlignBottom size={12} aria-hidden="true" />, title: 'Align bottom edges' },
            ] as const
          ).map((a) => (
            <button
              key={a.mode}
              type="button"
              onClick={() => alignLayers(layers.map((l) => l.id), a.mode)}
              title={a.title}
              aria-label={a.title}
              className="inline-flex h-6 w-6 items-center justify-center rounded-xs text-ink-muted hover:bg-surface hover:text-ink cursor-pointer"
            >
              {a.icon}
            </button>
          ))}
          {layers.length >= 3 && (
            <>
              <button
                type="button"
                onClick={() => distributeLayers(layers.map((l) => l.id), 'horizontal')}
                title="Distribute horizontally"
                aria-label="Distribute horizontally"
                className="inline-flex h-6 w-6 items-center justify-center rounded-xs text-ink-muted hover:bg-surface hover:text-ink cursor-pointer"
              >
                <Columns size={12} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => distributeLayers(layers.map((l) => l.id), 'vertical')}
                title="Distribute vertically"
                aria-label="Distribute vertically"
                className="inline-flex h-6 w-6 items-center justify-center rounded-xs text-ink-muted hover:bg-surface hover:text-ink cursor-pointer"
              >
                <Rows size={12} aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        {CORNERS.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-label={`Resize selection ${c.id}`}
            style={{ left: c.left, top: c.top, cursor: c.cursor }}
            onPointerDown={(e) => beginDrag(e, c.id)}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-[2px] border-[1.5px] border-signal bg-ink transition-transform hover:scale-125"
          />
        ))}

        {dragging && (
          <div className="pointer-events-none absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-xs border border-border-strong bg-panel px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-ink shadow-xs">
            {Math.round(groupBounds.maxX - groupBounds.minX)} ×{' '}
            {Math.round(groupBounds.maxY - groupBounds.minY)}
          </div>
        )}
      </div>
    </>
  );
}
