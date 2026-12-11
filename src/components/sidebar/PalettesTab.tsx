import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { MagnifyingGlass, Plus, PushPin, Swatches, Trash } from '@phosphor-icons/react';
import { CURATED_PALETTES } from '../../data/palettes.ts';
import { deleteCustomPalette, saveCustomPalette, studioDb } from '../../db/studioDb.ts';
import { useHorizontalWheelCallback } from '../../hooks/useHorizontalWheel.ts';
import { cn } from '../../lib/cn.ts';
import {
  cancelHoverPreview,
  makeHoverPreviewHandlers,
  previewPalette,
} from '../../lib/hoverPreview.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import { STUDIO_COPY, TYPE_SCALE } from '../../styles/Type.ts';
import { PALETTE_CATEGORIES, type PaletteCategory } from '../../types/studio.ts';

type CategoryFilter = 'All' | 'Custom' | PaletteCategory;

export function PalettesTab() {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');
  const [savingFormOpen, setSavingFormOpen] = useState(false);
  const [paletteName, setPaletteName] = useState('');

  const categoryScrollRef = useHorizontalWheelCallback();

  const selectedLayerId = useStudioStore((s) => s.selectedLayerId);
  const layers = useStudioStore((s) => s.config.layers);
  const bgColorBack = useStudioStore((s) => s.config.colorBack);
  const bgColors = useStudioStore((s) => s.config.colors);
  const pinnedPaletteIds = useStudioStore((s) => s.pinnedPaletteIds);
  const applyPalette = useStudioStore((s) => s.applyPalette);
  const togglePinPalette = useStudioStore((s) => s.togglePinPalette);
  const setMakePaletteModalOpen = useStudioStore((s) => s.setMakePaletteModalOpen);
  const showToast = useStudioStore((s) => s.showToast);

  const selectedLayer = layers.find((l) => l.id === selectedLayerId) ?? null;
  const activeColorBack = selectedLayer ? selectedLayer.surface.colorBack : bgColorBack;
  const activeColors = selectedLayer ? selectedLayer.surface.colors : bgColors;

  const customPalettes = useLiveQuery(
    () => studioDb.customPalettes.orderBy('createdAt').reverse().toArray(),
    [],
    [],
  );

  const query = search.trim().toLowerCase();

  const filteredCustom = useMemo(() => {
    if (categoryFilter !== 'All' && categoryFilter !== 'Custom') return [];
    const pinSet = new Set(pinnedPaletteIds);
    const list = customPalettes.filter((p) => {
      if (!query) return true;
      return (
        p.name.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query)
      );
    });
    return [...list.filter((p) => pinSet.has(p.id)), ...list.filter((p) => !pinSet.has(p.id))];
  }, [customPalettes, categoryFilter, query, pinnedPaletteIds]);

  const filteredCurated = useMemo(() => {
    if (categoryFilter === 'Custom') return [];
    const pinSet = new Set(pinnedPaletteIds);
    const list = CURATED_PALETTES.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (!query) return true;
      return (
        p.name.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query) ||
        p.tags.some((t) => t.toLowerCase().includes(query))
      );
    });
    return [...list.filter((p) => pinSet.has(p.id)), ...list.filter((p) => !pinSet.has(p.id))];
  }, [categoryFilter, query, pinnedPaletteIds]);

  const handleSavePalette = async () => {
    const trimmed = paletteName.trim() || `Palette ${customPalettes.length + 1}`;
    await saveCustomPalette({
      name: trimmed,
      category: 'Editorial Print',
      colorBack: activeColorBack,
      colors: activeColors.map((c) => c.hex),
    });
    setPaletteName('');
    setSavingFormOpen(false);
    showToast(STUDIO_COPY.toasts.paletteSaved);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2.5 border-b border-border p-3">
        {selectedLayer && (
          <div className="rounded-xs border border-signal/40 bg-signal/10 px-2 py-1 text-[11px] text-ink">
            Applying to shape: <span className="font-medium">{selectedLayer.name}</span>
          </div>
        )}

        <div className="relative">
          <MagnifyingGlass
            size={14}
            className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search palettes"
            placeholder={STUDIO_COPY.sidebar.palettesSearchPlaceholder}
            className="h-8 w-full rounded-md border border-border bg-surface pr-2.5 pl-8 text-xs text-ink placeholder:text-ink-subtle focus:border-signal focus:outline-hidden"
          />
        </div>

        <div
          ref={categoryScrollRef}
          className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-1"
        >
          {(['All', 'Custom', ...PALETTE_CATEGORIES] as const).map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={cn(
                  'shrink-0 rounded-sm border px-2 py-1 text-[11px] transition-colors cursor-pointer',
                  active
                    ? 'border-signal bg-signal/15 text-ink'
                    : 'border-border bg-surface/50 text-ink-muted hover:text-ink',
                )}
              >
                {cat === 'Custom' ? `Custom (${customPalettes.length})` : cat}
              </button>
            );
          })}
        </div>

        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => setMakePaletteModalOpen(true)}
            className="flex h-7 w-full items-center justify-center gap-1.5 rounded-sm border border-border-strong bg-surface text-[11px] font-medium text-ink transition-colors hover:bg-surface-hover cursor-pointer"
          >
            <Swatches size={13} weight="duotone" aria-hidden="true" />
            <span>{STUDIO_COPY.sidebar.makePalette}</span>
          </button>

          {savingFormOpen ? (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={paletteName}
                onChange={(e) => setPaletteName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSavePalette();
                  if (e.key === 'Escape') setSavingFormOpen(false);
                }}
                placeholder="Palette name..."
                aria-label="Custom palette name"
                className="h-7 flex-1 rounded-sm border border-border-strong bg-surface px-2 text-xs text-ink focus:border-signal focus:outline-hidden"
                autoFocus
              />
              <button
                type="button"
                onClick={handleSavePalette}
                className="h-7 rounded-sm bg-ink px-2.5 text-[11px] font-medium text-canvas cursor-pointer"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setSavingFormOpen(false)}
                className="h-7 rounded-sm border border-border px-2 text-[11px] text-ink-muted hover:text-ink cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setSavingFormOpen(true)}
              className="flex h-7 w-full items-center justify-center gap-1.5 rounded-sm border border-dashed border-border-strong text-[11px] text-ink-muted transition-colors hover:border-ink-subtle hover:text-ink cursor-pointer"
            >
              <Plus size={12} aria-hidden="true" />
              <span>{STUDIO_COPY.sidebar.saveCurrentPalette}</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 space-y-1.5 overflow-y-auto p-3">
        {filteredCustom.map((pal) => {
          const isPinned = pinnedPaletteIds.includes(pal.id);
          const hoverHandlers = makeHoverPreviewHandlers(() =>
            previewPalette(pal.colorBack, pal.colors),
          );
          return (
            <div
              key={pal.id}
              onContextMenu={(e) => {
                e.preventDefault();
                togglePinPalette(pal.id);
              }}
              title="Click to apply · Right-click to pin/unpin"
              className={cn(
                'group flex items-center gap-1.5 rounded-md border p-1.5 hover:border-border-strong hover:bg-surface',
                isPinned ? 'border-signal/50 bg-surface/75' : 'border-border bg-surface/45',
              )}
            >
              <button
                type="button"
                {...hoverHandlers}
                onClick={() => {
                  cancelHoverPreview(true);
                  applyPalette(pal.colorBack, pal.colors);
                }}
                className="flex min-w-0 flex-1 flex-col gap-1 text-left cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-1">
                    {isPinned && (
                      <PushPin
                        size={11}
                        weight="fill"
                        className="shrink-0 text-signal"
                        aria-label="Pinned palette"
                      />
                    )}
                    <span className="truncate text-xs font-medium text-ink">{pal.name}</span>
                  </span>
                  <span className={cn(TYPE_SCALE.badge, 'text-signal')}>Custom</span>
                </div>
                <div className="flex h-2.5 w-full overflow-hidden rounded-xs border border-border">
                  <span
                    style={{ backgroundColor: pal.colorBack }}
                    className="w-3 shrink-0 border-r border-border"
                    title={`Backdrop ${pal.colorBack}`}
                  />
                  {pal.colors.map((hex, i) => (
                    <span
                      key={`${pal.id}-${i}`}
                      style={{ backgroundColor: hex }}
                      className="flex-1"
                    />
                  ))}
                </div>
              </button>
              <button
                type="button"
                onClick={() => deleteCustomPalette(pal.id)}
                aria-label={`Delete palette ${pal.name}`}
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-ink-subtle opacity-0 transition-opacity group-hover:opacity-100 hover:text-danger cursor-pointer"
              >
                <Trash size={13} aria-hidden="true" />
              </button>
            </div>
          );
        })}

        {filteredCurated.map((pal) => {
          const isPinned = pinnedPaletteIds.includes(pal.id);
          const hoverHandlers = makeHoverPreviewHandlers(() =>
            previewPalette(pal.colorBack, pal.colors),
          );
          return (
            <button
              key={pal.id}
              type="button"
              {...hoverHandlers}
              onClick={() => {
                cancelHoverPreview(true);
                applyPalette(pal.colorBack, pal.colors);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                togglePinPalette(pal.id);
              }}
              title="Click to apply · Right-click to pin/unpin"
              className={cn(
                'flex w-full flex-col gap-1 rounded-md border p-1.5 text-left transition-colors hover:border-border-strong hover:bg-surface cursor-pointer',
                isPinned ? 'border-signal/50 bg-surface/75' : 'border-border bg-surface/45',
              )}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-1">
                  {isPinned && (
                    <PushPin
                      size={11}
                      weight="fill"
                      className="shrink-0 text-signal"
                      aria-label="Pinned palette"
                    />
                  )}
                  <span className="truncate text-xs font-medium text-ink">{pal.name}</span>
                </span>
                <span className="shrink-0 text-[10px] text-ink-subtle">{pal.category}</span>
              </div>
              <div className="flex h-2.5 w-full overflow-hidden rounded-xs border border-border">
                <span
                  style={{ backgroundColor: pal.colorBack }}
                  className="w-3 shrink-0 border-r border-border"
                  title={`Backdrop ${pal.colorBack}`}
                />
                {pal.colors.map((hex, i) => (
                  <span
                    key={`${pal.id}-${i}`}
                    style={{ backgroundColor: hex }}
                    className="flex-1"
                  />
                ))}
              </div>
            </button>
          );
        })}

        {filteredCustom.length === 0 && filteredCurated.length === 0 && (
          <p className="py-8 text-center text-xs text-ink-muted">
            No palettes match "{search}".
          </p>
        )}
      </div>
    </div>
  );
}
