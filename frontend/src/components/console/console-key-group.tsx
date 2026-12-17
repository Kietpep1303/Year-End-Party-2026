import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { ConsoleLabel, consoleCard } from "./console-panel";

export type ConsoleGroupKey = {
  // A short word, big (IN, OUT), and the line under it.
  title: ReactNode;
  sub?: ReactNode;
  // An icon, set on a small tile left of the words.
  icon?: ReactNode;
  // What is on now (the header that is in): lit, and said to screen readers.
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
};

type ConsoleKeyGroupProps = {
  label: string;
  number?: ReactNode;
  // Stacked top to bottom, each an equal share of the card.
  keys: ConsoleGroupKey[];
  className?: string;
};

// A card of the console holding a few keys of one thing, one above the other: the header In and Out, the board In and Out.
// Fills its grid cell; the keys share its height.
export function ConsoleKeyGroup({ label, number, keys, className }: ConsoleKeyGroupProps) {
  return (
    <section role="group" aria-label={label} className={cn(consoleCard, "flex min-h-0 min-w-0 flex-col gap-3 p-4", className)}>
      <ConsoleLabel label={label} number={number} className="px-1" />
      <div className="grid min-h-0 flex-1 auto-rows-fr gap-2">
        {keys.map((key, index) => (
          <button
            key={index}
            type="button"
            aria-pressed={key.pressed}
            disabled={key.disabled}
            onClick={key.onClick}
            className={cn(
              "group flex min-h-0 min-w-0 items-center gap-4 rounded-lg bg-secondary px-4 text-left transition-[background-color,translate] outline-none select-none",
              "enabled:hover:bg-accent enabled:active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:*:opacity-40",
              "aria-pressed:bg-primary-subtle aria-pressed:inset-ring aria-pressed:inset-ring-primary/45 enabled:aria-pressed:hover:bg-primary-subtle",
            )}
          >
            {key.icon != null && (
              <span
                aria-hidden
                className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-foreground/5 text-muted-foreground group-aria-pressed:bg-primary/25 group-aria-pressed:text-info [&>svg]:size-6"
              >
                {key.icon}
              </span>
            )}
            {/* A line height of 1.4 or more: Vietnamese stacks its marks above the letters, and truncate would cut them. */}
            <span className="flex min-w-0 flex-col">
              <b className="truncate text-2xl leading-snug font-bold tracking-tight uppercase">{key.title}</b>
              {key.sub != null && <span className="truncate text-xs text-muted-foreground group-aria-pressed:text-foreground/75">{key.sub}</span>}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
