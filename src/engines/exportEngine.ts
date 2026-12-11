import { ShaderMount } from '@paper-design/shaders';
import JSZip from 'jszip';
import {
  captureBackdropImage,
  drawLayerOntoArtboard,
  isBackdropRefractionLayer,
  renderLayerFillCanvas,
  renderPlainAppleGlassCanvas,
  waitForMountSize,
} from './layerRenderer.ts';
import { applyEdgeSmoothingToCanvas, compositeArtboardFrame } from './postFxPipeline.ts';
import {
  buildShaderDescriptor,
  ensureNoiseTextureLoaded,
  resolveShaderBackdropImage,
} from './shaderConfig.ts';
import type { ExportFormat, GradientConfig, SavedProject } from '../types/studio.ts';

const MAX_SINGLE_TILE_DIM = 4096;
const TILE_SIZE = 2048;

export interface SingleExportOptions {
  width: number;
  height: number;
  format: ExportFormat;
  quality: number;
  filename: string;
}

export interface BatchExportOptions {
  format: ExportFormat;
  quality: number;
}

export interface RenderProgress {
  current: number;
  total: number;
  label: string;
}

function sanitizeFilename(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'chromagrain-gradient';
}

function getMimeType(format: ExportFormat): string {
  switch (format) {
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    case 'jpeg':
      return 'image/jpeg';
  }
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  format: ExportFormat,
  quality: number,
): Promise<Blob> {
  const mime = getMimeType(format);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode canvas image.'));
          return;
        }
        resolve(blob);
      },
      mime,
      format === 'png' ? undefined : quality,
    );
  });
}

function flattenForJpegIfNeeded(
  canvas: HTMLCanvasElement,
  config: GradientConfig,
  format: ExportFormat,
): HTMLCanvasElement {
  if (format !== 'jpeg') return canvas;
  const flat = document.createElement('canvas');
  flat.width = canvas.width;
  flat.height = canvas.height;
  const ctx = flat.getContext('2d');
  if (!ctx) return canvas;
  ctx.fillStyle = config.transparentBg ? '#0A0A0B' : config.colorBack;
  ctx.fillRect(0, 0, flat.width, flat.height);
  ctx.drawImage(canvas, 0, 0);
  return flat;
}

export async function renderConfigToCanvas(
  config: GradientConfig,
  targetWidth: number,
  targetHeight: number,
  onTileProgress?: (done: number, total: number) => void,
): Promise<HTMLCanvasElement> {
  await ensureNoiseTextureLoaded();

  const width = Math.max(64, Math.round(targetWidth));
  const height = Math.max(64, Math.round(targetHeight));
  const designWidth = Math.max(1, config.canvasSize.width);
  const designHeight = Math.max(1, config.canvasSize.height);
  const needsTiling = width > MAX_SINGLE_TILE_DIM || height > MAX_SINGLE_TILE_DIM;

  const outputCanvas = document.createElement('canvas');
  outputCanvas.width = width;
  outputCanvas.height = height;
  const outputCtx = outputCanvas.getContext('2d', { willReadFrequently: true });
  if (!outputCtx) {
    throw new Error('Could not initialize 2D export canvas context.');
  }

  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '0';
  host.style.top = '0';
  host.style.opacity = '0';
  host.style.pointerEvents = 'none';
  host.style.zIndex = '-1';
  host.setAttribute('aria-hidden', 'true');
  document.body.appendChild(host);

  const frameTime = config.motion.frame + config.motion.seed * 1000;
  const bgBackdrop = await resolveShaderBackdropImage(config, width, height);
  const skipBgEdge = config.edgeSmoothing.scope === 'all';
  const isPlainAppleBg = config.engineMode === 'liquid' && config.liquid.plainGlass;

  if (isPlainAppleBg) {
    const plainBgCanvas = renderPlainAppleGlassCanvas(
      config,
      width,
      height,
      designWidth,
      bgBackdrop,
    );
    compositeArtboardFrame({
      sourceCanvas: plainBgCanvas,
      targetCtx: outputCtx,
      width,
      height,
      surface: config,
      designWidth,
      skipEdgeSmoothing: skipBgEdge,
    });
    host.remove();
    onTileProgress?.(1, 1);
  } else if (!needsTiling) {
    host.style.width = `${width}px`;
    host.style.height = `${height}px`;
    const descriptor = buildShaderDescriptor(
      config,
      {
        renderWidth: width,
        renderHeight: height,
        designWidth,
        designHeight,
      },
      undefined,
      bgBackdrop,
    );
    const mount = new ShaderMount(
      host,
      descriptor.fragmentShader,
      descriptor.uniforms,
      { preserveDrawingBuffer: true, alpha: true, premultipliedAlpha: true },
      0,
      frameTime,
      1,
      width * height,
    );

    try {
      await waitForMountSize(mount, width, height);
      compositeArtboardFrame({
        sourceCanvas: mount.canvasElement,
        targetCtx: outputCtx,
        width,
        height,
        surface: config,
        designWidth,
        skipEdgeSmoothing: skipBgEdge,
      });
      onTileProgress?.(1, 1);
    } finally {
      mount.dispose();
      host.remove();
    }
  } else {
    // Tiled High-Res Render Pipeline for dimensions > 4096px
    const cols = Math.ceil(width / TILE_SIZE);
    const rows = Math.ceil(height / TILE_SIZE);
    const totalTiles = cols * rows;

    const tileScratch = document.createElement('canvas');
    const tileScratchCtx = tileScratch.getContext('2d', { willReadFrequently: true });
    if (!tileScratchCtx) {
      host.remove();
      throw new Error('Could not initialize tile scratch context.');
    }

    let completed = 0;
    try {
      for (let row = 0; row < rows; row += 1) {
        const tileY = row * TILE_SIZE;
        const tileH = Math.min(TILE_SIZE, height - tileY);

        for (let col = 0; col < cols; col += 1) {
          const tileX = col * TILE_SIZE;
          const tileW = Math.min(TILE_SIZE, width - tileX);

          host.style.width = `${tileW}px`;
          host.style.height = `${tileH}px`;
          tileScratch.width = tileW;
          tileScratch.height = tileH;

          const descriptor = buildShaderDescriptor(
            config,
            { renderWidth: width, renderHeight: height, designWidth, designHeight },
            { totalWidth: width, totalHeight: height, tileX, tileY, tileWidth: tileW, tileHeight: tileH },
            bgBackdrop,
          );

          const mount = new ShaderMount(
            host,
            descriptor.fragmentShader,
            descriptor.uniforms,
            { preserveDrawingBuffer: true, alpha: true, premultipliedAlpha: true },
            0,
            frameTime,
            1,
            tileW * tileH,
          );

          try {
            await waitForMountSize(mount, tileW, tileH);
            compositeArtboardFrame({
              sourceCanvas: mount.canvasElement,
              targetCtx: tileScratchCtx,
              width: tileW,
              height: tileH,
              surface: config,
              designWidth,
              skipEdgeSmoothing: skipBgEdge,
              globalRect: {
                offsetX: tileX,
                offsetY: tileY,
                totalWidth: width,
                totalHeight: height,
              },
            });
            outputCtx.drawImage(tileScratch, tileX, tileY);
          } finally {
            mount.dispose();
          }

          completed += 1;
          onTileProgress?.(completed, totalTiles);
        }
      }
    } finally {
      host.remove();
    }
  }

  // Composite shape & text layers bottom-to-top, naturally clipped to artboard dimensions
  const scaleX = width / designWidth;
  const scaleY = height / designHeight;
  for (const layer of config.layers ?? []) {
    if (!layer.visible || layer.opacity <= 0) continue;
    const layerW = Math.min(2048, Math.max(16, Math.round(layer.width * scaleX)));
    const layerH = Math.min(2048, Math.max(16, Math.round(layer.height * scaleY)));
    const backdropImg = isBackdropRefractionLayer(layer)
      ? await captureBackdropImage(
          outputCanvas,
          layer,
          scaleX,
          scaleY,
          Math.min(1440, Math.max(layerW, layerH)),
        )
      : undefined;
    const fillCanvas = await renderLayerFillCanvas(layer, layerW, layerH, backdropImg);
    drawLayerOntoArtboard(outputCtx, layer, fillCanvas, scaleX, scaleY);
  }

  if (skipBgEdge) {
    applyEdgeSmoothingToCanvas(
      outputCtx,
      width,
      height,
      config.edgeSmoothing,
      config.transparentBg,
      config.colorBack,
      Math.round(config.motion.seed),
    );
  }

  return outputCanvas;
}

