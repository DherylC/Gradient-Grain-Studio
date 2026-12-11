import type {
  DitheringShape,
  DitheringType,
  GlassDistortionShape,
  GlassGridShape,
  GrainGradientShape,
  LiquidMetalShape,
  ShaderFit,
  WarpPattern,
} from '@paper-design/shaders';

export const ENGINE_MODES = [
  'contour',
  'warp',
  'mesh',
  'risograph',
  'liquid',
  'smoke',
  'swirl',
  'neuro',
  'fluted',
  'water',
  'lens',
] as const;
export type EngineMode = (typeof ENGINE_MODES)[number];

export const EDGE_MASK_TYPES = ['none', 'box', 'radial', 'linear-vertical'] as const;
export type EdgeMaskType = (typeof EDGE_MASK_TYPES)[number];

export const FEATHER_CURVES = ['linear', 'smoothstep', 'exponential'] as const;
export type FeatherCurve = (typeof FEATHER_CURVES)[number];

export const RISO_FALLOFFS = ['none', 'radial', 'linear'] as const;
export type RisoFalloff = (typeof RISO_FALLOFFS)[number];

export const EXPORT_FORMATS = ['png', 'webp', 'jpeg'] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export const LOCK_CATEGORIES = [
  'engineMode',
  'colors',
  'transform',
  'transparentBg',
  'edgeSmoothing',
  'postFx',
] as const;
export type LockCategory = (typeof LOCK_CATEGORIES)[number];

export const PALETTE_CATEGORIES = [
  'Topographic Neon',
  'Chrome Iridescent',
  'Risograph Ink',
  'Brutalist Mono',
  'Thermal Camera',
  'Pastel Aura',
  'Dark Minimal',
  'Editorial Print',
  'Bauhaus & Swiss',
  'Botanical & Earth',
  'Analog Film',
  'Cyber & Synth',
] as const;
export type PaletteCategory = (typeof PALETTE_CATEGORIES)[number];

export const SHAPE_KINDS = [
  'rect',
  'rounded-rect',
  'ellipse',
  'triangle',
  'polygon',
  'star',
  'diamond',
  'ring',
  'cross',
  'arrow',
  'pill',
  'arch',
  'blob',
  'heart',
  'crescent',
] as const;
export type ShapeKind = (typeof SHAPE_KINDS)[number];

export const STROKE_STYLES = ['solid', 'dashed', 'dotted'] as const;
export type StrokeStyle = (typeof STROKE_STYLES)[number];

export const STROKE_CAPS = ['butt', 'round', 'square'] as const;
export type StrokeCap = (typeof STROKE_CAPS)[number];

export const STROKE_JOINS = ['miter', 'round', 'bevel'] as const;
export type StrokeJoin = (typeof STROKE_JOINS)[number];

export const EDGE_SMOOTHING_SCOPES = ['background', 'all'] as const;
export type EdgeSmoothingScope = (typeof EDGE_SMOOTHING_SCOPES)[number];

export const LAYER_KINDS = ['shape', 'text'] as const;
export type LayerKind = (typeof LAYER_KINDS)[number];

export const BOOLEAN_OPS = ['subtract', 'intersect', 'union', 'exclude'] as const;
export type BooleanOp = (typeof BOOLEAN_OPS)[number];

export interface BooleanOperand {
  op: BooleanOp;
  kind: LayerKind;
  shape: ShapeKind;
  relX: number;
  relY: number;
  width: number;
  height: number;
  rotation: number;
  cornerRadius: number;
  sides: number;
  innerRadiusRatio: number;
  apexOffset?: number;
  isBase?: boolean;
  text: TextLayerParams;
}

export const TEXT_ALIGNMENTS = ['left', 'center', 'right', 'justify', 'justify-all'] as const;
export type TextAlignMode = (typeof TEXT_ALIGNMENTS)[number];

export const TEXT_OVERFLOWS = ['bleed', 'clip'] as const;
export type TextOverflowMode = (typeof TEXT_OVERFLOWS)[number];

