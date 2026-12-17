import * as THREE from "three";

import { BoardIntro, type BoardIntroWords } from "./board-intro";
import { Confetti } from "./confetti";
import { GiftScene } from "./gift-scene";
import { GpuBag } from "./gpu";
import { PRIZE_SHOWCASES, SHOW_CAMERA_Z, SHOWCASE_PRIZES, type ShowcasePrize } from "./layout";
import { LogoArt, LogoScene } from "./logo";
import { PrizeShowcase } from "./prize-showcase";
import { Studio } from "./studio";

// The show's cues: the red background alone (Scene 00), the logo (01), the gift box dropping in (02), the box popping open (02),
// a prize (03 the consolation prize, 05 the fourth).
export type ShowCue = "background" | "logo" | "box" | "open" | "prize";

// How far a scene opened late (the display joining mid-scene) is played ahead at once, s, and in what steps.
const CATCH_UP_MAX = 12;
const CATCH_UP_STEP = 1 / 30;
// The gold flash that covers the cut from the popped box to the prize, s.
const PRIZE_CUT_IN = 0.22;
// "Open" without the box on screen: the box is put down as if it had dropped in this long ago.
const BOX_SETTLED = 2;

enum Scene {
  Background,
  Logo,
  Gift,
  Prize,
}

// The show before the draw (Revision 11), drawn over the red background with its own camera and studio light. It is told which
// cue to play; it never decides when.
export class ShowStage {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera((2 * Math.atan(540 / SHOW_CAMERA_Z) * 180) / Math.PI, 16 / 9, 10, 6000);
  private readonly gpu = new GpuBag();
  private readonly studio: Studio;
  private readonly logoArt = new LogoArt();
  private readonly logo: LogoScene;
  private readonly confetti: Confetti;
  private readonly gift: GiftScene;
  private readonly showcases: Record<ShowcasePrize, PrizeShowcase>;
  // The prize the Prize cue shows.
  private prize: PrizeShowcase;
  private readonly intro: BoardIntro;
  private readonly cover: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private clock = 0;
  private paused = false;
  private fontsReady = false;
  private prizeText = {} as Partial<Record<ShowcasePrize, { title: string; name: string }>>;
  private introWords: BoardIntroWords = { prize: "", board: "" };
  private current = Scene.Background;
  private from = Scene.Background;
  private cutAt = -99;
  private logoAt = 0;
  private logoOutAt = -99;
  private boxAt = -99;
  private openAt = -1;
  private prizeAt = -99;
  // The popped box has been cleared away under the prize's flash.
  private giftCleared = true;

  constructor(renderer: THREE.WebGLRenderer) {
    this.camera.position.z = SHOW_CAMERA_Z;
    this.studio = new Studio(renderer, this.scene);
    this.logo = new LogoScene(this.logoArt);
    this.confetti = new Confetti(this.scene);
    this.gift = new GiftScene(this.logoArt, this.confetti);
    this.showcases = Object.fromEntries(SHOWCASE_PRIZES.map((prize) => [prize, new PrizeShowcase(PRIZE_SHOWCASES[prize], this.confetti)])) as Record<ShowcasePrize, PrizeShowcase>;
    this.prize = this.showcases.Consolation;
    this.intro = new BoardIntro(this.confetti);
    this.cover = this.gpu.plane({ color: 0xffe2a6, opacity: 0, depthTest: false }, 200);
    this.cover.scale.set(1200, 800, 1);
    this.cover.position.z = SHOW_CAMERA_Z - 400;
    this.scene.add(this.logo.group, this.gift.group, ...this.allShowcases.map((showcase) => showcase.group), this.intro.group, this.cover);
    this.resetGift();
  }

  // The warm flash the popping box puts into the background.
  get backgroundFlash() {
    return this.current === Scene.Gift ? this.gift.backgroundFlash : 0;
  }

  private get allShowcases() {
    return SHOWCASE_PRIZES.map((prize) => this.showcases[prize]);
  }

