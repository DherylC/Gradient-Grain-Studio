import { useState } from 'react';
import {
  ListBullets,
  ListChecks,
  ListNumbers,
  Prohibit,
  TextAlignCenter,
  TextAlignJustify,
  TextAlignLeft,
  TextAlignRight,
} from '@phosphor-icons/react';
import { cn } from '../../lib/cn.ts';
import {
  cancelHoverPreview,
  makeHoverPreviewHandlers,
  previewLayerPatch,
  previewSurfacePatch,
  scheduleHoverPreview,
} from '../../lib/hoverPreview.ts';
import { TEXT_BULLET_ICONS } from '../../lib/textBullets.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import { TYPE_SCALE } from '../../styles/Type.ts';
import {
  ENGINE_MODES,
  TEXT_ALIGNMENTS,
  TEXT_CHECKBOX_SHAPES,
  TEXT_LIST_STYLES,
  TEXT_OVERFLOWS,
  TEXT_SHAPES,
  TEXT_TRANSFORMS,
  type EngineMode,
  type ShapeLayer,
  type TextAlignMode,
  type TextCheckboxShape,
  type TextListStyle,
  type TextOverflowMode,
  type TextShapeMode,
  type TextTransformMode,
} from '../../types/studio.ts';
import { FontPicker } from '../ui/FontPicker.tsx';
import { SliderField } from '../ui/SliderField.tsx';
import { StudioCheckbox } from '../ui/StudioCheckbox.tsx';
import { StudioColorPicker } from '../ui/StudioColorPicker.tsx';
import { StudioSelect, type StudioSelectOption } from '../ui/StudioSelect.tsx';
import { LayerStrokeControls } from './LayerStrokeControls.tsx';
import { ShaderParamsFields } from './ShaderParamsFields.tsx';

export interface LayerTextPanelProps {
  layer: ShapeLayer;
}

interface FontEntry {
  family: string;
}

interface WindowWithLocalFonts {
  queryLocalFonts?: () => Promise<FontEntry[]>;
}

const DEFAULT_FONT_OPTIONS: readonly StudioSelectOption<string>[] = [
  { value: 'Unbounded', label: 'Unbounded (Display)' },
  { value: 'Inter', label: 'Inter (Sans)' },
  { value: 'JetBrains Mono', label: 'JetBrains Mono' },
  { value: 'Arial', label: 'Arial' },
  { value: 'Helvetica Neue', label: 'Helvetica Neue' },
  { value: 'Georgia', label: 'Georgia (Serif)' },
  { value: 'Times New Roman', label: 'Times New Roman' },
  { value: 'Segoe UI', label: 'Segoe UI' },
  { value: 'Verdana', label: 'Verdana' },
  { value: 'Trebuchet MS', label: 'Trebuchet MS' },
  { value: 'Impact', label: 'Impact' },
  { value: 'Courier New', label: 'Courier New' },
  { value: 'Tahoma', label: 'Tahoma' },
];

const WEIGHT_OPTIONS: readonly StudioSelectOption<string>[] = [
  { value: '300', label: 'Light (300)' },
  { value: '400', label: 'Regular (400)' },
  { value: '500', label: 'Medium (500)' },
  { value: '600', label: 'SemiBold (600)' },
  { value: '700', label: 'Bold (700)' },
  { value: '800', label: 'ExtraBold (800)' },
  { value: '900', label: 'Black (900)' },
];

const TRANSFORM_LABELS: Record<TextTransformMode, string> = {
  none: 'As typed',
  uppercase: 'UPPER',
  lowercase: 'lower',
  capitalize: 'Title',
};

const TEXT_SHAPE_LABELS: Record<TextShapeMode, string> = {
  none: 'Straight',
  'arc-up': 'Arc up',
  'arc-down': 'Arc down',
  wave: 'Wave',
};

