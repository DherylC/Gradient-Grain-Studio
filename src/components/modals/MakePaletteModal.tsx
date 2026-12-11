import { useEffect, useState } from 'react';
import { ArrowsLeftRight, Plus, Shuffle, Trash, X } from '@phosphor-icons/react';
import { saveCustomPalette } from '../../db/studioDb.ts';
import { cn } from '../../lib/cn.ts';
import { normalizeHex, rgbaToHex, hsvToRgb } from '../../lib/colorMath.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import { STUDIO_COPY, TYPE_SCALE } from '../../styles/Type.ts';
import { PALETTE_CATEGORIES, type PaletteCategory } from '../../types/studio.ts';
import { StudioColorPicker } from '../ui/StudioColorPicker.tsx';
import { StudioSelect, type StudioSelectOption } from '../ui/StudioSelect.tsx';

const CATEGORY_OPTIONS: readonly StudioSelectOption<PaletteCategory>[] = PALETTE_CATEGORIES.map(
  (c) => ({ value: c, label: c }),
);

function generateHarmoniousHexes(): { colorBack: string; colors: string[] } {
  const baseHue = Math.floor(Math.random() * 360);
  const darkBack = Math.random() < 0.6;
  const backRgb = hsvToRgb({ h: baseHue, s: darkBack ? 0.45 : 0.08, v: darkBack ? 0.08 : 0.96 });
  const count = 4;
  const colors = Array.from({ length: count }, (_, idx) => {
    const h = (baseHue + idx * 44 + (Math.random() * 18 - 9) + 360) % 360;
    const s = 0.52 + Math.random() * 0.4;
    const v = 0.68 + Math.random() * 0.3;
    return rgbaToHex({ ...hsvToRgb({ h, s, v }), a: 1 });
  });
  return { colorBack: rgbaToHex({ ...backRgb, a: 1 }), colors };
}

