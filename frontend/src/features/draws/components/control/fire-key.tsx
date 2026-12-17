"use client";

import { CrosshairIcon } from "lucide-react";

import { ConsoleKey } from "@/components/console/console-key";
import type { LiveState } from "@/features/draws/types";
import { useHoldFire } from "@/features/draws/hooks/use-hold-fire";
import { useT } from "@/lib/i18n/use-t";

type FireKeyProps = {
  state: LiveState;
  number: string;
  className?: string;
};

// The red key: hold it (or Space, or a clicker's Next) and the cards are fired one after another at the set rate; a tap fires
// one. Off while there is nothing to fire: a show scene on screen, no board, the page before the board up, a hidden board, a finished one, or a reroll on screen.
export function FireKey({ state, number, className }: FireKeyProps) {
  const t = useT();
  const { board, stage, settings } = state;
  const blocked =
    stage.showCue !== "Board"
      ? "showRunning"
      : !board
        ? "noBoard"
        : stage.boardIntro
          ? "introUp"
          : !stage.boardVisible
            ? "boardHidden"
            : board.phase === "Empty"
              ? "nobodyLeft"
              : board.phase === "Done"
                ? "boardDone"
                : null;
  const enabled = blocked == null && stage.rerollPhase == null;
  const { holding, start, stop } = useHoldFire({ enabled });

  const title = holding
    ? t("draws.pad.firing")
    : blocked
      ? t(`draws.pad.${blocked}`)
      : t("draws.pad.holdToFire");
  const sub =
    blocked === "showRunning"
      ? t("draws.pad.goToBoardScene")
      : blocked === "introUp"
        ? t("draws.pad.introUpSub")
        : blocked === "boardHidden"
          ? t("draws.pad.showBoardFirst")
          : blocked
            ? t("draws.pad.newBoardFirst")
            : t("draws.pad.fireSub", { rate: settings.firePerSecond });
  const isFireKey = (key: string) => key === " " || key === "Enter";

  return (
    <ConsoleKey
      tone="fire"
      active={holding}
      label={t("draws.pad.fireLabel")}
      number={number}
      art={<CrosshairIcon strokeWidth={1.5} />}
      title={title}
      sub={sub}
      aria-label={t("draws.pad.fireAria")}
      disabled={!enabled}
      className={className}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        start();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onContextMenu={(event) => event.preventDefault()}
      // Space or Enter on the focused key holds it too (the page's own key listener leaves a focused button alone).
      onKeyDown={(event) => {
        if (!isFireKey(event.key)) return;
        event.preventDefault();
        if (!event.repeat) start();
      }}
      onKeyUp={(event) => isFireKey(event.key) && stop()}
    />
  );
}
