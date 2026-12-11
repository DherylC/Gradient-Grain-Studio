import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Check,
  Copy,
  Database,
  FileZip,
  MagnifyingGlass,
  PencilSimple,
  Trash,
  X,
} from '@phosphor-icons/react';
import {
  deleteProject,
  deleteProjects,
  duplicateProject,
  renameProject,
  studioDb,
} from '../../db/studioDb.ts';
import { exportBatchZip, type RenderProgress } from '../../engines/exportEngine.ts';
import { cn } from '../../lib/cn.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import { STUDIO_COPY, TYPE_SCALE } from '../../styles/Type.ts';
import { EXPORT_FORMATS, type ExportFormat, type SavedProject } from '../../types/studio.ts';
import { StudioCheckbox } from '../ui/StudioCheckbox.tsx';
import { StudioSelect, type StudioSelectOption } from '../ui/StudioSelect.tsx';

const FORMAT_OPTIONS: readonly StudioSelectOption<ExportFormat>[] = EXPORT_FORMATS.map((fmt) => ({
  value: fmt,
  label: fmt.toUpperCase(),
}));

export function LibraryTab() {
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [batchFormat, setBatchFormat] = useState<ExportFormat>('png');
  const [batchProgress, setBatchProgress] = useState<RenderProgress | null>(null);

  const activeProjectId = useStudioStore((s) => s.activeProjectId);
  const loadProject = useStudioStore((s) => s.loadProject);
  const clearActiveProject = useStudioStore((s) => s.clearActiveProject);
  const setSaveModalOpen = useStudioStore((s) => s.setSaveModalOpen);
  const setBackupModalOpen = useStudioStore((s) => s.setBackupModalOpen);
  const showToast = useStudioStore((s) => s.showToast);

  const projects = useLiveQuery(
    () => studioDb.projects.orderBy('updatedAt').reverse().toArray(),
    [],
    [],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.config.engineMode.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }, [projects, search]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const selectAllVisible = () => {
    setSelectedIds(filtered.map((p) => p.id));
  };

  const clearSelection = () => {
    setSelectedIds([]);
  };

  const handleStartRename = (project: SavedProject) => {
    setRenamingId(project.id);
    setRenameDraft(project.name);
  };

  const handleCommitRename = async (id: string) => {
    await renameProject(id, renameDraft);
    setRenamingId(null);
  };

  const handleDeleteOne = async (id: string) => {
    await deleteProject(id);
    setSelectedIds((prev) => prev.filter((item) => item !== id));
    if (activeProjectId === id) {
      clearActiveProject();
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0) return;
    await deleteProjects(selectedIds);
    if (activeProjectId && selectedIds.includes(activeProjectId)) {
      clearActiveProject();
    }
    setSelectedIds([]);
  };

  const handleBatchZip = async () => {
    if (batchProgress || selectedIds.length === 0) return;
    const selectedProjects = projects.filter((p) => selectedIds.includes(p.id));
    if (selectedProjects.length === 0) return;

    try {
      await exportBatchZip(
        selectedProjects,
        { format: batchFormat, quality: 0.92 },
        (progress) => setBatchProgress(progress),
      );
      showToast(STUDIO_COPY.toasts.exportedZip);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Batch ZIP export failed';
      showToast(msg, 'error');
    } finally {
      setBatchProgress(null);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2 border-b border-border p-3">
        <div className="relative">
          <MagnifyingGlass
            size={14}
            className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Filter saved gradients"
            placeholder={STUDIO_COPY.sidebar.librarySearchPlaceholder}
            className="h-8 w-full rounded-md border border-border bg-surface pr-2.5 pl-8 text-xs text-ink placeholder:text-ink-subtle focus:border-signal focus:outline-hidden"
          />
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={selectAllVisible}
              disabled={filtered.length === 0}
              className="text-ink-muted hover:text-ink disabled:opacity-40 cursor-pointer"
            >
              {STUDIO_COPY.sidebar.selectAll}
            </button>
            {selectedIds.length > 0 && (
              <>
                <span className="text-border-strong">/</span>
                <button
                  type="button"
                  onClick={clearSelection}
                  className="text-ink-muted hover:text-ink cursor-pointer"
                >
                  {STUDIO_COPY.sidebar.clearSelection} ({selectedIds.length})
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setBackupModalOpen(true)}
            className="inline-flex items-center gap-1 rounded-sm border border-border bg-surface px-2 py-1 text-[11px] text-ink-muted hover:border-border-strong hover:text-ink cursor-pointer"
          >
            <Database size={12} weight="duotone" aria-hidden="true" />
            <span>{STUDIO_COPY.sidebar.backupButton}</span>
          </button>
        </div>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-start gap-2 rounded-md border border-border bg-surface/35 p-4">
            <p className="text-xs font-medium text-ink">
              {projects.length === 0
                ? STUDIO_COPY.sidebar.emptyLibraryTitle
                : 'No matching saved gradients'}
            </p>
            <p className="text-xs text-ink-muted">
              {projects.length === 0
                ? STUDIO_COPY.sidebar.emptyLibraryHint
                : 'Try clearing the search query.'}
            </p>
            {projects.length === 0 && (
              <button
                type="button"
                onClick={() => setSaveModalOpen(true)}
                className="mt-1 rounded-md bg-ink px-3 py-1.5 text-xs font-medium text-canvas hover:bg-ink/90 cursor-pointer"
              >
                {STUDIO_COPY.sidebar.emptyLibraryCta}
              </button>
            )}
          </div>
        ) : (
          filtered.map((project) => {
            const isSelected = selectedIds.includes(project.id);
            const isActive = activeProjectId === project.id;
            const isRenaming = renamingId === project.id;

            return (
              <div
                key={project.id}
                className={cn(
                  'rounded-md border p-2 transition-colors',
                  isActive
                    ? 'border-signal bg-signal/10'
                    : 'border-border bg-surface/45 hover:border-border-strong',
                )}
              >
                <div className="flex items-start gap-2">
                  <div className="pt-1">
                    <StudioCheckbox
                      checked={isSelected}
                      onChange={() => toggleSelect(project.id)}
                      ariaLabel={`Select ${project.name}`}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => loadProject(project)}
                    className="flex min-w-0 flex-1 items-start gap-2.5 text-left cursor-pointer"
                  >
                    <div
                      className={cn(
                        'h-12 w-12 shrink-0 overflow-hidden rounded-xs border border-border',
                        project.config.transparentBg ? 'checkerboard-bg' : 'bg-canvas',
                      )}
                    >
                      {project.thumbnail ? (
                        <img
                          src={project.thumbnail}
                          alt={project.name}
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </div>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      {isRenaming ? (
                        <div
                          className="flex items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="text"
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleCommitRename(project.id);
                              if (e.key === 'Escape') setRenamingId(null);
                            }}
                            aria-label="Rename gradient"
                            className="h-6 w-full rounded-xs border border-signal bg-panel px-1.5 text-xs text-ink focus:outline-hidden"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => handleCommitRename(project.id)}
                            aria-label="Save name"
                            className="text-signal cursor-pointer"
                          >
                            <Check size={13} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setRenamingId(null)}
                            aria-label="Cancel rename"
                            className="text-ink-muted cursor-pointer"
                          >
                            <X size={13} aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <p className="truncate text-xs font-medium text-ink">
                          {project.name}
                        </p>
                      )}
                      <p className={TYPE_SCALE.monoReadout}>
                        {project.config.canvasSize.width}×{project.config.canvasSize.height} ·{' '}
                        {project.config.engineMode}
                      </p>
                    </div>
                  </button>
                </div>

                <div className="mt-1.5 flex items-center justify-end gap-1 border-t border-border/60 pt-1.5">
                  <button
                    type="button"
                    onClick={() => handleStartRename(project)}
                    aria-label={`Rename ${project.name}`}
                    title="Rename"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-sm text-ink-muted hover:bg-surface hover:text-ink cursor-pointer"
                  >
                    <PencilSimple size={12} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateProject(project)}
                    aria-label={`Duplicate ${project.name}`}
                    title="Duplicate"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-sm text-ink-muted hover:bg-surface hover:text-ink cursor-pointer"
                  >
                    <Copy size={12} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteOne(project.id)}
                    aria-label={`Delete ${project.name}`}
                    title="Delete"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-sm text-ink-muted hover:bg-surface hover:text-danger cursor-pointer"
                  >
                    <Trash size={12} aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {selectedIds.length > 0 && (
        <div className="space-y-2 border-t border-border-strong bg-surface p-3">
          {batchProgress && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-ink">
                <span className="truncate">
                  Rendering {batchProgress.current} of {batchProgress.total}: {batchProgress.label}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-xs bg-panel">
                <div
                  className="h-full bg-signal transition-all"
                  style={{
                    width: `${Math.round((batchProgress.current / batchProgress.total) * 100)}%`,
                  }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <div className="w-20">
              <StudioSelect
                ariaLabel="Batch export format"
                value={batchFormat}
                options={FORMAT_OPTIONS}
                onChange={setBatchFormat}
              />
            </div>

            <button
              type="button"
              onClick={handleBatchZip}
              disabled={batchProgress !== null}
              className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md bg-ink px-2.5 text-xs font-medium text-canvas hover:bg-ink/90 disabled:opacity-60 cursor-pointer"
            >
              <FileZip size={14} weight="duotone" aria-hidden="true" />
              <span>
                {batchProgress ? 'Packaging...' : `Download ZIP (${selectedIds.length})`}
              </span>
            </button>

            <button
              type="button"
              onClick={handleDeleteSelected}
              disabled={batchProgress !== null}
              aria-label="Delete selected gradients"
              title="Delete selected"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border-strong bg-panel text-ink-muted hover:text-danger disabled:opacity-40 cursor-pointer"
            >
              <Trash size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
