import { create } from 'zustand';
import { computeCompoundBooleanResult } from '../engines/booleanGeometry.ts';
import { isDarkCanvasBackground } from '../lib/colorMath.ts';
import {
  applyEngineModeToConfig,
  applyPaletteToConfig,
  applyStylePresetToConfig,
  pruneUnusedGroups,
} from '../lib/configMutations.ts';
import {
  DEFAULT_CONFIG,
  DEFAULT_LOCKS,
  MAX_COLORS_BY_MODE,
  cloneGradientConfig,
  cloneShapeLayer,
  createDefaultShapeLayer,
  createDefaultTextLayer,
  createGroupId,
  createLayerId,
  createStopId,
} from '../lib/defaultConfig.ts';
import { loadPinnedIds, savePinnedIds } from '../lib/pinnedStorage.ts';
import {
  generateRandomizedConfig,
  generateRandomizedSurface,
} from '../lib/randomize.ts';
import type {
  BooleanOp,
  EngineMode,
  GradientConfig,
  LayerGroup,
  LayerShaderSurface,
  LockCategory,
  RandomizeLocks,
  SavedProject,
  ShapeKind,
  ShapeLayer,
  StylePreset,
} from '../types/studio.ts';

export type AppView = 'hero' | 'studio' | 'library';
export type LeftSidebarTab = 'layers' | 'presets' | 'palettes';
export type RightInspectorTab = 'colors' | 'transform' | 'edge' | 'postfx' | 'size';
export type LayerInspectorTab = 'text' | 'fill' | 'style' | 'layout' | 'fx';
export type CanvasTool = 'select' | 'hand' | 'zoom' | 'shape' | 'text';

export interface ContextMenuData {
  screenX: number;
  screenY: number;
  artboardX: number;
  artboardY: number;
  mode?: 'canvas' | 'add';
}

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'neutral' | 'error';
}

interface StudioState {
  view: AppView;
  config: GradientConfig;
  hoverPreviewConfig: GradientConfig | null;
  pinnedPaletteIds: string[];
  pinnedPresetIds: string[];
  locks: RandomizeLocks;
  selectedLayerId: string | null;
  selectedLayerIds: string[];
  activeProjectId: string | null;
  activeProjectName: string;
  activeProjectTags: string[];
  isDirty: boolean;
  past: GradientConfig[];
  future: GradientConfig[];
  clipboardLayers: ShapeLayer[];

  leftSidebarOpen: boolean;
  leftTab: LeftSidebarTab;
  rightInspectorOpen: boolean;
  rightTab: RightInspectorTab;
  layerTab: LayerInspectorTab;
  showCheckerboard: boolean;
  zoom: number;
  panX: number;
  panY: number;

  contextMenu: ContextMenuData | null;
  activeTool: CanvasTool;
  activeDrawShape: ShapeKind;
  activeDrawSides: number;
  editingTextLayerId: string | null;
  isInteractingLayer: boolean;
  exportModalOpen: boolean;
  saveModalOpen: boolean;
  saveModalMode: 'default' | 'new';
  backupModalOpen: boolean;
  makePaletteModalOpen: boolean;
  lockPopoverOpen: boolean;
  toast: ToastMessage | null;

  setView: (view: AppView) => void;
  openStudioToLibrary: () => void;
  createNewDesign: () => void;
  setActiveProjectName: (name: string) => void;
  setSelectedLayerId: (id: string | null) => void;
  setSelectedLayerIds: (ids: string[]) => void;
  toggleLayerSelection: (id: string) => void;
  openContextMenu: (menu: ContextMenuData) => void;
  closeContextMenu: () => void;
  setActiveTool: (tool: CanvasTool) => void;
  setActiveDrawShape: (shape: ShapeKind, sides?: number) => void;
  setEditingTextLayerId: (id: string | null) => void;
  cleanupEmptyTextLayer: (id: string) => void;
  setIsInteractingLayer: (interacting: boolean) => void;

  setLeftSidebarOpen: (open: boolean) => void;
  setLeftTab: (tab: LeftSidebarTab) => void;
  setRightInspectorOpen: (open: boolean) => void;
  setRightTab: (tab: RightInspectorTab) => void;
  setLayerTab: (tab: LayerInspectorTab) => void;
  setShowCheckerboard: (show: boolean) => void;
  setZoom: (zoom: number) => void;
  setPan: (panX: number, panY: number) => void;
  resetViewport: () => void;

  setExportModalOpen: (open: boolean) => void;
  setSaveModalOpen: (open: boolean) => void;
  openSaveModal: (mode?: 'default' | 'new') => void;
  setBackupModalOpen: (open: boolean) => void;
  setMakePaletteModalOpen: (open: boolean) => void;
  setLockPopoverOpen: (open: boolean) => void;
  setHoverPreviewConfig: (config: GradientConfig | null) => void;
  togglePinPalette: (id: string) => void;
  togglePinPreset: (id: string) => void;
  showToast: (text: string, tone?: 'neutral' | 'error') => void;
  clearToast: () => void;

  updateConfig: (
    updater: (prev: GradientConfig) => GradientConfig,
    recordHistory?: boolean,
  ) => void;
  commitHistorySnapshot: (snapshot: GradientConfig) => void;
  undo: () => void;
  redo: () => void;

  toggleLock: (category: LockCategory) => void;
  setAllLocks: (locked: boolean) => void;
  setEngineMode: (mode: EngineMode) => void;

  addColorStop: () => void;
  removeColorStop: (id: string) => void;
  updateColorStop: (id: string, hex: string, recordHistory?: boolean) => void;
  toggleColorStopLock: (id: string) => void;
  reorderColorStop: (fromIndex: number, toIndex: number) => void;
  reverseColors: () => void;
  shiftColors: (direction: 1 | -1) => void;
  applyPalette: (colorBack: string, hexColors: string[]) => void;
  applyStylePreset: (preset: StylePreset) => void;

