import { studioDb } from './studioDb.ts';
import {
  BOOLEAN_OPS,
  EDGE_SMOOTHING_SCOPES,
  ENGINE_MODES,
  LAYER_BLEND_MODES,
  LAYER_FILL_TYPES,
  LAYER_KINDS,
  PALETTE_CATEGORIES,
  SHAPE_KINDS,
  STROKE_CAPS,
  STROKE_JOINS,
  STROKE_STYLES,
  TEXT_ALIGNMENTS,
  TEXT_CHECKBOX_SHAPES,
  TEXT_LIST_STYLES,
  TEXT_OVERFLOWS,
  TEXT_SHAPES,
  TEXT_TRANSFORMS,
  type BackupPayload,
  type BooleanOperand,
  type CustomPalette,
  type GradientConfig,
  type LayerGroup,
  type LayerShaderSurface,
  type PaletteCategory,
  type SavedProject,
  type ShapeLayer,
  type TextLayerParams,
} from '../types/studio.ts';
import {
  DEFAULT_CONFIG,
  DEFAULT_TEXT_PARAMS,
  cloneGradientConfig,
  createDefaultShapeLayer,
  createLayerId,
  createStopId,
} from '../lib/defaultConfig.ts';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function isBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function isString(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function normalizeSurface(raw: Record<string, unknown>, base: LayerShaderSurface): LayerShaderSurface {
  const out: LayerShaderSurface = {
    engineMode: base.engineMode,
    colorBack: isString(raw.colorBack, base.colorBack),
    transparentBg: isBoolean(raw.transparentBg, base.transparentBg),
    colors: base.colors.map((c) => ({ ...c })),
    contour: { ...base.contour },
    warp: { ...base.warp },
    mesh: { ...base.mesh },
    risograph: { ...base.risograph },
    liquid: { ...base.liquid },
    smoke: { ...base.smoke },
    swirl: { ...base.swirl },
    neuro: { ...base.neuro },
    fluted: { ...base.fluted },
    water: { ...base.water },
    lens: { ...base.lens },
    transform: { ...base.transform },
    motion: { ...base.motion },
    edgeSmoothing: { ...base.edgeSmoothing },
    postFx: { ...base.postFx },
  };

  if (typeof raw.engineMode === 'string' && ENGINE_MODES.some((m) => m === raw.engineMode)) {
    out.engineMode = raw.engineMode as LayerShaderSurface['engineMode']; // Validated against ENGINE_MODES
  }

  if (Array.isArray(raw.colors)) {
    const parsedStops = raw.colors
      .map((item) => {
        if (!isRecord(item) || typeof item.hex !== 'string') return null;
        return {
          id: isString(item.id, createStopId()),
          hex: item.hex,
          locked: isBoolean(item.locked, false),
        };
      })
      .filter((s): s is NonNullable<typeof s> => s !== null);
    if (parsedStops.length >= 2) {
      out.colors = parsedStops;
    }
  }

  if (isRecord(raw.contour)) {
    out.contour.softness = isNumber(raw.contour.softness, out.contour.softness);
    out.contour.intensity = isNumber(raw.contour.intensity, out.contour.intensity);
    out.contour.noise = isNumber(raw.contour.noise, out.contour.noise);
    if (typeof raw.contour.shape === 'string') {
      out.contour.shape = raw.contour.shape as LayerShaderSurface['contour']['shape']; // Preserved contour shape
    }
  }

  if (isRecord(raw.warp)) {
    out.warp.proportion = isNumber(raw.warp.proportion, out.warp.proportion);
    out.warp.softness = isNumber(raw.warp.softness, out.warp.softness);
    out.warp.shapeScale = isNumber(raw.warp.shapeScale, out.warp.shapeScale);
    out.warp.distortion = isNumber(raw.warp.distortion, out.warp.distortion);
    out.warp.swirl = isNumber(raw.warp.swirl, out.warp.swirl);
    out.warp.swirlIterations = isNumber(raw.warp.swirlIterations, out.warp.swirlIterations);
    if (typeof raw.warp.shape === 'string') {
      out.warp.shape = raw.warp.shape as LayerShaderSurface['warp']['shape']; // Preserved warp pattern
    }
  }

  if (isRecord(raw.mesh)) {
    out.mesh.distortion = isNumber(raw.mesh.distortion, out.mesh.distortion);
    out.mesh.swirl = isNumber(raw.mesh.swirl, out.mesh.swirl);
    out.mesh.grainMixer = isNumber(raw.mesh.grainMixer, out.mesh.grainMixer);
    out.mesh.grainOverlay = isNumber(raw.mesh.grainOverlay, out.mesh.grainOverlay);
  }

  if (isRecord(raw.risograph)) {
    out.risograph.dotSize = isNumber(raw.risograph.dotSize, out.risograph.dotSize);
    out.risograph.multiColor = isBoolean(raw.risograph.multiColor, out.risograph.multiColor);
    out.risograph.falloffStrength = isNumber(
      raw.risograph.falloffStrength,
      out.risograph.falloffStrength,
    );
    if (typeof raw.risograph.shape === 'string') {
      out.risograph.shape = raw.risograph.shape as LayerShaderSurface['risograph']['shape']; // Preserved dither shape
    }
    if (typeof raw.risograph.type === 'string') {
      out.risograph.type = raw.risograph.type as LayerShaderSurface['risograph']['type']; // Preserved dither matrix
    }
    if (typeof raw.risograph.falloff === 'string') {
      out.risograph.falloff = raw.risograph.falloff as LayerShaderSurface['risograph']['falloff']; // Preserved falloff
    }
  }

  if (isRecord(raw.liquid)) {
    out.liquid.repetition = isNumber(raw.liquid.repetition, out.liquid.repetition);
    out.liquid.softness = isNumber(raw.liquid.softness, out.liquid.softness);
    out.liquid.shiftRed = isNumber(raw.liquid.shiftRed, out.liquid.shiftRed);
    out.liquid.shiftBlue = isNumber(raw.liquid.shiftBlue, out.liquid.shiftBlue);
    out.liquid.distortion = isNumber(raw.liquid.distortion, out.liquid.distortion);
    out.liquid.contour = isNumber(raw.liquid.contour, out.liquid.contour);
    out.liquid.angle = isNumber(raw.liquid.angle, out.liquid.angle);
    out.liquid.transparentGlass = isBoolean(raw.liquid.transparentGlass, out.liquid.transparentGlass);
    out.liquid.plainGlass = isBoolean(raw.liquid.plainGlass, out.liquid.plainGlass);
    out.liquid.refraction = isNumber(raw.liquid.refraction, out.liquid.refraction);
    out.liquid.backdropBlur = isNumber(raw.liquid.backdropBlur, out.liquid.backdropBlur);
    if (typeof raw.liquid.shape === 'string') {
      out.liquid.shape = raw.liquid.shape as LayerShaderSurface['liquid']['shape']; // Preserved liquid shape
    }
  }

  if (isRecord(raw.smoke)) {
    out.smoke.radius = isNumber(raw.smoke.radius, out.smoke.radius);
    out.smoke.thickness = isNumber(raw.smoke.thickness, out.smoke.thickness);
    out.smoke.innerShape = isNumber(raw.smoke.innerShape, out.smoke.innerShape);
    out.smoke.noiseScale = isNumber(raw.smoke.noiseScale, out.smoke.noiseScale);
    out.smoke.noiseIterations = isNumber(raw.smoke.noiseIterations, out.smoke.noiseIterations);
  }

  if (isRecord(raw.swirl)) {
    out.swirl.bandCount = isNumber(raw.swirl.bandCount, out.swirl.bandCount);
    out.swirl.twist = isNumber(raw.swirl.twist, out.swirl.twist);
    out.swirl.center = isNumber(raw.swirl.center, out.swirl.center);
    out.swirl.proportion = isNumber(raw.swirl.proportion, out.swirl.proportion);
    out.swirl.softness = isNumber(raw.swirl.softness, out.swirl.softness);
    out.swirl.noise = isNumber(raw.swirl.noise, out.swirl.noise);
    out.swirl.noiseFrequency = isNumber(raw.swirl.noiseFrequency, out.swirl.noiseFrequency);
  }

  if (isRecord(raw.neuro)) {
    out.neuro.brightness = isNumber(raw.neuro.brightness, out.neuro.brightness);
    out.neuro.contrast = isNumber(raw.neuro.contrast, out.neuro.contrast);
  }

  if (isRecord(raw.fluted)) {
    out.fluted.size = isNumber(raw.fluted.size, out.fluted.size);
    out.fluted.angle = isNumber(raw.fluted.angle, out.fluted.angle);
    out.fluted.distortion = isNumber(raw.fluted.distortion, out.fluted.distortion);
    out.fluted.shift = isNumber(raw.fluted.shift, out.fluted.shift);
    out.fluted.stretch = isNumber(raw.fluted.stretch, out.fluted.stretch);
    out.fluted.blur = isNumber(raw.fluted.blur, out.fluted.blur);
    out.fluted.edges = isNumber(raw.fluted.edges, out.fluted.edges);
    out.fluted.shadows = isNumber(raw.fluted.shadows, out.fluted.shadows);
    out.fluted.highlights = isNumber(raw.fluted.highlights, out.fluted.highlights);
    out.fluted.grainMixer = isNumber(raw.fluted.grainMixer, out.fluted.grainMixer);
    out.fluted.grainOverlay = isNumber(raw.fluted.grainOverlay, out.fluted.grainOverlay);
    if (typeof raw.fluted.shape === 'string') {
      out.fluted.shape = raw.fluted.shape as LayerShaderSurface['fluted']['shape']; // Preserved grid shape
    }
    if (typeof raw.fluted.distortionShape === 'string') {
      out.fluted.distortionShape = raw.fluted
        .distortionShape as LayerShaderSurface['fluted']['distortionShape']; // Preserved lens profile
    }
  }

  if (isRecord(raw.water)) {
    out.water.highlights = isNumber(raw.water.highlights, out.water.highlights);
    out.water.layering = isNumber(raw.water.layering, out.water.layering);
    out.water.edges = isNumber(raw.water.edges, out.water.edges);
    out.water.caustic = isNumber(raw.water.caustic, out.water.caustic);
    out.water.waves = isNumber(raw.water.waves, out.water.waves);
    out.water.size = isNumber(raw.water.size, out.water.size);
  }

  if (isRecord(raw.lens)) {
    out.lens.spread = isNumber(raw.lens.spread, out.lens.spread);
    out.lens.bias = isNumber(raw.lens.bias, out.lens.bias);
    out.lens.angle = isNumber(raw.lens.angle, out.lens.angle);
    out.lens.perspective = isNumber(raw.lens.perspective, out.lens.perspective);
    out.lens.count = isNumber(raw.lens.count, out.lens.count);
    out.lens.dispersion = isNumber(raw.lens.dispersion, out.lens.dispersion);
    out.lens.dispersionShift = isNumber(raw.lens.dispersionShift, out.lens.dispersionShift);
    out.lens.dispersionColor = isNumber(raw.lens.dispersionColor, out.lens.dispersionColor);
    out.lens.focusCenter = isNumber(raw.lens.focusCenter, out.lens.focusCenter);
    out.lens.focusEdges = isNumber(raw.lens.focusEdges, out.lens.focusEdges);
    out.lens.swirl = isNumber(raw.lens.swirl, out.lens.swirl);
    out.lens.lensBulge = isNumber(raw.lens.lensBulge, out.lens.lensBulge);
    out.lens.lensCircle = isNumber(raw.lens.lensCircle, out.lens.lensCircle);
    out.lens.noise = isNumber(raw.lens.noise, out.lens.noise);
    out.lens.grainMixer = isNumber(raw.lens.grainMixer, out.lens.grainMixer);
    out.lens.grainOverlay = isNumber(raw.lens.grainOverlay, out.lens.grainOverlay);
  }

  if (isRecord(raw.transform)) {
    out.transform.stretchX = isNumber(raw.transform.stretchX, out.transform.stretchX);
    out.transform.stretchY = isNumber(raw.transform.stretchY, out.transform.stretchY);
    out.transform.scale = isNumber(raw.transform.scale, out.transform.scale);
    out.transform.offsetX = isNumber(raw.transform.offsetX, out.transform.offsetX);
    out.transform.offsetY = isNumber(raw.transform.offsetY, out.transform.offsetY);
    out.transform.rotation = isNumber(raw.transform.rotation, out.transform.rotation);
    if (typeof raw.transform.fit === 'string') {
      out.transform.fit = raw.transform.fit as LayerShaderSurface['transform']['fit']; // Preserved fit mode
    }
  }

  if (isRecord(raw.motion)) {
    out.motion.isPlaying = isBoolean(raw.motion.isPlaying, out.motion.isPlaying);
    out.motion.speed = isNumber(raw.motion.speed, out.motion.speed);
    out.motion.frame = isNumber(raw.motion.frame, out.motion.frame);
    out.motion.seed = isNumber(raw.motion.seed, out.motion.seed);
  }

  if (isRecord(raw.edgeSmoothing)) {
    out.edgeSmoothing.featherWidth = isNumber(
      raw.edgeSmoothing.featherWidth,
      out.edgeSmoothing.featherWidth,
    );
    out.edgeSmoothing.grainyEdge = isBoolean(
      raw.edgeSmoothing.grainyEdge,
      out.edgeSmoothing.grainyEdge,
    );
    out.edgeSmoothing.grainAmount = isNumber(
      raw.edgeSmoothing.grainAmount,
      out.edgeSmoothing.grainAmount,
    );
    if (typeof raw.edgeSmoothing.maskType === 'string') {
      out.edgeSmoothing.maskType = raw.edgeSmoothing
        .maskType as LayerShaderSurface['edgeSmoothing']['maskType']; // Preserved mask type
    }
    if (typeof raw.edgeSmoothing.featherCurve === 'string') {
      out.edgeSmoothing.featherCurve = raw.edgeSmoothing
        .featherCurve as LayerShaderSurface['edgeSmoothing']['featherCurve']; // Preserved feather curve
    }
    if (
      typeof raw.edgeSmoothing.scope === 'string' &&
      EDGE_SMOOTHING_SCOPES.some((s) => s === raw.edgeSmoothing.scope)
    ) {
      out.edgeSmoothing.scope = raw.edgeSmoothing
        .scope as LayerShaderSurface['edgeSmoothing']['scope']; // Validated against EDGE_SMOOTHING_SCOPES
    }
  }

  if (isRecord(raw.postFx)) {
    out.postFx.grainIntensity = isNumber(raw.postFx.grainIntensity, out.postFx.grainIntensity);
    out.postFx.grainSize = isNumber(raw.postFx.grainSize, out.postFx.grainSize);
    out.postFx.grainMonochrome = isBoolean(
      raw.postFx.grainMonochrome,
      out.postFx.grainMonochrome,
    );
    out.postFx.exposure = isNumber(raw.postFx.exposure, out.postFx.exposure);
    out.postFx.brightness = isNumber(raw.postFx.brightness, out.postFx.brightness);
    out.postFx.contrast = isNumber(raw.postFx.contrast, out.postFx.contrast);
    out.postFx.saturation = isNumber(raw.postFx.saturation, out.postFx.saturation);
    out.postFx.hueShift = isNumber(raw.postFx.hueShift, out.postFx.hueShift);
    out.postFx.chromaticAberration = isNumber(
      raw.postFx.chromaticAberration,
      out.postFx.chromaticAberration,
    );
    out.postFx.vignette = isNumber(raw.postFx.vignette, out.postFx.vignette);
    out.postFx.halftoneOverlay = isNumber(raw.postFx.halftoneOverlay, out.postFx.halftoneOverlay);
    out.postFx.halftoneScale = isNumber(raw.postFx.halftoneScale, out.postFx.halftoneScale);
    out.postFx.halftoneColorDark = isString(
      raw.postFx.halftoneColorDark,
      out.postFx.halftoneColorDark,
    );
    out.postFx.halftoneColorLight = isString(
      raw.postFx.halftoneColorLight,
      out.postFx.halftoneColorLight,
    );
  }

  return out;
}

function normalizeTextParams(raw: unknown): TextLayerParams {
  const text = { ...DEFAULT_TEXT_PARAMS };
  if (!isRecord(raw)) return text;
  text.content = isString(raw.content, text.content);
  text.fontFamily = isString(raw.fontFamily, text.fontFamily);
  text.fontSize = Math.max(8, isNumber(raw.fontSize, text.fontSize));
  text.fontWeight = Math.max(100, Math.min(900, isNumber(raw.fontWeight, text.fontWeight)));
  text.italic = isBoolean(raw.italic, text.italic);
  text.lineHeight = Math.max(0.6, Math.min(3, isNumber(raw.lineHeight, text.lineHeight)));
  text.letterSpacing = isNumber(raw.letterSpacing, text.letterSpacing);
  text.curveStrength = isNumber(raw.curveStrength, text.curveStrength);
  if (typeof raw.textAlign === 'string' && TEXT_ALIGNMENTS.some((a) => a === raw.textAlign)) {
    text.textAlign = raw.textAlign as TextLayerParams['textAlign']; // Validated alignment
  }
  if (typeof raw.textTransform === 'string' && TEXT_TRANSFORMS.some((t) => t === raw.textTransform)) {
    text.textTransform = raw.textTransform as TextLayerParams['textTransform']; // Validated transform
  }
  if (typeof raw.textShape === 'string' && TEXT_SHAPES.some((s) => s === raw.textShape)) {
    text.textShape = raw.textShape as TextLayerParams['textShape']; // Validated text shape
  }
  if (typeof raw.overflow === 'string' && TEXT_OVERFLOWS.some((o) => o === raw.overflow)) {
    text.overflow = raw.overflow as TextLayerParams['overflow']; // Validated text overflow
  }
  if (typeof raw.listStyle === 'string' && TEXT_LIST_STYLES.some((s) => s === raw.listStyle)) {
    text.listStyle = raw.listStyle as TextLayerParams['listStyle']; // Validated list style
  }
  text.bulletIcon = isString(raw.bulletIcon, text.bulletIcon) || '•';
  if (
    typeof raw.checkboxShape === 'string' &&
    TEXT_CHECKBOX_SHAPES.some((s) => s === raw.checkboxShape)
  ) {
    text.checkboxShape = raw.checkboxShape as TextLayerParams['checkboxShape']; // Validated checkbox shape
  }
  text.checkboxBg = isString(raw.checkboxBg, text.checkboxBg);
  text.checkboxCheckedBg = isString(raw.checkboxCheckedBg, text.checkboxCheckedBg);
  text.checkboxCheckColor = isString(raw.checkboxCheckColor, text.checkboxCheckColor);
  if (Array.isArray(raw.checkedLines)) {
    text.checkedLines = raw.checkedLines.filter(
      (n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0,
    );
  }
  return text;
}

function normalizeBooleanOperand(raw: unknown): BooleanOperand | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.op !== 'string' || !BOOLEAN_OPS.some((b) => b === raw.op)) return null;
  const shapeVal =
    typeof raw.shape === 'string' && SHAPE_KINDS.some((s) => s === raw.shape)
      ? (raw.shape as BooleanOperand['shape']) // Validated against SHAPE_KINDS
      : 'rect';
  const kindVal =
    typeof raw.kind === 'string' && LAYER_KINDS.some((k) => k === raw.kind)
      ? (raw.kind as BooleanOperand['kind']) // Validated against LAYER_KINDS
      : 'shape';
  return {
    op: raw.op as BooleanOperand['op'], // Validated against BOOLEAN_OPS
    kind: kindVal,
    shape: shapeVal,
    relX: isNumber(raw.relX, 0),
    relY: isNumber(raw.relY, 0),
    width: Math.max(8, isNumber(raw.width, 100)),
    height: Math.max(8, isNumber(raw.height, 100)),
    rotation: isNumber(raw.rotation, 0),
    cornerRadius: Math.max(0, isNumber(raw.cornerRadius, 0)),
    sides: Math.max(3, Math.min(16, Math.round(isNumber(raw.sides, 3)))),
    innerRadiusRatio: Math.max(0.05, Math.min(1, isNumber(raw.innerRadiusRatio, 0.45))),
    apexOffset:
      typeof raw.apexOffset === 'number' && Number.isFinite(raw.apexOffset)
        ? Math.max(0.05, Math.min(0.95, raw.apexOffset))
        : undefined,
    isBase: typeof raw.isBase === 'boolean' ? raw.isBase : undefined,
    text: normalizeTextParams(raw.text),
  };
}

