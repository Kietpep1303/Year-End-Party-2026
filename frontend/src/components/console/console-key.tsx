import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

import { ConsoleLabel, consoleCard } from "./console-panel";

type ConsoleKeyProps = Omit<ComponentProps<"button">, "title"> & {
  label: string;
  number?: ReactNode;
  // The key's art, between the label and the title: an icon (set on a tile), or a swatch.
  art?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  // fire: the one red key, big. armed: waiting for a second press to confirm.
  tone?: "default" | "fire" | "armed";
  // The fire key while it is held.
  active?: boolean;
  // On (the header that is in, the prize on screen): pass it, and the key says so to screen readers too.
  pressed?: boolean;
};

// A big key of the console, a card: label on top, art, then a title and a line under it. Fills its grid cell.
export function ConsoleKey({ label, number, art, title, sub, tone = "default", active = false, pressed, className, ...props }: ConsoleKeyProps) {
  const fire = tone === "fire";
  const armed = tone === "armed";
  const icon = art != null && !fire;

  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cn(
        consoleCard,
        "relative flex min-h-0 min-w-0 flex-col items-start justify-end gap-1.5 overflow-hidden px-5 pt-12 pb-5 text-left transition-[background-color,box-shadow,translate] outline-none select-none",
        "enabled:hover:bg-accent enabled:active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:*:opacity-40",
        "aria-pressed:border-transparent aria-pressed:bg-primary-subtle aria-pressed:inset-ring aria-pressed:inset-ring-primary/45",
        fire && "touch-none border-destructive/45 bg-[radial-gradient(ellipse_90%_70%_at_50%_0%,rgb(242_90_90/0.22),transparent_70%)] enabled:hover:bg-[radial-gradient(ellipse_90%_70%_at_50%_0%,rgb(242_90_90/0.32),transparent_70%)]",
        fire && active && "border-transparent bg-[radial-gradient(ellipse_100%_80%_at_50%_0%,rgb(242_90_90/0.55),rgb(142_4_16/0.35)_80%)] shadow-[0_0_2.5rem_rgb(225_6_31/0.35)] inset-ring-2 inset-ring-destructive",
        armed && "border-transparent bg-destructive/15 inset-ring inset-ring-destructive/70",
        className,
      )}
      {...props}
    >
      <ConsoleLabel
        label={label}
        number={number}
        className={cn(
          "absolute inset-x-5 top-4",
          pressed && "[&>span:last-child]:bg-success-subtle [&>span:last-child]:text-success",
          (fire || armed) && "text-destructive [&>span:last-child]:bg-destructive/15 [&>span:last-child]:text-destructive",
        )}
      />
      {art != null && (
        <span
          className={cn(
            "mt-1 mb-auto flex w-full",
            // An icon sits on a small tile; a swatch keeps the key's width.
            icon && "has-[>svg]:w-auto has-[>svg]:rounded-lg has-[>svg]:bg-foreground/5 has-[>svg]:p-2.5 has-[>svg]:text-muted-foreground [&>svg]:size-7",
            icon && pressed && "has-[>svg]:bg-primary/25 has-[>svg]:text-info",
            icon && armed && "has-[>svg]:bg-destructive/20 has-[>svg]:text-destructive",
            fire && "brand-tile my-auto w-auto rounded-2xl p-6 text-white shadow-[0_0.75rem_2rem_rgb(212_10_28/0.35)] [&>svg]:size-16",
            fire && active && "[&>svg]:animate-pulse",
          )}
        >
          {art}
        </span>
      )}
      {/* A line height of 1.4 or more: Vietnamese stacks its marks above the letters (Ể, Ắ), and truncate would cut them. */}
      <span className={cn("block max-w-full truncate text-xl leading-snug font-semibold tracking-tight", fire && "text-5xl leading-normal font-bold tracking-tighter")}>
        {title}
      </span>
      {sub != null && (
        <span className={cn("block max-w-full truncate text-xs text-muted-foreground", pressed && "text-foreground/75", fire && "text-sm text-destructive/90")}>{sub}</span>
      )}
    </button>
  );
}
