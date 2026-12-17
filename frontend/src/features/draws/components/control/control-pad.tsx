"use client";

import { useEffect, useRef } from "react";
import { ArrowDownToLineIcon, ArrowUpToLineIcon, Grid2x2Icon, Grid2x2XIcon } from "lucide-react";
import { toast } from "sonner";

import { ConsoleKeyGroup } from "@/components/console/console-key-group";
import { ConsoleGrid } from "@/components/console/console-panel";
import { useUpdateStage } from "@/features/draws/api/update-stage";
import { RequireLiveState } from "@/features/draws/components/require-live-state";
import type { LiveState } from "@/features/draws/types";
import { useKeyPress } from "@/hooks/use-key-press";
import { getErrorMessage } from "@/lib/api-error";
import { useT } from "@/lib/i18n/use-t";

import { ClearResultsKey, NewBoardKeys } from "./board-keys";
import { DRAW_PRIZE_TIERS, isDrawPrizeTier } from "./show-script";
import { FireKey } from "./fire-key";
import { StatusCell } from "./status-cell";

// The Lucky Draw's Controller page, for the draw scene on screen (04 the consolation prize, 06 the fourth): the scene picks the
// prize, so no key does. A row of cards that fills the window: the header In / Out, the board In / Out, New Board In / Out and
// the fire key; under them the status and Clear Results. H and B toggle the header and the board.
export function ControlPad() {
  return <RequireLiveState>{(state) => <Pad state={state} />}</RequireLiveState>;
}

function Pad({ state }: { state: LiveState }) {
  const t = useT();
  const { board, stage } = state;
  const rerolling = stage.rerollPhase != null;
  const updateStage = useUpdateStage({ onError: (error) => toast.error(getErrorMessage(error)) });
  const { mutate: patchStage } = updateStage;
  // The board here draws a prize of the show: a prize left on the plate from elsewhere goes back to the first one, asked once
  // (the live state may come back after the request ends).
  const askedTier = useRef(false);
  useEffect(() => {
    if (isDrawPrizeTier(stage.prizeTier)) askedTier.current = false;
    else if (!rerolling && !askedTier.current) {
      askedTier.current = true;
      patchStage({ prizeTier: DRAW_PRIZE_TIERS[0] }, { onError: () => (askedTier.current = false) });
    }
  }, [stage.prizeTier, rerolling, patchStage]);
  const showHeader = (headerVisible: boolean) => updateStage.mutate({ headerVisible });
  // The board stays while the rerolled cards are out in the middle.
  const showBoard = (boardVisible: boolean) => !rerolling && updateStage.mutate({ boardVisible });

  useKeyPress(["h"], () => showHeader(!stage.headerVisible));
  useKeyPress(["b"], () => showBoard(!stage.boardVisible));

  return (
    <ConsoleGrid className="flex-1 grid-cols-4 grid-rows-[minmax(0,1fr)_auto]">
      <ConsoleKeyGroup
        label={t("draws.pad.headerLabel")}
        number="01"
        keys={[
          { title: t("draws.pad.in"), sub: t("draws.pad.headerInSub"), icon: <ArrowDownToLineIcon />, pressed: stage.headerVisible, onClick: () => showHeader(true) },
          { title: t("draws.pad.out"), sub: t("draws.pad.headerOutSub"), icon: <ArrowUpToLineIcon />, pressed: !stage.headerVisible, onClick: () => showHeader(false) },
        ]}
      />
      <ConsoleKeyGroup
        label={t("draws.pad.boardLabel")}
        number="02"
        keys={[
          { title: t("draws.pad.in"), sub: t("draws.pad.boardInSub"), icon: <Grid2x2Icon />, pressed: stage.boardVisible, disabled: rerolling, onClick: () => showBoard(true) },
          { title: t("draws.pad.out"), sub: t("draws.pad.boardOutSub"), icon: <Grid2x2XIcon />, pressed: !stage.boardVisible, disabled: rerolling, onClick: () => showBoard(false) },
        ]}
      />
      <NewBoardKeys number="03" boardNumber={board?.number ?? null} boardIntro={stage.boardIntro} disabled={rerolling} />
      <FireKey state={state} number="04" />
      <StatusCell state={state} className="col-span-3" />
      <ClearResultsKey number="05" disabled={rerolling} />
    </ConsoleGrid>
  );
}
