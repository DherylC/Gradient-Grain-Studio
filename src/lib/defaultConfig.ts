import type {
  CanvasSizePreset,
  ColorStop,
  FlutedEngineParams,
  GradientConfig,
  LayerShaderSurface,
  LensEngineParams,
  LiquidEngineParams,
  NeuroEngineParams,
  PostFxParams,
  RandomizeLocks,
  ShapeKind,
  ShapeLayer,
  SmokeEngineParams,
  SwirlEngineParams,
  TextLayerParams,
  TransformParams,
  WaterEngineParams,
} from '../types/studio.ts';

let stopCounter = 0;
let layerCounter = 0;
let groupCounter = 0;

export function createStopId(): string {
  stopCounter += 1;
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `stop-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `stop-${Date.now().toString(36)}-${stopCounter}`;
}

export function createLayerId(): string {
  layerCounter += 1;
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `layer-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `layer-${Date.now().toString(36)}-${layerCounter}`;
}

export function createGroupId(): string {
  groupCounter += 1;
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `group-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `group-${Date.now().toString(36)}-${groupCounter}`;
}

export function createColorStops(hexes: string[]): ColorStop[] {
  return hexes.map((hex) => ({
    id: createStopId(),
    hex,
    locked: false,
  }));
}

export const DEFAULT_TRANSFORM: TransformParams = {
  stretchX: 1,
  stretchY: 1,
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  rotation: 0,
  fit: 'contain',
};

export const DEFAULT_POST_FX: PostFxParams = {
  grainIntensity: 0,
  grainSize: 1,
  grainMonochrome: true,
  exposure: 0,
  brightness: 0,
  contrast: 1,
  saturation: 1,
  hueShift: 0,
  chromaticAberration: 0,
  vignette: 0,
  halftoneOverlay: 0,
  halftoneScale: 3,
  halftoneColorDark: '#0A0A0B',
  halftoneColorLight: '#F5F0E6',
};

export const DEFAULT_LIQUID: LiquidEngineParams = {
  shape: 'none',
  repetition: 2.2,
  softness: 0.25,
  shiftRed: 0.35,
  shiftBlue: 0.35,
  distortion: 0.14,
  contour: 0.4,
  angle: 70,
  transparentGlass: false,
  plainGlass: false,
  refraction: 0.35,
  backdropBlur: 0,
};

export const DEFAULT_SMOKE: SmokeEngineParams = {
  radius: 0.38,
  thickness: 0.65,
  innerShape: 0.72,
  noiseScale: 2.4,
  noiseIterations: 6,
};

export const DEFAULT_SWIRL: SwirlEngineParams = {
  bandCount: 4,
  twist: 0.28,
  center: 0.2,
  proportion: 0.5,
  softness: 0.45,
  noise: 0.2,
  noiseFrequency: 0.45,
};

export const DEFAULT_NEURO: NeuroEngineParams = {
  brightness: 0.12,
  contrast: 0.35,
};

export const DEFAULT_FLUTED: FlutedEngineParams = {
  shape: 'lines',
  distortionShape: 'prism',
  size: 0.45,
  angle: 0,
  distortion: 0.55,
  shift: 0,
  stretch: 0.15,
  blur: 0.12,
  edges: 0.25,
  shadows: 0.25,
  highlights: 0.15,
  grainMixer: 0.04,
  grainOverlay: 0.04,
};

export const DEFAULT_WATER: WaterEngineParams = {
  highlights: 0.3,
  layering: 0.5,
  edges: 0.65,
  caustic: 0.32,
  waves: 0.35,
  size: 0.85,
};

export const DEFAULT_LENS: LensEngineParams = {
  spread: 0.55,
  bias: 0.5,
  angle: 0,
  perspective: 0.35,
  count: 24,
  dispersion: 0.9,
  dispersionShift: 0,
  dispersionColor: 0.6,
  focusCenter: 0.55,
  focusEdges: 0.65,
  swirl: 0.25,
  lensBulge: 0.35,
  lensCircle: 0,
  noise: 0.05,
  grainMixer: 0.05,
  grainOverlay: 0.05,
};

export const DEFAULT_TEXT_PARAMS: TextLayerParams = {
  content: '',
  fontFamily: 'Unbounded',
  fontSize: 120,
  fontWeight: 800,
  italic: false,
  textAlign: 'left',
  lineHeight: 1.1,
  letterSpacing: -2,
  textTransform: 'none',
  textShape: 'none',
  curveStrength: 0.4,
  overflow: 'bleed',
  listStyle: 'none',
  bulletIcon: '•',
  checkboxShape: 'square',
  checkboxBg: '#00000000',
  checkboxCheckedBg: '#3B82F6',
  checkboxCheckColor: '#FFFFFF',
  checkedLines: [],
};

export const DEFAULT_CONFIG: GradientConfig = {
  engineMode: 'mesh',
  colorBack: '#FFFFFF',
  transparentBg: false,
  colors: createColorStops(['#FFFFFF', '#FFFFFF']),
  contour: {
    shape: 'ripple',
    softness: 0.65,
    intensity: 0.52,
    noise: 0.36,
  },
  warp: {
    shape: 'edge',
    proportion: 0.48,
    softness: 0.85,
    shapeScale: 0.55,
    distortion: 0.28,
    swirl: 0.72,
    swirlIterations: 8,
  },
  mesh: {
    distortion: 0.75,
    swirl: 0.25,
    grainMixer: 0,
    grainOverlay: 0,
  },
  risograph: {
    shape: 'sphere',
    type: '4x4',
    dotSize: 3,
    multiColor: false,
    falloff: 'none',
    falloffStrength: 0.65,
  },
  liquid: { ...DEFAULT_LIQUID },
  smoke: { ...DEFAULT_SMOKE },
  swirl: { ...DEFAULT_SWIRL },
  neuro: { ...DEFAULT_NEURO },
  fluted: { ...DEFAULT_FLUTED },
  water: { ...DEFAULT_WATER },
  lens: { ...DEFAULT_LENS },
  transform: { ...DEFAULT_TRANSFORM },
  motion: {
    isPlaying: false,
    speed: 0.6,
    frame: 1800,
    seed: 14,
  },
  edgeSmoothing: {
    maskType: 'none',
    featherWidth: 0.18,
    featherCurve: 'smoothstep',
    grainyEdge: false,
    grainAmount: 0.45,
    scope: 'background',
  },
  postFx: { ...DEFAULT_POST_FX },
  canvasSize: {
    width: 1920,
    height: 1080,
    aspectLocked: false,
  },
  layers: [],
  groups: [],
};

export const DEFAULT_LOCKS: RandomizeLocks = {
  engineMode: false,
  colors: false,
  transform: false,
  transparentBg: false,
  edgeSmoothing: false,
  postFx: false,
};

export const CANVAS_SIZE_PRESETS: CanvasSizePreset[] = [
  { id: 'hd-16-9', group: 'Display', label: 'Full HD', ratioLabel: '16:9', width: 1920, height: 1080 },
  { id: 'qhd-16-9', group: 'Display', label: 'QHD 2K', ratioLabel: '16:9', width: 2560, height: 1440 },
  { id: 'uhd-4k', group: 'Display', label: '4K UHD', ratioLabel: '16:9', width: 3840, height: 2160 },
  { id: 'ultra-5k', group: 'Display', label: '5K Studio', ratioLabel: '16:9', width: 5120, height: 2880 },
  { id: 'ultrawide-21-9', group: 'Display', label: 'Ultrawide', ratioLabel: '21:9', width: 3440, height: 1440 },
  { id: 'square-1080', group: 'Display', label: 'Square', ratioLabel: '1:1', width: 1080, height: 1080 },
  { id: 'portrait-4-5', group: 'Display', label: 'Social 4:5', ratioLabel: '4:5', width: 1080, height: 1350 },
  { id: 'story-9-16', group: 'Display', label: 'Story / Reel', ratioLabel: '9:16', width: 1080, height: 1920 },
  { id: 'mobile-wallpaper', group: 'Display', label: 'Mobile Screen', ratioLabel: '9:19.5', width: 1290, height: 2796 },
  { id: 'desktop-16-10', group: 'Display', label: 'Desktop 16:10', ratioLabel: '16:10', width: 3456, height: 2234 },
  { id: 'og-card', group: 'Display', label: 'Open Graph', ratioLabel: '1.91:1', width: 1200, height: 630 },
  { id: 'yt-thumb', group: 'Display', label: 'Thumbnail', ratioLabel: '16:9', width: 1280, height: 720 },
  { id: 'a5-300dpi', group: 'Print', label: 'A5 Flyer', ratioLabel: '300 DPI', width: 1748, height: 2480 },
  { id: 'a4-300dpi', group: 'Print', label: 'A4 Sheet', ratioLabel: '300 DPI', width: 2480, height: 3508 },
  { id: 'a3-300dpi', group: 'Print', label: 'A3 Poster', ratioLabel: '300 DPI', width: 3508, height: 4961 },
  { id: 'a2-300dpi', group: 'Print', label: 'A2 Large', ratioLabel: '300 DPI', width: 4961, height: 7016 },
  { id: 'us-letter', group: 'Print', label: 'US Letter', ratioLabel: '8.5×11"', width: 2550, height: 3300 },
  { id: 'us-tabloid', group: 'Print', label: 'Tabloid', ratioLabel: '11×17"', width: 3300, height: 5100 },
  { id: 'poster-18-24', group: 'Print', label: 'Gallery Poster', ratioLabel: '18×24"', width: 5400, height: 7200 },
  { id: 'vinyl-12', group: 'Print', label: 'Vinyl Sleeve', ratioLabel: '12×12"', width: 3600, height: 3600 },
  { id: 'postcard-4-6', group: 'Print', label: 'Postcard', ratioLabel: '4×6"', width: 1200, height: 1800 },
  { id: 'business-card', group: 'Print', label: 'Business Card', ratioLabel: '3.5×2"', width: 1050, height: 600 },
];

export const MAX_COLORS_BY_MODE = {
  contour: 7,
  warp: 10,
  mesh: 10,
  risograph: 6,
  liquid: 4,
  smoke: 10,
  swirl: 10,
  neuro: 3,
  fluted: 6,
  water: 4,
  lens: 6,
} as const;

export function cloneLayerSurface(surface: Partial<LayerShaderSurface>): LayerShaderSurface {
  return {
    engineMode: surface.engineMode ?? DEFAULT_CONFIG.engineMode,
    colorBack: surface.colorBack ?? DEFAULT_CONFIG.colorBack,
    transparentBg: surface.transparentBg ?? DEFAULT_CONFIG.transparentBg,
    colors: Array.isArray(surface.colors) && surface.colors.length >= 2
      ? surface.colors.map((stop) => ({ ...stop }))
      : createColorStops(['#1D4ED8', '#06B6D4', '#F59E0B']),
    contour: { ...DEFAULT_CONFIG.contour, ...(surface.contour ?? {}) },
    warp: { ...DEFAULT_CONFIG.warp, ...(surface.warp ?? {}) },
    mesh: { ...DEFAULT_CONFIG.mesh, ...(surface.mesh ?? {}) },
    risograph: { ...DEFAULT_CONFIG.risograph, ...(surface.risograph ?? {}) },
    liquid: { ...DEFAULT_LIQUID, ...(surface.liquid ?? {}) },
    smoke: { ...DEFAULT_SMOKE, ...(surface.smoke ?? {}) },
    swirl: { ...DEFAULT_SWIRL, ...(surface.swirl ?? {}) },
    neuro: { ...DEFAULT_NEURO, ...(surface.neuro ?? {}) },
    fluted: { ...DEFAULT_FLUTED, ...(surface.fluted ?? {}) },
    water: { ...DEFAULT_WATER, ...(surface.water ?? {}) },
    lens: { ...DEFAULT_LENS, ...(surface.lens ?? {}) },
    transform: { ...DEFAULT_TRANSFORM, ...(surface.transform ?? {}) },
    motion: { ...DEFAULT_CONFIG.motion, ...(surface.motion ?? {}) },
    edgeSmoothing: { ...DEFAULT_CONFIG.edgeSmoothing, ...(surface.edgeSmoothing ?? {}) },
    postFx: { ...DEFAULT_POST_FX, ...(surface.postFx ?? {}) },
  };
}

export function cloneShapeLayer(layer: ShapeLayer): ShapeLayer {
  return {
    ...layer,
    groupId: layer.groupId,
    kind: layer.kind ?? 'shape',
    apexOffset: layer.apexOffset ?? (layer.shape === 'arrow' ? 0.55 : 0.5),
    strokeStyle: layer.strokeStyle ?? 'solid',
    strokeDashLength: layer.strokeDashLength ?? 12,
    strokeDashGap: layer.strokeDashGap ?? 8,
    strokeDashOffset: layer.strokeDashOffset ?? 0,
    strokeCap: layer.strokeCap ?? 'round',
    strokeJoin: layer.strokeJoin ?? 'round',
    compoundSize: layer.compoundSize ? { ...layer.compoundSize } : undefined,
    text: {
      ...DEFAULT_TEXT_PARAMS,
      ...(layer.text ?? {}),
      checkedLines: Array.isArray(layer.text?.checkedLines) ? [...layer.text.checkedLines] : [],
    },
    surface: cloneLayerSurface(layer.surface ?? {}),
    booleanOps: Array.isArray(layer.booleanOps)
      ? layer.booleanOps.map((op) => ({
          ...op,
          text: {
            ...DEFAULT_TEXT_PARAMS,
            ...(op.text ?? {}),
            checkedLines: Array.isArray(op.text?.checkedLines) ? [...op.text.checkedLines] : [],
          },
        }))
      : [],
  };
}

export function cloneGradientConfig(config: GradientConfig): GradientConfig {
  return {
    ...cloneLayerSurface(config),
    canvasSize: { ...DEFAULT_CONFIG.canvasSize, ...(config.canvasSize ?? {}) },
    layers: Array.isArray(config.layers) ? config.layers.map(cloneShapeLayer) : [],
    groups: Array.isArray(config.groups) ? config.groups.map((g) => ({ ...g })) : [],
  };
}

const SHAPE_DEFAULT_NAMES: Record<ShapeKind, string> = {
  rect: 'Rectangle',
  'rounded-rect': 'Rounded Rect',
  ellipse: 'Ellipse',
  triangle: 'Triangle',
  polygon: 'Polygon',
  star: 'Star',
  diamond: 'Diamond',
  ring: 'Ring',
  cross: 'Cross',
  arrow: 'Arrow',
  pill: 'Pill',
  arch: 'Arch',
  blob: 'Organic Blob',
  heart: 'Heart',
  crescent: 'Crescent',
};

function createBaseSurface(): LayerShaderSurface {
  return {
    engineMode: 'mesh',
    colorBack: '#090D16',
    transparentBg: false,
    colors: createColorStops(['#38BDF8', '#818CF8', '#F472B6', '#FDE047']),
    contour: { shape: 'blob', softness: 0.7, intensity: 0.5, noise: 0.35 },
    warp: {
      shape: 'edge',
      proportion: 0.5,
      softness: 0.85,
      shapeScale: 0.6,
      distortion: 0.3,
      swirl: 0.75,
      swirlIterations: 7,
    },
    mesh: { distortion: 0.82, swirl: 0.35, grainMixer: 0.25, grainOverlay: 0.22 },
    risograph: {
      shape: 'sphere',
      type: '4x4',
      dotSize: 3,
      multiColor: true,
      falloff: 'none',
      falloffStrength: 0.5,
    },
    liquid: { ...DEFAULT_LIQUID },
    smoke: { ...DEFAULT_SMOKE },
    swirl: { ...DEFAULT_SWIRL },
    neuro: { ...DEFAULT_NEURO },
    fluted: { ...DEFAULT_FLUTED },
    water: { ...DEFAULT_WATER },
    lens: { ...DEFAULT_LENS },
    transform: { ...DEFAULT_TRANSFORM, fit: 'cover' },
    motion: { isPlaying: false, speed: 0.6, frame: 900, seed: 42 },
    edgeSmoothing: {
      maskType: 'none',
      featherWidth: 0.16,
      featherCurve: 'smoothstep',
      grainyEdge: false,
      grainAmount: 0.4,
      scope: 'background',
    },
    postFx: { ...DEFAULT_POST_FX },
  };
}

function getDefaultInnerRatio(shape: ShapeKind): number {
  switch (shape) {
    case 'ring':
    case 'crescent':
      return 0.55;
    case 'cross':
      return 0.34;
    case 'arrow':
      return 0.42;
    case 'arch':
      return 0.5;
    case 'blob':
      return 0.2;
    default:
      return 0.45;
  }
}

export function createDefaultShapeLayer(
  shape: ShapeKind,
  position: { x: number; y: number },
  canvasSize: { width: number; height: number },
  options?: { sides?: number; width?: number; height?: number; darkCanvas?: boolean },
): ShapeLayer {
  const baseDim = Math.round(Math.min(canvasSize.width, canvasSize.height) * 0.36);
  const clampedDim = Math.max(120, Math.min(900, baseDim));
  const defaultW =
    shape === 'pill' || shape === 'arrow' ? Math.round(clampedDim * 1.45) : clampedDim;
  const defaultH =
    shape === 'pill' || shape === 'arrow' ? Math.round(clampedDim * 0.65) : clampedDim;
  const width = options?.width !== undefined ? Math.max(24, Math.round(options.width)) : defaultW;
  const height = options?.height !== undefined ? Math.max(24, Math.round(options.height)) : defaultH;
  const sides = options?.sides ?? (shape === 'star' ? 5 : shape === 'polygon' ? 6 : shape === 'blob' ? 8 : 3);
  const label =
    shape === 'polygon' && sides === 3
      ? 'Triangle'
      : shape === 'polygon'
        ? `${sides}-Point Polygon`
        : SHAPE_DEFAULT_NAMES[shape];
  const fillHex = options?.darkCanvas ? '#FFFFFF' : '#000000';
  const strokeHex = options?.darkCanvas ? '#000000' : '#FFFFFF';

  return {
    id: createLayerId(),
    kind: 'shape',
    name: label,
    shape,
    visible: true,
    locked: false,
    x: Math.round(position.x),
    y: Math.round(position.y),
    width,
    height,
    rotation: 0,
    opacity: 1,
    blendMode: 'source-over',
    cornerRadius: shape === 'rounded-rect' ? 40 : 0,
    sides,
    innerRadiusRatio: getDefaultInnerRatio(shape),
    apexOffset: shape === 'arrow' ? 0.55 : 0.5,
    strokeColor: strokeHex,
    strokeWidth: 0,
    strokeStyle: 'solid',
    strokeDashLength: 12,
    strokeDashGap: 8,
    strokeDashOffset: 0,
    strokeCap: 'round',
    strokeJoin: 'round',
    fillType: 'solid',
    solidColor: fillHex,
    gradientAngle: 135,
    text: { ...DEFAULT_TEXT_PARAMS },
    surface: createBaseSurface(),
    booleanOps: [],
  };
}

export function createDefaultTextLayer(
  position: { x: number; y: number },
  canvasSize: { width: number; height: number },
  options?: { width?: number; height?: number; darkCanvas?: boolean },
): ShapeLayer {
  const defaultW = Math.max(260, Math.min(1200, Math.round(canvasSize.width * 0.56)));
  const defaultH = Math.max(110, Math.min(420, Math.round(canvasSize.height * 0.22)));
  const boxW = options?.width !== undefined ? Math.max(60, Math.round(options.width)) : defaultW;
  const boxH = options?.height !== undefined ? Math.max(36, Math.round(options.height)) : defaultH;
  const fontSize = Math.max(20, Math.min(220, Math.round(boxH * 0.52)));
  const fillHex = options?.darkCanvas ? '#FFFFFF' : '#000000';
  const strokeHex = options?.darkCanvas ? '#000000' : '#FFFFFF';

  return {
    id: createLayerId(),
    kind: 'text',
    name: 'Text',
    shape: 'rect',
    visible: true,
    locked: false,
    x: Math.round(position.x),
    y: Math.round(position.y),
    width: boxW,
    height: boxH,
    rotation: 0,
    opacity: 1,
    blendMode: 'source-over',
    cornerRadius: 0,
    sides: 4,
    innerRadiusRatio: 0.45,
    apexOffset: 0.5,
    strokeColor: strokeHex,
    strokeWidth: 0,
    strokeStyle: 'solid',
    strokeDashLength: 12,
    strokeDashGap: 8,
    strokeDashOffset: 0,
    strokeCap: 'round',
    strokeJoin: 'round',
    fillType: 'solid',
    solidColor: fillHex,
    gradientAngle: 135,
    text: {
      ...DEFAULT_TEXT_PARAMS,
      fontSize,
    },
    surface: createBaseSurface(),
    booleanOps: [],
  };
}
