import { cn } from '../../lib/cn.ts';
import { MAX_COLORS_BY_MODE } from '../../lib/defaultConfig.ts';
import { useStudioStore } from '../../store/useStudioStore.ts';
import { STUDIO_COPY, TYPE_SCALE } from '../../styles/Type.ts';
import { DraggableColorRamp } from '../ui/DraggableColorRamp.tsx';
import { SectionLockButton } from '../ui/SectionLockButton.tsx';
import { StudioColorPicker } from '../ui/StudioColorPicker.tsx';
import { StudioSwitch } from '../ui/StudioSwitch.tsx';

export function ColorsPanel() {
  const engineMode = useStudioStore((s) => s.config.engineMode);
  const transparentBg = useStudioStore((s) => s.config.transparentBg);
  const colorBack = useStudioStore((s) => s.config.colorBack);
  const colors = useStudioStore((s) => s.config.colors);

  const updateConfig = useStudioStore((s) => s.updateConfig);
  const addColorStop = useStudioStore((s) => s.addColorStop);
  const removeColorStop = useStudioStore((s) => s.removeColorStop);
  const updateColorStop = useStudioStore((s) => s.updateColorStop);
  const toggleColorStopLock = useStudioStore((s) => s.toggleColorStopLock);
  const reorderColorStop = useStudioStore((s) => s.reorderColorStop);
  const reverseColors = useStudioStore((s) => s.reverseColors);
  const shiftColors = useStudioStore((s) => s.shiftColors);

  const maxColors = MAX_COLORS_BY_MODE[engineMode];

  return (
    <div className="space-y-5 p-3">
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <span className={TYPE_SCALE.sectionHeading}>
            {STUDIO_COPY.inspector.sections.transparentBg}
          </span>
          <div className="flex items-center gap-1.5">
            <SectionLockButton category="transparentBg" label="Transparent background" />
            <StudioSwitch
              checked={transparentBg}
              ariaLabel="Toggle transparent background"
              onChange={(next) =>
                updateConfig((prev) => ({
                  ...prev,
                  transparentBg: next,
                }))
              }
            />
          </div>
        </div>

        <div className={cn('space-y-1.5', transparentBg && 'opacity-45')}>
          <label htmlFor="backdrop-hex-input" className={TYPE_SCALE.label}>
            {STUDIO_COPY.inspector.sections.backdropColor}
          </label>
          <div className="flex items-center gap-2">
            <StudioColorPicker
              value={colorBack}
              disabled={transparentBg}
              ariaLabel="Pick backdrop color"
              onChange={(hex, record = true) =>
                updateConfig((prev) => ({ ...prev, colorBack: hex }), record)
              }
            />
            <input
              id="backdrop-hex-input"
              type="text"
              value={colorBack}
              disabled={transparentBg}
              onChange={(e) =>
                updateConfig((prev) => ({ ...prev, colorBack: e.target.value }), true)
              }
              className="h-7 flex-1 rounded-sm border border-border bg-surface px-2 font-mono text-xs text-ink focus:border-signal focus:outline-hidden disabled:cursor-not-allowed"
            />
          </div>
        </div>
      </section>

      <section className="space-y-2.5 border-t border-border pt-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <h2 className={TYPE_SCALE.sectionHeading}>
              {STUDIO_COPY.inspector.sections.colorRamp}
            </h2>
            <span className={TYPE_SCALE.monoReadout}>
              {colors.length}/{maxColors}
            </span>
          </div>
          <SectionLockButton category="colors" label="Color palette" />
        </div>

        <DraggableColorRamp
          colors={colors}
          maxColors={maxColors}
          onAdd={addColorStop}
          onRemove={removeColorStop}
          onUpdate={updateColorStop}
          onToggleLock={toggleColorStopLock}
          onReorder={reorderColorStop}
          onReverse={reverseColors}
          onShift={() => shiftColors(1)}
        />
      </section>
    </div>
  );
}
