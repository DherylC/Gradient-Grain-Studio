import { cn } from '../../lib/cn.ts';
import { MAX_COLORS_BY_MODE } from '../../lib/defaultConfig.ts';
import {
  cancelHoverPreview,
  makeHoverPreviewHandlers,
  previewLayerPatch,
} from '../../lib/hoverPreview.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import { TYPE_SCALE } from '../../styles/Type.ts';
import { LAYER_FILL_TYPES, type LayerFillType, type ShapeLayer } from '../../types/studio.ts';
import { DraggableColorRamp } from '../ui/DraggableColorRamp.tsx';
import { SliderField } from '../ui/SliderField.tsx';
import { StudioColorPicker } from '../ui/StudioColorPicker.tsx';
import { StudioSwitch } from '../ui/StudioSwitch.tsx';

export interface LayerFillPanelProps {
  layer: ShapeLayer;
}

const FILL_LABELS: Record<LayerFillType, string> = {
  shader: 'Shader',
  'linear-gradient': 'Linear',
  'radial-gradient': 'Radial',
  solid: 'Solid',
};

export function LayerFillPanel({ layer }: LayerFillPanelProps) {
  const updateLayer = useStudioStore((s) => s.updateLayer);
  const updateLayerSurface = useStudioStore((s) => s.updateLayerSurface);
  const addLayerColorStop = useStudioStore((s) => s.addLayerColorStop);
  const removeLayerColorStop = useStudioStore((s) => s.removeLayerColorStop);
  const updateLayerColorStop = useStudioStore((s) => s.updateLayerColorStop);
  const toggleLayerColorStopLock = useStudioStore((s) => s.toggleLayerColorStopLock);
  const reorderLayerColorStop = useStudioStore((s) => s.reorderLayerColorStop);
  const reverseLayerColors = useStudioStore((s) => s.reverseLayerColors);
  const shiftLayerColors = useStudioStore((s) => s.shiftLayerColors);

  const surface = layer.surface;
  const maxColors = MAX_COLORS_BY_MODE[surface.engineMode];

  return (
    <div className="space-y-5 p-3">
      <section className="space-y-2">
        <span className={TYPE_SCALE.sectionHeading}>Fill type</span>
        <div className="grid grid-cols-4 gap-1">
          {LAYER_FILL_TYPES.map((ft) => {
            const active = layer.fillType === ft;
            const hoverHandlers = makeHoverPreviewHandlers(() =>
              previewLayerPatch(layer.id, (l) => ({ ...l, fillType: ft })),
            );
            return (
              <button
                key={ft}
                type="button"
                {...hoverHandlers}
                onClick={() => {
                  cancelHoverPreview(true);
                  updateLayer(layer.id, (l) => ({ ...l, fillType: ft }));
                }}
                aria-pressed={active}
                className={cn(
                  'h-7 rounded-sm border text-[11px] transition-colors cursor-pointer',
                  active
                    ? 'border-signal bg-signal/15 text-ink font-medium'
                    : 'border-border bg-surface/60 text-ink-muted hover:text-ink',
                )}
              >
                {FILL_LABELS[ft]}
              </button>
            );
          })}
        </div>
      </section>

      {layer.fillType === 'solid' && (
        <section className="space-y-2 border-t border-border pt-4">
          <label htmlFor="layer-solid-hex" className={TYPE_SCALE.label}>
            Fill color
          </label>
          <div className="flex items-center gap-2">
            <StudioColorPicker
              value={layer.solidColor}
              ariaLabel="Pick shape fill color"
              onChange={(hex, record = true) =>
                updateLayer(layer.id, (l) => ({ ...l, solidColor: hex }), record)
              }
            />
            <input
              id="layer-solid-hex"
              type="text"
              value={layer.solidColor}
              onChange={(e) =>
                updateLayer(layer.id, (l) => ({ ...l, solidColor: e.target.value }), true)
              }
              className="h-7 flex-1 rounded-sm border border-border bg-surface px-2 font-mono text-xs text-ink focus:border-signal focus:outline-hidden"
            />
          </div>
        </section>
      )}

      {layer.fillType === 'linear-gradient' && (
        <section className="border-t border-border pt-4">
          <SliderField
            id="layer-grad-angle"
            label="Gradient angle"
            value={layer.gradientAngle}
            min={-180}
            max={180}
            step={1}
            precision={0}
            unit="°"
            defaultValue={135}
            onChange={(v, rec) =>
              updateLayer(layer.id, (l) => ({ ...l, gradientAngle: v }), rec)
            }
          />
        </section>
      )}

      {layer.fillType === 'shader' && (
        <section className="space-y-3 border-t border-border pt-4">
          <div className="flex items-center justify-between">
            <span className={TYPE_SCALE.sectionHeading}>Transparent shader base</span>
            <StudioSwitch
              checked={surface.transparentBg}
              ariaLabel="Toggle shape transparent shader base"
              onChange={(checked) =>
                updateLayerSurface(layer.id, (s) => ({ ...s, transparentBg: checked }))
              }
            />
          </div>

          <div className={cn('space-y-1.5', surface.transparentBg && 'opacity-45')}>
            <label htmlFor="layer-backdrop-hex" className={TYPE_SCALE.label}>
              Shader backdrop
            </label>
            <div className="flex items-center gap-2">
              <StudioColorPicker
                value={surface.colorBack}
                disabled={surface.transparentBg}
                ariaLabel="Pick shape shader backdrop"
                onChange={(hex, record = true) =>
                  updateLayerSurface(layer.id, (s) => ({ ...s, colorBack: hex }), record)
                }
              />
              <input
                id="layer-backdrop-hex"
                type="text"
                value={surface.colorBack}
                disabled={surface.transparentBg}
                onChange={(e) =>
                  updateLayerSurface(
                    layer.id,
                    (s) => ({ ...s, colorBack: e.target.value }),
                    true,
                  )
                }
                className="h-7 flex-1 rounded-sm border border-border bg-surface px-2 font-mono text-xs text-ink focus:border-signal focus:outline-hidden disabled:cursor-not-allowed"
              />
            </div>
          </div>
        </section>
      )}

      {layer.fillType !== 'solid' && (
        <section className="space-y-2.5 border-t border-border pt-4">
          <div className="flex items-center justify-between">
            <span className={TYPE_SCALE.sectionHeading}>Color ramp</span>
            <span className={TYPE_SCALE.monoReadout}>
              {surface.colors.length}/{maxColors}
            </span>
          </div>

          <DraggableColorRamp
            colors={surface.colors}
            maxColors={maxColors}
            onAdd={() => addLayerColorStop(layer.id)}
            onRemove={(id) => removeLayerColorStop(layer.id, id)}
            onUpdate={(id, hex, rec) => updateLayerColorStop(layer.id, id, hex, rec)}
            onToggleLock={(id) => toggleLayerColorStopLock(layer.id, id)}
            onReorder={(from, to) => reorderLayerColorStop(layer.id, from, to)}
            onReverse={() => reverseLayerColors(layer.id)}
            onShift={() => shiftLayerColors(layer.id, 1)}
          />
        </section>
      )}
    </div>
  );
}