function normalizeLayer(
  raw: unknown,
  canvasSize: { width: number; height: number },
): ShapeLayer | null {
  if (!isRecord(raw)) return null;
  const shapeVal =
    typeof raw.shape === 'string' && SHAPE_KINDS.some((s) => s === raw.shape)
      ? (raw.shape as ShapeLayer['shape']) // Validated against SHAPE_KINDS
      : 'rect';

  const fallback = createDefaultShapeLayer(
    shapeVal,
    { x: canvasSize.width * 0.5, y: canvasSize.height * 0.5 },
    canvasSize,
  );

  const fillType =
    typeof raw.fillType === 'string' && LAYER_FILL_TYPES.some((f) => f === raw.fillType)
      ? (raw.fillType as ShapeLayer['fillType']) // Validated against LAYER_FILL_TYPES
      : fallback.fillType;

  const blendMode =
    typeof raw.blendMode === 'string' && LAYER_BLEND_MODES.some((b) => b === raw.blendMode)
      ? (raw.blendMode as ShapeLayer['blendMode']) // Validated against LAYER_BLEND_MODES
      : fallback.blendMode;

  const surface = isRecord(raw.surface)
    ? normalizeSurface(raw.surface, fallback.surface)
    : fallback.surface;

  const kind =
    typeof raw.kind === 'string' && LAYER_KINDS.some((k) => k === raw.kind)
      ? (raw.kind as ShapeLayer['kind']) // Validated against LAYER_KINDS
      : 'shape';

  const text = normalizeTextParams(raw.text);
  const booleanOps: BooleanOperand[] = [];
  if (Array.isArray(raw.booleanOps)) {
    for (const opRaw of raw.booleanOps) {
      const parsedOp = normalizeBooleanOperand(opRaw);
      if (parsedOp) booleanOps.push(parsedOp);
    }
  }

  const strokeStyle =
    typeof raw.strokeStyle === 'string' && STROKE_STYLES.some((s) => s === raw.strokeStyle)
      ? (raw.strokeStyle as ShapeLayer['strokeStyle']) // Validated against STROKE_STYLES
      : fallback.strokeStyle;

  const strokeCap =
    typeof raw.strokeCap === 'string' && STROKE_CAPS.some((c) => c === raw.strokeCap)
      ? (raw.strokeCap as ShapeLayer['strokeCap']) // Validated against STROKE_CAPS
      : fallback.strokeCap;

  const strokeJoin =
    typeof raw.strokeJoin === 'string' && STROKE_JOINS.some((j) => j === raw.strokeJoin)
      ? (raw.strokeJoin as ShapeLayer['strokeJoin']) // Validated against STROKE_JOINS
      : fallback.strokeJoin;

  const compoundSize =
    isRecord(raw.compoundSize) &&
    typeof raw.compoundSize.width === 'number' &&
    typeof raw.compoundSize.height === 'number'
      ? {
          width: Math.max(16, raw.compoundSize.width),
          height: Math.max(16, raw.compoundSize.height),
        }
      : undefined;

  return {
    id: isString(raw.id, createLayerId()),
    groupId: typeof raw.groupId === 'string' && raw.groupId.length > 0 ? raw.groupId : undefined,
    kind,
    name: isString(raw.name, fallback.name),
    shape: shapeVal,
    visible: isBoolean(raw.visible, true),
    locked: isBoolean(raw.locked, false),
    x: isNumber(raw.x, fallback.x),
    y: isNumber(raw.y, fallback.y),
    width: Math.max(16, isNumber(raw.width, fallback.width)),
    height: Math.max(16, isNumber(raw.height, fallback.height)),
    rotation: isNumber(raw.rotation, 0),
    opacity: Math.max(0, Math.min(1, isNumber(raw.opacity, 1))),
    blendMode,
    cornerRadius: Math.max(0, isNumber(raw.cornerRadius, fallback.cornerRadius)),
    sides: Math.max(3, Math.min(16, Math.round(isNumber(raw.sides, fallback.sides)))),
    innerRadiusRatio: Math.max(0.05, Math.min(1, isNumber(raw.innerRadiusRatio, fallback.innerRadiusRatio))),
    apexOffset: Math.max(0.05, Math.min(0.95, isNumber(raw.apexOffset, fallback.apexOffset))),
    strokeColor: isString(raw.strokeColor, '#FFFFFF'),
    strokeWidth: Math.max(0, isNumber(raw.strokeWidth, 0)),
    strokeStyle,
    strokeDashLength: Math.max(1, isNumber(raw.strokeDashLength, fallback.strokeDashLength)),
    strokeDashGap: Math.max(1, isNumber(raw.strokeDashGap, fallback.strokeDashGap)),
    strokeDashOffset: isNumber(raw.strokeDashOffset, fallback.strokeDashOffset),
    strokeCap,
    strokeJoin,
    fillType,
    solidColor: isString(raw.solidColor, '#000000'),
    gradientAngle: isNumber(raw.gradientAngle, 135),
    text,
    surface,
    booleanOps,
    compoundSize,
  };
}

