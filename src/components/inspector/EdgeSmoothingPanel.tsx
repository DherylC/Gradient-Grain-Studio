import { cn } from '../../lib/cn.ts';
import {
  cancelHoverPreview,
  makeHoverPreviewHandlers,
  previewConfigPatch,
} from '../../lib/hoverPreview.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import { STUDIO_COPY, TYPE_SCALE } from '../../styles/Type.ts';
import {
  EDGE_MASK_TYPES,
  EDGE_SMOOTHING_SCOPES,
  FEATHER_CURVES,
  type EdgeMaskType,
  type EdgeSmoothingScope,
  type FeatherCurve,
} from '../../types/studio.ts';
import { SectionLockButton } from '../ui/SectionLockButton.tsx';
import { SliderField } from '../ui/SliderField.tsx';
import { StudioCheckbox } from '../ui/StudioCheckbox.tsx';

const MASK_LABELS: Record<EdgeMaskType, string> = {
  none: 'None',
  box: 'Box feather',
  radial: 'Radial vignette',
  'linear-vertical': 'Top / bottom fade',
};

const CURVE_LABELS: Record<FeatherCurve, string> = {
  linear: 'Linear',
  smoothstep: 'Smoothstep',
  exponential: 'Exponential',
};

const SCOPE_LABELS: Record<EdgeSmoothingScope, string> = {
  background: 'Background only',
  all: 'All (whole design)',
};

export function EdgeSmoothingPanel() {
  const edge = useStudioStore((s) => s.config.edgeSmoothing);
  const transparentBg = useStudioStore((s) => s.config.transparentBg);
  const updateConfig = useStudioStore((s) => s.updateConfig);

  return (
    <div className="space-y-4 p-3">
      <div className="flex items-center justify-between">
        <h2 className={TYPE_SCALE.sectionHeading}>
          {STUDIO_COPY.inspector.sections.edgeMask}
        </h2>
        <SectionLockButton category="edgeSmoothing" label="Edge smoothing" />
      </div>

      <div className="space-y-1.5">
        <span className={TYPE_SCALE.label}>Apply to</span>
        <div className="grid grid-cols-2 gap-1.5">
          {EDGE_SMOOTHING_SCOPES.map((sc) => {
            const active = (edge.scope ?? 'background') === sc;
            const hoverHandlers = makeHoverPreviewHandlers(() =>
              previewConfigPatch((p) => ({
                ...p,
                edgeSmoothing: { ...p.edgeSmoothing, scope: sc },
              })),
            );
            return (
              <button
                key={sc}
                type="button"
                {...hoverHandlers}
                onClick={() => {
                  cancelHoverPreview(true);
                  updateConfig((p) => ({
                    ...p,
                    edgeSmoothing: { ...p.edgeSmoothing, scope: sc },
                  }));
                }}
                aria-pressed={active}
                className={cn(
                  'h-7 rounded-sm border px-2 text-[11px] transition-colors cursor-pointer',
                  active
                    ? 'border-signal bg-signal/15 text-ink font-medium'
                    : 'border-border bg-surface/60 text-ink-muted hover:text-ink',
                )}
              >
                {SCOPE_LABELS[sc]}
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-xs leading-relaxed text-ink-muted">
        {edge.scope === 'all'
          ? transparentBg
            ? 'Fades background, shapes, and typography cleanly into alpha transparency.'
            : 'Fades the entire layered design into the backdrop color.'
          : transparentBg
            ? 'Fades background boundaries cleanly into alpha transparency.'
            : 'Fades background boundaries into the backdrop color to prevent hard clipping.'}
      </p>

      <div className="grid grid-cols-2 gap-1.5">
        {EDGE_MASK_TYPES.map((mask) => {
          const active = edge.maskType === mask;
          const hoverHandlers = makeHoverPreviewHandlers(() =>
            previewConfigPatch((p) => ({
              ...p,
              edgeSmoothing: { ...p.edgeSmoothing, maskType: mask },
            })),
          );
          return (
            <button
              key={mask}
              type="button"
              {...hoverHandlers}
              onClick={() => {
                cancelHoverPreview(true);
                updateConfig((p) => ({
                  ...p,
                  edgeSmoothing: { ...p.edgeSmoothing, maskType: mask },
                }));
              }}
              aria-pressed={active}
              className={cn(
                'h-8 rounded-sm border px-2 text-xs transition-colors cursor-pointer',
                active
                  ? 'border-signal bg-signal/15 text-ink font-medium'
                  : 'border-border bg-surface/60 text-ink-muted hover:text-ink',
              )}
            >
              {MASK_LABELS[mask]}
            </button>
          );
        })}
      </div>

      {edge.maskType !== 'none' && (
        <div className="space-y-4 border-t border-border pt-4">
          <SliderField
            id="edge-feather-width"
            label="Feather width"
            value={Math.round(edge.featherWidth * 100)}
            min={0}
            max={50}
            step={1}
            precision={0}
            unit="%"
            defaultValue={18}
            onChange={(v, rec) =>
              updateConfig(
                (p) => ({
                  ...p,
                  edgeSmoothing: { ...p.edgeSmoothing, featherWidth: v / 100 },
                }),
                rec,
              )
            }
          />

          <div className="space-y-1.5">
            <span className={TYPE_SCALE.label}>Falloff curve</span>
            <div className="grid grid-cols-3 gap-1">
              {FEATHER_CURVES.map((curve) => {
                const active = edge.featherCurve === curve;
                const hoverHandlers = makeHoverPreviewHandlers(() =>
                  previewConfigPatch((p) => ({
                    ...p,
                    edgeSmoothing: { ...p.edgeSmoothing, featherCurve: curve },
                  })),
                );
                return (
                  <button
                    key={curve}
                    type="button"
                    {...hoverHandlers}
                    onClick={() => {
                      cancelHoverPreview(true);
                      updateConfig((p) => ({
                        ...p,
                        edgeSmoothing: { ...p.edgeSmoothing, featherCurve: curve },
                      }));
                    }}
                    aria-pressed={active}
                    className={cn(
                      'h-7 rounded-sm border text-[11px] transition-colors cursor-pointer',
                      active
                        ? 'border-signal bg-signal/15 text-ink font-medium'
                        : 'border-border bg-surface/60 text-ink-muted hover:text-ink',
                    )}
                  >
                    {CURVE_LABELS[curve]}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="space-y-3 border-t border-border pt-3"
            {...makeHoverPreviewHandlers(() =>
              previewConfigPatch((p) => ({
                ...p,
                edgeSmoothing: { ...p.edgeSmoothing, grainyEdge: !p.edgeSmoothing.grainyEdge },
              })),
            )}
          >
            <StudioCheckbox
              label="Grainy / stippled edge dissolve"
              checked={edge.grainyEdge}
              onChange={(checked) => {
                cancelHoverPreview(true);
                updateConfig((p) => ({
                  ...p,
                  edgeSmoothing: { ...p.edgeSmoothing, grainyEdge: checked },
                }));
              }}
            />

            {edge.grainyEdge && (
              <SliderField
                id="edge-grain-amount"
                label="Stipple edge amount"
                value={edge.grainAmount}
                min={0}
                max={1}
                step={0.01}
                defaultValue={0.45}
                onChange={(v, rec) =>
                  updateConfig(
                    (p) => ({
                      ...p,
                      edgeSmoothing: { ...p.edgeSmoothing, grainAmount: v },
                    }),
                    rec,
                  )
                }
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