export const TEXT_TRANSFORMS = ['none', 'uppercase', 'lowercase', 'capitalize'] as const;
export type TextTransformMode = (typeof TEXT_TRANSFORMS)[number];

export const TEXT_SHAPES = ['none', 'arc-up', 'arc-down', 'wave'] as const;
export type TextShapeMode = (typeof TEXT_SHAPES)[number];

export const TEXT_LIST_STYLES = ['none', 'ordered', 'unordered', 'checkbox'] as const;
export type TextListStyle = (typeof TEXT_LIST_STYLES)[number];

export const TEXT_CHECKBOX_SHAPES = ['square', 'circle'] as const;
export type TextCheckboxShape = (typeof TEXT_CHECKBOX_SHAPES)[number];

export const LAYER_FILL_TYPES = [
  'shader',
  'linear-gradient',
  'radial-gradient',
  'solid',
] as const;
export type LayerFillType = (typeof LAYER_FILL_TYPES)[number];

export const LAYER_BLEND_MODES = [
  'source-over',
  'multiply',
  'screen',
  'overlay',
  'soft-light',
  'difference',
  'color-dodge',
  'darken',
  'lighten',
] as const;
export type LayerBlendMode = (typeof LAYER_BLEND_MODES)[number];

export type CanvasSizeGroup = 'Display' | 'Print';

export interface ColorStop {
  id: string;
  hex: string;
  locked: boolean;
}

export interface ContourParams {
  shape: GrainGradientShape;
  softness: number;
  intensity: number;
  noise: number;
}

export interface WarpEngineParams {
  shape: WarpPattern;
  proportion: number;
  softness: number;
  shapeScale: number;
  distortion: number;
  swirl: number;
  swirlIterations: number;
}

export interface MeshEngineParams {
  distortion: number;
  swirl: number;
  grainMixer: number;
  grainOverlay: number;
}

export interface RisographParams {
  shape: DitheringShape;
  type: DitheringType;
  dotSize: number;
  multiColor: boolean;
  falloff: RisoFalloff;
  falloffStrength: number;
}

export interface LiquidEngineParams {
  shape: LiquidMetalShape;
  repetition: number;
  softness: number;
  shiftRed: number;
  shiftBlue: number;
  distortion: number;
  contour: number;
  angle: number;
  transparentGlass: boolean;
  plainGlass: boolean;
  refraction: number;
  backdropBlur: number;
}

export interface SmokeEngineParams {
  radius: number;
  thickness: number;
  innerShape: number;
  noiseScale: number;
  noiseIterations: number;
}

export interface SwirlEngineParams {
  bandCount: number;
  twist: number;
  center: number;
  proportion: number;
  softness: number;
  noise: number;
  noiseFrequency: number;
}

export interface NeuroEngineParams {
  brightness: number;
  contrast: number;
}

export interface FlutedEngineParams {
  shape: GlassGridShape;
  distortionShape: GlassDistortionShape;
  size: number;
  angle: number;
  distortion: number;
  shift: number;
  stretch: number;
  blur: number;
  edges: number;
  shadows: number;
  highlights: number;
  grainMixer: number;
  grainOverlay: number;
}

export interface WaterEngineParams {
  highlights: number;
  layering: number;
  edges: number;
  caustic: number;
  waves: number;
  size: number;
}

export interface LensEngineParams {
  spread: number;
  bias: number;
  angle: number;
  perspective: number;
  count: number;
  dispersion: number;
  dispersionShift: number;
  dispersionColor: number;
  focusCenter: number;
  focusEdges: number;
  swirl: number;
  lensBulge: number;
  lensCircle: number;
  noise: number;
  grainMixer: number;
  grainOverlay: number;
}

export interface TransformParams {
  stretchX: number;
  stretchY: number;
  scale: number;
  offsetX: number;
  offsetY: number;
  rotation: number;
  fit: ShaderFit;
}

export interface MotionParams {
  isPlaying: boolean;
  speed: number;
  frame: number;
  seed: number;
}

