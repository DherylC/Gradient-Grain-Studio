import {
  ArrowLeft,
  CaretRight,
  FrameCorners,
  Palette,
  Sliders,
  Sparkle,
  TextT,
} from '@phosphor-icons/react';
import { useHorizontalWheelCallback } from '../../hooks/useHorizontalWheel.ts';
import { cn } from '../../lib/cn.ts';
import { useStudioStore, type LayerInspectorTab } from '../../store/useStudioStore.ts';
import type { ShapeLayer } from '../../types/studio.ts';
import { LayerFillPanel } from './LayerFillPanel.tsx';
import { LayerFxPanel } from './LayerFxPanel.tsx';
import { LayerLayoutPanel } from './LayerLayoutPanel.tsx';
import { LayerStylePanel } from './LayerStylePanel.tsx';
import { LayerTextPanel } from './LayerTextPanel.tsx';

export interface LayerInspectorProps {
  layer: ShapeLayer;
}

const BASE_TABS: Array<{ id: LayerInspectorTab; label: string }> = [
  { id: 'fill', label: 'Fill' },
  { id: 'style', label: 'Style' },
  { id: 'layout', label: 'Layout' },
  { id: 'fx', label: 'FX' },
];

export function LayerInspector({ layer }: LayerInspectorProps) {
  const layerTab = useStudioStore((s) => s.layerTab);
  const setLayerTab = useStudioStore((s) => s.setLayerTab);
  const setSelectedLayerId = useStudioStore((s) => s.setSelectedLayerId);
  const setRightInspectorOpen = useStudioStore((s) => s.setRightInspectorOpen);

  const tabStripRef = useHorizontalWheelCallback();
  const tabs: Array<{ id: LayerInspectorTab; label: string }> =
    layer.kind === 'text' ? [{ id: 'text', label: 'Text' }, ...BASE_TABS] : BASE_TABS;

  return (
    <aside
      aria-label={`Shape settings for ${layer.name}`}
      className="flex h-full w-76 shrink-0 flex-col border-l border-border bg-panel"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border px-2.5 py-2">
        <button
          type="button"
          onClick={() => setSelectedLayerId(null)}
          title="Return to background settings"
          className="inline-flex h-6 items-center gap-1 rounded-sm border border-border bg-surface px-2 text-[11px] text-ink-muted hover:text-ink cursor-pointer"
        >
          <ArrowLeft size={11} aria-hidden="true" />
          <span>Background</span>
        </button>

        <span className="min-w-0 flex-1 truncate text-right text-xs font-medium text-ink">
          {layer.name}
        </span>

        <button
          type="button"
          onClick={() => setRightInspectorOpen(false)}
          aria-label="Collapse right inspector"
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-ink-muted hover:bg-surface hover:text-ink cursor-pointer"
        >
          <CaretRight size={13} aria-hidden="true" />
        </button>
      </div>

      <div
        ref={tabStripRef}
        role="tablist"
        aria-label="Shape inspector sections"
        className="no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-border px-2 py-1.5"
      >
        {tabs.map((tab) => {
          const active = layerTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setLayerTab(tab.id)}
              className={cn(
                'inline-flex h-7 shrink-0 items-center gap-1 rounded-sm px-2.5 text-[11px] transition-colors cursor-pointer',
                active ? 'bg-surface text-ink font-medium' : 'text-ink-muted hover:text-ink',
              )}
            >
              {tab.id === 'text' && <TextT size={12} weight="duotone" aria-hidden="true" />}
              {tab.id === 'fill' && <Palette size={12} weight="duotone" aria-hidden="true" />}
              {tab.id === 'style' && <Sliders size={12} weight="duotone" aria-hidden="true" />}
              {tab.id === 'layout' && (
                <FrameCorners size={12} weight="duotone" aria-hidden="true" />
              )}
              {tab.id === 'fx' && <Sparkle size={12} weight="duotone" aria-hidden="true" />}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {layerTab === 'text' && layer.kind === 'text' && <LayerTextPanel layer={layer} />}
        {layerTab === 'fill' && <LayerFillPanel layer={layer} />}
        {layerTab === 'style' && <LayerStylePanel layer={layer} />}
        {layerTab === 'layout' && <LayerLayoutPanel layer={layer} />}
        {layerTab === 'fx' && <LayerFxPanel layer={layer} />}
      </div>
    </aside>
  );
}
