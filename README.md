# ChromaGrain Studio

> A local-first, WebGL-powered procedural gradient, optical shader, and layered vector/typography design studio — running 100% client-side in your browser.

**A project by [Dheryl](https://github.com/DherylC)** · Powered by React 19, TypeScript, Tailwind CSS v4, `@paper-design/shaders`, Zustand, Dexie (IndexedDB), and JSZip.

---

## Overview

**ChromaGrain Studio** bridges procedural WebGL shaders with Figma and Canva-style interactive layout editing. Starting from a crisp canvas (or 600+ curated color palettes and presets), you can craft procedural backgrounds, layer vector shapes and custom typography with shader or optical-glass fills, align elements with smart snap guides, export seamlessly at ultra-high resolution (> 4096px via automatic tiled WebGL rendering), and manage your entire project library locally with batch ZIP export and JSON backup/restore.

---

## Key Features

### 11 Procedural & Optical Shader Engines
Every engine can power either the **main background canvas** or any **individual shape/text layer**:

| Engine | Shader Backing | Description |
| :--- | :--- | :--- |
| **Contour** | `GrainGradient` | Topographic ripples, elevation waves, dots, truchet, blobs, spheres, softness, distortion, and shader grain. |
| **Warp** | `Warp` | Swirled multi-stop liquid color fields over split edges, checks, or stripes. |
| **Mesh** | `MeshGradient` | Fluid organic multi-point color fields with distortion, swirl, grain mixer, and grain overlay. |
| **Risograph** | `Dithering` | Monochrome or multi-color ink stippling with Bayer (2x2 / 4x4 / 8x8) and random dithering plus radial/linear falloffs. |
| **Liquid Glass** | `LiquidMetal` | Chromatic metallic sheen with **Transparent Glass mode** (`backdropBlur` `0-40px` + refraction) over underlying canvas artwork. |
| **Fluted Glass** | `FlutedGlass` | Ribbed/streaked optical glass prism refraction over underlying canvas artwork or tonal backdrops. |
| **Water** | `Water` | Animated caustic water ripples, layering, and refractive wave distortion. |
| **Lens Distortion** | `LensDistortion` | Fisheye/pincushion geometry warp with multi-sample RGB chromatic aberration and vortex swirl. |
| **Smoke Ring** | `SmokeRing` | Layered radial smoky halo with turbulence scale and noise octaves. |
| **Swirl** | `Swirl` | Concentric twisted color bands with controllable center offset and noise distortion. |
| **Neuro Noise** | `NeuroNoise` | Luminous interconnected filament structures with node luminosity and contrast controls. |

### Figma & Canva-Style Layered Canvas
- **Drag-to-Draw Dock (`QuickBar`)**: Select (`V`), Draw Shape (click caret to pick Rectangle, Rounded Rect, Ellipse, Polygon with custom points, Star with custom spikes, Pill, Organic Blob, or Arch), Text (`T`), Hand/Pan (`H`), Zoom (`Z` + `-`/`%`/`+`), and Undo/Redo.
- **Direct Right-Click Insertion**: Right-click anywhere on the canvas (or click `+ Add` in the **Layers** tab) to spawn text or shapes at the cursor with live polygon/star point selection.
- **True-Fit Polygon & Triangle Geometry**: Triangles, odd polygons, and stars normalize vertices tightly to their selection bounds with zero bottom or side gaps.
- **Marquee Multi-Selection & Group Transforms**: Drag across empty canvas to select all layers whose rotated bounds touch or intersect the selection box (`Shift + Click` to toggle), then move or scale them together via `MultiSelectionOverlay` or batch duplicate/nudge/delete.
- **Boolean / Shape Masking (`Cut`, `Crop`, `Merge`, `Exclude`)**: Select 2+ layers to subtract, intersect, union, or XOR top shapes/text against the bottom base layer (available from the floating multi-select bar, Layers sidebar, or canvas right-click menu), with one-click `Clear masks` recovery.
- **Refresh-Rate-Locked Transforms & Smooth Zoom**: Drag, resize, and rotate handles update in lockstep with `requestAnimationFrame` while caching WebGL fills during interaction; decoupled preview resolution + `textCompositeCache` keep wheel zooming responsive even on shader-filled typography.
- **Smart Alignment Guides**: Automatically snaps moving layers to sibling layer edges/centers and artboard centers (`Alt` bypasses snapping while dragging).
- **Drag Reordering with Cursor Ghost**: Reorder layers in the sidebar and color stops in ramps via pointer dragging with live insertion indicators and floating ghost cards.
- **Instrument Controls (`#RRGGBBAA` Alpha & Label Scrubbing)**: Every `StudioColorPicker` includes a full transparency slider, `A%` readout, and `#RRGGBBAA` hex support; numeric value labels scrub horizontally (`cursor-ew-resize`, hold `Shift` for fine precision) alongside sliders and direct typing.
- **Interactive Typography Engine**:
  - New text boxes start blank with instant inline editing focus, and any empty text layer auto-deletes on blur, `Escape`, or deselection.
  - Double-click any text box to edit **directly inline** inside the container at exact scaled metrics.
  - **Canva-style resize mechanics**: Drag side edges (`n`, `s`, `e`, `w`) to reflow the text container box; drag diagonal corners (`nw`, `ne`, `se`, `sw`) to scale font size and letter spacing proportionally.
  - **Searchable Font Picker & OS System Fonts**: Search curated fonts or load local fonts via `window.queryLocalFonts()` directly from the top dropdown (`FontPicker`).
  - **Full Paragraph Controls**: Word-by-word wrapping, **Bleed vs. Clip** container overflow toggle, **Left / Center / Right / Justify / Justify All** (stretches even the final line when `>= 2` words), letter case transforms, curved paths (`Arc up`, `Arc down`, `Wave`), and full shader/gradient/solid fills.

### Edge Smoothing, Post-FX & Alpha Transparency
- **Transparent Background (`#00000000`)** with an interactive **Alpha Grid** toggle for exporting clean alpha-channel overlays, stickers, and UI assets.
- **Auto Edge Smoothing**: Box, Radial, or Linear Vertical edge feathering (`0-50%`, Linear / Smoothstep / Exponential curve) with optional risograph dithered/stippled alpha fade.
- **Post-Processing Pipeline**: Film grain (monochrome or chromatic), Exposure, Brightness, Contrast, Saturation, Hue Shift, Chromatic Aberration, Vignette, and a **2-Color Halftone Overlay** with customizable dark & light ink pickers plus ink swap (available for both background and layer FX).

### Smart "Fully Randomize" with Category Locks
- Press **Fully Randomize** (`R`) to roll coherent palettes, engines, shader parameters, and post-FX (targeting the active background or selected layer) — **while preserving your canvas dimensions, `transform` (`stretchX`, `stretchY`, scale, offsets, rotation, fit), and `edgeSmoothing` padding untouched**.
- Lock individual color stops or entire categories (`Engine mode`, `Colors`, `Shape & Transform`, `Transparent BG`, `Edge Smoothing`, `Post-FX`) via the top-left **Lock filters** popover or right-inspector lock icons.

### Local Library, Batch ZIP & High-Res Export
- **Saved Library (`IndexedDB` via Dexie)**: Automatic thumbnail previews, instant load-to-canvas editing, inline project renaming, duplication, and confirmation-guarded deletion.
- **Tiled Ultra-High-Res Export**: Exports beyond `4096px` automatically stitch seamless WebGL tiles with matching post-FX, edge masks, and refracted layers.
- **Export Formats**: Lossless **PNG** (with alpha), **WebP**, **JPEG**, and **Copy React Component Code** (`@paper-design/shaders-react` JSX).
- **Batch ZIP Packaging & JSON Backup**: Multi-select saved designs to render and download a single `.zip` archive via `jszip`, or export/import a full versioned `.json` database backup (**Merge** or **Replace**).

---

## Getting Started

### Prerequisites
- **Node.js** `22+`
- **pnpm** (recommended) or **npm**

### Installation & Local Development

```bash
# 1. Clone the repository
git clone https://github.com/DherylC/Gradient-Grain-Studio.git
cd Gradient-Grain-Studio

# 2. Install dependencies
pnpm install

# 3. Start the Vite development server
pnpm dev
```

### Scripts

| Command | Description |
| :--- | :--- |
| `pnpm dev` | Starts the Vite local development server with HMR. |
| `pnpm build` | Type-checks with `tsc -b` and bundles production assets via Vite. |
| `pnpm lint` | Runs `oxlint` across the codebase. |
| `pnpm preview` | Serves the production `dist/` bundle locally. |

---

## User Manual & Shortcuts

### Workspace Navigation
- **Top Header Bar**: Click the **ChromaGrain Studio** logo to open the Saved Library; click the project filename beside it to rename inline; use **Save**, **Export...**, and **Download** on the right.
- **Top Canvas Controls**:
  - **Top-Left**: `Play / Pause` motion, `Fully Randomize (R)`, and `Lock filters` popover.
  - **Top-Right**: `Alpha grid` transparency checkerboard toggle and `Fit (0)` canvas reset.
- **Bottom Tool Dock**: `Select (V)`, `Shape` (plus upward shape & point-count menu), `Text (T)`, `Hand (H)`, `Zoom (Z)` + `- / % / +`, and `Undo / Redo`.
- **Left Sidebar**: Switch between `Layers` (drag to reorder, toggle visibility/lock, `Shift + Click` multi-select + Boolean/Mask bar), `Presets` (11 engines + style presets, applies to active background or selected layer), and `Palettes` (600+ searchable palettes across 12 categories + custom palette saver). Vertical mouse wheel scrolls overflowing tab strips horizontally.
- **Right Inspector**: Edits background parameters when nothing is selected, or switches contextually to the selected Shape/Text layer (`Text`, `Fill`, `Style`, `Layout`, `FX`). Numeric values in sliders can be clicked and typed directly, or scrubbed horizontally by dragging their labels (`Shift + Drag` for fine precision).

### Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `V` | Switch to **Select / Move** tool |
| `T` | Switch to **Text** drag-to-draw tool |
| `H` / Hold `Space` + Drag | **Hand / Pan** canvas viewport |
| `Z` | Switch to **Zoom** tool (`Click` zooms in, `Alt + Click` zooms out) |
| `Shift + Click` / Marquee Drag | Multi-select layers touching or inside the drag rectangle |
| `Shift + Drag` (value labels) | Fine-precision horizontal scrubbing on numeric controls |
| `Mouse Wheel` (over stage) | Smooth zoom in / out |
| `0` | Reset zoom to fit artboard and center |
| `R` | Trigger **Fully Randomize** (respecting locks & preserving transform/padding/size) |
| `Ctrl / Cmd + S` | Open **Save Gradient** dialog |
| `Ctrl / Cmd + Z` / `Ctrl + Shift + Z` | Undo / Redo |
| `Ctrl / Cmd + D` | Duplicate selected layer(s) |
| `Arrow Keys` / `Shift + Arrow` | Nudge selected layer(s) (`1px` / `10px`) |
| `Delete` / `Backspace` | Remove selected layer(s) |
| `Escape` | Exit inline text editing (removing empty text boxes), reset tool to Select, or deselect |

---

## Architecture

```text
src/
├── components/
│   ├── inspector/       # Contextual background & shape/text panels (ShaderParamsFields, LayerTextPanel, etc.)
│   ├── modals/          # ExportModal, SaveProjectModal, BackupModal, ConfirmModal
│   ├── sidebar/         # LeftSidebar, LayersTab, PresetsTab, PalettesTab
│   ├── stage/           # ShaderStage, SelectionOverlay, MultiSelectionOverlay, QuickBar, CanvasContextMenu, RandomizeLockPopover
│   └── ui/              # Custom instrument controls (SliderField, StudioColorPicker, FontPicker, StudioSelect, StudioCheckbox, DraggableColorRamp)
├── data/                # 600+ categorized palettes (palettes, palettesExtra, palettesArchive) and curated stylePresets
├── db/                  # Dexie IndexedDB schema, migrations, and JSON backup/restore validation
├── engines/             # Paper Shaders descriptor builder, shapeGeometry, layer & refraction compositor, textRenderer, postFxPipeline, exportEngine
├── hooks/               # Horizontal wheel scrolling, pointer drag reordering, reduced motion, shortcuts
├── lib/                 # Defaults, RGBA/#RRGGBBAA colorMath, randomization engine, Figma snap guide calculator
├── sections/            # HeroView, StudioView, LibraryView
├── store/               # Zustand store with undo/redo history stack & active tool state
├── styles/              # Tailwind CSS v4 @theme tokens & centralized typography (Type.ts)
└── types/               # Strict TypeScript domain contracts
```

---

## Tech Stack

- **UI Framework:** React 19 + TypeScript (`strict`, `verbatimModuleSyntax`, `erasableSyntaxOnly`)
- **Styling & Icons:** Tailwind CSS v4 (`@tailwindcss/vite`) + `@phosphor-icons/react`
- **Shader Engine:** `@paper-design/shaders` & `@paper-design/shaders-react`
- **State & Storage:** Zustand + Dexie / `dexie-react-hooks` (IndexedDB)
- **Packaging & Tooling:** JSZip, Vite, Oxlint

---

<p align="center">
  Made by <a href="https://github.com/DherylC">Dheryl</a>
</p>
