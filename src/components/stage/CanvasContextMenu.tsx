import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CaretRight,
  Circle,
  CircleNotch,
  Copy,
  Cross,
  Diamond,
  Exclude,
  FolderOpen,
  Folders,
  Heart,
  Hexagon,
  Intersect,
  Minus,
  Moon,
  Plus,
  Rectangle,
  Shapes,
  Square,
  Star,
  Subtract,
  TextT,
  Trash,
  Triangle,
  Unite,
} from '@phosphor-icons/react';
import { cn } from '../../lib/cn.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import type { BooleanOp, ShapeKind } from '../../types/studio.ts';

const SHAPE_ITEMS: Array<{
  shape: ShapeKind;
  label: string;
  supportsPoints?: boolean;
}> = [
  { shape: 'rect', label: 'Rectangle' },
  { shape: 'rounded-rect', label: 'Rounded' },
  { shape: 'ellipse', label: 'Ellipse' },
  { shape: 'triangle', label: 'Triangle' },
  { shape: 'polygon', label: 'Polygon', supportsPoints: true },
  { shape: 'star', label: 'Star', supportsPoints: true },
  { shape: 'diamond', label: 'Diamond' },
  { shape: 'ring', label: 'Ring' },
  { shape: 'cross', label: 'Cross' },
  { shape: 'arrow', label: 'Arrow' },
  { shape: 'pill', label: 'Pill' },
  { shape: 'arch', label: 'Arch' },
  { shape: 'blob', label: 'Blob' },
  { shape: 'heart', label: 'Heart' },
  { shape: 'crescent', label: 'Moon' },
];

const QUICK_POINTS = [3, 4, 5, 6, 8, 10, 12] as const;