  addShapeLayer: (
    shape: ShapeKind,
    position: { x: number; y: number },
    options?: { sides?: number; width?: number; height?: number },
  ) => void;
  addTextLayer: (
    position: { x: number; y: number },
    options?: { width?: number; height?: number },
  ) => void;
  updateLayer: (
    id: string,
    updater: (layer: ShapeLayer) => ShapeLayer,
    recordHistory?: boolean,
  ) => void;
  updateLayers: (
    ids: string[],
    updater: (layer: ShapeLayer) => ShapeLayer,
    recordHistory?: boolean,
  ) => void;
  updateLayerSurface: (
    id: string,
    updater: (surface: LayerShaderSurface) => LayerShaderSurface,
    recordHistory?: boolean,
  ) => void;
  removeLayer: (id: string) => void;
  removeLayers: (ids: string[]) => void;
  duplicateLayer: (id: string) => void;
  duplicateLayers: (ids: string[]) => void;
  cloneLayerInPlace: (id: string) => ShapeLayer | null;
  copySelectedLayers: () => void;
  pasteLayers: () => void;
  selectAllLayers: () => void;
  bringLayerForward: (ids: string[]) => void;
  sendLayerBackward: (ids: string[]) => void;
  bringLayerToFront: (ids: string[]) => void;
  sendLayerToBack: (ids: string[]) => void;
  alignLayers: (
    ids: string[],
    mode: 'left' | 'center-h' | 'right' | 'top' | 'center-v' | 'bottom',
  ) => void;
  distributeLayers: (ids: string[], axis: 'horizontal' | 'vertical') => void;
  applyBooleanOp: (op: BooleanOp) => void;
  clearLayerBooleanOps: (id: string) => void;
  reorderLayer: (fromRenderIndex: number, toRenderIndex: number) => void;
  groupSelectedLayers: () => void;
  ungroupSelectedLayers: () => void;
  toggleGroupCollapsed: (groupId: string) => void;
  renameGroup: (groupId: string, name: string) => void;
  toggleGroupVisibility: (groupId: string) => void;
  toggleGroupLock: (groupId: string) => void;
  moveGroupInStack: (groupId: string, targetRenderIndex: number) => void;
  reorderLayerWithGroup: (
    layerId: string,
    targetRenderIndex: number,
    targetGroupId: string | undefined,
  ) => void;
  toggleLayerVisibility: (id: string) => void;
  toggleLayerLock: (id: string) => void;
  renameLayer: (id: string, name: string) => void;

  addLayerColorStop: (layerId: string) => void;
  removeLayerColorStop: (layerId: string, stopId: string) => void;
  updateLayerColorStop: (
    layerId: string,
    stopId: string,
    hex: string,
    recordHistory?: boolean,
  ) => void;
  toggleLayerColorStopLock: (layerId: string, stopId: string) => void;
  reorderLayerColorStop: (layerId: string, fromIndex: number, toIndex: number) => void;
  reverseLayerColors: (layerId: string) => void;
  shiftLayerColors: (layerId: string, direction: 1 | -1) => void;

  randomize: () => void;
  loadProject: (project: SavedProject) => void;
  markSaved: (project: SavedProject) => void;
  clearActiveProject: () => void;
}

const MAX_HISTORY = 50;
const PINNED_PALETTES_KEY = 'chromagrain:pinnedPalettes';
const PINNED_PRESETS_KEY = 'chromagrain:pinnedPresets';
let toastCounter = 0;

function pushPast(past: GradientConfig[], entry: GradientConfig): GradientConfig[] {
  const next = [...past, cloneGradientConfig(entry)];
  if (next.length > MAX_HISTORY) {
    return next.slice(next.length - MAX_HISTORY);
  }
  return next;
}

