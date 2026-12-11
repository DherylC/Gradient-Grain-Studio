import {
  DitheringShapes,
  DitheringTypes,
  GlassDistortionShapes,
  GlassGridShapes,
  GrainGradientShapes,
  LiquidMetalShapes,
  ShaderFitOptions,
  WarpPatterns,
  ditheringFragmentShader,
  flutedGlassFragmentShader,
  getShaderColorFromString,
  getShaderNoiseTexture,
  grainGradientFragmentShader,
  grainGradientMeta,
  lensDistortionFragmentShader,
  liquidMetalFragmentShader,
  meshGradientFragmentShader,
  meshGradientMeta,
  neuroNoiseFragmentShader,
  smokeRingFragmentShader,
  smokeRingMeta,
  swirlFragmentShader,
  swirlMeta,
  warpFragmentShader,
  warpMeta,
  waterFragmentShader,
  type ShaderMountUniforms,
} from '@paper-design/shaders';
import type { EngineMode, GradientConfig, LayerShaderSurface, ShapeLayer } from '../types/studio.ts';

export type ReactExportScope = 'background' | 'selected' | 'full';

export interface RenderMetrics {
  renderWidth: number;
  renderHeight: number;
  designWidth: number;
  designHeight: number;
}

export interface TileViewportOverride {
  totalWidth: number;
  totalHeight: number;
  tileX: number;
  tileY: number;
  tileWidth: number;
  tileHeight: number;
}

export interface ShaderDescriptor {
  fragmentShader: string;
  uniforms: ShaderMountUniforms;
  usesNoiseTexture: boolean;
}

const CANONICAL_REF_HEIGHT = 1000;
const TRANSPARENT_PNG_DATA_URI =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

let cachedNoiseImage: HTMLImageElement | undefined;
let cachedBlankImage: HTMLImageElement | undefined;
let preloadPromise: Promise<HTMLImageElement | undefined> | null = null;
const syntheticBackdropCache = new Map<string, HTMLImageElement>();

export function isBackdropDependentMode(mode: EngineMode): boolean {
  return mode === 'fluted' || mode === 'water' || mode === 'lens';
}

export async function resolveShaderBackdropImage(
  surface: LayerShaderSurface,
  renderWidth: number,
  renderHeight: number,
  explicitBackdrop?: HTMLImageElement,
): Promise<HTMLImageElement | undefined> {
  if (explicitBackdrop && explicitBackdrop.complete && explicitBackdrop.naturalWidth > 0) {
    return explicitBackdrop;
  }
  if (
    !isBackdropDependentMode(surface.engineMode) &&
    !(
      surface.engineMode === 'liquid' &&
      (surface.liquid.transparentGlass || surface.liquid.plainGlass)
    )
  ) {
    return undefined;
  }

  const aspect = Math.max(0.2, Math.min(5, renderWidth / Math.max(1, renderHeight)));
  const cacheKey = `${surface.colorBack}|${surface.colors.map((c) => c.hex).join(',')}|${aspect.toFixed(2)}`;
  const cached = syntheticBackdropCache.get(cacheKey);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return cached;
  }

  const texW = aspect >= 1 ? 720 : Math.max(160, Math.round(720 * aspect));
  const texH = aspect >= 1 ? Math.max(160, Math.round(720 / aspect)) : 720;
  const off = document.createElement('canvas');
  off.width = texW;
  off.height = texH;
  const ctx = off.getContext('2d');
  if (ctx) {
    ctx.fillStyle = surface.transparentBg ? '#090D16' : surface.colorBack;
    ctx.fillRect(0, 0, texW, texH);

    const stops = surface.colors.length > 0 ? surface.colors : [{ hex: '#38BDF8' }, { hex: '#F472B6' }];
    const baseGrad = ctx.createLinearGradient(0, 0, texW, texH);
    const denom = Math.max(1, stops.length - 1);
    stops.forEach((s, idx) => baseGrad.addColorStop(idx / denom, s.hex));
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, texW, texH);

    // Layer crisp soft color orbs so optical glass, water caustics, and lens aberration have distinct tonal detail
    stops.forEach((s, idx) => {
      const cx = texW * (0.2 + ((idx * 0.31) % 0.65));
      const cy = texH * (0.22 + ((idx * 0.43) % 0.6));
      const rad = Math.max(texW, texH) * 0.38;
      const orb = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      orb.addColorStop(0, s.hex);
      orb.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = orb;
      ctx.fillRect(0, 0, texW, texH);
    });
  }

  const img = new Image();
  img.src = off.toDataURL('image/png');
  await waitImageLoaded(img);
  if (syntheticBackdropCache.size >= 12) {
    const firstKey = syntheticBackdropCache.keys().next().value;
    if (firstKey !== undefined) syntheticBackdropCache.delete(firstKey);
  }
  syntheticBackdropCache.set(cacheKey, img);
  return img;
}

