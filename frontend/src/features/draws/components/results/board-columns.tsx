"use client";

import { ConsoleGrid } from "@/components/console/console-panel";
import type { DrawBoard, DrawCell, DrawStage } from "@/features/draws/types";
import { cardIndex } from "@/features/draws/utils/card-index";
import { twoDigits } from "@/lib/format";
import { useT } from "@/lib/i18n/use-t";
import { cn } from "@/lib/utils";

type BoardColumnsProps = {
  // Every board of the prize, oldest first; the last is the one on the display.
  boards: DrawBoard[];
  stage: DrawStage;
  picked: number[];
  onToggle: (position: number) => void;
};

// The prize's winners as a sheet, one column per board (Board 01, Board 02...), side by side and scrolling sideways past a few.
// On the board on the display a winner can be tapped to pick them for the reroll; while a reroll runs nothing can be picked, and
// the cards out in the middle show that they roll.
export function BoardColumns({ boards, stage, picked, onToggle }: BoardColumnsProps) {
  const current = boards.at(-1);

  return (
    <div className="flex min-h-0 flex-1 gap-3 overflow-x-auto pb-1">
      {boards.map((board) => (
        <BoardColumn key={board.id} board={board} stage={stage} live={board.id === current?.id} picked={picked} onToggle={onToggle} />
      ))}
    </div>
  );
}

function BoardColumn({ board, stage, live, picked, onToggle }: Omit<BoardColumnsProps, "boards"> & { board: DrawBoard; live: boolean }) {
  const t = useT();
  const rolling = live && stage.rerollPhase === "Rolling" ? new Set(stage.rerollPositions) : new Set<number>();
  const shown = board.cells.filter((cell) => cell.code != null || rolling.has(cell.position));

  return (
    <section
      aria-label={t("draws.results.boardColumn", { number: twoDigits(board.number) })}
      className={cn("flex min-h-0 w-72 shrink-0 flex-col gap-2 rounded-xl bg-secondary/50 p-2", live && "inset-ring inset-ring-success/35")}
    >
      <header className="flex items-center justify-between gap-2 px-2 pt-1">
        <b className="text-base font-semibold">{t("draws.results.boardColumn", { number: twoDigits(board.number) })}</b>
        <span className="flex items-center gap-2">
          {live && <span className="rounded-full bg-success-subtle px-2 py-0.5 text-2xs font-semibold tracking-wide text-success uppercase">{t("draws.show.onScreen")}</span>}
          <span className="text-xs text-muted-foreground tabular-nums">{t("draws.results.boardCount", { count: twoDigits(board.revealedCount), total: twoDigits(board.cells.length) })}</span>
        </span>
      </header>
      {shown.length === 0 ? (
        <p className="px-2 py-6 text-center text-sm text-dim">{t("draws.results.noWinners")}</p>
      ) : (
        <ConsoleGrid className="auto-rows-min gap-1 overflow-y-auto">
          {shown.map((cell) => (
            <WinnerRow
              key={cell.position}
              cell={cell}
              index={cardIndex(board.base, cell.position)}
              pickable={live}
              picked={live && picked.includes(cell.position)}
              rolling={rolling.has(cell.position)}
              locked={stage.rerollPhase != null}
              onToggle={() => onToggle(cell.position)}
            />
          ))}
        </ConsoleGrid>
      )}
    </section>
  );
}

type WinnerRowProps = {
  cell: DrawCell;
  index: string;
  // On the board on the display: may be picked for the reroll.
  pickable: boolean;
  picked: boolean;
  rolling: boolean;
  // A reroll is running: no picking.
  locked: boolean;
  onToggle: () => void;
};

function WinnerRow({ cell, index, pickable, picked, rolling, locked, onToggle }: WinnerRowProps) {
  const t = useT();
  const name = rolling ? t("draws.results.rolling") : (cell.name || t("draws.results.codeLabel", { code: cell.code! }));
  const badge = picked ? t("draws.results.cancelBadge") : rolling ? "↻" : cell.rerollCount > 0 ? `↻${cell.rerollCount}` : "";
  const aria = t("draws.results.cardAria", { index, name });

  return (
    <button
      type="button"
      aria-pressed={pickable ? picked : undefined}
      aria-label={picked ? t("draws.results.pickedAria", { card: aria }) : aria}
      disabled={!pickable || locked || rolling}
      onClick={onToggle}
      className={cn(
        "grid min-w-0 grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-2 rounded-lg bg-secondary px-3 py-1.5 text-left transition-colors outline-none",
        "enabled:hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary disabled:cursor-default",
        cell.rerollCount > 0 && !picked && !rolling && "shadow-[inset_0.25rem_0_0_var(--color-info)]",
        rolling && "bg-warning-subtle inset-ring inset-ring-warning/70",
        picked && "bg-destructive/15 inset-ring inset-ring-destructive/80",
      )}
    >
      <span className={cn("text-2xs text-dim tabular-nums", picked && "text-destructive")}>{index}</span>
      <span className="min-w-0">
        <span className={cn("block truncate text-sm leading-snug font-semibold", rolling && "text-warning", picked && "line-through decoration-destructive")}>{name}</span>
        <span className="block truncate font-mono text-2xs text-muted-foreground">{rolling ? "· · ·" : cell.code}</span>
      </span>
      <span className={cn("text-2xs font-bold tracking-wide text-info uppercase", picked && "text-destructive", rolling && "text-warning")}>{badge}</span>
    </button>
  );
}
