"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { paths } from "@/config/paths";
import { useUpdateStage } from "@/features/draws/api/update-stage";
import { DRAW_SCENE, SHOW_ACTIONS, SHOW_SCENES } from "@/features/draws/components/control/show-script";
import type { LiveState } from "@/features/draws/types";
import { useKeyPress } from "@/hooks/use-key-press";
import { getErrorMessage } from "@/lib/api-error";

// The Scenes page's controls, as on the design's Control 11: a scene runs its first action, an action runs itself, Next and
// Back walk the actions in order, Replay runs the one on screen again, Freeze holds its frame. At Scene 04 Next opens the draw
// page. Keys: 0–4 a scene, Space / PgDn / → / ↓ / Enter next, PgUp / ← / ↑ back, R replay, P freeze.
export function useShowControls(state: LiveState) {
  const router = useRouter();
  const { stage } = state;
  const updateStage = useUpdateStage({ onError: (error) => toast.error(getErrorMessage(error)) });
  const index = Math.max(0, SHOW_ACTIONS.findIndex((action) => action.cue === stage.showCue));
  const current = SHOW_ACTIONS[index];
  const next = SHOW_ACTIONS[index + 1] ?? null;
  const onDraw = current.scene === DRAW_SCENE;
  // While a reroll runs the board must stay: only the draw's own action may be sent.
  const rerolling = stage.rerollPhase != null;

  const run = (target: number) => {
    const action = SHOW_ACTIONS[target];
    if (!action || (rerolling && action.scene !== DRAW_SCENE)) return;
    // Coming from the first prize, the board opens on that prize.
    updateStage.mutate({ showCue: action.cue, ...(action.cue === "Board" && stage.showCue === "Prize" && { prizeTier: "Consolation" }) });
  };
  const runScene = (scene: number) => run(SHOW_ACTIONS.findIndex((action) => action.scene === scene));
  const openDraw = () => {
    if (!onDraw) runScene(DRAW_SCENE);
    router.push(paths.control.draw.getHref());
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
    next,
    onDraw,
    paused: stage.showPaused && !onDraw,
    rerolling,
    elapsed: useElapsedSeconds(stage.showCueAt, stage.showPaused),
    run,
    runScene,
    openDraw,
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
