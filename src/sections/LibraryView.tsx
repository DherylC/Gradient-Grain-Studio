import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeft,
  Check,
  Copy,
  Database,
  FileZip,
  GithubLogo,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  Trash,
  X,
} from '@phosphor-icons/react';
import { ConfirmModal } from '../components/modals/ConfirmModal.tsx';
import {
  deleteProject,
  deleteProjects,
  duplicateProject,
  renameProject,
  studioDb,
} from '../db/studioDb.ts';
import { exportBatchZip, type RenderProgress } from '../engines/exportEngine.ts';
import { cn } from '../lib/cn.ts';
import { useStudioStore } from '../store/useStudioStore.ts';
import { STUDIO_COPY, TYPE_SCALE } from '../styles/Type.ts';
import { EXPORT_FORMATS, type ExportFormat, type SavedProject } from '../types/studio.ts';
import { StudioCheckbox } from '../components/ui/StudioCheckbox.tsx';
import { StudioSelect, type StudioSelectOption } from '../components/ui/StudioSelect.tsx';

const FORMAT_OPTIONS: readonly StudioSelectOption<ExportFormat>[] = EXPORT_FORMATS.map((fmt) => ({
  value: fmt,
  label: fmt.toUpperCase(),
}));

export function LibraryView() {
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [batchFormat, setBatchFormat] = useState<ExportFormat>('png');
  const [batchProgress, setBatchProgress] = useState<RenderProgress | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<
    | { kind: 'single'; project: SavedProject }
    | { kind: 'batch'; count: number }
    | null
  >(null);

  const activeProjectId = useStudioStore((s) => s.activeProjectId);
  const setView = useStudioStore((s) => s.setView);
  const createNewDesign = useStudioStore((s) => s.createNewDesign);
  const loadProject = useStudioStore((s) => s.loadProject);
  const clearActiveProject = useStudioStore((s) => s.clearActiveProject);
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

  const handleStartRename = (project: SavedProject) => {
    setRenamingId(project.id);
    setRenameDraft(project.name);
  };

  const handleCommitRename = async (id: string) => {
    await renameProject(id, renameDraft);
    setRenamingId(null);
  };

  const executeDelete = async () => {
    if (!confirmDelete) return;
    if (confirmDelete.kind === 'single') {
      const id = confirmDelete.project.id;
      await deleteProject(id);
      setSelectedIds((prev) => prev.filter((item) => item !== id));
      if (activeProjectId === id) {
        clearActiveProject();
      }
      showToast('Deleted saved design');
    } else {
      await deleteProjects(selectedIds);
      if (activeProjectId && selectedIds.includes(activeProjectId)) {
        clearActiveProject();
      }
      setSelectedIds([]);
      showToast(`Deleted ${confirmDelete.count} designs`);
    }
    setConfirmDelete(null);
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
    <div className="flex min-h-screen w-full flex-col bg-canvas">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-panel px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setView('hero')}
            aria-label="Back to Get Started"
            className="inline-flex h-8 items-center gap-2 rounded-sm border border-border bg-surface px-2.5 text-xs text-ink-muted hover:text-ink cursor-pointer"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Home</span>
          </button>

          <h1 className="font-display text-sm font-bold tracking-tight text-ink">
            {STUDIO_COPY.brandName} · Library
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setBackupModalOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3 text-xs text-ink hover:bg-surface-hover cursor-pointer"
          >
            <Database size={14} weight="duotone" aria-hidden="true" />
            <span>{STUDIO_COPY.sidebar.backupButton}</span>
          </button>

          <button
            type="button"
            onClick={() => setView('studio')}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border-strong bg-surface px-3 text-xs text-ink hover:bg-surface-hover cursor-pointer"
          >
            <span>Return to canvas</span>
          </button>

          <button
            type="button"
            onClick={createNewDesign}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-ink px-3.5 text-xs font-medium text-canvas hover:bg-ink/90 cursor-pointer"
          >
            <Plus size={14} weight="bold" aria-hidden="true" />
            <span>New design</span>
          </button>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="relative w-full sm:w-72">
            <MagnifyingGlass
              size={14}
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Filter saved designs"
              placeholder={STUDIO_COPY.sidebar.librarySearchPlaceholder}
              className="h-8 w-full rounded-md border border-border bg-surface pr-2.5 pl-8 text-xs text-ink placeholder:text-ink-subtle focus:border-signal focus:outline-hidden"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedIds(filtered.map((p) => p.id))}
              disabled={filtered.length === 0}
              className="h-8 rounded-sm border border-border bg-surface px-2.5 text-xs text-ink-muted hover:text-ink disabled:opacity-40 cursor-pointer"
            >
              {STUDIO_COPY.sidebar.selectAll} ({filtered.length})
            </button>

            {selectedIds.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="h-8 rounded-sm border border-border bg-surface px-2.5 text-xs text-ink-muted hover:text-ink cursor-pointer"
                >
                  {STUDIO_COPY.sidebar.clearSelection}
                </button>

                <div className="w-24">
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
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-ink px-3.5 text-xs font-medium text-canvas hover:bg-ink/90 disabled:opacity-60 cursor-pointer"
                >
                  <FileZip size={14} weight="duotone" aria-hidden="true" />
                  <span>
                    {batchProgress
                      ? `Rendering ${batchProgress.current}/${batchProgress.total}...`
                      : `Download ZIP (${selectedIds.length})`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmDelete({ kind: 'batch', count: selectedIds.length })}
                  disabled={batchProgress !== null}
                  aria-label="Delete selected designs"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border-strong bg-surface text-ink-muted hover:text-danger disabled:opacity-40 cursor-pointer"
                >
                  <Trash size={14} aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </div>

        {batchProgress && (
          <div className="space-y-1.5 rounded-md border border-border-strong bg-panel p-3">
            <div className="flex items-center justify-between text-xs text-ink">
              <span>
                Rendering {batchProgress.current} of {batchProgress.total}: {batchProgress.label}
              </span>
              <span className={TYPE_SCALE.monoReadout}>
                {Math.round((batchProgress.current / batchProgress.total) * 100)}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-xs bg-surface">
              <div
                className="h-full bg-signal transition-all"
                style={{
                  width: `${Math.round((batchProgress.current / batchProgress.total) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="flex flex-col items-start gap-2 rounded-md border border-border bg-panel p-6">
            <p className="text-sm font-medium text-ink">
              {projects.length === 0
                ? STUDIO_COPY.sidebar.emptyLibraryTitle
                : 'No saved designs match your filter'}
            </p>
            <p className="text-xs text-ink-muted">
              {projects.length === 0
                ? STUDIO_COPY.sidebar.emptyLibraryHint
                : 'Try adjusting your search query.'}
            </p>
            <button
              type="button"
              onClick={() => setView('studio')}
              className="mt-2 rounded-md bg-ink px-3.5 py-2 text-xs font-medium text-canvas hover:bg-ink/90 cursor-pointer"
            >
              {STUDIO_COPY.sidebar.emptyLibraryCta}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((project) => {
              const isSelected = selectedIds.includes(project.id);
              const isActive = activeProjectId === project.id;
              const isRenaming = renamingId === project.id;

              return (
                <article
                  key={project.id}
                  tabIndex={0}
                  onClick={() => {
                    if (isRenaming) return;
                    if (selectedIds.length > 0) {
                      toggleSelect(project.id);
                    } else {
                      loadProject(project);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (isRenaming || e.target !== e.currentTarget) return;
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (selectedIds.length > 0) {
                        toggleSelect(project.id);
                      } else {
                        loadProject(project);
                      }
                    }
                  }}
                  className={cn(
                    'flex cursor-pointer flex-col overflow-hidden rounded-md border bg-panel transition-colors focus-visible:outline-2 focus-visible:outline-signal',
                    isSelected
                      ? 'border-signal ring-1 ring-signal/40'
                      : isActive
                        ? 'border-signal'
                        : 'border-border hover:border-border-strong',
                  )}
                >
                  <div className="relative">
                    <div
                      className={cn(
                        'block aspect-video w-full overflow-hidden border-b border-border',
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

                    <div
                      className="absolute top-2.5 left-2.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <StudioCheckbox
                        variant="overlay"
                        checked={isSelected}
                        onChange={() => toggleSelect(project.id)}
                        ariaLabel={`Select ${project.name}`}
                      />
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-3 p-3">
                    <div className="space-y-1">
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
                            aria-label="Rename saved design"
                            className="h-6 flex-1 rounded-xs border border-signal bg-surface px-1.5 text-xs text-ink focus:outline-hidden"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => handleCommitRename(project.id)}
                            aria-label="Save name"
                            className="text-signal cursor-pointer"
                          >
                            <Check size={14} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setRenamingId(null)}
                            aria-label="Cancel rename"
                            className="text-ink-muted cursor-pointer"
                          >
                            <X size={14} aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <h3 className="block w-full truncate text-left text-xs font-medium text-ink">
                          {project.name}
                        </h3>
                      )}

                      <p className={TYPE_SCALE.monoReadout}>
                        {project.config?.canvasSize?.width ?? 1920}×
                        {project.config?.canvasSize?.height ?? 1080} ·{' '}
                        {project.config?.engineMode ?? 'contour'} ·{' '}
                        {(project.config?.layers ?? []).length} layers
                      </p>
                    </div>

                    <div className="flex items-center justify-end border-t border-border pt-2">
                      <div
                        className="flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStartRename(project);
                          }}
                          aria-label={`Rename ${project.name}`}
                          title="Rename"
                          className="inline-flex h-6 w-6 items-center justify-center rounded-xs text-ink-muted hover:bg-surface hover:text-ink cursor-pointer"
                        >
                          <PencilSimple size={13} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void duplicateProject(project);
                          }}
                          aria-label={`Duplicate ${project.name}`}
                          title="Duplicate"
                          className="inline-flex h-6 w-6 items-center justify-center rounded-xs text-ink-muted hover:bg-surface hover:text-ink cursor-pointer"
                        >
                          <Copy size={13} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDelete({ kind: 'single', project });
                          }}
                          aria-label={`Delete ${project.name}`}
                          title="Delete"
                          className="inline-flex h-6 w-6 items-center justify-center rounded-xs text-ink-muted hover:bg-surface hover:text-danger cursor-pointer"
                        >
                          <Trash size={13} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <footer className="border-t border-border bg-panel/60 px-4 py-3 sm:px-6">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 text-xs text-ink-muted">
          <span>{STUDIO_COPY.credit.label}</span>
          <a
            href={STUDIO_COPY.credit.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-surface px-2.5 py-1 text-xs text-ink transition-colors hover:border-border-strong hover:bg-surface-hover"
          >
            <GithubLogo size={14} weight="duotone" aria-hidden="true" />
            <span>{STUDIO_COPY.credit.githubLabel}</span>
          </a>
        </div>
      </footer>

      <ConfirmModal
        open={confirmDelete !== null}
        title={
          confirmDelete?.kind === 'batch'
            ? `Delete ${confirmDelete.count} saved designs?`
            : `Delete "${confirmDelete?.project.name ?? ''}"?`
        }
        message="This will permanently remove the saved artwork from your local browser library. Export a JSON backup first if you want a copy."
        confirmLabel="Delete"
        onConfirm={executeDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
