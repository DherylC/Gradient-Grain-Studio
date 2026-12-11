import { useEffect, useRef, useState } from 'react';
import { CaretDown, Check } from '@phosphor-icons/react';
import { cn } from '../../lib/cn.ts';

export interface StudioSelectOption<T extends string> {
  value: T;
  label: string;
}

export interface StudioSelectProps<T extends string> {
  id?: string;
  value: T;
  options: readonly StudioSelectOption<T>[];
  onChange: (value: T) => void;
  onOptionHover?: (value: T) => void;
  onOptionLeave?: () => void;
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
}

export function StudioSelect<T extends string>({
  id,
  value,
  options,
  onChange,
  onOptionHover,
  onOptionLeave,
  ariaLabel,
  disabled = false,
  className,
}: StudioSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 160,
  });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value) ?? options[0];

  const updateMenuPosition = () => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const estHeight = Math.min(240, options.length * 30 + 12);
    const spaceBelow = window.innerHeight - rect.bottom;
    const top =
      spaceBelow >= estHeight || spaceBelow >= rect.top
        ? rect.bottom + 4
        : Math.max(8, rect.top - estHeight - 4);
    const left = Math.min(rect.left, window.innerWidth - Math.max(140, rect.width) - 8);
    setMenuPos({ top, left: Math.max(8, left), width: Math.max(120, rect.width) });
  };

  useEffect(() => {
    if (!open) return undefined;
    updateMenuPosition();

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (triggerRef.current?.contains(target) || listRef.current?.contains(target)) return;
      onOptionLeave?.();
      setOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onOptionLeave?.();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      onOptionLeave?.();
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, options.length, onOptionLeave]);

  const handleToggle = () => {
    if (disabled) return;
    setOpen((prev) => !prev);
  };

  return (
    <div className={cn('relative', className)}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={handleToggle}
        className={cn(
          'flex h-7 w-full items-center justify-between gap-2 rounded-sm border border-border bg-surface px-2.5 text-xs text-ink transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-signal cursor-pointer disabled:cursor-not-allowed disabled:opacity-45',
          open && 'border-signal',
        )}
      >
        <span className="truncate">{selectedOption?.label ?? value}</span>
        <CaretDown
          size={12}
          className={cn('shrink-0 text-ink-muted transition-transform', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          ref={listRef}
          role="listbox"
          style={{
            position: 'fixed',
            top: `${menuPos.top}px`,
            left: `${menuPos.left}px`,
            minWidth: `${menuPos.width}px`,
          }}
          className="z-50 max-h-60 overflow-y-auto rounded-md border border-border-strong bg-panel p-1 shadow-lg"
        >
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={selected}
                onMouseEnter={() => onOptionHover?.(opt.value)}
                onMouseLeave={() => onOptionLeave?.()}
                onClick={() => {
                  onOptionLeave?.();
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  'flex w-full items-center justify-between gap-2 rounded-xs px-2 py-1.5 text-left text-xs transition-colors cursor-pointer',
                  selected
                    ? 'bg-signal/15 text-ink font-medium'
                    : 'text-ink-muted hover:bg-surface hover:text-ink',
                )}
              >
                <span className="truncate">{opt.label}</span>
                {selected && <Check size={12} weight="bold" className="shrink-0 text-signal" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
