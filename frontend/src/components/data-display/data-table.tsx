import type { ReactNode } from "react";

import { EmptyValue } from "@/components/data-display/empty-value";
import { Table, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

// Card wrapper: bordered, rounded, clips the scroll area and the sticky header.
export function TableCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs",
        className
      )}
    >
      {children}
    </div>
  );
}

// Card plus a scrollable table body in one. Put a DataTableStickyHeader and a TableBody inside.
export function DataTableScroll({
  children,
  containerClassName,
  className,
}: {
  children: ReactNode;
  containerClassName?: string;
  className?: string;
}) {
  return (
    <TableCard className={className}>
      <Table containerClassName={cn("flex-1 overflow-auto", containerClassName)}>{children}</Table>
    </TableCard>
  );
}

export function DataTableStickyHeader({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <TableHeader className={cn("sticky top-0 z-10 bg-muted", className)}>
      {children}
    </TableHeader>
  );
}

export function DataTableHeadRow({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <TableRow className={cn("bg-muted hover:bg-muted", className)}>
      {children}
    </TableRow>
  );
}

// Truncated, muted description cell that falls back to an EmptyValue.
export function DataTableDescriptionCell({
  value,
  className,
}: {
  value: string | null | undefined;
  className?: string;
}) {
  const display = value?.trim();
  return (
    // max-width is ignored on a table cell itself, so the cap and the ellipsis live on a block inside it.
    <TableCell className={cn("text-sm text-muted-foreground", className)}>
      <div className="max-w-90 truncate">{display || <EmptyValue />}</div>
    </TableCell>
  );
}

// Single full-width row shown when the table has no rows.
export function DataTableEmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={colSpan} className="py-12 text-center text-sm text-muted-foreground">
        {children}
      </TableCell>
    </TableRow>
  );
}
