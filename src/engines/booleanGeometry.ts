import { createShapePath, getLayerWorldBounds } from './shapeGeometry.ts';
import { renderTextMaskCanvas } from './textRenderer.ts';
import type { BooleanOp, BooleanOperand, ShapeLayer } from '../types/studio.ts';

export interface CompoundBooleanResult {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  compoundSize: { width: number; height: number };
  booleanOps: BooleanOperand[];
}

function toCompositeMode(op: BooleanOp): GlobalCompositeOperation {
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

function flattenLayerToWorldOperands(
  layer: ShapeLayer,
  overrideOp: BooleanOp,
  treatFirstAsBase: boolean,
): BooleanOperand[] {
  const existing = layer.booleanOps ?? [];
  if (existing.length > 0 && existing[0]?.isBase) {
    const scaleX = layer.width / Math.max(1, layer.compoundSize?.width ?? layer.width);
    const scaleY = layer.height / Math.max(1, layer.compoundSize?.height ?? layer.height);
    const rad = (layer.rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    return existing.map((operand, idx) => {
      const lx = operand.relX * scaleX;
      const ly = operand.relY * scaleY;
      return {
        ...operand,
        op: idx === 0 ? overrideOp : operand.op,
        isBase: idx === 0 ? treatFirstAsBase : false,
        relX: layer.x + lx * cos - ly * sin,
        relY: layer.y + lx * sin + ly * cos,
        width: operand.width * scaleX,
        height: operand.height * scaleY,
        rotation: operand.rotation + layer.rotation,
        text: { ...operand.text },
      };
    });
  }

  return [
    {
      op: overrideOp,
      isBase: treatFirstAsBase,
      kind: layer.kind,
      shape: layer.shape,
      relX: layer.x,
      relY: layer.y,
      width: layer.width,
      height: layer.height,
      rotation: layer.rotation,
      cornerRadius: layer.cornerRadius,
      sides: layer.sides,
      innerRadiusRatio: layer.innerRadiusRatio,
      apexOffset: layer.apexOffset,
      text: { ...layer.text },
    },
  ];
}

export function computeCompoundBooleanResult(
  orderedLayers: ShapeLayer[],
  op: BooleanOp,
): CompoundBooleanResult | null {
  if (orderedLayers.length < 2) return null;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const layer of orderedLayers) {
    const b = getLayerWorldBounds(layer);
    if (b.minX < minX) minX = b.minX;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxY > maxY) maxY = b.maxY;
  }

  const worldOps: BooleanOperand[] = [];
  orderedLayers.forEach((layer, idx) => {
    const items = flattenLayerToWorldOperands(layer, op, idx === 0);
    worldOps.push(...items);
  });

  // Render at high precision in world bounds to measure exact visible silhouette pixels
  const spanW = Math.max(8, maxX - minX);
  const spanH = Math.max(8, maxY - minY);
  const sampleScale = Math.min(1, 512 / Math.max(spanW, spanH));
  const canvasW = Math.max(8, Math.ceil(spanW * sampleScale) + 4);
  const canvasH = Math.max(8, Math.ceil(spanH * sampleScale) + 4);
  const padOffsetX = 2;
  const padOffsetY = 2;

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  const hostLayer = orderedLayers[0];
  if (!hostLayer) return null;

  for (const operand of worldOps) {
    const ow = Math.max(2, operand.width * sampleScale);
    const oh = Math.max(2, operand.height * sampleScale);
    ctx.save();
    ctx.globalCompositeOperation = operand.isBase ? 'source-over' : toCompositeMode(operand.op);
    ctx.translate(
      padOffsetX + (operand.relX - minX) * sampleScale,
      padOffsetY + (operand.relY - minY) * sampleScale,
    );
    if (operand.rotation !== 0) {
      ctx.rotate((operand.rotation * Math.PI) / 180);
    }

    if (operand.kind === 'text') {
      const temp: ShapeLayer = {
        ...hostLayer,
        kind: 'text',
        width: operand.width,
        height: operand.height,
        strokeWidth: 0,
        text: operand.text,
      };
      const mask = renderTextMaskCanvas(temp, sampleScale, sampleScale, 'fill');
      ctx.drawImage(mask.canvas, -ow * 0.5, -oh * 0.5, ow, mask.heightPx);
    } else {
      const path = createShapePath(operand.shape, ow, oh, {
        cornerRadius: operand.cornerRadius * sampleScale,
        sides: operand.sides,
        innerRadiusRatio: operand.innerRadiusRatio,
        apexOffset: operand.apexOffset,
      });
      ctx.fillStyle = '#FFFFFF';
      ctx.fill(path, 'evenodd');
    }
    ctx.restore();
  }

  const pixels = ctx.getImageData(0, 0, canvasW, canvasH).data;
  let pxMinX = canvasW;
  let pxMaxX = -1;
  let pxMinY = canvasH;
  let pxMaxY = -1;

  for (let py = 0; py < canvasH; py += 1) {
    const row = py * canvasW;
    for (let px = 0; px < canvasW; px += 1) {
      if ((pixels[(row + px) * 4 + 3] ?? 0) > 10) {
        if (px < pxMinX) pxMinX = px;
        if (px > pxMaxX) pxMaxX = px;
        if (py < pxMinY) pxMinY = py;
        if (py > pxMaxY) pxMaxY = py;
      }
    }
  }

  if (pxMaxX < pxMinX || pxMaxY < pxMinY) {
    return null;
  }

  const worldMinX = minX + (pxMinX - padOffsetX) / sampleScale;
  const worldMaxX = minX + (pxMaxX + 1 - padOffsetX) / sampleScale;
  const worldMinY = minY + (pxMinY - padOffsetY) / sampleScale;
  const worldMaxY = minY + (pxMaxY + 1 - padOffsetY) / sampleScale;

  const newW = Math.max(24, Math.round(worldMaxX - worldMinX));
  const newH = Math.max(24, Math.round(worldMaxY - worldMinY));
  const newX = Math.round((worldMinX + worldMaxX) * 0.5);
  const newY = Math.round((worldMinY + worldMaxY) * 0.5);

  const normalizedOperands: BooleanOperand[] = worldOps.map((operand) => ({
    ...operand,
    relX: operand.relX - newX,
    relY: operand.relY - newY,
    text: { ...operand.text },
  }));

  return {
    x: newX,
    y: newY,
    width: newW,
    height: newH,
    rotation: 0,
    compoundSize: { width: newW, height: newH },
    booleanOps: normalizedOperands,
  };
}
