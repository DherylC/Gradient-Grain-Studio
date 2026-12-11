import { getLayerWorldBounds } from '../engines/shapeGeometry.ts';
import type { ShapeLayer } from '../types/studio.ts';

export interface SnapGuide {
  axis: 'x' | 'y';
  pos: number;
  start: number;
  end: number;
}

export interface SnapResult {
  x: number;
  y: number;
  guides: SnapGuide[];
}

interface AxisTarget {
  pos: number;
  minSpan: number;
  maxSpan: number;
}

export function computeSnapGuides(
  movingLayer: ShapeLayer,
  candidateX: number,
  candidateY: number,
  otherLayers: ShapeLayer[],
  canvasSize: { width: number; height: number },
  thresholdArtboardPx: number,
): SnapResult {
  const hw = movingLayer.width * 0.5;
  const hh = movingLayer.height * 0.5;

  const xTargets: AxisTarget[] = [
    { pos: 0, minSpan: 0, maxSpan: canvasSize.height },
    { pos: canvasSize.width * 0.5, minSpan: 0, maxSpan: canvasSize.height },
    { pos: canvasSize.width, minSpan: 0, maxSpan: canvasSize.height },
  ];

  const yTargets: AxisTarget[] = [
    { pos: 0, minSpan: 0, maxSpan: canvasSize.width },
    { pos: canvasSize.height * 0.5, minSpan: 0, maxSpan: canvasSize.width },
    { pos: canvasSize.height, minSpan: 0, maxSpan: canvasSize.width },
  ];

  for (const other of otherLayers) {
    if (other.id === movingLayer.id || !other.visible) continue;
    const ohw = other.width * 0.5;
    const ohh = other.height * 0.5;
    const oMinY = other.y - ohh;
    const oMaxY = other.y + ohh;
    const oMinX = other.x - ohw;
    const oMaxX = other.x + ohw;

    xTargets.push(
      { pos: other.x - ohw, minSpan: oMinY, maxSpan: oMaxY },
      { pos: other.x, minSpan: oMinY, maxSpan: oMaxY },
      { pos: other.x + ohw, minSpan: oMinY, maxSpan: oMaxY },
    );
    yTargets.push(
      { pos: other.y - ohh, minSpan: oMinX, maxSpan: oMaxX },
      { pos: other.y, minSpan: oMinX, maxSpan: oMaxX },
      { pos: other.y + ohh, minSpan: oMinX, maxSpan: oMaxX },
    );
  }

  let bestDx = thresholdArtboardPx + 1;
  let snappedX = candidateX;
  let guideX: SnapGuide | null = null;

  const movingXEdges = [candidateX - hw, candidateX, candidateX + hw];
  for (const edgeX of movingXEdges) {
    for (const target of xTargets) {
      const dist = Math.abs(target.pos - edgeX);
      if (dist < bestDx && dist <= thresholdArtboardPx) {
        bestDx = dist;
        snappedX = candidateX + (target.pos - edgeX);
        guideX = {
          axis: 'x',
          pos: target.pos,
          start: Math.min(target.minSpan, candidateY - hh),
          end: Math.max(target.maxSpan, candidateY + hh),
        };
      }
    }
  }

  let bestDy = thresholdArtboardPx + 1;
  let snappedY = candidateY;
  let guideY: SnapGuide | null = null;

  const movingYEdges = [candidateY - hh, candidateY, candidateY + hh];
  for (const edgeY of movingYEdges) {
    for (const target of yTargets) {
      const dist = Math.abs(target.pos - edgeY);
      if (dist < bestDy && dist <= thresholdArtboardPx) {
        bestDy = dist;
        snappedY = candidateY + (target.pos - edgeY);
        guideY = {
          axis: 'y',
          pos: target.pos,
          start: Math.min(target.minSpan, snappedX - hw),
          end: Math.max(target.maxSpan, snappedX + hw),
        };
      }
    }
  }

  const guides: SnapGuide[] = [];
  if (guideX) guides.push(guideX);
  if (guideY) guides.push(guideY);

  return {
    x: Math.round(snappedX),
    y: Math.round(snappedY),
    guides,
  };
}

