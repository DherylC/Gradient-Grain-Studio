import { MAX_COLORS_BY_MODE, createStopId } from './defaultConfig.ts';
import type {
  ColorStop,
  EngineMode,
  GradientConfig,
  LayerGroup,
  ShapeLayer,
  StylePreset,
} from '../types/studio.ts';

export function applyPaletteToStops(
  currentStops: ColorStop[],
  engineMode: EngineMode,
  hexColors: string[],
): ColorStop[] {
  const maxColors = MAX_COLORS_BY_MODE[engineMode];
  const sliced = hexColors.slice(0, maxColors);
  const nextLength = Math.max(2, sliced.length);
  return Array.from({ length: nextLength }, (_, i) => {
    const current = currentStops[i];
    if (current?.locked) {
      return { ...current };
    }
    return {
      id: current ? current.id : createStopId(),
      hex: sliced[i % sliced.length] ?? '#FFFFFF',
      locked: false,
    };
  });
}

export function applyEngineModeToConfig(
  config: GradientConfig,
  selectedLayerId: string | null,
  mode: EngineMode,
): GradientConfig {
  if (selectedLayerId && config.layers.some((l) => l.id === selectedLayerId)) {
    return {
      ...config,
      layers: config.layers.map((layer) =>
        layer.id === selectedLayerId
          ? {
              ...layer,
              fillType: 'shader',
              surface: {
                ...layer.surface,
                engineMode: mode,
              },
            }
          : layer,
      ),
    };
  }
  return {
    ...config,
    engineMode: mode,
  };
}

export function applyPaletteToConfig(
  config: GradientConfig,
  selectedLayerId: string | null,
  colorBack: string,
  hexColors: string[],
): GradientConfig {
  if (selectedLayerId && config.layers.some((l) => l.id === selectedLayerId)) {
    return {
      ...config,
      layers: config.layers.map((layer) =>
        layer.id === selectedLayerId
          ? {
              ...layer,
              solidColor: hexColors[0] ?? layer.solidColor,
              surface: {
                ...layer.surface,
                colorBack,
                colors: applyPaletteToStops(
                  layer.surface.colors,
                  layer.surface.engineMode,
                  hexColors,
                ),
              },
            }
          : layer,
      ),
    };
  }

  return {
    ...config,
    colorBack,
    colors: applyPaletteToStops(config.colors, config.engineMode, hexColors),
  };
}

export function applyStylePresetToConfig(
  config: GradientConfig,
  selectedLayerId: string | null,
  preset: StylePreset,
): GradientConfig {
  const p = preset.patch;
  if (selectedLayerId && config.layers.some((l) => l.id === selectedLayerId)) {
    return {
      ...config,
      layers: config.layers.map((layer) =>
        layer.id === selectedLayerId
          ? {
              ...layer,
              fillType: 'shader',
              surface: {
                ...layer.surface,
                engineMode: p.engineMode ?? layer.surface.engineMode,
                colorBack: p.colorBack ?? layer.surface.colorBack,
                transparentBg: p.transparentBg ?? layer.surface.transparentBg,
                colors: p.colors
                  ? p.colors.map((c) => ({ ...c, id: createStopId() }))
                  : layer.surface.colors,
                contour: p.contour
                  ? { ...layer.surface.contour, ...p.contour }
                  : layer.surface.contour,
                warp: p.warp ? { ...layer.surface.warp, ...p.warp } : layer.surface.warp,
                mesh: p.mesh ? { ...layer.surface.mesh, ...p.mesh } : layer.surface.mesh,
                risograph: p.risograph
                  ? { ...layer.surface.risograph, ...p.risograph }
                  : layer.surface.risograph,
                liquid: p.liquid ? { ...layer.surface.liquid, ...p.liquid } : layer.surface.liquid,
                smoke: p.smoke ? { ...layer.surface.smoke, ...p.smoke } : layer.surface.smoke,
                swirl: p.swirl ? { ...layer.surface.swirl, ...p.swirl } : layer.surface.swirl,
                neuro: p.neuro ? { ...layer.surface.neuro, ...p.neuro } : layer.surface.neuro,
                fluted: p.fluted ? { ...layer.surface.fluted, ...p.fluted } : layer.surface.fluted,
                water: p.water ? { ...layer.surface.water, ...p.water } : layer.surface.water,
                lens: p.lens ? { ...layer.surface.lens, ...p.lens } : layer.surface.lens,
                transform: p.transform
                  ? { ...layer.surface.transform, ...p.transform }
                  : layer.surface.transform,
                edgeSmoothing: p.edgeSmoothing
                  ? { ...layer.surface.edgeSmoothing, ...p.edgeSmoothing }
                  : layer.surface.edgeSmoothing,
              },
            }
          : layer,
      ),
    };
  }

  return {
    ...config,
    ...p,
    colors: p.colors ? p.colors.map((c) => ({ ...c, id: createStopId() })) : config.colors,
    contour: p.contour ? { ...config.contour, ...p.contour } : config.contour,
    warp: p.warp ? { ...config.warp, ...p.warp } : config.warp,
    mesh: p.mesh ? { ...config.mesh, ...p.mesh } : config.mesh,
    risograph: p.risograph ? { ...config.risograph, ...p.risograph } : config.risograph,
    liquid: p.liquid ? { ...config.liquid, ...p.liquid } : config.liquid,
    smoke: p.smoke ? { ...config.smoke, ...p.smoke } : config.smoke,
    swirl: p.swirl ? { ...config.swirl, ...p.swirl } : config.swirl,
    neuro: p.neuro ? { ...config.neuro, ...p.neuro } : config.neuro,
    fluted: p.fluted ? { ...config.fluted, ...p.fluted } : config.fluted,
    water: p.water ? { ...config.water, ...p.water } : config.water,
    lens: p.lens ? { ...config.lens, ...p.lens } : config.lens,
    transform: p.transform ? { ...config.transform, ...p.transform } : config.transform,
    edgeSmoothing: p.edgeSmoothing
      ? { ...config.edgeSmoothing, ...p.edgeSmoothing }
      : config.edgeSmoothing,
  };
}

export function pruneUnusedGroups(
  layers: ShapeLayer[],
  groups: LayerGroup[] | undefined,
): LayerGroup[] {
  if (!groups || groups.length === 0) return [];
  const used = new Set<string>();
  for (const layer of layers) {
    if (layer.groupId) used.add(layer.groupId);
  }
  return groups.filter((g) => used.has(g.id));
}
