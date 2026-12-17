import * as THREE from "three";

import { twoDigits } from "@/lib/format";

import { context2d, displayFonts, makeCanvas, roundRectPath } from "../canvas";
import { clamp, easeBack, easeIn, easeOut, lerp } from "../math";
import type { Confetti } from "./confetti";
import { GpuBag } from "./gpu";
import { SilverTitle } from "./silver-lettering";

// How long it takes to clear away when the board comes in, s (the board's wipe starts meanwhile).
const LEAVE_SECONDS = 0.45;

// The prize on top (as Scene 03's title), the board under it, the plate at the bottom.
const PRIZE_Y = 310;
const TITLE_Y = -45;
const PLATE_Y = -255;
const PLATE_W = 820;
const PLATE_H = 150;
// The plate is drawn at twice its size, with room around it for its shadow.
const RES = 2;
const PAD = 34;

export type BoardIntroWords = { prize: string; board: string; winners: string };

// Before each board a draw has not started yet (Revision 11-a, Kiểu A): the prize ("GIẢI KHUYẾN KHÍCH") on top, then "BẢNG 02"
// drops in letter by letter in the silver of Scene 03, then a graphite plate counts its winners up from 00 ("50 NGƯỜI TRÚNG") and a burst of confetti goes off. Nothing else
// on the plain red: a prize may have any number of boards. It stays up (floating, the shine sweeping) until New Board Out, then
// clears while the board is wiped in.
export class BoardIntro {
  readonly group = new THREE.Group();
  private readonly gpu = new GpuBag();
  private readonly plateCanvas = makeCanvas((PLATE_W + PAD * 2) * RES, (PLATE_H + PAD * 2) * RES);
  private readonly plateTexture: THREE.CanvasTexture;
  private readonly plate: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private prizeTitle: SilverTitle | null = null;
  private title: SilverTitle | null = null;
  private words: BoardIntroWords = { prize: "", board: "", winners: "" };
  private board = 0;
  private winners = 0;
  private shown = -1;
  private boomed = false;
  private fontsReady = false;
  private age = -1;
  // When it was told to clear away (age, s); null while it stays.
  private leftAt: number | null = null;

  constructor(private readonly confetti: Confetti) {
    this.plateTexture = this.gpu.texture(this.plateCanvas);
    this.plate = this.gpu.plane({ map: this.plateTexture, opacity: 0 }, 13);
    this.plate.scale.set(PLATE_W + PAD * 2, PLATE_H + PAD * 2, 1);
    this.group.add(this.plate);
    this.group.visible = false;
  }

  // On screen (not yet cleared away).
  get active() {
    return this.age >= 0 && (this.leftAt == null || this.age < this.leftAt + LEAVE_SECONDS);
  }

  setWords(words: BoardIntroWords, fontsReady: boolean) {
    this.words = words;
    this.fontsReady ||= fontsReady;
    if (this.active) this.build();
  }

  // Board `board` with `winners` cards, `elapsed` s of the intro already gone.
  start(board: number, winners: number, elapsed: number) {
    this.board = board;
    this.winners = winners;
    this.age = Math.max(0, elapsed);
    this.leftAt = null;
    this.boomed = this.age > 2.3;
    this.build();
  }

  // Clears away (sinks back and fades).
  leave() {
    if (this.active && this.leftAt == null) this.leftAt = this.age;
  }

  stop() {
    this.age = -1;
    this.leftAt = null;
    this.group.visible = false;
  }

  private build() {
    [this.prizeTitle, this.title].forEach((part) => {
      part?.dispose();
      part?.group.removeFromParent();
    });
    this.prizeTitle = null;
    this.title = null;
    this.shown = -1;
    if (!this.fontsReady || !this.words.board) return;
    this.prizeTitle = this.words.prize ? new SilverTitle(this.words.prize, 62, 1000) : null;
    this.title = new SilverTitle(`${this.words.board} ${twoDigits(this.board)}`, 280, 1600);
    this.group.add(this.title.group);
    if (this.prizeTitle) this.group.add(this.prizeTitle.group);
  }

