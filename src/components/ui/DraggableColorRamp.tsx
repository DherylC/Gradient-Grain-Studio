import {
  ArrowsLeftRight,
  DotsSixVertical,
  Lock,
  LockOpen,
  Plus,
  Trash,
} from '@phosphor-icons/react';
import { usePointerReorder } from '../../hooks/usePointerReorder.ts';
import { cn } from '../../lib/cn.ts';
import type { ColorStop } from '../../types/studio.ts';
import { StudioColorPicker } from './StudioColorPicker.tsx';

export interface DraggableColorRampProps {
  colors: ColorStop[];
  maxColors: number;
  onAdd: () => void;
  onRemove: (id: string) => void;
  onUpdate: (id: string, hex: string, recordHistory?: boolean) => void;
  onToggleLock: (id: string) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onReverse: () => void;
  onShift: () => void;
}

export function DraggableColorRamp({
  colors,
  maxColors,
  onAdd,
  onRemove,
  onUpdate,
  onToggleLock,
  onReorder,
  onReverse,
  onShift,
}: DraggableColorRampProps) {
  const { reorderState, setItemRef, startDrag } = usePointerReorder(onReorder);
  const ghostStop =
    reorderState.draggingIndex !== null
      ? colors[reorderState.draggingIndex] ?? null
      : null;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onAdd}
          disabled={colors.length >= maxColors}
          className="inline-flex h-7 flex-1 items-center justify-center gap-1 rounded-sm border border-border-strong bg-surface text-[11px] text-ink hover:bg-surface-hover disabled:opacity-40 cursor-pointer"
        >
          <Plus size={12} aria-hidden="true" />
          <span>Add stop</span>
        </button>
        <button
          type="button"
          onClick={onReverse}
          title="Reverse color order"
          className="inline-flex h-7 items-center gap-1 rounded-sm border border-border bg-surface px-2 text-[11px] text-ink-muted hover:text-ink cursor-pointer"
        >
          <ArrowsLeftRight size={12} aria-hidden="true" />
          <span>Reverse</span>
        </button>
        <button
          type="button"
          onClick={onShift}
          title="Shift color stops"
          className="inline-flex h-7 items-center rounded-sm border border-border bg-surface px-2 text-[11px] text-ink-muted hover:text-ink cursor-pointer"
        >
          Shift
        </button>
      </div>

      <ul className="space-y-1.5">
        {colors.map((stop, index) => {
          const isDragging = reorderState.draggingIndex === index;
          const isOver =
            reorderState.overIndex === index &&
            reorderState.draggingIndex !== null &&
            reorderState.draggingIndex !== index;
          const insertBefore =
            isOver && (reorderState.draggingIndex ?? 0) > index;
          const insertAfter =
            isOver && (reorderState.draggingIndex ?? 0) < index;

          return (
            <li key={stop.id} className="relative">
              {insertBefore && (
                <div className="pointer-events-none absolute -top-1 inset-x-1 z-20 h-0.5 rounded-full bg-signal" />
              )}

              <div
                ref={setItemRef(index)}
                onPointerDown={(e) => {
                  const target = e.target;
                  if (target instanceof HTMLElement && target.closest('button, input')) return;
                  startDrag(index, e);
                }}
                className={cn(
                  'flex items-center gap-1.5 rounded-sm border border-border bg-surface/50 p-1.5 select-none',
                  isDragging && 'opacity-30',
                )}
              >
                <button
                  type="button"
                  onPointerDown={(e) => startDrag(index, e)}
                  aria-label={`Drag color stop ${index + 1}`}
                  title="Drag to reorder"
                  className="inline-flex h-6 w-4 shrink-0 items-center justify-center text-ink-subtle hover:text-ink cursor-grab active:cursor-grabbing"
                >
                  <DotsSixVertical size={12} aria-hidden="true" />
                </button>

                <StudioColorPicker
                  size="sm"
                  value={stop.hex}
                  ariaLabel={`Color stop ${index + 1}`}
                  onChange={(hex, record = true) => onUpdate(stop.id, hex, record)}
                />

                <input
                  type="text"
                  value={stop.hex}
                  onChange={(e) => onUpdate(stop.id, e.target.value, true)}
                  aria-label={`Hex code for stop ${index + 1}`}
                  className="h-6 min-w-0 flex-1 rounded-xs border border-border bg-panel px-1.5 font-mono text-[11px] text-ink focus:border-signal focus:outline-hidden"
                />

                <button
                  type="button"
                  onClick={() => onToggleLock(stop.id)}
                  aria-pressed={stop.locked}
                  aria-label={stop.locked ? `Unlock stop ${index + 1}` : `Lock stop ${index + 1}`}
                  className={cn(
                    'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-xs cursor-pointer',
                    stop.locked ? 'text-signal bg-signal/15' : 'text-ink-subtle hover:text-ink',
                  )}
                >
                  {stop.locked ? (
                    <Lock size={12} weight="duotone" aria-hidden="true" />
                  ) : (
                    <LockOpen size={12} aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onRemove(stop.id)}
                  disabled={colors.length <= 2}
                  aria-label={`Remove stop ${index + 1}`}
                  className="inline-flex h-6 w-5 shrink-0 items-center justify-center rounded-xs text-ink-muted hover:text-danger disabled:opacity-30 cursor-pointer"
                >
                  <Trash size={11} aria-hidden="true" />
                </button>
              </div>

              {insertAfter && (
                <div className="pointer-events-none absolute -bottom-1 inset-x-1 z-20 h-0.5 rounded-full bg-signal" />
              )}
            </li>
          );
        })}
      </ul>

      {ghostStop && (
        <div
          style={{
            position: 'fixed',
            left: `${reorderState.ghostLeft}px`,
            top: `${reorderState.ghostTop}px`,
            width: `${reorderState.ghostWidth}px`,
            height: `${reorderState.ghostHeight}px`,
          }}
          className="pointer-events-none z-50 flex items-center gap-2 rounded-sm border border-signal bg-panel/95 px-2 shadow-lg"
        >
          <DotsSixVertical size={12} className="text-signal" aria-hidden="true" />
          <span
            className="h-4 w-5 shrink-0 rounded-xs border border-border-strong"
            style={{ backgroundColor: ghostStop.hex }}
          />
          <span className="font-mono text-[11px] text-ink">{ghostStop.hex}</span>
        </div>
      )}
    </div>
  );
}
