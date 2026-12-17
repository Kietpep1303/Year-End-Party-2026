"use client";

import { cn } from "@/lib/utils";

export type SegmentedOption<T extends string> = {
  value: T;
  label: string;
};

type SegmentedControlProps<T extends string> = {
  value: T;
  onChange: (value: T) => void;
  options: SegmentedOption<T>[];
  // Names the group for screen readers (the visible label is usually beside it).
  label: string;
  disabled?: boolean;
  className?: string;
};

// One choice out of a few, all in sight: rounded tiles, the picked one lit. For two to six short options; a longer
// list is a FilterSelect. A row by default; pass a grid in className to wrap them.
export function SegmentedControl<T extends string>({ value, onChange, options, label, disabled, className }: SegmentedControlProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("inline-flex gap-1.5", className)}>
      {options.map((option) => {
        const checked = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={checked}
            disabled={disabled}
            onClick={() => !checked && onChange(option.value)}
            className={cn(
              "flex h-10 min-w-0 flex-1 items-center justify-center truncate rounded-lg bg-secondary px-3 text-sm font-medium text-muted-foreground transition-colors outline-none",
              "hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-50",
              checked && "bg-primary-subtle text-foreground inset-ring inset-ring-primary/45 hover:bg-primary-subtle hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
