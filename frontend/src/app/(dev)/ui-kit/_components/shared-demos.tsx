"use client";

import { useState } from "react";
import { ArrowLeftIcon } from "lucide-react";
import { MilwaukeeLogo } from "@/components/brand/milwaukee-logo";
import { NotFoundScreen } from "@/components/layouts/not-found-screen";
import { DataTableDescriptionCell, DataTableEmptyRow, DataTableHeadRow, DataTableScroll, DataTableStickyHeader } from "@/components/data-display/data-table";
import { EmptyValue, optionalText } from "@/components/data-display/empty-value";
import { ResultCount } from "@/components/data-display/result-count";
import { ResizableHead, SortableHead } from "@/components/data-display/sortable-head";
import { TablePagination } from "@/components/data-display/table-pagination";
import { FilterBar } from "@/components/forms/filter-bar";
import { FilterSelect } from "@/components/forms/filter-select";
import { LanguageSwitcher } from "@/components/forms/language-switcher";
import { SearchBar } from "@/components/forms/search-bar";
import { SegmentedControl } from "@/components/forms/segmented-control";
import { ControlShell } from "@/components/layouts/control-shell";
import { ConsoleCell, ConsoleGrid, ConsoleNote } from "@/components/console/console-panel";
import { Button } from "@/components/ui/button";
import { TableBody, TableCell, TableRow } from "@/components/ui/table";
import { Panel, Row } from "./demo-parts";

const TYPE_OPTIONS = [
  { value: "", label: "All" },
  { value: "Building", label: "Building" },
  { value: "Floor", label: "Floor" },
];

const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "true", label: "Active" },
  { value: "false", label: "Inactive" },
];

const DEPARTMENT_OPTIONS = [
  { value: "", label: "All" },
  { value: "accounting", label: "Kế toán" },
  { value: "engineering", label: "Engineering" },
  { value: "finance", label: "Finance" },
  { value: "hr", label: "Human Resources" },
  { value: "it", label: "IT" },
  { value: "legal", label: "Legal" },
  { value: "logistics", label: "Logistics" },
  { value: "marketing", label: "Marketing" },
  { value: "procurement", label: "Procurement" },
  { value: "sales", label: "Sales" },
];

const SAMPLE_USERS = [
  {
    name: "Trần Minh Khoa",
    email: "khoa.tran@company.com",
    note: "Head of IT",
  },
  { name: "Jane Doe", email: "jane.doe@company.com", note: "" },
  {
    name: "Nguyễn Văn An",
    email: "an.nguyen@company.com",
    note: "Procurement",
  },
];

// FilterSelect is controlled, so the demo keeps its own value.
function FilterSelectDemoItem({
  label,
  options,
  initial,
}: {
  label: string;
  options: typeof STATUS_OPTIONS;
  initial: string;
}) {
  const [value, setValue] = useState(initial);
  return (
    <FilterSelect
      label={label}
      value={value}
      onChange={setValue}
      options={options}
      placeholder="All"
      className="w-[12.5rem]"
    />
  );
}

// SearchBar is controlled, so the demo keeps its own value.
function SearchBarItem() {
  const [query, setQuery] = useState("");
  return (
    <SearchBar value={query} onChange={setQuery} placeholder="Code, name..." />
  );
}

// The UI language: a click switches English to Tiếng Việt and back (the ⇄ beside the name tells it), kept in this
// browser. Switching here switches the whole app.
export function LanguageSwitcherDemo() {
  return (
    <Panel>
      <Row label="default (login page)">
        <LanguageSwitcher />
      </Row>
    </Panel>
  );
}

export function SearchBarDemo() {
  return (
    <Panel>
      <div className="flex">
        <SearchBarItem />
      </div>
    </Panel>
  );
}

export function FilterSelectDemo() {
  return (
    <Panel>
      <Row label="label + placeholder">
        <FilterSelectDemoItem label="Type" options={TYPE_OPTIONS} initial="" />
        <FilterSelectDemoItem
          label="Status"
          options={STATUS_OPTIONS}
          initial="all"
        />
      </Row>
      <Row label="searchable (more than 8 options)">
        <FilterSelectDemoItem
          label="Department"
          options={DEPARTMENT_OPTIONS}
          initial=""
        />
      </Row>
    </Panel>
  );
}

export function FilterBarDemo() {
  return (
    <FilterBar>
      <SearchBarItem />
      <FilterSelectDemoItem label="Type" options={TYPE_OPTIONS} initial="" />
      <FilterSelectDemoItem
        label="Status"
        options={STATUS_OPTIONS}
        initial="all"
      />
      <Button size="lg" className="ml-auto">
        Add Item
      </Button>
    </FilterBar>
  );
}

export function ResultCountDemo() {
  return (
    <Panel>
      <Row label="loaded">
        <ResultCount count={10} total={128} />
      </Row>
      <Row label="loading">
        <ResultCount count={0} total={0} loading />
      </Row>
    </Panel>
  );
}

export function EmptyValueDemo() {
  return (
    <Panel>
      <Row label="<EmptyValue />">
        <EmptyValue />
      </Row>
      <Row label="optionalText(value)">
        <span>{optionalText("Head of IT")}</span>
        <span>{optionalText("   ")}</span>
        <span>{optionalText(null)}</span>
      </Row>
    </Panel>
  );
}

export function TablePaginationDemo() {
  const [page, setPage] = useState(2);
  const [pageSize, setPageSize] = useState(25);
  return (
    <div className="grid gap-4">
      <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
        <TablePagination
          page={page}
          pageSize={25}
          total={120}
          onPageChange={setPage}
        />
      </div>
      <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
        <TablePagination
          page={page}
          pageSize={pageSize}
          total={120}
          onPageChange={setPage}
          pageSizeOptions={[10, 25, 50, 100]}
          onPageSizeChange={setPageSize}
          summary={<ResultCount count={Math.min(pageSize, 120)} total={120} />}
        />
      </div>
    </div>
  );
}

