"use client";

import { useSyncExternalStore, type ComponentType } from "react";

import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

import { ConsoleKeyDemo, ConsoleKeyGroupDemo, ConsolePanelDemo, QueryBoundaryDemo, StepperDemo, TierSwatchDemo, ToggleSwitchDemo } from "./console-demos";
import { ControlShellBackDemo, ControlShellDemo, DataTableDemo, EmptyValueDemo, FilterBarDemo, FilterSelectDemo, LanguageSwitcherDemo, MilwaukeeLogoDemo, NotFoundScreenDemo, ResultCountDemo, SearchBarDemo, SegmentedControlDemo, TablePaginationDemo } from "./shared-demos";
import { TypeScaleDemo } from "./type-scale-demo";
import { AlertDemo, BadgeDemo, ButtonDemo, CardDemo, CheckboxDemo, DialogDemo, EmptyDemo, FieldDemo, InputDemo, InputGroupDemo, KbdDemo, LabelDemo, SeparatorDemo, SkeletonDemo, SonnerDemo, SpinnerDemo, TableDemo, TextareaDemo, TooltipDemo } from "./ui-demos";

type Section = { id: string; label: string };

const SECTIONS: Section[] = [
  { id: "foundations", label: "Foundations" },
  { id: "actions", label: "Actions" },
  { id: "inputs", label: "Inputs" },
  { id: "feedback", label: "Feedback" },
  { id: "overlays", label: "Overlays" },
  { id: "content", label: "Content" },
  { id: "tables", label: "Tables" },
  { id: "layouts", label: "Layouts" },
];

type Entry = {
  section: Section["id"];
  title: string;
  // Files this demo covers, relative to src/components.
  files: string[];
  description: string;
  Demo: ComponentType;
};

