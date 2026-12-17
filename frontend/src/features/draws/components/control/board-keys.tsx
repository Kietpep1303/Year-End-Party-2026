"use client";

import { useEffect, useState } from "react";
import { RotateCcwIcon } from "lucide-react";
import { toast } from "sonner";

import { ConsoleKey } from "@/components/console/console-key";
import { ConsoleGrid } from "@/components/console/console-panel";
import { useCreateBoard } from "@/features/draws/api/create-board";
import { useResetDraws } from "@/features/draws/api/reset-draws";
import { useUpdateStage } from "@/features/draws/api/update-stage";
import { getErrorMessage } from "@/lib/api-error";
import { twoDigits } from "@/lib/format";
import { useT } from "@/lib/i18n/use-t";

// How long Clear Results waits for its second press.
const ARM_MS = 4000;

const showError = (error: unknown) => toast.error(getErrorMessage(error));

type NewBoardKeysProps = {
  boardNumber: number | null;
  boardIntro: boolean;
  disabled: boolean;
};

// New Board, in two steps on two keys stacked in one cell, so the operator picks the moment of each: In makes the next board
// and puts its page up on the display ("BẢNG 02 · 50 NGƯỜI TRÚNG"), Out takes the page down and the board comes in to draw on.
export function NewBoardKeys({ boardNumber, boardIntro, disabled }: NewBoardKeysProps) {
  const t = useT();
  const updateStage = useUpdateStage({ onError: showError });
  const createBoard = useCreateBoard({ onError: showError });
  const up = boardNumber != null && boardIntro;
  const current = twoDigits(boardNumber ?? 0);
  const next = twoDigits((boardNumber ?? 0) + 1);

  return (
    <ConsoleGrid className="min-w-0 grid-rows-2">
      <ConsoleKey
        label={t("draws.pad.newBoardOutLabel")}
        number="06"
        title={t("draws.pad.newBoardOut")}
        sub={boardNumber == null ? t("draws.pad.noBoard") : up ? t("draws.pad.newBoardOutSub", { number: current }) : t("draws.pad.newBoardOutDone", { number: current })}
        className="pt-10 pb-4"
        disabled={disabled || !up || updateStage.isPending}
        onClick={() => updateStage.mutate({ boardIntro: false })}
      />
      <ConsoleKey
        label={t("draws.pad.newBoardInLabel")}
        number="06"
        title={t("draws.pad.newBoardIn")}
        sub={t("draws.pad.newBoardInSub", { number: next })}
        className="pt-10 pb-4"
        disabled={disabled || createBoard.isPending}
        onClick={() => createBoard.mutate()}
      />
    </ConsoleGrid>
  );
}

// Clear Results: a new round from board 01. The first press arms it (red) for a few seconds, the second clears.
export function ClearResultsKey({ disabled }: { disabled: boolean }) {
  const t = useT();
  const [armed, setArmed] = useState(false);
  const resetDraws = useResetDraws({ onError: showError, onSuccess: () => toast.success(t("draws.pad.cleared")) });

  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(false), ARM_MS);
    return () => clearTimeout(timer);
  }, [armed]);

  return (
    <ConsoleKey
      tone={armed ? "armed" : "default"}
      label={t("draws.pad.results")}
      number="07"
      art={<RotateCcwIcon strokeWidth={1.5} />}
      title={armed ? t("draws.pad.pressAgain") : t("draws.pad.clearResults")}
      sub={armed ? t("draws.pad.clearArmedSub") : t("draws.pad.clearSub")}
      disabled={disabled || resetDraws.isPending}
      onClick={() => {
        if (!armed) return setArmed(true);
        setArmed(false);
        resetDraws.mutate();
      }}
    />
  );
}
