"use client";

import { ArrowDownToLineIcon, ArrowUpToLineIcon, Grid2x2Icon, Grid2x2XIcon } from "lucide-react";
import { toast } from "sonner";

import { ConsoleKey } from "@/components/console/console-key";
import { ConsoleGrid } from "@/components/console/console-panel";
import { TierSwatch } from "@/components/data-display/tier-swatch";
import { useUpdateStage } from "@/features/draws/api/update-stage";
import { RequireLiveState } from "@/features/draws/components/require-live-state";
import type { LiveState } from "@/features/draws/types";
import { useKeyPress } from "@/hooks/use-key-press";
import { getErrorMessage } from "@/lib/api-error";
import { useT } from "@/lib/i18n/use-t";
import { PRIZE_TIER_MARKS } from "@/types/api";

import { ClearResultsKey, NewBoardKeys } from "./board-keys";
import { FireKey } from "./fire-key";
import { StatusCell } from "./status-cell";

// The Control page: a 6×3 pad of keys that fills the window. The fire key (2×2), the header and the board in and out, New Board out / in,
// Clear Results, the status, and one key per prize for the header's plate. H and B toggle the header and the board.
export function ControlPad() {
  return <RequireLiveState>{(state) => <Pad state={state} />}</RequireLiveState>;
}

function Pad({ state }: { state: LiveState }) {
  const t = useT();
  const { board, stage } = state;
  const rerolling = stage.rerollPhase != null;
  const updateStage = useUpdateStage({ onError: (error) => toast.error(getErrorMessage(error)) });
  const showHeader = (headerVisible: boolean) => updateStage.mutate({ headerVisible });
  // The board stays while the rerolled cards are out in the middle.
  const showBoard = (boardVisible: boolean) => !rerolling && updateStage.mutate({ boardVisible });

  useKeyPress(["h"], () => showHeader(!stage.headerVisible));
  useKeyPress(["b"], () => showBoard(!stage.boardVisible));

  const stageKeys = [
    { label: t("draws.pad.headerLabel"), title: t("draws.pad.headerIn"), sub: t("draws.pad.headerInSub"), Icon: ArrowDownToLineIcon, on: stage.headerVisible, set: () => showHeader(true), disabled: false },
    { label: t("draws.pad.headerLabel"), title: t("draws.pad.headerOut"), sub: t("draws.pad.headerOutSub"), Icon: ArrowUpToLineIcon, on: !stage.headerVisible, set: () => showHeader(false), disabled: false },
    { label: t("draws.pad.boardLabel"), title: t("draws.pad.boardIn"), sub: t("draws.pad.boardInSub"), Icon: Grid2x2Icon, on: stage.boardVisible, set: () => showBoard(true), disabled: rerolling },
    { label: t("draws.pad.boardLabel"), title: t("draws.pad.boardOut"), sub: t("draws.pad.boardOutSub"), Icon: Grid2x2XIcon, on: !stage.boardVisible, set: () => showBoard(false), disabled: rerolling },
  ];

  return (
    <ConsoleGrid className="flex-1 grid-cols-6 grid-rows-3">
      <FireKey state={state} className="col-span-2 row-span-2" />
      {stageKeys.map((key, index) => (
        <ConsoleKey
          key={key.title}
          label={key.label}
          number={String(index + 2).padStart(2, "0")}
          art={<key.Icon strokeWidth={1.5} />}
          title={key.title}
          sub={key.sub}
          pressed={key.on}
          disabled={key.disabled}
          onClick={key.set}
        />
      ))}
      <NewBoardKeys boardNumber={board?.number ?? null} boardIntro={stage.boardIntro} disabled={rerolling} />
      <ClearResultsKey disabled={rerolling} />
      <StatusCell state={state} className="col-span-2" />
      {state.prizes.map((prize) => {
        const tierName = t(`prizes.tiers.${prize.tier}`);
        return (
          <ConsoleKey
            key={prize.tier}
            label={t("draws.pad.prizeLabel")}
            number={PRIZE_TIER_MARKS[prize.tier]}
            art={<TierSwatch tier={prize.tier} className="mt-2 h-7 w-full" />}
            title={tierName}
            sub={prize.displayName}
            pressed={stage.prizeTier === prize.tier}
            aria-label={t("draws.pad.showPrize", { name: tierName })}
            onClick={() => stage.prizeTier !== prize.tier && updateStage.mutate({ prizeTier: prize.tier })}
          />
        );
      })}
    </ConsoleGrid>
  );
}