export async function exportSingleImage(
  config: GradientConfig,
  options: SingleExportOptions,
  onTileProgress?: (done: number, total: number) => void,
): Promise<void> {
  const rendered = await renderConfigToCanvas(
    config,
    options.width,
    options.height,
    onTileProgress,
  );
  const prepared = flattenForJpegIfNeeded(rendered, config, options.format);
  const blob = await canvasToBlob(prepared, options.format, options.quality);
  const ext = options.format === 'jpeg' ? 'jpg' : options.format;
  triggerBlobDownload(blob, `${sanitizeFilename(options.filename)}.${ext}`);
}

export async function renderThumbnailDataUrl(config: GradientConfig): Promise<string> {
  const aspect = config.canvasSize.width / Math.max(1, config.canvasSize.height);
  const thumbW = aspect >= 1 ? 360 : Math.max(120, Math.round(360 * aspect));
  const thumbH = aspect >= 1 ? Math.max(120, Math.round(360 / aspect)) : 360;
  const canvas = await renderConfigToCanvas(config, thumbW, thumbH);
  const webp = canvas.toDataURL('image/webp', 0.84);
  if (webp.startsWith('data:image/webp')) return webp;
  return canvas.toDataURL('image/png');
}

export async function exportBatchZip(
  projects: SavedProject[],
  options: BatchExportOptions,
  onProgress?: (progress: RenderProgress) => void,
): Promise<void> {
  const zip = new JSZip();
  const usedNames = new Map<string, number>();
  const ext = options.format === 'jpeg' ? 'jpg' : options.format;

  for (let i = 0; i < projects.length; i += 1) {
    const project = projects[i];
    if (!project) continue;

    onProgress?.({
      current: i + 1,
      total: projects.length,
      label: project.name,
    });

    const rendered = await renderConfigToCanvas(
      project.config,
      project.config.canvasSize.width,
      project.config.canvasSize.height,
    );
    const prepared = flattenForJpegIfNeeded(rendered, project.config, options.format);
    const blob = await canvasToBlob(prepared, options.format, options.quality);

    const base = sanitizeFilename(project.name);
    const count = (usedNames.get(base) ?? 0) + 1;
    usedNames.set(base, count);
    const finalName = count === 1 ? `${base}.${ext}` : `${base}-${count}.${ext}`;

    zip.file(finalName, blob);
  }

  const archiveBlob = await zip.generateAsync({ type: 'blob' });
  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerBlobDownload(archiveBlob, `chromagrain-batch-${dateStamp}.zip`);
}
