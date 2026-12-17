"use client";

import { MinusIcon, PlusIcon } from "lucide-react";

import { useT } from "@/lib/i18n/use-t";
import { cn } from "@/lib/utils";

type StepperProps = {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  // Small, after the number ("/s", "%").
  unit?: string;
  // Names the control for screen readers (the visible label is beside it).
  label: string;
  disabled?: boolean;
  className?: string;
};

// A number set with − and + (never past min or max), for a setting with a short range.
export function Stepper({ value, onChange, min, max, step = 1, unit, label, disabled, className }: StepperProps) {
  const t = useT();
  const set = (next: number) => onChange(Math.min(max, Math.max(min, next)));
  const button = "flex size-11 items-center justify-center text-foreground transition-colors outline-none enabled:hover:bg-accent focus-visible:bg-accent disabled:opacity-35";

  return (
    <div role="group" aria-label={label} className={cn("flex shrink-0 overflow-hidden rounded-lg bg-secondary", className)}>
      <button type="button" className={button} disabled={disabled || value <= min} aria-label={t("ui.decrease", { label })} onClick={() => set(value - step)}>
        <MinusIcon className="size-4" />
      </button>
      <output aria-live="polite" className="flex min-w-24 items-baseline justify-center gap-1 text-2xl leading-11 font-semibold tabular-nums">
        {value}
        {unit && <small className="text-2xs font-medium text-dim">{unit}</small>}
      </output>
      <button type="button" className={button} disabled={disabled || value >= max} aria-label={t("ui.increase", { label })} onClick={() => set(value + step)}>
        <PlusIcon className="size-4" />
      </button>
    </div>
  );
}
