import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { DownloadSimple, UploadSimple, X } from '@phosphor-icons/react';
import {
  downloadBackupJson,
  restoreBackup,
  validateBackupJson,
} from '../../db/backup.ts';
import { cn } from '../../lib/cn.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import { STUDIO_COPY, TYPE_SCALE } from '../../styles/Type.ts';
import type { BackupPayload } from '../../types/studio.ts';

export function BackupModal() {
  const open = useStudioStore((s) => s.backupModalOpen);
  const setOpen = useStudioStore((s) => s.setBackupModalOpen);
  const showToast = useStudioStore((s) => s.showToast);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [parsedPayload, setParsedPayload] = useState<BackupPayload | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setParsedPayload(null);
    setParseError(null);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  if (!open) return null;

  const processFile = async (file: File) => {
    setParseError(null);
    setParsedPayload(null);
    try {
      const text = await file.text();
      const result = validateBackupJson(text);
      if (!result.ok) {
        setParseError(result.error);
        return;
      }
      setParsedPayload(result.payload);
    } catch {
      setParseError('Could not read the selected file.');
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  const handleExportDb = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await downloadBackupJson();
      showToast(STUDIO_COPY.toasts.backupExported);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Backup export failed';
      showToast(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async (mode: 'merge' | 'replace') => {
    if (!parsedPayload || busy) return;
    setBusy(true);
    try {
      await restoreBackup(parsedPayload, mode);
      showToast(
        mode === 'merge'
          ? STUDIO_COPY.toasts.backupMerged
          : STUDIO_COPY.toasts.backupReplaced,
      );
      setOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Restore failed';
      showToast(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-md rounded-lg border border-border-strong bg-panel p-5 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h2 id="backup-modal-title" className={TYPE_SCALE.panelTitle}>
            {STUDIO_COPY.modals.backupTitle}
          </h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close backup dialog"
            className="text-ink-muted hover:text-ink cursor-pointer"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-5">
          <section className="space-y-2">
            <h3 className={TYPE_SCALE.sectionHeading}>Export local database</h3>
            <p className="text-xs text-ink-muted">
              Downloads a versioned JSON archive of all saved gradients and custom palettes.
            </p>
            <button
              type="button"
              onClick={handleExportDb}
              disabled={busy}
              className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border border-border-strong bg-surface text-xs font-medium text-ink hover:bg-surface-hover disabled:opacity-60 cursor-pointer"
            >
              <DownloadSimple size={14} weight="bold" aria-hidden="true" />
              <span>Export DB (.json)</span>
            </button>
          </section>

          <section className="space-y-2.5 border-t border-border pt-4">
            <h3 className={TYPE_SCALE.sectionHeading}>Restore from JSON backup</h3>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={cn(
                'flex flex-col items-center justify-center gap-2 rounded-md border border-dashed p-5 text-center transition-colors',
                dragging
                  ? 'border-signal bg-signal/10'
                  : 'border-border-strong bg-surface/40',
              )}
            >
              <UploadSimple size={18} className="text-ink-muted" aria-hidden="true" />
              <p className="text-xs text-ink-muted">
                Drop a <span className="font-mono text-ink">.json</span> backup file here, or
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-sm border border-border-strong bg-panel px-3 py-1 text-xs text-ink hover:bg-surface cursor-pointer"
              >
                Choose file
              </button>
            </div>

            {parseError && (
              <p role="alert" className="text-xs text-danger">
                {parseError}
              </p>
            )}

            {parsedPayload && (
              <div className="space-y-3 rounded-md border border-border-strong bg-surface p-3">
                <p className="text-xs text-ink">
                  Ready to restore{' '}
                  <span className="font-mono font-medium">
                    {parsedPayload.projects.length}
                  </span>{' '}
                  projects and{' '}
                  <span className="font-mono font-medium">
                    {parsedPayload.customPalettes.length}
                  </span>{' '}
                  custom palettes.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleRestore('merge')}
                    disabled={busy}
                    className="h-8 rounded-md bg-ink text-xs font-medium text-canvas hover:bg-ink/90 disabled:opacity-60 cursor-pointer"
                  >
                    Merge with existing
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRestore('replace')}
                    disabled={busy}
                    className="h-8 rounded-md border border-danger/60 bg-danger/15 text-xs font-medium text-ink hover:bg-danger/25 disabled:opacity-60 cursor-pointer"
                  >
                    Replace library
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
