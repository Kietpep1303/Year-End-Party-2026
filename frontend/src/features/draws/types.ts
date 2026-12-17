import type { DrawSettings, Prize, PrizeTier } from "@/types/api";

// backend DrawBoardPhase: no cell (nobody left to draw), nothing revealed yet, some revealed, every cell revealed.
export type DrawBoardPhase = "Empty" | "Idle" | "Running" | "Done";

// backend DrawRerollPhase: the cancelled cards roll in the middle (Rolling), then show the new winners (Stopping).
export type DrawRerollPhase = "Rolling" | "Stopping";

// DrawCellResponseDto: one card. `code` and `name` are null until it is revealed (and while it rolls in a reroll).
export type DrawCell = {
  position: number;
  codeLength: number;
  code: string | null;
  name: string | null;
  revealedAt: string | null;
  prizeTier: PrizeTier | null;
  rerollCount: number;
};

// DrawBoardResponseDto: the newest board of the prize on the stage (each prize has its own boards, numbered from 1).
export type DrawBoard = {
  id: string;
  number: number;
  // Winners of the prize drawn on its earlier boards of the round: the card index is base + position + 1.
  base: number;
  phase: DrawBoardPhase;
  revealedCount: number;
  cells: DrawCell[];
};

// backend DrawShowCue: the scene on the display. The show before the draw (red background alone, the Milwaukee logo, the gift box
// dropping in, the box popping open, the first prize), then Board, the draw itself: cards are fired only then.
export type DrawShowCue = "Background" | "Logo" | "GiftBox" | "GiftOpen" | "Prize" | "Board";

// DrawStageResponseDto: what the display shows.
export type DrawStage = {
  headerVisible: boolean;
  boardVisible: boolean;
  // The page before the board ("GIẢI KHUYẾN KHÍCH · LƯỢT 2") is on the display instead of it (New Board In, until New Board Out).
  boardIntro: boolean;
  prizeTier: PrizeTier;
  rerollPhase: DrawRerollPhase | null;
  rerollPositions: number[];
  boardShownAt: string;
  showCue: DrawShowCue;
  // When the scene last started (the same cue sent again replays it).
  showCueAt: string;
  // The scene holds its frame.
  showPaused: boolean;
};

// DrawRerollResponseDto: a cancelled winner and who replaced them (null while the new card still rolls).
export type DrawReroll = {
  id: string;
  position: number;
  oldCode: string;
  oldName: string;
  newCode: string | null;
  newName: string | null;
  createdAt: string;
};

// DrawRoundResponseDto
export type DrawRound = {
  number: number;
  winnerCount: number;
};

// LiveStateResponseDto: everything both screens show, pushed on every change (GET /draws/live, then the event stream).
export type LiveState = {
  // Grows with every snapshot: an older one arriving late is dropped.
  revision: number;
  round: DrawRound | null;
  board: DrawBoard | null;
  stage: DrawStage;
  rerolls: DrawReroll[];
  prizes: Prize[];
  settings: DrawSettings;
  participantCount: number;
  holding: boolean;
  displaysConnected: number;
};

// DrawResultsResponseDto: every board of one prize in the open round, oldest first.
export type DrawResults = {
  prizeTier: PrizeTier;
  roundNumber: number | null;
  boards: DrawBoard[];
};

// UpdateStageRequestDto
export type UpdateStageInput = Partial<Pick<DrawStage, "headerVisible" | "boardVisible" | "boardIntro" | "prizeTier" | "showCue" | "showPaused">>;

// Which screen opens the event stream: only displays are counted.
export type LiveClient = "display" | "control";