// Every shared component in src/components must be listed in `files` of an entry here (see docs/convention.md).
const ENTRIES: Entry[] = [
  {
    section: "foundations",
    title: "Type Scale",
    files: [],
    description: "Every font size in the app, all from Tailwind's scale.",
    Demo: TypeScaleDemo,
  },
  {
    section: "actions",
    title: "Button",
    files: ["ui/button"],
    description: "Action trigger with variants and sizes.",
    Demo: ButtonDemo,
  },
  {
    section: "actions",
    title: "Badge",
    files: ["ui/badge"],
    description: "Small status or category label.",
    Demo: BadgeDemo,
  },
  {
    section: "inputs",
    title: "Input",
    files: ["ui/input"],
    description: "Single-line text field.",
    Demo: InputDemo,
  },
  {
    section: "inputs",
    title: "Checkbox",
    files: ["ui/checkbox"],
    description: "A tick box. indeterminate draws a dash, for the box heading a list where only some are ticked.",
    Demo: CheckboxDemo,
  },
  {
    section: "inputs",
    title: "Textarea",
    files: ["ui/textarea"],
    description: "Multi-line text field.",
    Demo: TextareaDemo,
  },
  {
    section: "inputs",
    title: "Label",
    files: ["ui/label"],
    description: "Caption bound to a form control.",
    Demo: LabelDemo,
  },
  {
    section: "inputs",
    title: "Field",
    files: ["ui/field"],
    description: "Label, control, description and error as one unit.",
    Demo: FieldDemo,
  },
  {
    section: "inputs",
    title: "Input Group",
    files: ["ui/input-group"],
    description: "Input with icons or buttons attached.",
    Demo: InputGroupDemo,
  },
  {
    section: "inputs",
    title: "Search Bar",
    files: ["forms/search-bar"],
    description: "Search box for a FilterBar.",
    Demo: SearchBarDemo,
  },
  {
    section: "inputs",
    title: "Filter Select",
    files: ["forms/filter-select"],
    description: "Single-choice filter for a FilterBar, with a search box when the list is long.",
    Demo: FilterSelectDemo,
  },
  {
    section: "inputs",
    title: "Segmented Control",
    files: ["forms/segmented-control"],
    description: "One choice out of a few, all in sight (Shown | Hidden, the name styles).",
    Demo: SegmentedControlDemo,
  },
  {
    section: "inputs",
    title: "Language Switcher",
    files: ["forms/language-switcher"],
    description: "Switches the UI language (English, Tiếng Việt), kept in this browser.",
    Demo: LanguageSwitcherDemo,
  },
  {
    section: "inputs",
    title: "Kbd",
    files: ["ui/kbd"],
    description: "A key of the keyboard, in a hint (Hold Space).",
    Demo: KbdDemo,
  },
  {
    section: "feedback",
    title: "Alert",
    files: ["ui/alert"],
    description: "A message in the page: an error that stops it, or a note.",
    Demo: AlertDemo,
  },
  {
    section: "feedback",
    title: "Sonner",
    files: ["ui/sonner"],
    description: "Toast after an action (saved, failed).",
    Demo: SonnerDemo,
  },
  {
    section: "feedback",
    title: "Spinner",
    files: ["ui/spinner"],
    description: "Something is on its way (in a button while it saves).",
    Demo: SpinnerDemo,
  },
  {
    section: "feedback",
    title: "Skeleton",
    files: ["ui/skeleton"],
    description: "Placeholder while a page or a table loads.",
    Demo: SkeletonDemo,
  },
  {
    section: "feedback",
    title: "Empty",
    files: ["ui/empty"],
    description: "Nothing to show yet, and what to do about it.",
    Demo: EmptyDemo,
  },
  {
    section: "overlays",
    title: "Dialog",
    files: ["ui/dialog"],
    description: "A window over the page; it does not close on an outside click.",
    Demo: DialogDemo,
  },
  {
    section: "overlays",
    title: "Tooltip",
    files: ["ui/tooltip", "data-display/hint"],
    description: "Help on hover; Hint and TruncatedText build on it.",
    Demo: TooltipDemo,
  },
  {
    section: "content",
    title: "Card",
    files: ["ui/card"],
    description: "A framed block of a page, with a title and actions.",
    Demo: CardDemo,
  },
  {
    section: "content",
    title: "Separator",
    files: ["ui/separator"],
    description: "A thin line between groups.",
    Demo: SeparatorDemo,
  },
  {
    section: "content",
    title: "Milwaukee Logo",
    files: ["brand/milwaukee-logo"],
    description: "The official wordmark and bolt.",
    Demo: MilwaukeeLogoDemo,
  },
  {
    section: "content",
    title: "Empty Value",
    files: ["data-display/empty-value"],
    description: "The dash for a value that is not there.",
    Demo: EmptyValueDemo,
  },
  {
    section: "tables",
    title: "Table",
    files: ["ui/table"],
    description: "The table primitives.",
    Demo: TableDemo,
  },
  {
    section: "tables",
    title: "Data Table",
    files: ["data-display/data-table", "data-display/sortable-head"],
    description: "A list page's table: sticky header, sortable and resizable columns, empty row.",
    Demo: DataTableDemo,
  },
  {
    section: "tables",
    title: "Filter Bar",
    files: ["forms/filter-bar"],
    description: "The row of search and filters over a table.",
    Demo: FilterBarDemo,
  },
  {
    section: "tables",
    title: "Table Pagination",
    files: ["data-display/table-pagination"],
    description: "Pages and rows per page under a table.",
    Demo: TablePaginationDemo,
  },
  {
    section: "tables",
    title: "Result Count",
    files: ["data-display/result-count"],
    description: "How many rows are shown, of how many.",
    Demo: ResultCountDemo,
  },
  {
    section: "actions",
    title: "Console Key",
    files: ["console/console-key"],
    description: "A big key of the console, a navy card with its icon on a tile: pressed (on), fire (the red one, active while held), armed (asks for a second press).",
    Demo: ConsoleKeyDemo,
  },
  {
    section: "actions",
    title: "Console Key Group",
    files: ["console/console-key-group"],
    description: "A card holding a few keys of one thing stacked top to bottom (header In / Out, board In / Out): the one that is on now is lit.",
    Demo: ConsoleKeyGroupDemo,
  },
  {
    section: "inputs",
    title: "Stepper",
    files: ["forms/stepper"],
    description: "A number set with − and +, inside a short range (cards per board, fire speed).",
    Demo: StepperDemo,
  },
  {
    section: "inputs",
    title: "Toggle Switch",
    files: ["forms/toggle-switch"],
    description: "An on/off setting that applies at once (sound, fireworks).",
    Demo: ToggleSwitchDemo,
  },
  {
    section: "feedback",
    title: "Query Boundary",
    files: ["data-display/query-boundary"],
    description: "A panel's query: the error, a skeleton while it loads, then the content.",
    Demo: QueryBoundaryDemo,
  },
  {
    section: "content",
    title: "Tier Swatch",
    files: ["data-display/tier-swatch"],
    description: "The metal of each prize tier, as on the big screen's plate.",
    Demo: TierSwatchDemo,
  },
  {
    section: "layouts",
    title: "Console Panel",
    files: ["console/console-panel"],
    description: "Navy rounded cards with a gap between them: ConsoleGrid, ConsoleCell (label, title, content), ConsoleStatus (a big number and a few lines, read aloud), ConsoleRow, ConsoleNote.",
    Demo: ConsolePanelDemo,
  },
  {
    section: "layouts",
    title: "Control Shell",
    files: ["layouts/control-shell"],
    description: "Frame of the control panel: a console that fills the window (never scrolls), a top card with the brand, the numbered page tabs, the actions and the language.",
    Demo: ControlShellDemo,
  },
  {
    section: "layouts",
    title: "Control Shell · Back",
    files: ["layouts/control-shell", "layouts/control-tabs"],
    description: "The same frame in a part with its own pages (the Lucky Draw's Controller, Participants, Results, Settings): the arrow back to Home and the part's name come between the brand and the tabs.",
    Demo: ControlShellBackDemo,
  },
  {
    section: "layouts",
    title: "Not Found Screen",
    files: ["layouts/not-found-screen"],
    description: "Full-page 404 (app/not-found.tsx).",
    Demo: NotFoundScreenDemo,
  },
];

