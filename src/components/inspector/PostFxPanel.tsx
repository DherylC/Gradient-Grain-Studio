import { ArrowsLeftRight } from '@phosphor-icons/react';
import { DEFAULT_POST_FX } from '../../lib/defaultConfig.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import { STUDIO_COPY, TYPE_SCALE } from '../../styles/Type.ts';
import { SectionLockButton } from '../ui/SectionLockButton.tsx';
import { SliderField } from '../ui/SliderField.tsx';
import { StudioCheckbox } from '../ui/StudioCheckbox.tsx';
import { StudioColorPicker } from '../ui/StudioColorPicker.tsx';

export function PostFxPanel() {
  const fx = useStudioStore((s) => s.config.postFx);
  const updateConfig = useStudioStore((s) => s.updateConfig);

  return (
    <div className="space-y-5 p-3">
      <div className="flex items-center justify-between">
        <h2 className={TYPE_SCALE.sectionHeading}>
          {STUDIO_COPY.inspector.sections.filmGrain}
        </h2>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => updateConfig((p) => ({ ...p, postFx: { ...DEFAULT_POST_FX } }))}
            className="text-[11px] text-ink-muted hover:text-ink cursor-pointer"
          >
            Reset all
          </button>
          <SectionLockButton category="postFx" label="Post-FX pipeline" />
        </div>
      </div>

      <section className="space-y-3">
        <SliderField
          id="fx-grain-intensity"
          label="Grain intensity"
          value={fx.grainIntensity}
          min={0}
          max={1}
          step={0.01}
          defaultValue={0}
          onChange={(v, rec) =>
            updateConfig((p) => ({ ...p, postFx: { ...p.postFx, grainIntensity: v } }), rec)
          }
        />
        <SliderField
          id="fx-grain-size"
          label="Grain size"
          value={fx.grainSize}
          min={1}
          max={5}
          step={0.5}
          precision={1}
          unit="px"
          defaultValue={1}
          onChange={(v, rec) =>
            updateConfig((p) => ({ ...p, postFx: { ...p.postFx, grainSize: v } }), rec)
          }
        />
        <StudioCheckbox
          label="Monochrome grain"
          checked={fx.grainMonochrome}
          onChange={(checked) =>
            updateConfig((p) => ({
              ...p,
              postFx: { ...p.postFx, grainMonochrome: checked },
            }))
          }
        />
      </section>

      <section className="space-y-3 border-t border-border pt-4">
        <h2 className={TYPE_SCALE.sectionHeading}>
          {STUDIO_COPY.inspector.sections.toneColor}
        </h2>
        <SliderField
          id="fx-exposure"
          label="Exposure"
          value={fx.exposure}
          min={-1.5}
          max={1.5}
          step={0.05}
          defaultValue={0}
          onChange={(v, rec) =>
            updateConfig((p) => ({ ...p, postFx: { ...p.postFx, exposure: v } }), rec)
          }
        />
        <SliderField
          id="fx-brightness"
          label="Brightness"
          value={fx.brightness}
          min={-0.35}
          max={0.35}
          step={0.01}
          defaultValue={0}
          onChange={(v, rec) =>
            updateConfig((p) => ({ ...p, postFx: { ...p.postFx, brightness: v } }), rec)
          }
        />
        <SliderField
          id="fx-contrast"
          label="Contrast"
          value={fx.contrast}
          min={0.5}
          max={1.8}
          step={0.01}
          defaultValue={1}
          onChange={(v, rec) =>
            updateConfig((p) => ({ ...p, postFx: { ...p.postFx, contrast: v } }), rec)
          }
        />
        <SliderField
          id="fx-saturation"
          label="Saturation"
          value={fx.saturation}
          min={0}
          max={2}
          step={0.01}
          defaultValue={1}
          onChange={(v, rec) =>
            updateConfig((p) => ({ ...p, postFx: { ...p.postFx, saturation: v } }), rec)
          }
        />
        <SliderField
          id="fx-hue"
          label="Hue shift"
          value={fx.hueShift}
          min={-180}
          max={180}
          step={1}
          precision={0}
          unit="°"
          defaultValue={0}
          onChange={(v, rec) =>
            updateConfig((p) => ({ ...p, postFx: { ...p.postFx, hueShift: v } }), rec)
          }
        />
      </section>

      <section className="space-y-3 border-t border-border pt-4">
        <h2 className={TYPE_SCALE.sectionHeading}>
          {STUDIO_COPY.inspector.sections.optical}
        </h2>
        <SliderField
          id="fx-ca"
          label="Chromatic aberration"
          value={fx.chromaticAberration}
          min={0}
          max={16}
          step={0.5}
          precision={1}
          unit="px"
          defaultValue={0}
          onChange={(v, rec) =>
            updateConfig((p) => ({ ...p, postFx: { ...p.postFx, chromaticAberration: v } }), rec)
          }
        />
        <SliderField
          id="fx-vignette"
          label="Vignette"
          value={fx.vignette}
          min={0}
          max={1}
          step={0.01}
          defaultValue={0}
          onChange={(v, rec) =>
            updateConfig((p) => ({ ...p, postFx: { ...p.postFx, vignette: v } }), rec)
          }
        />
      </section>

      <section className="space-y-3 border-t border-border pt-4">
        <h2 className={TYPE_SCALE.sectionHeading}>
          {STUDIO_COPY.inspector.sections.halftone}
        </h2>
        <SliderField
          id="fx-halftone-mix"
          label="Halftone overlay"
          value={fx.halftoneOverlay}
          min={0}
          max={1}
          step={0.01}
          defaultValue={0}
          onChange={(v, rec) =>
            updateConfig((p) => ({ ...p, postFx: { ...p.postFx, halftoneOverlay: v } }), rec)
          }
        />
        <SliderField
          id="fx-halftone-scale"
          label="Halftone dot scale"
          value={fx.halftoneScale}
          min={1}
          max={10}
          step={1}
          precision={0}
          unit="px"
          defaultValue={3}
          onChange={(v, rec) =>
            updateConfig((p) => ({ ...p, postFx: { ...p.postFx, halftoneScale: v } }), rec)
          }
        />

        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between">
            <span className={TYPE_SCALE.label}>2-color halftone inks</span>
            <button
              type="button"
              onClick={() =>
                updateConfig((p) => ({
                  ...p,
                  postFx: {
                    ...p.postFx,
                    halftoneColorDark: p.postFx.halftoneColorLight,
                    halftoneColorLight: p.postFx.halftoneColorDark,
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
                  ariaLabel="Halftone dark ink"
                  onChange={(hex, rec = true) =>
                    updateConfig(
                      (p) => ({ ...p, postFx: { ...p.postFx, halftoneColorDark: hex } }),
                      rec,
                    )
                  }
                />
                <input
                  type="text"
                  value={fx.halftoneColorDark}
                  onChange={(e) =>
                    updateConfig(
                      (p) => ({ ...p, postFx: { ...p.postFx, halftoneColorDark: e.target.value } }),
                      true,
                    )
                  }
                  aria-label="Halftone dark ink hex"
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
                  ariaLabel="Halftone light ink"
                  onChange={(hex, rec = true) =>
                    updateConfig(
                      (p) => ({ ...p, postFx: { ...p.postFx, halftoneColorLight: hex } }),
                      rec,
                    )
                  }
                />
                <input
                  type="text"
                  value={fx.halftoneColorLight}
                  onChange={(e) =>
                    updateConfig(
                      (p) => ({ ...p, postFx: { ...p.postFx, halftoneColorLight: e.target.value } }),
                      true,
                    )
                  }
                  aria-label="Halftone light ink hex"
                  className="h-6 min-w-0 flex-1 rounded-xs border border-border bg-surface px-1.5 font-mono text-[10px] text-ink focus:border-signal focus:outline-hidden"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
