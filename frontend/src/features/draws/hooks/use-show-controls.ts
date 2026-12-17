"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { paths } from "@/config/paths";
import { useUpdateStage } from "@/features/draws/api/update-stage";
import { SHOW_ACTIONS, SHOW_SCENES, type ShowAction, sectionOf, showActionIndex } from "@/features/draws/components/control/show-script";
import type { LiveState } from "@/features/draws/types";
import { useKeyPress } from "@/hooks/use-key-press";
import { getErrorMessage } from "@/lib/api-error";

// The Home page's controls: an action runs itself (a draw scene's action, 4.1 or 6.1, also opens the draw's pages), Next and Back
// walk the actions in order, Replay runs the one on screen again, Freeze holds its frame. At a draw scene Next opens the draw's
// pages. Keys: 0–6 a scene from its first action, Space / PgDn / → / ↓ / Enter next, PgUp / ← / ↑ back, R replay, P freeze.
export function useShowControls(state: LiveState) {
  const router = useRouter();
  const { stage } = state;
  const updateStage = useUpdateStage({ onError: (error) => toast.error(getErrorMessage(error)) });
  const index = showActionIndex(stage);
  const current = SHOW_ACTIONS[index];
  const next = SHOW_ACTIONS[index + 1] ?? null;
  const onDraw = current.cue === "Board";
  const section = sectionOf(current);
  // While a reroll runs the board must stay: only the board on screen may be sent again.
  const rerolling = stage.rerollPhase != null;
  const canRun = (action: ShowAction) => !rerolling || (action.cue === "Board" && action.tier === stage.prizeTier);

  const run = (target: number) => {
    const action = SHOW_ACTIONS[target];
    if (!action || !canRun(action)) return;
    // A prize's scenes put their prize on the stage: Prize shows it, and Board fires cards that win it.
    updateStage.mutate({ showCue: action.cue, ...(action.tier && action.tier !== stage.prizeTier && { prizeTier: action.tier }) });
  };
  const runScene = (scene: number) => run(SHOW_ACTIONS.findIndex((action) => action.scene === scene));
  const openDraw = () => router.push(paths.control.draw.controller.getHref());
  // A draw scene's action: its board on the big screen (unless it is there already), then the draw's pages.
  const runAction = (target: number) => {
    const action = SHOW_ACTIONS[target];
    if (!action?.opensDraw) return run(target);
    if (!canRun(action)) return;
    if (target !== index) run(target);
    openDraw();
  };
  const goNext = () => (onDraw ? openDraw() : run(index + 1));
  const back = () => index > 0 && run(index - 1);
  const replay = () => run(index);
  const freeze = () => !onDraw && updateStage.mutate({ showPaused: !stage.showPaused });

  useKeyPress([" ", "PageDown", "ArrowRight", "ArrowDown", "Enter"], goNext);
  useKeyPress(["PageUp", "ArrowLeft", "ArrowUp"], back);
  useKeyPress(["r"], replay);
  useKeyPress(["p"], freeze);
  useKeyPress(
    SHOW_SCENES.map((scene) => String(scene.scene)),
    (event) => runScene(Number(event.key)),
  );

  return {
    index,
    current,
    section,
    next,
    onDraw,
    paused: stage.showPaused && !onDraw,
    rerolling,
    elapsed: useElapsedSeconds(stage.showCueAt, stage.showPaused),
    canRun,
    runAction,
    runScene,
    openDraw,
    goNext,
    back,
    replay,
    freeze,
    canBack: index > 0 && !rerolling,
  };
}

// Whole seconds since `since`, ticking twice a second; held while frozen.
function useElapsedSeconds(since: string, frozen: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (frozen) return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [frozen]);
  return Math.max(0, Math.floor((now - Date.parse(since)) / 1000));
}
