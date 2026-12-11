import { ShaderMount } from '@paper-design/shaders';
import { hexToRgba } from '../lib/colorMath.ts';
import { compositeArtboardFrame } from './postFxPipeline.ts';
import { applyStrokeConfig, createShapePath } from './shapeGeometry.ts';
import {
  buildShaderDescriptor,
  ensureNoiseTextureLoaded,
  resolveShaderBackdropImage,
} from './shaderConfig.ts';
import { drawTextCheckboxOverlay, renderTextMaskCanvas } from './textRenderer.ts';
import type { BooleanOp, LayerShaderSurface, ShapeLayer } from '../types/studio.ts';

function nextAnimationFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

export async function waitForMountSize(
  mount: ShaderMount,
  expectedWidth: number,
  expectedHeight: number,
): Promise<void> {
  for (let i = 0; i < 24; i += 1) {
    await nextAnimationFrame();
    if (
      Math.abs(mount.canvasElement.width - expectedWidth) <= 3 &&
      Math.abs(mount.canvasElement.height - expectedHeight) <= 3
    ) {
      await nextAnimationFrame();
      return;
    }
  }
}

export function isBackdropRefractionLayer(layer: ShapeLayer): boolean {
  if (layer.fillType !== 'shader') return false;
  const m = layer.surface.engineMode;
  return (
    m === 'fluted' ||
    m === 'water' ||
    m === 'lens' ||
    (m === 'liquid' && (layer.surface.liquid.transparentGlass || layer.surface.liquid.plainGlass))
  );
}

