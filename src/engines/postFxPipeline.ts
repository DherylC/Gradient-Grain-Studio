import { getShaderColorFromString } from '@paper-design/shaders';
import { hexToRgba } from '../lib/colorMath.ts';
import type {
  EdgeSmoothingParams,
  LayerShaderSurface,
  PostFxParams,
} from '../types/studio.ts';

export interface GlobalTileRect {
  offsetX: number;
  offsetY: number;
  totalWidth: number;
  totalHeight: number;
}

export interface CompositeFrameOptions {
  sourceCanvas: HTMLCanvasElement;
  targetCtx: CanvasRenderingContext2D;
  width: number;
  height: number;
  surface: LayerShaderSurface;
  designWidth: number;
  globalRect?: GlobalTileRect;
  skipEdgeSmoothing?: boolean;
}

const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
] as const;

function clampByte(v: number): number {
  if (v <= 0) return 0;
  if (v >= 255) return 255;
  return v;
}

function hash2D(x: number, y: number, seed: number): number {
  let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  n = n ^ (n >>> 16);
  return (n >>> 0) / 4294967295;
}

function getBayer4x4(x: number, y: number): number {
  const bx = ((x % 4) + 4) % 4;
  const by = ((y % 4) + 4) % 4;
  const val = BAYER_4X4[by * 4 + bx] ?? 0;
  return (val + 0.5) / 16;
}

function needsPixelPass(
  surface: LayerShaderSurface,
  skipEdgeSmoothing = false,
): boolean {
  const { postFx, edgeSmoothing, risograph } = surface;
  const hasFalloff =
    surface.engineMode === 'risograph' &&
    risograph.falloff !== 'none' &&
    risograph.falloffStrength > 0;
  const hasEdge =
    !skipEdgeSmoothing &&
    edgeSmoothing.maskType !== 'none' &&
    edgeSmoothing.featherWidth > 0;
  const hasFx =
    postFx.grainIntensity > 0 ||
    postFx.exposure !== 0 ||
    postFx.brightness !== 0 ||
    postFx.contrast !== 1 ||
    postFx.saturation !== 1 ||
    postFx.hueShift !== 0 ||
    postFx.chromaticAberration > 0 ||
    postFx.vignette > 0 ||
    postFx.halftoneOverlay > 0;
  return hasFalloff || hasEdge || hasFx;
}

function applyStretchDraw(
  ctx: CanvasRenderingContext2D,
  source: HTMLCanvasElement,
  width: number,
  height: number,
  stretchX: number,
  stretchY: number,
  global: GlobalTileRect,
): void {
  if (stretchX === 1 && stretchY === 1) {
    ctx.drawImage(source, 0, 0, width, height);
    return;
  }
  const centerX = global.totalWidth * 0.5 - global.offsetX;
  const centerY = global.totalHeight * 0.5 - global.offsetY;
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.scale(stretchX, stretchY);
  ctx.translate(-centerX, -centerY);
  ctx.drawImage(source, 0, 0, width, height);
  ctx.restore();
}

