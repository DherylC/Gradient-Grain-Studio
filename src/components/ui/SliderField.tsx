import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { cn } from '../../lib/cn.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import { TYPE_SCALE } from '../../styles/Type.ts';
import type { GradientConfig } from '../../types/studio.ts';

export interface SliderFieldProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  defaultValue?: number;
  unit?: string;
  precision?: number;
  disabled?: boolean;
  onChange: (nextValue: number, recordHistory: boolean) => void;
}

function snapAndClamp(raw: number, min: number, max: number, step: number): number {
  const clamped = Math.max(min, Math.min(max, raw));
  const snapped = Math.round((clamped - min) / step) * step + min;
  const rounded = Number(snapped.toFixed(6));
  return Math.max(min, Math.min(max, rounded));
}

export function SliderField({
  id,
  label,
  value,
  min,
  max,
  step,
  defaultValue,
  unit = '',
  precision = 2,
  disabled = false,
  onChange,
}: SliderFieldProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragSnapshotRef = useRef<GradientConfig | null>(null);
  const labelScrubRef = useRef<{
    startX: number;
    startVal: number;
    moved: boolean;
    snapshot: GradientConfig;
  } | null>(null);
  const commitHistorySnapshot = useStudioStore((s) => s.commitHistorySnapshot);

  const formatNumeric = (val: number) =>
    step >= 1 && precision === 0 ? String(Math.round(val)) : val.toFixed(precision);

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(() => formatNumeric(value));

  useEffect(() => {
    if (!editing) {
      setDraft(formatNumeric(value));
    }
  }, [value, editing, precision, step]);

  const span = Math.max(0.0001, max - min);
  const pct = Math.max(0, Math.min(100, ((value - min) / span) * 100));

  const valueFromClientX = (clientX: number): number => {
    const track = trackRef.current;
    if (!track) return value;
    const rect = track.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    return snapAndClamp(min + ratio * span, min, max, step);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragSnapshotRef.current = useStudioStore.getState().config;
    const next = valueFromClientX(event.clientX);
    onChange(next, false);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || !dragSnapshotRef.current) return;
    const next = valueFromClientX(event.clientX);
    onChange(next, false);
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragSnapshotRef.current) return;
    const next = valueFromClientX(event.clientX);
    onChange(next, false);
    commitHistorySnapshot(dragSnapshotRef.current);
    dragSnapshotRef.current = null;
  };

  const handleSliderKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    let next: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = value + step;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = value - step;
    else if (event.key === 'PageUp') next = value + step * 10;
    else if (event.key === 'PageDown') next = value - step * 10;
    else if (event.key === 'Home') next = min;
    else if (event.key === 'End') next = max;

    if (next !== null) {
      event.preventDefault();
      onChange(snapAndClamp(next, min, max, step), true);
    }
  };

  const commitDraft = () => {
    setEditing(false);
    const cleaned = draft.replace(/[^0-9.-]/g, '');
    const parsed = Number(cleaned);
    if (!Number.isFinite(parsed) || cleaned === '' || cleaned === '-') {
      setDraft(formatNumeric(value));
      return;
    }
    const clamped = snapAndClamp(parsed, min, max, step);
    setDraft(formatNumeric(clamped));
    if (clamped !== value) {
      onChange(clamped, true);
    }
  };

  const handleDoubleClick = () => {
    if (disabled || defaultValue === undefined) return;
    onChange(snapAndClamp(defaultValue, min, max, step), true);
  };

  const handleLabelPointerDown = (event: ReactPointerEvent<HTMLLabelElement>) => {
    if (disabled || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    labelScrubRef.current = {
      startX: event.clientX,
      startVal: value,
      moved: false,
      snapshot: useStudioStore.getState().config,
    };
  };

  const handleLabelPointerMove = (event: ReactPointerEvent<HTMLLabelElement>) => {
    const scrub = labelScrubRef.current;
    if (disabled || !scrub) return;
    const dx = event.clientX - scrub.startX;
    if (!scrub.moved && Math.abs(dx) < 2) return;
    scrub.moved = true;
    const fine = event.shiftKey ? 0.2 : 1;
    const perPx = Math.max(step * 0.25, span / 160) * fine;
    const next = snapAndClamp(scrub.startVal + dx * perPx, min, max, step);
    onChange(next, false);
  };

  const handleLabelPointerUp = () => {
    const scrub = labelScrubRef.current;
    if (!scrub) return;
    labelScrubRef.current = null;
    if (scrub.moved) {
      commitHistorySnapshot(scrub.snapshot);
    }
  };

  return (
    <div className={cn('space-y-1', disabled && 'opacity-45')}>
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={`${id}-input`}
          onPointerDown={handleLabelPointerDown}
          onPointerMove={handleLabelPointerMove}
          onPointerUp={handleLabelPointerUp}
          onPointerCancel={handleLabelPointerUp}
          onDoubleClick={handleDoubleClick}
          className={cn(TYPE_SCALE.label, 'cursor-ew-resize select-none')}
          title={
            defaultValue !== undefined
              ? 'Drag horizontally to scrub · Double-click to reset'
              : 'Drag horizontally to scrub'
          }
        >
          {label}
        </label>

        <div className="flex items-center gap-0.5">
          <input
            id={`${id}-input`}
            type="text"
            inputMode="decimal"
            disabled={disabled}
            value={editing ? draft : formatNumeric(value)}
            onFocus={(e) => {
              setEditing(true);
              setDraft(formatNumeric(value));
              e.currentTarget.select();
            }}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitDraft}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commitDraft();
                e.currentTarget.blur();
              } else if (e.key === 'Escape') {
                setEditing(false);
                setDraft(formatNumeric(value));
                e.currentTarget.blur();
              }
            }}
            className="h-5 w-14 rounded-xs border border-transparent bg-transparent px-1 text-right font-mono text-[11px] tabular-nums text-ink-muted transition-colors hover:border-border focus:border-signal focus:bg-surface focus:text-ink focus:outline-hidden"
          />
          {unit && <span className="font-mono text-[10px] text-ink-subtle">{unit}</span>}
        </div>
      </div>

      {/* Custom studio slider track */}
      <div
        ref={trackRef}
        id={id}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-disabled={disabled}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleSliderKeyDown}
        className="group relative flex h-4 w-full items-center touch-none cursor-ew-resize focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal"
      >
        <div className="relative h-1 w-full overflow-hidden rounded-full bg-border">
          <div
            style={{ width: `${pct}%` }}
            className="h-full bg-ink-muted transition-colors group-hover:bg-signal"
          />
        </div>
        <div
          style={{ left: `${pct}%` }}
          className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 rounded-full border border-canvas bg-ink transition-transform group-hover:scale-110 group-focus-visible:bg-signal"
        />
      </div>
    </div>
  );
}
