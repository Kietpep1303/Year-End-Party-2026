"use client";

import { cn } from "@/lib/utils";

type ToggleSwitchProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  // Names the switch for screen readers (the visible label is beside it).
  label: string;
  disabled?: boolean;
};

// An on/off setting that applies at once: a round knob that slides right, the track lit blue when on.
export function ToggleSwitch({ checked, onChange, label, disabled }: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-7 w-13 shrink-0 rounded-full bg-secondary inset-ring inset-ring-input transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-35",
        checked && "bg-primary inset-ring-0",
      )}
    >
      <span className={cn("absolute top-1 left-1 size-5 rounded-full bg-dim transition-all motion-reduce:transition-none", checked && "left-7 bg-white")} />
    </button>
  );
}
