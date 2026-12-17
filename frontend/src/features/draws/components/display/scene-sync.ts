import type { DrawCell, DrawShowCue, LiveState } from "@/features/draws/types";
import type { NameStyle as ApiNameStyle } from "@/types/api";

import type { NameStyle } from "./engine/card-overlay";
import type { CardSpec, DrawScene } from "./engine/scene";
import type { ShowCue } from "./engine/show/show-stage";

// Tells the scene what changed between two live snapshots: the scene animates, the backend decides. `previous` is null for
// the first snapshot after the page opens: everything already drawn is placed quietly then.

const NAME_STYLE: Record<ApiNameStyle, NameStyle | "mix"> = { Stamp: "stamp", Rise: "rise", Type: "type", Flip: "flip", Mix: "mix" };

// The show's cues; the board's scene is no cue of the show.
const SHOW_CUE: Record<DrawShowCue, ShowCue | null> = { Background: "background", Logo: "logo", GiftBox: "box", GiftOpen: "open", Prize: "prize", Board: null };

// The board and the header are on the display only in the board's scene, and not while the page before the board ("BẢNG 02 ·
// 50 NGƯỜI TRÚNG") is up in their place: New Board In puts it up, New Board Out takes it down.
export const onBoardScene = (state: LiveState) => state.stage.showCue === "Board";
export const introOnScreen = (state: LiveState) => state.stage.boardIntro && onBoardScene(state) && !!state.board;
const boardOnScreen = (state: LiveState) => state.stage.boardVisible && onBoardScene(state) && !state.stage.boardIntro;
export const headerOnScreen = (state: LiveState) => state.stage.headerVisible && onBoardScene(state) && !state.stage.boardIntro;

const isRevealed = (cell: DrawCell) => cell.code != null && cell.revealedAt != null;

// While a code is secret the reels roll on zeros of the same length.
const labelOf = (cell: DrawCell) => cell.code ?? "0".repeat(Math.max(1, cell.codeLength));

const cardSpec = (cell: DrawCell): CardSpec => ({
  slot: cell.position,
  label: labelOf(cell),
  name: cell.name ?? "",
  revealed: isRevealed(cell),
  redo: cell.rerollCount > 0,
});

const cellsAt = (state: LiveState, positions: number[]) => {
  const byPosition = new Map(state.board?.cells.map((cell) => [cell.position, cell]));
  return positions.map((position) => byPosition.get(position)).filter((cell): cell is DrawCell => !!cell);
};

export function syncScene(scene: DrawScene, previous: LiveState | null, next: LiveState) {
  const { settings, board } = next;
  scene.configure({
    sound: settings.sound,
    fireworks: settings.fireworks,
    darknessPercent: settings.darknessPercent,
    nameDelaySeconds: settings.nameDelaySeconds,
    nameStyle: NAME_STYLE[settings.nameStyle],
  });

  syncShow(scene, previous, next);
  syncIntro(scene, previous, next);
  if (previous && headerOnScreen(previous) !== headerOnScreen(next)) scene.playSound("whoosh");

  const sameBoard = previous != null && previous.board?.id === board?.id;
  if (!sameBoard) {
    scene.showBoard(board?.base ?? 0, board?.cells.map(cardSpec) ?? [], { animate: previous != null, visible: boardOnScreen(next) });
  } else {
    if (boardOnScreen(previous) !== boardOnScreen(next)) scene.setBoardVisible(boardOnScreen(next));
    revealNewCells(scene, previous, next);
  }
  syncReroll(scene, sameBoard ? previous : null, next);
}

// A scene starts again whenever its start time moves (the same cue sent again replays it). A display opening mid-scene catches up
// to where it is.
function syncShow(scene: DrawScene, previous: LiveState | null, next: LiveState) {
  const { showCue, showCueAt, showPaused } = next.stage;
  if (!previous || previous.stage.showCue !== showCue || previous.stage.showCueAt !== showCueAt) {
    const elapsed = previous ? 0 : Math.max(0, (Date.now() - Date.parse(showCueAt)) / 1000);
    scene.playShow(SHOW_CUE[showCue], elapsed);
  }
  scene.setShowPaused(showPaused);
}

// The page before the board plays from its start when it goes up or its board changes (a display opening meanwhile catches up to
// where it is, from when the board was made), and clears away when it goes down: the board comes in after this.
function syncIntro(scene: DrawScene, previous: LiveState | null, next: LiveState) {
  const was = previous != null && introOnScreen(previous);
  const now = introOnScreen(next);
  if (now && next.board && (!was || previous?.board?.id !== next.board.id)) {
    const elapsed = previous ? 0 : Math.max(0, (Date.now() - Date.parse(next.stage.boardShownAt)) / 1000);
    scene.introduceBoard(next.board.number, next.board.cells.length, elapsed);
  } else if (was && !now) scene.leaveBoardIntro();
}

// Cells revealed since the last snapshot get their nail, in board order. A rerolled cell is not one of them: its card is
// stopped by the reroll.
function revealNewCells(scene: DrawScene, previous: LiveState, next: LiveState) {
  const before = new Map(previous.board?.cells.map((cell) => [cell.position, cell]));
  const rolling = new Set(next.stage.rerollPositions);
  const done = next.board?.phase === "Done";
  const fresh = (next.board?.cells ?? []).filter((cell) => {
    const old = before.get(cell.position);
    return isRevealed(cell) && !rolling.has(cell.position) && old != null && !isRevealed(old) && old.rerollCount === cell.rerollCount;
  });
  fresh.forEach((cell, k) => scene.reveal(cell.position, cell.code!, cell.name ?? "", done && k === fresh.length - 1));
}

function syncReroll(scene: DrawScene, previous: LiveState | null, next: LiveState) {
  const was = previous?.stage.rerollPhase ?? null;
  const now = next.stage.rerollPhase;
  if (was === now) return;
  if (now == null) {
    scene.finishReroll();
    return;
  }
  const cells = cellsAt(next, next.stage.rerollPositions);
  if (was == null) scene.startReroll(new Map(cells.map((cell) => [cell.position, "0".repeat(Math.max(1, cell.codeLength))])));
  if (now === "Stopping") scene.stopReroll(new Map(cells.map((cell) => [cell.position, { label: labelOf(cell), name: cell.name ?? "" }])));
}