export function computeGroupSnapGuides(
  initBounds: { minX: number; maxX: number; minY: number; maxY: number },
  candidateDx: number,
  candidateDy: number,
  excludeIds: ReadonlySet<string>,
  allLayers: ShapeLayer[],
  canvasSize: { width: number; height: number },
  thresholdArtboardPx: number,
): { dx: number; dy: number; guides: SnapGuide[] } {
  const xTargets: AxisTarget[] = [
    { pos: 0, minSpan: 0, maxSpan: canvasSize.height },
    { pos: canvasSize.width * 0.5, minSpan: 0, maxSpan: canvasSize.height },
    { pos: canvasSize.width, minSpan: 0, maxSpan: canvasSize.height },
  ];

  const yTargets: AxisTarget[] = [
    { pos: 0, minSpan: 0, maxSpan: canvasSize.width },
    { pos: canvasSize.height * 0.5, minSpan: 0, maxSpan: canvasSize.width },
    { pos: canvasSize.height, minSpan: 0, maxSpan: canvasSize.width },
  ];

  for (const other of allLayers) {
    if (excludeIds.has(other.id) || !other.visible) continue;
    const b = getLayerWorldBounds(other);
    const midX = (b.minX + b.maxX) * 0.5;
    const midY = (b.minY + b.maxY) * 0.5;

    xTargets.push(
      { pos: b.minX, minSpan: b.minY, maxSpan: b.maxY },
      { pos: midX, minSpan: b.minY, maxSpan: b.maxY },
      { pos: b.maxX, minSpan: b.minY, maxSpan: b.maxY },
    );
    yTargets.push(
      { pos: b.minY, minSpan: b.minX, maxSpan: b.maxX },
      { pos: midY, minSpan: b.minX, maxSpan: b.maxX },
      { pos: b.maxY, minSpan: b.minX, maxSpan: b.maxX },
    );
  }

  const candMinX = initBounds.minX + candidateDx;
  const candMaxX = initBounds.maxX + candidateDx;
  const candMidX = (candMinX + candMaxX) * 0.5;

  const candMinY = initBounds.minY + candidateDy;
  const candMaxY = initBounds.maxY + candidateDy;
  const candMidY = (candMinY + candMaxY) * 0.5;

  let bestDistX = thresholdArtboardPx + 1;
  let snappedDx = candidateDx;
  let guideX: SnapGuide | null = null;

  for (const edgeX of [candMinX, candMidX, candMaxX]) {
    for (const target of xTargets) {
      const dist = Math.abs(target.pos - edgeX);
      if (dist < bestDistX && dist <= thresholdArtboardPx) {
        bestDistX = dist;
        snappedDx = candidateDx + (target.pos - edgeX);
        guideX = {
          axis: 'x',
          pos: target.pos,
          start: Math.min(target.minSpan, candMinY),
          end: Math.max(target.maxSpan, candMaxY),
        };
      }
    }
  }

  let bestDistY = thresholdArtboardPx + 1;
  let snappedDy = candidateDy;
  let guideY: SnapGuide | null = null;

  const finalMinX = initBounds.minX + snappedDx;
  const finalMaxX = initBounds.maxX + snappedDx;

  for (const edgeY of [candMinY, candMidY, candMaxY]) {
    for (const target of yTargets) {
      const dist = Math.abs(target.pos - edgeY);
      if (dist < bestDistY && dist <= thresholdArtboardPx) {
        bestDistY = dist;
        snappedDy = candidateDy + (target.pos - edgeY);
        guideY = {
          axis: 'y',
          pos: target.pos,
          start: Math.min(target.minSpan, finalMinX),
          end: Math.max(target.maxSpan, finalMaxX),
        };
      }
    }
  }

  const guides: SnapGuide[] = [];
  if (guideX) guides.push(guideX);
  if (guideY) guides.push(guideY);

  return {
    dx: Math.round(snappedDx),
    dy: Math.round(snappedDy),
    guides,
  };
}
