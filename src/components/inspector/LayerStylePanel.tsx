import { cn } from '../../lib/cn.ts';
import {
  cancelHoverPreview,
  makeHoverPreviewHandlers,
  previewLayerPatch,
  previewSurfacePatch,
  scheduleHoverPreview,
} from '../../lib/hoverPreview.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import { TYPE_SCALE } from '../../styles/Type.ts';
import {
  ENGINE_MODES,
  LAYER_BLEND_MODES,
  SHAPE_KINDS,
  type EngineMode,
  type LayerBlendMode,
  type ShapeKind,
  type ShapeLayer,
} from '../../types/studio.ts';
import { SliderField } from '../ui/SliderField.tsx';
import { StudioSelect, type StudioSelectOption } from '../ui/StudioSelect.tsx';
import { LayerStrokeControls } from './LayerStrokeControls.tsx';
import { ShaderParamsFields } from './ShaderParamsFields.tsx';

export interface LayerStylePanelProps {
  layer: ShapeLayer;
}

const SHAPE_OPTIONS: readonly StudioSelectOption<ShapeKind>[] = SHAPE_KINDS.map((s) => {
  switch (s) {
    case 'rect':
      return { value: s, label: 'Rectangle' };
    case 'rounded-rect':
      return { value: s, label: 'Rounded rectangle' };
    case 'ellipse':
      return { value: s, label: 'Circle / Ellipse' };
    case 'triangle':
      return { value: s, label: 'Triangle' };
    case 'polygon':
      return { value: s, label: 'Polygon' };
    case 'star':
      return { value: s, label: 'Star' };
    case 'diamond':
      return { value: s, label: 'Diamond' };
    case 'ring':
      return { value: s, label: 'Ring / Donut' };
    case 'cross':
      return { value: s, label: 'Cross / Plus' };
    case 'arrow':
      return { value: s, label: 'Arrow' };
    case 'pill':
      return { value: s, label: 'Pill' };
    case 'arch':
      return { value: s, label: 'Arch' };
    case 'blob':
      return { value: s, label: 'Organic blob' };
    case 'heart':
      return { value: s, label: 'Heart' };
    case 'crescent':
      return { value: s, label: 'Crescent moon' };
  }
});

const BLEND_OPTIONS: readonly StudioSelectOption<LayerBlendMode>[] = LAYER_BLEND_MODES.map((b) => ({
  value: b,
  label: b === 'source-over' ? 'Normal' : b,
}));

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

