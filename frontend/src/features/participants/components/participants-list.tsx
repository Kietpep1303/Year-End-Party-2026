"use client";

import { useState } from "react";
import { CircleAlert, FileUpIcon, PlusIcon } from "lucide-react";

import { ConsoleCell } from "@/components/console/console-panel";
import { DataTableEmptyRow, DataTableHeadRow, DataTableStickyHeader, TableCard } from "@/components/data-display/data-table";
import { ResultCount } from "@/components/data-display/result-count";
import { ResizableHead, SortableHead } from "@/components/data-display/sortable-head";
import { TablePagination } from "@/components/data-display/table-pagination";
import { FilterBar } from "@/components/forms/filter-bar";
import { FilterSelect } from "@/components/forms/filter-select";
import { SearchBar } from "@/components/forms/search-bar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { useColumnWidths } from "@/hooks/use-column-widths";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { getErrorMessage } from "@/lib/api-error";
import { formatDate } from "@/lib/format";
import { useT } from "@/lib/i18n/use-t";
import { cn } from "@/lib/utils";

import { participantDepartmentSchema, participantNameSchema, PARTICIPANT_LIMITS } from "@/features/participants/api/create-participant";
import { useParticipants } from "@/features/participants/api/get-participants";
import type { ParticipantListParams } from "@/features/participants/types";

import { RosterImportDialog } from "./roster-import-dialog";
import { EditableCell, NewParticipantRow, StatusCells } from "./sheet-cells";

const PAGE_SIZE_OPTIONS = [25, 50, 100, 500] as const;
// Starting widths in px: #, Employee ID, Name, Dept, Created At, Status, and the key column. The table scales them to fill the card.
const INITIAL_COLUMN_WIDTHS = [56, 150, 300, 200, 130, 130, 56];

type SortColumn = NonNullable<ParticipantListParams["sortBy"]>;
type StatusFilter = NonNullable<ParticipantListParams["isActive"]>;

// Every participant as a sheet, in a cell that fills the page (the table scrolls inside it), with a search box and a Status filter,
// sorted on any column by the backend. As in Excel, a name or a department is changed in its cell, and Add Participant opens a row
// at the top to type new people into. An inactive participant (set so here, or left out of an imported list) is greyed: kept for
// the results, never drawn. Import List replaces the whole list from Excel or a CSV.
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
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);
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
        <div className="ml-auto flex gap-1.5">
          <Button variant="outline" size="lg" onClick={() => setImporting(true)}>
            <FileUpIcon data-icon="inline-start" />
            {t("participants.importList")}
          </Button>
          <Button size="lg" aria-pressed={adding} onClick={() => setAdding(true)}>
            <PlusIcon data-icon="inline-start" />
            {t("participants.addParticipant")}
          </Button>
        </div>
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
            className="w-auto table-fixed [&_td]:overflow-hidden [&_td]:border-r [&_td]:text-ellipsis [&_td:last-child]:border-r-0"
            style={{ width: widths.reduce((sum, w) => sum + w, 0) }}
          >
            <colgroup>
              {widths.map((width, index) => (
                <col key={index} style={{ width }} />
              ))}
            </colgroup>
            <DataTableStickyHeader>
              <DataTableHeadRow>
                {/* The row's place on the page, as Excel's row numbers: not data, nothing to sort. */}
                <ResizableHead label={t("participants.columns.row")} className="text-center" />
                <SortableHead column="code" label={t("participants.columns.code")} {...sortProps} onResizeStart={startResize(1)} />
                <SortableHead column="name" label={t("participants.columns.name")} {...sortProps} onResizeStart={startResize(2)} />
                <SortableHead column="department" label={t("participants.columns.department")} {...sortProps} onResizeStart={startResize(3)} />
                <SortableHead column="createdAt" label={t("participants.columns.added")} {...sortProps} onResizeStart={startResize(4)} />
                <SortableHead column="isActive" label={t("participants.columns.status")} {...sortProps} onResizeStart={startResize(5)} />
                <ResizableHead label="" />
              </DataTableHeadRow>
            </DataTableStickyHeader>
            <TableBody>
              {adding && <NewParticipantRow onClose={() => setAdding(false)} />}
              {participants.isPending ? (
                <LoadingRows columnCount={columnCount} />
              ) : rows.length === 0 ? (
                <DataTableEmptyRow colSpan={columnCount}>
                  <p className="font-medium text-foreground">{t("participants.noMatch")}</p>
                  <p>{t("participants.noMatchHint")}</p>
                </DataTableEmptyRow>
              ) : (
                rows.map((participant, index) => (
                  <TableRow key={participant.id} className={cn(!participant.isActive && "text-placeholder")}>
                    <TableCell className="bg-muted/40 text-center text-xs text-dim tabular-nums">{(page - 1) * pageSize + index + 1}</TableCell>
                    <TableCell className="font-mono">{participant.code}</TableCell>
                    <EditableCell participant={participant} field="name" column={t("participants.columns.name")} schema={participantNameSchema} maxLength={PARTICIPANT_LIMITS.name} />
                    <EditableCell
                      participant={participant}
                      field="department"
                      column={t("participants.columns.department")}
                      schema={participantDepartmentSchema}
                      maxLength={PARTICIPANT_LIMITS.department}
                    />
                    <TableCell className="text-label-foreground">{formatDate(participant.createdAt)}</TableCell>
                    <StatusCells participant={participant} />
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
      <RosterImportDialog open={importing} onOpenChange={setImporting} />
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