function normalizeConfig(raw: unknown): GradientConfig | null {
  if (!isRecord(raw)) return null;
  const base = cloneGradientConfig(DEFAULT_CONFIG);
  const surface = normalizeSurface(raw, base);

  const canvasSize = { ...base.canvasSize };
  if (isRecord(raw.canvasSize)) {
    canvasSize.width = Math.max(64, Math.round(isNumber(raw.canvasSize.width, base.canvasSize.width)));
    canvasSize.height = Math.max(64, Math.round(isNumber(raw.canvasSize.height, base.canvasSize.height)));
    canvasSize.aspectLocked = isBoolean(
      raw.canvasSize.aspectLocked,
      base.canvasSize.aspectLocked,
    );
  }

  const layers: ShapeLayer[] = [];
  if (Array.isArray(raw.layers)) {
    for (const item of raw.layers) {
      const parsedLayer = normalizeLayer(item, canvasSize);
      if (parsedLayer) layers.push(parsedLayer);
    }
  }

  const usedGroupIds = new Set(
    layers.map((l) => l.groupId).filter((gid): gid is string => typeof gid === 'string' && gid.length > 0),
  );
  const groups: LayerGroup[] = [];
  if (Array.isArray(raw.groups)) {
    for (const item of raw.groups) {
      if (!isRecord(item) || typeof item.id !== 'string' || !usedGroupIds.has(item.id)) continue;
      groups.push({
        id: item.id,
        name: isString(item.name, 'Group'),
        collapsed: typeof item.collapsed === 'boolean' ? item.collapsed : false,
      });
    }
  }

  return {
    ...surface,
    canvasSize,
    layers,
    groups,
  };
}

