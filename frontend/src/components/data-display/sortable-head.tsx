"use client";

import type * as React from "react";
import { ChevronDownIcon, ChevronsUpDownIcon, ChevronUpIcon } from "lucide-react";

import { TableHead } from "@/components/ui/table";
import { TruncatedText } from "@/components/data-display/hint";
import { cn } from "@/lib/utils";

type SortableHeadProps<T extends string> = {
  column: T;
  label: string;
  sortBy: T;
  sortOrder: "asc" | "desc";
  onSortChange: (column: T) => void;
  className?: string;
  // Pointer-down handler for the column's resize handle; omit for a fixed-width column.
  onResizeStart?: (event: React.PointerEvent) => void;
};

// A clickable table header that drives sort state. Shows the direction on the active column.
export function SortableHead<T extends string>({
  column,
  label,
  sortBy,
  sortOrder,
  onSortChange,
  className,
  onResizeStart,
}: SortableHeadProps<T>) {
  const active = sortBy === column;
  const Icon = !active ? ChevronsUpDownIcon : sortOrder === "asc" ? ChevronUpIcon : ChevronDownIcon;

  return (
    <TableHead
      className={cn("relative overflow-hidden", className)}
      aria-sort={!active ? "none" : sortOrder === "asc" ? "ascending" : "descending"}
    >
      <button
        type="button"
        onClick={() => onSortChange(column)}
        className={cn(
          "-mx-1 flex h-7 w-full items-center gap-1 rounded px-1 text-left text-xs font-semibold tracking-[0.06em] whitespace-nowrap uppercase transition-colors select-none hover:bg-muted hover:text-foreground",
          active && "text-foreground"
        )}
      >
        <TruncatedText className="min-w-0 truncate">{label}</TruncatedText>
        <Icon
          className={cn("size-3.5 shrink-0", active ? "text-foreground" : "text-placeholder")}
          aria-hidden
        />
      </button>
      {onResizeStart && (
        <span
          role="separator"
          aria-orientation="vertical"
          onPointerDown={onResizeStart}
          className="absolute inset-y-0 right-0 w-1.5 cursor-col-resize touch-none after:absolute after:inset-y-2 after:right-0 after:w-px after:bg-border hover:after:w-0.5 hover:after:bg-primary"
        />
      )}
    </TableHead>
  );
}

// A header for a column that cannot be sorted. Same look as SortableHead, and it can still be resized.
export function ResizableHead({
  label,
  className,
  onResizeStart,
}: {
  label: string;
  className?: string;
  onResizeStart?: (event: React.PointerEvent) => void;
}) {
  return (
    <TableHead className={cn("relative overflow-hidden", className)}>
      <TruncatedText className="block truncate text-xs leading-7 font-semibold tracking-[0.06em] whitespace-nowrap uppercase">
        {label}
      </TruncatedText>
      {onResizeStart && (
        <span
          role="separator"
          aria-orientation="vertical"
          onPointerDown={onResizeStart}
          className="absolute inset-y-0 right-0 w-1.5 cursor-col-resize touch-none after:absolute after:inset-y-2 after:right-0 after:w-px after:bg-border hover:after:w-0.5 hover:after:bg-primary"
        />
      )}
    </TableHead>
  );
}
