"use client";

import { useState, type ReactNode } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FilterSelect } from "@/components/forms/filter-select";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/i18n/use-t";

type TablePaginationProps = {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  // Give both to let the user choose how many rows a page holds; the range text is then replaced by
  // a "Rows per page" select.
  pageSizeOptions?: readonly number[];
  onPageSizeChange?: (pageSize: number) => void;
  // Shown on the left next to the range text or rows-per-page select, e.g. a ResultCount.
  summary?: ReactNode;
};

// Footer of a paginated table: which rows are shown (or a rows-per-page select), previous/next
// buttons, and a box to jump straight to a page number.
export function TablePagination({
  page,
  pageSize,
  total,
  onPageChange,
  pageSizeOptions,
  onPageSizeChange,
  summary,
}: TablePaginationProps) {
  const t = useT();
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  // What the user is typing; null while the box just mirrors the current page.
  const [draft, setDraft] = useState<string | null>(null);

  const commit = () => {
    const target = Number(draft);
    setDraft(null);
    if (draft === null || !Number.isInteger(target)) return;
    const next = Math.min(Math.max(target, 1), pageCount);
    if (next !== page) onPageChange(next);
  };

  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t px-4 py-2.5 text-xs text-label-foreground">
      <div className="flex items-center gap-4">
        {pageSizeOptions && onPageSizeChange ? (
          <label className="flex items-center gap-2">
            {t("ui.rowsPerPage")}
            <FilterSelect
              value={String(pageSize)}
              onChange={(value) => onPageSizeChange(Number(value))}
              options={pageSizeOptions.map((size) => ({ value: String(size), label: String(size) }))}
              searchable={false}
              size="xs"
              className="w-16"
            />
          </label>
        ) : (
          <span>{t("ui.showingRange", { from, to, total })}</span>
        )}
        {summary}
      </div>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={t("ui.previousPage")}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeftIcon />
        </Button>
        <label className="flex items-center gap-1.5 px-2 text-xs font-medium text-foreground">
          {t("ui.page")}
          <Input
            type="text"
            inputMode="numeric"
            aria-label={t("ui.goToPage")}
            value={draft ?? String(page)}
            onChange={(event) => setDraft(event.target.value.replace(/\D/g, ""))}
            onFocus={(event) => event.target.select()}
            onBlur={commit}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
              if (event.key === "Escape") setDraft(null);
            }}
            className="h-6 w-10 px-1 py-0 text-center text-xs md:text-xs"
          />
          {t("ui.ofPages", { count: pageCount })}
        </label>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={t("ui.nextPage")}
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRightIcon />
        </Button>
      </div>
    </div>
  );
}
