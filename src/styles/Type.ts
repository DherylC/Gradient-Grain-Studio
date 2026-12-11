export const TYPE_SCALE = {
  heroTitle:
    'font-display font-extrabold tracking-tight leading-[0.95] text-ink text-[clamp(2.5rem,7vw,5.75rem)]',
  heroSubtitle:
    'font-sans font-normal text-ink/80 text-base sm:text-lg leading-relaxed max-w-xl',
  panelTitle:
    'font-display font-bold text-sm tracking-tight text-ink',
  sectionHeading:
    'font-sans font-medium text-xs text-ink',
  label:
    'font-sans font-normal text-xs text-ink-muted',
  body:
    'font-sans font-normal text-xs text-ink leading-normal',
  monoReadout:
    'font-mono font-normal text-[11px] tabular-nums text-ink-muted',
  button:
    'font-sans font-medium text-xs',
  badge:
    'font-mono font-medium text-[10px] tabular-nums',
} as const;

export const STUDIO_COPY = {
  brandName: 'ChromaGrain Studio',
  credit: {
    label: 'A project by Dheryl',
    githubLabel: 'GitHub',
    githubUrl: 'https://github.com/DherylC',
  },
  hero: {
    title: 'ChromaGrain Studio',
    subtitle:
      'Procedural grain gradients, topographic contours, and stippled alpha textures—rendered locally in your browser.',
    primaryCta: 'Get Started',
    secondaryCtaPrefix: 'Open Saved Library',
  },
  sidebar: {
    tabs: {
      layers: 'Layers',
      presets: 'Presets',
      palettes: 'Palettes',
    },
    modesHeading: 'Engine modes',
    stylePresetsHeading: 'Style presets',
    palettesSearchPlaceholder: 'Search 600+ palettes or tags...',
    makePalette: 'Make palette',
    saveCurrentPalette: 'Save current palette',
    librarySearchPlaceholder: 'Filter saved designs...',
    backupButton: 'Backup / Restore',
    selectAll: 'Select all',
    clearSelection: 'Clear',
    emptyLibraryTitle: 'No saved designs yet',
    emptyLibraryHint: 'Save your current canvas to build a reusable local library.',
    emptyLibraryCta: 'Back to Studio',
  },
  inspector: {
    tabs: {
      colors: 'Colors',
      transform: 'Shape',
      edge: 'Edge',
      postfx: 'FX',
      size: 'Size',
    },
    sections: {
      transparentBg: 'Transparent background',
      backdropColor: 'Backdrop color',
      colorRamp: 'Color ramp',
      engineMode: 'Engine mode',
      shaderParams: 'Shader parameters',
      geometry: 'Geometry and framing',
      seeding: 'Seeding and motion',
      edgeMask: 'Edge smoothing',
      filmGrain: 'Film grain',
      toneColor: 'Tone and color',
      optical: 'Optical effects',
      halftone: 'Halftone overlay',
      presets: 'Aspect and print presets',
      customSize: 'Custom dimensions',
    },
  },
  quickBar: {
    randomize: 'Fully Randomize',
    locks: 'Randomize locks',
    save: 'Save',
    download: 'Download',
    play: 'Play motion',
    pause: 'Pause motion',
    undo: 'Undo',
    redo: 'Redo',
  },
  modals: {
    saveTitle: 'Save gradient',
    exportTitle: 'Export artwork',
    backupTitle: 'Database backup and restore',
  },
  toasts: {
    savedNew: 'Saved gradient to local library',
    savedOverwrite: 'Updated saved gradient',
    savedCopy: 'Saved a new copy to library',
    paletteSaved: 'Saved custom palette',
    codeCopied: 'Copied React shader component snippet',
    exportedImage: 'Image download started',
    exportedZip: 'Batch ZIP archive downloaded',
    backupExported: 'Database JSON backup downloaded',
    backupMerged: 'Merged backup into local library',
    backupReplaced: 'Replaced local library from backup',
  },
} as const;
