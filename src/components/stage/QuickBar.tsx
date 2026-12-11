import { useEffect, useRef, useState } from 'react';
import {
  ArrowClockwise,
  ArrowCounterClockwise,
  ArrowRight,
  CaretUp,
  Circle,
  CircleNotch,
  Cross,
  Cursor,
  Diamond,
  Hand,
  Heart,
  Hexagon,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  Minus,
  Moon,
  Plus,
  Rectangle,
  Square,
  Star,
  TextT,
  Triangle,
} from '@phosphor-icons/react';
import { cn } from '../../lib/cn.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import { STUDIO_COPY } from '../../styles/Type.ts';
import type { ShapeKind } from '../../types/studio.ts';

const DRAW_SHAPES: Array<{
  shape: ShapeKind;
  label: string;
  supportsPoints?: boolean;
}> = [
  { shape: 'rect', label: 'Rectangle' },
  { shape: 'rounded-rect', label: 'Rounded rect' },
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
  { shape: 'blob', label: 'Organic blob' },
  { shape: 'heart', label: 'Heart' },
  { shape: 'crescent', label: 'Crescent' },
];

export function QuickBar() {
  const activeTool = useStudioStore((s) => s.activeTool);
  const activeDrawShape = useStudioStore((s) => s.activeDrawShape);
  const activeDrawSides = useStudioStore((s) => s.activeDrawSides);
  const zoom = useStudioStore((s) => s.zoom);
  const canUndo = useStudioStore((s) => s.past.length > 0);
  const canRedo = useStudioStore((s) => s.future.length > 0);

  const setActiveTool = useStudioStore((s) => s.setActiveTool);
  const setActiveDrawShape = useStudioStore((s) => s.setActiveDrawShape);
  const setZoom = useStudioStore((s) => s.setZoom);
  const resetViewport = useStudioStore((s) => s.resetViewport);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);

  const [shapeMenuOpen, setShapeMenuOpen] = useState(false);
  const shapePickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!shapeMenuOpen) return undefined;
    const onDown = (e: PointerEvent) => {
      if (
        shapePickerRef.current &&
        e.target instanceof Node &&
        !shapePickerRef.current.contains(e.target)
      ) {
        setShapeMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShapeMenuOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [shapeMenuOpen]);

  const renderShapeGlyph = (shape: ShapeKind) => {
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
    <div className="pointer-events-auto relative z-20 flex items-center gap-1 rounded-lg border border-border-strong bg-panel/95 px-2 py-1.5 backdrop-blur-xs">
      <button
        type="button"
        onClick={() => {
          setActiveTool('select');
          setShapeMenuOpen(false);
        }}
        aria-pressed={activeTool === 'select'}
        aria-label="Select and move tool (V)"
        title="Select / Move (V)"
        className={cn(
          'inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer',
          activeTool === 'select'
            ? 'bg-signal/18 text-signal'
            : 'text-ink-muted hover:bg-surface hover:text-ink',
        )}
      >
        <Cursor size={15} weight="duotone" aria-hidden="true" />
      </button>

      <div ref={shapePickerRef} className="relative flex items-center">
        <button
          type="button"
          onClick={() => setActiveTool('shape')}
          aria-pressed={activeTool === 'shape'}
          aria-label="Draw shape tool"
          title="Drag on canvas to draw active shape"
          className={cn(
            'inline-flex h-8 items-center gap-1 rounded-l-md px-2 text-xs transition-colors cursor-pointer',
            activeTool === 'shape'
              ? 'bg-signal/18 text-signal'
              : 'text-ink-muted hover:bg-surface hover:text-ink',
          )}
        >
          {renderShapeGlyph(activeDrawShape)}
          <span className="hidden sm:inline">Shape</span>
        </button>

        <button
          type="button"
          onClick={() => setShapeMenuOpen((prev) => !prev)}
          aria-expanded={shapeMenuOpen}
          aria-label="Choose shape to draw"
          title="Choose shape to draw"
          className={cn(
            'inline-flex h-8 w-5 items-center justify-center rounded-r-md border-l border-border transition-colors cursor-pointer',
            activeTool === 'shape' || shapeMenuOpen
              ? 'bg-signal/15 text-signal'
              : 'text-ink-muted hover:bg-surface hover:text-ink',
          )}
        >
          <CaretUp size={11} aria-hidden="true" />
        </button>

        {shapeMenuOpen && (
          <div
            role="menu"
            aria-label="Draw shape options"
            className="absolute bottom-full left-0 z-50 mb-2 w-72 rounded-lg border border-border-strong bg-panel p-1.5 shadow-lg"
          >
            <div className="px-2 py-1 text-[11px] font-medium text-ink-muted">
              Drag on canvas to draw shape
            </div>
            <div className="grid grid-cols-2 gap-0.5">
              {DRAW_SHAPES.map((item) => {
                const isSelected = activeTool === 'shape' && activeDrawShape === item.shape;
                const minPts = item.shape === 'polygon' ? 3 : 4;
                return (
                  <div
                    key={item.shape}
                    className={cn(
                      'flex items-center gap-1',
                      item.supportsPoints && 'col-span-2',
                    )}
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setActiveDrawShape(
                          item.shape,
                          item.supportsPoints ? Math.max(minPts, activeDrawSides) : undefined,
                        );
                        setShapeMenuOpen(false);
                      }}
                      className={cn(
                        'flex min-w-0 flex-1 items-center gap-2 rounded-sm px-2 py-1.5 text-left text-xs transition-colors cursor-pointer',
                        isSelected
                          ? 'bg-signal/15 text-ink font-medium'
                          : 'text-ink hover:bg-surface',
                      )}
                    >
                      <span className="text-ink-muted">{renderShapeGlyph(item.shape)}</span>
                      <span className="truncate">{item.label}</span>
                    </button>

                    {item.supportsPoints && (
                      <div className="flex shrink-0 items-center gap-0.5 pr-1">
                        <button
                          type="button"
                          onClick={() =>
                            setActiveDrawShape(item.shape, Math.max(minPts, activeDrawSides - 1))
                          }
                          aria-label="Decrease points"
                          className="inline-flex h-5 w-5 items-center justify-center rounded-xs border border-border bg-surface text-ink-muted hover:text-ink cursor-pointer"
                        >
                          <Minus size={10} aria-hidden="true" />
                        </button>
                        <span className="w-5 text-center font-mono text-[10px] tabular-nums text-ink">
                          {Math.max(minPts, activeDrawSides)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveDrawShape(item.shape, Math.min(12, activeDrawSides + 1))
                          }
                          aria-label="Increase points"
                          className="inline-flex h-5 w-5 items-center justify-center rounded-xs border border-border bg-surface text-ink-muted hover:text-ink cursor-pointer"
                        >
                          <Plus size={10} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => {
          setActiveTool('text');
          setShapeMenuOpen(false);
        }}
        aria-pressed={activeTool === 'text'}
        aria-label="Text tool (T)"
        title="Drag on canvas to create text box (T)"
        className={cn(
          'inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs transition-colors cursor-pointer',
          activeTool === 'text'
            ? 'bg-signal/18 text-signal'
            : 'text-ink-muted hover:bg-surface hover:text-ink',
        )}
      >
        <TextT size={15} weight="duotone" aria-hidden="true" />
        <span className="hidden sm:inline">Text</span>
      </button>

      <button
        type="button"
        onClick={() => {
          setActiveTool('hand');
          setShapeMenuOpen(false);
        }}
        aria-pressed={activeTool === 'hand'}
        aria-label="Move / Pan canvas tool (H)"
        title="Hand / Pan canvas (H)"
        className={cn(
          'inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer',
          activeTool === 'hand'
            ? 'bg-signal/18 text-signal'
            : 'text-ink-muted hover:bg-surface hover:text-ink',
        )}
      >
        <Hand size={15} weight="duotone" aria-hidden="true" />
      </button>

      <div className="mx-0.5 h-5 w-px bg-border" aria-hidden="true" />

      <button
        type="button"
        onClick={() => {
          setActiveTool('zoom');
          setShapeMenuOpen(false);
        }}
        aria-pressed={activeTool === 'zoom'}
        aria-label="Zoom tool (Z)"
        title="Zoom tool (Z) — Click to zoom in, Alt+Click to zoom out"
        className={cn(
          'inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer',
          activeTool === 'zoom'
            ? 'bg-signal/18 text-signal'
            : 'text-ink-muted hover:bg-surface hover:text-ink',
        )}
      >
        <MagnifyingGlassPlus size={15} weight="duotone" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={() => setZoom(zoom / 1.2)}
        aria-label="Zoom out"
        title="Zoom out"
        className="inline-flex h-7 w-6 items-center justify-center rounded-xs text-ink-muted hover:bg-surface hover:text-ink cursor-pointer"
      >
        <MagnifyingGlassMinus size={13} aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={resetViewport}
        title="Reset zoom & center (0)"
        className="h-7 min-w-11 rounded-xs px-1 font-mono text-[11px] tabular-nums text-ink-muted hover:bg-surface hover:text-ink cursor-pointer"
      >
        {Math.round(zoom * 100)}%
      </button>

      <button
        type="button"
        onClick={() => setZoom(zoom * 1.2)}
        aria-label="Zoom in"
        title="Zoom in"
        className="inline-flex h-7 w-6 items-center justify-center rounded-xs text-ink-muted hover:bg-surface hover:text-ink cursor-pointer"
      >
        <Plus size={12} aria-hidden="true" />
      </button>

      <div className="mx-0.5 h-5 w-px bg-border" aria-hidden="true" />

      <button
        type="button"
        onClick={undo}
        disabled={!canUndo}
        aria-label={STUDIO_COPY.quickBar.undo}
        title="Undo (Ctrl+Z)"
        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface hover:text-ink disabled:pointer-events-none disabled:opacity-35 cursor-pointer"
      >
        <ArrowCounterClockwise size={15} aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={redo}
        disabled={!canRedo}
        aria-label={STUDIO_COPY.quickBar.redo}
        title="Redo (Ctrl+Shift+Z)"
        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface hover:text-ink disabled:pointer-events-none disabled:opacity-35 cursor-pointer"
      >
        <ArrowClockwise size={15} aria-hidden="true" />
      </button>
    </div>
  );
}
