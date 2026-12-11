export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface RgbaColor extends RgbColor {
  a: number;
}

export interface HsvColor {
  h: number;
  s: number;
  v: number;
}

export function clampByte(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(255, Math.round(val)));
}

export function normalizeHex(raw: string): string | null {
  const clean = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    const r = clean[0] ?? '0';
    const g = clean[1] ?? '0';
    const b = clean[2] ?? '0';
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  if (/^[0-9a-fA-F]{4}$/.test(clean)) {
    const r = clean[0] ?? '0';
    const g = clean[1] ?? '0';
    const b = clean[2] ?? '0';
    const a = clean[3] ?? 'F';
    const aa = `${a}${a}`.toUpperCase();
    return aa === 'FF'
      ? `#${r}${r}${g}${g}${b}${b}`.toUpperCase()
      : `#${r}${r}${g}${g}${b}${b}${aa}`.toUpperCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `#${clean}`.toUpperCase();
  }
  if (/^[0-9a-fA-F]{8}$/.test(clean)) {
    const up = clean.toUpperCase();
    return up.slice(6, 8) === 'FF' ? `#${up.slice(0, 6)}` : `#${up}`;
  }
  return null;
}

export function hexToRgba(hex: string): RgbaColor {
  const norm = normalizeHex(hex) ?? '#000000';
  const r = parseInt(norm.slice(1, 3), 16);
  const g = parseInt(norm.slice(3, 5), 16);
  const b = parseInt(norm.slice(5, 7), 16);
  const aByte = norm.length === 9 ? parseInt(norm.slice(7, 9), 16) : 255;
  return { r, g, b, a: Math.max(0, Math.min(1, aByte / 255)) };
}

export function rgbaToHex({ r, g, b, a }: RgbaColor): string {
  const toHex = (n: number) => clampByte(n).toString(16).padStart(2, '0').toUpperCase();
  const alphaByte = clampByte(a * 255);
  return alphaByte >= 255
    ? `#${toHex(r)}${toHex(g)}${toHex(b)}`
    : `#${toHex(r)}${toHex(g)}${toHex(b)}${toHex(alphaByte)}`;
}

export function hexToRgb(hex: string): RgbColor {
  const { r, g, b } = hexToRgba(hex);
  return { r, g, b };
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  return rgbaToHex({ r, g, b, a: 1 });
}

export function isDarkCanvasBackground(surface: {
  transparentBg: boolean;
  colorBack: string;
  colors: Array<{ hex: string }>;
}): boolean {
  if (surface.transparentBg) return true;
  const lum = (hex: string): number => {
    const { r, g, b } = hexToRgba(hex);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  };
  const backLum = lum(surface.colorBack);
  if (surface.colors.length === 0) return backLum < 0.52;
  const meanStopLum =
    surface.colors.reduce((sum, s) => sum + lum(s.hex), 0) / surface.colors.length;
  return 0.5 * backLum + 0.5 * meanStopLum < 0.52;
}

export function rgbToHsv({ r, g, b }: RgbColor): HsvColor {
  const rn = clampByte(r) / 255;
  const gn = clampByte(g) / 255;
  const bn = clampByte(b) / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;

  let h = 0;
  if (d !== 0) {
    if (max === rn) {
      h = ((gn - bn) / d) % 6;
    } else if (max === gn) {
      h = (bn - rn) / d + 2;
    } else {
      h = (rn - gn) / d + 4;
    }
    h *= 60;
    if (h < 0) h += 360;
  }

  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

export function hsvToRgb({ h, s, v }: HsvColor): RgbColor {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.max(0, Math.min(1, s));
  const vn = Math.max(0, Math.min(1, v));

  const c = vn * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = vn - c;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hn < 60) {
    r1 = c;
    g1 = x;
  } else if (hn < 120) {
    r1 = x;
    g1 = c;
  } else if (hn < 180) {
    g1 = c;
    b1 = x;
  } else if (hn < 240) {
    g1 = x;
    b1 = c;
  } else if (hn < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}