function parseSavedProject(raw: unknown): SavedProject | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.id !== 'string' || typeof raw.name !== 'string') return null;
  const config = normalizeConfig(raw.config);
  if (!config) return null;

  return {
    id: raw.id,
    name: raw.name,
    tags: isStringArray(raw.tags) ? raw.tags : [],
    createdAt: isNumber(raw.createdAt, Date.now()),
    updatedAt: isNumber(raw.updatedAt, Date.now()),
    config,
    thumbnail: isString(raw.thumbnail, ''),
  };
}

function parseCustomPalette(raw: unknown): CustomPalette | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.id !== 'string' || typeof raw.name !== 'string') return null;
  if (!isStringArray(raw.colors) || raw.colors.length < 2) return null;

  const categoryRaw = raw.category;
  const category: PaletteCategory =
    typeof categoryRaw === 'string' && PALETTE_CATEGORIES.some((c) => c === categoryRaw)
      ? (categoryRaw as PaletteCategory) // Validated against PALETTE_CATEGORIES
      : 'Editorial Print';

  return {
    id: raw.id,
    name: raw.name,
    category,
    colorBack: isString(raw.colorBack, '#0A0A0B'),
    colors: raw.colors,
    createdAt: isNumber(raw.createdAt, Date.now()),
  };
}

