import { hexToRgba } from '../lib/colorMath.ts';
import { applyStrokeConfig } from './shapeGeometry.ts';
import type { ShapeLayer, TextTransformMode } from '../types/studio.ts';

export interface TextMaskResult {
  canvas: HTMLCanvasElement;
  widthPx: number;
  heightPx: number;
}

interface LayoutLine {
  text: string;
  paragraphIndex: number;
  isFirstInParagraph: boolean;
  isLastInParagraph: boolean;
  textLeft: number;
  textMaxW: number;
  y: number;
}

interface LayoutMarker {
  paragraphIndex: number;
  y: number;
  kind: 'ordered' | 'unordered' | 'checkbox';
  text?: string;
  markerX: number;
  boxSize: number;
  checked: boolean;
}

interface TextLayout {
  lines: LayoutLine[];
  markers: LayoutMarker[];
  fontDecl: string;
  fontSizePx: number;
  letterSpacingPx: number;
  lineH: number;
  renderH: number;
  transformed: string;
}

function applyTextTransform(text: string, mode: TextTransformMode): string {
  switch (mode) {
    case 'uppercase':
      return text.toUpperCase();
    case 'lowercase':
      return text.toLowerCase();
    case 'capitalize':
      return text.replace(/\b\w/g, (ch) => ch.toUpperCase());
    case 'none':
      return text;
  }
}

function measureLineWidth(
  ctx: CanvasRenderingContext2D,
  line: string,
  letterSpacing: number,
): number {
  if (line.length === 0) return 0;
  if (letterSpacing === 0) return ctx.measureText(line).width;
  let total = 0;
  for (let i = 0; i < line.length; i += 1) {
    total += ctx.measureText(line[i] ?? '').width;
    if (i < line.length - 1) total += letterSpacing;
  }
  return total;
}

function splitLongWordByChar(
  ctx: CanvasRenderingContext2D,
  word: string,
  maxWidth: number,
  letterSpacing: number,
): string[] {
  const chunks: string[] = [];
  let buf = '';
  for (const ch of word) {
    const candidate = `${buf}${ch}`;
    if (buf.length > 0 && measureLineWidth(ctx, candidate, letterSpacing) > maxWidth) {
      chunks.push(buf);
      buf = ch;
    } else {
      buf = candidate;
    }
  }
  if (buf.length > 0) chunks.push(buf);
  return chunks.length > 0 ? chunks : [word];
}

function wrapParagraphWords(
  ctx: CanvasRenderingContext2D,
  para: string,
  maxWidth: number,
  letterSpacing: number,
): string[] {
  const trimmedWords = para.split(' ');
  const paraLines: string[] = [];
  let current = '';

  for (const word of trimmedWords) {
    if (word.length === 0) {
      continue;
    }
    const candidate = current ? `${current} ${word}` : word;
    if (measureLineWidth(ctx, candidate, letterSpacing) <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        paraLines.push(current);
        current = '';
      }
      if (measureLineWidth(ctx, word, letterSpacing) <= maxWidth) {
        current = word;
      } else {
        const chunks = splitLongWordByChar(ctx, word, maxWidth, letterSpacing);
        for (let i = 0; i < chunks.length - 1; i += 1) {
          const chunk = chunks[i];
          if (chunk !== undefined) paraLines.push(chunk);
        }
        current = chunks[chunks.length - 1] ?? '';
      }
    }
  }
  paraLines.push(current);
  return paraLines;
}

