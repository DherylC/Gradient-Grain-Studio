import {
  CaretRight,
  FrameCorners,
  Gradient,
  Palette,
  Sliders,
  Sparkle,
} from '@phosphor-icons/react';
import { useHorizontalWheelCallback } from '../../hooks/useHorizontalWheel.ts';
import { cn } from '../../lib/cn.ts';
import { useStudioStore, type RightInspectorTab } from '../../store/useStudioStore.ts';
import { STUDIO_COPY } from '../../styles/Type.ts';
import { CanvasSizePanel } from './CanvasSizePanel.tsx';
import { ColorsPanel } from './ColorsPanel.tsx';
import { EdgeSmoothingPanel } from './EdgeSmoothingPanel.tsx';
import { EngineTransformPanel } from './EngineTransformPanel.tsx';
import { LayerInspector } from './LayerInspector.tsx';
import { PostFxPanel } from './PostFxPanel.tsx';

const TABS: Array<{ id: RightInspectorTab; label: string }> = [
  { id: 'colors', label: STUDIO_COPY.inspector.tabs.colors },
  { id: 'transform', label: STUDIO_COPY.inspector.tabs.transform },
  { id: 'edge', label: STUDIO_COPY.inspector.tabs.edge },
  { id: 'postfx', label: STUDIO_COPY.inspector.tabs.postfx },
  { id: 'size', label: STUDIO_COPY.inspector.tabs.size },
];

export function RightInspector() {
  const open = useStudioStore((s) => s.rightInspectorOpen);
  const activeTab = useStudioStore((s) => s.rightTab);
  const selectedLayerId = useStudioStore((s) => s.selectedLayerId);
  const layers = useStudioStore((s) => s.config.layers);
  const setRightInspectorOpen = useStudioStore((s) => s.setRightInspectorOpen);
  const setRightTab = useStudioStore((s) => s.setRightTab);

  const tabStripRef = useHorizontalWheelCallback();

  if (!open) return null;

  const selectedLayer = selectedLayerId
    ? layers.find((l) => l.id === selectedLayerId) ?? null
    : null;

  if (selectedLayer) {
    return <LayerInspector layer={selectedLayer} />;
  }

  return (
    <aside
      aria-label="Background gradient parameters inspector"
      className="flex h-full w-76 shrink-0 flex-col border-l border-border bg-panel"
    >
      <div className="flex items-center justify-between gap-1 border-b border-border px-1.5 py-1.5">
        <button
          type="button"
          onClick={() => setRightInspectorOpen(false)}
          aria-label="Collapse right inspector"
          title="Collapse inspector"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-sm text-ink-muted hover:bg-surface hover:text-ink cursor-pointer"
        >
          <CaretRight size={14} aria-hidden="true" />
        </button>

        <div
          ref={tabStripRef}
          role="tablist"
          aria-label="Inspector sections"
          className="no-scrollbar flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setRightTab(tab.id)}
                className={cn(
                  'inline-flex h-7 shrink-0 items-center gap-1 rounded-sm px-2 text-[11px] transition-colors cursor-pointer',
                  active ? 'bg-surface text-ink font-medium' : 'text-ink-muted hover:text-ink',
                )}
              >
                {tab.id === 'colors' && <Palette size={12} weight="duotone" aria-hidden="true" />}
                {tab.id === 'transform' && <Sliders size={12} weight="duotone" aria-hidden="true" />}
                {tab.id === 'edge' && <Gradient size={12} weight="duotone" aria-hidden="true" />}
                {tab.id === 'postfx' && <Sparkle size={12} weight="duotone" aria-hidden="true" />}
                {tab.id === 'size' && <FrameCorners size={12} weight="duotone" aria-hidden="true" />}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {activeTab === 'colors' && <ColorsPanel />}
        {activeTab === 'transform' && <EngineTransformPanel />}
        {activeTab === 'edge' && <EdgeSmoothingPanel />}
        {activeTab === 'postfx' && <PostFxPanel />}
        {activeTab === 'size' && <CanvasSizePanel />}
      </div>
    </aside>
  );
}