  // Plays a cue from its start; `elapsed` s of it already gone (a display that opened mid-scene catches up). `prize`: the prize
  // the Prize cue shows.
  play(cue: ShowCue, elapsed = 0, prize: ShowcasePrize = "Consolation") {
    if (cue === "background") this.cut(Scene.Background);
    if (cue === "logo") {
      this.cut(Scene.Logo);
      this.logoAt = this.clock;
    }
    if (cue === "box") {
      this.cut(Scene.Gift);
      this.boxAt = this.clock;
    }
    if (cue === "open") {
      if (this.current !== Scene.Gift || this.openAt >= 0) {
        this.cut(Scene.Gift);
        this.boxAt = this.clock - BOX_SETTLED;
      }
      this.openAt = this.clock;
    }
    if (cue === "prize") {
      const fromGift = this.current === Scene.Gift;
      this.prize.group.visible = false;
      this.prize = this.showcases[prize];
      this.cut(Scene.Prize, !fromGift);
      this.prizeAt = this.clock;
      this.giftCleared = !fromGift;
      this.prize.reset();
    }
    for (let left = Math.min(elapsed, CATCH_UP_MAX); left > 0; left -= CATCH_UP_STEP) this.advance(Math.min(CATCH_UP_STEP, left));
  }

  // The page before a board: the prize and "LƯỢT N", `elapsed` s of it already gone. It plays over the red
  // background of the board's scene and stays until leaveIntro.
  playIntro(board: number, elapsed = 0) {
    this.intro.start(board, elapsed);
  }

  leaveIntro() {
    this.intro.leave();
  }

  stopIntro() {
    this.intro.stop();
  }

  setIntroWords(words: BoardIntroWords) {
    this.introWords = words;
    this.intro.setWords(words, this.fontsReady);
  }

  setPaused(paused: boolean) {
    this.paused = paused;
  }

  // A prize's title and name (Scene 03, 05).
  setPrizeText(prize: ShowcasePrize, title: string, name: string) {
    this.prizeText[prize] = { title, name };
    this.showcases[prize].setText(title, name, this.fontsReady);
  }

  // The display fonts have loaded: the lettering can be drawn.
  fontsLoaded() {
    this.fontsReady = true;
    this.gift.buildText();
    SHOWCASE_PRIZES.forEach((prize) => {
      const text = this.prizeText[prize];
      if (text) this.showcases[prize].setText(text.title, text.name, true);
    });
    this.intro.setWords(this.introWords, true);
  }

  step(dt: number) {
    if (!this.paused) this.advance(dt);
    this.intro.step(dt);
  }

  render(renderer: THREE.WebGLRenderer) {
    renderer.clearDepth();
    renderer.render(this.scene, this.camera);
  }

  private cut(scene: Scene, clearGift = true) {
    if (this.current === Scene.Logo && scene !== Scene.Logo) this.logoOutAt = this.clock;
    this.from = this.current;
    this.current = scene;
    this.cutAt = this.clock;
    if (clearGift) this.resetGift();
  }

  private resetGift() {
    this.gift.reset();
    this.openAt = -1;
  }

  private advance(dt: number) {
    const t = (this.clock += dt);
    this.camera.position.z = SHOW_CAMERA_Z;
    this.logo.update(t - this.logoAt, this.current === Scene.Logo ? null : t - this.logoOutAt);
    this.gift.group.visible = this.current === Scene.Gift || (this.current === Scene.Prize && !this.giftCleared);
    if (this.current === Scene.Prize) this.updatePrize(t, dt);
    else {
      this.allShowcases.forEach((showcase) => (showcase.group.visible = false));
      this.cover.material.opacity = this.from === Scene.Prize ? 0.8 * Math.exp(-(t - this.cutAt) * 5) : 0;
    }
    if (this.current === Scene.Gift) {
      this.gift.update(t, dt, t - this.boxAt, this.openAt < 0 ? -1 : t - this.openAt);
      this.camera.position.z = SHOW_CAMERA_Z - this.gift.cameraPush;
    }
    this.confetti.step(dt);
    this.gift.step(dt);
  }

  // The cut to the prize: from the popped box, a gold flash comes up, the box is cleared away under it, and it fades as the prize
  // comes in; from anything else, a lighter flash only.
  private updatePrize(t: number, dt: number) {
    const age = t - this.prizeAt;
    const fromGift = this.from === Scene.Gift;
    const cutIn = fromGift ? PRIZE_CUT_IN : 0;
    const flash = fromGift ? (age < cutIn ? age / cutIn : Math.exp(-(age - cutIn) * 4.5)) : Math.exp(-age * 6) * 0.35;
    this.cover.material.opacity = Math.min(1, flash) * 0.92;
    this.prize.group.visible = age >= cutIn;
    if (age < cutIn) return;
    if (!this.giftCleared) {
      this.giftCleared = true;
      this.resetGift();
      this.gift.group.visible = false;
    }
    this.prize.update(age - cutIn, t, dt);
  }

  dispose() {
    [this.logoArt, this.logo, this.gift, ...this.allShowcases, this.intro, this.confetti, this.studio, this.gpu].forEach((part) => part.dispose());
  }
}