function computeTextLayout(
  layer: ShapeLayer,
  w: number,
  h: number,
  scaleAvg: number,
): TextLayout {
  const t = layer.text;
  const fontSizePx = Math.max(4, t.fontSize * scaleAvg);
  const letterSpacingPx = t.letterSpacing * scaleAvg;
  const italicPrefix = t.italic ? 'italic ' : '';
  const safeFamily = t.fontFamily.includes(' ') ? `"${t.fontFamily}"` : t.fontFamily;
  const fontDecl = `${italicPrefix}${t.fontWeight} ${fontSizePx}px ${safeFamily}, system-ui, sans-serif`;

  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = 4;
  measureCanvas.height = 4;
  const mCtx = measureCanvas.getContext('2d');
  if (mCtx) {
    mCtx.font = fontDecl;
  }

  const transformed = applyTextTransform(t.content || ' ', t.textTransform);
  const pad = Math.min(w * 0.04, 12 * scaleAvg);
  const maxLineW = Math.max(16, w - pad * 2);
  const lineH = fontSizePx * t.lineHeight;

  if (t.textShape !== 'none' || !mCtx) {
    return {
      lines: [
        {
          text: transformed,
          paragraphIndex: 0,
          isFirstInParagraph: true,
          isLastInParagraph: true,
          textLeft: pad,
          textMaxW: maxLineW,
          y: pad + lineH * 0.5,
        },
      ],
      markers: [],
      fontDecl,
      fontSizePx,
      letterSpacingPx,
      lineH,
      renderH: h,
      transformed,
    };
  }

  const paragraphs = transformed.split('\n');
  const listStyle = t.listStyle ?? 'none';
  const boxSize = fontSizePx * 0.82;
  let indentPx = 0;

  if (listStyle === 'unordered') {
    const icon = t.bulletIcon || '•';
    indentPx = Math.max(fontSizePx * 1.15, measureLineWidth(mCtx, icon, 0) + fontSizePx * 0.45);
  } else if (listStyle === 'ordered') {
    const widestLabel = `${paragraphs.length}.`;
    indentPx = Math.max(
      fontSizePx * 1.35,
      measureLineWidth(mCtx, widestLabel, 0) + fontSizePx * 0.42,
    );
  } else if (listStyle === 'checkbox') {
    indentPx = boxSize + fontSizePx * 0.45;
  }

  const itemMaxW = Math.max(16, maxLineW - indentPx);
  const lines: LayoutLine[] = [];
  const markers: LayoutMarker[] = [];
  const startY = pad + lineH * 0.5;
  const checkedSet = new Set(t.checkedLines ?? []);

  let globalLineIdx = 0;
  paragraphs.forEach((para, paraIdx) => {
    const wrapped = wrapParagraphWords(mCtx, para, itemMaxW, letterSpacingPx);
    wrapped.forEach((lineText, lineIdxInPara) => {
      const y = startY + globalLineIdx * lineH;
      const isFirst = lineIdxInPara === 0;
      const isLast = lineIdxInPara === wrapped.length - 1;
      const textLeft = pad + indentPx;

      lines.push({
        text: lineText,
        paragraphIndex: paraIdx,
        isFirstInParagraph: isFirst,
        isLastInParagraph: isLast,
        textLeft,
        textMaxW: itemMaxW,
        y,
      });

      if (isFirst && listStyle !== 'none') {
        markers.push({
          paragraphIndex: paraIdx,
          y,
          kind: listStyle,
          text:
            listStyle === 'ordered'
              ? `${paraIdx + 1}.`
              : listStyle === 'unordered'
                ? t.bulletIcon || '•'
                : undefined,
          markerX: pad,
          boxSize,
          checked: checkedSet.has(paraIdx),
        });
      }

      globalLineIdx += 1;
    });
  });

  const contentH = pad * 2 + Math.max(1, lines.length) * lineH;
  const bleedAllowed = t.overflow === 'bleed';
  const renderH = bleedAllowed ? Math.max(h, Math.ceil(contentH + 4)) : h;

  return {
    lines,
    markers,
    fontDecl,
    fontSizePx,
    letterSpacingPx,
    lineH,
    renderH,
    transformed,
  };
}

function drawSpacedLine(
  ctx: CanvasRenderingContext2D,
  line: string,
  startX: number,
  y: number,
  letterSpacing: number,
  mode: 'fill' | 'stroke',
): void {
  if (letterSpacing === 0) {
    if (mode === 'stroke') ctx.strokeText(line, startX, y);
    else ctx.fillText(line, startX, y);
    return;
  }
  let cursorX = startX;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i] ?? '';
    if (mode === 'stroke') ctx.strokeText(ch, cursorX, y);
    else ctx.fillText(ch, cursorX, y);
    cursorX += ctx.measureText(ch).width + letterSpacing;
  }
}

function drawJustifiedLine(
  ctx: CanvasRenderingContext2D,
  words: string[],
  startX: number,
  maxWidth: number,
  y: number,
  letterSpacing: number,
  mode: 'fill' | 'stroke',
): void {
  let wordsWidth = 0;
  const widths = words.map((w) => {
    const ww = measureLineWidth(ctx, w, letterSpacing);
    wordsWidth += ww;
    return ww;
  });

  const gap = (maxWidth - wordsWidth) / Math.max(1, words.length - 1);
  let cursorX = startX;
  for (let i = 0; i < words.length; i += 1) {
    const w = words[i] ?? '';
    const ww = widths[i] ?? 0;
    drawSpacedLine(ctx, w, cursorX, y, letterSpacing, mode);
    cursorX += ww + gap;
  }
}

function drawCurvedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  w: number,
  h: number,
  letterSpacing: number,
  shape: 'arc-up' | 'arc-down' | 'wave',
  curveStrength: number,
  mode: 'fill' | 'stroke',
): void {
  const singleLine = text.replace(/\n+/g, ' ');
  const totalW = Math.max(1, measureLineWidth(ctx, singleLine, letterSpacing));
  const chars = [...singleLine];
  if (chars.length === 0) return;

  if (shape === 'wave') {
    const amp = Math.min(h * 0.32, totalW * 0.14 * Math.max(0.05, curveStrength));
    let cursor = -totalW * 0.5;
    for (let i = 0; i < chars.length; i += 1) {
      const ch = chars[i] ?? '';
      const cw = ctx.measureText(ch).width;
      const cx = cursor + cw * 0.5;
      const t = (cx / totalW) * Math.PI * 2;
      const cy = Math.sin(t) * amp;
      const slope = Math.cos(t) * amp * ((Math.PI * 2) / totalW);
      const angle = Math.atan(slope);

      ctx.save();
      ctx.translate(w * 0.5 + cx, h * 0.5 + cy);
      ctx.rotate(angle);
      ctx.textAlign = 'center';
      if (mode === 'stroke') ctx.strokeText(ch, 0, 0);
      else ctx.fillText(ch, 0, 0);
      ctx.restore();
      cursor += cw + letterSpacing;
    }
    return;
  }

  const strength = Math.max(0.05, curveStrength);
  const totalSweep = Math.min(Math.PI * 1.45, Math.max(0.25, strength * Math.PI * 1.1));
  const radius = totalW / totalSweep;
  const isUp = shape === 'arc-up';
  const centerY = isUp ? h * 0.5 + radius * 0.45 : h * 0.5 - radius * 0.45;
  let angleCursor = -totalSweep * 0.5;

  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i] ?? '';
    const cw = ctx.measureText(ch).width;
    const stepAngle = ((cw + letterSpacing) / totalW) * totalSweep;
    const halfAngle = ((cw / totalW) * totalSweep) * 0.5;
    const theta = angleCursor + halfAngle;

    ctx.save();
    if (isUp) {
      const px = w * 0.5 + Math.sin(theta) * radius;
      const py = centerY - Math.cos(theta) * radius;
      ctx.translate(px, py);
      ctx.rotate(theta);
    } else {
      const px = w * 0.5 + Math.sin(theta) * radius;
      const py = centerY + Math.cos(theta) * radius;
      ctx.translate(px, py);
      ctx.rotate(-theta);
    }
    ctx.textAlign = 'center';
    if (mode === 'stroke') ctx.strokeText(ch, 0, 0);
    else ctx.fillText(ch, 0, 0);
    ctx.restore();

    angleCursor += stepAngle;
  }
}

export function renderTextMaskCanvas(
  layer: ShapeLayer,
  scaleX: number,
  scaleY: number,
  mode: 'fill' | 'stroke',
): TextMaskResult {
  const w = Math.max(8, Math.round(layer.width * scaleX));
  const h = Math.max(8, Math.round(layer.height * scaleY));
  const scaleAvg = (scaleX + scaleY) * 0.5;
  const t = layer.text;

  const layout = computeTextLayout(layer, w, h, scaleAvg);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = layout.renderH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { canvas, widthPx: w, heightPx: layout.renderH };

  ctx.font = layout.fontDecl;
  ctx.textBaseline = 'middle';

  if (mode === 'stroke') {
    applyStrokeConfig(ctx, layer, scaleAvg);
  } else {
    ctx.fillStyle = '#FFFFFF';
  }

  if (t.textShape !== 'none') {
    drawCurvedText(
      ctx,
      layout.transformed,
      w,
      h,
      layout.letterSpacingPx,
      t.textShape,
      t.curveStrength,
      mode,
    );
    return { canvas, widthPx: w, heightPx: layout.renderH };
  }

  ctx.textAlign = 'left';

  for (const lineObj of layout.lines) {
    if (t.overflow === 'clip' && lineObj.y - layout.lineH * 0.55 > h) continue;

    const line = lineObj.text;
    const words = line.trim().split(/\s+/).filter(Boolean);
    const shouldJustify =
      (t.textAlign === 'justify' && !lineObj.isLastInParagraph && words.length >= 2) ||
      (t.textAlign === 'justify-all' && words.length >= 2);

    if (shouldJustify) {
      drawJustifiedLine(
        ctx,
        words,
        lineObj.textLeft,
        lineObj.textMaxW,
        lineObj.y,
        layout.letterSpacingPx,
        mode,
      );
      continue;
    }

    const lw = measureLineWidth(ctx, line, layout.letterSpacingPx);
    let startX = lineObj.textLeft;
    if (t.textAlign === 'center') {
      startX = lineObj.textLeft + (lineObj.textMaxW - lw) * 0.5;
    } else if (t.textAlign === 'right') {
      startX = lineObj.textLeft + lineObj.textMaxW - lw;
    }
    drawSpacedLine(ctx, line, startX, lineObj.y, layout.letterSpacingPx, mode);
  }

  // Ordered numbers and unordered bullet glyphs inherit text fill/stroke
  for (const marker of layout.markers) {
    if (marker.kind === 'checkbox' || !marker.text) continue;
    if (t.overflow === 'clip' && marker.y - layout.lineH * 0.55 > h) continue;
    drawSpacedLine(ctx, marker.text, marker.markerX, marker.y, 0, mode);
  }

  return { canvas, widthPx: w, heightPx: layout.renderH };
}