export function MakePaletteModal() {
  const open = useStudioStore((s) => s.makePaletteModalOpen);
  const setOpen = useStudioStore((s) => s.setMakePaletteModalOpen);
  const applyPalette = useStudioStore((s) => s.applyPalette);
  const showToast = useStudioStore((s) => s.showToast);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<PaletteCategory>('Editorial Print');
  const [colorBack, setColorBack] = useState('#0A0A0B');
  const [colors, setColors] = useState<string[]>(['#38BDF8', '#818CF8', '#F472B6', '#FDE047']);
  const [previewMode, setPreviewMode] = useState<'gradient' | 'bands'>('gradient');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const state = useStudioStore.getState();
    const selLayer = state.selectedLayerId
      ? state.config.layers.find((l) => l.id === state.selectedLayerId)
      : null;
    const srcSurface = selLayer ? selLayer.surface : state.config;
    const activeStops = srcSurface.colors.map((c) => c.hex);
    const hasMeaningfulStops = activeStops.some((h) => h.toUpperCase() !== '#FFFFFF');

    setName('');
    setColorBack(hasMeaningfulStops ? srcSurface.colorBack : '#0A0A0B');
    setColors(
      hasMeaningfulStops && activeStops.length >= 2
        ? activeStops.slice(0, 8)
        : ['#38BDF8', '#818CF8', '#F472B6', '#FDE047'],
    );
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  if (!open) return null;

  const updateStopHex = (index: number, raw: string) => {
    setColors((prev) => prev.map((c, idx) => (idx === index ? raw : c)));
  };

  const handleCommitHex = (index: number, raw: string) => {
    const valid = normalizeHex(raw);
    if (!valid) return;
    setColors((prev) => prev.map((c, idx) => (idx === index ? valid : c)));
  };

  const handleAddStop = () => {
    if (colors.length >= 8) return;
    const last = colors[colors.length - 1] ?? '#FFFFFF';
    setColors((prev) => [...prev, last]);
  };

  const handleRemoveStop = (index: number) => {
    if (colors.length <= 2) return;
    setColors((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSave = async (alsoApply: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      const normalized = colors.map((c) => normalizeHex(c) ?? '#FFFFFF');
      const backNorm = normalizeHex(colorBack) ?? '#0A0A0B';
      await saveCustomPalette({
        name: name.trim() || 'Custom Palette',
        category,
        colorBack: backNorm,
        colors: normalized,
      });
      if (alsoApply) {
        applyPalette(backNorm, normalized);
      }
      showToast(STUDIO_COPY.toasts.paletteSaved);
      setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const handleApplyOnly = () => {
    const normalized = colors.map((c) => normalizeHex(c) ?? '#FFFFFF');
    const backNorm = normalizeHex(colorBack) ?? '#0A0A0B';
    applyPalette(backNorm, normalized);
    setOpen(false);
  };

  const gradientCss = `linear-gradient(120deg, ${colors.join(', ')})`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="make-palette-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-lg border border-border-strong bg-panel shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 id="make-palette-title" className={TYPE_SCALE.panelTitle}>
            Make custom palette
          </h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close palette builder"
            className="inline-flex h-6 w-6 items-center justify-center rounded-xs text-ink-muted hover:bg-surface hover:text-ink cursor-pointer"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 p-4">
          {/* Showcase rectangle */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className={TYPE_SCALE.label}>Palette preview</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPreviewMode('gradient')}
                  aria-pressed={previewMode === 'gradient'}
                  className={cn(
                    'h-6 rounded-xs border px-2 text-[10px] cursor-pointer',
                    previewMode === 'gradient'
                      ? 'border-signal bg-signal/15 text-ink font-medium'
                      : 'border-border bg-surface text-ink-muted hover:text-ink',
                  )}
                >
                  Gradient
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('bands')}
                  aria-pressed={previewMode === 'bands'}
                  className={cn(
                    'h-6 rounded-xs border px-2 text-[10px] cursor-pointer',
                    previewMode === 'bands'
                      ? 'border-signal bg-signal/15 text-ink font-medium'
                      : 'border-border bg-surface text-ink-muted hover:text-ink',
                  )}
                >
                  Bands
                </button>
              </div>
            </div>

            <div
              className="checkerboard-bg relative h-32 w-full overflow-hidden rounded-md border border-border-strong"
              style={
                previewMode === 'gradient'
                  ? { backgroundColor: colorBack, backgroundImage: gradientCss }
                  : { backgroundColor: colorBack }
              }
            >
              {previewMode === 'bands' ? (
                <div className="flex h-full w-full">
                  <div
                    style={{ backgroundColor: colorBack }}
                    className="w-10 shrink-0 border-r border-black/25"
                    title={`Backdrop ${colorBack}`}
                  />
                  {colors.map((hex, i) => (
                    <div
                      key={`band-${i}`}
                      style={{ backgroundColor: hex }}
                      className="flex flex-1 items-end p-1.5"
                    >
                      <span className="rounded-xs bg-black/55 px-1 py-0.5 font-mono text-[9px] text-white">
                        {hex}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="absolute bottom-2 left-2 flex items-center gap-1 rounded-xs border border-black/25 bg-black/55 px-2 py-1">
                  <span
                    style={{ backgroundColor: colorBack }}
                    className="h-3 w-3 rounded-[2px] border border-white/40"
                    title="Backdrop"
                  />
                  {colors.map((hex, i) => (
                    <span
                      key={`dot-${i}`}
                      style={{ backgroundColor: hex }}
                      className="h-3 w-3 rounded-full border border-white/40"
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="custom-pal-name" className={TYPE_SCALE.label}>
                Palette name
              </label>
              <input
                id="custom-pal-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Dusk Velvet"
                className="h-8 w-full rounded-sm border border-border bg-surface px-2.5 text-xs text-ink placeholder:text-ink-subtle focus:border-signal focus:outline-hidden"
                autoFocus
              />
            </div>

            <div className="space-y-1">
              <span className={TYPE_SCALE.label}>Category</span>
              <StudioSelect
                ariaLabel="Palette category"
                value={category}
                options={CATEGORY_OPTIONS}
                onChange={setCategory}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-sm border border-border bg-surface/40 px-2.5 py-2">
            <span className={TYPE_SCALE.label}>Backdrop</span>
            <div className="flex items-center gap-2">
              <StudioColorPicker
                size="sm"
                value={colorBack}
                ariaLabel="Pick palette backdrop color"
                onChange={(hex) => setColorBack(hex)}
              />
              <span className="font-mono text-xs text-ink-muted">{colorBack}</span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className={TYPE_SCALE.label}>Color stops ({colors.length}/8)</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    const roll = generateHarmoniousHexes();
                    setColorBack(roll.colorBack);
                    setColors(roll.colors);
                  }}
                  className="inline-flex h-6 items-center gap-1 rounded-xs border border-border bg-surface px-2 text-[11px] text-ink-muted hover:text-ink cursor-pointer"
                >
                  <Shuffle size={11} aria-hidden="true" />
                  <span>Harmony</span>
                </button>
                <button
                  type="button"
                  onClick={() => setColors((prev) => [...prev].reverse())}
                  className="inline-flex h-6 items-center gap-1 rounded-xs border border-border bg-surface px-2 text-[11px] text-ink-muted hover:text-ink cursor-pointer"
                >
                  <ArrowsLeftRight size={11} aria-hidden="true" />
                  <span>Flip</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddStop}
                  disabled={colors.length >= 8}
                  className="inline-flex h-6 items-center gap-1 rounded-xs border border-border-strong bg-surface px-2 text-[11px] text-ink hover:bg-surface-hover disabled:opacity-40 cursor-pointer"
                >
                  <Plus size={11} aria-hidden="true" />
                  <span>Add</span>
                </button>
              </div>
            </div>

            <div className="grid max-h-40 grid-cols-2 gap-1.5 overflow-y-auto pr-0.5">
              {colors.map((hex, index) => (
                <div
                  key={`stop-edit-${index}`}
                  className="flex items-center gap-1.5 rounded-sm border border-border bg-surface/50 p-1.5"
                >
                  <StudioColorPicker
                    size="sm"
                    value={hex}
                    ariaLabel={`Palette stop ${index + 1}`}
                    onChange={(nextHex) => updateStopHex(index, nextHex)}
                  />
                  <input
                    type="text"
                    value={hex}
                    onChange={(e) => updateStopHex(index, e.target.value)}
                    onBlur={(e) => handleCommitHex(index, e.target.value)}
                    aria-label={`Hex stop ${index + 1}`}
                    className="h-6 min-w-0 flex-1 rounded-xs border border-border bg-panel px-1.5 font-mono text-[11px] text-ink focus:border-signal focus:outline-hidden"
                  />
                  <button
                    type="button"
                    disabled={colors.length <= 2}
                    onClick={() => handleRemoveStop(index)}
                    aria-label={`Remove stop ${index + 1}`}
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-xs text-ink-muted hover:text-danger disabled:opacity-30 cursor-pointer"
                  >
                    <Trash size={12} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border bg-canvas/40 px-4 py-3">
          <button
            type="button"
            onClick={handleApplyOnly}
            className="h-8 rounded-sm border border-border bg-surface px-3 text-xs text-ink-muted hover:text-ink cursor-pointer"
          >
            Apply only
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleSave(false)}
            className="h-8 rounded-sm border border-border-strong bg-surface px-3 text-xs font-medium text-ink hover:bg-surface-hover cursor-pointer"
          >
            Save to library
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleSave(true)}
            className="h-8 rounded-sm bg-ink px-3.5 text-xs font-medium text-canvas hover:bg-ink/90 cursor-pointer"
          >
            Save &amp; Apply
          </button>
        </div>
      </div>
    </div>
  );
}
