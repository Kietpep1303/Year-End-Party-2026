import { Panel } from "./demo-parts";

// Every font size the app uses, all from Tailwind's scale (no `text-[...]`). Keep `usedBy` in
// step when a component changes size, so this page stays the place to track type sizes.
const TYPE_SCALE = [
  {
    cls: "text-2xs",
    size: "11px",
    line: "16px",
    usedBy:
      "Code under the name on a category or product card (theme token in globals.css, one step under text-xs)",
  },
  {
    cls: "text-xs",
    size: "12px",
    line: "16px",
    usedBy:
      "Table header, sortable head, badge (status tag), tooltip, result count, pagination summary (Showing x–y of z), search/filter title, secondary line in a table cell (user email), field hint and error, sidebar group label and caption, avatar initials, extra-small button",
  },
  {
    cls: "text-sm",
    size: "14px",
    line: "20px",
    usedBy:
      "Table cell, pagination page jumper (Page n of m), input, textarea, label, search bar and filter select (value text), field label, button, dropdown item, sidebar item, alert, dialog and sheet description, breadcrumb, page description, card body, category and product card name",
  },
  {
    cls: "text-base",
    size: "16px",
    line: "24px",
    usedBy:
      "Card title, sheet title, app name in the sidebar, image dropzone call to action",
  },
  { cls: "text-lg", size: "18px", line: "28px", usedBy: "Dialog title" },
  {
    cls: "text-2xl",
    size: "24px",
    line: "32px",
    usedBy: "Page title, Sign In heading, new room name",
  },
  { cls: "text-5xl", size: "48px", line: "1", usedBy: "Login hero headline" },
] as const;

export function TypeScaleDemo() {
  return (
    <Panel>
      <div className="flex flex-col divide-y">
        {TYPE_SCALE.map(({ cls, size, line, usedBy }) => (
          <div
            key={cls}
            className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0"
          >
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <code className="font-mono text-sm font-semibold">{cls}</code>
              <span className="font-mono text-xs text-muted-foreground">
                {size} / line-height {line}
              </span>
            </div>
            <p className={cls}>
              Office Supply System — Quick brown fox 0123456789
            </p>
            <p className="text-xs text-muted-foreground">Used by: {usedBy}</p>
          </div>
        ))}
      </div>
    </Panel>
  );
}