export function LayerStylePanel({ layer }: LayerStylePanelProps) {
  const updateLayer = useStudioStore((s) => s.updateLayer);
  const updateLayerSurface = useStudioStore((s) => s.updateLayerSurface);
  const clearLayerBooleanOps = useStudioStore((s) => s.clearLayerBooleanOps);

  const surface = layer.surface;

  return (
    <div className="space-y-5 p-3">
      <section className="space-y-3">
        <h2 className={TYPE_SCALE.sectionHeading}>
          {layer.kind === 'shape' ? 'Appearance & shape' : 'Appearance'}
        </h2>
        {layer.kind === 'shape' ? (
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <span className={TYPE_SCALE.label}>Shape</span>
              <StudioSelect
                ariaLabel="Shape geometry"
                value={layer.shape}
                options={SHAPE_OPTIONS}
                onChange={(shape) => updateLayer(layer.id, (l) => ({ ...l, shape }))}
              />
            </div>
            <div className="space-y-1">
              <span className={TYPE_SCALE.label}>Blend mode</span>
              <StudioSelect
                ariaLabel="Layer blend mode"
                value={layer.blendMode}
                options={BLEND_OPTIONS}
                onOptionHover={(blendMode) =>
                  scheduleHoverPreview(() =>
                    previewLayerPatch(layer.id, (l) => ({ ...l, blendMode })),
                  )
                }
                onOptionLeave={() => cancelHoverPreview(false)}
                onChange={(blendMode) => {
                  cancelHoverPreview(true);
                  updateLayer(layer.id, (l) => ({ ...l, blendMode }));
                }}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-1">
            <span className={TYPE_SCALE.label}>Blend mode</span>
            <StudioSelect
              ariaLabel="Layer blend mode"
              value={layer.blendMode}
              options={BLEND_OPTIONS}
              onOptionHover={(blendMode) =>
                scheduleHoverPreview(() =>
                  previewLayerPatch(layer.id, (l) => ({ ...l, blendMode })),
                )
              }
              onOptionLeave={() => cancelHoverPreview(false)}
              onChange={(blendMode) => {
                cancelHoverPreview(true);
                updateLayer(layer.id, (l) => ({ ...l, blendMode }));
              }}
            />
          </div>
        )}

        <SliderField
          id="layer-opacity"
          label="Opacity"
          value={Math.round(layer.opacity * 100)}
          min={0}
          max={100}
          step={1}
          precision={0}
          unit="%"
          defaultValue={100}
          onChange={(v, rec) =>
            updateLayer(layer.id, (l) => ({ ...l, opacity: v / 100 }), rec)
          }
        />

        {layer.kind === 'shape' &&
          (layer.shape === 'rect' ||
            layer.shape === 'rounded-rect' ||
            layer.shape === 'triangle' ||
            layer.shape === 'polygon' ||
            layer.shape === 'star' ||
            layer.shape === 'diamond' ||
            layer.shape === 'cross' ||
            layer.shape === 'arrow') && (
            <SliderField
              id="layer-corner-radius"
              label="Corner roundness"
              value={layer.cornerRadius}
              min={0}
              max={Math.max(40, Math.round(Math.min(layer.width, layer.height) * 0.5))}
              step={1}
              precision={0}
              unit="px"
              defaultValue={layer.shape === 'rounded-rect' ? 40 : 0}
              onChange={(v, rec) =>
                updateLayer(layer.id, (l) => ({ ...l, cornerRadius: v }), rec)
              }
            />
          )}

        {layer.kind === 'shape' &&
          (layer.shape === 'polygon' || layer.shape === 'star' || layer.shape === 'blob') && (
            <SliderField
              id="layer-sides"
              label={
                layer.shape === 'blob'
                  ? 'Organic lobes'
                  : layer.shape === 'star'
                    ? 'Star points'
                    : 'Sides'
              }
              value={layer.sides}
              min={layer.shape === 'polygon' ? 3 : layer.shape === 'blob' ? 5 : 4}
              max={12}
              step={1}
              precision={0}
              defaultValue={layer.shape === 'polygon' ? 6 : layer.shape === 'blob' ? 8 : 5}
              onChange={(v, rec) => updateLayer(layer.id, (l) => ({ ...l, sides: v }), rec)}
            />
          )}

        {layer.kind === 'shape' &&
          (layer.shape === 'triangle' ||
            (layer.shape === 'polygon' && layer.sides === 3) ||
            layer.shape === 'diamond' ||
            layer.shape === 'arrow') && (
            <SliderField
              id="layer-apex-offset"
              label={
                layer.shape === 'diamond'
                  ? 'Waist vertical pos'
                  : layer.shape === 'arrow'
                    ? 'Shaft length split'
                    : 'Top point offset'
              }
              value={Math.round(layer.apexOffset * 100)}
              min={layer.shape === 'diamond' ? 15 : layer.shape === 'arrow' ? 20 : 5}
              max={layer.shape === 'diamond' ? 85 : layer.shape === 'arrow' ? 85 : 95}
              step={1}
              precision={0}
              unit="%"
              defaultValue={layer.shape === 'arrow' ? 55 : 50}
              onChange={(v, rec) =>
                updateLayer(layer.id, (l) => ({ ...l, apexOffset: v / 100 }), rec)
              }
            />
          )}

        {layer.kind === 'shape' &&
          (layer.shape === 'star' ||
            layer.shape === 'ring' ||
            layer.shape === 'cross' ||
            layer.shape === 'arrow' ||
            layer.shape === 'arch' ||
            layer.shape === 'blob' ||
            layer.shape === 'heart' ||
            layer.shape === 'crescent') && (
            <SliderField
              id="layer-inner-ratio"
              label={
                layer.shape === 'star'
                  ? 'Inner spike ratio'
                  : layer.shape === 'ring'
                    ? 'Inner hole size'
                    : layer.shape === 'cross'
                      ? 'Arm thickness'
                      : layer.shape === 'arrow'
                        ? 'Shaft thickness'
                        : layer.shape === 'arch'
                          ? 'Arch crown height'
                          : layer.shape === 'blob'
                            ? 'Organic wobble'
                            : layer.shape === 'heart'
                              ? 'Top cleft depth'
                              : 'Moon cutout'
              }
              value={layer.innerRadiusRatio}
              min={
                layer.shape === 'blob'
                  ? 0.05
                  : layer.shape === 'ring' || layer.shape === 'arch'
                    ? 0.1
                    : 0.15
              }
              max={layer.shape === 'blob' ? 0.45 : layer.shape === 'arch' ? 1 : 0.92}
              step={0.01}
              defaultValue={0.45}
              onChange={(v, rec) =>
                updateLayer(layer.id, (l) => ({ ...l, innerRadiusRatio: v }), rec)
              }
            />
          )}
      </section>

      <LayerStrokeControls layer={layer} />

      {(layer.booleanOps?.length ?? 0) > 0 && (
        <section className="flex items-center justify-between gap-2 rounded-sm border border-signal/40 bg-signal/10 px-2.5 py-2">
          <span className="text-[11px] text-ink">
            Boolean masks applied ({layer.booleanOps?.length})
          </span>
          <button
            type="button"
            onClick={() => clearLayerBooleanOps(layer.id)}
            className="text-[11px] font-medium text-signal hover:underline cursor-pointer"
          >
            Clear masks
          </button>
        </section>
      )}

      <section className="space-y-3 border-t border-border pt-4">
        <div className="flex items-center justify-between">
          <h2 className={TYPE_SCALE.sectionHeading}>Shader engine</h2>
          {layer.fillType !== 'shader' && (
            <span className="text-[10px] text-ink-subtle">Click to apply shader fill</span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {ENGINE_MODES.map((mode) => {
            const active = layer.fillType === 'shader' && surface.engineMode === mode;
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
          <>
            <ShaderParamsFields
              idPrefix="layer"
              surface={surface}
              onUpdate={(fn, rec) => updateLayerSurface(layer.id, fn, rec)}
              onPreview={(fn) => scheduleHoverPreview(() => previewSurfacePatch(layer.id, fn))}
              onPreviewEnd={() => cancelHoverPreview(false)}
            />

            <SliderField
              id="layer-shader-scale"
              label="Shader scale"
              value={surface.transform.scale}
              min={0.2}
              max={3}
              step={0.01}
              defaultValue={1}
              onChange={(v, rec) =>
                updateLayerSurface(
                  layer.id,
                  (s) => ({ ...s, transform: { ...s.transform, scale: v } }),
                  rec,
                )
              }
            />
            <SliderField
              id="layer-shader-seed"
              label="Shader seed"
              value={surface.motion.seed}
              min={1}
              max={9999}
              step={1}
              precision={0}
              defaultValue={42}
              onChange={(v, rec) =>
                updateLayerSurface(
                  layer.id,
                  (s) => ({ ...s, motion: { ...s.motion, seed: v } }),
                  rec,
                )
              }
            />
          </>
        )}
      </section>
    </div>
  );
}
