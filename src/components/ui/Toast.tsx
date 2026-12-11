import { useEffect } from 'react';
import { CheckCircle, WarningCircle, X } from '@phosphor-icons/react';
import { useStudioStore } from '../../store/useStudioStore.ts';
import { cn } from '../../lib/cn.ts';

export function Toast() {
  const toast = useStudioStore((s) => s.toast);
  const clearToast = useStudioStore((s) => s.clearToast);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(clearToast, 3200);
    return () => window.clearTimeout(timer);
  }, [toast, clearToast]);

  if (!toast) return null;

  const isError = toast.tone === 'error';

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'fixed top-4 right-4 z-50 flex items-center gap-2.5 rounded-md border bg-panel px-3.5 py-2 text-xs text-ink shadow-lg',
        isError ? 'border-danger/60' : 'border-border-strong',
      )}
    >
      {isError ? (
        <WarningCircle size={15} weight="duotone" className="shrink-0 text-danger" aria-hidden="true" />
      ) : (
        <CheckCircle size={15} weight="duotone" className="shrink-0 text-signal" aria-hidden="true" />
      )}
      <span>{toast.text}</span>
      <button
        type="button"
        onClick={clearToast}
        aria-label="Dismiss notification"
        className="ml-1 text-ink-muted hover:text-ink cursor-pointer"
      >
        <X size={13} aria-hidden="true" />
      </button>
    </div>
  );
}