function applyRisographMultiColor(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  surface: LayerShaderSurface,
  global: GlobalTileRect,
): void {
  const colors = surface.colors;
  if (colors.length < 2) return;

  ctx.save();
  ctx.globalCompositeOperation = 'source-in';
  const gx0 = -global.offsetX;
  const gy0 = -global.offsetY;
  const grad = ctx.createLinearGradient(
    gx0,
    gy0,
    gx0 + global.totalWidth,
    gy0 + global.totalHeight,
  );
  const denom = Math.max(1, colors.length - 1);
  colors.forEach((stop, index) => {
    grad.addColorStop(index / denom, stop.hex);
  });
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  if (!surface.transparentBg) {
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = surface.colorBack;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();
}

function shapeFeatherCurve(t: number, curve: EdgeSmoothingParams['featherCurve']): number {
  const clamped = Math.max(0, Math.min(1, t));
  if (curve === 'linear') return clamped;
  if (curve === 'exponential') return clamped * clamped;
  return clamped * clamped * (3 - 2 * clamped);
}

function computeEdgeMaskFactor(
  nx: number,
  ny: number,
  gx: number,
  gy: number,
  seed: number,
  edge: EdgeSmoothingParams,
): number {
  if (edge.maskType === 'none' || edge.featherWidth <= 0) return 1;

  const fw = Math.max(0.001, edge.featherWidth);
  let raw = 1;

  if (edge.maskType === 'box') {
    const dist = Math.min(nx, 1 - nx, ny, 1 - ny);
    raw = Math.min(1, dist / fw);
  } else if (edge.maskType === 'linear-vertical') {
    const dist = Math.min(ny, 1 - ny);
    raw = Math.min(1, dist / fw);
  } else {
    const dx = (nx - 0.5) * 2;
    const dy = (ny - 0.5) * 2;
    const distFromCenter = Math.sqrt(dx * dx + dy * dy);
    const innerRadius = Math.max(0, 1 - fw * 1.6);
    raw = 1 - Math.max(0, (distFromCenter - innerRadius) / Math.max(0.001, 1 - innerRadius));
  }

  const shaped = shapeFeatherCurve(raw, edge.featherCurve);
  if (!edge.grainyEdge || shaped >= 0.999) {
    return shaped;
  }

  const bayer = getBayer4x4(gx, gy);
  const jitter = hash2D(gx, gy, seed + 91) * 0.55 + bayer * 0.45;
  const dithered = shaped > jitter ? 1 : 0;
  return shaped * (1 - edge.grainAmount) + dithered * edge.grainAmount;
}

function rotateHueRgb(
  r: number,
  g: number,
  b: number,
  cosA: number,
  sinA: number,
): [number, number, number] {
  const k = 1 / 3;
  const sqrtK = Math.sqrt(k);
  const m00 = cosA + (1 - cosA) * k;
  const m01 = k * (1 - cosA) - sqrtK * sinA;
  const m02 = k * (1 - cosA) + sqrtK * sinA;
  const m10 = k * (1 - cosA) + sqrtK * sinA;
  const m11 = cosA + (1 - cosA) * k;
  const m12 = k * (1 - cosA) - sqrtK * sinA;
  const m20 = k * (1 - cosA) - sqrtK * sinA;
  const m21 = k * (1 - cosA) + sqrtK * sinA;
  const m22 = cosA + (1 - cosA) * k;

  return [
    r * m00 + g * m01 + b * m02,
    r * m10 + g * m11 + b * m12,
    r * m20 + g * m21 + b * m22,
  ];
}

function processPixelBuffer(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  surface: LayerShaderSurface,
  pixelScale: number,
  global: GlobalTileRect,
  skipEdgeSmoothing = false,
): void {
  const { postFx, edgeSmoothing, risograph } = surface;
  const seed = Math.round(surface.motion.seed);

  const caOffset = Math.round(postFx.chromaticAberration * pixelScale);
  const srcCopy = caOffset > 0 ? new Uint8ClampedArray(data) : null;

  const exposureMul = Math.pow(2, postFx.exposure);
  const brightOffset = postFx.brightness * 255;
  const contrastMul = postFx.contrast;
  const satMul = postFx.saturation;
  const hasHue = postFx.hueShift !== 0;
  const hueRad = (postFx.hueShift * Math.PI) / 180;
  const cosH = hasHue ? Math.cos(hueRad) : 1;
  const sinH = hasHue ? Math.sin(hueRad) : 0;

  const grainScale = Math.max(1, Math.round(postFx.grainSize * pixelScale));
  const grainAmp = postFx.grainIntensity * 96;
  const halftoneStrength = postFx.halftoneOverlay;
  const halftoneCell = Math.max(1, Math.round(postFx.halftoneScale * pixelScale));
  const halftoneDark = hexToRgba(postFx.halftoneColorDark || '#0A0A0B');
  const halftoneLight = hexToRgba(postFx.halftoneColorLight || '#F5F0E6');

  const hasRisoFalloff =
    surface.engineMode === 'risograph' &&
    risograph.falloff !== 'none' &&
    risograph.falloffStrength > 0;

  const [bgR01, bgG01, bgB01] = getShaderColorFromString(surface.colorBack);
  const bgR = bgR01 * 255;
  const bgG = bgG01 * 255;
  const bgB = bgB01 * 255;

  const totalW = Math.max(1, global.totalWidth);
  const totalH = Math.max(1, global.totalHeight);

  for (let y = 0; y < height; y += 1) {
    const gy = global.offsetY + y;
    const ny = gy / totalH;
    const rowBase = y * width;

    for (let x = 0; x < width; x += 1) {
      const idx = (rowBase + x) * 4;
      const gx = global.offsetX + x;
      const nx = gx / totalW;

      let r = data[idx] ?? 0;
      let g = data[idx + 1] ?? 0;
      let b = data[idx + 2] ?? 0;
      let a = data[idx + 3] ?? 0;

      if (srcCopy && caOffset > 0) {
        const leftX = Math.max(0, x - caOffset);
        const rightX = Math.min(width - 1, x + caOffset);
        r = srcCopy[(rowBase + leftX) * 4] ?? r;
        b = srcCopy[(rowBase + rightX) * 4 + 2] ?? b;
      }

      if (exposureMul !== 1) {
        r *= exposureMul;
        g *= exposureMul;
        b *= exposureMul;
      }

      if (brightOffset !== 0) {
        r += brightOffset;
        g += brightOffset;
        b += brightOffset;
      }

      if (contrastMul !== 1) {
        r = (r - 128) * contrastMul + 128;
        g = (g - 128) * contrastMul + 128;
        b = (b - 128) * contrastMul + 128;
      }

      if (satMul !== 1) {
        const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        r = luma + (r - luma) * satMul;
        g = luma + (g - luma) * satMul;
        b = luma + (b - luma) * satMul;
      }

      if (hasHue) {
        [r, g, b] = rotateHueRgb(r, g, b, cosH, sinH);
      }

      if (postFx.vignette > 0) {
        const vx = (nx - 0.5) * 2;
        const vy = (ny - 0.5) * 2;
        const distSq = vx * vx + vy * vy;
        const vigFactor = Math.max(0, 1 - distSq * postFx.vignette * 0.55);
        r *= vigFactor;
        g *= vigFactor;
        b *= vigFactor;
      }

      if (halftoneStrength > 0) {
        const hx = Math.floor(gx / halftoneCell);
        const hy = Math.floor(gy / halftoneCell);
        const subX = (((gx % halftoneCell) + halftoneCell) % halftoneCell + 0.5) / halftoneCell - 0.5;
        const subY = (((gy % halftoneCell) + halftoneCell) % halftoneCell + 0.5) / halftoneCell - 0.5;
        const cellDist = Math.sqrt(subX * subX + subY * subY) * 1.414;
        const threshold = (getBayer4x4(hx, hy) * 0.65 + cellDist * 0.35) * 255;
        const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        const useLight = luma > threshold;
        const ink = useLight ? halftoneLight : halftoneDark;
        const mixAmt = halftoneStrength * ink.a;
        r = r * (1 - mixAmt) + ink.r * mixAmt;
        g = g * (1 - mixAmt) + ink.g * mixAmt;
        b = b * (1 - mixAmt) + ink.b * mixAmt;
      }

      if (grainAmp > 0) {
        const gsx = Math.floor(gx / grainScale);
        const gsy = Math.floor(gy / grainScale);
        if (postFx.grainMonochrome) {
          const delta = (hash2D(gsx, gsy, seed) - 0.5) * grainAmp;
          r += delta;
          g += delta;
          b += delta;
        } else {
          r += (hash2D(gsx, gsy, seed) - 0.5) * grainAmp;
          g += (hash2D(gsx, gsy, seed + 17) - 0.5) * grainAmp;
          b += (hash2D(gsx, gsy, seed + 53) - 0.5) * grainAmp;
        }
      }

      let combinedMask = skipEdgeSmoothing
        ? 1
        : computeEdgeMaskFactor(nx, ny, gx, gy, seed, edgeSmoothing);

      if (hasRisoFalloff) {
        let density = 1;
        if (risograph.falloff === 'radial') {
          const dx = (nx - 0.5) * 2;
          const dy = (ny - 0.5) * 2;
          const dist = Math.min(1.4, Math.sqrt(dx * dx + dy * dy));
          density = Math.max(0, 1 - dist * risograph.falloffStrength);
        } else {
          density = Math.max(0, 1 - ny * risograph.falloffStrength);
        }
        const bayerKeep = density > getBayer4x4(gx, gy) ? 1 : 0;
        combinedMask *= bayerKeep;
      }

      if (combinedMask < 1) {
        if (surface.transparentBg) {
          a *= combinedMask;
        } else {
          r = bgR + (r - bgR) * combinedMask;
          g = bgG + (g - bgG) * combinedMask;
          b = bgB + (b - bgB) * combinedMask;
        }
      }

      data[idx] = clampByte(r);
      data[idx + 1] = clampByte(g);
      data[idx + 2] = clampByte(b);
      data[idx + 3] = clampByte(a);
    }
  }
}

export function compositeArtboardFrame({
  sourceCanvas,
  targetCtx,
  width,
  height,
  surface,
  designWidth,
  globalRect,
  skipEdgeSmoothing = false,
}: CompositeFrameOptions): void {
  const resolvedGlobal: GlobalTileRect = globalRect ?? {
    offsetX: 0,
    offsetY: 0,
    totalWidth: width,
    totalHeight: height,
  };

  targetCtx.clearRect(0, 0, width, height);
  applyStretchDraw(
    targetCtx,
    sourceCanvas,
    width,
    height,
    surface.transform.stretchX,
    surface.transform.stretchY,
    resolvedGlobal,
  );

  if (surface.engineMode === 'risograph' && surface.risograph.multiColor) {
    applyRisographMultiColor(targetCtx, width, height, surface, resolvedGlobal);
  }

  if (!needsPixelPass(surface, skipEdgeSmoothing)) {
    return;
  }

  const pixelScale = resolvedGlobal.totalWidth / Math.max(1, designWidth);
  const imgData = targetCtx.getImageData(0, 0, width, height);
  processPixelBuffer(
    imgData.data,
    width,
    height,
    surface,
    pixelScale,
    resolvedGlobal,
    skipEdgeSmoothing,
  );
  targetCtx.putImageData(imgData, 0, 0);
}

export function applyEdgeSmoothingToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  edgeSmoothing: EdgeSmoothingParams,
  transparentBg: boolean,
  colorBack: string,
  seed: number,
  globalRect?: GlobalTileRect,
): void {
  if (edgeSmoothing.maskType === 'none' || edgeSmoothing.featherWidth <= 0) {
    return;
  }
  const resolvedGlobal: GlobalTileRect = globalRect ?? {
    offsetX: 0,
    offsetY: 0,
    totalWidth: width,
    totalHeight: height,
  };
  const totalW = Math.max(1, resolvedGlobal.totalWidth);
  const totalH = Math.max(1, resolvedGlobal.totalHeight);
  const [bgR01, bgG01, bgB01] = getShaderColorFromString(colorBack);
  const bgR = bgR01 * 255;
  const bgG = bgG01 * 255;
  const bgB = bgB01 * 255;

  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  for (let y = 0; y < height; y += 1) {
    const gy = resolvedGlobal.offsetY + y;
    const ny = gy / totalH;
    const rowBase = y * width;

    for (let x = 0; x < width; x += 1) {
      const idx = (rowBase + x) * 4;
      const gx = resolvedGlobal.offsetX + x;
      const nx = gx / totalW;
      const mask = computeEdgeMaskFactor(nx, ny, gx, gy, seed, edgeSmoothing);
      if (mask >= 0.999) continue;

      if (transparentBg) {
        data[idx + 3] = clampByte((data[idx + 3] ?? 0) * mask);
      } else {
        data[idx] = clampByte(bgR + ((data[idx] ?? 0) - bgR) * mask);
        data[idx + 1] = clampByte(bgG + ((data[idx + 1] ?? 0) - bgG) * mask);
        data[idx + 2] = clampByte(bgB + ((data[idx + 2] ?? 0) - bgB) * mask);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

export function isPostFxNeutral(postFx: PostFxParams): boolean {
  return (
    postFx.grainIntensity === 0 &&
    postFx.exposure === 0 &&
    postFx.brightness === 0 &&
    postFx.contrast === 1 &&
    postFx.saturation === 1 &&
    postFx.hueShift === 0 &&
    postFx.chromaticAberration === 0 &&
    postFx.vignette === 0 &&
    postFx.halftoneOverlay === 0
  );
}
