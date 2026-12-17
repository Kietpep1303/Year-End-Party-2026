"use client";

import { useT } from "@/lib/i18n/use-t";
import { cn } from "@/lib/utils";

type ResultCountProps = {
  // Number of rows on the current page.
  count: number;
  // Total rows across all pages.
  total: number;
  loading?: boolean;
  className?: string;
};

// "N on this page · M total" summary, passed to TablePagination as its `summary`.
export function ResultCount({ count, total, loading, className }: ResultCountProps) {
  const t = useT();
  return (
    <div className={cn("text-xs text-muted-foreground", className)}>
      {loading ? t("ui.loading") : t("ui.resultCount", { count, total })}
    </div>
  );
}
