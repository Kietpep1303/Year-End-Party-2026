import * as THREE from "three";

import { easeIn } from "../math";
import type { Confetti } from "./confetti";
import { SilverTitle } from "./silver-lettering";

// How long it takes to clear away when the board comes in, s (the board's wipe starts meanwhile).
const LEAVE_SECONDS = 0.45;

// The prize on top (as Scene 03's title), the round under it, the pair centred on the red.
const PRIZE_Y = 160;
const TITLE_Y = -180;
// When the confetti goes off (s into the page), once the round's letters have landed.
const BOOM_AT = 1.9;

export type BoardIntroWords = { prize: string; board: string };

// Before each board a draw has not started yet (Revision 11-a, Kiểu A): the prize ("GIẢI KHUYẾN KHÍCH") on top, then "LƯỢT 1"
// drops in letter by letter in the silver of Scene 03 and a burst of confetti goes off. Nothing else on the plain red: a prize
// may have any number of boards. It stays up (floating, the shine sweeping) until New Board Out, then clears while the board is
// wiped in.
export class BoardIntro {
  readonly group = new THREE.Group();
  private prizeTitle: SilverTitle | null = null;
  private title: SilverTitle | null = null;
  private words: BoardIntroWords = { prize: "", board: "" };
  private board = 0;
  private boomed = false;
  private fontsReady = false;
  private age = -1;
  // When it was told to clear away (age, s); null while it stays.
  private leftAt: number | null = null;

  constructor(private readonly confetti: Confetti) {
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

  // Board `board`, `elapsed` s of the intro already gone.
  start(board: number, elapsed: number) {
    this.board = board;
    this.age = Math.max(0, elapsed);
    this.leftAt = null;
    this.boomed = this.age > BOOM_AT;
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
    if (!this.fontsReady || !this.words.board) return;
    this.prizeTitle = this.words.prize ? new SilverTitle(this.words.prize, 62, 1000) : null;
    this.title = new SilverTitle(`${this.words.board} ${this.board}`, 280, 1600);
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
    if (!this.boomed && age > BOOM_AT) {
      this.boomed = true;
      this.confetti.burst(0, TITLE_Y - 40, 200, 160, { fan: 1.3, minSpeed: 700, maxSpeed: 1600 });
    }
  }

  dispose() {
    this.prizeTitle?.dispose();
    this.title?.dispose();
  }
}
