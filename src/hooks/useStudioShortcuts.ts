import { useEffect } from 'react';
import { saveExistingProjectNow } from '../lib/projectSave.ts';
import { useStudioStore } from '../store/useStudioStore.ts';

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable;
}

export function useStudioShortcuts(): void {
  const view = useStudioStore((s) => s.view);

  useEffect(() => {
    if (view !== 'studio') return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;

      const mod = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();
      const state = useStudioStore.getState();

      if (mod && key === 'z') {
        event.preventDefault();
        if (event.shiftKey) state.redo();
        else state.undo();
        return;
      }

      if (mod && key === 'y') {
        event.preventDefault();
        state.redo();
        return;
      }

      if (mod && key === 's') {
        event.preventDefault();
        if (event.shiftKey || !state.activeProjectId) {
          state.openSaveModal('new');
        } else {
          void saveExistingProjectNow();
        }
        return;
      }

      if (mod && key === 'g') {
        event.preventDefault();
        if (event.shiftKey) {
          state.ungroupSelectedLayers();
        } else {
          state.groupSelectedLayers();
        }
        return;
      }

      if (mod && key === 'd' && state.selectedLayerIds.length > 0) {
        event.preventDefault();
        state.duplicateLayers(state.selectedLayerIds);
        return;
      }

      if (mod && key === 'c' && state.selectedLayerIds.length > 0) {
        event.preventDefault();
        state.copySelectedLayers();
        return;
      }

      if (mod && key === 'v' && state.clipboardLayers.length > 0) {
        event.preventDefault();
        state.pasteLayers();
        return;
      }

      if (mod && key === 'a') {
        event.preventDefault();
        state.selectAllLayers();
        return;
      }

      if (event.key === ']' && state.selectedLayerIds.length > 0) {
        event.preventDefault();
        if (mod) state.bringLayerToFront(state.selectedLayerIds);
        else state.bringLayerForward(state.selectedLayerIds);
        return;
      }

      if (event.key === '[' && state.selectedLayerIds.length > 0) {
        event.preventDefault();
        if (mod) state.sendLayerToBack(state.selectedLayerIds);
        else state.sendLayerBackward(state.selectedLayerIds);
        return;
      }

      if (event.key === 'Enter' && !state.editingTextLayerId && state.selectedLayerIds.length === 1) {
        const target = state.config.layers.find((l) => l.id === state.selectedLayerIds[0]);
        if (target && target.kind === 'text' && !target.locked) {
          event.preventDefault();
          state.setEditingTextLayerId(target.id);
          return;
        }
      }

      if (event.key === 'Escape') {
        if (state.editingTextLayerId) {
          event.preventDefault();
          state.setEditingTextLayerId(null);
          return;
        }
        if (state.activeTool !== 'select') {
          event.preventDefault();
          state.setActiveTool('select');
          return;
        }
        if (state.selectedLayerIds.length > 0) {
          event.preventDefault();
          state.setSelectedLayerIds([]);
          return;
        }
      }

      if (
        (event.key === 'Delete' || event.key === 'Backspace') &&
        state.selectedLayerIds.length > 0
      ) {
        event.preventDefault();
        state.removeLayers(state.selectedLayerIds);
        return;
      }

      if (
        state.selectedLayerIds.length > 0 &&
        (event.key === 'ArrowLeft' ||
          event.key === 'ArrowRight' ||
          event.key === 'ArrowUp' ||
          event.key === 'ArrowDown')
      ) {
        event.preventDefault();
        const step = event.shiftKey ? 10 : 1;
        const dx =
          event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
        const dy =
          event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
        state.updateLayers(state.selectedLayerIds, (layer) =>
          layer.locked ? layer : { ...layer, x: layer.x + dx, y: layer.y + dy },
        );
        return;
      }

      if (!mod && !event.altKey && key === 'r') {
        event.preventDefault();
        state.randomize();
        return;
      }

      if (!mod && !event.altKey && event.key === '0') {
        event.preventDefault();
        state.resetViewport();
        return;
      }

      if (!mod && !event.altKey) {
        if (key === 'v') {
          event.preventDefault();
          state.setActiveTool('select');
          return;
        }
        if (key === 'h') {
          event.preventDefault();
          state.setActiveTool('hand');
          return;
        }
        if (key === 'z') {
          event.preventDefault();
          state.setActiveTool('zoom');
          return;
        }
        if (key === 't') {
          event.preventDefault();
          state.setActiveTool('text');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [view]);
}
