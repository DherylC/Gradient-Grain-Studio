import { updateProject } from '../db/studioDb.ts';
import { renderThumbnailDataUrl } from '../engines/exportEngine.ts';
import { useStudioStore } from '../store/useStudioStore.ts';
import { STUDIO_COPY } from '../styles/Type.ts';

export async function saveExistingProjectNow(): Promise<boolean> {
  const state = useStudioStore.getState();
  if (!state.activeProjectId) {
    state.openSaveModal('new');
    return false;
  }

  try {
    const thumbnail = await renderThumbnailDataUrl(state.config);
    const updated = await updateProject(state.activeProjectId, {
      name: state.activeProjectName,
      tags: state.activeProjectTags,
      config: state.config,
      thumbnail,
    });
    state.markSaved(updated);
    state.showToast(STUDIO_COPY.toasts.savedOverwrite);
    return true;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Could not save gradient';
    state.showToast(msg, 'error');
    return false;
  }
}
