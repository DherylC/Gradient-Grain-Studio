import { cn } from '../../lib/cn.ts';
import {
  cancelHoverPreview,
  makeHoverPreviewHandlers,
  previewLayerPatch,
} from '../../lib/hoverPreview.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import { TYPE_SCALE } from '../../styles/Type.ts';
import {
  STROKE_CAPS,
  STROKE_JOINS,
  STROKE_STYLES,
  type ShapeLayer,
  type StrokeCap,
  type StrokeJoin,
  type StrokeStyle,
} from '../../types/studio.ts';
import { SliderField } from '../ui/SliderField.tsx';
import { StudioColorPicker } from '../ui/StudioColorPicker.tsx';

export interface LayerStrokeControlsProps {
  layer: ShapeLayer;
  title?: string;
}

const STYLE_LABELS: Record<StrokeStyle, string> = {
  solid: 'Solid',
  dashed: 'Dashed',
  dotted: 'Dotted',
};

const CAP_LABELS: Record<StrokeCap, string> = {
  butt: 'Flat',
  round: 'Round',
  square: 'Square',
};

const JOIN_LABELS: Record<StrokeJoin, string> = {
  miter: 'Sharp',
  round: 'Round',
  bevel: 'Bevel',
};

export function LayerStrokeControls({ layer, title = 'Border / Stroke' }: LayerStrokeControlsProps) {
  const updateLayer = useStudioStore((s) => s.updateLayer);

  return (
    <section className="space-y-3 border-t border-border pt-4">
      <h2 className={TYPE_SCALE.sectionHeading}>{title}</h2>
      <div className="flex items-center gap-2">
        <StudioColorPicker
          value={layer.strokeColor}
          ariaLabel="Stroke color"
          onChange={(hex, record = true) =>
            updateLayer(layer.id, (l) => ({ ...l, strokeColor: hex }), record)
          }
        />
        <div className="flex-1">
          <SliderField
            id={`${layer.id}-stroke-width`}
            label="Width"
            value={layer.strokeWidth}
            min={0}
            max={60}
            step={1}
            precision={0}
            unit="px"
            defaultValue={0}
            onChange={(v, rec) =>
              updateLayer(layer.id, (l) => ({ ...l, strokeWidth: v }), rec)
            }
          />
        </div>
      </div>

      {layer.strokeWidth > 0 && (
        <div className="space-y-3 rounded-sm border border-border bg-surface/35 p-2.5">
          <div className="space-y-1.5">
            <span className={TYPE_SCALE.label}>Pattern</span>
            <div className="grid grid-cols-3 gap-1">
              {STROKE_STYLES.map((style) => {
                const active = layer.strokeStyle === style;
                const hoverHandlers = makeHoverPreviewHandlers(() =>
                  previewLayerPatch(layer.id, (l) => ({ ...l, strokeStyle: style })),
                );
                return (
                  <button
                    key={style}
                    type="button"
                    {...hoverHandlers}
                    onClick={() => {
                      cancelHoverPreview(true);
                      updateLayer(layer.id, (l) => ({ ...l, strokeStyle: style }));
                    }}
                    aria-pressed={active}
                    className={cn(
                      'h-7 rounded-sm border text-[11px] transition-colors cursor-pointer',
                      active
                        ? 'border-signal bg-signal/15 text-ink font-medium'
                        : 'border-border bg-surface/60 text-ink-muted hover:text-ink',
                    )}
                  >
                    {STYLE_LABELS[style]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <span className={TYPE_SCALE.label}>Dash ends</span>
              <div className="grid grid-cols-3 gap-1">
                {STROKE_CAPS.map((cap) => {
                  const active = layer.strokeCap === cap;
                  const hoverHandlers = makeHoverPreviewHandlers(() =>
                    previewLayerPatch(layer.id, (l) => ({ ...l, strokeCap: cap })),
                  );
                  return (
                    <button
                      key={cap}
                      type="button"
                      {...hoverHandlers}
                      onClick={() => {
                        cancelHoverPreview(true);
                        updateLayer(layer.id, (l) => ({ ...l, strokeCap: cap }));
                      }}
                      aria-pressed={active}
                      className={cn(
                        'h-6 rounded-xs border text-[10px] transition-colors cursor-pointer',
                        active
                          ? 'border-signal bg-signal/15 text-ink font-medium'
                          : 'border-border bg-surface/60 text-ink-muted hover:text-ink',
                      )}
                    >
                      {CAP_LABELS[cap]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <span className={TYPE_SCALE.label}>Border points</span>
              <div className="grid grid-cols-3 gap-1">
                {STROKE_JOINS.map((join) => {
                  const active = layer.strokeJoin === join;
                  const hoverHandlers = makeHoverPreviewHandlers(() =>
                    previewLayerPatch(layer.id, (l) => ({ ...l, strokeJoin: join })),
                  );
                  return (
                    <button
                      key={join}
                      type="button"
                      {...hoverHandlers}
                      onClick={() => {
                        cancelHoverPreview(true);
                        updateLayer(layer.id, (l) => ({ ...l, strokeJoin: join }));
                      }}
                      aria-pressed={active}
                      className={cn(
                        'h-6 rounded-xs border text-[10px] transition-colors cursor-pointer',
                        active
                          ? 'border-signal bg-signal/15 text-ink font-medium'
                          : 'border-border bg-surface/60 text-ink-muted hover:text-ink',
                      )}
                    >
                      {JOIN_LABELS[join]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {layer.strokeStyle === 'dashed' && (
            <SliderField
              id={`${layer.id}-dash-length`}
              label="Dash length"
              value={layer.strokeDashLength}
              min={1}
              max={120}
              step={1}
              precision={0}
              unit="px"
              defaultValue={12}
              onChange={(v, rec) =>
                updateLayer(layer.id, (l) => ({ ...l, strokeDashLength: v }), rec)
              }
            />
          )}

          {(layer.strokeStyle === 'dashed' || layer.strokeStyle === 'dotted') && (
            <>
              <SliderField
                id={`${layer.id}-dash-gap`}
                label={layer.strokeStyle === 'dotted' ? 'Dot spacing' : 'Dash gap'}
                value={layer.strokeDashGap}
                min={1}
                max={120}
                step={1}
                precision={0}
                unit="px"
                defaultValue={8}
                onChange={(v, rec) =>
                  updateLayer(layer.id, (l) => ({ ...l, strokeDashGap: v }), rec)
                }
              />
              <SliderField
                id={`${layer.id}-dash-offset`}
                label="Dash offset"
                value={layer.strokeDashOffset}
                min={0}
                max={200}
                step={1}
                precision={0}
                unit="px"
                defaultValue={0}
                onChange={(v, rec) =>
                  updateLayer(layer.id, (l) => ({ ...l, strokeDashOffset: v }), rec)
                }
              />
            </>
          )}
        </div>
      )}
    </section>
  );
}
