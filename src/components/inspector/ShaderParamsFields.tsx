import type {
  DitheringShape,
  DitheringType,
  GlassDistortionShape,
  GlassGridShape,
  GrainGradientShape,
  LiquidMetalShape,
  WarpPattern,
} from '@paper-design/shaders';
import { TYPE_SCALE } from '../../styles/Type.ts';
import { RISO_FALLOFFS, type LayerShaderSurface, type RisoFalloff } from '../../types/studio.ts';
import { SliderField } from '../ui/SliderField.tsx';
import { StudioCheckbox } from '../ui/StudioCheckbox.tsx';
import { StudioSelect, type StudioSelectOption } from '../ui/StudioSelect.tsx';

export interface ShaderParamsFieldsProps {
  idPrefix: string;
  surface: LayerShaderSurface;
  onUpdate: (
    updater: (prev: LayerShaderSurface) => LayerShaderSurface,
    recordHistory?: boolean,
  ) => void;
  onPreview?: (updater: (prev: LayerShaderSurface) => LayerShaderSurface) => void;
  onPreviewEnd?: () => void;
}

const CONTOUR_SHAPE_OPTIONS: readonly StudioSelectOption<GrainGradientShape>[] = [
  { value: 'ripple', label: 'Ripple' },
  { value: 'wave', label: 'Wave' },
  { value: 'corners', label: 'Corners' },
  { value: 'dots', label: 'Dots' },
  { value: 'truchet', label: 'Truchet' },
  { value: 'blob', label: 'Blob' },
  { value: 'sphere', label: 'Sphere' },
];

const WARP_SHAPE_OPTIONS: readonly StudioSelectOption<WarpPattern>[] = [
  { value: 'edge', label: 'Split edge' },
  { value: 'checks', label: 'Checks' },
  { value: 'stripes', label: 'Stripes' },
];

const DITHER_SHAPE_OPTIONS: readonly StudioSelectOption<DitheringShape>[] = [
  { value: 'sphere', label: 'Sphere' },
  { value: 'ripple', label: 'Ripple' },
  { value: 'wave', label: 'Wave' },
  { value: 'swirl', label: 'Swirl' },
  { value: 'warp', label: 'Warp' },
  { value: 'simplex', label: 'Simplex' },
  { value: 'dots', label: 'Dots' },
];

const DITHER_TYPE_OPTIONS: readonly StudioSelectOption<DitheringType>[] = [
  { value: 'random', label: 'Random' },
  { value: '2x2', label: '2×2 Bayer' },
  { value: '4x4', label: '4×4 Bayer' },
  { value: '8x8', label: '8×8 Bayer' },
];

const LIQUID_SHAPE_OPTIONS: readonly StudioSelectOption<LiquidMetalShape>[] = [
  { value: 'none', label: 'Full field' },
  { value: 'circle', label: 'Orb' },
  { value: 'daisy', label: 'Daisy' },
  { value: 'diamond', label: 'Diamond' },
  { value: 'metaballs', label: 'Metaballs' },
];

const FLUTED_SHAPE_OPTIONS: readonly StudioSelectOption<GlassGridShape>[] = [
  { value: 'lines', label: 'Fluted lines' },
  { value: 'linesIrregular', label: 'Irregular ribs' },
  { value: 'wave', label: 'Wave ribs' },
  { value: 'zigzag', label: 'Zigzag' },
  { value: 'pattern', label: 'Woven pattern' },
];

const FLUTED_DISTORTION_OPTIONS: readonly StudioSelectOption<GlassDistortionShape>[] = [
  { value: 'prism', label: 'Prism' },
  { value: 'lens', label: 'Lens' },
  { value: 'contour', label: 'Contour' },
  { value: 'cascade', label: 'Cascade' },
  { value: 'flat', label: 'Flat' },
];

const FALLOFF_OPTIONS: readonly StudioSelectOption<RisoFalloff>[] = RISO_FALLOFFS.map((f) => ({
  value: f,
  label: f === 'none' ? 'None' : f === 'radial' ? 'Radial' : 'Linear',
}));