const LIST_LABELS: Record<TextListStyle, string> = {
  none: 'None',
  unordered: 'Bullets',
  ordered: 'Numbers',
  checkbox: 'Checklist',
};

const CHECKBOX_SHAPE_LABELS: Record<TextCheckboxShape, string> = {
  square: 'Square',
  circle: 'Circle',
};

const OVERFLOW_LABELS: Record<TextOverflowMode, string> = {
  bleed: 'Bleed outside box',
  clip: 'Clip to box',
};

const ALIGN_LABELS: Record<TextAlignMode, string> = {
  left: 'Align left',
  center: 'Align center',
  right: 'Align right',
  justify: 'Justify paragraph',
  'justify-all': 'Justify all lines',
};

const MODE_LABELS: Record<EngineMode, string> = {
  contour: 'Contour',
  warp: 'Warp',
  mesh: 'Mesh',
  risograph: 'Risograph',
  liquid: 'Liquid Glass',
  smoke: 'Smoke Ring',
  swirl: 'Swirl',
  neuro: 'Neuro Noise',
  fluted: 'Fluted Glass',
  water: 'Water',
  lens: 'Lens Distortion',
};

export function LayerTextPanel({ layer }: LayerTextPanelProps) {
  const updateLayer = useStudioStore((s) => s.updateLayer);
  const updateLayerSurface = useStudioStore((s) => s.updateLayerSurface);
  const showToast = useStudioStore((s) => s.showToast);

  const [fontOptions, setFontOptions] = useState<readonly StudioSelectOption<string>[]>(
    DEFAULT_FONT_OPTIONS,
  );
  const [loadingFonts, setLoadingFonts] = useState(false);

  const t = layer.text;

  const updateText = (
    updater: (prev: ShapeLayer['text']) => ShapeLayer['text'],
    recordHistory = true,
  ) => {
    updateLayer(layer.id, (l) => ({ ...l, text: updater(l.text) }), recordHistory);
  };

  const handleLoadSystemFonts = async () => {
    const win = window as unknown as WindowWithLocalFonts; // Optional Local Font Access API on Chromium
    if (typeof win.queryLocalFonts !== 'function') {
      showToast('System font picker is not supported in this browser; search or type any font name inside the picker.', 'error');
      return;
    }
    setLoadingFonts(true);
    try {
      const entries = await win.queryLocalFonts();
      const seen = new Set<string>(DEFAULT_FONT_OPTIONS.map((o) => o.value));
      const merged: Array<StudioSelectOption<string>> = [...DEFAULT_FONT_OPTIONS];
      for (const entry of entries) {
        if (!entry.family || seen.has(entry.family)) continue;
        seen.add(entry.family);
        merged.push({ value: entry.family, label: entry.family });
      }
      setFontOptions(merged);
      showToast(`Loaded ${merged.length} fonts`);
    } catch {
      showToast('Permission declined for local system fonts', 'error');
    } finally {
      setLoadingFonts(false);
    }
  };

  return (
    <div className="space-y-5 p-3">
      <section className="space-y-1.5">
        <label htmlFor="text-content-area" className={TYPE_SCALE.sectionHeading}>
          Content
        </label>
        <textarea
          id="text-content-area"
          rows={3}
          value={t.content}
          placeholder="Type text..."
          onChange={(e) => {
            const val = e.target.value;
            updateLayer(
              layer.id,
              (l) => ({
                ...l,
                name: val.trim().slice(0, 28) || 'Text',
                text: { ...l.text, content: val },
              }),
              true,
            );
          }}
          className="w-full resize-y rounded-sm border border-border bg-surface p-2 text-xs text-ink placeholder:text-ink-subtle focus:border-signal focus:outline-hidden"
        />
      </section>

      <section className="space-y-2.5 border-t border-border pt-4">
        <div className="flex items-center justify-between">
          <span className={TYPE_SCALE.sectionHeading}>Font family</span>
          <button
            type="button"
            onClick={handleLoadSystemFonts}
            disabled={loadingFonts}
            className="text-[11px] text-signal hover:underline disabled:opacity-50 cursor-pointer"
          >
            {loadingFonts ? 'Loading...' : 'Load system fonts'}
          </button>
        </div>

        <FontPicker
          ariaLabel="Search and select font family"
          value={t.fontFamily}
          options={fontOptions}
          onOptionHover={(fontFamily) =>
            scheduleHoverPreview(() =>
              previewLayerPatch(layer.id, (l) => ({
                ...l,
                text: { ...l.text, fontFamily },
              })),
            )
          }
          onOptionLeave={() => cancelHoverPreview(false)}
          onChange={(fontFamily) => {
            cancelHoverPreview(true);
            updateText((p) => ({ ...p, fontFamily }));
          }}
        />

        <div className="grid grid-cols-2 gap-2 items-center">
          <div className="space-y-1">
            <span className={TYPE_SCALE.label}>Weight</span>
            <StudioSelect
              ariaLabel="Font weight"
              value={String(t.fontWeight)}
              options={WEIGHT_OPTIONS}
              onOptionHover={(val) =>
                scheduleHoverPreview(() =>
                  previewLayerPatch(layer.id, (l) => ({
                    ...l,
                    text: { ...l.text, fontWeight: Number(val) },
                  })),
                )
              }
              onOptionLeave={() => cancelHoverPreview(false)}
              onChange={(val) => {
                cancelHoverPreview(true);
                updateText((p) => ({ ...p, fontWeight: Number(val) }));
              }}
            />
          </div>
          <div
            className="pt-4"
            {...makeHoverPreviewHandlers(() =>
              previewLayerPatch(layer.id, (l) => ({
                ...l,
                text: { ...l.text, italic: !l.text.italic },
              })),
            )}
          >
            <StudioCheckbox
              label="Italic"
              checked={t.italic}
              onChange={(italic) => {
                cancelHoverPreview(true);
                updateText((p) => ({ ...p, italic }));
              }}
            />
          </div>
        </div>
      </section>

      <section className="space-y-3 border-t border-border pt-4">
        <SliderField
          id="text-font-size"
          label="Font size"
          value={t.fontSize}
          min={12}
          max={1200}
          step={1}
          precision={0}
          unit="px"
          defaultValue={120}
          onChange={(v, rec) => updateText((p) => ({ ...p, fontSize: v }), rec)}
        />
        <SliderField
          id="text-line-height"
          label="Line height"
          value={t.lineHeight}
          min={0.7}
          max={2.5}
          step={0.05}
          defaultValue={1.1}
          onChange={(v, rec) => updateText((p) => ({ ...p, lineHeight: v }), rec)}
        />
        <SliderField
          id="text-letter-spacing"
          label="Letter spacing"
          value={t.letterSpacing}
          min={-20}
          max={120}
          step={0.5}
          precision={1}
          unit="px"
          defaultValue={-2}
          onChange={(v, rec) => updateText((p) => ({ ...p, letterSpacing: v }), rec)}
        />
      </section>

      <section className="space-y-3 border-t border-border pt-4">
        <div className="space-y-1.5">
          <span className={TYPE_SCALE.label}>Alignment</span>
          <div className="grid grid-cols-5 gap-1">
            {TEXT_ALIGNMENTS.map((align) => {
              const active = t.textAlign === align;
              const hoverHandlers = makeHoverPreviewHandlers(() =>
                previewLayerPatch(layer.id, (l) => ({
                  ...l,
                  text: { ...l.text, textAlign: align },
                })),
              );
              return (
                <button
                  key={align}
                  type="button"
                  {...hoverHandlers}
                  onClick={() => {
                    cancelHoverPreview(true);
                    updateText((p) => ({ ...p, textAlign: align }));
                  }}
                  aria-pressed={active}
                  aria-label={ALIGN_LABELS[align]}
                  title={ALIGN_LABELS[align]}
                  className={cn(
                    'inline-flex h-7 items-center justify-center rounded-sm border transition-colors cursor-pointer',
                    active
                      ? 'border-signal bg-signal/15 text-ink'
                      : 'border-border bg-surface/60 text-ink-muted hover:text-ink',
                  )}
                >
                  {align === 'left' && <TextAlignLeft size={14} aria-hidden="true" />}
                  {align === 'center' && <TextAlignCenter size={14} aria-hidden="true" />}
                  {align === 'right' && <TextAlignRight size={14} aria-hidden="true" />}
                  {align === 'justify' && <TextAlignJustify size={14} aria-hidden="true" />}
                  {align === 'justify-all' && (
                    <span className="flex flex-col gap-[2px]" aria-hidden="true">
                      <span className="block h-[1.5px] w-3 bg-current" />
                      <span className="block h-[1.5px] w-3 bg-current" />
                      <span className="block h-[1.5px] w-3 bg-current" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className={TYPE_SCALE.label}>Overflow</span>
          <div className="grid grid-cols-2 gap-1.5">
            {TEXT_OVERFLOWS.map((ov) => {
              const active = t.overflow === ov;
              const hoverHandlers = makeHoverPreviewHandlers(() =>
                previewLayerPatch(layer.id, (l) => ({
                  ...l,
                  text: { ...l.text, overflow: ov },
                })),
              );
              return (
                <button
                  key={ov}
                  type="button"
                  {...hoverHandlers}
                  onClick={() => {
                    cancelHoverPreview(true);
                    updateText((p) => ({ ...p, overflow: ov }));
                  }}
                  aria-pressed={active}
                  className={cn(
                    'h-7 rounded-sm border text-[11px] transition-colors cursor-pointer',
                    active
                      ? 'border-signal bg-signal/15 text-ink font-medium'
                      : 'border-border bg-surface/60 text-ink-muted hover:text-ink',
                  )}
                >
                  {OVERFLOW_LABELS[ov]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className={TYPE_SCALE.label}>Letter case</span>
          <div className="grid grid-cols-4 gap-1">
            {TEXT_TRANSFORMS.map((tr) => {
              const active = t.textTransform === tr;
              const hoverHandlers = makeHoverPreviewHandlers(() =>
                previewLayerPatch(layer.id, (l) => ({
                  ...l,
                  text: { ...l.text, textTransform: tr },
                })),
              );
              return (
                <button
                  key={tr}
                  type="button"
                  {...hoverHandlers}
                  onClick={() => {
                    cancelHoverPreview(true);
                    updateText((p) => ({ ...p, textTransform: tr }));
                  }}
                  aria-pressed={active}
                  className={cn(
                    'h-7 rounded-sm border text-[10px] transition-colors cursor-pointer',
                    active
                      ? 'border-signal bg-signal/15 text-ink font-medium'
                      : 'border-border bg-surface/60 text-ink-muted hover:text-ink',
                  )}
                >
                  {TRANSFORM_LABELS[tr]}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="space-y-3 border-t border-border pt-4">
        <span className={TYPE_SCALE.sectionHeading}>List &amp; checkboxes</span>
        {t.textShape !== 'none' ? (
          <p className="text-[11px] text-ink-subtle">
            Set Text shape to Straight to enable hanging-indent lists and checkboxes.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-4 gap-1">
              {TEXT_LIST_STYLES.map((style) => {
                const active = (t.listStyle ?? 'none') === style;
                const hoverHandlers = makeHoverPreviewHandlers(() =>
                  previewLayerPatch(layer.id, (l) => ({
                    ...l,
                    text: { ...l.text, listStyle: style },
                  })),
                );
                return (
                  <button
                    key={style}
                    type="button"
                    {...hoverHandlers}
                    onClick={() => {
                      cancelHoverPreview(true);
                      updateText((p) => ({ ...p, listStyle: style }));
                    }}
                    aria-pressed={active}
                    title={LIST_LABELS[style]}
                    className={cn(
                      'flex h-7 items-center justify-center gap-1 rounded-sm border px-1 text-[10px] transition-colors cursor-pointer',
                      active
                        ? 'border-signal bg-signal/15 text-ink font-medium'
                        : 'border-border bg-surface/60 text-ink-muted hover:text-ink',
                    )}
                  >
                    {style === 'none' && <Prohibit size={12} aria-hidden="true" />}
                    {style === 'unordered' && <ListBullets size={12} aria-hidden="true" />}
                    {style === 'ordered' && <ListNumbers size={12} aria-hidden="true" />}
                    {style === 'checkbox' && <ListChecks size={12} aria-hidden="true" />}
                    <span className="truncate">{LIST_LABELS[style]}</span>
                  </button>
                );
              })}
            </div>

            {t.listStyle === 'unordered' && (
              <div className="space-y-1.5">
                <span className={TYPE_SCALE.label}>Bullet icon ({TEXT_BULLET_ICONS.length})</span>
                <div className="grid grid-cols-6 gap-1 rounded-sm border border-border bg-surface/35 p-1.5">
                  {TEXT_BULLET_ICONS.map((icon) => {
                    const active = (t.bulletIcon || '•') === icon;
                    const hoverHandlers = makeHoverPreviewHandlers(() =>
                      previewLayerPatch(layer.id, (l) => ({
                        ...l,
                        text: { ...l.text, bulletIcon: icon },
                      })),
                    );
                    return (
                      <button
                        key={icon}
                        type="button"
                        {...hoverHandlers}
                        onClick={() => {
                          cancelHoverPreview(true);
                          updateText((p) => ({ ...p, bulletIcon: icon }));
                        }}
                        aria-pressed={active}
                        className={cn(
                          'flex h-6 items-center justify-center rounded-xs border text-xs transition-colors cursor-pointer',
                          active
                            ? 'border-signal bg-signal/20 text-ink'
                            : 'border-transparent bg-surface/60 text-ink-muted hover:border-border hover:text-ink',
                        )}
                      >
                        {icon}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {t.listStyle === 'checkbox' && (
              <div className="space-y-2.5 rounded-sm border border-border bg-surface/35 p-2.5">
                <div className="space-y-1">
                  <span className={TYPE_SCALE.label}>Checkbox shape</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {TEXT_CHECKBOX_SHAPES.map((shape) => {
                      const active = (t.checkboxShape ?? 'square') === shape;
                      const hoverHandlers = makeHoverPreviewHandlers(() =>
                        previewLayerPatch(layer.id, (l) => ({
                          ...l,
                          text: { ...l.text, checkboxShape: shape },
                        })),
                      );
                      return (
                        <button
                          key={shape}
                          type="button"
                          {...hoverHandlers}
                          onClick={() => {
                            cancelHoverPreview(true);
                            updateText((p) => ({ ...p, checkboxShape: shape }));
                          }}
                          aria-pressed={active}
                          className={cn(
                            'h-7 rounded-sm border text-[11px] transition-colors cursor-pointer',
                            active
                              ? 'border-signal bg-signal/15 text-ink font-medium'
                              : 'border-border bg-surface/60 text-ink-muted hover:text-ink',
                          )}
                        >
                          {CHECKBOX_SHAPE_LABELS[shape]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <span className="block text-[10px] text-ink-subtle">Box BG</span>
                    <StudioColorPicker
                      size="sm"
                      value={t.checkboxBg}
                      ariaLabel="Unchecked checkbox background"
                      onChange={(hex, rec = true) =>
                        updateText((p) => ({ ...p, checkboxBg: hex }), rec)
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="block text-[10px] text-ink-subtle">Checked BG</span>
                    <StudioColorPicker
                      size="sm"
                      value={t.checkboxCheckedBg}
                      ariaLabel="Checked checkbox background"
                      onChange={(hex, rec = true) =>
                        updateText((p) => ({ ...p, checkboxCheckedBg: hex }), rec)
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="block text-[10px] text-ink-subtle">Check</span>
                    <StudioColorPicker
                      size="sm"
                      value={t.checkboxCheckColor}
                      ariaLabel="Checkmark color"
                      onChange={(hex, rec = true) =>
                        updateText((p) => ({ ...p, checkboxCheckColor: hex }), rec)
                      }
                    />
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      <section className="space-y-3 border-t border-border pt-4">
        <span className={TYPE_SCALE.sectionHeading}>Text shape</span>
        <div className="grid grid-cols-2 gap-1.5">
          {TEXT_SHAPES.map((ts) => {
            const active = t.textShape === ts;
            const hoverHandlers = makeHoverPreviewHandlers(() =>
              previewLayerPatch(layer.id, (l) => ({
                ...l,
                text: { ...l.text, textShape: ts },
              })),
            );
            return (
              <button
                key={ts}
                type="button"
                {...hoverHandlers}
                onClick={() => {
                  cancelHoverPreview(true);
                  updateText((p) => ({ ...p, textShape: ts }));
                }}
                aria-pressed={active}
                className={cn(
                  'h-7 rounded-sm border text-xs transition-colors cursor-pointer',
                  active
                    ? 'border-signal bg-signal/15 text-ink font-medium'
                    : 'border-border bg-surface/60 text-ink-muted hover:text-ink',
                )}
              >
                {TEXT_SHAPE_LABELS[ts]}
              </button>
            );
          })}
        </div>

        {t.textShape !== 'none' && (
          <SliderField
            id="text-curve-strength"
            label="Curve strength"
            value={t.curveStrength}
            min={0.05}
            max={1.5}
            step={0.02}
            defaultValue={0.4}
            onChange={(v, rec) => updateText((p) => ({ ...p, curveStrength: v }), rec)}
          />
        )}
      </section>

      <LayerStrokeControls layer={layer} title="Text border / Stroke" />

      <section className="space-y-3 border-t border-border pt-4">
        <div className="flex items-center justify-between">
          <h2 className={TYPE_SCALE.sectionHeading}>Engine mode</h2>
          {layer.fillType !== 'shader' && (
            <span className="text-[10px] text-ink-subtle">Click to use shader fill</span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {ENGINE_MODES.map((mode) => {
            const active = layer.fillType === 'shader' && layer.surface.engineMode === mode;
            const hoverHandlers = makeHoverPreviewHandlers(() =>
              previewLayerPatch(layer.id, (l) => ({
                ...l,
                fillType: 'shader',
                surface: { ...l.surface, engineMode: mode },
              })),
            );
            return (
              <button
                key={mode}
                type="button"
                {...hoverHandlers}
                onClick={() => {
                  cancelHoverPreview(true);
                  updateLayer(layer.id, (l) => ({
                    ...l,
                    fillType: 'shader',
                    surface: { ...l.surface, engineMode: mode },
                  }));
                }}
                aria-pressed={active}
                className={cn(
                  'h-7 rounded-sm border text-xs transition-colors cursor-pointer',
                  active
                    ? 'border-signal bg-signal/15 text-ink font-medium'
                    : 'border-border bg-surface/60 text-ink-muted hover:text-ink',
                )}
              >
                {MODE_LABELS[mode]}
              </button>
            );
          })}
        </div>

        {layer.fillType === 'shader' && (
          <ShaderParamsFields
            idPrefix="text-eng"
            surface={layer.surface}
            onUpdate={(fn, rec) => updateLayerSurface(layer.id, fn, rec)}
            onPreview={(fn) => scheduleHoverPreview(() => previewSurfacePatch(layer.id, fn))}
            onPreviewEnd={() => cancelHoverPreview(false)}
          />
        )}
      </section>
    </div>
  );
}
