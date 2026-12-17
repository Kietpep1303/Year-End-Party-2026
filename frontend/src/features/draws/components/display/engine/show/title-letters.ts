import * as THREE from "three";

import { context2d, displayFonts, makeCanvas } from "../canvas";
import { bump, clamp, easeBack, easeOut, lerp, rnd } from "../math";
import { GpuBag, paintStar } from "./gpu";
import { TITLE_Z } from "./layout";

// The letters are drawn at twice their size on screen.
const RES = 2;
const SIZE = 220;
const TRACKING = 6;
const WORDS: [string, number][] = [
  ["LUCKY", 205],
  ["DRAW", -20],
];
// Where the twinkles sit around the title.
const STARS = [[-430, 300], [420, 330], [-520, 40], [530, -90], [-300, -190], [360, 120]];

type Letter = { pivot: THREE.Group; flash: THREE.Sprite; x: number; y: number; flungX: number; flungY: number; spin: number };

type Glyph = { canvas: HTMLCanvasElement; advance: number; cx: number; cy: number };

// One letter after the event's reference: red face with fine streaks and a sheen, a gold rim, a gold body stepping down, a soft
// drop shadow.
function paintLetter(ch: string, size: number): Glyph {
  const font = `${size}px ${displayFonts.rounded}`;
  const measure = context2d(makeCanvas(1, 1));
  measure.font = font;
  const metrics = measure.measureText(ch);
  const ascent = metrics.actualBoundingBoxAscent || size * 0.72;
  const descent = metrics.actualBoundingBoxDescent || 0;
  const u = size / 100;
  const rim = 7.2 * u;
  const depth = 12 * u;
  const pad = rim + 16 * u;
  const canvas = makeCanvas(Math.ceil(metrics.width + pad * 2), Math.ceil(ascent + descent + pad * 2 + depth));
  const g = context2d(canvas);
  g.font = font;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.lineJoin = "round";
  g.miterLimit = 2;
  const x = canvas.width / 2;
  const y = pad + ascent;
  const top = pad;
  const bottom = pad + ascent + descent;
  const vertical = (stops: [number, string][], y0: number, y1: number) => {
    const gradient = g.createLinearGradient(0, y0, 0, y1);
    stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
    return gradient;
  };
  const solid = (dy: number, width: number, color: string | CanvasGradient) => {
    g.lineWidth = width;
    g.strokeStyle = color;
    g.fillStyle = color;
    g.strokeText(ch, x, y + dy);
    g.fillText(ch, x, y + dy);
  };
  g.save();
  g.shadowColor = "rgba(30,0,0,0.6)";
  g.shadowBlur = 16 * u;
  g.shadowOffsetY = 8 * u;
  solid(depth + 1.5 * u, rim * 2 + 3 * u, "#4A1A04");
  g.restore();
  const body = vertical([[0, "#E9AE45"], [0.55, "#B9761E"], [1, "#7E440C"]], top, bottom + depth);
  for (let k = depth; k >= 1; k -= 1) solid(k, rim * 2, body);
  g.lineWidth = rim * 2 + 2.6 * u;
  g.strokeStyle = "#7A3E08";
  g.strokeText(ch, x, y);
  g.lineWidth = rim * 2;
  g.strokeStyle = vertical([[0, "#FFF6CF"], [0.3, "#FFDB6E"], [0.62, "#F3B23A"], [1, "#D08A26"]], top - rim, bottom + rim);
  g.strokeText(ch, x, y);
  g.lineWidth = 3.2 * u;
  g.strokeStyle = "#7A0A06";
  g.strokeText(ch, x, y);
  g.fillStyle = vertical([[0, "#FF6A45"], [0.42, "#EC1B22"], [1, "#B0050F"]], top, bottom);
  g.fillText(ch, x, y);

  // The face's texture, kept inside the face.
  const face = makeCanvas(canvas.width, canvas.height);
  const f = context2d(face);
  f.font = font;
  f.textAlign = "center";
  f.textBaseline = "alphabetic";
  f.fillStyle = "#000";
  f.fillText(ch, x, y);
  f.globalCompositeOperation = "source-in";
  f.fillStyle = "rgba(255,255,255,0)";
  f.fillRect(0, 0, face.width, face.height);
  f.globalCompositeOperation = "source-atop";
  f.strokeStyle = "rgba(255,190,170,0.13)";
  f.lineWidth = 1.4 * u;
  let seed = ch.charCodeAt(0) * 9301;
  for (let i = 0; i < 26; i++) {
    seed = (seed * 9301 + 49297) % 233280;
    const sx = (seed / 233280) * (face.width + face.height) - face.height;
    f.beginPath();
    f.moveTo(sx, face.height);
    f.lineTo(sx + face.height * 0.55, 0);
    f.stroke();
  }
  const sheen = f.createLinearGradient(0, top, 0, top + (bottom - top) * 0.55);
  sheen.addColorStop(0, "rgba(255,235,220,0.32)");
  sheen.addColorStop(1, "rgba(255,235,220,0)");
  f.fillStyle = sheen;
  f.fillRect(0, 0, face.width, face.height);
  g.drawImage(face, 0, 0);
  return { canvas, advance: metrics.width, cx: x, cy: y - ascent / 2 };
}

