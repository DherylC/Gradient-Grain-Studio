import { useEffect, useState } from 'react';
import {
  DownloadSimple,
  Export,
  FilePlus,
  FloppyDisk,
  FolderSimple,
  SidebarSimple,
  Sliders,
} from '@phosphor-icons/react';
import { RightInspector } from '../components/inspector/RightInspector.tsx';
import { ExportModal } from '../components/modals/ExportModal.tsx';
import { MakePaletteModal } from '../components/modals/MakePaletteModal.tsx';
import { SaveProjectModal } from '../components/modals/SaveProjectModal.tsx';
import { LeftSidebar } from '../components/sidebar/LeftSidebar.tsx';
import { ShaderStage } from '../components/stage/ShaderStage.tsx';
import { ErrorBoundary } from '../components/ui/ErrorBoundary.tsx';
import { renameProject } from '../db/studioDb.ts';
import { exportSingleImage } from '../engines/exportEngine.ts';
import { saveExistingProjectNow } from '../lib/projectSave.ts';
import { useStudioStore } from '../store/useStudioStore.ts';
import { STUDIO_COPY, TYPE_SCALE } from '../styles/Type.ts';

export function StudioView() {
  const activeProjectId = useStudioStore((s) => s.activeProjectId);
  const activeProjectName = useStudioStore((s) => s.activeProjectName);
  const isDirty = useStudioStore((s) => s.isDirty);
  const engineMode = useStudioStore((s) => s.config.engineMode);
  const selectedLayerId = useStudioStore((s) => s.selectedLayerId);
  const leftSidebarOpen = useStudioStore((s) => s.leftSidebarOpen);
  const rightInspectorOpen = useStudioStore((s) => s.rightInspectorOpen);

  const setView = useStudioStore((s) => s.setView);
  const setActiveProjectName = useStudioStore((s) => s.setActiveProjectName);
  const openSaveModal = useStudioStore((s) => s.openSaveModal);
  const setExportModalOpen = useStudioStore((s) => s.setExportModalOpen);
  const setLeftSidebarOpen = useStudioStore((s) => s.setLeftSidebarOpen);
  const setRightInspectorOpen = useStudioStore((s) => s.setRightInspectorOpen);
  const showToast = useStudioStore((s) => s.showToast);

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(activeProjectName);
  const [downloading, setDownloading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editingTitle) {
      setTitleDraft(activeProjectName);
    }
  }, [activeProjectName, editingTitle]);

  const commitTitle = async () => {
    setEditingTitle(false);
    const trimmed = titleDraft.trim() || 'Untitled Gradient';
    setActiveProjectName(trimmed);
    if (activeProjectId) {
      await renameProject(activeProjectId, trimmed);
    }
  };

  const handleSave = async () => {
    if (saving) return;
    if (!activeProjectId) {
      openSaveModal('new');
      return;
    }
    setSaving(true);
    try {
      await saveExistingProjectNow();
    } finally {
      setSaving(false);
    }
  };

  const handleQuickDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const state = useStudioStore.getState();
      await exportSingleImage(state.config, {
        width: state.config.canvasSize.width,
        height: state.config.canvasSize.height,
        format: 'png',
        quality: 0.95,
        filename: state.activeProjectName || 'chromagrain-gradient',
      });
      showToast(STUDIO_COPY.toasts.exportedImage);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Export failed';
      showToast(message, 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-canvas">
      <header className="flex h-11 shrink-0 items-center justify-between border-b border-border bg-panel px-3">
        <div className="flex min-w-0 items-center gap-2">
          {!leftSidebarOpen && (
            <button
              type="button"
              onClick={() => setLeftSidebarOpen(true)}
              aria-label="Open library sidebar"
              title="Open sidebar"
              className="inline-flex h-7 items-center gap-1.5 rounded-sm border border-border bg-surface px-2 text-xs text-ink-muted hover:text-ink cursor-pointer"
            >
              <SidebarSimple size={14} aria-hidden="true" />
              <span className="hidden sm:inline">Layers</span>
            </button>
          )}

          {/* Brand logo routes directly to Library page */}
          <button
            type="button"
            onClick={() => setView('library')}
            title="Open Saved Library"
            className="inline-flex h-7 items-center gap-1.5 rounded-sm px-1.5 font-display text-xs font-bold tracking-tight text-ink transition-colors hover:bg-surface cursor-pointer"
          >
            <FolderSimple size={14} weight="duotone" className="text-signal" aria-hidden="true" />
            <span className="hidden sm:inline">{STUDIO_COPY.brandName}</span>
          </button>

          <span className="text-border-strong">/</span>

          {/* Clickable inline-editable design filename */}
          {editingTitle ? (
            <input
              type="text"
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitTitle();
                if (e.key === 'Escape') {
                  setTitleDraft(activeProjectName);
                  setEditingTitle(false);
                }
              }}
              aria-label="Edit design name"
              className="h-7 w-44 rounded-xs border border-signal bg-surface px-2 text-xs text-ink focus:outline-hidden"
              autoFocus
            />
          ) : (
            <button
              type="button"
              onClick={() => {
                setTitleDraft(activeProjectName);
                setEditingTitle(true);
              }}
              title="Click to rename design"
              className="max-w-48 truncate rounded-xs px-1.5 py-0.5 text-xs text-ink-muted transition-colors hover:bg-surface hover:text-ink cursor-text"
            >
              {activeProjectName}
              {isDirty ? ' *' : ''}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className={TYPE_SCALE.monoReadout}>
            {selectedLayerId ? 'layer' : engineMode}
          </span>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            title={
              activeProjectId
                ? 'Save changes to this design (Ctrl+S)'
                : 'Save to local library (Ctrl+S)'
            }
            className="inline-flex h-7 items-center gap-1.5 rounded-sm border border-border-strong bg-surface px-2.5 text-xs font-medium text-ink transition-colors hover:bg-surface-hover disabled:opacity-60 cursor-pointer"
          >
            <FloppyDisk size={13} weight="duotone" aria-hidden="true" />
            <span className="hidden sm:inline">
              {saving ? 'Saving...' : STUDIO_COPY.quickBar.save}
            </span>
            {isDirty && (
              <span
                className="h-1.5 w-1.5 rounded-full bg-signal"
                title="Unsaved changes"
                aria-label="Unsaved changes"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => openSaveModal('new')}
            title="Save a brand-new copy to the library (Ctrl+Shift+S)"
            className="inline-flex h-7 items-center gap-1.5 rounded-sm border border-border-strong bg-surface px-2.5 text-xs font-medium text-ink transition-colors hover:bg-surface-hover cursor-pointer"
          >
            <FilePlus size={13} weight="duotone" aria-hidden="true" />
            <span className="hidden md:inline">Save As New</span>
          </button>

          <button
            type="button"
            onClick={() => setExportModalOpen(true)}
            title="Export options & React code"
            className="inline-flex h-7 items-center gap-1.5 rounded-sm border border-border-strong bg-surface px-2.5 text-xs font-medium text-ink transition-colors hover:bg-surface-hover cursor-pointer"
          >
            <Export size={13} weight="duotone" aria-hidden="true" />
            <span className="hidden sm:inline">Export...</span>
          </button>

          <button
            type="button"
            onClick={handleQuickDownload}
            disabled={downloading}
            title="Download PNG at current canvas size"
            className="inline-flex h-7 items-center gap-1.5 rounded-sm bg-ink px-2.5 text-xs font-medium text-canvas transition-colors hover:bg-ink/90 disabled:opacity-60 cursor-pointer"
          >
            <DownloadSimple size={13} weight="bold" aria-hidden="true" />
            <span className="hidden sm:inline">
              {downloading ? 'Rendering...' : STUDIO_COPY.quickBar.download}
            </span>
          </button>

          {!rightInspectorOpen && (
            <button
              type="button"
              onClick={() => setRightInspectorOpen(true)}
              aria-label="Open inspector"
              title="Open inspector"
              className="inline-flex h-7 items-center gap-1.5 rounded-sm border border-border bg-surface px-2 text-xs text-ink-muted hover:text-ink cursor-pointer"
            >
              <Sliders size={14} aria-hidden="true" />
              <span className="hidden sm:inline">Inspector</span>
            </button>
          )}
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <div className="hidden h-full md:flex">
          <LeftSidebar />
        </div>

        {leftSidebarOpen && (
          <div className="fixed inset-0 top-11 z-30 flex md:hidden">
            <LeftSidebar />
            <button
              type="button"
              aria-label="Close library drawer"
              onClick={() => setLeftSidebarOpen(false)}
              className="flex-1 bg-black/50"
            />
          </div>
        )}

        <main className="flex min-w-0 flex-1">
          <ErrorBoundary fallbackTitle="WebGL shader stage encountered an error">
            <ShaderStage />
          </ErrorBoundary>
        </main>

        <div className="hidden h-full md:flex">
          <RightInspector />
        </div>

        {rightInspectorOpen && (
          <div className="fixed inset-0 top-11 z-30 flex justify-end md:hidden">
            <button
              type="button"
              aria-label="Close inspector drawer"
              onClick={() => setRightInspectorOpen(false)}
              className="flex-1 bg-black/50"
            />
            <RightInspector />
          </div>
        )}
      </div>

      <SaveProjectModal />
      <ExportModal />
      <MakePaletteModal />
    </div>
  );
}
