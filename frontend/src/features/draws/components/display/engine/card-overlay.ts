import { context2d, displayFonts, makeCanvas, roundRectPath } from "./canvas";
import { easeBack, easeOut, seg } from "./math";
import { nameCenterY, nameFontSize } from "./layout";

// How a winner's name comes in once the code has stopped.
export type NameStyle = "rise" | "type" | "flip" | "stamp";

// The overlay is drawn at 2.5× the card's size, then read by the card shader: red = the index, green = the name, blue = the stamp.
const OVERLAY_SCALE = 2.5;
const INDEX_COLOR = "#FF0000";
const NAME_COLOR = "#00FF00";
const STAMP_COLOR = "#0000FF";
const STAMP_TEXT = "HỦY";

// The names a long name is cut down to, in order: middle names to initials from the left, then the family name.
// "Nguyễn Thị Thu Trang" → "Nguyễn T. Thu Trang" → "Nguyễn T. T. Trang" → "N. T. T. Trang".
export function shortNames(name: string): string[] {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const out = [words.join(" ")];
  if (words.length < 3) return out;
  const initial = (word: string) => {
    const first = Array.from(word)[0] ?? "";
    return /[A-Za-zÀ-ỹĐđ]/.test(first) ? `${first.toUpperCase()}.` : word;
  };
  for (let i = 1; i < words.length - 1; i++) {
    words[i] = initial(words[i]);
    out.push(words.join(" "));
  }
  words[0] = initial(words[0]);
  out.push(words.join(" "));
  return out;
}

type FittedName = { text: string; fontSize: number; width: number; squeeze: number };

// Every name is the same size. One that is too wide is squeezed (down to 75 %), then cut to initials, then ends in "…".
function fitName(g: CanvasRenderingContext2D, h: number, maxWidth: number, name: string): FittedName {
  const SQUEEZE = 0.75;
  const fontSize = nameFontSize(h);
  g.font = `800 ${fontSize.toFixed(1)}px ${displayFonts.vietnam}`;
  const options = shortNames(name.normalize("NFC"));
  let text = options.find((option) => g.measureText(option).width * SQUEEZE <= maxWidth) ?? options[options.length - 1];
  if (g.measureText(text).width > maxWidth / SQUEEZE) {
    while (text.length > 1 && g.measureText(`${text}…`).width > maxWidth / SQUEEZE) text = text.slice(0, -1);
    text = `${text.trimEnd()}…`;
  }
  const width = g.measureText(text).width;
  return { text, fontSize, width, squeeze: width > maxWidth ? Math.max(SQUEEZE, maxWidth / width) : 1 };
}

export type OverlayContent = {
  w: number;
  h: number;
  margin: number;
  index: string;
  name: string;
  // 0..1: how far the name has come in.
  nameProgress: number;
  style: NameStyle;
  nameCenterX: number;
  nameMaxWidth: number;
  // The HỦY stamp: alpha and scale (it lands from big).
  stampAlpha: number;
  stampScale: number;
};

