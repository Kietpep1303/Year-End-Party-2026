"use client";

import { useEffect, useState } from "react";
import { Grid2x2CheckIcon, Grid2x2PlusIcon, RotateCcwIcon } from "lucide-react";
import { toast } from "sonner";

import { ConsoleKey } from "@/components/console/console-key";
import { ConsoleKeyGroup } from "@/components/console/console-key-group";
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

// New Board, in two steps on two keys stacked in one card, so the operator picks the moment of each: In makes the next board and
// puts its page up on the display ("GIẢI KHUYẾN KHÍCH · LƯỢT 2"), Out takes the page down and the board comes in to draw on.
export function NewBoardKeys({ boardNumber, boardIntro, disabled, number, className }: NewBoardKeysProps & { number: string; className?: string }) {
  const t = useT();
  const updateStage = useUpdateStage({ onError: showError });
  const createBoard = useCreateBoard({ onError: showError });
  const up = boardNumber != null && boardIntro;
  const current = twoDigits(boardNumber ?? 0);
  const next = twoDigits((boardNumber ?? 0) + 1);

  return (
    <ConsoleKeyGroup
      label={t("draws.pad.newBoardLabel")}
      number={number}
      className={className}
      keys={[
        {
          title: t("draws.pad.in"),
          sub: t("draws.pad.newBoardInSub", { number: next }),
          icon: <Grid2x2PlusIcon />,
          pressed: up,
          disabled: disabled || createBoard.isPending,
          onClick: () => createBoard.mutate(),
        },
        {
          title: t("draws.pad.out"),
          sub: boardNumber == null ? t("draws.pad.noBoard") : up ? t("draws.pad.newBoardOutSub", { number: current }) : t("draws.pad.newBoardOutDone", { number: current }),
          icon: <Grid2x2CheckIcon />,
          disabled: disabled || !up || updateStage.isPending,
          onClick: () => updateStage.mutate({ boardIntro: false }),
        },
      ]}
    />
  );
}

// Clear Results: a new round from board 01. The first press arms it (red) for a few seconds, the second clears.
export function ClearResultsKey({ disabled, number, className }: { disabled: boolean; number: string; className?: string }) {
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
      number={number}
      className={className}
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
