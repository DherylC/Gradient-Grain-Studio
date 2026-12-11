import { useEffect, useState } from 'react';
import { Copy, FloppyDisk, X } from '@phosphor-icons/react';
import { createProject, updateProject } from '../../db/studioDb.ts';
import { renderThumbnailDataUrl } from '../../engines/exportEngine.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import { STUDIO_COPY, TYPE_SCALE } from '../../styles/Type.ts';

export function SaveProjectModal() {
  const open = useStudioStore((s) => s.saveModalOpen);
  const saveModalMode = useStudioStore((s) => s.saveModalMode);
  const setOpen = useStudioStore((s) => s.setSaveModalOpen);
  const activeProjectId = useStudioStore((s) => s.activeProjectId);
  const activeProjectName = useStudioStore((s) => s.activeProjectName);
  const activeProjectTags = useStudioStore((s) => s.activeProjectTags);
  const markSaved = useStudioStore((s) => s.markSaved);
  const showToast = useStudioStore((s) => s.showToast);

  const [name, setName] = useState(activeProjectName);
  const [tagsText, setTagsText] = useState(activeProjectTags.join(', '));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(
      saveModalMode === 'new' && activeProjectId
        ? `${activeProjectName} (Copy)`
        : activeProjectName,
    );
    setTagsText(activeProjectTags.join(', '));
  }, [open, saveModalMode, activeProjectId, activeProjectName, activeProjectTags]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  if (!open) return null;

  const parseTags = (): string[] =>
    tagsText
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

  const handleSave = async (mode: 'create' | 'overwrite') => {
    if (saving) return;
    setSaving(true);
    try {
      const config = useStudioStore.getState().config;
      const thumbnail = await renderThumbnailDataUrl(config);
      const tags = parseTags();

      if (mode === 'overwrite' && activeProjectId) {
        const updated = await updateProject(activeProjectId, {
          name,
          tags,
          config,
          thumbnail,
        });
        markSaved(updated);
        showToast(STUDIO_COPY.toasts.savedOverwrite);
      } else {
        const created = await createProject({
          name,
          tags,
          config,
          thumbnail,
        });
        markSaved(created);
        showToast(activeProjectId ? STUDIO_COPY.toasts.savedCopy : STUDIO_COPY.toasts.savedNew);
      }
      setOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save gradient';
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-md rounded-lg border border-border-strong bg-panel p-5 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h2 id="save-modal-title" className={TYPE_SCALE.panelTitle}>
            {STUDIO_COPY.modals.saveTitle}
          </h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close save dialog"
            className="text-ink-muted hover:text-ink cursor-pointer"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <div className="space-y-1">
            <label htmlFor="save-project-name" className={TYPE_SCALE.label}>
              Project name
            </label>
            <input
              id="save-project-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Solar Contour 04"
              className="h-9 w-full rounded-md border border-border-strong bg-surface px-3 text-xs text-ink focus:border-signal focus:outline-hidden"
              autoFocus
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="save-project-tags" className={TYPE_SCALE.label}>
              Tags (comma-separated)
            </label>
            <input
              id="save-project-tags"
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="contour, neon, poster"
              className="h-9 w-full rounded-md border border-border bg-surface px-3 text-xs text-ink focus:border-signal focus:outline-hidden"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="h-9 rounded-md border border-border px-3 text-xs text-ink-muted hover:text-ink cursor-pointer"
          >
            Cancel
          </button>

          {activeProjectId && saveModalMode !== 'new' ? (
            <>
              <button
                type="button"
                onClick={() => handleSave('create')}
                disabled={saving}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3 text-xs font-medium text-ink hover:bg-surface-hover disabled:opacity-60 cursor-pointer"
              >
                <Copy size={14} aria-hidden="true" />
                <span>Save as Copy</span>
              </button>
              <button
                type="button"
                onClick={() => handleSave('overwrite')}
                disabled={saving}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-ink px-3.5 text-xs font-medium text-canvas hover:bg-ink/90 disabled:opacity-60 cursor-pointer"
              >
                <FloppyDisk size={14} weight="duotone" aria-hidden="true" />
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => handleSave('create')}
              disabled={saving}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-ink px-3.5 text-xs font-medium text-canvas hover:bg-ink/90 disabled:opacity-60 cursor-pointer"
            >
              <FloppyDisk size={14} weight="duotone" aria-hidden="true" />
              <span>
                {saving
                  ? 'Saving...'
                  : activeProjectId
                    ? 'Save As New'
                    : 'Save to Library'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
