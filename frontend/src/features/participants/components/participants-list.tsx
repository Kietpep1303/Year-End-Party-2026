"use client";

import { useState } from "react";
import Link from "next/link";
import { CircleAlert } from "lucide-react";

import { ConsoleCell } from "@/components/console/console-panel";
import { DataTableEmptyRow, DataTableHeadRow, DataTableStickyHeader, TableCard } from "@/components/data-display/data-table";
import { ResultCount } from "@/components/data-display/result-count";
import { SortableHead } from "@/components/data-display/sortable-head";
import { TablePagination } from "@/components/data-display/table-pagination";
import { FilterBar } from "@/components/forms/filter-bar";
import { FilterSelect } from "@/components/forms/filter-select";
import { SearchBar } from "@/components/forms/search-bar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { paths } from "@/config/paths";
import { useColumnWidths } from "@/hooks/use-column-widths";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { getErrorMessage } from "@/lib/api-error";
import { formatDate } from "@/lib/format";
import { useT } from "@/lib/i18n/use-t";
import { cn } from "@/lib/utils";

import { useParticipants } from "@/features/participants/api/get-participants";
import type { ParticipantListParams } from "@/features/participants/types";

const PAGE_SIZE_OPTIONS = [25, 50, 100, 500] as const;
// Starting widths in px: Code, Name, Added, Updated, Status. The table scales them to fill the card.
const INITIAL_COLUMN_WIDTHS = [140, 360, 140, 140, 120];

type SortColumn = NonNullable<ParticipantListParams["sortBy"]>;
type StatusFilter = NonNullable<ParticipantListParams["isActive"]>;

// Every participant, in a cell that fills the page (the table scrolls inside it), with a search box and a Status filter, sorted
// on any column by the backend. One left out of the last list is inactive (greyed): kept for the results, never drawn. The list
// is replaced on the Settings page.
export function ParticipantsList() {
  const t = useT();
  const statusOptions = [
    { value: "all", label: t("common.all") },
    { value: "true", label: t("common.active") },
    { value: "false", label: t("common.inactive") },
  ];
  const [search, setSearch] = useState("");
  const [isActive, setIsActive] = useState<StatusFilter>("all");
  const [sortBy, setSortBy] = useState<SortColumn>("code");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(50);
  const debouncedSearch = useDebouncedValue(search.trim());
  const { widths, startResize, containerRef } = useColumnWidths(INITIAL_COLUMN_WIDTHS);
  const columnCount = widths.length;

  const participants = useParticipants({ page, limit: pageSize, search: debouncedSearch, isActive, sortBy, sortOrder });

  // Clicking the active column flips the direction; a new column starts ascending.
  const changeSort = (column: SortColumn) => {
    if (column === sortBy) setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    else {
      setSortBy(column);
      setSortOrder("asc");
    }
    setPage(1);
  };
  const sortProps = { sortBy, sortOrder, onSortChange: changeSort };
  const rows = participants.data?.data ?? [];
  const total = participants.data?.total ?? 0;

  return (
    <ConsoleCell label={t("participants.label")} number={total} title={t("participants.title")} className="flex-1 border">
      <FilterBar>
        <SearchBar
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder={t("participants.searchPlaceholder")}
          className="max-w-90"
        />
        <FilterSelect
          label={t("common.status")}
          className="w-45"
          value={isActive}
          onChange={(value) => {
            setIsActive(value as StatusFilter);
            setPage(1);
          }}
          options={statusOptions}
        />
        <Button variant="outline" size="lg" className="ml-auto" nativeButton={false} render={<Link href={paths.control.settings.getHref()} />}>
          {t("participants.editList")}
        </Button>
      </FilterBar>

      {participants.isError ? (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>{t("participants.couldNotLoad")}</AlertTitle>
          <AlertDescription>{getErrorMessage(participants.error)}</AlertDescription>
        </Alert>
      ) : (
        <TableCard>
          <Table
            containerClassName="min-h-0 flex-1 overflow-auto"
            containerRef={containerRef}
            className="w-auto table-fixed [&_td]:overflow-hidden [&_td]:text-ellipsis"
            style={{ width: widths.reduce((sum, w) => sum + w, 0) }}
          >
            <colgroup>
              {widths.map((width, index) => (
                <col key={index} style={{ width }} />
              ))}
            </colgroup>
            <DataTableStickyHeader>
              <DataTableHeadRow>
                <SortableHead column="code" label={t("participants.columns.code")} {...sortProps} onResizeStart={startResize(0)} />
                <SortableHead column="name" label={t("participants.columns.name")} {...sortProps} onResizeStart={startResize(1)} />
                <SortableHead column="createdAt" label={t("participants.columns.added")} {...sortProps} onResizeStart={startResize(2)} />
                <SortableHead column="updatedAt" label={t("participants.columns.updated")} {...sortProps} onResizeStart={startResize(3)} />
                <SortableHead column="isActive" label={t("participants.columns.status")} {...sortProps} onResizeStart={startResize(4)} />
              </DataTableHeadRow>
            </DataTableStickyHeader>
            <TableBody>
              {participants.isPending ? (
                <LoadingRows columnCount={columnCount} />
              ) : rows.length === 0 ? (
                <DataTableEmptyRow colSpan={columnCount}>
                  <p className="font-medium text-foreground">{t("participants.noMatch")}</p>
                  <p>{t("participants.noMatchHint")}</p>
                </DataTableEmptyRow>
              ) : (
                rows.map((participant) => (
                  <TableRow key={participant.id} className={cn(!participant.isActive && "text-placeholder")}>
                    <TableCell className="font-mono">{participant.code}</TableCell>
                    <TableCell>{participant.name}</TableCell>
                    <TableCell className="text-label-foreground">{formatDate(participant.createdAt)}</TableCell>
                    <TableCell className="text-label-foreground">{formatDate(participant.updatedAt)}</TableCell>
                    <TableCell>
                      <Badge variant={participant.isActive ? "success" : "neutral"} dot>
                        {participant.isActive ? t("common.active") : t("common.inactive")}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <TablePagination
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
            summary={<ResultCount count={rows.length} total={total} loading={participants.isPending} />}
            pageSizeOptions={PAGE_SIZE_OPTIONS}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
        </TableCard>
      )}
    </ConsoleCell>
  );
}

function LoadingRows({ columnCount }: { columnCount: number }) {
  return Array.from({ length: 6 }, (_, index) => (
    <TableRow key={index} className="hover:bg-transparent">
      <TableCell colSpan={columnCount} className="py-3">
        <Skeleton className="h-8 w-full" />
      </TableCell>
    </TableRow>
  ));
}