// LUCKY DRAW of Scene 02: the letters are flung out of the popped box spinning, then slam into their slots one after another with
// a flash, and bob gently; a dark shade sits behind them so they read over the prizes, and stars twinkle around them.
export class TitleLetters {
  private readonly gpu = new GpuBag();
  private readonly group = new THREE.Group();
  private readonly letters: Letter[] = [];
  private readonly flashMap: THREE.Texture;
  private readonly stars: THREE.Sprite[];
  private readonly shadow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly veil: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

  constructor(parent: THREE.Object3D) {
    parent.add(this.group);
    this.flashMap = this.gpu.radial([[0, "rgba(255,255,245,1)"], [0.18, "rgba(255,236,170,0.75)"], [0.5, "rgba(255,190,90,0.22)"], [1, "rgba(255,160,60,0)"]]);
    this.shadow = this.gpu.plane({ map: this.gpu.radial([[0, "rgba(18,0,2,0.7)"], [0.5, "rgba(18,0,2,0.4)"], [1, "rgba(18,0,2,0)"]]) }, -2);
    this.shadow.position.set(10, 60, -150);
    this.shadow.scale.set(1500, 820, 1);
    this.veil = this.gpu.plane({ map: this.gpu.radial([[0, "rgba(40,0,4,0.75)"], [0.55, "rgba(40,0,4,0.4)"], [1, "rgba(40,0,4,0)"]]), opacity: 0 }, 9);
    this.veil.position.set(0, 100, 200);
    this.veil.scale.set(1050, 560, 1);
    const starMap = this.gpu.paint(128, 128, paintStar);
    this.stars = STARS.map(([x, y]) => {
      const star = this.gpu.glow(starMap);
      star.position.set(x, y, TITLE_Z + 80);
      return star;
    });
    this.group.add(this.shadow, this.veil, ...this.stars);
  }

