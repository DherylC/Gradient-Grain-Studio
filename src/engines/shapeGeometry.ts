import { hexToRgba } from '../lib/colorMath.ts';
import type { ShapeKind, ShapeLayer } from '../types/studio.ts';

export interface ShapePathOptions {
  cornerRadius: number;
  sides: number;
  innerRadiusRatio: number;
  apexOffset?: number;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function buildRoundedRectPath(w: number, h: number, radius: number): Path2D {
  const path = new Path2D();
  const hw = w * 0.5;
  const hh = h * 0.5;
  const r = clamp(radius, 0, Math.min(hw, hh));
  if (r <= 0.1) {
    path.rect(-hw, -hh, w, h);
    return path;
  }
  path.moveTo(-hw + r, -hh);
  path.lineTo(hw - r, -hh);
  path.quadraticCurveTo(hw, -hh, hw, -hh + r);
  path.lineTo(hw, hh - r);
  path.quadraticCurveTo(hw, hh, hw - r, hh);
  path.lineTo(-hw + r, hh);
  path.quadraticCurveTo(-hw, hh, -hw, hh - r);
  path.lineTo(-hw, -hh + r);
  path.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  path.closePath();
  return path;
}

function buildRoundedPolygonPath(
  points: Array<[number, number]>,
  cornerRadius: number,
): Path2D {
  const path = new Path2D();
  const count = points.length;
  if (count < 3) return path;

  if (cornerRadius <= 0.25) {
    points.forEach(([px, py], idx) => {
      if (idx === 0) path.moveTo(px, py);
      else path.lineTo(px, py);
    });
    path.closePath();
    return path;
  }

  for (let i = 0; i < count; i += 1) {
    const prev = points[(i - 1 + count) % count] ?? [0, 0];
    const curr = points[i] ?? [0, 0];
    const next = points[(i + 1) % count] ?? [0, 0];

    const v1x = prev[0] - curr[0];
    const v1y = prev[1] - curr[1];
    const v2x = next[0] - curr[0];
    const v2y = next[1] - curr[1];

    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);
    const maxOffset = Math.min(len1, len2) * 0.45;
    const offset = Math.min(cornerRadius, maxOffset);

    if (len1 < 0.001 || len2 < 0.001 || offset <= 0.1) {
      if (i === 0) path.moveTo(curr[0], curr[1]);
      else path.lineTo(curr[0], curr[1]);
      continue;
    }

    const pStartX = curr[0] + (v1x / len1) * offset;
    const pStartY = curr[1] + (v1y / len1) * offset;
    const pEndX = curr[0] + (v2x / len2) * offset;
    const pEndY = curr[1] + (v2y / len2) * offset;

    if (i === 0) path.moveTo(pStartX, pStartY);
    else path.lineTo(pStartX, pStartY);
    path.quadraticCurveTo(curr[0], curr[1], pEndX, pEndY);
  }

  path.closePath();
  return path;
}

function normalizePointsToBox(
  unitPoints: Array<[number, number]>,
  w: number,
  h: number,
): Array<[number, number]> {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const [vx, vy] of unitPoints) {
    if (vx < minX) minX = vx;
    if (vx > maxX) maxX = vx;
    if (vy < minY) minY = vy;
    if (vy > maxY) maxY = vy;
  }

  const spanX = Math.max(0.0001, maxX - minX);
  const spanY = Math.max(0.0001, maxY - minY);

  return unitPoints.map(([vx, vy]) => [
    ((vx - minX) / spanX - 0.5) * w,
    ((vy - minY) / spanY - 0.5) * h,
  ]);
}

function buildTrianglePath(
  w: number,
  h: number,
  apexOffset: number,
  cornerRadius: number,
): Path2D {
  const apex = clamp(apexOffset, 0.05, 0.95);
  const pts: Array<[number, number]> = [
    [(apex - 0.5) * w, -h * 0.5],
    [w * 0.5, h * 0.5],
    [-w * 0.5, h * 0.5],
  ];
  return buildRoundedPolygonPath(pts, cornerRadius);
}

function buildPolygonPath(
  w: number,
  h: number,
  sides: number,
  apexOffset: number,
  cornerRadius: number,
): Path2D {
  const count = Math.max(3, Math.min(16, Math.round(sides)));
  if (count === 3) {
    return buildTrianglePath(w, h, apexOffset, cornerRadius);
  }
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < count; i += 1) {
    const angle = -Math.PI * 0.5 + (i * Math.PI * 2) / count;
    pts.push([Math.cos(angle), Math.sin(angle)]);
  }
  return buildRoundedPolygonPath(normalizePointsToBox(pts, w, h), cornerRadius);
}

