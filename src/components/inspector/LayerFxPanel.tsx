import { ArrowsLeftRight } from '@phosphor-icons/react';
import { DEFAULT_POST_FX } from '../../lib/defaultConfig.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import { TYPE_SCALE } from '../../styles/Type.ts';
import type { ShapeLayer } from '../../types/studio.ts';
import { SliderField } from '../ui/SliderField.tsx';
import { StudioCheckbox } from '../ui/StudioCheckbox.tsx';
import { StudioColorPicker } from '../ui/StudioColorPicker.tsx';

export interface LayerFxPanelProps {
  layer: ShapeLayer;
}

export function LayerFxPanel({ layer }: LayerFxPanelProps) {
  const updateLayerSurface = useStudioStore((s) => s.updateLayerSurface);
  const fx = layer.surface.postFx;

  if (layer.fillType !== 'shader') {
    return (
      <div className="p-4 text-xs leading-relaxed text-ink-muted">
        Switch this shape&apos;s Fill type to <span className="text-ink">Shader</span> in the Fill tab to enable procedural grain, chromatic aberration, and tonal FX.
      </div>
    );
  }

  return (
    <div className="space-y-5 p-3">
      <div className="flex items-center justify-between">
        <h2 className={TYPE_SCALE.sectionHeading}>Layer grain &amp; tone FX</h2>
        <button
          type="button"
          onClick={() =>
            updateLayerSurface(layer.id, (s) => ({ ...s, postFx: { ...DEFAULT_POST_FX } }))
          }
          className="text-[11px] text-ink-muted hover:text-ink cursor-pointer"
        >
          Reset all
        </button>
      </div>

      <section className="space-y-3">
        <SliderField
          id="lfx-grain"
          label="Grain intensity"
          value={fx.grainIntensity}
          min={0}
          max={1}
          step={0.01}
          defaultValue={0}
          onChange={(v, rec) =>
            updateLayerSurface(
              layer.id,
              (s) => ({ ...s, postFx: { ...s.postFx, grainIntensity: v } }),
              rec,
            )
          }
        />
        <SliderField
          id="lfx-grain-size"
          label="Grain size"
          value={fx.grainSize}
          min={1}
          max={5}
          step={0.5}
          precision={1}
          unit="px"
          defaultValue={1}
          onChange={(v, rec) =>
            updateLayerSurface(
              layer.id,
              (s) => ({ ...s, postFx: { ...s.postFx, grainSize: v } }),
              rec,
            )
          }
        />
        <StudioCheckbox
          label="Monochrome grain"
          checked={fx.grainMonochrome}
          onChange={(checked) =>
            updateLayerSurface(layer.id, (s) => ({
              ...s,
              postFx: { ...s.postFx, grainMonochrome: checked },
            }))
          }
        />
      </section>

      <section className="space-y-3 border-t border-border pt-4">
        <SliderField
          id="lfx-contrast"
          label="Contrast"
          value={fx.contrast}
          min={0.5}
          max={1.8}
          step={0.01}
          defaultValue={1}
          onChange={(v, rec) =>
            updateLayerSurface(
              layer.id,
              (s) => ({ ...s, postFx: { ...s.postFx, contrast: v } }),
              rec,
            )
          }
        />
        <SliderField
          id="lfx-saturation"
          label="Saturation"
          value={fx.saturation}
          min={0}
          max={2}
          step={0.01}
          defaultValue={1}
          onChange={(v, rec) =>
            updateLayerSurface(
              layer.id,
              (s) => ({ ...s, postFx: { ...s.postFx, saturation: v } }),
              rec,
            )
          }
        />
        <SliderField
          id="lfx-hue"
          label="Hue shift"
          value={fx.hueShift}
          min={-180}
          max={180}
          step={1}
          precision={0}
          unit="°"
          defaultValue={0}
          onChange={(v, rec) =>
            updateLayerSurface(
              layer.id,
              (s) => ({ ...s, postFx: { ...s.postFx, hueShift: v } }),
              rec,
            )
          }
        />
        <SliderField
          id="lfx-ca"
          label="Chromatic aberration"
          value={fx.chromaticAberration}
          min={0}
          max={16}
          step={0.5}
          precision={1}
          unit="px"
          defaultValue={0}
          onChange={(v, rec) =>
            updateLayerSurface(
              layer.id,
              (s) => ({ ...s, postFx: { ...s.postFx, chromaticAberration: v } }),
              rec,
            )
          }
        />
      </section>

      <section className="space-y-3 border-t border-border pt-4">
        <h2 className={TYPE_SCALE.sectionHeading}>2-color halftone overlay</h2>
        <SliderField
          id="lfx-halftone-mix"
          label="Halftone overlay"
          value={fx.halftoneOverlay}
          min={0}
          max={1}
          step={0.01}
          defaultValue={0}
          onChange={(v, rec) =>
            updateLayerSurface(
              layer.id,
              (s) => ({ ...s, postFx: { ...s.postFx, halftoneOverlay: v } }),
              rec,
            )
          }
        />
        <SliderField
          id="lfx-halftone-scale"
          label="Dot scale"
          value={fx.halftoneScale}
          min={1}
          max={10}
          step={1}
          precision={0}
          unit="px"
          defaultValue={3}
          onChange={(v, rec) =>
            updateLayerSurface(
              layer.id,
              (s) => ({ ...s, postFx: { ...s.postFx, halftoneScale: v } }),
              rec,
            )
          }
        />
        <div className="flex items-center justify-between">
          <span className={TYPE_SCALE.label}>Halftone inks</span>
          <button
            type="button"
            onClick={() =>
              updateLayerSurface(layer.id, (s) => ({
                ...s,
                postFx: {
                  ...s.postFx,
                  halftoneColorDark: s.postFx.halftoneColorLight,
                  halftoneColorLight: s.postFx.halftoneColorDark,
                },
              }))
            }
            className="inline-flex items-center gap-1 text-[11px] text-ink-muted hover:text-ink cursor-pointer"
          >
            <ArrowsLeftRight size={11} aria-hidden="true" />
            <span>Swap</span>
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <span className="text-[10px] text-ink-subtle">Dark ink</span>
            <div className="flex items-center gap-1.5">
              <StudioColorPicker
                size="sm"
                value={fx.halftoneColorDark}
                ariaLabel="Layer halftone dark ink"
                onChange={(hex, rec = true) =>
                  updateLayerSurface(
                    layer.id,
                    (s) => ({ ...s, postFx: { ...s.postFx, halftoneColorDark: hex } }),
                    rec,
                  )
                }
              />
              <input
                type="text"
                value={fx.halftoneColorDark}
                onChange={(e) =>
                  updateLayerSurface(
                    layer.id,
                    (s) => ({ ...s, postFx: { ...s.postFx, halftoneColorDark: e.target.value } }),
                    true,
                  )
                }
                aria-label="Layer halftone dark ink hex"
                className="h-6 min-w-0 flex-1 rounded-xs border border-border bg-surface px-1.5 font-mono text-[10px] text-ink focus:border-signal focus:outline-hidden"
              />
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] text-ink-subtle">Light ink</span>
            <div className="flex items-center gap-1.5">
              <StudioColorPicker
                size="sm"
                value={fx.halftoneColorLight}
                ariaLabel="Layer halftone light ink"
                onChange={(hex, rec = true) =>
                  updateLayerSurface(
                    layer.id,
                    (s) => ({ ...s, postFx: { ...s.postFx, halftoneColorLight: hex } }),
                    rec,
                  )
                }
              />
              <input
                type="text"
                value={fx.halftoneColorLight}
                onChange={(e) =>
                  updateLayerSurface(
                    layer.id,
                    (s) => ({ ...s, postFx: { ...s.postFx, halftoneColorLight: e.target.value } }),
                    true,
                  )
                }
                aria-label="Layer halftone light ink hex"
                className="h-6 min-w-0 flex-1 rounded-xs border border-border bg-surface px-1.5 font-mono text-[10px] text-ink focus:border-signal focus:outline-hidden"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
