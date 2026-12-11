import { useEffect, useRef } from 'react';
import { Lock, LockOpen } from '@phosphor-icons/react';
import { cn } from '../../lib/cn.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import { LOCK_CATEGORIES, type LockCategory } from '../../types/studio.ts';

const LOCK_LABELS: Record<LockCategory, string> = {
  engineMode: 'Engine mode',
  colors: 'Colors and palette',
  transform: 'Shape and transform',
  transparentBg: 'Transparent background',
  edgeSmoothing: 'Edge smoothing',
  postFx: 'Post-FX pipeline',
};

export function RandomizeLockPopover() {
  const open = useStudioStore((s) => s.lockPopoverOpen);
  const setOpen = useStudioStore((s) => s.setLockPopoverOpen);
  const locks = useStudioStore((s) => s.locks);
  const toggleLock = useStudioStore((s) => s.toggleLock);
  const setAllLocks = useStudioStore((s) => s.setAllLocks);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (event: PointerEvent) => {
      if (panelRef.current && event.target instanceof Node && !panelRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, setOpen]);

  if (!open) return null;

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Randomize lock filters"
      className="absolute top-full left-0 z-50 mt-2 w-64 rounded-lg border border-border-strong bg-panel p-2.5 shadow-lg"
    >
      <div className="mb-2 flex items-center justify-between border-b border-border pb-2">
        <span className="text-xs font-medium text-ink">Lock filters</span>
        <div className="flex items-center gap-2 text-[11px]">
          <button
            type="button"
            onClick={() => setAllLocks(true)}
            className="text-ink-muted hover:text-ink cursor-pointer"
          >
            Lock all
          </button>
          <span className="text-border-strong">/</span>
          <button
            type="button"
            onClick={() => setAllLocks(false)}
            className="text-ink-muted hover:text-ink cursor-pointer"
          >
            Clear
          </button>
        </div>
      </div>

      <ul className="space-y-1">
        {LOCK_CATEGORIES.map((category) => {
          const isLocked = locks[category];
          return (
            <li key={category}>
              <button
                type="button"
                onClick={() => toggleLock(category)}
                aria-pressed={isLocked}
                className={cn(
                  'flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left text-xs transition-colors cursor-pointer',
                  isLocked
                    ? 'bg-signal/15 text-ink'
                    : 'text-ink-muted hover:bg-surface hover:text-ink',
                )}
              >
                <span>{LOCK_LABELS[category]}</span>
                {isLocked ? (
                  <Lock size={14} weight="duotone" className="text-signal" aria-hidden="true" />
                ) : (
                  <LockOpen size={14} className="text-ink-subtle" aria-hidden="true" />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
