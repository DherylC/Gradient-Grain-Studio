import { CURATED_PALETTES } from '../data/palettes.ts';
import {
  MAX_COLORS_BY_MODE,
  cloneGradientConfig,
  cloneLayerSurface,
  createStopId,
} from './defaultConfig.ts';
import {
  ENGINE_MODES,
  RISO_FALLOFFS,
  type ColorStop,
  type EngineMode,
  type GradientConfig,
  type LayerShaderSurface,
  type RandomizeLocks,
} from '../types/studio.ts';
import type {
  DitheringShape,
  DitheringType,
  GlassDistortionShape,
  GlassGridShape,
  GrainGradientShape,
  LiquidMetalShape,
  WarpPattern,
} from '@paper-design/shaders';

const CONTOUR_SHAPES: readonly GrainGradientShape[] = [
  'wave',
  'dots',
  'truchet',
  'corners',
  'ripple',
  'blob',
  'sphere',
];
const WARP_SHAPES: readonly WarpPattern[] = ['checks', 'stripes', 'edge'];
const DITHER_SHAPES: readonly DitheringShape[] = [
  'simplex',
  'warp',
  'dots',
  'wave',
  'ripple',
  'swirl',
  'sphere',
];
const DITHER_TYPES: readonly DitheringType[] = ['random', '2x2', '4x4', '8x8'];
const LIQUID_SHAPES: readonly LiquidMetalShape[] = ['none', 'circle', 'daisy', 'diamond', 'metaballs'];
const FLUTED_SHAPES: readonly GlassGridShape[] = ['lines', 'linesIrregular', 'wave', 'zigzag', 'pattern'];
const FLUTED_DISTORTIONS: readonly GlassDistortionShape[] = ['prism', 'lens', 'contour', 'cascade', 'flat'];

function randRange(min: number, max: number, step = 0.01): number {
  const raw = min + Math.random() * (max - min);
  return Math.round(raw / step) * step;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickOne<T>(items: readonly T[]): T {
  const index = Math.floor(Math.random() * items.length);
  const item = items[index];
  if (item === undefined) {
    return items[0] as T; // Non-empty readonly arrays always contain index 0
  }
  return item;
}

function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    const swap = copy[j];
    if (tmp !== undefined && swap !== undefined) {
      copy[i] = swap;
      copy[j] = tmp;
    }
  }
  return copy;
}

function buildRandomizedColors(
  currentStops: ColorStop[],
  mode: EngineMode,
  currentBack: string,
  colorsLocked: boolean,
): { colorBack: string; colors: ColorStop[] } {
  if (colorsLocked) {
    return {
      colorBack: currentBack,
      colors: currentStops.map((stop) => ({ ...stop })),
    };
  }

  const palette = pickOne(CURATED_PALETTES);
  const maxAllowed = MAX_COLORS_BY_MODE[mode];
  const candidateHexes = shuffleArray(palette.colors).slice(0, maxAllowed);

  const lockedCount = currentStops.filter((s) => s.locked).length;
  if (lockedCount === 0) {
    return {
      colorBack: palette.colorBack,
      colors: candidateHexes.map((hex) => ({
        id: createStopId(),
        hex,
        locked: false,
      })),
    };
  }

  const targetLen = Math.max(
    2,
    Math.min(maxAllowed, Math.max(currentStops.length, candidateHexes.length)),
  );
  const merged: ColorStop[] = [];
  for (let i = 0; i < targetLen; i += 1) {
    const existing = currentStops[i];
    if (existing && existing.locked) {
      merged.push({ ...existing });
    } else {
      const fallbackHex = candidateHexes[i % candidateHexes.length] ?? '#FFFFFF';
      merged.push({
        id: existing ? existing.id : createStopId(),
        hex: fallbackHex,
        locked: false,
      });
    }
  }

  return {
    colorBack: palette.colorBack,
    colors: merged,
  };
}

