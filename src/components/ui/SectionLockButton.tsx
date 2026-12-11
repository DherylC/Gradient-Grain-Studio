import { Lock, LockOpen } from '@phosphor-icons/react';
import { cn } from '../../lib/cn.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import type { LockCategory } from '../../types/studio.ts';

export interface SectionLockButtonProps {
  category: LockCategory;
  label: string;
}

export function SectionLockButton({ category, label }: SectionLockButtonProps) {
  const locked = useStudioStore((s) => s.locks[category]);
  const toggleLock = useStudioStore((s) => s.toggleLock);

  return (
    <button
      type="button"
      onClick={() => toggleLock(category)}
      aria-pressed={locked}
      aria-label={locked ? `Unlock ${label} for randomization` : `Lock ${label} during randomization`}
      title={locked ? `${label} locked during Randomize` : `Lock ${label} during Randomize`}
      className={cn(
        'inline-flex h-6 w-6 items-center justify-center rounded-sm border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-signal',
        locked
          ? 'border-signal/60 bg-signal/15 text-signal'
          : 'border-transparent text-ink-subtle hover:bg-surface hover:text-ink',
      )}
    >
      {locked ? (
        <Lock size={13} weight="duotone" aria-hidden="true" />
      ) : (
        <LockOpen size={13} weight="regular" aria-hidden="true" />
      )}
    </button>
  );
}