export function drawTextCheckboxOverlay(
  ctx: CanvasRenderingContext2D,
  layer: ShapeLayer,
  scaleX: number,
  scaleY: number,
): void {
  if (
    layer.kind !== 'text' ||
    layer.text.listStyle !== 'checkbox' ||
    layer.text.textShape !== 'none'
  ) {
    return;
  }

  const w = Math.max(8, Math.round(layer.width * scaleX));
  const h = Math.max(8, Math.round(layer.height * scaleY));
  const scaleAvg = (scaleX + scaleY) * 0.5;
  const layout = computeTextLayout(layer, w, h, scaleAvg);
  const t = layer.text;

  const fallbackBorderHex =
    layer.fillType === 'solid'
      ? layer.solidColor
      : (layer.surface.colors[0]?.hex ?? '#FFFFFF');

  for (const marker of layout.markers) {
    if (marker.kind !== 'checkbox') continue;
    if (t.overflow === 'clip' && marker.y - layout.lineH * 0.55 > h) continue;

    const s = Math.max(6, marker.boxSize);
    const bx = marker.markerX;
    const by = marker.y - s * 0.5;

    ctx.save();
    ctx.beginPath();
    if (t.checkboxShape === 'circle') {
      ctx.arc(bx + s * 0.5, by + s * 0.5, s * 0.5, 0, Math.PI * 2);
    } else {
      ctx.roundRect(bx, by, s, s, Math.max(1.5, s * 0.2));
    }

    const bgRgba = hexToRgba(marker.checked ? t.checkboxCheckedBg : t.checkboxBg);
    if (bgRgba.a > 0) {
      ctx.fillStyle = `rgba(${bgRgba.r}, ${bgRgba.g}, ${bgRgba.b}, ${bgRgba.a})`;
      ctx.fill();
    }

    const borderRgba = hexToRgba(marker.checked ? t.checkboxCheckedBg : fallbackBorderHex);
    ctx.strokeStyle = `rgba(${borderRgba.r}, ${borderRgba.g}, ${borderRgba.b}, ${Math.max(0.2, borderRgba.a)})`;
    ctx.lineWidth = Math.max(1.25, s * 0.11);
    ctx.stroke();

    if (marker.checked) {
      const checkRgba = hexToRgba(t.checkboxCheckColor);
      ctx.beginPath();
      ctx.moveTo(bx + s * 0.23, by + s * 0.52);
      ctx.lineTo(bx + s * 0.43, by + s * 0.72);
      ctx.lineTo(bx + s * 0.78, by + s * 0.3);
      ctx.strokeStyle = `rgba(${checkRgba.r}, ${checkRgba.g}, ${checkRgba.b}, ${checkRgba.a})`;
      ctx.lineWidth = Math.max(1.5, s * 0.14);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    ctx.restore();
  }
}

export function hitTestTextCheckbox(
  layer: ShapeLayer,
  artboardX: number,
  artboardY: number,
): number | null {
  if (
    layer.kind !== 'text' ||
    layer.text.listStyle !== 'checkbox' ||
    layer.text.textShape !== 'none'
  ) {
    return null;
  }

  const dx = artboardX - layer.x;
  const dy = artboardY - layer.y;
  const rad = (-layer.rotation * Math.PI) / 180;
  const lx = dx * Math.cos(rad) - dy * Math.sin(rad) + layer.width * 0.5;
  const ly = dx * Math.sin(rad) + dy * Math.cos(rad) + layer.height * 0.5;

  const w = Math.max(8, Math.round(layer.width));
  const h = Math.max(8, Math.round(layer.height));
  const layout = computeTextLayout(layer, w, h, 1);

  if (lx < -12 || lx > w + 12 || ly < -12 || ly > layout.renderH + 12) {
    return null;
  }

  for (const marker of layout.markers) {
    if (marker.kind !== 'checkbox') continue;
    if (layer.text.overflow === 'clip' && marker.y - layout.lineH * 0.55 > h) continue;
    const s = Math.max(6, marker.boxSize);
    const bx = marker.markerX;
    const by = marker.y - s * 0.5;
    const hitPad = Math.max(6, s * 0.28);
    if (
      lx >= bx - hitPad &&
      lx <= bx + s + hitPad &&
      ly >= by - hitPad &&
      ly <= by + s + hitPad
    ) {
      return marker.paragraphIndex;
    }
  }

  return null;
}