export function generateRandomizedSurface(
  current: LayerShaderSurface,
  locks: RandomizeLocks,
): LayerShaderSurface {
  const next = cloneLayerSurface(current);

  if (!locks.engineMode) {
    next.engineMode = pickOne(ENGINE_MODES);
  }

  if (!locks.transparentBg) {
    next.transparentBg = Math.random() < 0.25;
  }

  const colorResult = buildRandomizedColors(
    current.colors,
    next.engineMode,
    current.colorBack,
    locks.colors,
  );
  next.colorBack = colorResult.colorBack;
  next.colors = colorResult.colors;

  next.motion = {
    ...next.motion,
    seed: randInt(1, 9999),
    frame: randInt(0, 6000),
  };

  switch (next.engineMode) {
    case 'contour':
      next.contour = {
        shape: pickOne(CONTOUR_SHAPES),
        softness: randRange(0.12, 0.92, 0.01),
        intensity: randRange(0.18, 0.88, 0.01),
        noise: randRange(0.2, 0.78, 0.01),
      };
      break;
    case 'warp':
      next.warp = {
        shape: pickOne(WARP_SHAPES),
        proportion: randRange(0.22, 0.78, 0.01),
        softness: randRange(0.1, 1, 0.01),
        shapeScale: randRange(0.18, 1.35, 0.01),
        distortion: randRange(0.08, 0.65, 0.01),
        swirl: randRange(0.15, 1.25, 0.01),
        swirlIterations: randInt(2, 12),
      };
      break;
    case 'mesh':
      next.mesh = {
        distortion: randRange(0.3, 1.1, 0.01),
        swirl: randRange(0.05, 0.85, 0.01),
        grainMixer: randRange(0.05, 0.55, 0.01),
        grainOverlay: randRange(0.08, 0.55, 0.01),
      };
      break;
    case 'risograph':
      next.risograph = {
        shape: pickOne(DITHER_SHAPES),
        type: pickOne(DITHER_TYPES),
        dotSize: randRange(1.5, 6, 0.5),
        multiColor: next.colors.length >= 2 && Math.random() < 0.65,
        falloff: Math.random() < 0.55 ? pickOne(['radial', 'linear'] as const) : 'none',
        falloffStrength: randRange(0.35, 0.85, 0.01),
      };
      break;
    case 'liquid':
      next.liquid = {
        shape: pickOne(LIQUID_SHAPES),
        repetition: randRange(1.2, 6.5, 0.1),
        softness: randRange(0.05, 0.8, 0.01),
        shiftRed: randRange(-0.8, 0.8, 0.05),
        shiftBlue: randRange(-0.8, 0.8, 0.05),
        distortion: randRange(0.02, 0.45, 0.01),
        contour: randRange(0.1, 0.85, 0.01),
        angle: randInt(0, 180),
        transparentGlass: current.liquid.transparentGlass,
        plainGlass: current.liquid.plainGlass,
        refraction: randRange(0.15, 0.75, 0.05),
        backdropBlur: current.liquid.backdropBlur,
      };
      break;
    case 'smoke':
      next.smoke = {
        radius: randRange(0.18, 0.65, 0.01),
        thickness: randRange(0.2, 0.9, 0.01),
        innerShape: randRange(0.3, 1.4, 0.01),
        noiseScale: randRange(1, 4.5, 0.1),
        noiseIterations: randInt(2, 8),
      };
      break;
    case 'swirl':
      next.swirl = {
        bandCount: randInt(2, 10),
        twist: randRange(0.08, 0.85, 0.01),
        center: randRange(0.05, 0.55, 0.01),
        proportion: randRange(0.25, 0.75, 0.01),
        softness: randRange(0, 0.95, 0.01),
        noise: randRange(0, 0.6, 0.01),
        noiseFrequency: randRange(0.1, 1.4, 0.05),
      };
      break;
    case 'neuro':
      next.neuro = {
        brightness: randRange(0.02, 0.45, 0.01),
        contrast: randRange(0.1, 0.85, 0.01),
      };
      break;
    case 'fluted':
      next.fluted = {
        shape: pickOne(FLUTED_SHAPES),
        distortionShape: pickOne(FLUTED_DISTORTIONS),
        size: randRange(0.18, 0.85, 0.01),
        angle: randInt(-90, 90),
        distortion: randRange(0.2, 0.95, 0.01),
        shift: randRange(-0.4, 0.4, 0.05),
        stretch: randRange(0, 0.6, 0.05),
        blur: randRange(0, 0.45, 0.02),
        edges: randRange(0.1, 0.75, 0.02),
        shadows: randRange(0.05, 0.45, 0.02),
        highlights: randRange(0.05, 0.35, 0.02),
        grainMixer: randRange(0, 0.2, 0.01),
        grainOverlay: randRange(0, 0.2, 0.01),
      };
      break;
    case 'water':
      next.water = {
        highlights: randRange(0.08, 0.65, 0.02),
        layering: randRange(0.1, 0.9, 0.05),
        edges: randRange(0.2, 1, 0.05),
        caustic: randRange(0.1, 0.8, 0.02),
        waves: randRange(0.1, 0.85, 0.02),
        size: randRange(0.25, 1.8, 0.05),
      };
      break;
    case 'lens':
      next.lens = {
        spread: randRange(0.2, 0.85, 0.02),
        bias: randRange(-0.5, 0.8, 0.05),
        angle: randInt(-180, 180),
        perspective: randRange(0, 0.9, 0.05),
        count: randInt(8, 42),
        dispersion: randRange(0.35, 1, 0.05),
        dispersionShift: randRange(-0.5, 0.5, 0.05),
        dispersionColor: randRange(0, 1, 0.05),
        focusCenter: randRange(0.1, 0.85, 0.05),
        focusEdges: randRange(0.2, 0.95, 0.05),
        swirl: randRange(-0.6, 0.6, 0.05),
        lensBulge: randRange(-0.55, 0.75, 0.05),
        lensCircle: Math.random() < 0.35 ? randRange(0.2, 1, 0.05) : 0,
        noise: randRange(0, 0.25, 0.02),
        grainMixer: randRange(0, 0.25, 0.02),
        grainOverlay: randRange(0, 0.2, 0.02),
      };
      break;
  }

  // Randomize must never alter stretch/scale/offset/fit transform or edge-smoothing padding
  next.transform = { ...current.transform };
  next.edgeSmoothing = { ...current.edgeSmoothing };

  if (!locks.postFx) {
    next.postFx = {
      grainIntensity: randRange(0, 0.22, 0.01),
      grainSize: randRange(1, 2.5, 0.5),
      grainMonochrome: Math.random() < 0.75,
      exposure: randRange(-0.15, 0.2, 0.05),
      brightness: randRange(-0.04, 0.04, 0.01),
      contrast: randRange(0.95, 1.18, 0.01),
      saturation: randRange(0.88, 1.22, 0.01),
      hueShift: Math.random() < 0.3 ? randInt(-35, 35) : 0,
      chromaticAberration: Math.random() < 0.35 ? randRange(0.5, 3.5, 0.5) : 0,
      vignette: Math.random() < 0.4 ? randRange(0.1, 0.4, 0.02) : 0,
      halftoneOverlay: Math.random() < 0.15 ? randRange(0.1, 0.35, 0.02) : 0,
      halftoneScale: randInt(2, 5),
      halftoneColorDark: next.colorBack,
      halftoneColorLight: next.colors[0]?.hex ?? '#F5F0E6',
    };
  }

  if (!RISO_FALLOFFS.includes(next.risograph.falloff)) {
    next.risograph.falloff = 'none';
  }

  return next;
}

export function generateRandomizedConfig(
  current: GradientConfig,
  locks: RandomizeLocks,
): GradientConfig {
  const base = cloneGradientConfig(current);
  const randomizedSurface = generateRandomizedSurface(base, locks);

  return {
    ...randomizedSurface,
    canvasSize: { ...base.canvasSize },
    layers: base.layers,
  };
}