export function getSharedNoiseTexture(): HTMLImageElement | undefined {
  if (typeof window === 'undefined') return undefined;
  if (!cachedNoiseImage) {
    cachedNoiseImage = getShaderNoiseTexture();
  }
  return cachedNoiseImage;
}

export function getSharedBlankTexture(): HTMLImageElement | undefined {
  if (typeof window === 'undefined') return undefined;
  if (!cachedBlankImage) {
    const img = new Image();
    img.src = TRANSPARENT_PNG_DATA_URI;
    cachedBlankImage = img;
  }
  return cachedBlankImage;
}

function waitImageLoaded(img: HTMLImageElement | undefined): Promise<void> {
  if (!img || (img.complete && img.naturalWidth > 0)) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const done = () => resolve();
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
    if (typeof img.decode === 'function') {
      img.decode().then(done).catch(() => {});
    }
  });
}

export function ensureNoiseTextureLoaded(): Promise<HTMLImageElement | undefined> {
  const noiseImg = getSharedNoiseTexture();
  const blankImg = getSharedBlankTexture();
  if (!preloadPromise) {
    preloadPromise = Promise.all([
      waitImageLoaded(noiseImg),
      waitImageLoaded(blankImg),
    ]).then(() => noiseImg);
  }
  return preloadPromise;
}

function isPatternSpaceMode(surface: LayerShaderSurface): boolean {
  if (surface.engineMode === 'warp' || surface.engineMode === 'neuro') return true;
  if (surface.engineMode === 'contour') {
    const s = surface.contour.shape;
    return s === 'wave' || s === 'dots' || s === 'truchet';
  }
  if (surface.engineMode === 'risograph') {
    const s = surface.risograph.shape;
    return s === 'simplex' || s === 'warp' || s === 'dots';
  }
  return false;
}

function computeResolutionInvariantSizing(
  surface: LayerShaderSurface,
  metrics: RenderMetrics,
  tile?: TileViewportOverride,
): {
  fit: number;
  worldWidth: number;
  worldHeight: number;
  offsetX: number;
  offsetY: number;
  scale: number;
} {
  const safeDesignW = Math.max(1, metrics.designWidth);
  const safeDesignH = Math.max(1, metrics.designHeight);
  const aspect = safeDesignW / safeDesignH;
  const refH = CANONICAL_REF_HEIGHT;
  const refW = refH * aspect;
  const patternSpace = isPatternSpaceMode(surface);

  if (!tile) {
    const normalizedScale =
      patternSpace && surface.transform.fit === 'none'
        ? surface.transform.scale * (metrics.renderHeight / refH)
        : surface.transform.scale;

    return {
      fit: ShaderFitOptions[surface.transform.fit],
      worldWidth: refW,
      worldHeight: refH,
      offsetX: surface.transform.offsetX,
      offsetY: surface.transform.offsetY,
      scale: normalizedScale,
    };
  }

  const tileCenterX = tile.tileX + tile.tileWidth * 0.5;
  const tileCenterY = tile.tileY + tile.tileHeight * 0.5;
  const deltaPxX = tileCenterX - tile.totalWidth * 0.5;
  const deltaPxY = tile.totalHeight * 0.5 - tileCenterY;

  if (patternSpace) {
    return {
      fit: ShaderFitOptions.none,
      worldWidth: tile.totalWidth,
      worldHeight: tile.totalHeight,
      offsetX: surface.transform.offsetX - deltaPxX / tile.totalWidth,
      offsetY: surface.transform.offsetY + deltaPxY / tile.totalHeight,
      scale: surface.transform.scale * (tile.totalWidth / refW),
    };
  }

  const fullObjectBoxSize =
    surface.transform.fit === 'cover'
      ? Math.max(tile.totalWidth, tile.totalHeight)
      : Math.min(tile.totalWidth, tile.totalHeight);

  return {
    fit: ShaderFitOptions.none,
    worldWidth: fullObjectBoxSize,
    worldHeight: fullObjectBoxSize,
    offsetX: surface.transform.offsetX - deltaPxX / fullObjectBoxSize,
    offsetY: surface.transform.offsetY + deltaPxY / fullObjectBoxSize,
    scale: surface.transform.scale,
  };
}