export async function buildBackupPayload(): Promise<BackupPayload> {
  const [projects, customPalettes] = await Promise.all([
    studioDb.projects.toArray(),
    studioDb.customPalettes.toArray(),
  ]);

  return {
    schemaVersion: 1,
    app: 'ChromaGrain Studio',
    exportedAt: new Date().toISOString(),
    projects,
    customPalettes,
  };
}

export async function downloadBackupJson(): Promise<{ projectsCount: number; palettesCount: number }> {
  const payload = await buildBackupPayload();
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const dateStamp = new Date().toISOString().slice(0, 10);

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `chromagrain-backup-${dateStamp}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);

  return {
    projectsCount: payload.projects.length,
    palettesCount: payload.customPalettes.length,
  };
}

export function validateBackupJson(
  text: string,
): { ok: true; payload: BackupPayload } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'File is not valid JSON.' };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'Backup root must be a JSON object.' };
  }
  if (parsed.schemaVersion !== 1 || parsed.app !== 'ChromaGrain Studio') {
    return { ok: false, error: 'Unsupported backup schema or application signature.' };
  }
  if (!Array.isArray(parsed.projects) || !Array.isArray(parsed.customPalettes)) {
    return { ok: false, error: 'Backup must include projects and customPalettes arrays.' };
  }

  const projects: SavedProject[] = [];
  for (const item of parsed.projects) {
    const valid = parseSavedProject(item);
    if (!valid) {
      return { ok: false, error: 'One or more saved projects in the backup are malformed.' };
    }
    projects.push(valid);
  }

  const customPalettes: CustomPalette[] = [];
  for (const item of parsed.customPalettes) {
    const valid = parseCustomPalette(item);
    if (!valid) {
      return { ok: false, error: 'One or more custom palettes in the backup are malformed.' };
    }
    customPalettes.push(valid);
  }

  return {
    ok: true,
    payload: {
      schemaVersion: 1,
      app: 'ChromaGrain Studio',
      exportedAt: isString(parsed.exportedAt, new Date().toISOString()),
      projects,
      customPalettes,
    },
  };
}

export async function restoreBackup(
  payload: BackupPayload,
  mode: 'merge' | 'replace',
): Promise<{ projectsCount: number; palettesCount: number }> {
  await studioDb.transaction('rw', studioDb.projects, studioDb.customPalettes, async () => {
    if (mode === 'replace') {
      await studioDb.projects.clear();
      await studioDb.customPalettes.clear();
    }
    if (payload.projects.length > 0) {
      await studioDb.projects.bulkPut(payload.projects);
    }
    if (payload.customPalettes.length > 0) {
      await studioDb.customPalettes.bulkPut(payload.customPalettes);
    }
  });

  return {
    projectsCount: payload.projects.length,
    palettesCount: payload.customPalettes.length,
  };
}
