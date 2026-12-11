import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { cn } from '../../lib/cn.ts';
import {
  clampByte,
  hexToRgba,
  hsvToRgb,
  normalizeHex,
  rgbaToHex,
  rgbToHsv,
  type HsvColor,
} from '../../lib/colorMath.ts';

const QUICK_SWATCHES = [
  '#FFFFFF',
  '#0A0A0B',
  '#EF4444',
  '#F59E0B',
  '#10B981',
  '#06B6D4',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
] as const;

export interface StudioColorPickerProps {
  value: string;
  onChange: (hex: string, recordHistory?: boolean) => void;
  ariaLabel: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
}

export function StudioColorPicker({
  value,
  onChange,
  ariaLabel,
  disabled = false,
  size = 'md',
}: StudioColorPickerProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const svPadRef = useRef<HTMLDivElement>(null);
  const hueBarRef = useRef<HTMLDivElement>(null);
  const alphaBarRef = useRef<HTMLDivElement>(null);

  const rgba = hexToRgba(value);
  const [hsv, setHsv] = useState<HsvColor>(() => rgbToHsv(rgba));
  const [alpha, setAlpha] = useState<number>(() => rgba.a);
  const [hexDraft, setHexDraft] = useState(() => rgbaToHex(rgba));

  useEffect(() => {
    const nextRgba = hexToRgba(value);
    setHsv(rgbToHsv(nextRgba));
    setAlpha(nextRgba.a);
    setHexDraft(rgbaToHex(nextRgba));
  }, [value]);

  useEffect(() => {
    if (!open) return undefined;
    const btn = triggerRef.current;
    if (btn) {
      const rect = btn.getBoundingClientRect();
      const popW = 248;
      const popH = 330;
      const top =
        rect.bottom + popH + 8 <= window.innerHeight
          ? rect.bottom + 6
          : Math.max(8, rect.top - popH - 6);
      const left = Math.min(rect.left, window.innerWidth - popW - 8);
      setPos({ top, left: Math.max(8, left) });
    }

    const onDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const commitHsvAndAlpha = (nextHsv: HsvColor, nextAlpha: number, recordHistory: boolean) => {
    setHsv(nextHsv);
    setAlpha(nextAlpha);
    const nextHex = rgbaToHex({ ...hsvToRgb(nextHsv), a: nextAlpha });
    setHexDraft(nextHex);
    onChange(nextHex, recordHistory);
  };

  const updateSvFromPointer = (clientX: number, clientY: number, recordHistory: boolean) => {
    const pad = svPadRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const s = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const v = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / Math.max(1, rect.height)));
    commitHsvAndAlpha({ ...hsv, s, v }, alpha, recordHistory);
  };

  const updateHueFromPointer = (clientX: number, recordHistory: boolean) => {
    const bar = hueBarRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const h = Math.max(0, Math.min(359.9, ((clientX - rect.left) / Math.max(1, rect.width)) * 360));
    commitHsvAndAlpha({ ...hsv, h }, alpha, recordHistory);
  };

  const updateAlphaFromPointer = (clientX: number, recordHistory: boolean) => {
    const bar = alphaBarRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const nextA = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    commitHsvAndAlpha(hsv, Number(nextA.toFixed(2)), recordHistory);
  };

  const handleSvPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    updateSvFromPointer(e.clientX, e.clientY, false);
  };

  const handleHuePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    updateHueFromPointer(e.clientX, false);
  };

  const handleAlphaPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    updateAlphaFromPointer(e.clientX, false);
  };

  const handleHexCommit = () => {
    const valid = normalizeHex(hexDraft);
    if (valid) {
      onChange(valid, true);
      setHexDraft(valid);
    } else {
      setHexDraft(rgbaToHex(rgba));
    }
  };

  const handleChannelChange = (channel: 'r' | 'g' | 'b', raw: string) => {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;
    const nextRgba = { ...rgba, [channel]: clampByte(parsed) };
    onChange(rgbaToHex(nextRgba), true);
  };

  const handleAlphaPercentChange = (raw: string) => {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;
    const nextA = Math.max(0, Math.min(100, Math.round(parsed))) / 100;
    onChange(rgbaToHex({ ...rgba, a: nextA }), true);
  };

  const hueColor = rgbaToHex({ ...hsvToRgb({ h: hsv.h, s: 1, v: 1 }), a: 1 });
  const solidPreview = `rgb(${rgba.r}, ${rgba.g}, ${rgba.b})`;
  const swatchCss = `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${rgba.a})`;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={cn(
          'shrink-0 aspect-square rounded-sm border border-border-strong p-0.5 bg-panel transition-colors hover:border-ink-subtle focus-visible:outline-2 focus-visible:outline-signal cursor-pointer disabled:cursor-not-allowed disabled:opacity-45',
          size === 'sm' ? 'h-6 w-6' : 'h-7 w-7',
        )}
      >
        <span className="checkerboard-bg block h-full w-full overflow-hidden rounded-[3px] border border-black/30">
          <span className="block h-full w-full" style={{ backgroundColor: swatchCss }} />
        </span>
      </button>

      {open && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label="Color picker"
          style={{ position: 'fixed', top: `${pos.top}px`, left: `${pos.left}px` }}
          className="z-50 w-62 space-y-3 rounded-lg border border-border-strong bg-panel p-3 shadow-lg select-none"
        >
          {/* 2D Saturation / Brightness pad */}
          <div
            ref={svPadRef}
            onPointerDown={handleSvPointerDown}
            onPointerMove={(e) => {
              if (e.buttons === 1) updateSvFromPointer(e.clientX, e.clientY, false);
            }}
            onPointerUp={(e) => updateSvFromPointer(e.clientX, e.clientY, true)}
            style={{ backgroundColor: hueColor }}
            className="relative h-32 w-full overflow-hidden rounded-sm border border-border cursor-crosshair"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-white to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-black to-transparent" />
            <div
              style={{
                left: `${hsv.s * 100}%`,
                top: `${(1 - hsv.v) * 100}%`,
              }}
              className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-xs"
            />
          </div>

          {/* Hue bar */}
          <div
            ref={hueBarRef}
            onPointerDown={handleHuePointerDown}
            onPointerMove={(e) => {
              if (e.buttons === 1) updateHueFromPointer(e.clientX, false);
            }}
            onPointerUp={(e) => updateHueFromPointer(e.clientX, true)}
            style={{
              background:
                'linear-gradient(to right, #FF0000, #FFFF00, #00FF00, #00FFFF, #0000FF, #FF00FF, #FF0000)',
            }}
            className="relative h-3 w-full rounded-full border border-border cursor-ew-resize"
          >
            <div
              style={{ left: `${(hsv.h / 360) * 100}%` }}
              className="pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-panel"
            />
          </div>

          {/* Alpha / Transparency bar */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] text-ink-subtle">
              <span>Opacity</span>
              <span className="font-mono tabular-nums">{Math.round(alpha * 100)}%</span>
            </div>
            <div
              ref={alphaBarRef}
              onPointerDown={handleAlphaPointerDown}
              onPointerMove={(e) => {
                if (e.buttons === 1) updateAlphaFromPointer(e.clientX, false);
              }}
              onPointerUp={(e) => updateAlphaFromPointer(e.clientX, true)}
              className="checkerboard-bg relative h-3 w-full overflow-visible rounded-full border border-border cursor-ew-resize"
            >
              <div
                style={{
                  background: `linear-gradient(to right, rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, 0), ${solidPreview})`,
                }}
                className="h-full w-full rounded-full"
              />
              <div
                style={{ left: `${alpha * 100}%` }}
                className="pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-panel"
              />
            </div>
          </div>

          {/* Hex, RGB & Alpha numeric inputs */}
          <div className="grid grid-cols-[1.6fr_1fr_1fr_1fr_1fr] gap-1">
            <div className="space-y-0.5">
              <span className="block text-[10px] text-ink-subtle">Hex</span>
              <input
                type="text"
                value={hexDraft}
                onChange={(e) => setHexDraft(e.target.value)}
                onBlur={handleHexCommit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleHexCommit();
                }}
                aria-label="Hex color"
                className="h-6 w-full rounded-xs border border-border bg-surface px-1 font-mono text-[10px] text-ink focus:border-signal focus:outline-hidden"
              />
            </div>

            {(['r', 'g', 'b'] as const).map((ch) => (
              <div key={ch} className="space-y-0.5">
                <span className="block text-[10px] uppercase text-ink-subtle">{ch}</span>
                <input
                  type="number"
                  min={0}
                  max={255}
                  value={rgba[ch]}
                  onChange={(e) => handleChannelChange(ch, e.target.value)}
                  aria-label={`${ch.toUpperCase()} channel`}
                  className="h-6 w-full rounded-xs border border-border bg-surface px-1 font-mono text-[10px] tabular-nums text-ink focus:border-signal focus:outline-hidden"
                />
              </div>
            ))}

            <div className="space-y-0.5">
              <span className="block text-[10px] text-ink-subtle">A%</span>
              <input
                type="number"
                min={0}
                max={100}
                value={Math.round(alpha * 100)}
                onChange={(e) => handleAlphaPercentChange(e.target.value)}
                aria-label="Alpha percentage"
                className="h-6 w-full rounded-xs border border-border bg-surface px-1 font-mono text-[10px] tabular-nums text-ink focus:border-signal focus:outline-hidden"
              />
            </div>
          </div>

          {/* Studio quick swatches */}
          <div className="flex items-center justify-between gap-1 border-t border-border pt-2">
            {QUICK_SWATCHES.map((swatch) => (
              <button
                key={swatch}
                type="button"
                onClick={() => onChange(rgbaToHex({ ...hexToRgba(swatch), a: alpha }), true)}
                aria-label={`Select swatch ${swatch}`}
                style={{ backgroundColor: swatch }}
                className="h-4 w-4 rounded-[2px] border border-border-strong transition-transform hover:scale-110 cursor-pointer"
              />
            ))}
          </div>
        </div>
      )}
    </>
  );
}