export function buildShaderDescriptor(
  surface: LayerShaderSurface,
  metrics: RenderMetrics,
  tile?: TileViewportOverride,
  backdropImage?: HTMLImageElement,
): ShaderDescriptor {
  const sizing = computeResolutionInvariantSizing(surface, metrics, tile);
  const baseSizing: ShaderMountUniforms = {
    u_fit: sizing.fit,
    u_scale: sizing.scale,
    u_rotation: surface.transform.rotation,
    u_offsetX: sizing.offsetX,
    u_offsetY: sizing.offsetY,
    u_originX: 0.5,
    u_originY: 0.5,
    u_worldWidth: sizing.worldWidth,
    u_worldHeight: sizing.worldHeight,
  };

  const stopHexes = surface.colors.map((c) => c.hex);

  switch (surface.engineMode) {
    case 'contour': {
      const colors = stopHexes
        .slice(0, grainGradientMeta.maxColorCount)
        .map((hex) => getShaderColorFromString(hex));
      const colorBack = surface.transparentBg ? '#00000000' : surface.colorBack;
      return {
        fragmentShader: grainGradientFragmentShader,
        usesNoiseTexture: true,
        uniforms: {
          ...baseSizing,
          u_colorBack: getShaderColorFromString(colorBack),
          u_colors: colors,
          u_colorsCount: colors.length,
          u_softness: surface.contour.softness,
          u_intensity: surface.contour.intensity,
          u_noise: surface.contour.noise,
          u_shape: GrainGradientShapes[surface.contour.shape],
          u_noiseTexture: getSharedNoiseTexture(),
        },
      };
    }

    case 'warp': {
      const effectiveHexes = surface.transparentBg
        ? ['#00000000', ...stopHexes.slice(0, warpMeta.maxColorCount - 1)]
        : stopHexes.slice(0, warpMeta.maxColorCount);
      const colors = effectiveHexes.map((hex) => getShaderColorFromString(hex));
      return {
        fragmentShader: warpFragmentShader,
        usesNoiseTexture: true,
        uniforms: {
          ...baseSizing,
          u_colors: colors,
          u_colorsCount: colors.length,
          u_proportion: surface.warp.proportion,
          u_softness: surface.warp.softness,
          u_shape: WarpPatterns[surface.warp.shape],
          u_shapeScale: surface.warp.shapeScale,
          u_distortion: surface.warp.distortion,
          u_swirl: surface.warp.swirl,
          u_swirlIterations: surface.warp.swirlIterations,
          u_noiseTexture: getSharedNoiseTexture(),
        },
      };
    }

    case 'mesh': {
      const effectiveHexes = surface.transparentBg
        ? ['#00000000', ...stopHexes.slice(0, meshGradientMeta.maxColorCount - 1)]
        : stopHexes.slice(0, meshGradientMeta.maxColorCount);
      const colors = effectiveHexes.map((hex) => getShaderColorFromString(hex));
      return {
        fragmentShader: meshGradientFragmentShader,
        usesNoiseTexture: false,
        uniforms: {
          ...baseSizing,
          u_colors: colors,
          u_colorsCount: colors.length,
          u_distortion: surface.mesh.distortion,
          u_swirl: surface.mesh.swirl,
          u_grainMixer: surface.mesh.grainMixer,
          u_grainOverlay: surface.mesh.grainOverlay,
        },
      };
    }

    case 'risograph': {
      const useTransparentBack = surface.transparentBg || surface.risograph.multiColor;
      const colorBack = useTransparentBack ? '#00000000' : surface.colorBack;
      const colorFront = surface.risograph.multiColor
        ? '#ffffff'
        : (stopHexes[0] ?? '#ffffff');
      const totalRenderWidth = tile ? tile.totalWidth : metrics.renderWidth;
      const pxScale = totalRenderWidth / Math.max(1, metrics.designWidth);
      return {
        fragmentShader: ditheringFragmentShader,
        usesNoiseTexture: false,
        uniforms: {
          ...baseSizing,
          u_colorBack: getShaderColorFromString(colorBack),
          u_colorFront: getShaderColorFromString(colorFront),
          u_shape: DitheringShapes[surface.risograph.shape],
          u_type: DitheringTypes[surface.risograph.type],
          u_pxSize: Math.max(0.5, surface.risograph.dotSize * pxScale),
        },
      };
    }

    case 'liquid': {
      const useAlphaBack = surface.transparentBg || surface.liquid.transparentGlass;
      const colorBack = useAlphaBack ? '#00000000' : surface.colorBack;
      const colorTint = stopHexes[0] ?? '#FFFFFF';
      return {
        fragmentShader: liquidMetalFragmentShader,
        usesNoiseTexture: false,
        uniforms: {
          ...baseSizing,
          u_colorBack: getShaderColorFromString(colorBack),
          u_colorTint: getShaderColorFromString(colorTint),
          u_image: getSharedBlankTexture(),
          u_isImage: false,
          u_repetition: surface.liquid.repetition,
          u_softness: surface.liquid.softness,
          u_shiftRed: surface.liquid.shiftRed,
          u_shiftBlue: surface.liquid.shiftBlue,
          u_distortion: surface.liquid.distortion,
          u_contour: surface.liquid.contour,
          u_angle: surface.liquid.angle,
          u_shape: LiquidMetalShapes[surface.liquid.shape],
        },
      };
    }

    case 'smoke': {
      const colors = stopHexes
        .slice(0, smokeRingMeta.maxColorCount)
        .map((hex) => getShaderColorFromString(hex));
      const colorBack = surface.transparentBg ? '#00000000' : surface.colorBack;
      return {
        fragmentShader: smokeRingFragmentShader,
        usesNoiseTexture: true,
        uniforms: {
          ...baseSizing,
          u_colorBack: getShaderColorFromString(colorBack),
          u_colors: colors,
          u_colorsCount: colors.length,
          u_radius: surface.smoke.radius,
          u_thickness: surface.smoke.thickness,
          u_innerShape: surface.smoke.innerShape,
          u_noiseScale: surface.smoke.noiseScale,
          u_noiseIterations: surface.smoke.noiseIterations,
          u_noiseTexture: getSharedNoiseTexture(),
        },
      };
    }

    case 'swirl': {
      const colors = stopHexes
        .slice(0, swirlMeta.maxColorCount)
        .map((hex) => getShaderColorFromString(hex));
      const colorBack = surface.transparentBg ? '#00000000' : surface.colorBack;
      return {
        fragmentShader: swirlFragmentShader,
        usesNoiseTexture: false,
        uniforms: {
          ...baseSizing,
          u_colorBack: getShaderColorFromString(colorBack),
          u_colors: colors,
          u_colorsCount: colors.length,
          u_bandCount: surface.swirl.bandCount,
          u_twist: surface.swirl.twist,
          u_center: surface.swirl.center,
          u_proportion: surface.swirl.proportion,
          u_softness: surface.swirl.softness,
          u_noise: surface.swirl.noise,
          u_noiseFrequency: surface.swirl.noiseFrequency,
        },
      };
    }

    case 'neuro': {
      const colorBack = surface.transparentBg ? '#00000000' : surface.colorBack;
      const colorFront = stopHexes[0] ?? '#FFFFFF';
      const colorMid = stopHexes[1] ?? colorFront;
      return {
        fragmentShader: neuroNoiseFragmentShader,
        usesNoiseTexture: false,
        uniforms: {
          ...baseSizing,
          u_colorBack: getShaderColorFromString(colorBack),
          u_colorMid: getShaderColorFromString(colorMid),
          u_colorFront: getShaderColorFromString(colorFront),
          u_brightness: surface.neuro.brightness,
          u_contrast: surface.neuro.contrast,
        },
      };
    }

    case 'fluted': {
      const colorBack = surface.transparentBg ? '#00000000' : surface.colorBack;
      const colorShadow = stopHexes[0] ?? '#000000';
      const colorHighlight = stopHexes[1] ?? '#FFFFFF';
      const tex =
        backdropImage && backdropImage.complete && backdropImage.naturalWidth > 0
          ? backdropImage
          : getSharedBlankTexture();
      return {
        fragmentShader: flutedGlassFragmentShader,
        usesNoiseTexture: false,
        uniforms: {
          ...baseSizing,
          u_image: tex,
          u_colorBack: getShaderColorFromString(colorBack),
          u_colorShadow: getShaderColorFromString(colorShadow),
          u_colorHighlight: getShaderColorFromString(colorHighlight),
          u_shadows: surface.fluted.shadows,
          u_highlights: surface.fluted.highlights,
          u_size: surface.fluted.size,
          u_angle: surface.fluted.angle,
          u_distortion: surface.fluted.distortion,
          u_shift: surface.fluted.shift,
          u_stretch: surface.fluted.stretch,
          u_blur: surface.fluted.blur,
          u_edges: surface.fluted.edges,
          u_distortionShape: GlassDistortionShapes[surface.fluted.distortionShape],
          u_shape: GlassGridShapes[surface.fluted.shape],
          u_marginLeft: 0,
          u_marginRight: 0,
          u_marginTop: 0,
          u_marginBottom: 0,
          u_grainMixer: surface.fluted.grainMixer,
          u_grainOverlay: surface.fluted.grainOverlay,
        },
      };
    }

    case 'water': {
      const colorBack = surface.transparentBg ? '#00000000' : surface.colorBack;
      const colorHighlight = stopHexes[0] ?? '#FFFFFF';
      const tex =
        backdropImage && backdropImage.complete && backdropImage.naturalWidth > 0
          ? backdropImage
          : getSharedBlankTexture();
      return {
        fragmentShader: waterFragmentShader,
        usesNoiseTexture: false,
        uniforms: {
          ...baseSizing,
          u_image: tex,
          u_colorBack: getShaderColorFromString(colorBack),
          u_colorHighlight: getShaderColorFromString(colorHighlight),
          u_highlights: surface.water.highlights,
          u_layering: surface.water.layering,
          u_edges: surface.water.edges,
          u_caustic: surface.water.caustic,
          u_waves: surface.water.waves,
          u_size: surface.water.size,
        },
      };
    }

    case 'lens': {
      const tex =
        backdropImage && backdropImage.complete && backdropImage.naturalWidth > 0
          ? backdropImage
          : getSharedBlankTexture();
      return {
        fragmentShader: lensDistortionFragmentShader,
        usesNoiseTexture: false,
        uniforms: {
          ...baseSizing,
          u_image: tex,
          u_spread: surface.lens.spread,
          u_bias: surface.lens.bias,
          u_angle: surface.lens.angle,
          u_perspective: surface.lens.perspective,
          u_count: surface.lens.count,
          u_dispersion: surface.lens.dispersion,
          u_dispersionShift: surface.lens.dispersionShift,
          u_dispersionColor: surface.lens.dispersionColor,
          u_focusCenter: surface.lens.focusCenter,
          u_focusEdges: surface.lens.focusEdges,
          u_swirl: surface.lens.swirl,
          u_noise: surface.lens.noise,
          u_noiseFrequency: 0.25,
          u_noiseOffset: (surface.motion.seed % 100) / 100,
          u_lensBulge: surface.lens.lensBulge,
          u_lensCircle: surface.lens.lensCircle,
          u_grainMixer: surface.lens.grainMixer,
          u_grainOverlay: surface.lens.grainOverlay,
          u_imageX: 0,
          u_imageY: 0,
        },
      };
    }
  }
}

