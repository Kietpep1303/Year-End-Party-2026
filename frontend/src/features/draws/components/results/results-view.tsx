"use client";

import { useState } from "react";
import { CircleAlert, LayoutGridIcon } from "lucide-react";

import { ConsoleCell, ConsoleGrid, ConsoleNote } from "@/components/console/console-panel";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { useDrawResults } from "@/features/draws/api/get-draw-results";
import { RequireLiveState } from "@/features/draws/components/require-live-state";
import type { DrawBoard, LiveState } from "@/features/draws/types";
import { getErrorMessage } from "@/lib/api-error";
import { twoDigits } from "@/lib/format";
import { useT } from "@/lib/i18n/use-t";

import { BoardColumns } from "./board-columns";
import { REROLL_MAX, RerollCell } from "./reroll-cell";
import { ReplacedCell } from "./replaced-cell";

// The Lucky Draw's Results page: the winners of the prize on the stage, one column per board, then the reroll of absent winners
// on the board on the display (cancel, stop, send back) and who replaced whom. Fills the window.
export function ResultsView() {
  return <RequireLiveState>{(state) => <Results state={state} />}</RequireLiveState>;
}

function Results({ state }: { state: LiveState }) {
  const t = useT();
  const [picked, setPicked] = useState<number[]>([]);
  const { board, stage, round, prizes } = state;
  // The earlier boards come from the server, again whenever the board on the display changes; that one is the live state's.
  const results = useDrawResults(stage.prizeTier, `${round?.number ?? 0}:${board?.id ?? "none"}`);
  const boards: DrawBoard[] = [...(results.data?.boards ?? []).filter((item) => item.id !== board?.id && (!board || item.number < board.number)), ...(board ? [board] : [])];
  const prize = prizes.find((item) => item.tier === stage.prizeTier)?.displayName ?? "";
  const winners = boards.reduce((sum, item) => sum + item.revealedCount, 0);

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
    <ConsoleGrid className="flex-1 grid-cols-[minmax(0,1fr)_minmax(19rem,0.4fr)] grid-rows-[auto_minmax(0,1fr)]">
      <ConsoleCell label={t("draws.results.sheetLabel")} number={twoDigits(boards.length)} title={t("draws.results.sheetTitle", { prize, count: winners })} className="row-span-2">
        {results.isError && (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>{t("draws.results.couldNotLoad")}</AlertTitle>
            <AlertDescription>{getErrorMessage(results.error)}</AlertDescription>
          </Alert>
        )}
        <BoardColumns boards={boards} stage={stage} picked={pickedNow} onToggle={toggle} />
        <ConsoleNote>{t("draws.results.pickHint")}</ConsoleNote>
      </ConsoleCell>
      <RerollCell stage={stage} picked={pickedNow} onPicked={setPicked} />
      <ReplacedCell board={board} rerolls={state.rerolls} />
    </ConsoleGrid>
  );
}

const isDrawn = (board: DrawBoard, position: number) => board.cells.some((cell) => cell.position === position && cell.code != null);
