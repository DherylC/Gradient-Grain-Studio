import { Shuffle } from '@phosphor-icons/react';
import type { ShaderFit } from '@paper-design/shaders';
import { cn } from '../../lib/cn.ts';
import { DEFAULT_TRANSFORM } from '../../lib/defaultConfig.ts';
import {
  cancelHoverPreview,
  makeHoverPreviewHandlers,
  previewConfigPatch,
  previewEngineMode,
  previewSurfacePatch,
  scheduleHoverPreview,
} from '../../lib/hoverPreview.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import { STUDIO_COPY, TYPE_SCALE } from '../../styles/Type.ts';
import { ENGINE_MODES, type EngineMode } from '../../types/studio.ts';
import { SectionLockButton } from '../ui/SectionLockButton.tsx';
import { SliderField } from '../ui/SliderField.tsx';
import { StudioSelect, type StudioSelectOption } from '../ui/StudioSelect.tsx';
import { ShaderParamsFields } from './ShaderParamsFields.tsx';

const FIT_OPTIONS: readonly StudioSelectOption<ShaderFit>[] = [
  { value: 'contain', label: 'Contain' },
  { value: 'cover', label: 'Cover' },
  { value: 'none', label: 'Free / None' },
];

export function EngineTransformPanel() {
  const config = useStudioStore((s) => s.config);
  const updateConfig = useStudioStore((s) => s.updateConfig);

  const modeLabels: Record<EngineMode, string> = {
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

  return (
    <div className="space-y-5 p-3">
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className={TYPE_SCALE.sectionHeading}>
            {STUDIO_COPY.inspector.sections.engineMode}
          </h2>
          <SectionLockButton category="engineMode" label="Engine mode" />
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {ENGINE_MODES.map((mode) => {
            const active = config.engineMode === mode;
            const hoverHandlers = makeHoverPreviewHandlers(() => previewEngineMode(mode));
            return (
              <button
                key={mode}
                type="button"
                {...hoverHandlers}
                onClick={() => {
                  cancelHoverPreview(true);
                  updateConfig((prev) => ({ ...prev, engineMode: mode }));
                }}
                aria-pressed={active}
                className={cn(
                  'h-7 rounded-sm border text-xs transition-colors cursor-pointer',
                  active
                    ? 'border-signal bg-signal/15 text-ink font-medium'
                    : 'border-border bg-surface/60 text-ink-muted hover:text-ink',
                )}
              >
                {modeLabels[mode]}
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-3 border-t border-border pt-4">
        <h2 className={TYPE_SCALE.sectionHeading}>
          {STUDIO_COPY.inspector.sections.shaderParams}
        </h2>

        <ShaderParamsFields
          idPrefix="bg"
          surface={config}
          onUpdate={(fn, rec) => updateConfig((prev) => ({ ...prev, ...fn(prev) }), rec)}
          onPreview={(fn) => scheduleHoverPreview(() => previewSurfacePatch(null, fn))}
          onPreviewEnd={() => cancelHoverPreview(false)}
        />
      </section>

      <section className="space-y-3 border-t border-border pt-4">
        <div className="flex items-center justify-between">
          <h2 className={TYPE_SCALE.sectionHeading}>
            {STUDIO_COPY.inspector.sections.geometry}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => updateConfig((p) => ({ ...p, transform: { ...DEFAULT_TRANSFORM } }))}
              className="text-[11px] text-ink-muted hover:text-ink cursor-pointer"
            >
              Reset
            </button>
            <SectionLockButton category="transform" label="Shape and transform" />
          </div>
        </div>

        <SliderField
          id="tf-scale"
          label="Scale / zoom"
          value={config.transform.scale}
          min={0.2}
          max={3}
          step={0.01}
          defaultValue={1}
          onChange={(v, rec) =>
            updateConfig((p) => ({ ...p, transform: { ...p.transform, scale: v } }), rec)
          }
        />
        <div className="grid grid-cols-2 gap-2.5">
          <SliderField
            id="tf-stretchX"
            label="Stretch X"
            value={config.transform.stretchX}
            min={0.5}
            max={2}
            step={0.02}
            defaultValue={1}
            onChange={(v, rec) =>
              updateConfig((p) => ({ ...p, transform: { ...p.transform, stretchX: v } }), rec)
            }
          />
          <SliderField
            id="tf-stretchY"
            label="Stretch Y"
            value={config.transform.stretchY}
            min={0.5}
            max={2}
            step={0.02}
            defaultValue={1}
            onChange={(v, rec) =>
              updateConfig((p) => ({ ...p, transform: { ...p.transform, stretchY: v } }), rec)
            }
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <SliderField
            id="tf-offsetX"
            label="Left / Right"
            value={config.transform.offsetX}
            min={-1}
            max={1}
            step={0.01}
            defaultValue={0}
            onChange={(v, rec) =>
              updateConfig((p) => ({ ...p, transform: { ...p.transform, offsetX: v } }), rec)
            }
          />
          <SliderField
            id="tf-offsetY"
            label="Higher / Lower"
            value={config.transform.offsetY}
            min={-1}
            max={1}
            step={0.01}
            defaultValue={0}
            onChange={(v, rec) =>
              updateConfig((p) => ({ ...p, transform: { ...p.transform, offsetY: v } }), rec)
            }
          />
        </div>
        <SliderField
          id="tf-rotation"
          label="Rotation"
          value={config.transform.rotation}
          min={-360}
          max={360}
          step={1}
          precision={0}
          unit="°"
          defaultValue={0}
          onChange={(v, rec) =>
            updateConfig((p) => ({ ...p, transform: { ...p.transform, rotation: v } }), rec)
          }
        />
        <div className="space-y-1">
          <span className={TYPE_SCALE.label}>Fit mode</span>
          <StudioSelect
            ariaLabel="Fit mode"
            value={config.transform.fit}
            options={FIT_OPTIONS}
            onOptionHover={(fit) =>
              scheduleHoverPreview(() =>
                previewConfigPatch((p) => ({ ...p, transform: { ...p.transform, fit } })),
              )
            }
            onOptionLeave={() => cancelHoverPreview(false)}
            onChange={(fit) => {
              cancelHoverPreview(true);
              updateConfig((p) => ({ ...p, transform: { ...p.transform, fit } }));
            }}
          />
        </div>
      </section>

      <section className="space-y-3 border-t border-border pt-4">
        <div className="flex items-center justify-between">
          <h2 className={TYPE_SCALE.sectionHeading}>
            {STUDIO_COPY.inspector.sections.seeding}
          </h2>
          <button
            type="button"
            onClick={() =>
              updateConfig((p) => ({
                ...p,
                motion: {
                  ...p.motion,
                  seed: Math.floor(Math.random() * 9999) + 1,
                },
              }))
            }
            className="inline-flex items-center gap-1 text-[11px] text-ink-muted hover:text-ink cursor-pointer"
          >
            <Shuffle size={11} aria-hidden="true" />
            <span>New seed</span>
          </button>
        </div>

        <SliderField
          id="motion-seed"
          label="Deterministic seed"
          value={config.motion.seed}
          min={1}
          max={9999}
          step={1}
          precision={0}
          defaultValue={14}
          onChange={(v, rec) =>
            updateConfig((p) => ({ ...p, motion: { ...p.motion, seed: v } }), rec)
          }
        />
        <SliderField
          id="motion-frame"
          label="Frame scrubber"
          value={config.motion.frame}
          min={0}
          max={10000}
          step={10}
          precision={0}
          unit="ms"
          defaultValue={1800}
          onChange={(v, rec) =>
            updateConfig((p) => ({ ...p, motion: { ...p.motion, frame: v } }), rec)
          }
        />
        <SliderField
          id="motion-speed"
          label="Animation speed"
          value={config.motion.speed}
          min={0}
          max={3}
          step={0.05}
          defaultValue={0.6}
          onChange={(v, rec) =>
            updateConfig((p) => ({ ...p, motion: { ...p.motion, speed: v } }), rec)
          }
        />
      </section>
    </div>
  );
}