function describeSurfaceShader(surface: LayerShaderSurface): {
  component: string;
  props: string[];
} {
  const colorsLiteral = JSON.stringify(surface.colors.map((c) => c.hex));
  const back = surface.transparentBg ? '#00000000' : surface.colorBack;
  const commonProps = [
    `fit="${surface.transform.fit}"`,
    `scale={${surface.transform.scale}}`,
    `rotation={${surface.transform.rotation}}`,
    `offsetX={${surface.transform.offsetX}}`,
    `offsetY={${surface.transform.offsetY}}`,
    `speed={${surface.motion.isPlaying ? surface.motion.speed : 0}}`,
    `frame={${surface.motion.frame + surface.motion.seed * 1000}}`,
  ];

  switch (surface.engineMode) {
    case 'contour':
      return {
        component: 'GrainGradient',
        props: [
          `colorBack="${back}"`,
          `colors={${colorsLiteral}}`,
          `shape="${surface.contour.shape}"`,
          `softness={${surface.contour.softness}}`,
          `intensity={${surface.contour.intensity}}`,
          `noise={${surface.contour.noise}}`,
          ...commonProps,
        ],
      };
    case 'warp': {
      const warpColors = surface.transparentBg
        ? ['#00000000', ...surface.colors.map((c) => c.hex)]
        : surface.colors.map((c) => c.hex);
      return {
        component: 'Warp',
        props: [
          `colors={${JSON.stringify(warpColors)}}`,
          `shape="${surface.warp.shape}"`,
          `proportion={${surface.warp.proportion}}`,
          `softness={${surface.warp.softness}}`,
          `shapeScale={${surface.warp.shapeScale}}`,
          `distortion={${surface.warp.distortion}}`,
          `swirl={${surface.warp.swirl}}`,
          `swirlIterations={${surface.warp.swirlIterations}}`,
          ...commonProps,
        ],
      };
    }
    case 'mesh': {
      const meshColors = surface.transparentBg
        ? ['#00000000', ...surface.colors.map((c) => c.hex)]
        : surface.colors.map((c) => c.hex);
      return {
        component: 'MeshGradient',
        props: [
          `colors={${JSON.stringify(meshColors)}}`,
          `distortion={${surface.mesh.distortion}}`,
          `swirl={${surface.mesh.swirl}}`,
          `grainMixer={${surface.mesh.grainMixer}}`,
          `grainOverlay={${surface.mesh.grainOverlay}}`,
          ...commonProps,
        ],
      };
    }
    case 'risograph':
      return {
        component: 'Dithering',
        props: [
          `colorBack="${back}"`,
          `colorFront="${surface.colors[0]?.hex ?? '#ffffff'}"`,
          `shape="${surface.risograph.shape}"`,
          `type="${surface.risograph.type}"`,
          `size={${surface.risograph.dotSize}}`,
          ...commonProps,
        ],
      };
    case 'liquid':
      return {
        component: 'LiquidMetal',
        props: [
          `colorBack="${back}"`,
          `colorTint="${surface.colors[0]?.hex ?? '#ffffff'}"`,
          `shape="${surface.liquid.shape}"`,
          `repetition={${surface.liquid.repetition}}`,
          `softness={${surface.liquid.softness}}`,
          `shiftRed={${surface.liquid.shiftRed}}`,
          `shiftBlue={${surface.liquid.shiftBlue}}`,
          `distortion={${surface.liquid.distortion}}`,
          `contour={${surface.liquid.contour}}`,
          `angle={${surface.liquid.angle}}`,
          ...commonProps,
        ],
      };
    case 'smoke':
      return {
        component: 'SmokeRing',
        props: [
          `colorBack="${back}"`,
          `colors={${colorsLiteral}}`,
          `radius={${surface.smoke.radius}}`,
          `thickness={${surface.smoke.thickness}}`,
          `innerShape={${surface.smoke.innerShape}}`,
          `noiseScale={${surface.smoke.noiseScale}}`,
          `noiseIterations={${surface.smoke.noiseIterations}}`,
          ...commonProps,
        ],
      };
    case 'swirl':
      return {
        component: 'Swirl',
        props: [
          `colorBack="${back}"`,
          `colors={${colorsLiteral}}`,
          `bandCount={${surface.swirl.bandCount}}`,
          `twist={${surface.swirl.twist}}`,
          `center={${surface.swirl.center}}`,
          `proportion={${surface.swirl.proportion}}`,
          `softness={${surface.swirl.softness}}`,
          `noise={${surface.swirl.noise}}`,
          `noiseFrequency={${surface.swirl.noiseFrequency}}`,
          ...commonProps,
        ],
      };
    case 'neuro':
      return {
        component: 'NeuroNoise',
        props: [
          `colorBack="${back}"`,
          `colorFront="${surface.colors[0]?.hex ?? '#ffffff'}"`,
          `colorMid="${surface.colors[1]?.hex ?? surface.colors[0]?.hex ?? '#47a6ff'}"`,
          `brightness={${surface.neuro.brightness}}`,
          `contrast={${surface.neuro.contrast}}`,
          ...commonProps,
        ],
      };
    case 'fluted':
      return {
        component: 'FlutedGlass',
        props: [
          `image="/your-image-or-canvas.png"`,
          `colorBack="${back}"`,
          `colorShadow="${surface.colors[0]?.hex ?? '#000000'}"`,
          `colorHighlight="${surface.colors[1]?.hex ?? '#ffffff'}"`,
          `shape="${surface.fluted.shape}"`,
          `distortionShape="${surface.fluted.distortionShape}"`,
          `size={${surface.fluted.size}}`,
          `angle={${surface.fluted.angle}}`,
          `distortion={${surface.fluted.distortion}}`,
          `blur={${surface.fluted.blur}}`,
          `edges={${surface.fluted.edges}}`,
          ...commonProps,
        ],
      };
    case 'water':
      return {
        component: 'Water',
        props: [
          `image="/your-image-or-canvas.png"`,
          `colorBack="${back}"`,
          `colorHighlight="${surface.colors[0]?.hex ?? '#ffffff'}"`,
          `highlights={${surface.water.highlights}}`,
          `layering={${surface.water.layering}}`,
          `caustic={${surface.water.caustic}}`,
          `waves={${surface.water.waves}}`,
          `size={${surface.water.size}}`,
          ...commonProps,
        ],
      };
    case 'lens':
      return {
        component: 'LensDistortion',
        props: [
          `image="/your-image-or-canvas.png"`,
          `spread={${surface.lens.spread}}`,
          `dispersion={${surface.lens.dispersion}}`,
          `lensBulge={${surface.lens.lensBulge}}`,
          `lensCircle={${surface.lens.lensCircle}}`,
          `swirl={${surface.lens.swirl}}`,
          `count={${surface.lens.count}}`,
          ...commonProps,
        ],
      };
  }
}