export interface EdgeSmoothingParams {
  maskType: EdgeMaskType;
  featherWidth: number;
  featherCurve: FeatherCurve;
  grainyEdge: boolean;
  grainAmount: number;
  scope: EdgeSmoothingScope;
}

export interface PostFxParams {
  grainIntensity: number;
  grainSize: number;
  grainMonochrome: boolean;
  exposure: number;
  brightness: number;
  contrast: number;
  saturation: number;
  hueShift: number;
  chromaticAberration: number;
  vignette: number;
  halftoneOverlay: number;
  halftoneScale: number;
  halftoneColorDark: string;
  halftoneColorLight: string;
}

export interface CanvasSizeParams {
  width: number;
  height: number;
  aspectLocked: boolean;
}

export interface LayerShaderSurface {
  engineMode: EngineMode;
  colorBack: string;
  transparentBg: boolean;
  colors: ColorStop[];
  contour: ContourParams;
  warp: WarpEngineParams;
  mesh: MeshEngineParams;
  risograph: RisographParams;
  liquid: LiquidEngineParams;
  smoke: SmokeEngineParams;
  swirl: SwirlEngineParams;
  neuro: NeuroEngineParams;
  fluted: FlutedEngineParams;
  water: WaterEngineParams;
  lens: LensEngineParams;
  transform: TransformParams;
  motion: MotionParams;
  edgeSmoothing: EdgeSmoothingParams;
  postFx: PostFxParams;
}

export interface TextLayerParams {
  content: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  italic: boolean;
  textAlign: TextAlignMode;
  lineHeight: number;
  letterSpacing: number;
  textTransform: TextTransformMode;
  textShape: TextShapeMode;
  curveStrength: number;
  overflow: TextOverflowMode;
  listStyle: TextListStyle;
  bulletIcon: string;
  checkboxShape: TextCheckboxShape;
  checkboxBg: string;
  checkboxCheckedBg: string;
  checkboxCheckColor: string;
  checkedLines: number[];
}

export interface LayerGroup {
  id: string;
  name: string;
  collapsed?: boolean;
}

export interface ShapeLayer {
  id: string;
  groupId?: string;
  kind: LayerKind;
  name: string;
  shape: ShapeKind;
  visible: boolean;
  locked: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  blendMode: LayerBlendMode;
  cornerRadius: number;
  sides: number;
  innerRadiusRatio: number;
  apexOffset: number;
  strokeColor: string;
  strokeWidth: number;
  strokeStyle: StrokeStyle;
  strokeDashLength: number;
  strokeDashGap: number;
  strokeDashOffset: number;
  strokeCap: StrokeCap;
  strokeJoin: StrokeJoin;
  fillType: LayerFillType;
  solidColor: string;
  gradientAngle: number;
  text: TextLayerParams;
  surface: LayerShaderSurface;
  booleanOps?: BooleanOperand[];
  compoundSize?: { width: number; height: number };
}

export interface GradientConfig extends LayerShaderSurface {
  canvasSize: CanvasSizeParams;
  layers: ShapeLayer[];
  groups?: LayerGroup[];
}

export type RandomizeLocks = Record<LockCategory, boolean>;

export interface SavedProject {
  id: string;
  name: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
  config: GradientConfig;
  thumbnail: string;
}

export interface CustomPalette {
  id: string;
  name: string;
  category: PaletteCategory;
  colorBack: string;
  colors: string[];
  createdAt: number;
}

export interface CuratedPalette {
  id: string;
  name: string;
  category: PaletteCategory;
  tags: string[];
  colorBack: string;
  colors: string[];
}

export interface StylePreset {
  id: string;
  name: string;
  engineMode: EngineMode;
  tags: string[];
  patch: Partial<GradientConfig>;
}

export interface BackupPayload {
  schemaVersion: 1;
  app: 'ChromaGrain Studio';
  exportedAt: string;
  projects: SavedProject[];
  customPalettes: CustomPalette[];
}

export interface CanvasSizePreset {
  id: string;
  group: CanvasSizeGroup;
  label: string;
  ratioLabel: string;
  width: number;
  height: number;
}
