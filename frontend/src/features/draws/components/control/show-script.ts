import { ArrowDownToLineIcon, CookingPotIcon, GiftIcon, LayoutGridIcon, type LucideIcon, MicVocalIcon, PanelTopIcon, PartyPopperIcon, SquareIcon, TicketIcon } from "lucide-react";

import type { DrawShowCue, DrawStage } from "@/features/draws/types";
import type { PrizeTier } from "@/types/api";

// The prizes the show draws, in order: each has a scene that shows it (Prize) and a scene that draws it (Board).
export const DRAW_PRIZE_TIERS = ["Consolation", "Fourth"] as const satisfies readonly PrizeTier[];
export type DrawPrizeTier = (typeof DRAW_PRIZE_TIERS)[number];

export const isDrawPrizeTier = (tier: PrizeTier): tier is DrawPrizeTier => (DRAW_PRIZE_TIERS as readonly PrizeTier[]).includes(tier);

// Each action by name (its words in draws.show.actions, scenes and screenLabels).
export type ShowActionId = "Background" | "Logo" | "GiftBox" | "GiftOpen" | "Prize" | "Board" | "FourthPrize" | "FourthBoard";

// One action of the show: a cue of the big screen, in the scene it belongs to, numbered "scene.step" (2.2). A prize's scenes
// also put their prize on the stage. A draw scene's action opens the draw's pages too (`opensDraw`): the board is drawn there.
export type ShowAction = { id: ShowActionId; cue: DrawShowCue; scene: number; number: string; Icon: LucideIcon; tier?: DrawPrizeTier; opensDraw?: true };

// The show in its order, as on the design's Control 11. Scenes 03 and 04 show and draw the consolation prize, 05 and 06 the
// fourth prize, in the same way.
export const SHOW_ACTIONS: readonly ShowAction[] = [
  { id: "Background", cue: "Background", scene: 0, number: "0.1", Icon: SquareIcon },
  { id: "Logo", cue: "Logo", scene: 1, number: "1.1", Icon: PanelTopIcon },
  { id: "GiftBox", cue: "GiftBox", scene: 2, number: "2.1", Icon: ArrowDownToLineIcon },
  { id: "GiftOpen", cue: "GiftOpen", scene: 2, number: "2.2", Icon: PartyPopperIcon },
  { id: "Prize", cue: "Prize", scene: 3, number: "3.1", Icon: TicketIcon, tier: "Consolation" },
  { id: "Board", cue: "Board", scene: 4, number: "4.1", Icon: LayoutGridIcon, tier: "Consolation", opensDraw: true },
  { id: "FourthPrize", cue: "Prize", scene: 5, number: "5.1", Icon: CookingPotIcon, tier: "Fourth" },
  { id: "FourthBoard", cue: "Board", scene: 6, number: "6.1", Icon: LayoutGridIcon, tier: "Fourth", opensDraw: true },
];

// The action on screen: its cue, and for a prize's scene the prize on the stage. A prize the show does not draw falls back to
// the first scene with the cue.
export function showActionIndex(stage: Pick<DrawStage, "showCue" | "prizeTier">) {
  const exact = SHOW_ACTIONS.findIndex((action) => action.cue === stage.showCue && (!action.tier || action.tier === stage.prizeTier));
  return Math.max(0, exact >= 0 ? exact : SHOW_ACTIONS.findIndex((action) => action.cue === stage.showCue));
}

export const showActionOf = (stage: Pick<DrawStage, "showCue" | "prizeTier">) => SHOW_ACTIONS[showActionIndex(stage)];

// The programme's parts, each with its own scenes (words in draws.show.sections).
export type ShowSectionId = "Singing" | "LuckyDraw";

// The scene's mark on its red tile: none (the background alone), the Milwaukee logo, or an icon.
// A scene is named after its first action (2.2, GiftOpen, never opens one).
export type ShowScene = { scene: number; id: Exclude<ShowActionId, "GiftOpen">; section: ShowSectionId; art: "none" | "logo" | LucideIcon };

// Each scene, named after its first action.
export const SHOW_SCENES: readonly ShowScene[] = [
  { scene: 0, id: "Background", section: "LuckyDraw", art: "none" },
  { scene: 1, id: "Logo", section: "LuckyDraw", art: "logo" },
  { scene: 2, id: "GiftBox", section: "LuckyDraw", art: GiftIcon },
  { scene: 3, id: "Prize", section: "LuckyDraw", art: TicketIcon },
  { scene: 4, id: "Board", section: "LuckyDraw", art: LayoutGridIcon },
  { scene: 5, id: "FourthPrize", section: "LuckyDraw", art: CookingPotIcon },
  { scene: 6, id: "FourthBoard", section: "LuckyDraw", art: LayoutGridIcon },
];

export type ShowSection = { id: ShowSectionId; Icon: LucideIcon; scenes: readonly ShowScene[] };

// The programme in its order. Singing has no scene of its own on the big screen yet.
export const SHOW_SECTIONS: readonly ShowSection[] = (
  [
    { id: "Singing", Icon: MicVocalIcon },
    { id: "LuckyDraw", Icon: TicketIcon },
  ] as const
).map((section) => ({ ...section, scenes: SHOW_SCENES.filter((scene) => scene.section === section.id) }));

export const sectionOf = (action: ShowAction) => SHOW_SECTIONS.find((section) => section.id === SHOW_SCENES[action.scene].section)!;

// The draw scene's action of a prize (4.1 the consolation prize, 6.1 the fourth): what the Lucky Draw's pages draw now. A prize
// the show does not draw falls back to the first.
export const drawActionOf = (tier: PrizeTier | undefined) =>
  SHOW_ACTIONS.find((action) => action.opensDraw && action.tier === tier) ?? SHOW_ACTIONS.find((action) => action.opensDraw)!;