export function renderPlainAppleGlassCanvas(
  surface: LayerShaderSurface,
  renderWidth: number,
  renderHeight: number,
  designWidth: number,
  backdropImage?: HTMLImageElement,
): HTMLCanvasElement {
  const width = Math.max(16, Math.round(renderWidth));
  const height = Math.max(16, Math.round(renderHeight));

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = width;
  srcCanvas.height = height;
  const sCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
  if (sCtx) {
    const blurPx =
      Math.max(0, surface.liquid.backdropBlur) * (width / Math.max(1, designWidth));
    if (backdropImage && backdropImage.naturalWidth > 0) {
      sCtx.save();
      if (blurPx >= 0.4) {
        sCtx.filter = `blur(${blurPx.toFixed(1)}px)`;
      }
      const pad = blurPx >= 0.4 ? Math.ceil(blurPx * 2) : 0;
      sCtx.drawImage(
        backdropImage,
        0,
        0,
        backdropImage.naturalWidth,
        backdropImage.naturalHeight,
        -pad,
        -pad,
        width + pad * 2,
        height + pad * 2,
      );
      sCtx.filter = 'none';
      sCtx.restore();
    } else {
      sCtx.fillStyle = surface.transparentBg ? 'rgba(255,255,255,0.08)' : surface.colorBack;
      sCtx.fillRect(0, 0, width, height);
    }
  }

  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = width;
  rawCanvas.height = height;
  const rCtx = rawCanvas.getContext('2d', { willReadFrequently: true });
  if (!rCtx || !sCtx) return srcCanvas;

  const src = sCtx.getImageData(0, 0, width, height).data;
  const dstImg = rCtx.createImageData(width, height);
  const dst = dstImg.data;

  const tintHex = surface.colors[0]?.hex ?? '#FFFFFF';
  const tint = hexToRgba(tintHex);
  const rimStart = Math.max(0.18, 1 - (0.16 + surface.liquid.contour * 0.4));
  const rimSpan = Math.max(0.01, 1 - rimStart);
  const refractScale = Math.max(0, Math.min(1, surface.liquid.refraction));
  const lightRad = (surface.liquid.angle * Math.PI) / 180;
  const lx = Math.cos(lightRad);
  const ly = Math.sin(lightRad);
  const frostLift = surface.liquid.softness * 22;

  const sampleByte = (u: number, v: number, ch: number): number => {
    const px = Math.max(0, Math.min(width - 1, Math.round((u * 0.5 + 0.5) * (width - 1))));
    const py = Math.max(0, Math.min(height - 1, Math.round((v * 0.5 + 0.5) * (height - 1))));
    return src[(py * width + px) * 4 + ch] ?? 0;
  };

  for (let y = 0; y < height; y += 1) {
    const ny = height > 1 ? (y / (height - 1)) * 2 - 1 : 0;
    const rowOffset = y * width;

    for (let x = 0; x < width; x += 1) {
      const nx = width > 1 ? (x / (width - 1)) * 2 - 1 : 0;
      const idx = (rowOffset + x) * 4;

      const superDist = Math.pow(
        Math.pow(Math.abs(nx), 2.4) + Math.pow(Math.abs(ny), 2.4),
        1 / 2.4,
      );
      const r = Math.min(1.2, superDist);
      const edgeT = r > rimStart ? Math.min(1, (r - rimStart) / rimSpan) : 0;

      const mag = Math.hypot(nx, ny) || 1;
      const ux = nx / mag;
      const uy = ny / mag;

      const bend =
        refractScale * 0.14 * edgeT * edgeT +
        refractScale * 0.025 * Math.min(1, r);
      const dispR = edgeT * edgeT * surface.liquid.shiftRed * 0.018;
      const dispB = edgeT * edgeT * surface.liquid.shiftBlue * 0.018;

      const rr = sampleByte(nx - ux * (bend + dispR), ny - uy * (bend + dispR), 0);
      const gg = sampleByte(nx - ux * bend, ny - uy * bend, 1);
      const bb = sampleByte(nx - ux * (bend - dispB), ny - uy * (bend - dispB), 2);
      const aa = sampleByte(nx - ux * bend, ny - uy * bend, 3);

      const dotPrimary = Math.max(0, ux * lx + uy * ly);
      const dotBounce = Math.max(0, -(ux * lx + uy * ly));
      const spec = Math.pow(edgeT, 1.75) * (dotPrimary * 0.58 + dotBounce * 0.22);
      const innerSheen = (1 - Math.min(1, r)) * 0.03;
      const lift = frostLift + spec * 255 + innerSheen * 255;

      const outR = Math.min(255, rr * 0.94 + tint.r * 0.06 + lift);
      const outG = Math.min(255, gg * 0.94 + tint.g * 0.06 + lift);
      const outB = Math.min(255, bb * 0.94 + tint.b * 0.06 + lift);
      const outA = Math.min(
        255,
        Math.max(aa, Math.round(spec * 210 + surface.liquid.softness * 34)),
      );

      dst[idx] = outR;
      dst[idx + 1] = outG;
      dst[idx + 2] = outB;
      dst[idx + 3] = outA;
    }
  }

  rCtx.putImageData(dstImg, 0, 0);
  return rawCanvas;
}

export async function captureBackdropImage(
  artboardCanvas: HTMLCanvasElement,
  layer: ShapeLayer,
  scaleX: number,
  scaleY: number,
  maxDim = 1024,
): Promise<HTMLImageElement> {
  const rawW = Math.max(16, Math.round(layer.width * scaleX));
  const rawH = Math.max(16, Math.round(layer.height * scaleY));
  const capScale = Math.min(1, maxDim / Math.max(rawW, rawH));
  const outW = Math.max(16, Math.round(rawW * capScale));
  const outH = Math.max(16, Math.round(rawH * capScale));

  const scratch = document.createElement('canvas');
  scratch.width = outW;
  scratch.height = outH;
  const sCtx = scratch.getContext('2d');
  if (sCtx) {
    sCtx.save();
    sCtx.translate(outW * 0.5, outH * 0.5);
    sCtx.scale(capScale, capScale);
    if (layer.rotation !== 0) {
      sCtx.rotate((-layer.rotation * Math.PI) / 180);
    }
    sCtx.drawImage(artboardCanvas, -layer.x * scaleX, -layer.y * scaleY);
    sCtx.restore();
  }

  const img = new Image();
  img.src = scratch.toDataURL('image/png');
  if (typeof img.decode === 'function') {
    await img.decode().catch(() => {});
  } else if (!img.complete) {
    await new Promise<void>((resolve) => {
      img.addEventListener('load', () => resolve(), { once: true });
      img.addEventListener('error', () => resolve(), { once: true });
    });
  }
  return img;
}