  // Draws the letters (once the font has loaded).
  build() {
    if (this.letters.length) return;
    for (const [word, y] of WORDS) {
      const glyphs = word.split("").map((ch) => paintLetter(ch, SIZE * RES));
      const total = glyphs.reduce((sum, glyph, i) => sum + glyph.advance / RES + (i ? TRACKING : 0), 0);
      let x = -total / 2;
      for (const glyph of glyphs) {
        const w = glyph.canvas.width / RES;
        const h = glyph.canvas.height / RES;
        const slotX = x + glyph.advance / RES / 2;
        const geometry = this.gpu.keep(new THREE.PlaneGeometry(w, h));
        geometry.translate(w / 2 - glyph.cx / RES, -(h / 2 - glyph.cy / RES), 0);
        const mesh = new THREE.Mesh(geometry, this.gpu.keep(new THREE.MeshBasicMaterial({ map: this.gpu.texture(glyph.canvas), transparent: true, depthWrite: false, toneMapped: false })));
        const n = this.letters.length;
        mesh.renderOrder = 10 + n;
        const pivot = new THREE.Group();
        pivot.add(mesh);
        const flash = this.gpu.glow(this.flashMap, 30);
        this.group.add(pivot, flash);
        const side = slotX < 0 ? -1 : 1;
        this.letters.push({
          pivot,
          flash,
          x: slotX,
          y,
          flungX: slotX * 1.3 + side * rnd(20, 80),
          flungY: Math.min(310, y + rnd(90, 160)),
          spin: (n % 2 ? 1 : -1) * rnd(Math.PI * 2 + 0.6, Math.PI * 2 + 1.4),
        });
        x += glyph.advance / RES + TRACKING;
      }
    }
    this.hide();
  }

  // `popAge`: seconds since the box popped (-1 before); `mouth`: where the box's opening is.
  update(popAge: number, mouth: THREE.Vector3) {
    const p = popAge;
    const landed = p > 1.5;
    this.shadow.material.opacity = p >= 0 ? 0.45 * clamp((p - 0.5) / 0.8, 0, 1) : 0;
    this.veil.material.opacity = p >= 0 ? 0.6 * clamp((p - 0.6) / 0.7, 0, 1) : 0;
    this.letters.forEach((letter, i) => {
      const lt = p >= 0 ? (p - 0.14 - i * 0.05) / 0.86 : -1;
      letter.pivot.visible = lt > 0;
      letter.flash.visible = false;
      if (lt <= 0) return;
      const A = 0.36;
      let scale = 1;
      let squashX = 1;
      let squashY = 1;
      if (lt < A) {
        // Flung out of the box.
        const e = easeOut(lt / A);
        letter.pivot.position.set(lerp(mouth.x, letter.flungX, e), lerp(mouth.y, letter.flungY, e), lerp(mouth.z, TITLE_Z + 60, e));
        scale = lerp(0.15, 1, e);
      } else {
        // Slammed into its slot.
        const b = (lt - A) / (1 - A);
        const e = easeBack(b, 1.5);
        letter.pivot.position.set(lerp(letter.flungX, letter.x, e), lerp(letter.flungY, letter.y, e), lerp(TITLE_Z + 60, TITLE_Z, easeOut(b)));
        const squash = bump(b - 0.38, 0.38);
        squashX = 1 + 0.12 * squash;
        squashY = 1 - 0.15 * squash;
        const k = bump(b - 0.34, 0.5);
        letter.flash.visible = k > 0;
        letter.flash.position.set(letter.x, letter.y, TITLE_Z + 30);
        letter.flash.scale.setScalar(60 + 300 * k);
        letter.flash.material.opacity = k * 0.85;
      }
      letter.pivot.scale.set(Math.max(0.001, scale * squashX), Math.max(0.001, scale * squashY), 1);
      letter.pivot.rotation.set(0, 0, letter.spin * Math.pow(1 - clamp(lt / 0.72, 0, 1), 2.2));
      if (landed) letter.pivot.position.y += 6 * Math.sin((p - 1.5) * 1.6);
    });
    this.stars.forEach((star, i) => {
      const w = ((p - 1.5) * 0.55 + i * 0.53) % 1.6;
      const k = landed ? bump(w, 0.5) : 0;
      star.visible = k > 0;
      star.scale.setScalar(20 + 70 * k);
      star.material.opacity = k;
      star.material.rotation = w * 0.8;
    });
  }

  hide() {
    this.update(-1, new THREE.Vector3());
  }

  dispose() {
    this.gpu.dispose();
  }
}