function buildStarPath(
  w: number,
  h: number,
  points: number,
  innerRatio: number,
  cornerRadius: number,
): Path2D {
  const count = Math.max(4, Math.min(12, Math.round(points)));
  const ratio = clamp(innerRatio, 0.15, 0.9);
  const total = count * 2;
  const pts: Array<[number, number]> = [];

  for (let i = 0; i < total; i += 1) {
    const angle = -Math.PI * 0.5 + (i * Math.PI) / count;
    const scale = i % 2 === 0 ? 1 : ratio;
    pts.push([Math.cos(angle) * scale, Math.sin(angle) * scale]);
  }
  return buildRoundedPolygonPath(normalizePointsToBox(pts, w, h), cornerRadius);
}

function buildDiamondPath(
  w: number,
  h: number,
  waistOffset: number,
  cornerRadius: number,
): Path2D {
  const waist = clamp(waistOffset, 0.15, 0.85);
  const wy = (waist - 0.5) * h;
  const pts: Array<[number, number]> = [
    [0, -h * 0.5],
    [w * 0.5, wy],
    [0, h * 0.5],
    [-w * 0.5, wy],
  ];
  return buildRoundedPolygonPath(pts, cornerRadius);
}

function buildRingPath(w: number, h: number, innerRatio: number): Path2D {
  const path = new Path2D();
  const r = clamp(innerRatio, 0.1, 0.92);
  path.ellipse(0, 0, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
  path.ellipse(0, 0, w * 0.5 * r, h * 0.5 * r, 0, 0, Math.PI * 2);
  return path;
}

function buildCrossPath(
  w: number,
  h: number,
  thicknessRatio: number,
  cornerRadius: number,
): Path2D {
  const t = clamp(thicknessRatio, 0.12, 0.85);
  const aw = w * 0.5 * t;
  const ah = h * 0.5 * t;
  const hw = w * 0.5;
  const hh = h * 0.5;
  const pts: Array<[number, number]> = [
    [-aw, -hh],
    [aw, -hh],
    [aw, -ah],
    [hw, -ah],
    [hw, ah],
    [aw, ah],
    [aw, hh],
    [-aw, hh],
    [-aw, ah],
    [-hw, ah],
    [-hw, -ah],
    [-aw, -ah],
  ];
  return buildRoundedPolygonPath(pts, cornerRadius);
}

function buildArrowPath(
  w: number,
  h: number,
  headSplit: number,
  shaftRatio: number,
  cornerRadius: number,
): Path2D {
  const split = clamp(headSplit, 0.2, 0.85);
  const sh = h * 0.5 * clamp(shaftRatio, 0.15, 0.85);
  const hw = w * 0.5;
  const hh = h * 0.5;
  const headX = -hw + w * split;
  const pts: Array<[number, number]> = [
    [-hw, -sh],
    [headX, -sh],
    [headX, -hh],
    [hw, 0],
    [headX, hh],
    [headX, sh],
    [-hw, sh],
  ];
  return buildRoundedPolygonPath(pts, cornerRadius);
}

function buildBlobPath(
  w: number,
  h: number,
  lobes: number,
  wobbleAmt: number,
): Path2D {
  const path = new Path2D();
  const steps = clamp(Math.round(lobes) * 2, 10, 24);
  const depth = clamp(wobbleAmt, 0.05, 0.45);
  const raw: Array<[number, number]> = [];
  for (let i = 0; i < steps; i += 1) {
    const a = (i * Math.PI * 2) / steps;
    const harmonic = Math.sin(a * Math.max(2, Math.round(lobes * 0.5)) + 0.6) * Math.cos(a * 2 - 0.4);
    const radius = 1 - depth * 0.5 + depth * harmonic;
    raw.push([Math.cos(a) * radius, Math.sin(a) * radius]);
  }
  const pts = normalizePointsToBox(raw, w, h);
  for (let i = 0; i < pts.length; i += 1) {
    const p0 = pts[i] ?? [0, 0];
    const p1 = pts[(i + 1) % pts.length] ?? [0, 0];
    const mx = (p0[0] + p1[0]) * 0.5;
    const my = (p0[1] + p1[1]) * 0.5;
    if (i === 0) {
      const prev = pts[pts.length - 1] ?? [0, 0];
      path.moveTo((prev[0] + p0[0]) * 0.5, (prev[1] + p0[1]) * 0.5);
    }
    path.quadraticCurveTo(p0[0], p0[1], mx, my);
  }
  path.closePath();
  return path;
}

function buildArchPath(w: number, h: number, crownRatio: number): Path2D {
  const path = new Path2D();
  const hw = w * 0.5;
  const hh = h * 0.5;
  const ratio = clamp(crownRatio, 0.1, 1);
  const archH = Math.max(4, h * ratio);
  const springY = -hh + archH;
  path.moveTo(-hw, hh);
  path.lineTo(-hw, springY);
  path.ellipse(0, springY, hw, archH, 0, Math.PI, 0, false);
  path.lineTo(hw, hh);
  path.closePath();
  return path;
}

function buildHeartPath(w: number, h: number, cleftDepth: number): Path2D {
  const path = new Path2D();
  const hw = w * 0.5;
  const hh = h * 0.5;
  const cleft = clamp(cleftDepth, 0.15, 0.85);
  const topY = -hh * (0.64 - cleft * 0.34);

  path.moveTo(0, topY);
  path.bezierCurveTo(-hw * 0.12, -hh * 0.94, -hw * 0.36, -hh, -hw * 0.55, -hh);
  path.bezierCurveTo(-hw * 0.86, -hh, -hw, -hh * 0.66, -hw, -hh * 0.26);
  path.bezierCurveTo(-hw, hh * 0.24, -hw * 0.42, hh * 0.62, 0, hh);
  path.bezierCurveTo(hw * 0.42, hh * 0.62, hw, hh * 0.24, hw, -hh * 0.26);
  path.bezierCurveTo(hw, -hh * 0.66, hw * 0.86, -hh, hw * 0.55, -hh);
  path.bezierCurveTo(hw * 0.36, -hh, hw * 0.12, -hh * 0.94, 0, topY);
  path.closePath();
  return path;
}

function buildCrescentPath(w: number, h: number, thicknessRatio: number): Path2D {
  const ratio = clamp(thicknessRatio, 0.15, 0.9);
  const dx = 0.22 + (1 - ratio) * 0.72;
  const r = 0.86;
  const xi = (1 - r * r + dx * dx) / (2 * dx);
  const yi = Math.sqrt(Math.max(0.01, 1 - xi * xi));

  const pts: Array<[number, number]> = [];
  const outerStart = Math.atan2(yi, xi);
  let outerEnd = Math.atan2(-yi, xi);
  if (outerEnd <= outerStart) outerEnd += Math.PI * 2;
  const outerSteps = 28;
  for (let i = 0; i <= outerSteps; i += 1) {
    const a = outerStart + ((outerEnd - outerStart) * i) / outerSteps;
    pts.push([Math.cos(a), Math.sin(a)]);
  }

  const innerStart = Math.atan2(-yi, xi - dx);
  let innerEnd = Math.atan2(yi, xi - dx);
  if (innerEnd > innerStart) innerEnd -= Math.PI * 2;
  const innerSteps = 24;
  for (let i = 1; i < innerSteps; i += 1) {
    const a = innerStart + ((innerEnd - innerStart) * i) / innerSteps;
    pts.push([dx + Math.cos(a) * r, Math.sin(a) * r]);
  }

  const normalized = normalizePointsToBox(pts, w, h);
  const path = new Path2D();
  normalized.forEach(([px, py], idx) => {
    if (idx === 0) path.moveTo(px, py);
    else path.lineTo(px, py);
  });
  path.closePath();
  return path;
}

export function createShapePath(
  shape: ShapeKind,
  width: number,
  height: number,
  opts: ShapePathOptions,
): Path2D {
  const w = Math.max(2, width);
  const h = Math.max(2, height);
  const apex = opts.apexOffset ?? (shape === 'arrow' ? 0.55 : 0.5);

  switch (shape) {
    case 'rect':
      return opts.cornerRadius > 0.1
        ? buildRoundedRectPath(w, h, opts.cornerRadius)
        : buildRoundedRectPath(w, h, 0);
    case 'rounded-rect':
      return buildRoundedRectPath(w, h, opts.cornerRadius);
    case 'pill':
      return buildRoundedRectPath(w, h, Math.min(w, h) * 0.5);
    case 'ellipse': {
      const path = new Path2D();
      path.ellipse(0, 0, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
      return path;
    }
    case 'triangle':
      return buildTrianglePath(w, h, apex, opts.cornerRadius);
    case 'polygon':
      return buildPolygonPath(w, h, opts.sides, apex, opts.cornerRadius);
    case 'star':
      return buildStarPath(w, h, opts.sides, opts.innerRadiusRatio, opts.cornerRadius);
    case 'diamond':
      return buildDiamondPath(w, h, apex, opts.cornerRadius);
    case 'ring':
      return buildRingPath(w, h, opts.innerRadiusRatio);
    case 'cross':
      return buildCrossPath(w, h, opts.innerRadiusRatio, opts.cornerRadius);
    case 'arrow':
      return buildArrowPath(w, h, apex, opts.innerRadiusRatio, opts.cornerRadius);
    case 'arch':
      return buildArchPath(w, h, opts.innerRadiusRatio);
    case 'blob':
      return buildBlobPath(w, h, opts.sides, opts.innerRadiusRatio);
    case 'heart':
      return buildHeartPath(w, h, opts.innerRadiusRatio);
    case 'crescent':
      return buildCrescentPath(w, h, opts.innerRadiusRatio);
  }
}

export function applyStrokeConfig(
  ctx: CanvasRenderingContext2D,
  layer: ShapeLayer,
  scaleAvg: number,
): void {
  const rgba = hexToRgba(layer.strokeColor);
  ctx.strokeStyle = `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${rgba.a})`;
  ctx.lineWidth = Math.max(0.5, layer.strokeWidth * scaleAvg);
  ctx.lineCap = layer.strokeCap ?? 'round';
  ctx.lineJoin = layer.strokeJoin ?? 'round';

  const dashLen = Math.max(0.5, (layer.strokeDashLength ?? 12) * scaleAvg);
  const dashGap = Math.max(0.5, (layer.strokeDashGap ?? 8) * scaleAvg);
  const dashOffset = (layer.strokeDashOffset ?? 0) * scaleAvg;

  if (layer.strokeStyle === 'dashed') {
    ctx.setLineDash([dashLen, dashGap]);
    ctx.lineDashOffset = dashOffset;
  } else if (layer.strokeStyle === 'dotted') {
    ctx.lineCap = 'round';
    ctx.setLineDash([0.01, dashGap + ctx.lineWidth]);
    ctx.lineDashOffset = dashOffset;
  } else {
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
  }
}

let hitTestCtx: CanvasRenderingContext2D | null = null;

function getHitTestContext(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!hitTestCtx) {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    hitTestCtx = canvas.getContext('2d');
  }
  return hitTestCtx;
}

export function hitTestLayer(
  layer: ShapeLayer,
  artboardX: number,
  artboardY: number,
): boolean {
  const dx = artboardX - layer.x;
  const dy = artboardY - layer.y;
  const rad = (-layer.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const localX = dx * cos - dy * sin;
  const localY = dx * sin + dy * cos;

  if ((layer.booleanOps?.length ?? 0) > 0 || layer.kind === 'text') {
    return (
      Math.abs(localX) <= layer.width * 0.5 &&
      Math.abs(localY) <= layer.height * 0.5
    );
  }

  const ctx = getHitTestContext();
  if (!ctx) {
    return (
      Math.abs(localX) <= layer.width * 0.5 &&
      Math.abs(localY) <= layer.height * 0.5
    );
  }

  const path = createShapePath(layer.shape, layer.width, layer.height, {
    cornerRadius: layer.cornerRadius,
    sides: layer.sides,
    innerRadiusRatio: layer.innerRadiusRatio,
    apexOffset: layer.apexOffset,
  });
  return ctx.isPointInPath(path, localX, localY, 'evenodd');
}

export function getLayerWorldBounds(layer: ShapeLayer): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  const hw = layer.width * 0.5;
  const hh = layer.height * 0.5;
  const rad = (layer.rotation * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const extentX = hw * cos + hh * sin;
  const extentY = hw * sin + hh * cos;
  return {
    minX: layer.x - extentX,
    maxX: layer.x + extentX,
    minY: layer.y - extentY,
    maxY: layer.y + extentY,
  };
}