// The selected section lives in the URL hash so it can be linked and survives a reload.
function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}
const getHash = () => window.location.hash.slice(1);
const getServerHash = () => "";

export function UiShowcase() {
  const hash = useSyncExternalStore(subscribe, getHash, getServerHash);
  const section = SECTIONS.find((item) => item.id === hash) ?? SECTIONS[0];
  const entries = ENTRIES.filter((entry) => entry.section === section.id);

  return (
    <TooltipProvider>
      <div className="flex min-h-svh bg-muted">
        <aside className="sticky top-0 hidden h-svh w-60 shrink-0 flex-col gap-5 border-r bg-card px-3 py-6 md:flex">
          <div className="px-2">
            <h1 className="text-lg font-semibold">UI Kit</h1>
            <p className="text-xs text-muted-foreground">dev only</p>
          </div>
          <nav className="flex flex-col gap-0.5">
            {SECTIONS.map((item) => {
              const count = ENTRIES.filter(
                (entry) => entry.section === item.id,
              ).length;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  aria-current={item.id === section.id ? "page" : undefined}
                  className={cn(
                    "flex items-center justify-between rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-muted",
                    item.id === section.id &&
                      "bg-primary-subtle font-medium text-primary hover:bg-primary-subtle",
                  )}
                >
                  {item.label}
                  <span className="text-xs text-muted-foreground">{count}</span>
                </a>
              );
            })}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-8 md:px-10">
          <div className="mx-auto flex max-w-4xl flex-col gap-10">
            {/* Phone: the rail is hidden, so pick from a list instead. */}
            <select
              aria-label="Section"
              value={section.id}
              onChange={(event) => {
                window.location.hash = event.target.value;
              }}
              className="h-9 rounded-md border bg-card px-2 text-sm md:hidden"
            >
              {SECTIONS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>

            <h2 className="text-3xl font-semibold tracking-tight">
              {section.label}
            </h2>

            {entries.map(({ title, files, description, Demo }) => (
              <section key={title} className="flex flex-col gap-4">
                <header className="flex flex-col gap-1">
                  <h3 className="text-lg font-semibold">{title}</h3>
                  <p className="text-sm text-muted-foreground">{description}</p>
                  {files.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {files.map((file) => (
                        <code
                          key={file}
                          className="rounded bg-card px-2 py-0.5 font-mono text-xs text-muted-foreground ring-1 ring-border"
                        >
                          components/{file}.tsx
                        </code>
                      ))}
                    </div>
                  )}
                </header>
                <Demo />
              </section>
            ))}
          </div>
        </main>
      </div>
    </TooltipProvider>
  );
}
