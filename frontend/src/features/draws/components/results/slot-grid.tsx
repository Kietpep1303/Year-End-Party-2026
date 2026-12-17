"use client";

import { ConsoleGrid } from "@/components/console/console-panel";
import type { DrawBoard, DrawCell, DrawStage } from "@/features/draws/types";
import { cardIndex } from "@/features/draws/utils/card-index";
import { useT } from "@/lib/i18n/use-t";
import { cn } from "@/lib/utils";

type SlotGridProps = {
  board: DrawBoard;
  stage: DrawStage;
  picked: number[];
  onToggle: (position: number) => void;
};

// The board's cards, five a row as on the screen, filling the cell. A fired card can be tapped to pick its winner for the
// reroll; while a reroll runs nothing can be picked, and the cards out in the middle show that they roll.
export function SlotGrid({ board, stage, picked, onToggle }: SlotGridProps) {
  const rolling = stage.rerollPhase === "Rolling" ? new Set(stage.rerollPositions) : new Set<number>();
  const rows = Math.max(1, Math.ceil(board.cells.length / 5));

  return (
    <ConsoleGrid className="flex-1 grid-cols-5 gap-1.5" style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}>
      {board.cells.map((cell) => (
        <Slot
          key={cell.position}
          cell={cell}
          index={cardIndex(board.base, cell.position)}
          picked={picked.includes(cell.position)}
          rolling={rolling.has(cell.position)}
          locked={stage.rerollPhase != null}
          onToggle={() => onToggle(cell.position)}
        />
      ))}
    </ConsoleGrid>
  );
}

type SlotProps = {
  cell: DrawCell;
  index: string;
  picked: boolean;
  rolling: boolean;
  // A reroll is running: no picking.
  locked: boolean;
  onToggle: () => void;
};

function Slot({ cell, index, picked, rolling, locked, onToggle }: SlotProps) {
  const t = useT();
  const fired = cell.code != null;
  const name = rolling ? t("draws.results.rolling") : !fired ? t("draws.results.notFired") : (cell.name ?? t("draws.results.codeLabel", { code: cell.code! }));
  const badge = picked ? t("draws.results.cancelBadge") : rolling ? "↻" : cell.rerollCount > 0 ? `↻${cell.rerollCount}` : "";
  const aria = fired ? t("draws.results.cardAria", { index, name }) : t("draws.results.cardNotFiredAria", { index });

  return (
    <button
      type="button"
      aria-pressed={picked}
      aria-label={picked ? t("draws.results.pickedAria", { card: aria }) : aria}
      disabled={!fired || locked}
      onClick={onToggle}
      className={cn(
        "grid min-h-0 min-w-0 grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-2 overflow-hidden rounded-lg bg-secondary px-3 text-left transition-colors outline-none",
        "enabled:hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary disabled:cursor-default",
        cell.rerollCount > 0 && !picked && !rolling && "shadow-[inset_0.25rem_0_0_var(--color-info)]",
        rolling && "bg-warning-subtle inset-ring inset-ring-warning/70",
        picked && "bg-destructive/15 inset-ring inset-ring-destructive/80",
      )}
    >
      <span className={cn("text-2xs text-dim tabular-nums", picked && "text-destructive")}>{index}</span>
      <span className="min-w-0">
        <span className={cn("block truncate text-sm leading-snug font-semibold", !fired && !rolling && "text-placeholder", rolling && "text-warning", picked && "line-through decoration-destructive")}>
          {name}
        </span>
        <span className={cn("block truncate font-mono text-2xs text-muted-foreground", !fired && "text-placeholder")}>{rolling ? "· · ·" : (cell.code ?? "—")}</span>
      </span>
      <span className={cn("text-2xs font-bold tracking-wide text-info uppercase", picked && "text-destructive", rolling && "text-warning")}>{badge}</span>
    </button>
  );
}
