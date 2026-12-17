"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { createPortal } from "react-dom";
import { CheckIcon, ChevronDownIcon, SearchIcon } from "lucide-react";

import { foldText } from "@/lib/format";
import { useT } from "@/lib/i18n/use-t";
import { cn } from "@/lib/utils";
import { TruncatedText } from "@/components/data-display/hint";

export type FilterSelectOption = {
  value: string;
  label: string;
};

type FilterSelectProps = {
  value: string;
  onChange: (value: string) => void;
  options: FilterSelectOption[];
  // Inline prefix shown in the trigger, e.g. "Status".
  label?: string;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  // Adds a search box to the panel. Defaults to on once the list is longer than SEARCH_THRESHOLD.
  searchable?: boolean;
  size?: "default" | "xs";
};

const SEARCH_THRESHOLD = 8;


// Single-choice filter for a FilterBar: a labelled segment on the left, the picked option on the
// right. Opens a panel under the trigger, with a search box when the list is long.
export function FilterSelect({
  value,
  onChange,
  options,
  label,
  placeholder,
  className,
  disabled,
  searchable = options.length > SEARCH_THRESHOLD,
  size = "default",
}: FilterSelectProps) {
  const t = useT();
  placeholder ??= t("ui.selectPlaceholder");
  const isXs = size === "xs";
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.value === value);

  // The panel is portaled to <body>, so an outside click must also spare clicks inside the panel.
  useEffect(() => {
    if (!open) return;
    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={triggerRef} className={cn("relative", className)}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          "flex w-full items-stretch overflow-hidden rounded-lg border border-input bg-card text-left transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20 disabled:opacity-50",
          isXs ? "h-6 text-xs" : "h-9 text-sm",
          open && "border-ring ring-3 ring-ring/20"
        )}
      >
        {label && (
          <span
            data-slot="filter-select-label"
            className="flex shrink-0 items-center border-r bg-muted/60 px-3 text-xs font-semibold text-foreground"
          >
            {label}
          </span>
        )}
        <span
          className={cn("flex min-w-0 flex-1 items-center justify-between gap-2", isXs ? "px-2" : "px-3")}
        >
          <span className={cn("truncate", selected ? "text-foreground" : "text-placeholder")}>
            {selected?.label ?? placeholder}
          </span>
          <ChevronDownIcon className={cn("shrink-0 text-placeholder", isXs ? "size-3" : "size-3.5")} />
        </span>
      </button>

      {open &&
        createPortal(
          <FilterPanel
            panelRef={panelRef}
            anchorRef={triggerRef}
            options={options}
            value={value}
            searchable={searchable}
            compact={isXs}
            onPick={(next) => {
              onChange(next);
              setOpen(false);
            }}
          />,
          document.body
        )}
    </div>
  );
}

type FilterPanelProps = {
  panelRef: RefObject<HTMLDivElement | null>;
  anchorRef: RefObject<HTMLDivElement | null>;
  options: FilterSelectOption[];
  value: string;
  searchable: boolean;
  compact: boolean;
  onPick: (value: string) => void;
};

// Mounted only while open, so the typed query starts empty on every open.
function FilterPanel({ panelRef, anchorRef, options, value, searchable, compact, onPick }: FilterPanelProps) {
  const t = useT();
  const [query, setQuery] = useState("");
  const listRef = useRef<HTMLUListElement>(null);
  // Null until the first measurement, so the panel stays hidden instead of flashing at the corner.
  const [style, setStyle] = useState<CSSProperties | null>(null);

  const needle = foldText(query.trim());
  const visible = needle ? options.filter((option) => foldText(option.label).includes(needle)) : options;

  // Glue the fixed panel to the trigger through ancestor scrolls and resizes; flip above when
  // there is no room below.
  useLayoutEffect(() => {
    const reposition = () => {
      if (!anchorRef.current) return;
      const rect = anchorRef.current.getBoundingClientRect();
      const gap = 4;
      const margin = 8;
      const panel = panelRef.current;
      const list = listRef.current;
      // Natural height: the search box and borders, plus the list up to its own cap (the 15rem of max-h-60).
      // Measured from the list, not the panel, because the panel's own height is clamped to the space below.
      const rootFontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const height =
        panel && list ? panel.offsetHeight - list.offsetHeight + Math.min(list.scrollHeight, 15 * rootFontSize) : 0;
      const spaceBelow = window.innerHeight - rect.bottom - gap - margin;
      const spaceAbove = rect.top - gap - margin;
      const openUp = spaceBelow < height && spaceAbove > spaceBelow;
      setStyle({
        position: "fixed",
        left: rect.left,
        width: rect.width,
        top: openUp ? undefined : rect.bottom + gap,
        bottom: openUp ? window.innerHeight - rect.top + gap : undefined,
        maxHeight: Math.max(openUp ? spaceAbove : spaceBelow, 0),
      });
    };
    reposition();
    window.addEventListener("scroll", reposition, true);
    window.addEventListener("resize", reposition);
    return () => {
      window.removeEventListener("scroll", reposition, true);
      window.removeEventListener("resize", reposition);
    };
  }, [anchorRef, panelRef, visible.length]);
  return (
    <div
      ref={panelRef}
      // Lets a popover holding the select tell a pick in this portaled panel from a click outside it.
      data-slot="filter-select-panel"
      style={style ?? { position: "fixed", top: 0, left: 0, visibility: "hidden" }}
      className={cn(
        "z-50 flex flex-col overflow-hidden rounded-lg bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10",
        // Exactly as wide as its trigger (set in `style`): no min-width, so it never sticks out past the box.
        compact && "text-xs",
        !style && "pointer-events-none"
      )}
    >
      {searchable && (
        <div className="flex shrink-0 items-center gap-2 border-b px-2.5">
          <SearchIcon className="size-3.5 shrink-0 text-placeholder" />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && visible[0]) onPick(visible[0].value);
            }}
            placeholder={t("ui.searchPlaceholder")}
            className="h-9 w-full bg-transparent text-sm text-foreground outline-none placeholder:text-placeholder"
          />
        </div>
      )}
      <ul ref={listRef} className="max-h-60 min-h-0 flex-1 overflow-auto p-1">
        {visible.length === 0 && <li className="px-2.5 py-2 text-sm text-placeholder">{t("ui.noResults")}</li>}
        {visible.map((option) => {
          const isSelected = option.value === value;
          return (
            <li key={option.value}>
              <button
                type="button"
                onClick={() => onPick(option.value)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left transition-colors hover:bg-muted",
                  compact ? "text-xs" : "text-sm",
                  isSelected && "font-medium text-primary"
                )}
              >
                <TruncatedText className="flex-1 truncate" side="right">
                  {option.label}
                </TruncatedText>
                {/* The compact panel is only as wide as its trigger: the red bold text marks the pick there. */}
                {isSelected && !compact && <CheckIcon className="size-3.5 shrink-0 text-primary" />}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