function renderLayerJsx(
  layer: ShapeLayer,
  containerW: number,
  containerH: number,
  originX: number,
  originY: number,
  shaderImports: Set<string>,
): string {
  const leftPct = (((layer.x - originX) / Math.max(1, containerW)) * 100).toFixed(2);
  const topPct = (((layer.y - originY) / Math.max(1, containerH)) * 100).toFixed(2);
  const widthPct = ((layer.width / Math.max(1, containerW)) * 100).toFixed(2);
  const heightPct = ((layer.height / Math.max(1, containerH)) * 100).toFixed(2);

  const stops = layer.surface.colors.map((c) => c.hex);
  const fillCss =
    layer.fillType === 'solid'
      ? layer.solidColor
      : layer.fillType === 'linear-gradient'
        ? `linear-gradient(${layer.gradientAngle}deg, ${stops.join(', ')})`
        : layer.fillType === 'radial-gradient'
          ? `radial-gradient(circle, ${stops.join(', ')})`
          : undefined;

  const radiusCss =
    layer.kind === 'shape'
      ? layer.shape === 'ellipse' || layer.shape === 'pill' || layer.shape === 'ring'
        ? '9999px'
        : layer.cornerRadius > 0
          ? `${layer.cornerRadius}px`
          : undefined
      : undefined;

  const styleLines = [
    `position: 'absolute'`,
    `left: '${leftPct}%'`,
    `top: '${topPct}%'`,
    `width: '${widthPct}%'`,
    `height: '${heightPct}%'`,
    `transform: 'translate(-50%, -50%) rotate(${layer.rotation}deg)'`,
    `opacity: ${layer.opacity}`,
    ...(layer.blendMode !== 'source-over' ? [`mixBlendMode: '${layer.blendMode}'`] : []),
    ...(radiusCss ? [`borderRadius: '${radiusCss}'`] : []),
    ...(layer.kind === 'shape' && layer.strokeWidth > 0
      ? [`border: '${layer.strokeWidth}px ${layer.strokeStyle} ${layer.strokeColor}'`]
      : []),
    ...(layer.kind === 'shape' && fillCss ? [`background: '${fillCss}'`] : []),
    `overflow: '${layer.kind === 'text' && layer.text.overflow === 'bleed' ? 'visible' : 'hidden'}'`,
  ];

  let inner = '';
  if (layer.kind === 'text') {
    const textColor =
      layer.fillType === 'solid' ? layer.solidColor : (layer.surface.colors[0]?.hex ?? '#FFFFFF');
    const escapedText = JSON.stringify(layer.text.content);
    inner = [
      `        <span`,
      `          style={{`,
      `            display: 'block',`,
      `            fontFamily: ${JSON.stringify(layer.text.fontFamily)},`,
      `            fontSize: '${Math.round((layer.text.fontSize / Math.max(1, containerW)) * 1000) / 10}cqw',`,
      `            fontWeight: ${layer.text.fontWeight},`,
      `            fontStyle: '${layer.text.italic ? 'italic' : 'normal'}',`,
      `            lineHeight: ${layer.text.lineHeight},`,
      `            textAlign: '${layer.text.textAlign === 'justify-all' ? 'justify' : layer.text.textAlign}',`,
      `            color: '${textColor}',`,
      `            whiteSpace: 'pre-wrap',`,
      `          }}`,
      `        >`,
      `          {${escapedText}}`,
      `        </span>`,
    ].join('\n');
  } else if (layer.fillType === 'shader') {
    const desc = describeSurfaceShader(layer.surface);
    shaderImports.add(desc.component);
    inner = [
      `        <${desc.component}`,
      `          style={{ width: '100%', height: '100%' }}`,
      ...desc.props.map((p) => `          ${p}`),
      `        />`,
    ].join('\n');
  }

  return [
    `      {/* ${layer.name} */}`,
    `      <div style={{ ${styleLines.join(', ')} }}>`,
    ...(inner ? [inner] : []),
    `      </div>`,
  ].join('\n');
}

