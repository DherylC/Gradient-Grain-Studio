import { Check } from '@phosphor-icons/react';
import { cn } from '../../lib/cn.ts';

export interface StudioCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  ariaLabel?: string;
  disabled?: boolean;
  variant?: 'default' | 'overlay';
}

export function StudioCheckbox({
  checked,
  onChange,
  label,
  ariaLabel,
  disabled = false,
  variant = 'default',
}: StudioCheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel ?? label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        if (!disabled) onChange(!checked);
      }}
      className={cn(
        'inline-flex items-center gap-2 text-left text-xs transition-colors select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal disabled:cursor-not-allowed disabled:opacity-45',
        label ? 'w-full justify-between' : '',
      )}
    >
      {label && <span className="text-ink-muted">{label}</span>}
      <span
        className={cn(
          'inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-xs border transition-colors',
          checked
            ? 'border-signal bg-signal text-ink'
            : variant === 'overlay'
              ? 'border-white/75 bg-black/25 shadow-[0_1px_4px_rgba(0,0,0,0.65)] backdrop-blur-[2px] hover:border-white hover:bg-black/40'
              : 'border-border-strong bg-surface hover:border-ink-subtle',
        )}
      >
        {checked && <Check size={10} weight="bold" aria-hidden="true" />}
      </span>
    </button>
  );
}
