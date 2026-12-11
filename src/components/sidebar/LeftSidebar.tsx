import { CaretLeft, Palette, Sparkle, Stack } from '@phosphor-icons/react';
import { useHorizontalWheelCallback } from '../../hooks/useHorizontalWheel.ts';
import { cn } from '../../lib/cn.ts';
import { useStudioStore, type LeftSidebarTab } from '../../store/useStudioStore.ts';
import { STUDIO_COPY } from '../../styles/Type.ts';
import { LayersTab } from './LayersTab.tsx';
import { PalettesTab } from './PalettesTab.tsx';
import { PresetsTab } from './PresetsTab.tsx';

const TABS: Array<{ id: LeftSidebarTab; label: string }> = [
  { id: 'layers', label: STUDIO_COPY.sidebar.tabs.layers },
  { id: 'presets', label: STUDIO_COPY.sidebar.tabs.presets },
  { id: 'palettes', label: STUDIO_COPY.sidebar.tabs.palettes },
];

export function LeftSidebar() {
  const open = useStudioStore((s) => s.leftSidebarOpen);
  const activeTab = useStudioStore((s) => s.leftTab);
  const setLeftSidebarOpen = useStudioStore((s) => s.setLeftSidebarOpen);
  const setLeftTab = useStudioStore((s) => s.setLeftTab);
  const tabWheelRef = useHorizontalWheelCallback();

  if (!open) return null;

  return (
    <aside
      aria-label="Layers, presets, and palettes"
      className="flex h-full w-72 shrink-0 flex-col border-r border-border bg-panel"
    >
      <div className="flex items-center justify-between gap-1 border-b border-border px-2 py-1.5">
        <div
          ref={tabWheelRef}
          role="tablist"
          aria-label="Sidebar sections"
          className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setLeftTab(tab.id)}
                className={cn(
                  'inline-flex h-7 shrink-0 items-center gap-1.5 rounded-sm px-2.5 text-xs transition-colors cursor-pointer',
                  active
                    ? 'bg-surface text-ink font-medium'
                    : 'text-ink-muted hover:text-ink',
                )}
              >
                {tab.id === 'layers' && <Stack size={13} weight="duotone" aria-hidden="true" />}
                {tab.id === 'presets' && <Sparkle size={13} weight="duotone" aria-hidden="true" />}
                {tab.id === 'palettes' && <Palette size={13} weight="duotone" aria-hidden="true" />}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setLeftSidebarOpen(false)}
          aria-label="Collapse left sidebar"
          title="Collapse sidebar"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-sm text-ink-muted hover:bg-surface hover:text-ink cursor-pointer"
        >
          <CaretLeft size={14} aria-hidden="true" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {activeTab === 'layers' && <LayersTab />}
        {activeTab === 'presets' && <PresetsTab />}
        {activeTab === 'palettes' && <PalettesTab />}
      </div>
    </aside>
  );
}