export const useStudioStore = create<StudioState>((set, get) => ({
  view: 'hero',
  config: cloneGradientConfig(DEFAULT_CONFIG),
  hoverPreviewConfig: null,
  pinnedPaletteIds: loadPinnedIds(PINNED_PALETTES_KEY),
  pinnedPresetIds: loadPinnedIds(PINNED_PRESETS_KEY),
  locks: { ...DEFAULT_LOCKS },
  selectedLayerId: null,
  selectedLayerIds: [],
  activeProjectId: null,
  activeProjectName: 'Untitled Gradient',
  activeProjectTags: [],
  isDirty: false,
  past: [],
  future: [],
  clipboardLayers: [],

  leftSidebarOpen: true,
  leftTab: 'layers',
  rightInspectorOpen: true,
  rightTab: 'colors',
  layerTab: 'fill',
  showCheckerboard: false,
  zoom: 1,
  panX: 0,
  panY: 0,

  contextMenu: null,
  activeTool: 'select',
  activeDrawShape: 'rect',
  activeDrawSides: 3,
  editingTextLayerId: null,
  isInteractingLayer: false,
  exportModalOpen: false,
  saveModalOpen: false,
  saveModalMode: 'default',
  backupModalOpen: false,
  makePaletteModalOpen: false,
  lockPopoverOpen: false,
  toast: null,

  setView: (view) => set({ view, contextMenu: null, editingTextLayerId: null, hoverPreviewConfig: null }),
  openStudioToLibrary: () => set({ view: 'library', contextMenu: null, editingTextLayerId: null, hoverPreviewConfig: null }),
  createNewDesign: () =>
    set({
      view: 'studio',
      config: cloneGradientConfig(DEFAULT_CONFIG),
      hoverPreviewConfig: null,
      selectedLayerId: null,
      selectedLayerIds: [],
      activeProjectId: null,
      activeProjectName: 'Untitled Gradient',
      activeProjectTags: [],
      isDirty: false,
      past: [],
      future: [],
      contextMenu: null,
      activeTool: 'select',
      editingTextLayerId: null,
      isInteractingLayer: false,
      zoom: 1,
      panX: 0,
      panY: 0,
    }),
  setActiveProjectName: (activeProjectName) =>
    set({ activeProjectName: activeProjectName.trim() || 'Untitled Gradient', isDirty: true }),

  cleanupEmptyTextLayer: (id) => {
    const state = get();
    const target = state.config.layers.find((l) => l.id === id);
    if (!target || target.kind !== 'text' || target.text.content.trim().length > 0) {
      return;
    }
    const nextLayers = state.config.layers.filter((l) => l.id !== id);
    const nextSelectedIds = state.selectedLayerIds.filter((sid) => sid !== id);
    set({
      config: { ...state.config, layers: nextLayers },
      selectedLayerIds: nextSelectedIds,
      selectedLayerId: nextSelectedIds[nextSelectedIds.length - 1] ?? null,
      editingTextLayerId: state.editingTextLayerId === id ? null : state.editingTextLayerId,
    });
  },

  setSelectedLayerIds: (ids) => {
    const prevEditing = get().editingTextLayerId;
    if (prevEditing && !ids.includes(prevEditing)) {
      get().cleanupEmptyTextLayer(prevEditing);
    }
    const state = get();
    const validSet = new Set(state.config.layers.map((l) => l.id));
    const unique: string[] = [];
    for (const id of ids) {
      if (validSet.has(id) && !unique.includes(id)) {
        unique.push(id);
      }
    }
    const primary = unique[unique.length - 1] ?? null;
    const target = primary ? state.config.layers.find((l) => l.id === primary) : null;
    const nextLayerTab: LayerInspectorTab =
      target?.kind === 'text'
        ? 'text'
        : state.layerTab === 'text'
          ? 'fill'
          : state.layerTab;
    set({
      selectedLayerIds: unique,
      selectedLayerId: primary,
      layerTab: nextLayerTab,
      editingTextLayerId:
        unique.length === 1 && prevEditing === primary ? prevEditing : null,
    });
  },

  toggleLayerSelection: (id) => {
    const state = get();
    const exists = state.selectedLayerIds.includes(id);
    const next = exists
      ? state.selectedLayerIds.filter((item) => item !== id)
      : [...state.selectedLayerIds, id];
    state.setSelectedLayerIds(next);
  },

  setSelectedLayerId: (selectedLayerId) => {
    get().setSelectedLayerIds(selectedLayerId ? [selectedLayerId] : []);
  },

  openContextMenu: (contextMenu) => set({ contextMenu }),
  closeContextMenu: () => set({ contextMenu: null }),
  setActiveTool: (activeTool) => {
    const prevEditing = get().editingTextLayerId;
    if (prevEditing) {
      get().cleanupEmptyTextLayer(prevEditing);
    }
    set({ activeTool, editingTextLayerId: null });
  },
  setActiveDrawShape: (shape, sides) => {
    const prevEditing = get().editingTextLayerId;
    if (prevEditing) {
      get().cleanupEmptyTextLayer(prevEditing);
    }
    set((state) => ({
      activeTool: 'shape',
      activeDrawShape: shape,
      activeDrawSides: sides ?? state.activeDrawSides,
      editingTextLayerId: null,
    }));
  },
  setEditingTextLayerId: (editingTextLayerId) => {
    const prevEditing = get().editingTextLayerId;
    if (prevEditing && prevEditing !== editingTextLayerId) {
      get().cleanupEmptyTextLayer(prevEditing);
    }
    set({ editingTextLayerId });
  },
  setIsInteractingLayer: (isInteractingLayer) => set({ isInteractingLayer }),

  setLeftSidebarOpen: (leftSidebarOpen) => set({ leftSidebarOpen }),
  setLeftTab: (leftTab) => set({ leftTab, leftSidebarOpen: true }),
  setRightInspectorOpen: (rightInspectorOpen) => set({ rightInspectorOpen }),
  setRightTab: (rightTab) => set({ rightTab, rightInspectorOpen: true }),
  setLayerTab: (layerTab) => set({ layerTab, rightInspectorOpen: true }),
  setShowCheckerboard: (showCheckerboard) => set({ showCheckerboard }),
  setZoom: (zoom) => set({ zoom: Math.min(4, Math.max(0.15, zoom)) }),
  setPan: (panX, panY) => set({ panX, panY }),
  resetViewport: () => set({ zoom: 1, panX: 0, panY: 0 }),

  setExportModalOpen: (exportModalOpen) => set({ exportModalOpen }),
  setSaveModalOpen: (saveModalOpen) => set({ saveModalOpen, saveModalMode: 'default' }),
  openSaveModal: (mode = 'default') => set({ saveModalOpen: true, saveModalMode: mode }),
  setBackupModalOpen: (backupModalOpen) => set({ backupModalOpen }),
  setMakePaletteModalOpen: (makePaletteModalOpen) => set({ makePaletteModalOpen }),
  setLockPopoverOpen: (lockPopoverOpen) => set({ lockPopoverOpen }),
  setHoverPreviewConfig: (hoverPreviewConfig) => set({ hoverPreviewConfig }),

  togglePinPalette: (id) =>
    set((state) => {
      const exists = state.pinnedPaletteIds.includes(id);
      const next = exists
        ? state.pinnedPaletteIds.filter((item) => item !== id)
        : [id, ...state.pinnedPaletteIds];
      savePinnedIds(PINNED_PALETTES_KEY, next);
      return { pinnedPaletteIds: next };
    }),

  togglePinPreset: (id) =>
    set((state) => {
      const exists = state.pinnedPresetIds.includes(id);
      const next = exists
        ? state.pinnedPresetIds.filter((item) => item !== id)
        : [id, ...state.pinnedPresetIds];
      savePinnedIds(PINNED_PRESETS_KEY, next);
      return { pinnedPresetIds: next };
    }),

  showToast: (text, tone = 'neutral') => {
    toastCounter += 1;
    set({ toast: { id: toastCounter, text, tone } });
  },
  clearToast: () => set({ toast: null }),

  updateConfig: (updater, recordHistory = true) => {
    const state = get();
    const nextConfig = updater(state.config);
    set({
      config: nextConfig,
      hoverPreviewConfig: null,
      isDirty: true,
      past: recordHistory ? pushPast(state.past, state.config) : state.past,
      future: recordHistory ? [] : state.future,
    });
  },

  commitHistorySnapshot: (snapshot) => {
    const state = get();
    set({
      past: pushPast(state.past, snapshot),
      future: [],
    });
  },

  undo: () => {
    const state = get();
    if (state.past.length === 0) return;
    const previous = state.past[state.past.length - 1];
    if (!previous) return;
    const safePrev = cloneGradientConfig(previous);
    const stillIds = state.selectedLayerIds.filter((id) =>
      safePrev.layers.some((l) => l.id === id),
    );
    set({
      config: safePrev,
      hoverPreviewConfig: null,
      selectedLayerIds: stillIds,
      selectedLayerId: stillIds[stillIds.length - 1] ?? null,
      editingTextLayerId: null,
      past: state.past.slice(0, -1),
      future: [cloneGradientConfig(state.config), ...state.future].slice(0, MAX_HISTORY),
      isDirty: true,
    });
  },

  redo: () => {
    const state = get();
    if (state.future.length === 0) return;
    const next = state.future[0];
    if (!next) return;
    const safeNext = cloneGradientConfig(next);
    const stillIds = state.selectedLayerIds.filter((id) =>
      safeNext.layers.some((l) => l.id === id),
    );
    set({
      config: safeNext,
      hoverPreviewConfig: null,
      selectedLayerIds: stillIds,
      selectedLayerId: stillIds[stillIds.length - 1] ?? null,
      editingTextLayerId: null,
      past: pushPast(state.past, state.config),
      future: state.future.slice(1),
      isDirty: true,
    });
  },

  toggleLock: (category) =>
    set((state) => ({
      locks: { ...state.locks, [category]: !state.locks[category] },
    })),

  setAllLocks: (locked) =>
    set({
      locks: {
        engineMode: locked,
        colors: locked,
        transform: locked,
        transparentBg: locked,
        edgeSmoothing: locked,
        postFx: locked,
      },
    }),

  setEngineMode: (mode) => {
    const state = get();
    state.updateConfig((prev) => applyEngineModeToConfig(prev, state.selectedLayerId, mode));
  },

  addColorStop: () => {
    const state = get();
    const maxColors = MAX_COLORS_BY_MODE[state.config.engineMode];
    if (state.config.colors.length >= maxColors) return;
    const lastColor = state.config.colors[state.config.colors.length - 1]?.hex ?? '#F2F2F4';
    state.updateConfig((prev) => ({
      ...prev,
      colors: [...prev.colors, { id: createStopId(), hex: lastColor, locked: false }],
    }));
  },

  removeColorStop: (id) => {
    if (get().config.colors.length <= 2) return;
    get().updateConfig((prev) => ({
      ...prev,
      colors: prev.colors.filter((stop) => stop.id !== id),
    }));
  },

  updateColorStop: (id, hex, recordHistory = true) => {
    get().updateConfig(
      (prev) => ({
        ...prev,
        colors: prev.colors.map((stop) => (stop.id === id ? { ...stop, hex } : stop)),
      }),
      recordHistory,
    );
  },

  toggleColorStopLock: (id) => {
    get().updateConfig(
      (prev) => ({
        ...prev,
        colors: prev.colors.map((stop) =>
          stop.id === id ? { ...stop, locked: !stop.locked } : stop,
        ),
      }),
      false,
    );
  },

  reorderColorStop: (fromIndex, toIndex) => {
    get().updateConfig((prev) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.colors.length ||
        toIndex >= prev.colors.length ||
        fromIndex === toIndex
      ) {
        return prev;
      }
      const copy = [...prev.colors];
      const [moved] = copy.splice(fromIndex, 1);
      if (!moved) return prev;
      copy.splice(toIndex, 0, moved);
      return { ...prev, colors: copy };
    });
  },

  reverseColors: () => {
    get().updateConfig((prev) => ({ ...prev, colors: [...prev.colors].reverse() }));
  },

  shiftColors: (direction) => {
    get().updateConfig((prev) => {
      if (prev.colors.length < 2) return prev;
      const copy = [...prev.colors];
      if (direction === 1) {
        const last = copy.pop();
        if (last) copy.unshift(last);
      } else {
        const first = copy.shift();
        if (first) copy.push(first);
      }
      return { ...prev, colors: copy };
    });
  },

  applyPalette: (colorBack, hexColors) => {
    const state = get();
    state.updateConfig((prev) =>
      applyPaletteToConfig(prev, state.selectedLayerId, colorBack, hexColors),
    );
  },

  applyStylePreset: (preset) => {
    const state = get();
    state.updateConfig((prev) => applyStylePresetToConfig(prev, state.selectedLayerId, preset));
  },

  addShapeLayer: (shape, position, options) => {
    const state = get();
    const darkCanvas = isDarkCanvasBackground(state.config);
    const layer = createDefaultShapeLayer(shape, position, state.config.canvasSize, {
      ...options,
      darkCanvas,
    });
    state.updateConfig((prev) => ({
      ...prev,
      layers: [...prev.layers, layer],
    }));
    set({
      selectedLayerId: layer.id,
      selectedLayerIds: [layer.id],
      layerTab: 'fill',
      rightInspectorOpen: true,
      contextMenu: null,
      activeTool: 'select',
      editingTextLayerId: null,
    });
  },

  addTextLayer: (position, options) => {
    const state = get();
    const darkCanvas = isDarkCanvasBackground(state.config);
    const layer = createDefaultTextLayer(position, state.config.canvasSize, {
      ...options,
      darkCanvas,
    });
    state.updateConfig((prev) => ({
      ...prev,
      layers: [...prev.layers, layer],
    }));
    // Immediately focus inline editor with select tool active (never calling cleanupEmptyTextLayer)
    set({
      selectedLayerId: layer.id,
      selectedLayerIds: [layer.id],
      layerTab: 'text',
      rightInspectorOpen: true,
      contextMenu: null,
      activeTool: 'select',
      editingTextLayerId: layer.id,
    });
  },

  updateLayer: (id, updater, recordHistory = true) => {
    get().updateConfig(
      (prev) => ({
        ...prev,
        layers: prev.layers.map((layer) => (layer.id === id ? updater(layer) : layer)),
      }),
      recordHistory,
    );
  },

  updateLayers: (ids, updater, recordHistory = true) => {
    const idSet = new Set(ids);
    get().updateConfig(
      (prev) => ({
        ...prev,
        layers: prev.layers.map((layer) => (idSet.has(layer.id) ? updater(layer) : layer)),
      }),
      recordHistory,
    );
  },

  updateLayerSurface: (id, updater, recordHistory = true) => {
    get().updateLayer(
      id,
      (layer) => ({ ...layer, surface: updater(layer.surface) }),
      recordHistory,
    );
  },

  removeLayer: (id) => {
    get().removeLayers([id]);
  },

  removeLayers: (ids) => {
    const state = get();
    const idSet = new Set(ids);
    if (idSet.size === 0) return;
    state.updateConfig((prev) => {
      const nextLayers = prev.layers.filter((l) => !idSet.has(l.id));
      return {
        ...prev,
        layers: nextLayers,
        groups: pruneUnusedGroups(nextLayers, prev.groups),
      };
    });
    const remainingIds = state.selectedLayerIds.filter((sid) => !idSet.has(sid));
    set({
      selectedLayerIds: remainingIds,
      selectedLayerId: remainingIds[remainingIds.length - 1] ?? null,
      editingTextLayerId:
        state.editingTextLayerId && idSet.has(state.editingTextLayerId)
          ? null
          : state.editingTextLayerId,
    });
  },

  duplicateLayer: (id) => {
    get().duplicateLayers([id]);
  },

  duplicateLayers: (ids) => {
    const state = get();
    const idSet = new Set(ids);
    const copies: ShapeLayer[] = [];
    const nextLayers: ShapeLayer[] = [];
    const groupRemap = new Map<string, string>();
    const newGroups: LayerGroup[] = [];

    for (const src of state.config.layers) {
      nextLayers.push(src);
      if (idSet.has(src.id)) {
        const copy = cloneShapeLayer(src);
        copy.id = createLayerId();
        copy.name = `${src.name} Copy`;
        copy.x += 24;
        copy.y += 24;
        copy.surface.colors = copy.surface.colors.map((c) => ({ ...c, id: createStopId() }));
        if (src.groupId) {
          let mappedGroupId = groupRemap.get(src.groupId);
          if (!mappedGroupId) {
            mappedGroupId = createGroupId();
            groupRemap.set(src.groupId, mappedGroupId);
            const origGroup = state.config.groups?.find((g) => g.id === src.groupId);
            newGroups.push({
              id: mappedGroupId,
              name: `${origGroup?.name ?? 'Group'} Copy`,
              collapsed: false,
            });
          }
          copy.groupId = mappedGroupId;
        }
        copies.push(copy);
        nextLayers.push(copy);
      }
    }

    if (copies.length === 0) return;
    state.updateConfig((prev) => ({
      ...prev,
      layers: nextLayers,
      groups: [...(prev.groups ?? []), ...newGroups],
    }));
    const copyIds = copies.map((c) => c.id);
    set({
      selectedLayerIds: copyIds,
      selectedLayerId: copyIds[copyIds.length - 1] ?? null,
    });
  },

  cloneLayerInPlace: (id) => {
    const state = get();
    const index = state.config.layers.findIndex((l) => l.id === id);
    const src = index >= 0 ? state.config.layers[index] : undefined;
    if (!src) return null;
    const copy = cloneShapeLayer(src);
    copy.id = createLayerId();
    copy.name = `${src.name} Copy`;
    copy.surface.colors = copy.surface.colors.map((c) => ({ ...c, id: createStopId() }));
    const nextLayers = [...state.config.layers];
    nextLayers.splice(index + 1, 0, copy);
    set({
      config: { ...state.config, layers: nextLayers },
      selectedLayerIds: [copy.id],
      selectedLayerId: copy.id,
      editingTextLayerId: null,
      isDirty: true,
    });
    return copy;
  },

  copySelectedLayers: () => {
    const state = get();
    const idSet = new Set(state.selectedLayerIds);
    const picked = state.config.layers.filter((l) => idSet.has(l.id)).map(cloneShapeLayer);
    if (picked.length === 0) return;
    set({ clipboardLayers: picked });
    state.showToast(picked.length > 1 ? `Copied ${picked.length} layers` : `Copied ${picked[0]?.name ?? 'layer'}`);
  },

  pasteLayers: () => {
    const state = get();
    if (state.clipboardLayers.length === 0) return;
    const pasted: ShapeLayer[] = [];
    const groupRemap = new Map<string, string>();
    const newGroups: LayerGroup[] = [];

    for (const src of state.clipboardLayers) {
      const copy = cloneShapeLayer(src);
      copy.id = createLayerId();
      copy.name = src.name.endsWith('Copy') ? src.name : `${src.name} Copy`;
      copy.x += 28;
      copy.y += 28;
      copy.surface.colors = copy.surface.colors.map((c) => ({ ...c, id: createStopId() }));
      if (src.groupId) {
        let mappedGroupId = groupRemap.get(src.groupId);
        if (!mappedGroupId) {
          mappedGroupId = createGroupId();
          groupRemap.set(src.groupId, mappedGroupId);
          const origGroup = state.config.groups?.find((g) => g.id === src.groupId);
          newGroups.push({
            id: mappedGroupId,
            name: origGroup ? `${origGroup.name} Copy` : `Group ${(state.config.groups?.length ?? 0) + newGroups.length + 1}`,
            collapsed: false,
          });
        }
        copy.groupId = mappedGroupId;
      }
      pasted.push(copy);
    }
    state.updateConfig((prev) => ({
      ...prev,
      layers: [...prev.layers, ...pasted],
      groups: [...(prev.groups ?? []), ...newGroups],
    }));
    const ids = pasted.map((p) => p.id);
    set({
      clipboardLayers: pasted.map(cloneShapeLayer),
      selectedLayerIds: ids,
      selectedLayerId: ids[ids.length - 1] ?? null,
      editingTextLayerId: null,
    });
  },

  selectAllLayers: () => {
    const state = get();
    const ids = state.config.layers.filter((l) => l.visible && !l.locked).map((l) => l.id);
    state.setSelectedLayerIds(ids);
  },

  bringLayerForward: (ids) => {
    const idSet = new Set(ids);
    if (idSet.size === 0) return;
    get().updateConfig((prev) => {
      const next = [...prev.layers];
      for (let i = next.length - 2; i >= 0; i -= 1) {
        const curr = next[i];
        const above = next[i + 1];
        if (curr && above && idSet.has(curr.id) && !idSet.has(above.id)) {
          next[i] = above;
          next[i + 1] = curr;
        }
      }
      return { ...prev, layers: next };
    });
  },

  sendLayerBackward: (ids) => {
    const idSet = new Set(ids);
    if (idSet.size === 0) return;
    get().updateConfig((prev) => {
      const next = [...prev.layers];
      for (let i = 1; i < next.length; i += 1) {
        const curr = next[i];
        const below = next[i - 1];
        if (curr && below && idSet.has(curr.id) && !idSet.has(below.id)) {
          next[i] = below;
          next[i - 1] = curr;
        }
      }
      return { ...prev, layers: next };
    });
  },

  bringLayerToFront: (ids) => {
    const idSet = new Set(ids);
    if (idSet.size === 0) return;
    get().updateConfig((prev) => {
      const staying = prev.layers.filter((l) => !idSet.has(l.id));
      const moving = prev.layers.filter((l) => idSet.has(l.id));
      return { ...prev, layers: [...staying, ...moving] };
    });
  },

  sendLayerToBack: (ids) => {
    const idSet = new Set(ids);
    if (idSet.size === 0) return;
    get().updateConfig((prev) => {
      const moving = prev.layers.filter((l) => idSet.has(l.id));
      const staying = prev.layers.filter((l) => !idSet.has(l.id));
      return { ...prev, layers: [...moving, ...staying] };
    });
  },

  alignLayers: (ids, mode) => {
    const state = get();
    const targets = state.config.layers.filter((l) => ids.includes(l.id) && !l.locked);
    if (targets.length === 0) return;

    let minX = 0;
    let maxX = state.config.canvasSize.width;
    let minY = 0;
    let maxY = state.config.canvasSize.height;

    if (targets.length >= 2) {
      minX = Infinity;
      maxX = -Infinity;
      minY = Infinity;
      maxY = -Infinity;
      for (const l of targets) {
        minX = Math.min(minX, l.x - l.width * 0.5);
        maxX = Math.max(maxX, l.x + l.width * 0.5);
        minY = Math.min(minY, l.y - l.height * 0.5);
        maxY = Math.max(maxY, l.y + l.height * 0.5);
      }
    }

    const midX = (minX + maxX) * 0.5;
    const midY = (minY + maxY) * 0.5;

    state.updateLayers(
      targets.map((t) => t.id),
      (l) => {
        switch (mode) {
          case 'left':
            return { ...l, x: Math.round(minX + l.width * 0.5) };
          case 'center-h':
            return { ...l, x: Math.round(midX) };
          case 'right':
            return { ...l, x: Math.round(maxX - l.width * 0.5) };
          case 'top':
            return { ...l, y: Math.round(minY + l.height * 0.5) };
          case 'center-v':
            return { ...l, y: Math.round(midY) };
          case 'bottom':
            return { ...l, y: Math.round(maxY - l.height * 0.5) };
        }
      },
    );
  },

  distributeLayers: (ids, axis) => {
    const state = get();
    const targets = state.config.layers.filter((l) => ids.includes(l.id) && !l.locked);
    if (targets.length < 3) return;

    const sorted = [...targets].sort((a, b) => (axis === 'horizontal' ? a.x - b.x : a.y - b.y));
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    if (!first || !last) return;

    const posMap = new Map<string, number>();
    const start = axis === 'horizontal' ? first.x : first.y;
    const end = axis === 'horizontal' ? last.x : last.y;
    const step = (end - start) / Math.max(1, sorted.length - 1);
    sorted.forEach((item, idx) => {
      posMap.set(item.id, Math.round(start + idx * step));
    });

    state.updateLayers(
      sorted.map((s) => s.id),
      (l) => {
        const nextVal = posMap.get(l.id);
        if (nextVal === undefined) return l;
        return axis === 'horizontal' ? { ...l, x: nextVal } : { ...l, y: nextVal };
      },
    );
  },

  applyBooleanOp: (op) => {
    const state = get();
    const ordered = state.config.layers.filter((l) => state.selectedLayerIds.includes(l.id));
    if (ordered.length < 2) return;

    const base = ordered[0];
    if (!base) return;

    const compound = computeCompoundBooleanResult(ordered, op);
    if (!compound) {
      state.showToast('Boolean result is empty — shapes do not produce a visible region', 'error');
      return;
    }

    const cutters = ordered.slice(1);
    const consumedSet = new Set(cutters.map((c) => c.id));
    const opLabels: Record<BooleanOp, string> = {
      subtract: 'Cut',
      intersect: 'Crop',
      union: 'Merged',
      exclude: 'Excluded',
    };

    state.updateConfig((prev) => {
      const nextLayers = prev.layers
        .filter((l) => !consumedSet.has(l.id))
        .map((l) =>
          l.id === base.id
            ? {
                ...l,
                name: `${l.name} · ${opLabels[op]}`,
                x: compound.x,
                y: compound.y,
                width: compound.width,
                height: compound.height,
                rotation: compound.rotation,
                compoundSize: compound.compoundSize,
                booleanOps: compound.booleanOps,
              }
            : l,
        );
      return {
        ...prev,
        layers: nextLayers,
        groups: pruneUnusedGroups(nextLayers, prev.groups),
      };
    });

    set({
      selectedLayerIds: [base.id],
      selectedLayerId: base.id,
      editingTextLayerId: null,
    });
  },

  clearLayerBooleanOps: (id) => {
    get().updateLayer(id, (l) => ({ ...l, booleanOps: [] }));
  },

  reorderLayer: (fromRenderIndex, toRenderIndex) => {
    get().updateConfig((prev) => {
      if (
        fromRenderIndex < 0 ||
        toRenderIndex < 0 ||
        fromRenderIndex >= prev.layers.length ||
        toRenderIndex >= prev.layers.length ||
        fromRenderIndex === toRenderIndex
      ) {
        return prev;
      }
      const next = [...prev.layers];
      const [moved] = next.splice(fromRenderIndex, 1);
      if (!moved) return prev;
      next.splice(toRenderIndex, 0, moved);
      return { ...prev, layers: next };
    });
  },

  groupSelectedLayers: () => {
    const state = get();
    const selSet = new Set(state.selectedLayerIds);
    const selectedOrdered = state.config.layers.filter((l) => selSet.has(l.id));
    if (selectedOrdered.length < 2) return;

    const existingGroupIds = new Set(
      selectedOrdered.map((l) => l.groupId).filter((gid): gid is string => Boolean(gid)),
    );
    if (
      existingGroupIds.size === 1 &&
      selectedOrdered.every((l) => l.groupId !== undefined) &&
      state.config.layers.filter((l) => l.groupId === selectedOrdered[0]?.groupId).length ===
        selectedOrdered.length
    ) {
      return;
    }

    const newGroup: LayerGroup = {
      id: createGroupId(),
      name: `Group ${(state.config.groups?.length ?? 0) + 1}`,
      collapsed: false,
    };

    state.updateConfig((prev) => {
      let topIdx = -1;
      prev.layers.forEach((l, idx) => {
        if (selSet.has(l.id)) topIdx = idx;
      });
      const remainingBeforeTop = prev.layers.filter(
        (l, idx) => !selSet.has(l.id) && idx < topIdx,
      );
      const remainingAfterTop = prev.layers.filter(
        (l, idx) => !selSet.has(l.id) && idx > topIdx,
      );
      const groupedMembers = prev.layers
        .filter((l) => selSet.has(l.id))
        .map((l) => ({ ...l, groupId: newGroup.id }));
      const nextLayers = [...remainingBeforeTop, ...groupedMembers, ...remainingAfterTop];
      const nextGroups = [...pruneUnusedGroups(nextLayers, prev.groups), newGroup];
      return {
        ...prev,
        layers: nextLayers,
        groups: nextGroups,
      };
    });
    const memberIds = selectedOrdered.map((l) => l.id);
    set({
      selectedLayerIds: memberIds,
      selectedLayerId: memberIds[memberIds.length - 1] ?? null,
    });
    state.showToast(`Grouped ${memberIds.length} layers`);
  },

  ungroupSelectedLayers: () => {
    const state = get();
    const selSet = new Set(state.selectedLayerIds);
    const targetGroupIds = new Set<string>();
    for (const l of state.config.layers) {
      if (selSet.has(l.id) && l.groupId) {
        targetGroupIds.add(l.groupId);
      }
    }
    if (targetGroupIds.size === 0) return;

    const affectedIds = state.config.layers
      .filter((l) => l.groupId && targetGroupIds.has(l.groupId))
      .map((l) => l.id);

    state.updateConfig((prev) => {
      const nextLayers = prev.layers.map((l) =>
        l.groupId && targetGroupIds.has(l.groupId) ? { ...l, groupId: undefined } : l,
      );
      return {
        ...prev,
        layers: nextLayers,
        groups: pruneUnusedGroups(nextLayers, prev.groups),
      };
    });
    set({
      selectedLayerIds: affectedIds,
      selectedLayerId: affectedIds[affectedIds.length - 1] ?? null,
    });
    state.showToast('Ungrouped layers');
  },

  toggleGroupCollapsed: (groupId) => {
    set((state) => ({
      config: {
        ...state.config,
        groups: (state.config.groups ?? []).map((g) =>
          g.id === groupId ? { ...g, collapsed: !g.collapsed } : g,
        ),
      },
    }));
  },

  renameGroup: (groupId, name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    get().updateConfig((prev) => ({
      ...prev,
      groups: (prev.groups ?? []).map((g) =>
        g.id === groupId ? { ...g, name: trimmed } : g,
      ),
    }));
  },

  toggleGroupVisibility: (groupId) => {
    const state = get();
    const members = state.config.layers.filter((l) => l.groupId === groupId);
    if (members.length === 0) return;
    const anyVisible = members.some((l) => l.visible);
    state.updateLayers(
      members.map((m) => m.id),
      (l) => ({ ...l, visible: !anyVisible }),
    );
  },

  toggleGroupLock: (groupId) => {
    const state = get();
    const members = state.config.layers.filter((l) => l.groupId === groupId);
    if (members.length === 0) return;
    const anyUnlocked = members.some((l) => !l.locked);
    state.updateLayers(
      members.map((m) => m.id),
      (l) => ({ ...l, locked: anyUnlocked }),
      false,
    );
  },

  moveGroupInStack: (groupId, targetRenderIndex) => {
    get().updateConfig((prev) => {
      const members = prev.layers.filter((l) => l.groupId === groupId);
      if (members.length === 0) return prev;
      const clampedTarget = Math.max(0, Math.min(prev.layers.length, targetRenderIndex));
      let removedBefore = 0;
      prev.layers.forEach((l, idx) => {
        if (idx < clampedTarget && l.groupId === groupId) {
          removedBefore += 1;
        }
      });
      const remaining = prev.layers.filter((l) => l.groupId !== groupId);
      const insertAt = Math.max(0, Math.min(remaining.length, clampedTarget - removedBefore));
      remaining.splice(insertAt, 0, ...members);
      return { ...prev, layers: remaining };
    });
  },

  reorderLayerWithGroup: (layerId, targetRenderIndex, targetGroupId) => {
    get().updateConfig((prev) => {
      const fromIndex = prev.layers.findIndex((l) => l.id === layerId);
      if (fromIndex < 0) return prev;
      const clampedTarget = Math.max(0, Math.min(prev.layers.length, targetRenderIndex));
      const next = [...prev.layers];
      const [moved] = next.splice(fromIndex, 1);
      if (!moved) return prev;
      const adjustedTarget =
        fromIndex < clampedTarget ? Math.max(0, clampedTarget - 1) : clampedTarget;
      const updatedLayer: ShapeLayer = { ...moved, groupId: targetGroupId };
      next.splice(Math.min(next.length, adjustedTarget), 0, updatedLayer);
      return {
        ...prev,
        layers: next,
        groups: pruneUnusedGroups(next, prev.groups),
      };
    });
  },

  toggleLayerVisibility: (id) => {
    get().updateLayer(id, (l) => ({ ...l, visible: !l.visible }));
  },

  toggleLayerLock: (id) => {
    get().updateLayer(id, (l) => ({ ...l, locked: !l.locked }), false);
  },

  renameLayer: (id, name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    get().updateLayer(id, (l) => ({ ...l, name: trimmed }));
  },

  addLayerColorStop: (layerId) => {
    const state = get();
    const layer = state.config.layers.find((l) => l.id === layerId);
    if (!layer) return;
    const maxColors = MAX_COLORS_BY_MODE[layer.surface.engineMode];
    if (layer.surface.colors.length >= maxColors) return;
    const lastHex = layer.surface.colors[layer.surface.colors.length - 1]?.hex ?? '#F2F2F4';
    state.updateLayerSurface(layerId, (surface) => ({
      ...surface,
      colors: [...surface.colors, { id: createStopId(), hex: lastHex, locked: false }],
    }));
  },

  removeLayerColorStop: (layerId, stopId) => {
    const layer = get().config.layers.find((l) => l.id === layerId);
    if (!layer || layer.surface.colors.length <= 2) return;
    get().updateLayerSurface(layerId, (surface) => ({
      ...surface,
      colors: surface.colors.filter((s) => s.id !== stopId),
    }));
  },

  updateLayerColorStop: (layerId, stopId, hex, recordHistory = true) => {
    get().updateLayerSurface(
      layerId,
      (surface) => ({
        ...surface,
        colors: surface.colors.map((s) => (s.id === stopId ? { ...s, hex } : s)),
      }),
      recordHistory,
    );
  },

  toggleLayerColorStopLock: (layerId, stopId) => {
    get().updateLayerSurface(
      layerId,
      (surface) => ({
        ...surface,
        colors: surface.colors.map((s) => (s.id === stopId ? { ...s, locked: !s.locked } : s)),
      }),
      false,
    );
  },

  reorderLayerColorStop: (layerId, fromIndex, toIndex) => {
    get().updateLayerSurface(layerId, (surface) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= surface.colors.length ||
        toIndex >= surface.colors.length ||
        fromIndex === toIndex
      ) {
        return surface;
      }
      const copy = [...surface.colors];
      const [moved] = copy.splice(fromIndex, 1);
      if (!moved) return surface;
      copy.splice(toIndex, 0, moved);
      return { ...surface, colors: copy };
    });
  },

  reverseLayerColors: (layerId) => {
    get().updateLayerSurface(layerId, (surface) => ({
      ...surface,
      colors: [...surface.colors].reverse(),
    }));
  },

  shiftLayerColors: (layerId, direction) => {
    get().updateLayerSurface(layerId, (surface) => {
      if (surface.colors.length < 2) return surface;
      const copy = [...surface.colors];
      if (direction === 1) {
        const last = copy.pop();
        if (last) copy.unshift(last);
      } else {
        const first = copy.shift();
        if (first) copy.push(first);
      }
      return { ...surface, colors: copy };
    });
  },

  randomize: () => {
    const state = get();
    const selId = state.selectedLayerId;
    if (selId && state.config.layers.some((l) => l.id === selId)) {
      state.updateLayer(selId, (layer) => {
        const nextSurface = generateRandomizedSurface(layer.surface, state.locks);
        return {
          ...layer,
          solidColor: nextSurface.colors[0]?.hex ?? layer.solidColor,
          surface: nextSurface,
        };
      });
      return;
    }

    const nextConfig = generateRandomizedConfig(state.config, state.locks);
    set({
      config: nextConfig,
      hoverPreviewConfig: null,
      past: pushPast(state.past, state.config),
      future: [],
      isDirty: true,
    });
  },

  loadProject: (project) => {
    const state = get();
    set({
      view: 'studio',
      config: cloneGradientConfig(project.config),
      hoverPreviewConfig: null,
      selectedLayerId: null,
      selectedLayerIds: [],
      editingTextLayerId: null,
      activeProjectId: project.id,
      activeProjectName: project.name,
      activeProjectTags: [...project.tags],
      isDirty: false,
      past: pushPast(state.past, state.config),
      future: [],
      contextMenu: null,
    });
  },

  markSaved: (project) =>
    set({
      activeProjectId: project.id,
      activeProjectName: project.name,
      activeProjectTags: [...project.tags],
      isDirty: false,
    }),

  clearActiveProject: () =>
    set({
      activeProjectId: null,
      activeProjectName: 'Untitled Gradient',
      activeProjectTags: [],
    }),
}));
