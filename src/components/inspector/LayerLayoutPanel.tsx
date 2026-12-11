import { useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { Copy, Trash } from '@phosphor-icons/react';
import { useStudioStore } from '../../store/useStudioStore.ts';
import { TYPE_SCALE } from '../../styles/Type.ts';
import type { GradientConfig, ShapeLayer } from '../../types/studio.ts';
import { SliderField } from '../ui/SliderField.tsx';

export interface LayerLayoutPanelProps {
  layer: ShapeLayer;
}

type NumericField = 'x' | 'y' | 'width' | 'height';

export function LayerLayoutPanel({ layer }: LayerLayoutPanelProps) {
  const canvasSize = useStudioStore((s) => s.config.canvasSize);
  const updateLayer = useStudioStore((s) => s.updateLayer);
  const duplicateLayer = useStudioStore((s) => s.duplicateLayer);
  const removeLayer = useStudioStore((s) => s.removeLayer);
  const commitHistorySnapshot = useStudioStore((s) => s.commitHistorySnapshot);

  const scrubRef = useRef<{
    field: NumericField;
    startX: number;
    startVal: number;
    moved: boolean;
    snapshot: GradientConfig;
  } | null>(null);

  const clampDimension = (val: number) => Math.max(24, Math.min(16384, Math.round(val)));

  const startScrub = (field: NumericField, e: ReactPointerEvent<HTMLLabelElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    scrubRef.current = {
      field,
      startX: e.clientX,
      startVal: Math.round(layer[field]),
      moved: false,
      snapshot: useStudioStore.getState().config,
    };
  };

  const moveScrub = (e: ReactPointerEvent<HTMLLabelElement>) => {
    const scrub = scrubRef.current;
    if (!scrub) return;
    const dx = e.clientX - scrub.startX;
    if (!scrub.moved && Math.abs(dx) < 2) return;
    scrub.moved = true;
    const delta = Math.round(dx * (e.shiftKey ? 0.25 : 1));
    const raw = scrub.startVal + delta;
    const nextVal =
      scrub.field === 'width' || scrub.field === 'height'
        ? clampDimension(raw)
        : Math.round(raw);
    updateLayer(layer.id, (l) => ({ ...l, [scrub.field]: nextVal }), false);
  };

  const endScrub = () => {
    const scrub = scrubRef.current;
    if (!scrub) return;
    scrubRef.current = null;
    if (scrub.moved) {
      commitHistorySnapshot(scrub.snapshot);
    }
  };

  return (
    <div className="space-y-5 p-3">
      <section className="space-y-3">
        <h2 className={TYPE_SCALE.sectionHeading}>Position &amp; dimensions</h2>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label
              htmlFor="layer-pos-x"
              onPointerDown={(e) => startScrub('x', e)}
              onPointerMove={moveScrub}
              onPointerUp={endScrub}
              onPointerCancel={endScrub}
              title="Drag horizontally to scrub value"
              className={`${TYPE_SCALE.label} cursor-ew-resize select-none`}
            >
              Center X (px)
            </label>
            <input
              id="layer-pos-x"
              type="number"
              value={Math.round(layer.x)}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) updateLayer(layer.id, (l) => ({ ...l, x: Math.round(v) }));
              }}
              className="h-7 w-full rounded-sm border border-border bg-surface px-2 font-mono text-xs tabular-nums text-ink focus:border-signal focus:outline-hidden"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="layer-pos-y"
              onPointerDown={(e) => startScrub('y', e)}
              onPointerMove={moveScrub}
              onPointerUp={endScrub}
              onPointerCancel={endScrub}
              title="Drag horizontally to scrub value"
              className={`${TYPE_SCALE.label} cursor-ew-resize select-none`}
            >
              Center Y (px)
            </label>
            <input
              id="layer-pos-y"
              type="number"
              value={Math.round(layer.y)}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) updateLayer(layer.id, (l) => ({ ...l, y: Math.round(v) }));
              }}
              className="h-7 w-full rounded-sm border border-border bg-surface px-2 font-mono text-xs tabular-nums text-ink focus:border-signal focus:outline-hidden"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="layer-width"
              onPointerDown={(e) => startScrub('width', e)}
              onPointerMove={moveScrub}
              onPointerUp={endScrub}
              onPointerCancel={endScrub}
              title="Drag horizontally to scrub value"
              className={`${TYPE_SCALE.label} cursor-ew-resize select-none`}
            >
              Width (px)
            </label>
            <input
              id="layer-width"
              type="number"
              min={24}
              max={16384}
              value={Math.round(layer.width)}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) {
                  updateLayer(layer.id, (l) => ({ ...l, width: clampDimension(v) }));
                }
              }}
              className="h-7 w-full rounded-sm border border-border bg-surface px-2 font-mono text-xs tabular-nums text-ink focus:border-signal focus:outline-hidden"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="layer-height"
              onPointerDown={(e) => startScrub('height', e)}
              onPointerMove={moveScrub}
              onPointerUp={endScrub}
              onPointerCancel={endScrub}
              title="Drag horizontally to scrub value"
              className={`${TYPE_SCALE.label} cursor-ew-resize select-none`}
            >
              Height (px)
            </label>
            <input
              id="layer-height"
              type="number"
              min={24}
              max={16384}
              value={Math.round(layer.height)}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) {
                  updateLayer(layer.id, (l) => ({ ...l, height: clampDimension(v) }));
                }
              }}
              className="h-7 w-full rounded-sm border border-border bg-surface px-2 font-mono text-xs tabular-nums text-ink focus:border-signal focus:outline-hidden"
            />
          </div>
        </div>

        <SliderField
          id="layer-rotation"
          label="Rotation"
          value={layer.rotation}
          min={-180}
          max={180}
          step={1}
          precision={0}
          unit="°"
          defaultValue={0}
          onChange={(v, rec) => updateLayer(layer.id, (l) => ({ ...l, rotation: v }), rec)}
        />
      </section>

      <section className="space-y-2 border-t border-border pt-4">
        <h2 className={TYPE_SCALE.sectionHeading}>Align to artboard</h2>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() =>
              updateLayer(layer.id, (l) => ({ ...l, x: Math.round(canvasSize.width * 0.5) }))
            }
            className="h-7 rounded-sm border border-border bg-surface text-xs text-ink-muted hover:text-ink cursor-pointer"
          >
            Center H
          </button>
          <button
            type="button"
            onClick={() =>
              updateLayer(layer.id, (l) => ({ ...l, y: Math.round(canvasSize.height * 0.5) }))
            }
            className="h-7 rounded-sm border border-border bg-surface text-xs text-ink-muted hover:text-ink cursor-pointer"
          >
            Center V
          </button>
          <button
            type="button"
            onClick={() =>
              updateLayer(layer.id, (l) => ({
                ...l,
                x: Math.round(canvasSize.width * 0.5),
                y: Math.round(canvasSize.height * 0.5),
              }))
            }
            className="h-7 rounded-sm border border-border bg-surface text-xs text-ink-muted hover:text-ink cursor-pointer"
          >
            Center both
          </button>
          <button
            type="button"
            onClick={() =>
              updateLayer(layer.id, (l) => ({
                ...l,
                x: Math.round(canvasSize.width * 0.5),
                y: Math.round(canvasSize.height * 0.5),
                width: canvasSize.width,
                height: canvasSize.height,
                rotation: 0,
              }))
            }
            className="h-7 rounded-sm border border-border bg-surface text-xs text-ink-muted hover:text-ink cursor-pointer"
          >
            Fit canvas
          </button>
        </div>
      </section>

      <section className="flex items-center gap-2 border-t border-border pt-4">
        <button
          type="button"
          onClick={() => duplicateLayer(layer.id)}
          className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-sm border border-border-strong bg-surface text-xs text-ink hover:bg-surface-hover cursor-pointer"
        >
          <Copy size={13} aria-hidden="true" />
          <span>Duplicate</span>
        </button>
        <button
          type="button"
          onClick={() => removeLayer(layer.id)}
          className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-sm border border-danger/50 bg-danger/10 text-xs text-danger hover:bg-danger/20 cursor-pointer"
        >
          <Trash size={13} aria-hidden="true" />
          <span>Delete</span>
        </button>
      </section>
    </div>
  );
}