export function ShaderParamsFields({
  idPrefix,
  surface,
  onUpdate,
  onPreview,
  onPreviewEnd,
}: ShaderParamsFieldsProps) {
  switch (surface.engineMode) {
    case 'contour':
      return (
        <div className="space-y-3">
          <div className="space-y-1">
            <span className={TYPE_SCALE.label}>Contour form</span>
            <StudioSelect
              ariaLabel="Contour form"
              value={surface.contour.shape}
              options={CONTOUR_SHAPE_OPTIONS}
              onOptionHover={(shape) =>
                onPreview?.((s) => ({ ...s, contour: { ...s.contour, shape } }))
              }
              onOptionLeave={onPreviewEnd}
              onChange={(shape) => {
                onPreviewEnd?.();
                onUpdate((s) => ({ ...s, contour: { ...s.contour, shape } }));
              }}
            />
          </div>
          <SliderField
            id={`${idPrefix}-c-soft`}
            label="Softness"
            value={surface.contour.softness}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.65}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, contour: { ...s.contour, softness: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-c-int`}
            label="Distortion"
            value={surface.contour.intensity}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.52}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, contour: { ...s.contour, intensity: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-c-noise`}
            label="Shader grain"
            value={surface.contour.noise}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.36}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, contour: { ...s.contour, noise: v } }), rec)
            }
          />
        </div>
      );

    case 'warp':
      return (
        <div className="space-y-3">
          <div className="space-y-1">
            <span className={TYPE_SCALE.label}>Base pattern</span>
            <StudioSelect
              ariaLabel="Warp base pattern"
              value={surface.warp.shape}
              options={WARP_SHAPE_OPTIONS}
              onOptionHover={(shape) =>
                onPreview?.((s) => ({ ...s, warp: { ...s.warp, shape } }))
              }
              onOptionLeave={onPreviewEnd}
              onChange={(shape) => {
                onPreviewEnd?.();
                onUpdate((s) => ({ ...s, warp: { ...s.warp, shape } }));
              }}
            />
          </div>
          <SliderField
            id={`${idPrefix}-w-prop`}
            label="Proportion"
            value={surface.warp.proportion}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.48}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, warp: { ...s.warp, proportion: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-w-soft`}
            label="Softness"
            value={surface.warp.softness}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.85}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, warp: { ...s.warp, softness: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-w-scale`}
            label="Pattern scale"
            value={surface.warp.shapeScale}
            min={0.05}
            max={2}
            step={0.01}
            defaultValue={0.55}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, warp: { ...s.warp, shapeScale: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-w-dist`}
            label="Distortion"
            value={surface.warp.distortion}
            min={0}
            max={2}
            step={0.01}
            defaultValue={0.28}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, warp: { ...s.warp, distortion: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-w-swirl`}
            label="Swirl"
            value={surface.warp.swirl}
            min={0}
            max={2}
            step={0.01}
            defaultValue={0.72}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, warp: { ...s.warp, swirl: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-w-iter`}
            label="Swirl passes"
            value={surface.warp.swirlIterations}
            min={1}
            max={20}
            step={1}
            precision={0}
            defaultValue={8}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, warp: { ...s.warp, swirlIterations: v } }), rec)
            }
          />
        </div>
      );

    case 'mesh':
      return (
        <div className="space-y-3">
          <SliderField
            id={`${idPrefix}-m-dist`}
            label="Distortion"
            value={surface.mesh.distortion}
            min={0}
            max={1.5}
            step={0.01}
            defaultValue={0.75}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, mesh: { ...s.mesh, distortion: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-m-swirl`}
            label="Swirl"
            value={surface.mesh.swirl}
            min={0}
            max={1.5}
            step={0.01}
            defaultValue={0.25}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, mesh: { ...s.mesh, swirl: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-m-mixer`}
            label="Grain mixer"
            value={surface.mesh.grainMixer}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.22}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, mesh: { ...s.mesh, grainMixer: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-m-overlay`}
            label="Grain overlay"
            value={surface.mesh.grainOverlay}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.25}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, mesh: { ...s.mesh, grainOverlay: v } }), rec)
            }
          />
        </div>
      );

    case 'risograph':
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <span className={TYPE_SCALE.label}>Field shape</span>
              <StudioSelect
                ariaLabel="Dither shape"
                value={surface.risograph.shape}
                options={DITHER_SHAPE_OPTIONS}
                onOptionHover={(shape) =>
                  onPreview?.((s) => ({ ...s, risograph: { ...s.risograph, shape } }))
                }
                onOptionLeave={onPreviewEnd}
                onChange={(shape) => {
                  onPreviewEnd?.();
                  onUpdate((s) => ({ ...s, risograph: { ...s.risograph, shape } }));
                }}
              />
            </div>
            <div className="space-y-1">
              <span className={TYPE_SCALE.label}>Matrix</span>
              <StudioSelect
                ariaLabel="Dither matrix"
                value={surface.risograph.type}
                options={DITHER_TYPE_OPTIONS}
                onOptionHover={(type) =>
                  onPreview?.((s) => ({ ...s, risograph: { ...s.risograph, type } }))
                }
                onOptionLeave={onPreviewEnd}
                onChange={(type) => {
                  onPreviewEnd?.();
                  onUpdate((s) => ({ ...s, risograph: { ...s.risograph, type } }));
                }}
              />
            </div>
          </div>
          <SliderField
            id={`${idPrefix}-r-dot`}
            label="Stipple size"
            value={surface.risograph.dotSize}
            min={1}
            max={12}
            step={0.5}
            precision={1}
            unit="px"
            defaultValue={3}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, risograph: { ...s.risograph, dotSize: v } }), rec)
            }
          />
          <div
            onMouseEnter={() =>
              onPreview?.((s) => ({
                ...s,
                risograph: { ...s.risograph, multiColor: !s.risograph.multiColor },
              }))
            }
            onMouseLeave={() => onPreviewEnd?.()}
          >
            <StudioCheckbox
              label="Multi-color ink blend"
              checked={surface.risograph.multiColor}
              onChange={(checked) => {
                onPreviewEnd?.();
                onUpdate((s) => ({ ...s, risograph: { ...s.risograph, multiColor: checked } }));
              }}
            />
          </div>
          <div className="space-y-1">
            <span className={TYPE_SCALE.label}>Density falloff</span>
            <StudioSelect
              ariaLabel="Density falloff"
              value={surface.risograph.falloff}
              options={FALLOFF_OPTIONS}
              onOptionHover={(falloff) =>
                onPreview?.((s) => ({ ...s, risograph: { ...s.risograph, falloff } }))
              }
              onOptionLeave={onPreviewEnd}
              onChange={(falloff) => {
                onPreviewEnd?.();
                onUpdate((s) => ({ ...s, risograph: { ...s.risograph, falloff } }));
              }}
            />
          </div>
          {surface.risograph.falloff !== 'none' && (
            <SliderField
              id={`${idPrefix}-r-falloff`}
              label="Falloff strength"
              value={surface.risograph.falloffStrength}
              min={0}
              max={1}
              step={0.01}
              defaultValue={0.65}
              onChange={(v, rec) =>
                onUpdate(
                  (s) => ({ ...s, risograph: { ...s.risograph, falloffStrength: v } }),
                  rec,
                )
              }
            />
          )}
        </div>
      );

    case 'liquid': {
      const glassVariant = surface.liquid.plainGlass
        ? 'plain'
        : surface.liquid.transparentGlass
          ? 'chromatic'
          : 'metallic';

      return (
        <div className="space-y-3">
          <div className="space-y-1">
            <span className={TYPE_SCALE.label}>Glass finish</span>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'metallic', label: 'Metallic' },
                  { id: 'chromatic', label: 'Chromatic' },
                  { id: 'plain', label: 'Plain' },
                ] as const
              ).map((opt) => {
                const active = glassVariant === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onMouseEnter={() =>
                      onPreview?.((s) => ({
                        ...s,
                        liquid: {
                          ...s.liquid,
                          plainGlass: opt.id === 'plain',
                          transparentGlass: opt.id !== 'metallic',
                        },
                      }))
                    }
                    onMouseLeave={() => onPreviewEnd?.()}
                    onClick={() => {
                      onPreviewEnd?.();
                      onUpdate((s) => ({
                        ...s,
                        liquid: {
                          ...s.liquid,
                          plainGlass: opt.id === 'plain',
                          transparentGlass: opt.id !== 'metallic',
                        },
                      }));
                    }}
                    className={
                      active
                        ? 'h-7 rounded-sm border border-signal bg-signal/15 text-[11px] font-medium text-ink cursor-pointer'
                        : 'h-7 rounded-sm border border-border bg-surface/60 text-[11px] text-ink-muted hover:text-ink cursor-pointer'
                    }
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {(surface.liquid.transparentGlass || surface.liquid.plainGlass) && (
            <>
              <SliderField
                id={`${idPrefix}-l-refract`}
                label="Glass refraction"
                value={surface.liquid.refraction}
                min={0}
                max={1}
                step={0.01}
                defaultValue={0.35}
                onChange={(v, rec) =>
                  onUpdate((s) => ({ ...s, liquid: { ...s.liquid, refraction: v } }), rec)
                }
              />
              <SliderField
                id={`${idPrefix}-l-blur`}
                label="Backdrop blur"
                value={surface.liquid.backdropBlur}
                min={0}
                max={40}
                step={0.5}
                precision={1}
                unit="px"
                defaultValue={0}
                onChange={(v, rec) =>
                  onUpdate((s) => ({ ...s, liquid: { ...s.liquid, backdropBlur: v } }), rec)
                }
              />
            </>
          )}

          {!surface.liquid.plainGlass && (
            <>
              <div className="space-y-1">
                <span className={TYPE_SCALE.label}>Glass mask</span>
                <StudioSelect
                  ariaLabel="Liquid glass shape"
                  value={surface.liquid.shape}
                  options={LIQUID_SHAPE_OPTIONS}
                  onOptionHover={(shape) =>
                    onPreview?.((s) => ({ ...s, liquid: { ...s.liquid, shape } }))
                  }
                  onOptionLeave={onPreviewEnd}
                  onChange={(shape) => {
                    onPreviewEnd?.();
                    onUpdate((s) => ({ ...s, liquid: { ...s.liquid, shape } }));
                  }}
                />
              </div>
              <SliderField
                id={`${idPrefix}-l-rep`}
                label="Stripe density"
                value={surface.liquid.repetition}
                min={0.5}
                max={10}
                step={0.1}
                defaultValue={2.2}
                onChange={(v, rec) =>
                  onUpdate((s) => ({ ...s, liquid: { ...s.liquid, repetition: v } }), rec)
                }
              />
              <SliderField
                id={`${idPrefix}-l-dist`}
                label="Fluid distortion"
                value={surface.liquid.distortion}
                min={0}
                max={1}
                step={0.01}
                defaultValue={0.14}
                onChange={(v, rec) =>
                  onUpdate((s) => ({ ...s, liquid: { ...s.liquid, distortion: v } }), rec)
                }
              />
            </>
          )}

          <SliderField
            id={`${idPrefix}-l-soft`}
            label={surface.liquid.plainGlass ? 'Frost tint' : 'Softness'}
            value={surface.liquid.softness}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.25}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, liquid: { ...s.liquid, softness: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-l-cont`}
            label={surface.liquid.plainGlass ? 'Rim bevel' : 'Edge contour'}
            value={surface.liquid.contour}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.4}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, liquid: { ...s.liquid, contour: v } }), rec)
            }
          />
          <div className="grid grid-cols-2 gap-2.5">
            <SliderField
              id={`${idPrefix}-l-red`}
              label="Red shift"
              value={surface.liquid.shiftRed}
              min={-1}
              max={1}
              step={0.02}
              defaultValue={0.35}
              onChange={(v, rec) =>
                onUpdate((s) => ({ ...s, liquid: { ...s.liquid, shiftRed: v } }), rec)
              }
            />
            <SliderField
              id={`${idPrefix}-l-blue`}
              label="Blue shift"
              value={surface.liquid.shiftBlue}
              min={-1}
              max={1}
              step={0.02}
              defaultValue={0.35}
              onChange={(v, rec) =>
                onUpdate((s) => ({ ...s, liquid: { ...s.liquid, shiftBlue: v } }), rec)
              }
            />
          </div>
          <SliderField
            id={`${idPrefix}-l-ang`}
            label={surface.liquid.plainGlass ? 'Specular angle' : 'Flow angle'}
            value={surface.liquid.angle}
            min={0}
            max={360}
            step={1}
            precision={0}
            unit="°"
            defaultValue={70}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, liquid: { ...s.liquid, angle: v } }), rec)
            }
          />
        </div>
      );
    }

    case 'smoke':
      return (
        <div className="space-y-3">
          <SliderField
            id={`${idPrefix}-sm-rad`}
            label="Ring radius"
            value={surface.smoke.radius}
            min={0.05}
            max={1}
            step={0.01}
            defaultValue={0.38}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, smoke: { ...s.smoke, radius: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-sm-thk`}
            label="Thickness"
            value={surface.smoke.thickness}
            min={0.02}
            max={1}
            step={0.01}
            defaultValue={0.65}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, smoke: { ...s.smoke, thickness: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-sm-in`}
            label="Inner core"
            value={surface.smoke.innerShape}
            min={0}
            max={2}
            step={0.01}
            defaultValue={0.72}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, smoke: { ...s.smoke, innerShape: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-sm-ns`}
            label="Turbulence scale"
            value={surface.smoke.noiseScale}
            min={0.5}
            max={5}
            step={0.1}
            defaultValue={2.4}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, smoke: { ...s.smoke, noiseScale: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-sm-ni`}
            label="Smoke octaves"
            value={surface.smoke.noiseIterations}
            min={1}
            max={8}
            step={1}
            precision={0}
            defaultValue={6}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, smoke: { ...s.smoke, noiseIterations: v } }), rec)
            }
          />
        </div>
      );

    case 'swirl':
      return (
        <div className="space-y-3">
          <SliderField
            id={`${idPrefix}-sw-bands`}
            label="Band count"
            value={surface.swirl.bandCount}
            min={0}
            max={15}
            step={1}
            precision={0}
            defaultValue={4}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, swirl: { ...s.swirl, bandCount: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-sw-twist`}
            label="Twist power"
            value={surface.swirl.twist}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.28}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, swirl: { ...s.swirl, twist: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-sw-center`}
            label="Center offset"
            value={surface.swirl.center}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.2}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, swirl: { ...s.swirl, center: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-sw-prop`}
            label="Proportion"
            value={surface.swirl.proportion}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.5}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, swirl: { ...s.swirl, proportion: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-sw-soft`}
            label="Softness"
            value={surface.swirl.softness}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.45}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, swirl: { ...s.swirl, softness: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-sw-noise`}
            label="Noise"
            value={surface.swirl.noise}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.2}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, swirl: { ...s.swirl, noise: v } }), rec)
            }
          />
        </div>
      );

    case 'neuro':
      return (
        <div className="space-y-3">
          <SliderField
            id={`${idPrefix}-ne-bright`}
            label="Node luminosity"
            value={surface.neuro.brightness}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.12}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, neuro: { ...s.neuro, brightness: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-ne-cont`}
            label="Filament contrast"
            value={surface.neuro.contrast}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.35}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, neuro: { ...s.neuro, contrast: v } }), rec)
            }
          />
        </div>
      );

    case 'fluted':
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <span className={TYPE_SCALE.label}>Rib pattern</span>
              <StudioSelect
                ariaLabel="Rib pattern"
                value={surface.fluted.shape}
                options={FLUTED_SHAPE_OPTIONS}
                onOptionHover={(shape) =>
                  onPreview?.((s) => ({ ...s, fluted: { ...s.fluted, shape } }))
                }
                onOptionLeave={onPreviewEnd}
                onChange={(shape) => {
                  onPreviewEnd?.();
                  onUpdate((s) => ({ ...s, fluted: { ...s.fluted, shape } }));
                }}
              />
            </div>
            <div className="space-y-1">
              <span className={TYPE_SCALE.label}>Optic profile</span>
              <StudioSelect
                ariaLabel="Optic profile"
                value={surface.fluted.distortionShape}
                options={FLUTED_DISTORTION_OPTIONS}
                onOptionHover={(distortionShape) =>
                  onPreview?.((s) => ({ ...s, fluted: { ...s.fluted, distortionShape } }))
                }
                onOptionLeave={onPreviewEnd}
                onChange={(distortionShape) => {
                  onPreviewEnd?.();
                  onUpdate((s) => ({ ...s, fluted: { ...s.fluted, distortionShape } }));
                }}
              />
            </div>
          </div>
          <SliderField
            id={`${idPrefix}-fl-size`}
            label="Rib density"
            value={surface.fluted.size}
            min={0.05}
            max={1}
            step={0.01}
            defaultValue={0.45}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, fluted: { ...s.fluted, size: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-fl-angle`}
            label="Rib angle"
            value={surface.fluted.angle}
            min={-180}
            max={180}
            step={1}
            precision={0}
            unit="°"
            defaultValue={0}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, fluted: { ...s.fluted, angle: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-fl-dist`}
            label="Refraction distortion"
            value={surface.fluted.distortion}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.55}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, fluted: { ...s.fluted, distortion: v } }), rec)
            }
          />
          <div className="grid grid-cols-2 gap-2.5">
            <SliderField
              id={`${idPrefix}-fl-shift`}
              label="Shift"
              value={surface.fluted.shift}
              min={-1}
              max={1}
              step={0.02}
              defaultValue={0}
              onChange={(v, rec) =>
                onUpdate((s) => ({ ...s, fluted: { ...s.fluted, shift: v } }), rec)
              }
            />
            <SliderField
              id={`${idPrefix}-fl-blur`}
              label="Blur"
              value={surface.fluted.blur}
              min={0}
              max={1}
              step={0.01}
              defaultValue={0.12}
              onChange={(v, rec) =>
                onUpdate((s) => ({ ...s, fluted: { ...s.fluted, blur: v } }), rec)
              }
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <SliderField
              id={`${idPrefix}-fl-shadows`}
              label="Shadows"
              value={surface.fluted.shadows}
              min={0}
              max={1}
              step={0.01}
              defaultValue={0.25}
              onChange={(v, rec) =>
                onUpdate((s) => ({ ...s, fluted: { ...s.fluted, shadows: v } }), rec)
              }
            />
            <SliderField
              id={`${idPrefix}-fl-hi`}
              label="Highlights"
              value={surface.fluted.highlights}
              min={0}
              max={1}
              step={0.01}
              defaultValue={0.15}
              onChange={(v, rec) =>
                onUpdate((s) => ({ ...s, fluted: { ...s.fluted, highlights: v } }), rec)
              }
            />
          </div>
          <SliderField
            id={`${idPrefix}-fl-edges`}
            label="Edge softness"
            value={surface.fluted.edges}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.25}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, fluted: { ...s.fluted, edges: v } }), rec)
            }
          />
        </div>
      );

    case 'water':
      return (
        <div className="space-y-3">
          <SliderField
            id={`${idPrefix}-wt-size`}
            label="Ripple scale"
            value={surface.water.size}
            min={0.1}
            max={3}
            step={0.05}
            defaultValue={0.85}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, water: { ...s.water, size: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-wt-caustic`}
            label="Caustic refraction"
            value={surface.water.caustic}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.32}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, water: { ...s.water, caustic: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-wt-waves`}
            label="Surface waves"
            value={surface.water.waves}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.35}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, water: { ...s.water, waves: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-wt-layer`}
            label="Caustic layering"
            value={surface.water.layering}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.5}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, water: { ...s.water, layering: v } }), rec)
            }
          />
          <div className="grid grid-cols-2 gap-2.5">
            <SliderField
              id={`${idPrefix}-wt-hi`}
              label="Highlights"
              value={surface.water.highlights}
              min={0}
              max={1}
              step={0.01}
              defaultValue={0.3}
              onChange={(v, rec) =>
                onUpdate((s) => ({ ...s, water: { ...s.water, highlights: v } }), rec)
              }
            />
            <SliderField
              id={`${idPrefix}-wt-ed`}
              label="Edges"
              value={surface.water.edges}
              min={0}
              max={1}
              step={0.01}
              defaultValue={0.65}
              onChange={(v, rec) =>
                onUpdate((s) => ({ ...s, water: { ...s.water, edges: v } }), rec)
              }
            />
          </div>
        </div>
      );

    case 'lens':
      return (
        <div className="space-y-3">
          <SliderField
            id={`${idPrefix}-ln-spread`}
            label="Chromatic spread"
            value={surface.lens.spread}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.55}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, lens: { ...s.lens, spread: v } }), rec)
            }
          />
          <SliderField
            id={`${idPrefix}-ln-disp`}
            label="Color dispersion"
            value={surface.lens.dispersion}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.9}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, lens: { ...s.lens, dispersion: v } }), rec)
            }
          />
          <div className="grid grid-cols-2 gap-2.5">
            <SliderField
              id={`${idPrefix}-ln-bulge`}
              label="Lens bulge"
              value={surface.lens.lensBulge}
              min={-1}
              max={1}
              step={0.02}
              defaultValue={0.35}
              onChange={(v, rec) =>
                onUpdate((s) => ({ ...s, lens: { ...s.lens, lensBulge: v } }), rec)
              }
            />
            <SliderField
              id={`${idPrefix}-ln-circle`}
              label="Circle squeeze"
              value={surface.lens.lensCircle}
              min={0}
              max={1}
              step={0.02}
              defaultValue={0}
              onChange={(v, rec) =>
                onUpdate((s) => ({ ...s, lens: { ...s.lens, lensCircle: v } }), rec)
              }
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <SliderField
              id={`${idPrefix}-ln-swirl`}
              label="Vortex swirl"
              value={surface.lens.swirl}
              min={-1}
              max={1}
              step={0.02}
              defaultValue={0.25}
              onChange={(v, rec) =>
                onUpdate((s) => ({ ...s, lens: { ...s.lens, swirl: v } }), rec)
              }
            />
            <SliderField
              id={`${idPrefix}-ln-persp`}
              label="Radial burst"
              value={surface.lens.perspective}
              min={0}
              max={1}
              step={0.02}
              defaultValue={0.35}
              onChange={(v, rec) =>
                onUpdate((s) => ({ ...s, lens: { ...s.lens, perspective: v } }), rec)
              }
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <SliderField
              id={`${idPrefix}-ln-count`}
              label="Layer samples"
              value={surface.lens.count}
              min={2}
              max={50}
              step={1}
              precision={0}
              defaultValue={24}
              onChange={(v, rec) =>
                onUpdate((s) => ({ ...s, lens: { ...s.lens, count: v } }), rec)
              }
            />
            <SliderField
              id={`${idPrefix}-ln-angle`}
              label="Spread angle"
              value={surface.lens.angle}
              min={-180}
              max={180}
              step={1}
              precision={0}
              unit="°"
              defaultValue={0}
              onChange={(v, rec) =>
                onUpdate((s) => ({ ...s, lens: { ...s.lens, angle: v } }), rec)
              }
            />
          </div>
          <SliderField
            id={`${idPrefix}-ln-dcolor`}
            label="Hue rotation"
            value={surface.lens.dispersionColor}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.6}
            onChange={(v, rec) =>
              onUpdate((s) => ({ ...s, lens: { ...s.lens, dispersionColor: v } }), rec)
            }
          />
          <div className="grid grid-cols-2 gap-2.5">
            <SliderField
              id={`${idPrefix}-ln-fc`}
              label="Center focus"
              value={surface.lens.focusCenter}
              min={0}
              max={1}
              step={0.02}
              defaultValue={0.55}
              onChange={(v, rec) =>
                onUpdate((s) => ({ ...s, lens: { ...s.lens, focusCenter: v } }), rec)
              }
            />
            <SliderField
              id={`${idPrefix}-ln-fe`}
              label="Edge focus"
              value={surface.lens.focusEdges}
              min={0}
              max={1}
              step={0.02}
              defaultValue={0.65}
              onChange={(v, rec) =>
                onUpdate((s) => ({ ...s, lens: { ...s.lens, focusEdges: v } }), rec)
              }
            />
          </div>
        </div>
      );
  }
}
