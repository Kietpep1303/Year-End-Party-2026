import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

// Standard toolbar row above a paginated table: holds the SearchBar, filters and actions.
export function FilterBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "flex shrink-0 flex-wrap items-center gap-3 rounded-xl border bg-card p-3.5 shadow-xs",
        className
      )}
    >
      {children}
    </div>
  );
}
