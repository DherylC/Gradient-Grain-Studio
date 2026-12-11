import { useEffect } from 'react';
import { Warning, X } from '@phosphor-icons/react';

export interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-sm overflow-hidden rounded-lg border border-border-strong bg-panel shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <Warning size={16} weight="duotone" className="text-danger" aria-hidden="true" />
            <h2 id="confirm-modal-title" className="text-sm font-semibold text-ink">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="inline-flex h-6 w-6 items-center justify-center rounded-xs text-ink-muted hover:bg-surface hover:text-ink cursor-pointer"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>

        <div className="px-4 py-4">
          <p className="text-xs leading-relaxed text-ink-muted">{message}</p>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border bg-surface/40 px-4 py-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-8 items-center rounded-sm border border-border-strong bg-surface px-3 text-xs font-medium text-ink hover:bg-surface-hover cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex h-8 items-center rounded-sm bg-danger px-3.5 text-xs font-medium text-white hover:bg-danger/90 cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
