// 2D canvas helpers shared by the glyph atlas, the card overlays and the stamp.

// The display's faces: Barlow Condensed (codes), Be Vietnam Pro (names, the show's prize title) and Lilita One (the show's LUCKY DRAW).
// next/font gives them generated family names, so the page passes them in (setDisplayFonts).
export const displayFonts = {
  condensed: "'Barlow Condensed', 'Arial Narrow', sans-serif",
  vietnam: "'Be Vietnam Pro', 'Segoe UI', Arial, sans-serif",
  rounded: "'Lilita One', 'Arial Black', sans-serif",
};

export function setDisplayFonts(fonts: { condensed: string; vietnam: string; rounded: string }) {
  displayFonts.condensed = `${fonts.condensed}, 'Arial Narrow', sans-serif`;
  displayFonts.vietnam = `${fonts.vietnam}, 'Segoe UI', Arial, sans-serif`;
  displayFonts.rounded = `${fonts.rounded}, 'Arial Black', sans-serif`;
}

export function makeCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D is not available.");
  return context;
}

export function roundRectPath(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// Asks the browser for every face the display draws with (a face no element on the page uses is not fetched by itself).
export function loadDisplayFonts() {
  try {
    const faces = [`800 78px ${displayFonts.condensed}`, `800 30px ${displayFonts.vietnam}`, `italic 900 30px ${displayFonts.vietnam}`, `30px ${displayFonts.rounded}`];
    faces.forEach((face) => void document.fonts.load(face).catch(() => undefined));
  } catch {
    // No font loading API: the fallbacks are used.
  }
}

// True once the display fonts are loaded (the atlas and the names are drawn again then).
export function displayFontsReady(): boolean {
  try {
    return (
      document.fonts.check(`800 78px ${displayFonts.condensed}`) &&
      document.fonts.check(`800 30px ${displayFonts.vietnam}`) &&
      document.fonts.check(`italic 900 30px ${displayFonts.vietnam}`) &&
      document.fonts.check(`30px ${displayFonts.rounded}`)
    );
  } catch {
    return true;
  }
}
