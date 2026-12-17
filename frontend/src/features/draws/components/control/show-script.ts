import { ArrowDownToLineIcon, GiftIcon, LayoutGridIcon, type LucideIcon, PanelTopIcon, PartyPopperIcon, SquareIcon, TicketIcon } from "lucide-react";

import type { DrawShowCue } from "@/features/draws/types";

// One action of the show: a cue of the big screen, in the scene it belongs to, numbered "scene.step" (2.2).
export type ShowAction = { cue: DrawShowCue; scene: number; number: string; Icon: LucideIcon };

// The show in its order, as on the design's Control 11. Scene 04 is the draw itself.
export const SHOW_ACTIONS: readonly ShowAction[] = [
  { cue: "Background", scene: 0, number: "0.1", Icon: SquareIcon },
  { cue: "Logo", scene: 1, number: "1.1", Icon: PanelTopIcon },
  { cue: "GiftBox", scene: 2, number: "2.1", Icon: ArrowDownToLineIcon },
  { cue: "GiftOpen", scene: 2, number: "2.2", Icon: PartyPopperIcon },
  { cue: "Prize", scene: 3, number: "3.1", Icon: TicketIcon },
  { cue: "Board", scene: 4, number: "4.1", Icon: LayoutGridIcon },
];

export const DRAW_SCENE = 4;

// The scene's mark on its red tile: none (the background alone), the Milwaukee logo, or an icon.
// A scene is named after its first action (2.2, GiftOpen, never opens one).
export type ShowScene = { scene: number; cue: Exclude<DrawShowCue, "GiftOpen">; art: "none" | "logo" | LucideIcon };

// Each scene, named after its first action.
export const SHOW_SCENES: readonly ShowScene[] = [
  { scene: 0, cue: "Background", art: "none" },
  { scene: 1, cue: "Logo", art: "logo" },
  { scene: 2, cue: "GiftBox", art: GiftIcon },
  { scene: 3, cue: "Prize", art: TicketIcon },
  { scene: 4, cue: "Board", art: LayoutGridIcon },
];

// The scenes with a hint under their actions.
export const SCENE_NOTES = ["Logo", "GiftBox"] as const;
