"use client";

import { useState } from "react";
import { LayoutGridIcon } from "lucide-react";

import { ConsoleCell, ConsoleGrid } from "@/components/console/console-panel";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { RequireLiveState } from "@/features/draws/components/require-live-state";
import type { DrawBoard, LiveState } from "@/features/draws/types";
import { twoDigits } from "@/lib/format";
import { useT } from "@/lib/i18n/use-t";

import { REROLL_MAX, RerollCell } from "./reroll-cell";
import { ReplacedCell } from "./replaced-cell";
import { SlotGrid } from "./slot-grid";

// The Results page: the board's winners as slots (tap the ones who did not come up), the reroll (cancel, stop, send back) and
// who replaced whom. Fills the window.
export function ResultsView() {
  return <RequireLiveState>{(state) => <Results state={state} />}</RequireLiveState>;
}

function Results({ state }: { state: LiveState }) {
  const t = useT();
  const [picked, setPicked] = useState<number[]>([]);
  const { board, stage } = state;

  if (!board) {
    return (
      <ConsoleGrid className="flex-1">
        <ConsoleCell label={t("draws.results.label")} number="01" className="justify-center">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <LayoutGridIcon />
              </EmptyMedia>
              <EmptyTitle>{t("draws.results.noBoard")}</EmptyTitle>
              <EmptyDescription>{t("draws.results.noBoardHint")}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        </ConsoleCell>
      </ConsoleGrid>
    );
  }

  // Only picks that can still be rerolled count (a new board, or a reroll, may have changed them).
  const pickedNow = stage.rerollPhase == null ? picked.filter((position) => isDrawn(board, position)) : [];
  const toggle = (position: number) =>
    setPicked(pickedNow.includes(position) ? pickedNow.filter((p) => p !== position) : pickedNow.length < REROLL_MAX ? [...pickedNow, position] : pickedNow);

  return (
    // The reroll cell as tall as it needs, the replaced list takes the rest (and scrolls inside).
    <ConsoleGrid className="flex-1 grid-cols-[2.4fr_1fr] grid-rows-[auto_minmax(0,1fr)]">
      <ConsoleCell
        label={t("draws.results.label")}
        number="01"
        title={t("draws.results.title", { board: twoDigits(board.number), count: twoDigits(board.revealedCount), total: twoDigits(board.cells.length) })}
        className="row-span-2"
      >
        <SlotGrid board={board} stage={stage} picked={pickedNow} onToggle={toggle} />
      </ConsoleCell>
      <RerollCell stage={stage} picked={pickedNow} onPicked={setPicked} />
      <ReplacedCell board={board} rerolls={state.rerolls} />
    </ConsoleGrid>
  );
}

const isDrawn = (board: DrawBoard, position: number) => board.cells.some((cell) => cell.position === position && cell.code != null);