export function generateReactSnippet(
  config: GradientConfig,
  options?: { scope?: ReactExportScope; selectedLayerIds?: string[] },
): string {
  const scope = options?.scope ?? 'background';

  if (scope === 'background') {
    const bg = describeSurfaceShader(config);
    return [
      `import { ${bg.component} } from '@paper-design/shaders-react';`,
      ``,
      `export function ProceduralGradient() {`,
      `  return (`,
      `    <${bg.component}`,
      `      style={{ width: '100%', height: '100%' }}`,
      ...bg.props.map((line) => `      ${line}`),
      `    />`,
      `  );`,
      `}`,
    ].join('\n');
  }

  if (scope === 'selected') {
    const selSet = new Set(options?.selectedLayerIds ?? []);
    const selected = config.layers.filter((l) => l.visible && selSet.has(l.id));
    if (selected.length === 0) {
      return `// Select one or more elements on the canvas to export selected React code.`;
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const l of selected) {
      minX = Math.min(minX, l.x - l.width * 0.5);
      maxX = Math.max(maxX, l.x + l.width * 0.5);
      minY = Math.min(minY, l.y - l.height * 0.5);
      maxY = Math.max(maxY, l.y + l.height * 0.5);
    }
    const boxW = Math.max(1, Math.round(maxX - minX));
    const boxH = Math.max(1, Math.round(maxY - minY));
    const shaderImports = new Set<string>();
    const layerBlocks = selected.map((l) =>
      renderLayerJsx(l, boxW, boxH, minX, minY, shaderImports),
    );
    const importLine =
      shaderImports.size > 0
        ? `import { ${[...shaderImports].join(', ')} } from '@paper-design/shaders-react';\n\n`
        : '';

    return [
      `${importLine}export function SelectedElements() {`,
      `  return (`,
      `    <div style={{ position: 'relative', width: '100%', aspectRatio: '${boxW} / ${boxH}', containerType: 'inline-size' }}>`,
      ...layerBlocks,
      `    </div>`,
      `  );`,
      `}`,
    ].join('\n');
  }

  // scope === 'full'
  const w = Math.max(1, config.canvasSize.width);
  const h = Math.max(1, config.canvasSize.height);
  const bg = describeSurfaceShader(config);
  const shaderImports = new Set<string>([bg.component]);
  const visibleLayers = config.layers.filter((l) => l.visible);
  const layerBlocks = visibleLayers.map((l) => renderLayerJsx(l, w, h, 0, 0, shaderImports));

  return [
    `import { ${[...shaderImports].join(', ')} } from '@paper-design/shaders-react';`,
    ``,
    `export function ChromaGrainDesign() {`,
    `  return (`,
    `    <div style={{ position: 'relative', width: '100%', aspectRatio: '${w} / ${h}', overflow: 'hidden', containerType: 'inline-size' }}>`,
    `      <${bg.component}`,
    `        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}`,
    ...bg.props.map((line) => `        ${line}`),
    `      />`,
    ...layerBlocks,
    `    </div>`,
    `  );`,
    `}`,
  ].join('\n');
}