  step(dt: number) {
    if (!this.active) {
      this.group.visible = false;
      return;
    }
    const age = (this.age += dt);
    this.group.visible = true;
    const out = this.leftAt == null ? 0 : easeIn((age - this.leftAt) / LEAVE_SECONDS);
    this.group.position.z = -260 * out;
    const fade = 1 - out;
    this.prizeTitle?.update(age, PRIZE_Y, 0.1, fade);
    this.title?.update(age, TITLE_Y, 0.45, fade);

    const pt = clamp((age - 1.15) / 0.6, 0, 1);
    const scale = Math.max(0.001, lerp(0.6, 1, easeBack(pt, 1.6)));
    this.plate.scale.set((PLATE_W + PAD * 2) * scale, (PLATE_H + PAD * 2) * scale, 1);
    this.plate.position.set(0, lerp(PLATE_Y - 70, PLATE_Y, easeOut(pt)), 60);
    this.plate.material.opacity = clamp(pt * 2.5, 0, 1) * fade;
    const count = Math.round(this.winners * easeOut((age - 1.3) / 1.0));
    if (count !== this.shown && this.fontsReady) {
      this.shown = count;
      this.paintPlate(count);
    }
    if (!this.boomed && age > 2.3) {
      this.boomed = true;
      this.confetti.burst(0, PLATE_Y + 30, 200, 160, { fan: 1.3, minSpeed: 700, maxSpeed: 1600 });
    }
  }

  // The header's consolation metal: a silver rim, a graphite face with fine vertical lines, the count big and the word beside it.
  private paintPlate(count: number) {
    const g = context2d(this.plateCanvas);
    const w = PLATE_W;
    const h = PLATE_H;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.plateCanvas.width, this.plateCanvas.height);
    g.setTransform(RES, 0, 0, RES, PAD * RES, PAD * RES);
    g.save();
    g.shadowColor = "rgba(25,0,4,0.55)";
    g.shadowBlur = 26;
    g.shadowOffsetY = 12;
    roundRectPath(g, 0, 0, w, h, 16);
    g.fillStyle = "#0E0F10";
    g.fill();
    g.restore();
    const rim = g.createLinearGradient(0, 0, 0, h);
    rim.addColorStop(0, "#C9CED6");
    rim.addColorStop(0.5, "#70767E");
    rim.addColorStop(1, "#2E3034");
    roundRectPath(g, 0, 0, w, h, 16);
    g.fillStyle = rim;
    g.fill();
    const face = g.createLinearGradient(0, 0, w, 0);
    face.addColorStop(0, "#34373C");
    face.addColorStop(0.36, "#6A7078");
    face.addColorStop(0.7, "#4A4E55");
    face.addColorStop(1, "#2A2C30");
    roundRectPath(g, 4, 4, w - 8, h - 8, 13);
    g.fillStyle = face;
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = "rgba(255,255,255,0.07)";
    for (let x = 4; x < w; x += 4) g.fillRect(x, 0, 1, h);
    const gloss = g.createLinearGradient(0, 0, 0, h * 0.55);
    gloss.addColorStop(0, "rgba(255,255,255,0.22)");
    gloss.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gloss;
    g.fillRect(0, 0, w, h * 0.55);
    g.restore();

    const numberFont = `italic 900 ${Math.round(h * 0.72)}px ${displayFonts.vietnam}`;
    const wordFont = `italic 900 ${Math.round(h * 0.36)}px ${displayFonts.vietnam}`;
    g.font = numberFont;
    const numberWidth = g.measureText("00").width;
    g.font = wordFont;
    const wordWidth = g.measureText(this.words.winners).width;
    const gap = h * 0.22;
    const x0 = (w - numberWidth - gap - wordWidth) / 2;
    g.textBaseline = "alphabetic";
    g.textAlign = "right";
    g.font = numberFont;
    g.save();
    g.shadowColor = "rgba(15,0,2,0.55)";
    g.shadowBlur = 10;
    g.shadowOffsetY = 4;
    const silver = g.createLinearGradient(0, h * 0.18, 0, h * 0.8);
    silver.addColorStop(0, "#FFFFFF");
    silver.addColorStop(1, "#C9CED6");
    g.fillStyle = silver;
    g.fillText(twoDigits(count), x0 + numberWidth, h * 0.76);
    g.restore();
    g.textAlign = "left";
    g.font = wordFont;
    g.fillStyle = "#F3F4F6";
    g.fillText(this.words.winners, x0 + numberWidth + gap, h * 0.63);
    this.plateTexture.needsUpdate = true;
  }

  dispose() {
    this.prizeTitle?.dispose();
    this.title?.dispose();
    this.gpu.dispose();
  }
}
