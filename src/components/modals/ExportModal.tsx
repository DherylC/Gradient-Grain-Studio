import { useEffect, useState } from 'react';
import { Check, Code, Copy, DownloadSimple, X } from '@phosphor-icons/react';
import { exportSingleImage } from '../../engines/exportEngine.ts';
import { generateReactSnippet, type ReactExportScope } from '../../engines/shaderConfig.ts';
import { cn } from '../../lib/cn.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import { STUDIO_COPY, TYPE_SCALE } from '../../styles/Type.ts';
import { EXPORT_FORMATS, type ExportFormat } from '../../types/studio.ts';
import { SliderField } from '../ui/SliderField.tsx';

type ExportTab = 'image' | 'code';

export function ExportModal() {
  const open = useStudioStore((s) => s.exportModalOpen);
  const setOpen = useStudioStore((s) => s.setExportModalOpen);
  const config = useStudioStore((s) => s.config);
  const selectedLayerIds = useStudioStore((s) => s.selectedLayerIds);
  const activeProjectName = useStudioStore((s) => s.activeProjectName);
  const showToast = useStudioStore((s) => s.showToast);

  const [tab, setTab] = useState<ExportTab>('image');
  const [codeScope, setCodeScope] = useState<ReactExportScope>('background');
  const [format, setFormat] = useState<ExportFormat>('png');
  const [quality, setQuality] = useState(0.92);
  const [width, setWidth] = useState(config.canvasSize.width);
  const [height, setHeight] = useState(config.canvasSize.height);
  const [filename, setFilename] = useState(activeProjectName);
  const [rendering, setRendering] = useState(false);
  const [tileProgress, setTileProgress] = useState<{ done: number; total: number } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setWidth(config.canvasSize.width);
    setHeight(config.canvasSize.height);
    setFilename(activeProjectName || 'chromagrain-gradient');
    if (selectedLayerIds.length === 0 && codeScope === 'selected') {
      setCodeScope('background');
    }
  }, [
    open,
    config.canvasSize.width,
    config.canvasSize.height,
    activeProjectName,
    selectedLayerIds.length,
    codeScope,
  ]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  if (!open) return null;

  const isTiled = width > 4096 || height > 4096;
  const snippet = generateReactSnippet(config, {
    scope: codeScope,
    selectedLayerIds,
  });

  const handleExport = async () => {
    if (rendering) return;
    setRendering(true);
    setTileProgress(null);
    try {
      await exportSingleImage(
        config,
        {
          width: Math.max(64, Math.min(16384, Math.round(width))),
          height: Math.max(64, Math.min(16384, Math.round(height))),
          format,
          quality,
          filename,
        },
        (done, total) => setTileProgress({ done, total }),
      );
      showToast(STUDIO_COPY.toasts.exportedImage);
      setOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Export failed';
      showToast(msg, 'error');
    } finally {
      setRendering(false);
      setTileProgress(null);
    }
  };

  const handleCopyCode = async () => {
    await navigator.clipboard.writeText(snippet);
    setCopied(true);
    showToast(STUDIO_COPY.toasts.codeCopied);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-lg rounded-lg border border-border-strong bg-panel p-5 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h2 id="export-modal-title" className={TYPE_SCALE.panelTitle}>
            {STUDIO_COPY.modals.exportTitle}
          </h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close export dialog"
            className="text-ink-muted hover:text-ink cursor-pointer"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 flex gap-1 border-b border-border pb-3">
          <button
            type="button"
            onClick={() => setTab('image')}
            className={cn(
              'h-8 rounded-sm px-3 text-xs transition-colors cursor-pointer',
              tab === 'image'
                ? 'bg-surface text-ink font-medium'
                : 'text-ink-muted hover:text-ink',
            )}
          >
            Image Export
          </button>
          <button
            type="button"
            onClick={() => setTab('code')}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-sm px-3 text-xs transition-colors cursor-pointer',
              tab === 'code'
                ? 'bg-surface text-ink font-medium'
                : 'text-ink-muted hover:text-ink',
            )}
          >
            <Code size={13} aria-hidden="true" />
            <span>React Code</span>
          </button>
        </div>

        {tab === 'image' ? (
          <div className="mt-4 space-y-4">
            <div className="space-y-1">
              <label htmlFor="export-filename" className={TYPE_SCALE.label}>
                File name
              </label>
              <input
                id="export-filename"
                type="text"
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                className="h-8 w-full rounded-md border border-border bg-surface px-2.5 text-xs text-ink focus:border-signal focus:outline-hidden"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="export-width" className={TYPE_SCALE.label}>
                  Width (px)
                </label>
                <input
                  id="export-width"
                  type="number"
                  min={64}
                  max={16384}
                  value={width}
                  onChange={(e) => setWidth(Number(e.target.value))}
                  className="h-8 w-full rounded-md border border-border bg-surface px-2.5 font-mono text-xs tabular-nums text-ink focus:border-signal focus:outline-hidden"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="export-height" className={TYPE_SCALE.label}>
                  Height (px)
                </label>
                <input
                  id="export-height"
                  type="number"
                  min={64}
                  max={16384}
                  value={height}
                  onChange={(e) => setHeight(Number(e.target.value))}
                  className="h-8 w-full rounded-md border border-border bg-surface px-2.5 font-mono text-xs tabular-nums text-ink focus:border-signal focus:outline-hidden"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <span className={TYPE_SCALE.label}>Format</span>
              <div className="grid grid-cols-3 gap-1.5">
                {EXPORT_FORMATS.map((fmt) => {
                  const active = format === fmt;
                  return (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setFormat(fmt)}
                      aria-pressed={active}
                      className={cn(
                        'h-8 rounded-sm border text-xs uppercase transition-colors cursor-pointer',
                        active
                          ? 'border-signal bg-signal/15 text-ink font-medium'
                          : 'border-border bg-surface/60 text-ink-muted hover:text-ink',
                      )}
                    >
                      {fmt}
                    </button>
                  );
                })}
              </div>
            </div>

            {format !== 'png' && (
              <SliderField
                id="export-quality"
                label="Quality"
                value={Math.round(quality * 100)}
                min={50}
                max={100}
                step={1}
                precision={0}
                unit="%"
                defaultValue={92}
                onChange={(v) => setQuality(v / 100)}
              />
            )}

            {isTiled && (
              <p className="rounded-sm border border-signal/40 bg-signal/10 px-3 py-2 text-xs text-ink">
                High-resolution tiled rendering enabled for dimensions above 4096px.
              </p>
            )}

            {config.transparentBg && format === 'jpeg' && (
              <p className="rounded-sm border border-border-strong bg-surface px-3 py-2 text-xs text-ink-muted">
                JPEG does not support alpha transparency; choose PNG or WebP to keep transparent edges.
              </p>
            )}

            {tileProgress && (
              <div className="space-y-1">
                <p className={TYPE_SCALE.monoReadout}>
                  Rendering tile {tileProgress.done} of {tileProgress.total}...
                </p>
                <div className="h-1.5 w-full overflow-hidden rounded-xs bg-surface">
                  <div
                    className="h-full bg-signal transition-all"
                    style={{
                      width: `${Math.round((tileProgress.done / tileProgress.total) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="h-9 rounded-md border border-border px-3 text-xs text-ink-muted hover:text-ink cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExport}
                disabled={rendering}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-ink px-4 text-xs font-medium text-canvas hover:bg-ink/90 disabled:opacity-60 cursor-pointer"
              >
                <DownloadSimple size={14} weight="bold" aria-hidden="true" />
                <span>{rendering ? 'Rendering...' : `Download ${format.toUpperCase()}`}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'background', label: 'Background only', disabled: false },
                  {
                    id: 'selected',
                    label: `Selected (${selectedLayerIds.length})`,
                    disabled: selectedLayerIds.length === 0,
                  },
                  { id: 'full', label: 'Full design', disabled: false },
                ] as const
              ).map((opt) => {
                const active = codeScope === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={opt.disabled}
                    onClick={() => setCodeScope(opt.id)}
                    aria-pressed={active}
                    className={cn(
                      'h-7 rounded-sm border text-[11px] transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40',
                      active
                        ? 'border-signal bg-signal/15 text-ink font-medium'
                        : 'border-border bg-surface/60 text-ink-muted hover:text-ink',
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <pre className="max-h-72 overflow-auto rounded-md border border-border bg-canvas p-3 font-mono text-[11px] leading-relaxed text-ink">
              <code>{snippet}</code>
            </pre>
            <div className="flex justify-end gap-2 border-t border-border pt-3">
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-ink px-3.5 text-xs font-medium text-canvas hover:bg-ink/90 cursor-pointer"
              >
                {copied ? (
                  <Check size={14} weight="bold" aria-hidden="true" />
                ) : (
                  <Copy size={14} aria-hidden="true" />
                )}
                <span>{copied ? 'Copied' : 'Copy snippet'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
