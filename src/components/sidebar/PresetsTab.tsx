import { useMemo } from 'react';
import { PushPin } from '@phosphor-icons/react';
import { STYLE_PRESETS } from '../../data/stylePresets.ts';
import { cn } from '../../lib/cn.ts';
import {
  cancelHoverPreview,
  makeHoverPreviewHandlers,
  previewEngineMode,
  previewStylePreset,
} from '../../lib/hoverPreview.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import { STUDIO_COPY, TYPE_SCALE } from '../../styles/Type.ts';
import type { EngineMode } from '../../types/studio.ts';

const MODE_OPTIONS: Array<{ id: EngineMode; label: string; detail: string }> = [
  { id: 'contour', label: 'Contour', detail: 'Topographic bands and grain' },
  { id: 'warp', label: 'Warp', detail: 'Swirled liquid color fields' },
  { id: 'mesh', label: 'Mesh', detail: 'Multi-point organic blend' },
  { id: 'risograph', label: 'Risograph', detail: 'Halftone and stipple dither' },
  { id: 'liquid', label: 'Liquid Glass', detail: 'Chromatic fluid metal sheen' },
  { id: 'smoke', label: 'Smoke Ring', detail: 'Layered smoky radial aura' },
  { id: 'swirl', label: 'Swirl', detail: 'Vortex spiral color bands' },
  { id: 'neuro', label: 'Neuro Noise', detail: 'Luminous fluid filaments' },
  { id: 'fluted', label: 'Fluted Glass', detail: 'Ribbed prism glass refraction' },
  { id: 'water', label: 'Water', detail: 'Caustic fluid ripples' },
  { id: 'lens', label: 'Lens Distortion', detail: 'Chromatic optic aberration' },
];

export function PresetsTab() {
  const bgEngineMode = useStudioStore((s) => s.config.engineMode);
  const selectedLayerId = useStudioStore((s) => s.selectedLayerId);
  const layers = useStudioStore((s) => s.config.layers);
  const pinnedPresetIds = useStudioStore((s) => s.pinnedPresetIds);
  const setEngineMode = useStudioStore((s) => s.setEngineMode);
  const applyStylePreset = useStudioStore((s) => s.applyStylePreset);
  const togglePinPreset = useStudioStore((s) => s.togglePinPreset);

  const selectedLayer = selectedLayerId
    ? layers.find((l) => l.id === selectedLayerId) ?? null
    : null;

  const activeMode = selectedLayer ? selectedLayer.surface.engineMode : bgEngineMode;

  const sortedPresets = useMemo(() => {
    const pinSet = new Set(pinnedPresetIds);
    const pinned = STYLE_PRESETS.filter((p) => pinSet.has(p.id));
    const rest = STYLE_PRESETS.filter((p) => !pinSet.has(p.id));
    return [...pinned, ...rest];
  }, [pinnedPresetIds]);

  return (
    <div className="space-y-5 p-3">
      {selectedLayer && (
        <div className="rounded-xs border border-signal/40 bg-signal/10 px-2.5 py-1.5 text-[11px] text-ink">
          Target element: <span className="font-medium">{selectedLayer.name}</span>
        </div>
      )}

      <section className="space-y-2">
        <h2 className={TYPE_SCALE.sectionHeading}>{STUDIO_COPY.sidebar.modesHeading}</h2>
        <div className="grid grid-cols-2 gap-1.5">
          {MODE_OPTIONS.map((mode) => {
            const active =
              activeMode === mode.id &&
              (!selectedLayer || selectedLayer.fillType === 'shader');
            const hoverHandlers = makeHoverPreviewHandlers(() => previewEngineMode(mode.id));
            return (
              <button
                key={mode.id}
                type="button"
                {...hoverHandlers}
                onClick={() => {
                  cancelHoverPreview(true);
                  setEngineMode(mode.id);
                }}
                aria-pressed={active}
                className={cn(
                  'flex flex-col items-start rounded-md border p-2 text-left transition-colors cursor-pointer',
                  active
                    ? 'border-signal bg-signal/12 text-ink'
                    : 'border-border bg-surface/60 text-ink-muted hover:border-border-strong hover:text-ink',
                )}
              >
                <span className="text-xs font-medium text-ink">{mode.label}</span>
                <span className="mt-0.5 text-[11px] leading-tight text-ink-muted">
                  {mode.detail}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-2 border-t border-border pt-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className={TYPE_SCALE.sectionHeading}>
            {STUDIO_COPY.sidebar.stylePresetsHeading}
          </h2>
          <span className="text-[10px] text-ink-subtle">Right-click to pin</span>
        </div>
        <div className="space-y-1.5">
          {sortedPresets.map((preset) => {
            const stripColors = preset.patch.colors?.map((c) => c.hex) ?? [];
            const isTransparent = preset.patch.transparentBg === true;
            const isPinned = pinnedPresetIds.includes(preset.id);
            const hoverHandlers = makeHoverPreviewHandlers(() => previewStylePreset(preset));
            return (
              <button
                key={preset.id}
                type="button"
                {...hoverHandlers}
                onClick={() => {
                  cancelHoverPreview(true);
                  applyStylePreset(preset);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  togglePinPreset(preset.id);
                }}
                title="Click to apply · Right-click to pin/unpin"
                className={cn(
                  'flex w-full flex-col gap-1.5 rounded-md border p-2 text-left transition-colors hover:border-border-strong hover:bg-surface cursor-pointer',
                  isPinned ? 'border-signal/50 bg-surface/75' : 'border-border bg-surface/50',
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-1.5">
                    {isPinned && (
                      <PushPin
                        size={11}
                        weight="fill"
                        className="shrink-0 text-signal"
                        aria-label="Pinned preset"
                      />
                    )}
                    <span className="truncate text-xs font-medium text-ink">{preset.name}</span>
                  </span>
                  <span className={cn(TYPE_SCALE.badge, 'shrink-0 text-ink-subtle')}>
                    {preset.engineMode}
                    {isTransparent ? ' · alpha' : ''}
                  </span>
                </div>
                <div className="flex h-2.5 w-full overflow-hidden rounded-xs border border-border">
                  {stripColors.map((hex, index) => (
                    <span
                      key={`${preset.id}-${index}`}
                      style={{ backgroundColor: hex }}
                      className="flex-1"
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
