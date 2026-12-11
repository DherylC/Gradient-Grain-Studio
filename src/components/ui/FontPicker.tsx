import { useEffect, useMemo, useRef, useState } from 'react';
import { CaretDown, Check, MagnifyingGlass } from '@phosphor-icons/react';
import { cn } from '../../lib/cn.ts';
import type { StudioSelectOption } from './StudioSelect.tsx';

export interface FontPickerProps {
  value: string;
  options: readonly StudioSelectOption<string>[];
  onChange: (family: string) => void;
  onOptionHover?: (family: string) => void;
  onOptionLeave?: () => void;
  ariaLabel?: string;
}

export function FontPicker({
  value,
  options,
  onChange,
  onOptionHover,
  onOptionLeave,
  ariaLabel = 'Font family',
}: FontPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 240,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) => opt.label.toLowerCase().includes(q) || opt.value.toLowerCase().includes(q),
    );
  }, [options, query]);

  const exactMatch = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return options.some((opt) => opt.value.toLowerCase() === q);
  }, [options, query]);

  const selectedOption = options.find((opt) => opt.value === value);

  const updateMenuPosition = () => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const estHeight = 280;
    const spaceBelow = window.innerHeight - rect.bottom;
    const top =
      spaceBelow >= estHeight || spaceBelow >= rect.top
        ? rect.bottom + 4
        : Math.max(8, rect.top - estHeight - 4);
    const width = Math.max(220, rect.width);
    const left = Math.min(rect.left, window.innerWidth - width - 8);
    setMenuPos({ top, left: Math.max(8, left), width });
  };

  useEffect(() => {
    if (!open) return undefined;
    updateMenuPosition();
    setQuery('');
    const focusTimer = requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });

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
      cancelAnimationFrame(focusTimer);
      onOptionLeave?.();
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onOptionLeave]);

  const selectFont = (family: string) => {
    onOptionLeave?.();
    onChange(family);
    setOpen(false);
  };

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'flex h-8 w-full items-center justify-between gap-2 rounded-sm border border-border bg-surface px-2.5 text-xs text-ink transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-signal cursor-pointer',
          open && 'border-signal',
        )}
      >
        <span
          className="truncate"
          style={{ fontFamily: `${value}, system-ui, sans-serif` }}
        >
          {selectedOption?.label ?? value}
        </span>
        <CaretDown
          size={12}
          className={cn('shrink-0 text-ink-muted transition-transform', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          ref={listRef}
          style={{
            position: 'fixed',
            top: `${menuPos.top}px`,
            left: `${menuPos.left}px`,
            width: `${menuPos.width}px`,
          }}
          className="z-50 flex max-h-72 flex-col overflow-hidden rounded-md border border-border-strong bg-panel shadow-lg"
        >
          <div className="border-b border-border p-1.5">
            <div className="relative">
              <MagnifyingGlass
                size={13}
                className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-ink-subtle"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const first = filtered[0];
                    if (first) {
                      selectFont(first.value);
                    } else if (query.trim()) {
                      selectFont(query.trim());
                    }
                  }
                }}
                aria-label="Search fonts"
                placeholder="Search or type font name..."
                className="h-7 w-full rounded-xs border border-border bg-surface pr-2 pl-7 text-xs text-ink placeholder:text-ink-subtle focus:border-signal focus:outline-hidden"
              />
            </div>
          </div>

          <div role="listbox" className="min-h-0 flex-1 overflow-y-auto p-1">
            {filtered.map((opt) => {
              const selected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onMouseEnter={() => onOptionHover?.(opt.value)}
                  onMouseLeave={() => onOptionLeave?.()}
                  onClick={() => selectFont(opt.value)}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-xs px-2 py-1.5 text-left text-xs transition-colors cursor-pointer',
                    selected
                      ? 'bg-signal/15 text-ink font-medium'
                      : 'text-ink-muted hover:bg-surface hover:text-ink',
                  )}
                >
                  <span
                    className="truncate"
                    style={{ fontFamily: `${opt.value}, system-ui, sans-serif` }}
                  >
                    {opt.label}
                  </span>
                  {selected && (
                    <Check size={12} weight="bold" className="shrink-0 text-signal" aria-hidden="true" />
                  )}
                </button>
              );
            })}

            {!exactMatch && query.trim() && (
              <button
                type="button"
                onClick={() => selectFont(query.trim())}
                className="mt-1 flex w-full items-center justify-between rounded-xs border border-border bg-surface/60 px-2 py-1.5 text-left text-xs text-ink hover:bg-surface cursor-pointer"
              >
                <span className="truncate">Use font "{query.trim()}"</span>
              </button>
            )}

            {filtered.length === 0 && !query.trim() && (
              <p className="px-2 py-3 text-center text-[11px] text-ink-subtle">
                No matching fonts
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
