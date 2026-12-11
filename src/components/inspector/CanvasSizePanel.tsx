import { ArrowsLeftRight, LinkSimple, LinkSimpleBreak } from '@phosphor-icons/react';
import { cn } from '../../lib/cn.ts';
import { CANVAS_SIZE_PRESETS } from '../../lib/defaultConfig.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import { STUDIO_COPY, TYPE_SCALE } from '../../styles/Type.ts';

function clampDim(value: number): number {
  if (!Number.isFinite(value)) return 1080;
  return Math.max(128, Math.min(16384, Math.round(value)));
}

export function CanvasSizePanel() {
  const size = useStudioStore((s) => s.config.canvasSize);
  const updateConfig = useStudioStore((s) => s.updateConfig);

  const isTiledExport = size.width > 4096 || size.height > 4096;
  const displayPresets = CANVAS_SIZE_PRESETS.filter((p) => p.group === 'Display');
  const printPresets = CANVAS_SIZE_PRESETS.filter((p) => p.group === 'Print');

  const handleWidthChange = (raw: number) => {
    const nextW = clampDim(raw);
    updateConfig((prev) => {
      if (!prev.canvasSize.aspectLocked) {
        return { ...prev, canvasSize: { ...prev.canvasSize, width: nextW } };
      }
      const ratio = prev.canvasSize.height / Math.max(1, prev.canvasSize.width);
      return {
        ...prev,
        canvasSize: {
          ...prev.canvasSize,
          width: nextW,
          height: clampDim(nextW * ratio),
        },
      };
    });
  };

  const handleHeightChange = (raw: number) => {
    const nextH = clampDim(raw);
    updateConfig((prev) => {
      if (!prev.canvasSize.aspectLocked) {
        return { ...prev, canvasSize: { ...prev.canvasSize, height: nextH } };
      }
      const ratio = prev.canvasSize.width / Math.max(1, prev.canvasSize.height);
      return {
        ...prev,
        canvasSize: {
          ...prev.canvasSize,
          width: clampDim(nextH * ratio),
          height: nextH,
        },
      };
    });
  };

  const handleSwap = () => {
    updateConfig((prev) => ({
      ...prev,
      canvasSize: {
        ...prev.canvasSize,
        width: prev.canvasSize.height,
        height: prev.canvasSize.width,
      },
    }));
  };

  return (
    <div className="space-y-5 p-3">
      <section className="space-y-2.5">
        <h2 className={TYPE_SCALE.sectionHeading}>
          {STUDIO_COPY.inspector.sections.customSize}
        </h2>

        <div className="flex items-end gap-1.5">
          <div className="min-w-0 flex-1 space-y-1">
            <label htmlFor="canvas-width-input" className={TYPE_SCALE.label}>
              Width (px)
            </label>
            <input
              id="canvas-width-input"
              type="number"
              min={128}
              max={16384}
              value={size.width}
              onChange={(e) => handleWidthChange(Number(e.target.value))}
              className="h-8 w-full rounded-sm border border-border bg-surface px-2 font-mono text-xs tabular-nums text-ink focus:border-signal focus:outline-hidden"
            />
          </div>

          <button
            type="button"
            onClick={() =>
              updateConfig(
                (p) => ({
                  ...p,
                  canvasSize: { ...p.canvasSize, aspectLocked: !p.canvasSize.aspectLocked },
                }),
                false,
              )
            }
            aria-pressed={size.aspectLocked}
            aria-label={size.aspectLocked ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
            title={size.aspectLocked ? 'Aspect ratio locked' : 'Lock aspect ratio'}
            className={cn(
              'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border transition-colors cursor-pointer',
              size.aspectLocked
                ? 'border-signal bg-signal/15 text-signal'
                : 'border-border bg-surface text-ink-muted hover:text-ink',
            )}
          >
            {size.aspectLocked ? (
              <LinkSimple size={14} weight="duotone" aria-hidden="true" />
            ) : (
              <LinkSimpleBreak size={14} aria-hidden="true" />
            )}
          </button>

          <div className="min-w-0 flex-1 space-y-1">
            <label htmlFor="canvas-height-input" className={TYPE_SCALE.label}>
              Height (px)
            </label>
            <input
              id="canvas-height-input"
              type="number"
              min={128}
              max={16384}
              value={size.height}
              onChange={(e) => handleHeightChange(Number(e.target.value))}
              className="h-8 w-full rounded-sm border border-border bg-surface px-2 font-mono text-xs tabular-nums text-ink focus:border-signal focus:outline-hidden"
            />
          </div>

          <button
            type="button"
            onClick={handleSwap}
            aria-label="Swap width and height"
            title="Swap width and height"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-border bg-surface text-ink-muted hover:text-ink cursor-pointer"
          >
            <ArrowsLeftRight size={14} aria-hidden="true" />
          </button>
        </div>

        {isTiledExport && (
          <p className="rounded-sm border border-signal/40 bg-signal/10 px-2.5 py-2 text-[11px] leading-relaxed text-ink">
            Dimensions exceed 4096px. Export will automatically render in seamless offscreen tiles.
          </p>
        )}
      </section>

      {([
        { title: 'Display presets', items: displayPresets },
        { title: 'Print presets (300 DPI)', items: printPresets },
      ] as const).map((group) => (
        <section key={group.title} className="space-y-2 border-t border-border pt-4">
          <h2 className={TYPE_SCALE.sectionHeading}>{group.title}</h2>
          <div className="space-y-1">
            {group.items.map((preset) => {
              const active = size.width === preset.width && size.height === preset.height;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    updateConfig((p) => ({
                      ...p,
                      canvasSize: {
                        ...p.canvasSize,
                        width: preset.width,
                        height: preset.height,
                      },
                    }))
                  }
                  aria-pressed={active}
                  className={cn(
                    'flex w-full items-center justify-between rounded-sm border px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer',
                    active
                      ? 'border-signal bg-signal/12 text-ink font-medium'
                      : 'border-border bg-surface/45 text-ink-muted hover:border-border-strong hover:text-ink',
                  )}
                >
                  <span>
                    {preset.label}{' '}
                    <span className="text-ink-subtle">({preset.ratioLabel})</span>
                  </span>
                  <span className={TYPE_SCALE.monoReadout}>
                    {preset.width}×{preset.height}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