export async function renderSurfaceToCanvas(
  surface: LayerShaderSurface,
  renderWidth: number,
  renderHeight: number,
  designWidth: number,
  designHeight: number,
  backdropImage?: HTMLImageElement,
): Promise<HTMLCanvasElement> {
  await ensureNoiseTextureLoaded();
  const resolvedBackdrop = await resolveShaderBackdropImage(
    surface,
    renderWidth,
    renderHeight,
    backdropImage,
  );

  const width = Math.max(16, Math.round(renderWidth));
  const height = Math.max(16, Math.round(renderHeight));

  const outputCanvas = document.createElement('canvas');
  outputCanvas.width = width;
  outputCanvas.height = height;
  const outputCtx = outputCanvas.getContext('2d', { willReadFrequently: true });
  if (!outputCtx) {
    throw new Error('Could not initialize 2D layer canvas context.');
  }

  if (surface.engineMode === 'liquid' && surface.liquid.plainGlass) {
    const appleGlass = renderPlainAppleGlassCanvas(
      surface,
      width,
      height,
      designWidth,
      resolvedBackdrop,
    );
    compositeArtboardFrame({
      sourceCanvas: appleGlass,
      targetCtx: outputCtx,
      width,
      height,
      surface,
      designWidth,
    });
    return outputCanvas;
  }

  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '0';
  host.style.top = '0';
  host.style.width = `${width}px`;
  host.style.height = `${height}px`;
  host.style.opacity = '0';
  host.style.pointerEvents = 'none';
  host.style.zIndex = '-1';
  host.setAttribute('aria-hidden', 'true');
  document.body.appendChild(host);

  const frameTime = surface.motion.frame + surface.motion.seed * 1000;
  const descriptor = buildShaderDescriptor(
    surface,
    {
      renderWidth: width,
      renderHeight: height,
      designWidth,
      designHeight,
    },
    undefined,
    resolvedBackdrop,
  );

  const mount = new ShaderMount(
    host,
    descriptor.fragmentShader,
    descriptor.uniforms,
    { preserveDrawingBuffer: true, alpha: true, premultipliedAlpha: true },
    0,
    frameTime,
    1,
    width * height,
  );

  try {
    await waitForMountSize(mount, width, height);

    if (
      surface.engineMode === 'liquid' &&
      surface.liquid.transparentGlass &&
      resolvedBackdrop
    ) {
      // Composite refracted scene behind transparent liquid glass highlights (Paper Shaders mask style)
      const shaderBuf = document.createElement('canvas');
      shaderBuf.width = width;
      shaderBuf.height = height;
      const sCtx = shaderBuf.getContext('2d', { willReadFrequently: true });
      if (sCtx) {
        compositeArtboardFrame({
          sourceCanvas: mount.canvasElement,
          targetCtx: sCtx,
          width,
          height,
          surface,
          designWidth,
        });
      }

      const refZoom = 1 + Math.max(0, Math.min(1, surface.liquid.refraction)) * 0.24;
      const dispShiftX = surface.liquid.shiftRed * Math.min(8, width * 0.012);
      const dispShiftY = surface.liquid.shiftBlue * Math.min(8, height * 0.012);
      const blurPx = Math.max(0, surface.liquid.backdropBlur) * (width / Math.max(1, designWidth));
      const drawScaled = (dx: number, dy: number, z: number, alpha: number, blurAmt: number) => {
        const sw = width / z;
        const sh = height / z;
        const sx = (width - sw) * 0.5;
        const sy = (height - sh) * 0.5;
        outputCtx.save();
        outputCtx.globalAlpha = alpha;
        if (blurAmt >= 0.4) {
          outputCtx.filter = `blur(${blurAmt.toFixed(1)}px)`;
        }
        const padMargin = blurAmt >= 0.4 ? blurAmt * 2 : 0;
        outputCtx.drawImage(
          resolvedBackdrop,
          0,
          0,
          resolvedBackdrop.naturalWidth,
          resolvedBackdrop.naturalHeight,
          dx - (sx * z) * 0.15 - padMargin,
          dy - (sy * z) * 0.15 - padMargin,
          width + (width - sw) * 0.3 + padMargin * 2,
          height + (height - sh) * 0.3 + padMargin * 2,
        );
        outputCtx.filter = 'none';
        outputCtx.restore();
      };

      drawScaled(0, 0, refZoom, 1, blurPx);
      if (Math.abs(dispShiftX) > 0.2 || Math.abs(dispShiftY) > 0.2) {
        drawScaled(dispShiftX, dispShiftY, refZoom * 1.015, 0.22, blurPx);
      }

      outputCtx.save();
      outputCtx.globalCompositeOperation = 'screen';
      outputCtx.globalAlpha = Math.max(0.4, Math.min(1, 0.55 + surface.liquid.contour * 0.45));
      outputCtx.drawImage(shaderBuf, 0, 0);
      outputCtx.restore();
    } else {
      compositeArtboardFrame({
        sourceCanvas: mount.canvasElement,
        targetCtx: outputCtx,
        width,
        height,
        surface,
        designWidth,
      });
    }
  } finally {
    mount.dispose();
    host.remove();
  }

  return outputCanvas;
}

