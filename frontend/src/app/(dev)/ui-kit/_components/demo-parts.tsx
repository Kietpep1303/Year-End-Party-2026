import type { ReactNode } from "react";

// A labelled row of variants inside a demo.
export function Row({
  label,
  children,
}: {
  label?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      {label && (
        <span className="font-mono text-xs text-muted-foreground">{label}</span>
      )}
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}

// Titled panel holding one group of examples.
export function Panel({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-xl border bg-card p-6 shadow-xs">
      {title && <h3 className="text-sm font-semibold">{title}</h3>}
      {children}
    </div>
  );
}
