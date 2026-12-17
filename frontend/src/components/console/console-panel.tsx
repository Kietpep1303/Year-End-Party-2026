import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

// The console's cards in a grid, a gap between them.
export function ConsoleGrid({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("grid min-h-0 gap-3", className)} {...props} />;
}

// What every card of the console is: rounded, lined, lifted off the ground.
export const consoleCard = "rounded-xl border bg-card shadow-card";

type ConsoleLabelProps = {
  label: string;
  // Right of the label, in a small pill: the card's number, or a short state.
  number?: ReactNode;
  className?: string;
};

// The "LABEL ··· 01" line at the top of a card or a key.
export function ConsoleLabel({ label, number, className }: ConsoleLabelProps) {
  return (
    <div className={cn("flex items-center justify-between gap-3 text-xs font-medium tracking-wider whitespace-nowrap text-dim uppercase", className)}>
      <span className="truncate">{label}</span>
      {number != null && <span className="shrink-0 rounded-full bg-foreground/6 px-2 py-0.5 font-semibold tracking-wide text-muted-foreground tabular-nums">{number}</span>}
    </div>
  );
}

type ConsoleCellProps = Omit<ComponentProps<"section">, "title"> &
  ConsoleLabelProps & {
    title?: ReactNode;
  };

// A card of the console: its label, its title, then what it holds, in a column. It never grows past its grid cell: what
// may run long (a list, a table) scrolls inside it.
export function ConsoleCell({ label, number, title, className, children, ...props }: ConsoleCellProps) {
  return (
    <section className={cn(consoleCard, "flex min-h-0 min-w-0 flex-col gap-3 overflow-hidden px-5 pt-4 pb-5", className)} {...props}>
      <ConsoleLabel label={label} number={number} />
      {title != null && <h2 className="shrink-0 text-xl leading-snug font-semibold tracking-tight">{title}</h2>}
      {children}
    </section>
  );
}

type ConsoleNoteProps = ComponentProps<"p"> & {
  tone?: "default" | "success" | "warning";
};

// A short line by a control: a hint, or how a save went.
export function ConsoleNote({ tone = "default", className, ...props }: ConsoleNoteProps) {
  return (
    <p
      className={cn("min-w-0 text-xs leading-relaxed text-dim", tone === "success" && "text-success", tone === "warning" && "text-warning", className)}
      {...props}
    />
  );
}

// A setting on one line: its name left, its control right.
export function ConsoleRow({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-h-0 items-center justify-between gap-4", className)}>
      <span className="min-w-0 truncate text-sm text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}

type ConsoleStatusProps = ConsoleLabelProps & {
  // The big number, and the few words after it.
  value: ReactNode;
  caption: ReactNode;
  rows: { label: string; value: ReactNode }[];
};

// A card that says how things stand: its label, a big number with a caption, then a few label · value lines. Read aloud
// when it changes.
export function ConsoleStatus({ label, number, value, caption, rows, className }: ConsoleStatusProps) {
  return (
    <div role="status" aria-live="polite" className={cn(consoleCard, "relative flex min-h-0 min-w-0 flex-col justify-end gap-2 overflow-hidden px-5 pt-12 pb-5", className)}>
      <ConsoleLabel label={label} number={number} className="absolute inset-x-5 top-4 [&>span:last-child]:bg-success-subtle [&>span:last-child]:text-success" />
      <p className="flex min-w-0 items-baseline gap-3 text-6xl leading-none font-bold tracking-tighter tabular-nums">
        {value}
        <small className="truncate text-sm font-medium tracking-normal text-muted-foreground">{caption}</small>
      </p>
      <dl className="flex flex-col gap-1 text-xs">
        {rows.map((row) => (
          <div key={row.label} className="flex min-w-0 gap-2">
            <dt className="shrink-0 text-dim">{row.label}</dt>
            <dd className="truncate font-medium text-foreground">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