export async function renderLayerFillCanvas(
  layer: ShapeLayer,
  pixelW: number,
  pixelH: number,
  backdropImage?: HTMLImageElement,
): Promise<HTMLCanvasElement> {
  const width = Math.max(16, Math.round(pixelW));
  const height = Math.max(16, Math.round(pixelH));

  if (layer.fillType === 'shader') {
    return renderSurfaceToCanvas(
      layer.surface,
      width,
      height,
      layer.width,
      layer.height,
      backdropImage,
    );
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  if (layer.fillType === 'solid') {
    const rgba = hexToRgba(layer.solidColor);
    ctx.fillStyle = `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${rgba.a})`;
    ctx.fillRect(0, 0, width, height);
    return canvas;
  }

  const stops = layer.surface.colors;
  if (layer.fillType === 'radial-gradient') {
    const cx = width * 0.5;
    const cy = height * 0.5;
    const radius = Math.max(width, height) * 0.55;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    const denom = Math.max(1, stops.length - 1);
    stops.forEach((s, idx) => grad.addColorStop(idx / denom, s.hex));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    return canvas;
  }

  const rad = (layer.gradientAngle * Math.PI) / 180;
  const dx = Math.cos(rad) * width * 0.5;
  const dy = Math.sin(rad) * height * 0.5;
  const cx = width * 0.5;
  const cy = height * 0.5;
  const grad = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
  const denom = Math.max(1, stops.length - 1);
  stops.forEach((s, idx) => grad.addColorStop(idx / denom, s.hex));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  return canvas;
}

const fillCanvasIds = new WeakMap<HTMLCanvasElement, number>();
let nextFillCanvasId = 1;

function getFillCanvasId(canvas: HTMLCanvasElement): number {
  let id = fillCanvasIds.get(canvas);
  if (id === undefined) {
    id = nextFillCanvasId;
    nextFillCanvasId += 1;
    fillCanvasIds.set(canvas, id);
  }
  return id;
}

interface CachedTextDraw {
  canvas: HTMLCanvasElement;
  drawW: number;
  drawH: number;
}

const textCompositeCache = new Map<string, CachedTextDraw>();

function getCompositeOp(op: BooleanOp): GlobalCompositeOperation {
  switch (op) {
    case 'subtract':
      return 'destination-out';
    case 'intersect':
      return 'destination-in';
    case 'union':
      return 'source-over';
    case 'exclude':
      return 'xor';
  }
}

function drawBooleanLayerOntoArtboard(
  ctx: CanvasRenderingContext2D,
  layer: ShapeLayer,
  fillCanvas: HTMLCanvasElement,
  scaleX: number,
  scaleY: number,
): void {
  const ops = layer.booleanOps ?? [];
  const w = Math.max(2, layer.width * scaleX);
  const h = Math.max(2, layer.height * scaleY);
  const cx = layer.x * scaleX;
  const cy = layer.y * scaleY;
  const scaleAvg = (scaleX + scaleY) * 0.5;

  const isCompound = ops[0]?.isBase === true;
  if (isCompound) {
    const scaleFactorX = layer.width / Math.max(1, layer.compoundSize?.width ?? layer.width);
    const scaleFactorY = layer.height / Math.max(1, layer.compoundSize?.height ?? layer.height);
    const effScaleX = scaleX * scaleFactorX;
    const effScaleY = scaleY * scaleFactorY;
    const effScaleAvg = (effScaleX + effScaleY) * 0.5;

    const maskW = Math.max(8, Math.min(4096, Math.ceil(w)));
    const maskH = Math.max(8, Math.min(4096, Math.ceil(h)));
    const originX = maskW * 0.5;
    const originY = maskH * 0.5;

    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = maskW;
    maskCanvas.height = maskH;
    const mCtx = maskCanvas.getContext('2d');
    if (!mCtx) return;

    for (const op of ops) {
      const ow = Math.max(2, op.width * effScaleX);
      const oh = Math.max(2, op.height * effScaleY);
      mCtx.save();
      mCtx.globalCompositeOperation = op.isBase ? 'source-over' : getCompositeOp(op.op);
      mCtx.translate(originX + op.relX * effScaleX, originY + op.relY * effScaleY);
      if (op.rotation !== 0) {
        mCtx.rotate((op.rotation * Math.PI) / 180);
      }

      if (op.kind === 'text') {
        const tempLayer: ShapeLayer = {
          ...layer,
          kind: 'text',
          width: op.width,
          height: op.height,
          strokeWidth: 0,
          text: op.text,
        };
        const opMask = renderTextMaskCanvas(tempLayer, effScaleX, effScaleY, 'fill');
        mCtx.drawImage(opMask.canvas, -ow * 0.5, -oh * 0.5, ow, opMask.heightPx);
      } else {
        const opPath = createShapePath(op.shape, ow, oh, {
          cornerRadius: op.cornerRadius * effScaleAvg,
          sides: op.sides,
          innerRadiusRatio: op.innerRadiusRatio,
          apexOffset: op.apexOffset,
        });
        mCtx.fillStyle = '#FFFFFF';
        mCtx.fill(opPath, 'evenodd');
      }
      mCtx.restore();
    }

    mCtx.save();
    mCtx.globalCompositeOperation = 'source-in';
    mCtx.drawImage(fillCanvas, 0, 0, maskW, maskH);
    mCtx.restore();

    ctx.save();
    ctx.translate(cx, cy);
    if (layer.rotation !== 0) {
      ctx.rotate((layer.rotation * Math.PI) / 180);
    }
    ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
    ctx.globalCompositeOperation = layer.blendMode;
    ctx.drawImage(maskCanvas, -maskW * 0.5, -maskH * 0.5, maskW, maskH);
    ctx.restore();
    return;
  }

  let minX = -w * 0.5;
  let maxX = w * 0.5;
  let minY = -h * 0.5;
  let maxY = h * 0.5;

  for (const op of ops) {
    const ox = op.relX * scaleX;
    const oy = op.relY * scaleY;
    const ow = op.width * scaleX;
    const oh = op.height * scaleY;
    const rad = (op.rotation * Math.PI) / 180;
    const ex = Math.abs(ow * 0.5 * Math.cos(rad)) + Math.abs(oh * 0.5 * Math.sin(rad));
    const ey = Math.abs(ow * 0.5 * Math.sin(rad)) + Math.abs(oh * 0.5 * Math.cos(rad));
    minX = Math.min(minX, ox - ex);
    maxX = Math.max(maxX, ox + ex);
    minY = Math.min(minY, oy - ey);
    maxY = Math.max(maxY, oy + ey);
  }

  const maskW = Math.max(8, Math.min(4096, Math.ceil(maxX - minX)));
  const maskH = Math.max(8, Math.min(4096, Math.ceil(maxY - minY)));
  const originX = -minX;
  const originY = -minY;

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = maskW;
  maskCanvas.height = maskH;
  const mCtx = maskCanvas.getContext('2d');
  if (!mCtx) return;

  // Draw base host silhouette
  mCtx.save();
  mCtx.translate(originX, originY);
  if (layer.kind === 'text') {
    const hostMask = renderTextMaskCanvas(layer, scaleX, scaleY, 'fill');
    mCtx.drawImage(hostMask.canvas, -w * 0.5, -h * 0.5, w, hostMask.heightPx);
  } else {
    const hostPath = createShapePath(layer.shape, w, h, {
      cornerRadius: layer.cornerRadius * scaleAvg,
      sides: layer.sides,
      innerRadiusRatio: layer.innerRadiusRatio,
      apexOffset: layer.apexOffset,
    });
    mCtx.fillStyle = '#FFFFFF';
    mCtx.fill(hostPath, 'evenodd');
  }
  mCtx.restore();

  // Apply boolean operations bottom-to-top in host's local space
  for (const op of ops) {
    const ow = Math.max(2, op.width * scaleX);
    const oh = Math.max(2, op.height * scaleY);
    mCtx.save();
    mCtx.globalCompositeOperation = getCompositeOp(op.op);
    mCtx.translate(originX + op.relX * scaleX, originY + op.relY * scaleY);
    if (op.rotation !== 0) {
      mCtx.rotate((op.rotation * Math.PI) / 180);
    }

    if (op.kind === 'text') {
      const tempLayer: ShapeLayer = {
        ...layer,
        kind: 'text',
        width: op.width,
        height: op.height,
        text: op.text,
      };
      const opMask = renderTextMaskCanvas(tempLayer, scaleX, scaleY, 'fill');
      mCtx.drawImage(opMask.canvas, -ow * 0.5, -oh * 0.5, ow, opMask.heightPx);
    } else {
      const opPath = createShapePath(op.shape, ow, oh, {
        cornerRadius: op.cornerRadius * scaleAvg,
        sides: op.sides,
        innerRadiusRatio: op.innerRadiusRatio,
        apexOffset: op.apexOffset,
      });
      mCtx.fillStyle = '#FFFFFF';
      mCtx.fill(opPath, 'evenodd');
    }
    mCtx.restore();
  }

  // Paint host fill within boolean mask
  mCtx.save();
  mCtx.globalCompositeOperation = 'source-in';
  mCtx.drawImage(fillCanvas, originX - w * 0.5, originY - h * 0.5, w, h);
  mCtx.restore();

  ctx.save();
  ctx.translate(cx, cy);
  if (layer.rotation !== 0) {
    ctx.rotate((layer.rotation * Math.PI) / 180);
  }
  ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
  ctx.globalCompositeOperation = layer.blendMode;
  ctx.drawImage(maskCanvas, -originX, -originY, maskW, maskH);
  ctx.restore();
}

export function drawLayerOntoArtboard(
  ctx: CanvasRenderingContext2D,
  layer: ShapeLayer,
  fillCanvas: HTMLCanvasElement,
  scaleX: number,
  scaleY: number,
): void {
  if (!layer.visible || layer.opacity <= 0) return;

  if (layer.booleanOps && layer.booleanOps.length > 0) {
    drawBooleanLayerOntoArtboard(ctx, layer, fillCanvas, scaleX, scaleY);
    return;
  }

  const w = Math.max(2, layer.width * scaleX);
  const h = Math.max(2, layer.height * scaleY);
  const cx = layer.x * scaleX;
  const cy = layer.y * scaleY;
  const scaleAvg = (scaleX + scaleY) * 0.5;

  if (layer.kind === 'text') {
    const fillId = getFillCanvasId(fillCanvas);
    const cacheKey = `${layer.id}|${fillId}|${w.toFixed(1)}x${h.toFixed(1)}|${layer.strokeColor}|${layer.strokeWidth}|${layer.strokeStyle}|${layer.strokeDashLength}|${layer.strokeDashGap}|${layer.strokeDashOffset}|${layer.strokeCap}|${layer.strokeJoin}|${JSON.stringify(layer.text)}`;
    let cached = textCompositeCache.get(cacheKey);
    if (!cached) {
      const maskRes = renderTextMaskCanvas(layer, scaleX, scaleY, 'fill');
      const maskCanvas = maskRes.canvas;
      const maskCtx = maskCanvas.getContext('2d');
      if (maskCtx) {
        maskCtx.globalCompositeOperation = 'source-in';
        maskCtx.drawImage(fillCanvas, 0, 0, maskCanvas.width, maskCanvas.height);

        if (layer.strokeWidth > 0) {
          const strokeRes = renderTextMaskCanvas(layer, scaleX, scaleY, 'stroke');
          maskCtx.globalCompositeOperation = 'source-over';
          maskCtx.drawImage(strokeRes.canvas, 0, 0, maskCanvas.width, maskCanvas.height);
        }

        drawTextCheckboxOverlay(maskCtx, layer, scaleX, scaleY);
      }
      cached = { canvas: maskCanvas, drawW: w, drawH: maskRes.heightPx };
      if (textCompositeCache.size >= 32) {
        const firstKey = textCompositeCache.keys().next().value;
        if (firstKey !== undefined) textCompositeCache.delete(firstKey);
      }
      textCompositeCache.set(cacheKey, cached);
    }

    ctx.save();
    ctx.translate(cx, cy);
    if (layer.rotation !== 0) {
      ctx.rotate((layer.rotation * Math.PI) / 180);
    }
    ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
    ctx.globalCompositeOperation = layer.blendMode;
    ctx.drawImage(cached.canvas, -w * 0.5, -h * 0.5, cached.drawW, cached.drawH);
    ctx.restore();
    return;
  }

  const path = createShapePath(layer.shape, w, h, {
    cornerRadius: layer.cornerRadius * scaleAvg,
    sides: layer.sides,
    innerRadiusRatio: layer.innerRadiusRatio,
    apexOffset: layer.apexOffset,
  });

  ctx.save();
  ctx.translate(cx, cy);
  if (layer.rotation !== 0) {
    ctx.rotate((layer.rotation * Math.PI) / 180);
  }
  ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
  ctx.globalCompositeOperation = layer.blendMode;

  ctx.save();
  ctx.clip(path, 'evenodd');
  ctx.drawImage(fillCanvas, -w * 0.5, -h * 0.5, w, h);
  ctx.restore();

  if (layer.strokeWidth > 0) {
    applyStrokeConfig(ctx, layer, scaleAvg);
    ctx.stroke(path);
  }

  ctx.restore();
}

export function getLayerFillFingerprint(layer: ShapeLayer): string {
  if (layer.fillType === 'solid') {
    return `solid|${layer.solidColor}`;
  }
  if (layer.fillType === 'linear-gradient' || layer.fillType === 'radial-gradient') {
    const stops = layer.surface.colors.map((c) => c.hex).join(',');
    return `${layer.fillType}|${layer.gradientAngle}|${stops}`;
  }
  const s = layer.surface;
  const refracts = isBackdropRefractionLayer(layer);
  return JSON.stringify({
    e: s.engineMode,
    cb: s.colorBack,
    tb: s.transparentBg,
    c: s.colors.map((x) => x.hex),
    co: s.contour,
    wa: s.warp,
    me: s.mesh,
    ri: s.risograph,
    li: s.liquid,
    sm: s.smoke,
    sw: s.swirl,
    ne: s.neuro,
    fl: s.fluted,
    wt: s.water,
    ln: s.lens,
    tf: s.transform,
    mo: { f: s.motion.frame, sd: s.motion.seed },
    ed: s.edgeSmoothing,
    fx: s.postFx,
    ar: Number((layer.width / Math.max(1, layer.height)).toFixed(3)),
    pos: refracts ? [layer.x, layer.y, layer.width, layer.height, layer.rotation] : undefined,
  });
}
