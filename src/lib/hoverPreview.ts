import {
  applyEngineModeToConfig,
  applyPaletteToConfig,
  applyStylePresetToConfig,
} from './configMutations.ts';
import { useStudioStore } from '../store/useStudioStore.ts';
import type {
  EngineMode,
  GradientConfig,
  LayerShaderSurface,
  ShapeLayer,
  StylePreset,
} from '../types/studio.ts';

let showTimer: ReturnType<typeof setTimeout> | null = null;
let leaveTimer: ReturnType<typeof setTimeout> | null = null;
let lastPreviewActiveAt = 0;

function clearTimers(): void {
  if (showTimer !== null) {
    clearTimeout(showTimer);
    showTimer = null;
  }
  if (leaveTimer !== null) {
    clearTimeout(leaveTimer);
    leaveTimer = null;
  }
}

export function scheduleHoverPreview(buildConfig: () => GradientConfig): void {
  clearTimers();
  const state = useStudioStore.getState();
  const alreadyPreviewing =
    state.hoverPreviewConfig !== null || Date.now() - lastPreviewActiveAt < 400;
  const delayMs = alreadyPreviewing ? 300 : 1000;

  showTimer = setTimeout(() => {
    showTimer = null;
    const next = buildConfig();
    lastPreviewActiveAt = Date.now();
    useStudioStore.getState().setHoverPreviewConfig(next);
  }, delayMs);
}

export function cancelHoverPreview(immediate = false): void {
  if (showTimer !== null) {
    clearTimeout(showTimer);
    showTimer = null;
  }
  if (immediate) {
    if (leaveTimer !== null) {
      clearTimeout(leaveTimer);
      leaveTimer = null;
    }
    lastPreviewActiveAt = 0;
    if (useStudioStore.getState().hoverPreviewConfig !== null) {
      useStudioStore.getState().setHoverPreviewConfig(null);
    }
    return;
  }

  if (leaveTimer !== null) {
    clearTimeout(leaveTimer);
  }
  leaveTimer = setTimeout(() => {
    leaveTimer = null;
    const state = useStudioStore.getState();
    if (state.hoverPreviewConfig !== null) {
      lastPreviewActiveAt = Date.now();
      state.setHoverPreviewConfig(null);
    }
  }, 110);
}

export function makeHoverPreviewHandlers(buildConfig: () => GradientConfig) {
  return {
    onMouseEnter: () => scheduleHoverPreview(buildConfig),
    onMouseLeave: () => cancelHoverPreview(false),
  };
}

export function previewConfigPatch(
  updater: (cfg: GradientConfig) => GradientConfig,
): GradientConfig {
  return updater(useStudioStore.getState().config);
}

export function previewLayerPatch(
  layerId: string,
  updater: (layer: ShapeLayer) => ShapeLayer,
): GradientConfig {
  const cfg = useStudioStore.getState().config;
  return {
    ...cfg,
    layers: cfg.layers.map((l) => (l.id === layerId ? updater(l) : l)),
  };
}

export function previewSurfacePatch(
  layerId: string | null,
  updater: (surface: LayerShaderSurface) => LayerShaderSurface,
): GradientConfig {
  const cfg = useStudioStore.getState().config;
  if (layerId) {
    return {
      ...cfg,
      layers: cfg.layers.map((l) =>
        l.id === layerId ? { ...l, surface: updater(l.surface) } : l,
      ),
    };
  }
  return {
    ...cfg,
    ...updater(cfg),
  };
}

export function previewEngineMode(mode: EngineMode): GradientConfig {
  const state = useStudioStore.getState();
  return applyEngineModeToConfig(state.config, state.selectedLayerId, mode);
}

export function previewPalette(colorBack: string, hexColors: string[]): GradientConfig {
  const state = useStudioStore.getState();
  return applyPaletteToConfig(state.config, state.selectedLayerId, colorBack, hexColors);
}

export function previewStylePreset(preset: StylePreset): GradientConfig {
  const state = useStudioStore.getState();
  return applyStylePresetToConfig(state.config, state.selectedLayerId, preset);
}
