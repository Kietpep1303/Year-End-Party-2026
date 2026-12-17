import { context2d, displayFonts, makeCanvas } from "./canvas";

// The characters a reel can show, one atlas cell each; a blank cell after them.
export const GLYPHS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-#";
export const ATLAS_CELLS = GLYPHS.length + 1;
// One cell is 64 × 90 px; the glyph is 78 px Barlow Condensed 800 (digit cap height about 54.6 px), centred.
export const ATLAS_CELL_WIDTH = 64;
export const ATLAS_CELL_HEIGHT = 90;
export const GLYPH_CAP_HEIGHT = 54.6;

// Where a character's reel lives in the atlas: a digit rolls through 0-9, a letter through A-Z, anything else is still.
export type Reel = { base: number; range: number; offset: number };

export function reelOf(char: string): Reel {
  const index = GLYPHS.indexOf(char.toUpperCase());
  if (index < 0) return { base: ATLAS_CELLS - 1, range: 1, offset: 0 };
  if (index < 10) return { base: 0, range: 10, offset: index };
  if (index < 36) return { base: 10, range: 26, offset: index - 10 };
  return { base: index, range: 1, offset: 0 };
}

// Draw (or redraw, once the font has loaded) every glyph into one tall canvas.
export function drawGlyphAtlas(canvas = makeCanvas(ATLAS_CELL_WIDTH, ATLAS_CELL_HEIGHT * ATLAS_CELLS)): HTMLCanvasElement {
  const g = context2d(canvas);
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = "#ffffff";
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.font = `800 78px ${displayFonts.condensed}`;
  for (let i = 0; i < GLYPHS.length; i++) g.fillText(GLYPHS[i], ATLAS_CELL_WIDTH / 2, i * ATLAS_CELL_HEIGHT + 72);
  return canvas;
}