export function CanvasContextMenu() {
  const menu = useStudioStore((s) => s.contextMenu);
  const closeContextMenu = useStudioStore((s) => s.closeContextMenu);
  const layers = useStudioStore((s) => s.config.layers);
  const selectedLayerIds = useStudioStore((s) => s.selectedLayerIds);
  const addShapeLayer = useStudioStore((s) => s.addShapeLayer);
  const addTextLayer = useStudioStore((s) => s.addTextLayer);
  const duplicateLayers = useStudioStore((s) => s.duplicateLayers);
  const removeLayers = useStudioStore((s) => s.removeLayers);
  const groupSelectedLayers = useStudioStore((s) => s.groupSelectedLayers);
  const ungroupSelectedLayers = useStudioStore((s) => s.ungroupSelectedLayers);
  const bringLayerForward = useStudioStore((s) => s.bringLayerForward);
  const sendLayerBackward = useStudioStore((s) => s.sendLayerBackward);
  const bringLayerToFront = useStudioStore((s) => s.bringLayerToFront);
  const sendLayerToBack = useStudioStore((s) => s.sendLayerToBack);
  const applyBooleanOp = useStudioStore((s) => s.applyBooleanOp);

  const menuRef = useRef<HTMLDivElement>(null);
  const shapesCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointsCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [shapesOpen, setShapesOpen] = useState(false);
  const [hoveredPointsShape, setHoveredPointsShape] = useState<'polygon' | 'star' | null>(null);
  const [polygonPoints, setPolygonPoints] = useState(6);
  const [starPoints, setStarPoints] = useState(5);

  const clearShapesTimer = () => {
    if (shapesCloseTimerRef.current !== null) {
      clearTimeout(shapesCloseTimerRef.current);
      shapesCloseTimerRef.current = null;
    }
  };

  const clearPointsTimer = () => {
    if (pointsCloseTimerRef.current !== null) {
      clearTimeout(pointsCloseTimerRef.current);
      pointsCloseTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (!menu) return undefined;
    clearShapesTimer();
    clearPointsTimer();
    setShapesOpen(menu.mode === 'add');
    setHoveredPointsShape(null);

    const onDown = (e: PointerEvent) => {
      if (menuRef.current && e.target instanceof Node && !menuRef.current.contains(e.target)) {
        closeContextMenu();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeContextMenu();
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      clearShapesTimer();
      clearPointsTimer();
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [menu, closeContextMenu]);

  if (!menu) return null;

  const winW = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const winH = typeof window !== 'undefined' ? window.innerHeight : 800;
  const menuW = 236;
  const shapesW = 248;
  const pointsW = 176;

  const estHeight =
    selectedLayerIds.length >= 2 ? 430 : selectedLayerIds.length === 1 ? 300 : 125;
  const clampedLeft = Math.max(8, Math.min(menu.screenX, winW - menuW - 8));
  const clampedTop = Math.max(8, Math.min(menu.screenY, winH - estHeight));

  const openShapesLeft = clampedLeft + menuW + shapesW + 12 > winW && clampedLeft > shapesW + 16;
  const openPointsLeft = openShapesLeft
    ? clampedLeft - shapesW - pointsW - 12 < 8
    : clampedLeft + menuW + shapesW + pointsW + 16 > winW;

  const hasGroupedSelection = layers.some(
    (l) => selectedLayerIds.includes(l.id) && Boolean(l.groupId),
  );

  const openShapesSubmenu = () => {
    clearShapesTimer();
    setShapesOpen(true);
  };

  const scheduleCloseShapesSubmenu = () => {
    clearShapesTimer();
    shapesCloseTimerRef.current = setTimeout(() => {
      setShapesOpen(false);
      setHoveredPointsShape(null);
    }, 180);
  };

  const openPointsModal = (shape: 'polygon' | 'star') => {
    clearShapesTimer();
    clearPointsTimer();
    setHoveredPointsShape(shape);
  };

  const scheduleClosePointsModal = () => {
    clearPointsTimer();
    pointsCloseTimerRef.current = setTimeout(() => {
      setHoveredPointsShape(null);
    }, 200);
  };

  const insertShape = (shape: ShapeKind, sides?: number) => {
    addShapeLayer(
      shape,
      { x: menu.artboardX, y: menu.artboardY },
      sides !== undefined ? { sides } : undefined,
    );
    closeContextMenu();
  };

  const insertText = () => {
    addTextLayer({ x: menu.artboardX, y: menu.artboardY });
    closeContextMenu();
  };

  const renderShapeIcon = (shape: ShapeKind) => {
    switch (shape) {
      case 'rect':
        return <Square size={14} weight="duotone" aria-hidden="true" />;
      case 'rounded-rect':
      case 'pill':
      case 'arch':
        return <Rectangle size={14} weight="duotone" aria-hidden="true" />;
      case 'ellipse':
      case 'blob':
        return <Circle size={14} weight="duotone" aria-hidden="true" />;
      case 'triangle':
        return <Triangle size={14} weight="duotone" aria-hidden="true" />;
      case 'polygon':
        return <Hexagon size={14} weight="duotone" aria-hidden="true" />;
      case 'star':
        return <Star size={14} weight="duotone" aria-hidden="true" />;
      case 'diamond':
        return <Diamond size={14} weight="duotone" aria-hidden="true" />;
      case 'ring':
        return <CircleNotch size={14} weight="duotone" aria-hidden="true" />;
      case 'cross':
        return <Cross size={14} weight="duotone" aria-hidden="true" />;
      case 'arrow':
        return <ArrowRight size={14} weight="duotone" aria-hidden="true" />;
      case 'heart':
        return <Heart size={14} weight="duotone" aria-hidden="true" />;
      case 'crescent':
        return <Moon size={14} weight="duotone" aria-hidden="true" />;
    }
  };

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label="Canvas context menu"
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        position: 'fixed',
        top: `${clampedTop}px`,
        left: `${clampedLeft}px`,
        width: `${menuW}px`,
      }}
      className="z-50 rounded-lg border border-border-strong bg-panel p-1.5 shadow-lg"
    >
      <div className="px-2 py-1 text-[11px] font-medium text-ink-muted">
        Add element
      </div>

      <button
        type="button"
        role="menuitem"
        onMouseEnter={() => scheduleCloseShapesSubmenu()}
        onClick={insertText}
        className="mb-1 flex w-full items-center gap-2 rounded-sm border border-border bg-surface/60 px-2 py-1.5 text-left text-xs font-medium text-ink transition-colors hover:border-border-strong hover:bg-surface cursor-pointer"
      >
        <TextT size={14} weight="duotone" className="text-signal" aria-hidden="true" />
        <span>Text layer</span>
      </button>

      {/* Hover/Click submenu trigger for all 15 shapes */}
      <div
        className="relative"
        onMouseEnter={openShapesSubmenu}
        onMouseLeave={scheduleCloseShapesSubmenu}
      >
        <button
          type="button"
          role="menuitem"
          aria-haspopup="menu"
          aria-expanded={shapesOpen}
          onClick={() => (shapesOpen ? setShapesOpen(false) : openShapesSubmenu())}
          className={cn(
            'flex w-full items-center justify-between gap-2 rounded-sm border px-2 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer',
            shapesOpen
              ? 'border-signal/60 bg-surface text-ink'
              : 'border-border bg-surface/60 text-ink hover:border-border-strong hover:bg-surface',
          )}
        >
          <span className="flex items-center gap-2">
            <Shapes size={14} weight="duotone" className="text-signal" aria-hidden="true" />
            <span>Add shape</span>
          </span>
          <CaretRight size={12} className="text-ink-muted" aria-hidden="true" />
        </button>

        {shapesOpen && (
          <div
            role="menu"
            aria-label="Shapes list"
            onMouseEnter={openShapesSubmenu}
            onMouseLeave={scheduleCloseShapesSubmenu}
            style={{ width: `${shapesW}px` }}
            className={cn(
              'absolute top-0 z-50 rounded-lg border border-border-strong bg-panel p-1.5 shadow-lg',
              openShapesLeft ? 'right-full mr-1' : 'left-full ml-1',
            )}
          >
            {/* Invisible hover bridge between trigger and submenu */}
            <div
              aria-hidden="true"
              className={cn(
                'absolute top-0 bottom-0 w-2.5',
                openShapesLeft ? '-right-2' : '-left-2',
              )}
            />

            <div className="px-2 py-1 text-[11px] font-medium text-ink-muted">
              Choose shape
            </div>

            <div className="grid grid-cols-2 gap-0.5">
              {SHAPE_ITEMS.map((item) => {
                const isPolygon = item.shape === 'polygon';
                const isStar = item.shape === 'star';
                const activePoints = isPolygon ? polygonPoints : starPoints;
                const pointsHovered = hoveredPointsShape === item.shape;

                return (
                  <div
                    key={item.shape}
                    className="relative"
                    onMouseEnter={() => {
                      if (isPolygon || isStar) {
                        openPointsModal(item.shape);
                      } else {
                        scheduleClosePointsModal();
                      }
                    }}
                    onMouseLeave={() => {
                      if (isPolygon || isStar) {
                        scheduleClosePointsModal();
                      }
                    }}
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() =>
                        insertShape(
                          item.shape,
                          isPolygon || isStar ? activePoints : undefined,
                        )
                      }
                      className={cn(
                        'flex w-full items-center justify-between gap-1 rounded-sm px-2 py-1.5 text-left text-xs text-ink transition-colors hover:bg-surface cursor-pointer',
                        pointsHovered && 'bg-surface ring-1 ring-signal/50',
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span className="shrink-0 text-ink-muted">
                          {renderShapeIcon(item.shape)}
                        </span>
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.supportsPoints && (
                        <span className="flex items-center gap-0.5 font-mono text-[10px] text-ink-subtle">
                          <span>{activePoints}</span>
                          <CaretRight size={9} aria-hidden="true" />
                        </span>
                      )}
                    </button>

                    {(isPolygon || isStar) && pointsHovered && (
                      <div
                        role="dialog"
                        aria-label={isPolygon ? 'Polygon sides' : 'Star points'}
                        onMouseEnter={() => openPointsModal(item.shape)}
                        onMouseLeave={scheduleClosePointsModal}
                        style={{ width: `${pointsW}px` }}
                        className={cn(
                          'absolute -top-2 z-50 rounded-md border border-border-strong bg-panel p-2 shadow-lg',
                          openPointsLeft ? 'right-full mr-1' : 'left-full ml-1',
                        )}
                      >
                        {/* Invisible hover bridge between Polygon/Star item and points modal */}
                        <div
                          aria-hidden="true"
                          className={cn(
                            'absolute -top-2 -bottom-2 w-3',
                            openPointsLeft ? '-right-2.5' : '-left-2.5',
                          )}
                        />

                        {(() => {
                          const setActivePoints = isPolygon ? setPolygonPoints : setStarPoints;
                          const minPts = isPolygon ? 3 : 4;
                          return (
                            <>
                              <div className="mb-1.5 flex items-center justify-between">
                                <span className="text-[11px] font-medium text-ink">
                                  {isPolygon ? 'Sides' : 'Points'}
                                </span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActivePoints((p) => Math.max(minPts, p - 1));
                                    }}
                                    aria-label="Decrease points"
                                    className="inline-flex h-5 w-5 items-center justify-center rounded-xs border border-border bg-surface text-ink-muted hover:text-ink cursor-pointer"
                                  >
                                    <Minus size={10} aria-hidden="true" />
                                  </button>
                                  <span className="w-5 text-center font-mono text-[11px] tabular-nums text-ink">
                                    {activePoints}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActivePoints((p) => Math.min(12, p + 1));
                                    }}
                                    aria-label="Increase points"
                                    className="inline-flex h-5 w-5 items-center justify-center rounded-xs border border-border bg-surface text-ink-muted hover:text-ink cursor-pointer"
                                  >
                                    <Plus size={10} aria-hidden="true" />
                                  </button>
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {QUICK_POINTS.filter((n) => n >= minPts).map((pts) => (
                                  <button
                                    key={pts}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActivePoints(pts);
                                      insertShape(item.shape, pts);
                                    }}
                                    className={cn(
                                      'h-5 min-w-6 rounded-xs border px-1.5 font-mono text-[10px] tabular-nums cursor-pointer',
                                      activePoints === pts
                                        ? 'border-signal bg-signal/20 text-ink'
                                        : 'border-border bg-surface text-ink-muted hover:text-ink',
                                    )}
                                  >
                                    {pts}
                                  </button>
                                ))}
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {selectedLayerIds.length >= 2 && (
        <div
          onMouseEnter={() => scheduleCloseShapesSubmenu()}
          className="mt-1.5 space-y-0.5 border-t border-border pt-1.5"
        >
          <div className="px-2 py-0.5 text-[10px] font-medium text-ink-subtle">
            Mask / Boolean ({selectedLayerIds.length} layers)
          </div>
          {(
            [
              { op: 'subtract', label: 'Subtract (Cut)' },
              { op: 'intersect', label: 'Intersect (Crop)' },
              { op: 'union', label: 'Union (Merge)' },
              { op: 'exclude', label: 'Exclude (XOR)' },
            ] as Array<{ op: BooleanOp; label: string }>
          ).map((item) => (
            <button
              key={item.op}
              type="button"
              role="menuitem"
              onClick={() => {
                applyBooleanOp(item.op);
                closeContextMenu();
              }}
              className="flex w-full items-center gap-2 rounded-sm px-2 py-1 text-left text-xs text-ink hover:bg-surface cursor-pointer"
            >
              <span className="text-ink-muted">
                {item.op === 'subtract' && <Subtract size={13} weight="duotone" aria-hidden="true" />}
                {item.op === 'intersect' && <Intersect size={13} weight="duotone" aria-hidden="true" />}
                {item.op === 'union' && <Unite size={13} weight="duotone" aria-hidden="true" />}
                {item.op === 'exclude' && <Exclude size={13} weight="duotone" aria-hidden="true" />}
              </span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      )}

      {selectedLayerIds.length > 0 && (
        <div
          onMouseEnter={() => scheduleCloseShapesSubmenu()}
          className="mt-1.5 space-y-0.5 border-t border-border pt-1.5"
        >
          {(selectedLayerIds.length >= 2 || hasGroupedSelection) && (
            <div className="mb-1 flex gap-1">
              {selectedLayerIds.length >= 2 && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    groupSelectedLayers();
                    closeContextMenu();
                  }}
                  className="flex flex-1 items-center justify-center gap-1 rounded-sm border border-border bg-surface/60 px-2 py-1 text-[11px] text-ink hover:bg-surface cursor-pointer"
                >
                  <Folders size={12} weight="duotone" className="text-signal" aria-hidden="true" />
                  <span>Group</span>
                </button>
              )}
              {hasGroupedSelection && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    ungroupSelectedLayers();
                    closeContextMenu();
                  }}
                  className="flex flex-1 items-center justify-center gap-1 rounded-sm border border-border bg-surface/60 px-2 py-1 text-[11px] text-ink hover:bg-surface cursor-pointer"
                >
                  <FolderOpen size={12} weight="duotone" aria-hidden="true" />
                  <span>Ungroup</span>
                </button>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-1 pb-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                bringLayerForward(selectedLayerIds);
                closeContextMenu();
              }}
              className="rounded-sm border border-border bg-surface/60 px-1.5 py-1 text-center text-[11px] text-ink hover:bg-surface cursor-pointer"
            >
              Bring forward
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                sendLayerBackward(selectedLayerIds);
                closeContextMenu();
              }}
              className="rounded-sm border border-border bg-surface/60 px-1.5 py-1 text-center text-[11px] text-ink hover:bg-surface cursor-pointer"
            >
              Send backward
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                bringLayerToFront(selectedLayerIds);
                closeContextMenu();
              }}
              className="rounded-sm border border-border bg-surface/60 px-1.5 py-1 text-center text-[11px] text-ink hover:bg-surface cursor-pointer"
            >
              Bring to Front
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                sendLayerToBack(selectedLayerIds);
                closeContextMenu();
              }}
              className="rounded-sm border border-border bg-surface/60 px-1.5 py-1 text-center text-[11px] text-ink hover:bg-surface cursor-pointer"
            >
              Send to Back
            </button>
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              duplicateLayers(selectedLayerIds);
              closeContextMenu();
            }}
            className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-xs text-ink hover:bg-surface cursor-pointer"
          >
            <Copy size={13} className="text-ink-muted" aria-hidden="true" />
            <span>
              {selectedLayerIds.length > 1
                ? `Duplicate (${selectedLayerIds.length})`
                : 'Duplicate selected'}
            </span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              removeLayers(selectedLayerIds);
              closeContextMenu();
            }}
            className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-xs text-danger hover:bg-danger/10 cursor-pointer"
          >
            <Trash size={13} aria-hidden="true" />
            <span>
              {selectedLayerIds.length > 1
                ? `Delete (${selectedLayerIds.length})`
                : 'Delete selected'}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
