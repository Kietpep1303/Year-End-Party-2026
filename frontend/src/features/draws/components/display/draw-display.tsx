"use client";

import { useEffect, useRef } from "react";

import { useLiveState } from "@/features/draws/api/get-live-state";
import { showActionOf } from "@/features/draws/components/control/show-script";
import { useLiveStream } from "@/features/draws/hooks/use-live-stream";
import { useStageScale } from "@/features/draws/hooks/use-stage-scale";
import type { LiveState } from "@/features/draws/types";
import type { PrizeTier } from "@/types/api";
import { useT } from "@/lib/i18n/use-t";
import { cn } from "@/lib/utils";

import { barlowCondensed, beVietnamPro, lilitaOne } from "./display-fonts";
import { DisplayHeader } from "./display-header";
import { setDisplayFonts } from "./engine/canvas";
import { SCREEN_HEIGHT, SCREEN_WIDTH } from "./engine/layout";
import { DrawScene } from "./engine/scene";
import { SHOWCASE_PRIZES } from "./engine/show/layout";
import { headerOnScreen, introOnScreen, onBoardScene, syncScene } from "./scene-sync";

const upper = (text: string) => text.toLocaleUpperCase("vi");

// A prize in words on the big screen: the consolation prize in full ("Giải khuyến khích"), the others by their tier.
const prizeTitle = (t: ReturnType<typeof useT>, tier: PrizeTier) => (tier === "Consolation" ? t("draws.show.prizeTitle") : t(`prizes.tiers.${tier}`));

// The big screen: one 1920 × 1080 stage scaled to the window (letterboxed in black), the three.js scene on a canvas and the
// header over it (in the board's scene only). It only shows the live state; the control panel's scenes and the fire key drive it
// through the backend.
export function DrawDisplay() {
  const t = useT();
  useLiveStream("display");
  const live = useLiveState();
  const scale = useStageScale(SCREEN_WIDTH, SCREEN_HEIGHT);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasBoxRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<DrawScene | null>(null);
  const shownRef = useRef<LiveState | null>(null);

  // One scene for the life of the page, on a canvas of its own: a WebGL context is lost on dispose, so a remount (React's
  // StrictMode mounts twice in dev) gets a fresh canvas.
  useEffect(() => {
    const box = canvasBoxRef.current;
    if (!box) return;
    const canvas = document.createElement("canvas");
    canvas.className = "block h-full w-full";
    box.appendChild(canvas);
    setDisplayFonts({ condensed: barlowCondensed.style.fontFamily, vietnam: beVietnamPro.style.fontFamily, rounded: lilitaOne.style.fontFamily });
    const scene = new DrawScene(canvas, stageRef.current);
    sceneRef.current = scene;
    // The browser lets audio start only after a click or a key on the page.
    const unlock = () => scene.unlockSound();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      scene.dispose();
      canvas.remove();
      sceneRef.current = null;
      shownRef.current = null;
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !live.data || live.data === shownRef.current) return;
    syncScene(scene, shownRef.current, live.data);
    shownRef.current = live.data;
  }, [live.data]);

  // Each prize's scene (03, 05) shows its title, and its name as the operator typed it (drawn again only when they change).
  const prizes = live.data?.prizes;
  useEffect(() => {
    SHOWCASE_PRIZES.forEach((tier) => {
      const name = prizes?.find((item) => item.tier === tier)?.displayName ?? "";
      sceneRef.current?.setShowPrizeText(tier, upper(prizeTitle(t, tier)), upper(name));
    });
  }, [prizes, t]);

  // The page before a board: "GIẢI KHUYẾN KHÍCH · LƯỢT 2", the prize on screen on top.
  const introTier = live.data?.stage.prizeTier;
  const introPrize = introTier ? prizeTitle(t, introTier) : "";
  const introBoard = t("draws.boardIntro.board");
  useEffect(() => {
    sceneRef.current?.setBoardIntroWords({ prize: upper(introPrize), board: upper(introBoard) });
  }, [introPrize, introBoard]);

  const state = live.data;
  const cells = state?.board?.cells ?? [];
  const prize = state?.prizes.find((item) => item.tier === state.stage.prizeTier);
  const onBoard = state ? onBoardScene(state) : true;
  const label = !onBoard
    ? t(`draws.show.screenLabels.${showActionOf(state!.stage).id}`)
    : state && introOnScreen(state)
      ? t("draws.boardIntro.screenLabel", { number: state?.board?.number ?? 0 })
      : t("draws.screenLabel", { total: cells.length, count: state?.board?.revealedCount ?? 0 });

  return (
    <div className="fixed inset-0 overflow-hidden bg-black">
      <div
        ref={stageRef}
        className={cn("ld-stage absolute top-1/2 left-1/2 h-[1080px] w-[1920px] overflow-hidden", barlowCondensed.variable, beVietnamPro.variable, lilitaOne.variable)}
        style={{ transform: `translate(-50%, -50%) scale(${scale})` }}
      >
        <div
          ref={canvasBoxRef}
          role="img"
          aria-label={label}
          className="absolute top-0 left-0 h-[1080px] w-[1920px]"
        />
        {state && <DisplayHeader visible={headerOnScreen(state)} tier={state.stage.prizeTier} prizeName={prize?.displayName ?? ""} />}
        {!state && <p className="absolute inset-x-0 bottom-10 text-center text-2xl opacity-70">{t("draws.waiting")}</p>}
      </div>
    </div>
  );
}