type SampleColumn = "name" | "email";

// The whole data-table kit working together: sticky header, sortable heads, cells, empty row.
export function DataTableDemo() {
  const [sortBy, setSortBy] = useState<SampleColumn>("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [empty, setEmpty] = useState(false);

  const changeSort = (column: SampleColumn) => {
    if (column === sortBy) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setSortOrder("asc");
    }
  };
  const sortProps = { sortBy, sortOrder, onSortChange: changeSort };

  const rows = [...SAMPLE_USERS].sort((a, b) => {
    const order = a[sortBy].localeCompare(b[sortBy]);
    return sortOrder === "asc" ? order : -order;
  });

  return (
    <>
      <Row>
        <Button variant="outline" size="sm" onClick={() => setEmpty(!empty)}>
          {empty ? "Show Rows" : "Show Empty State"}
        </Button>
      </Row>
      <DataTableScroll className="flex-none">
        <DataTableStickyHeader>
          <DataTableHeadRow>
            <SortableHead column="name" label="Name" {...sortProps} />
            <SortableHead column="email" label="Email" {...sortProps} />
            <ResizableHead label="Note" />
          </DataTableHeadRow>
        </DataTableStickyHeader>
        <TableBody>
          {empty ? (
            <DataTableEmptyRow colSpan={3}>No rows to show.</DataTableEmptyRow>
          ) : (
            rows.map((user) => (
              <TableRow key={user.email}>
                <TableCell className="font-medium">{user.name}</TableCell>
                <TableCell>{user.email}</TableCell>
                <DataTableDescriptionCell value={user.note} />
              </TableRow>
            ))
          )}
        </TableBody>
      </DataTableScroll>
    </>
  );
}

export function MilwaukeeLogoDemo() {
  return (
    <Panel>
      <Row label="default">
        <MilwaukeeLogo />
      </Row>
      <Row label='className="h-10"'>
        <MilwaukeeLogo className="h-10" />
      </Row>
    </Panel>
  );
}

// The 404 page, framed so it fits the gallery (the real one fills the window).
export function NotFoundScreenDemo() {
  return (
    <div className="overflow-hidden rounded-xl border">
      <NotFoundScreen
        className="min-h-[36rem]"
        title="Oops!"
        description="We couldn't find the page you were looking for."
        corner={<Button variant="outline" size="lg">English</Button>}
        actions={
          <Button size="lg" className="rounded-full px-4">
            <ArrowLeftIcon data-icon="inline-start" />
            Go Home
          </Button>
        }
      />
    </div>
  );
}

export function SegmentedControlDemo() {
  const [shown, setShown] = useState<"shown" | "hidden">("shown");
  const [style, setStyle] = useState("Stamp");
  return (
    <Panel>
      <Row label="Two options">
        <SegmentedControl
          label="Header"
          className="w-56"
          value={shown}
          onChange={setShown}
          options={[
            { value: "shown", label: "Shown" },
            { value: "hidden", label: "Hidden" },
          ]}
        />
      </Row>
      <Row label="Five options">
        <SegmentedControl
          label="Name style"
          value={style}
          onChange={setStyle}
          options={["Stamp", "Rise", "Type", "Flip", "Mix"].map((value) => ({ value, label: value }))}
        />
      </Row>
      <Row label="Disabled">
        <SegmentedControl label="Board" className="w-56" value="shown" onChange={() => {}} disabled options={[{ value: "shown", label: "Shown" }, { value: "hidden", label: "Hidden" }]} />
      </Row>
    </Panel>
  );
}

export function ControlShellDemo() {
  return (
    <div className="overflow-hidden border">
      <ControlShell
        appName="YEP Control"
        navLabel="Main navigation"
        className="h-128"
        items={[
          { href: "/ui-kit", label: "Home" },
          { href: "/ui-kit/participants", label: "Participants" },
          { href: "/ui-kit/settings", label: "Settings" },
        ]}
        actions={<Button variant="outline" size="lg">Open Display</Button>}
      >
        <ConsoleGrid className="flex-1 grid-cols-2">
          <ConsoleCell label="Page" number="01" title="A cell">
            <ConsoleNote>The page fills the rest of the window and never scrolls.</ConsoleNote>
          </ConsoleCell>
          <ConsoleCell label="Page" number="02" title="Another cell" />
        </ConsoleGrid>
      </ControlShell>
    </div>
  );
}

export function ControlShellBackDemo() {
  return (
    <div className="overflow-hidden border">
      <ControlShell
        appName="YEP Control"
        navLabel="Lucky Draw pages"
        className="h-96"
        back={{ href: "/ui-kit/home", label: "Back to Home", eyebrow: "Lucky Draw · Scene 04", title: "Consolation prize" }}
        items={[
          { href: "/ui-kit", label: "Controller" },
          { href: "/ui-kit/participants", label: "Participants" },
          { href: "/ui-kit/results", label: "Results" },
          { href: "/ui-kit/settings", label: "Settings" },
        ]}
        actions={<Button variant="outline" size="lg">Open Display</Button>}
      >
        <ConsoleGrid className="flex-1 grid-cols-2">
          <ConsoleCell label="Page" number="01" title="A page of the part" />
          <ConsoleCell label="Page" number="02" title="Another cell" />
        </ConsoleGrid>
      </ControlShell>
    </div>
  );
}
