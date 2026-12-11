import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CaretDown,
  CaretRight,
  Circle,
  CircleNotch,
  Copy,
  Cross,
  Diamond,
  DotsSixVertical,
  Exclude,
  Eye,
  EyeSlash,
  Folder,
  FolderOpen,
  Folders,
  Heart,
  Hexagon,
  Intersect,
  Lock,
  LockOpen,
  Moon,
  Plus,
  Rectangle,
  Square,
  Star,
  Subtract,
  TextT,
  Trash,
  Triangle,
  Unite,
} from '@phosphor-icons/react';
import { usePointerReorder } from '../../hooks/usePointerReorder.ts';
import { cn } from '../../lib/cn.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import type { LayerGroup, ShapeLayer } from '../../types/studio.ts';

type DisplayRow =
  | {
      kind: 'group';
      rowKey: string;
      group: LayerGroup;
      members: ShapeLayer[];
      memberIds: string[];
      topRenderIndex: number;
      bottomRenderIndex: number;
    }
  | {
      kind: 'layer';
      rowKey: string;
      layer: ShapeLayer;
      renderIndex: number;
      indented: boolean;
    };

export function LayersTab() {
  const layers = useStudioStore((s) => s.config.layers);
  const groups = useStudioStore((s) => s.config.groups);
  const canvasSize = useStudioStore((s) => s.config.canvasSize);
  const engineMode = useStudioStore((s) => s.config.engineMode);
  const selectedLayerId = useStudioStore((s) => s.selectedLayerId);
  const selectedLayerIds = useStudioStore((s) => s.selectedLayerIds);

  const setSelectedLayerId = useStudioStore((s) => s.setSelectedLayerId);
  const setSelectedLayerIds = useStudioStore((s) => s.setSelectedLayerIds);
  const applyBooleanOp = useStudioStore((s) => s.applyBooleanOp);
  const groupSelectedLayers = useStudioStore((s) => s.groupSelectedLayers);
  const ungroupSelectedLayers = useStudioStore((s) => s.ungroupSelectedLayers);
  const toggleGroupCollapsed = useStudioStore((s) => s.toggleGroupCollapsed);
  const renameGroup = useStudioStore((s) => s.renameGroup);
  const toggleGroupVisibility = useStudioStore((s) => s.toggleGroupVisibility);
  const toggleGroupLock = useStudioStore((s) => s.toggleGroupLock);
  const moveGroupInStack = useStudioStore((s) => s.moveGroupInStack);
  const reorderLayerWithGroup = useStudioStore((s) => s.reorderLayerWithGroup);
  const openContextMenu = useStudioStore((s) => s.openContextMenu);
  const toggleLayerVisibility = useStudioStore((s) => s.toggleLayerVisibility);
  const toggleLayerLock = useStudioStore((s) => s.toggleLayerLock);
  const renameLayer = useStudioStore((s) => s.renameLayer);
  const duplicateLayer = useStudioStore((s) => s.duplicateLayer);
  const duplicateLayers = useStudioStore((s) => s.duplicateLayers);
  const removeLayer = useStudioStore((s) => s.removeLayer);
  const removeLayers = useStudioStore((s) => s.removeLayers);

  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState('');
  const anchorRowKeyRef = useRef<string | null>(null);

  const displayRows = useMemo<DisplayRow[]>(() => {
    const groupMap = new Map((groups ?? []).map((g) => [g.id, g]));
    const emittedGroups = new Set<string>();
    const rows: DisplayRow[] = [];

    for (let i = layers.length - 1; i >= 0; i -= 1) {
      const layer = layers[i];
      if (!layer) continue;

      if (layer.groupId && groupMap.has(layer.groupId)) {
        const gid = layer.groupId;
        if (emittedGroups.has(gid)) continue;
        emittedGroups.add(gid);

        const group = groupMap.get(gid);
        if (!group) continue;

        const memberEntries: Array<{ layer: ShapeLayer; renderIndex: number }> = [];
        for (let j = layers.length - 1; j >= 0; j -= 1) {
          const cand = layers[j];
          if (cand && cand.groupId === gid) {
            memberEntries.push({ layer: cand, renderIndex: j });
          }
        }
        const topRenderIndex = memberEntries[0]?.renderIndex ?? i;
        const bottomRenderIndex = memberEntries[memberEntries.length - 1]?.renderIndex ?? i;

        rows.push({
          kind: 'group',
          rowKey: `group:${gid}`,
          group,
          members: memberEntries.map((m) => m.layer),
          memberIds: memberEntries.map((m) => m.layer.id),
          topRenderIndex,
          bottomRenderIndex,
        });

        if (!group.collapsed) {
          for (const entry of memberEntries) {
            rows.push({
              kind: 'layer',
              rowKey: entry.layer.id,
              layer: entry.layer,
              renderIndex: entry.renderIndex,
              indented: true,
            });
          }
        }
      } else {
        rows.push({
          kind: 'layer',
          rowKey: layer.id,
          layer,
          renderIndex: i,
          indented: false,
        });
      }
    }

    return rows;
  }, [layers, groups]);

  const { reorderState, setItemRef, startDrag } = usePointerReorder((fromDisp, toDisp) => {
    const srcRow = displayRows[fromDisp];
    const dstRow = displayRows[toDisp];
    if (!srcRow || !dstRow || fromDisp === toDisp) return;

    const movingUp = fromDisp > toDisp;
    const targetRenderIndex = movingUp
      ? (dstRow.kind === 'group' ? dstRow.topRenderIndex : dstRow.renderIndex) + 1
      : dstRow.kind === 'group'
        ? dstRow.bottomRenderIndex
        : dstRow.renderIndex;

    if (srcRow.kind === 'group') {
      if (dstRow.kind === 'layer' && dstRow.layer.groupId === srcRow.group.id) {
        return;
      }
      moveGroupInStack(srcRow.group.id, targetRenderIndex);
      return;
    }

    let targetGroupId: string | undefined;
    if (dstRow.kind === 'layer') {
      targetGroupId = dstRow.indented ? dstRow.layer.groupId : undefined;
    } else {
      targetGroupId = movingUp ? undefined : dstRow.group.id;
    }

    reorderLayerWithGroup(srcRow.layer.id, targetRenderIndex, targetGroupId);
  });

  const handleRowClick = (dispIdx: number, e: React.MouseEvent<HTMLElement>) => {
    const clickedRow = displayRows[dispIdx];
    if (!clickedRow) return;

    const rowIds =
      clickedRow.kind === 'group' ? clickedRow.memberIds : [clickedRow.layer.id];

    if (e.shiftKey) {
      let anchorIdx = displayRows.findIndex((r) => r.rowKey === anchorRowKeyRef.current);
      if (anchorIdx < 0 && selectedLayerId) {
        anchorIdx = displayRows.findIndex(
          (r) =>
            (r.kind === 'layer' && r.layer.id === selectedLayerId) ||
            (r.kind === 'group' && r.memberIds.includes(selectedLayerId)),
        );
      }
      if (anchorIdx < 0) anchorIdx = dispIdx;

      const start = Math.min(anchorIdx, dispIdx);
      const end = Math.max(anchorIdx, dispIdx);
      const collected: string[] = [];
      const seen = new Set<string>();
      for (let i = start; i <= end; i += 1) {
        const row = displayRows[i];
        if (!row) continue;
        const ids = row.kind === 'group' ? row.memberIds : [row.layer.id];
        for (const id of ids) {
          if (!seen.has(id)) {
            seen.add(id);
            collected.push(id);
          }
        }
      }
      setSelectedLayerIds(collected);
      return;
    }

    if (e.ctrlKey || e.metaKey) {
      const curSet = new Set(selectedLayerIds);
      const allSelected = rowIds.every((id) => curSet.has(id));
      const rowSet = new Set(rowIds);
      const next = allSelected
        ? selectedLayerIds.filter((id) => !rowSet.has(id))
        : [...selectedLayerIds, ...rowIds.filter((id) => !curSet.has(id))];
      setSelectedLayerIds(next);
      anchorRowKeyRef.current = clickedRow.rowKey;
      return;
    }

    setSelectedLayerIds(rowIds);
    anchorRowKeyRef.current = clickedRow.rowKey;
  };

  const renderLayerIcon = (layer: ShapeLayer) => {
    if (layer.kind === 'text') {
      return <TextT size={13} weight="duotone" aria-hidden="true" />;
    }
    switch (layer.shape) {
      case 'rect':
        return <Square size={13} weight="duotone" aria-hidden="true" />;
      case 'rounded-rect':
      case 'pill':
      case 'arch':
        return <Rectangle size={13} weight="duotone" aria-hidden="true" />;
      case 'ellipse':
      case 'blob':
        return <Circle size={13} weight="duotone" aria-hidden="true" />;
      case 'triangle':
        return <Triangle size={13} weight="duotone" aria-hidden="true" />;
      case 'polygon':
        return layer.sides === 3 ? (
          <Triangle size={13} weight="duotone" aria-hidden="true" />
        ) : (
          <Hexagon size={13} weight="duotone" aria-hidden="true" />
        );
      case 'star':
        return <Star size={13} weight="duotone" aria-hidden="true" />;
      case 'diamond':
        return <Diamond size={13} weight="duotone" aria-hidden="true" />;
      case 'ring':
        return <CircleNotch size={13} weight="duotone" aria-hidden="true" />;
      case 'cross':
        return <Cross size={13} weight="duotone" aria-hidden="true" />;
      case 'arrow':
        return <ArrowRight size={13} weight="duotone" aria-hidden="true" />;
      case 'heart':
        return <Heart size={13} weight="duotone" aria-hidden="true" />;
      case 'crescent':
        return <Moon size={13} weight="duotone" aria-hidden="true" />;
    }
  };

  const ghostRow =
    reorderState.draggingIndex !== null
      ? displayRows[reorderState.draggingIndex] ?? null
      : null;

  const hasGroupedSelection = layers.some(
    (l) => selectedLayerIds.includes(l.id) && Boolean(l.groupId),
  );

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border px-3 py-2.5">
        <span className="text-xs font-medium text-ink">
          Layers <span className="font-mono text-[11px] text-ink-subtle">({layers.length})</span>
        </span>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            openContextMenu({
              screenX: rect.right + 8,
              screenY: rect.top,
              artboardX: canvasSize.width * 0.5,
              artboardY: canvasSize.height * 0.5,
              mode: 'add',
            });
          }}
          className="inline-flex h-6 items-center gap-1 rounded-sm border border-border-strong bg-surface px-2 text-[11px] font-medium text-ink hover:bg-surface-hover cursor-pointer"
        >
          <Plus size={11} aria-hidden="true" />
          <span>Add</span>
        </button>
      </div>

      {selectedLayerIds.length >= 2 && (
        <div className="flex flex-wrap items-center justify-between gap-1 border-b border-border bg-signal/8 px-2.5 py-1.5">
          <div className="flex items-center gap-1">
            <span className="font-mono text-[10px] text-ink-muted">
              {selectedLayerIds.length} sel
            </span>
            <button
              type="button"
              onClick={groupSelectedLayers}
              title="Group selection (Ctrl+G)"
              className="inline-flex h-6 items-center gap-1 rounded-xs border border-border bg-surface px-1.5 text-[10px] text-ink hover:border-border-strong hover:text-signal cursor-pointer"
            >
              <Folders size={11} weight="duotone" aria-hidden="true" />
              <span>Group</span>
            </button>
            {hasGroupedSelection && (
              <button
                type="button"
                onClick={ungroupSelectedLayers}
                title="Ungroup (Ctrl+Shift+G)"
                className="inline-flex h-6 items-center gap-1 rounded-xs border border-border bg-surface px-1.5 text-[10px] text-ink hover:border-border-strong hover:text-signal cursor-pointer"
              >
                <FolderOpen size={11} weight="duotone" aria-hidden="true" />
                <span>Ungroup</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => applyBooleanOp('subtract')}
              title="Subtract top from bottom (Cut)"
              className="inline-flex h-6 items-center gap-1 rounded-xs border border-border bg-surface px-1.5 text-[10px] text-ink hover:border-border-strong hover:text-signal cursor-pointer"
            >
              <Subtract size={11} weight="duotone" aria-hidden="true" />
              <span>Cut</span>
            </button>
            <button
              type="button"
              onClick={() => applyBooleanOp('intersect')}
              title="Intersect bottom with top (Crop)"
              className="inline-flex h-6 items-center gap-1 rounded-xs border border-border bg-surface px-1.5 text-[10px] text-ink hover:border-border-strong hover:text-signal cursor-pointer"
            >
              <Intersect size={11} weight="duotone" aria-hidden="true" />
              <span>Crop</span>
            </button>
            <button
              type="button"
              onClick={() => applyBooleanOp('union')}
              title="Union selected shapes (Merge)"
              className="inline-flex h-6 items-center gap-1 rounded-xs border border-border bg-surface px-1.5 text-[10px] text-ink hover:border-border-strong hover:text-signal cursor-pointer"
            >
              <Unite size={11} weight="duotone" aria-hidden="true" />
              <span>Merge</span>
            </button>
            <button
              type="button"
              onClick={() => applyBooleanOp('exclude')}
              title="Exclude overlap (XOR)"
              aria-label="Exclude overlap"
              className="inline-flex h-6 w-6 items-center justify-center rounded-xs border border-border bg-surface text-ink hover:border-border-strong hover:text-signal cursor-pointer"
            >
              <Exclude size={11} weight="duotone" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 space-y-1 overflow-y-auto p-2">
        {displayRows.length === 0 ? (
          <div className="rounded-md border border-dashed border-border bg-surface/25 p-3 text-xs leading-relaxed text-ink-muted">
            Right-click anywhere on the canvas or click <span className="text-ink">+ Add</span> to insert shapes or text layers.
          </div>
        ) : (
          displayRows.map((row, dispIdx) => {
            const isDragging = reorderState.draggingIndex === dispIdx;
            const isOver =
              reorderState.overIndex === dispIdx &&
              reorderState.draggingIndex !== null &&
              reorderState.draggingIndex !== dispIdx;
            const insertBefore =
              isOver && (reorderState.draggingIndex ?? 0) > dispIdx;
            const insertAfter =
              isOver && (reorderState.draggingIndex ?? 0) < dispIdx;
            const isEditing = editingKey === row.rowKey;

            if (row.kind === 'group') {
              const groupSelected =
                row.memberIds.length > 0 &&
                row.memberIds.every((id) => selectedLayerIds.includes(id));
              const anyVisible = row.members.some((m) => m.visible);
              const allLocked = row.members.every((m) => m.locked);

              return (
                <div key={row.rowKey} className="relative">
                  {insertBefore && (
                    <div className="pointer-events-none absolute -top-0.5 inset-x-1 z-20 h-0.5 rounded-full bg-signal" />
                  )}

                  <div
                    ref={setItemRef(dispIdx)}
                    onPointerDown={(e) => {
                      if (isEditing) return;
                      const target = e.target;
                      if (target instanceof HTMLElement && target.closest('button, input')) return;
                      startDrag(dispIdx, e);
                    }}
                    onClick={(e) => handleRowClick(dispIdx, e)}
                    className={cn(
                      'group flex items-center gap-1 rounded-sm border px-1.5 py-1.5 text-xs transition-colors select-none cursor-pointer',
                      groupSelected
                        ? 'border-signal bg-signal/12 text-ink'
                        : 'border-border/60 bg-surface/65 text-ink hover:border-border-strong hover:bg-surface',
                      isDragging && 'opacity-30',
                    )}
                  >
                    <span
                      className="shrink-0 text-ink-subtle cursor-grab active:cursor-grabbing"
                      title="Drag group to reorder"
                    >
                      <DotsSixVertical size={13} aria-hidden="true" />
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleGroupCollapsed(row.group.id);
                      }}
                      aria-label={row.group.collapsed ? 'Expand group' : 'Collapse group'}
                      className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-xs text-ink-muted hover:text-ink cursor-pointer"
                    >
                      {row.group.collapsed ? (
                        <CaretRight size={11} aria-hidden="true" />
                      ) : (
                        <CaretDown size={11} aria-hidden="true" />
                      )}
                    </button>

                    <span className={cn('shrink-0', groupSelected ? 'text-signal' : 'text-ink-muted')}>
                      {row.group.collapsed ? (
                        <Folder size={13} weight="duotone" aria-hidden="true" />
                      ) : (
                        <FolderOpen size={13} weight="duotone" aria-hidden="true" />
                      )}
                    </span>

                    {isEditing ? (
                      <input
                        type="text"
                        value={nameDraft}
                        onChange={(e) => setNameDraft(e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        onBlur={() => {
                          renameGroup(row.group.id, nameDraft);
                          setEditingKey(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            renameGroup(row.group.id, nameDraft);
                            setEditingKey(null);
                          } else if (e.key === 'Escape') {
                            setEditingKey(null);
                          }
                        }}
                        className="h-5 min-w-0 flex-1 rounded-xs border border-signal bg-panel px-1 text-xs text-ink focus:outline-hidden"
                        autoFocus
                      />
                    ) : (
                      <span
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          setEditingKey(row.rowKey);
                          setNameDraft(row.group.name);
                        }}
                        className={cn(
                          'min-w-0 flex-1 truncate font-medium',
                          !anyVisible && 'opacity-45 line-through',
                        )}
                        title="Double-click to rename group"
                      >
                        {row.group.name}{' '}
                        <span className="font-mono text-[10px] text-ink-subtle">
                          ({row.members.length})
                        </span>
                      </span>
                    )}

                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleGroupVisibility(row.group.id);
                        }}
                        aria-label={anyVisible ? 'Hide group' : 'Show group'}
                        className={cn(
                          'inline-flex h-5 w-5 items-center justify-center rounded-xs hover:bg-panel cursor-pointer',
                          !anyVisible
                            ? 'text-ink-subtle'
                            : 'text-ink-muted opacity-0 group-hover:opacity-100',
                        )}
                      >
                        {anyVisible ? (
                          <Eye size={12} aria-hidden="true" />
                        ) : (
                          <EyeSlash size={12} aria-hidden="true" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleGroupLock(row.group.id);
                        }}
                        aria-label={allLocked ? 'Unlock group' : 'Lock group'}
                        className={cn(
                          'inline-flex h-5 w-5 items-center justify-center rounded-xs hover:bg-panel cursor-pointer',
                          allLocked
                            ? 'text-signal'
                            : 'text-ink-muted opacity-0 group-hover:opacity-100',
                        )}
                      >
                        {allLocked ? (
                          <Lock size={12} weight="duotone" aria-hidden="true" />
                        ) : (
                          <LockOpen size={12} aria-hidden="true" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicateLayers(row.memberIds);
                        }}
                        aria-label={`Duplicate ${row.group.name}`}
                        className="inline-flex h-5 w-5 items-center justify-center rounded-xs text-ink-muted opacity-0 hover:bg-panel hover:text-ink group-hover:opacity-100 cursor-pointer"
                      >
                        <Copy size={11} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeLayers(row.memberIds);
                        }}
                        aria-label={`Delete ${row.group.name}`}
                        className="inline-flex h-5 w-5 items-center justify-center rounded-xs text-ink-muted opacity-0 hover:bg-panel hover:text-danger group-hover:opacity-100 cursor-pointer"
                      >
                        <Trash size={11} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {insertAfter && (
                    <div className="pointer-events-none absolute -bottom-0.5 inset-x-1 z-20 h-0.5 rounded-full bg-signal" />
                  )}
                </div>
              );
            }

            const layer = row.layer;
            const selected = selectedLayerIds.includes(layer.id);

            return (
              <div key={row.rowKey} className={cn('relative', row.indented && 'pl-3.5')}>
                {insertBefore && (
                  <div className="pointer-events-none absolute -top-0.5 inset-x-1 z-20 h-0.5 rounded-full bg-signal" />
                )}

                <div
                  ref={setItemRef(dispIdx)}
                  onPointerDown={(e) => {
                    if (isEditing) return;
                    const target = e.target;
                    if (target instanceof HTMLElement && target.closest('button, input')) return;
                    startDrag(dispIdx, e);
                  }}
                  onClick={(e) => handleRowClick(dispIdx, e)}
                  className={cn(
                    'group flex items-center gap-1 rounded-sm border px-1.5 py-1.5 text-xs transition-colors select-none cursor-pointer',
                    selected
                      ? 'border-signal bg-signal/12 text-ink'
                      : 'border-transparent bg-surface/40 text-ink-muted hover:border-border hover:bg-surface hover:text-ink',
                    isDragging && 'opacity-30',
                  )}
                >
                  <span
                    className="shrink-0 text-ink-subtle cursor-grab active:cursor-grabbing"
                    title="Drag to reorder"
                  >
                    <DotsSixVertical size={13} aria-hidden="true" />
                  </span>

                  <span className={cn('shrink-0', selected ? 'text-signal' : 'text-ink-muted')}>
                    {renderLayerIcon(layer)}
                  </span>

                  {isEditing ? (
                    <input
                      type="text"
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      onBlur={() => {
                        renameLayer(layer.id, nameDraft);
                        setEditingKey(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          renameLayer(layer.id, nameDraft);
                          setEditingKey(null);
                        } else if (e.key === 'Escape') {
                          setEditingKey(null);
                        }
                      }}
                      className="h-5 min-w-0 flex-1 rounded-xs border border-signal bg-panel px-1 text-xs text-ink focus:outline-hidden"
                      autoFocus
                    />
                  ) : (
                    <span
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        setEditingKey(row.rowKey);
                        setNameDraft(layer.name);
                      }}
                      className={cn(
                        'min-w-0 flex-1 truncate',
                        !layer.visible && 'opacity-45 line-through',
                      )}
                      title="Double-click to rename · Click, Shift+Click range, Ctrl+Click toggle"
                    >
                      {layer.name}
                    </span>
                  )}

                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLayerVisibility(layer.id);
                      }}
                      aria-label={layer.visible ? 'Hide layer' : 'Show layer'}
                      className={cn(
                        'inline-flex h-5 w-5 items-center justify-center rounded-xs hover:bg-panel cursor-pointer',
                        !layer.visible
                          ? 'text-ink-subtle'
                          : 'text-ink-muted opacity-0 group-hover:opacity-100',
                      )}
                    >
                      {layer.visible ? (
                        <Eye size={12} aria-hidden="true" />
                      ) : (
                        <EyeSlash size={12} aria-hidden="true" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLayerLock(layer.id);
                      }}
                      aria-label={layer.locked ? 'Unlock layer' : 'Lock layer'}
                      className={cn(
                        'inline-flex h-5 w-5 items-center justify-center rounded-xs hover:bg-panel cursor-pointer',
                        layer.locked
                          ? 'text-signal'
                          : 'text-ink-muted opacity-0 group-hover:opacity-100',
                      )}
                    >
                      {layer.locked ? (
                        <Lock size={12} weight="duotone" aria-hidden="true" />
                      ) : (
                        <LockOpen size={12} aria-hidden="true" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        duplicateLayer(layer.id);
                      }}
                      aria-label={`Duplicate ${layer.name}`}
                      className="inline-flex h-5 w-5 items-center justify-center rounded-xs text-ink-muted opacity-0 hover:bg-panel hover:text-ink group-hover:opacity-100 cursor-pointer"
                    >
                      <Copy size={11} aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeLayer(layer.id);
                      }}
                      aria-label={`Delete ${layer.name}`}
                      className="inline-flex h-5 w-5 items-center justify-center rounded-xs text-ink-muted opacity-0 hover:bg-panel hover:text-danger group-hover:opacity-100 cursor-pointer"
                    >
                      <Trash size={11} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {insertAfter && (
                  <div className="pointer-events-none absolute -bottom-0.5 inset-x-1 z-20 h-0.5 rounded-full bg-signal" />
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Floating drag ghost */}
      {ghostRow && (
        <div
          style={{
            position: 'fixed',
            left: `${reorderState.ghostLeft}px`,
            top: `${reorderState.ghostTop}px`,
            width: `${reorderState.ghostWidth}px`,
            height: `${reorderState.ghostHeight}px`,
          }}
          className="pointer-events-none z-50 flex items-center gap-2 rounded-sm border border-signal bg-panel/95 px-2 text-xs font-medium text-ink shadow-lg"
        >
          <DotsSixVertical size={13} className="text-signal" aria-hidden="true" />
          <span className="text-signal">
            {ghostRow.kind === 'group' ? (
              <FolderOpen size={13} weight="duotone" aria-hidden="true" />
            ) : (
              renderLayerIcon(ghostRow.layer)
            )}
          </span>
          <span className="truncate">
            {ghostRow.kind === 'group' ? ghostRow.group.name : ghostRow.layer.name}
          </span>
        </div>
      )}

      <div className="border-t border-border p-2">
        <button
          type="button"
          onClick={() => {
            anchorRowKeyRef.current = null;
            setSelectedLayerId(null);
          }}
          className={cn(
            'flex w-full items-center justify-between rounded-sm border px-2.5 py-2 text-left text-xs transition-colors cursor-pointer',
            selectedLayerIds.length === 0
              ? 'border-signal bg-signal/12 text-ink font-medium'
              : 'border-border bg-surface/40 text-ink-muted hover:text-ink',
          )}
        >
          <span>Background</span>
          <span className="font-mono text-[10px] text-ink-subtle">{engineMode}</span>
        </button>
      </div>
    </div>
  );
}
