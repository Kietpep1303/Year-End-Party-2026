import { rnd } from "./math";

// The screen is 1920 × 1080. World units are screen pixels on the card plane, origin in the middle, y up.
export const SCREEN_WIDTH = 1920;
export const SCREEN_HEIGHT = 1080;
export const BOARD_SLOTS = 50;
const COLUMNS = 5;

export type Grid = { cols: number; rows: number; gx: number; gy: number; x0: number; cw: number; ch: number; top: number };
export type Point = { x: number; y: number };
export type Placement = { x: number; y: number; z: number; sc: number };

// The board under the header: 5 cards a row, as tall as fits (at most 120 px).
export function boardGrid(count: number): Grid {
  const rows = Math.max(1, Math.ceil(count / COLUMNS));
  const gx = 18;
  const gy = rows > 6 ? 10 : 16;
  const x0 = 76;
  const width = 1768;
  const y0 = 186;
  const height = 838;
  const cw = (width - (COLUMNS - 1) * gx) / COLUMNS;
  const ch = Math.min(120, (height - (rows - 1) * gy) / rows);
  return { cols: COLUMNS, rows, gx, gy, x0, cw, ch, top: y0 + (height - (rows * ch + (rows - 1) * gy)) / 2 };
}

// The centre of slot k, in world units.
export function slotCenter(grid: Grid, k: number): Point {
  const col = k % grid.cols;
  const row = Math.floor(k / grid.cols);
  return {
    x: grid.x0 + col * (grid.cw + grid.gx) + grid.cw / 2 - SCREEN_WIDTH / 2,
    y: SCREEN_HEIGHT / 2 - (grid.top + row * (grid.ch + grid.gy) + grid.ch / 2),
  };
}

// Places in the middle for rerolled cards: one row up to 4, two rows above that, as big as fits, lifted towards the camera.
export function rerollLayout(count: number, grid: Grid, cameraZ: number): Placement[] {
  const lift = 140;
  const k = (cameraZ - lift) / cameraZ;
  const cols = count <= 4 ? count : Math.ceil(count / 2);
  const rows = Math.ceil(count / cols);
  const gap = 44;
  let w = Math.min(count === 1 ? 900 : 760, (1640 - (cols - 1) * gap) / cols);
  let sc = w / grid.cw;
  let h = grid.ch * sc;
  if (rows * h + (rows - 1) * gap > 700) {
    sc = (700 - (rows - 1) * gap) / rows / grid.ch;
    w = grid.cw * sc;
    h = grid.ch * sc;
  }
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / cols);
    const inRow = Math.min(cols, count - row * cols);
    const col = index - row * cols;
    const x = (col - (inRow - 1) / 2) * (w + gap);
    const y = -70 + ((rows - 1) / 2 - row) * (h + gap);
    return { x: x * k, y: y * k, z: lift, sc: sc * k };
  });
}

// ---------- the card's own layout (card px, y down), shared by the shader, the overlay and the nail ----------

export const nailRadius = (w: number, h: number) => 7 * Math.min(h / 74.8, w / 339.2);

// Once the winner is in, the employee code stays big in the upper half of the plate (30 % of the card) and the name sits under
// it, smaller (25 %).
export const nameFontSize = (h: number) => h * 0.25;
const codeFontSize = (h: number) => h * 0.3;
export const codeCenterY = (h: number) => h * 0.38;
export const nameCenterY = (h: number) => h * 0.74;

export type DigitBox = { gh: number; adv: number; xs: number[]; cx: number; tot: number; kF: number };

// The reels, big and centred while they roll, kept clear of the nail lanes at both ends. `kF` shrinks them once the name is in.
function digitBox(h: number, left: number, right: number, lane: number, count: number, groupThousands: boolean): DigitBox {
  let gh = Math.min(h * 0.6, 120);
  let adv = gh * 0.95;
  let space = groupThousands ? adv * 0.5 : 0;
  let total = count * adv + space;
  const k = Math.min(1, (right - left - 2 * lane) / total);
  gh *= k;
  adv *= k;
  space *= k;
  total *= k;
  const cx = (left + right) / 2;
  const xs = Array.from({ length: count }, (_, j) => cx - total / 2 + adv / 2 + j * adv + (groupThousands && j >= count - 3 ? space : 0));
  return { gh, adv, xs, cx, tot: total, kF: Math.min(1, codeFontSize(h) / gh) };
}

export type CardGeometry = {
  margin: number;
  plateWidth: number;
  plateHeight: number;
  digits: DigitBox;
  // Rectangles [left, top, right, bottom]: where a nail may land, and the index in the corner.
  area: [number, number, number, number];
  index: [number, number, number, number];
  nameMaxWidth: number;
};

export function cardGeometry(w: number, h: number, label: string): CardGeometry {
  const count = Math.max(1, Math.min(8, label.length));
  const groupThousands = count > 3 && /^\d+$/.test(label);
  const lane = 2 * nailRadius(w, h) + 12;
  const margin = Math.max(5, h * 0.075);
  const plateWidth = w - 2 * margin;
  const plateHeight = h - 2 * margin;
  const digits = digitBox(h, margin + h * 0.06, margin + plateWidth - h * 0.06, lane, count, groupThousands);
  return {
    margin,
    plateWidth,
    plateHeight,
    digits,
    area: [margin + 3, margin + 3, margin + plateWidth - 3, margin + plateHeight - 3],
    index: [margin, margin, margin + Math.max(6, h * 0.08) + h * 0.42, margin + h * 0.3],
    nameMaxWidth: Math.min(plateWidth * 0.8, w - 2 * (margin + Math.max(6, h * 0.08) + h * 0.24 + 6), Math.max(digits.tot, plateWidth * 0.6)),
  };
}

// A random spot on the plate, clear of the code (big and small), the name and the index. As card fractions [u, v].
export function nailSpot(w: number, h: number, geometry: CardGeometry, hasName: boolean): [number, number] {
  const { digits, area } = geometry;
  const radius = nailRadius(w, h) + 3;
  const nameSize = nameFontSize(h);
  const small = digits.gh * digits.kF;
  const blocked: [number, number, number, number][] = [[digits.cx - digits.tot / 2, h / 2 - digits.gh * 0.62, digits.cx + digits.tot / 2, h / 2 + digits.gh * 0.62], geometry.index];
  if (hasName) {
    blocked.push([digits.cx - (digits.tot * digits.kF) / 2, codeCenterY(h) - small * 0.62, digits.cx + (digits.tot * digits.kF) / 2, codeCenterY(h) + small * 0.62]);
    blocked.push([digits.cx - geometry.nameMaxWidth / 2, nameCenterY(h) - nameSize * 0.78, digits.cx + geometry.nameMaxWidth / 2, nameCenterY(h) + nameSize * 0.58]);
  }
  const clearance = (x: number, y: number) =>
    blocked.reduce((d, b) => {
      const dx = Math.max(b[0] - x, 0, x - b[2]);
      const dy = Math.max(b[1] - y, 0, y - b[3]);
      return Math.min(d, Math.hypot(dx, dy) - radius);
    }, Math.min(x - area[0], area[2] - x, y - area[1], area[3] - y) - radius);

  let best: [number, number] = [w * 0.92, h * 0.5];
  let bestClearance = -Infinity;
  for (let i = 0; i < 900; i++) {
    const x = rnd(area[0], area[2]);
    const y = rnd(area[1], area[3]);
    const d = clearance(x, y);
    if (d >= 0) return [x / w, y / h];
    if (d > bestClearance) {
      bestClearance = d;
      best = [x, y];
    }
  }
  return [best[0] / w, best[1] / h];
}