// The rubber stamp: double frame, HỦY, worn in a few places. The wear is fixed per card (seeded) so it does not flicker.
export function drawStampCanvas(canvas: HTMLCanvasElement, h: number, seed: number): { width: number; height: number } {
  const fontSize = h * 0.48;
  let state = seed;
  const random = () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
  const probe = context2d(makeCanvas(8, 8));
  probe.font = `900 ${fontSize}px ${displayFonts.vietnam}`;
  const boxWidth = probe.measureText(STAMP_TEXT).width + fontSize * 1.15;
  const boxHeight = fontSize * 1.55;
  const pad = fontSize * 0.2;
  canvas.width = Math.ceil((boxWidth + pad * 2) * OVERLAY_SCALE);
  canvas.height = Math.ceil((boxHeight + pad * 2) * OVERLAY_SCALE);

  const g = context2d(canvas);
  g.setTransform(OVERLAY_SCALE, 0, 0, OVERLAY_SCALE, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.translate(boxWidth / 2 + pad, boxHeight / 2 + pad);
  g.strokeStyle = STAMP_COLOR;
  g.fillStyle = STAMP_COLOR;
  g.lineWidth = fontSize * 0.11;
  roundRectPath(g, -boxWidth / 2, -boxHeight / 2, boxWidth, boxHeight, fontSize * 0.16);
  g.stroke();
  g.lineWidth = fontSize * 0.04;
  roundRectPath(g, -boxWidth / 2 + fontSize * 0.17, -boxHeight / 2 + fontSize * 0.17, boxWidth - fontSize * 0.34, boxHeight - fontSize * 0.34, fontSize * 0.08);
  g.stroke();
  g.font = `900 ${fontSize}px ${displayFonts.vietnam}`;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.fillText(STAMP_TEXT, 0, fontSize * 0.42);

  // Worn ink: speckles and a few dry streaks.
  g.globalCompositeOperation = "destination-out";
  for (let n = 0; n < 140; n++) {
    g.globalAlpha = 0.35 + random() * 0.65;
    g.beginPath();
    g.arc((random() - 0.5) * boxWidth, (random() - 0.5) * boxHeight, fontSize * (0.006 + random() * 0.022), 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 0.28;
  for (let n = 0; n < 3; n++) g.fillRect(-boxWidth / 2, (random() - 0.5) * boxHeight * 0.8, boxWidth, fontSize * (0.02 + random() * 0.03));
  return { width: boxWidth + pad * 2, height: boxHeight + pad * 2 };
}

function drawName(g: CanvasRenderingContext2D, content: OverlayContent) {
  const { h, nameProgress: progress, style, nameCenterX: cx } = content;
  const fitted = fitName(g, h, content.nameMaxWidth, content.name);
  const y = nameCenterY(h);
  g.save();
  g.translate(cx, 0);
  g.scale(fitted.squeeze, 1);
  g.translate(-cx, 0);
  g.fillStyle = NAME_COLOR;
  g.textBaseline = "middle";

  if (style === "type") {
    const chars = Array.from(fitted.text);
    const x0 = cx - fitted.width / 2;
    let typed = "";
    let caretX = x0;
    g.textAlign = "left";
    chars.forEach((char, k) => {
      const x = x0 + g.measureText(typed).width;
      typed += char;
      const shown = seg(progress, k / (chars.length + 2), (k + 3) / (chars.length + 2));
      if (shown <= 0) return;
      const eased = easeOut(shown);
      g.globalAlpha = eased;
      g.fillText(char, x, y - (1 - eased) * h * 0.2);
      caretX = x0 + g.measureText(typed).width;
    });
    if (progress < 1) {
      g.globalAlpha = 0.5 + 0.5 * Math.sin(progress * 40);
      g.fillRect(caretX + h * 0.03, y - fitted.fontSize * 0.45, Math.max(2, h * 0.025), fitted.fontSize * 0.9);
    }
  } else if (style === "stamp") {
    const scale = 1 + 0.75 * (1 - easeBack(progress, 1.8));
    g.save();
    g.translate(cx, y);
    g.scale(scale, scale);
    g.globalAlpha = Math.min(1, progress * 2.5);
    g.textAlign = "center";
    g.fillText(fitted.text, 0, 0);
    g.restore();
  } else if (style === "flip") {
    g.textAlign = "center";
    g.fillText(fitted.text, cx, y);
  } else {
    g.globalAlpha = easeOut(progress);
    g.textAlign = "center";
    g.fillText(fitted.text, cx, y + (1 - progress) * h * 0.14);
  }
  g.restore();
  g.globalAlpha = 1;
}

// Draw the index, the name and the stamp into the card's overlay canvas (made the right size here).
export function drawOverlay(canvas: HTMLCanvasElement, content: OverlayContent, stamp: { canvas: HTMLCanvasElement; width: number; height: number } | null) {
  const { w, h, margin } = content;
  const width = Math.round(w * OVERLAY_SCALE);
  const height = Math.round(h * OVERLAY_SCALE);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const g = context2d(canvas);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, width, height);
  g.setTransform(OVERLAY_SCALE, 0, 0, OVERLAY_SCALE, 0, 0);

  g.font = `800 ${(h * 0.19).toFixed(1)}px ${displayFonts.condensed}`;
  g.textAlign = "left";
  g.textBaseline = "middle";
  g.fillStyle = INDEX_COLOR;
  g.fillText(content.index, margin + Math.max(6, h * 0.08), margin + h * 0.14);

  if (content.name && content.nameProgress > 0.001) drawName(g, content);

  if (stamp && content.stampAlpha > 0.001) {
    g.save();
    g.globalAlpha = content.stampAlpha;
    g.translate(w / 2, h * 0.5);
    g.rotate(-0.12);
    g.scale(content.stampScale, content.stampScale);
    g.drawImage(stamp.canvas, -stamp.width / 2, -stamp.height / 2, stamp.width, stamp.height);
    g.restore();
  }
}
