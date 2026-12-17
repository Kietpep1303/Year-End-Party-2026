import * as THREE from "three";

import { cardIndex } from "@/features/draws/utils/card-index";

import { Card, type CardContext, type FrameEnv } from "./card";
import type { NameStyle } from "./card-overlay";
import { context2d, displayFontsReady, loadDisplayFonts, makeCanvas, roundRectPath } from "./canvas";
import { drawGlyphAtlas } from "./glyph-atlas";
import { BOARD_SLOTS, boardGrid, rerollLayout, SCREEN_HEIGHT, SCREEN_WIDTH, slotCenter, type Grid } from "./layout";
import { clamp, easeInOut, lerp, rnd, seg } from "./math";
import { ParticleSystem } from "./particles";
import { BACKGROUND_FRAGMENT, VERTEX_FULLSCREEN } from "./shaders";
import type { BoardIntroWords } from "./show/board-intro";
import type { ShowcasePrize } from "./show/layout";
import { type ShowCue, ShowStage } from "./show/show-stage";
import { DrawSound } from "./sound";
import { Timeline } from "./timeline";

const WIPE_MS = 1500;
const SWEEP_PERIOD_S = 6.5;
const NAME_STYLES: NameStyle[] = ["rise", "type", "flip", "stamp"];
// How fast the colours turn to a new theme (1/s).
const THEME_RATE = 3;

// The background's colours: red, or steel grey (Scene 05, the fourth prize). The draw itself is always red.
export type StageTheme = "red" | "steel";

export type SceneOptions = {
  sound: boolean;
  fireworks: boolean;
  darknessPercent: number;
  nameDelaySeconds: number;
  // One style for every card, or "mix": rise, type, flip and stamp in turn.
  nameStyle: NameStyle | "mix";
};

// One slot of the board as the scene needs it. `label` is the code, or a placeholder of the same length while it is secret.
export type CardSpec = { slot: number; label: string; name: string; revealed: boolean; redo: boolean };

type RerollStage = { slots: number[]; phase: "stamp" | "roll" | "stopping" | "shown" | "back"; seen?: string };

// The light pass: one line on a 24° slant crossing the screen every 6.5 s. Cards, the prize plate and LUCKY DRAW all read it.
const sweepX = (now: number) => ((now / 1000) % SWEEP_PERIOD_S) * 900 - 700;

// A blurred dark rounded box under each card.
function shadowCanvas(): HTMLCanvasElement {
  const canvas = makeCanvas(256, 128);
  const g = context2d(canvas);
  g.filter = "blur(14px)";
  g.fillStyle = "rgba(25,0,4,1)";
  roundRectPath(g, 48, 36, 160, 56, 10);
  g.fill();
  return canvas;
}

// The whole display, drawn with three.js on one 1920 × 1080 canvas: the red background, the show before the draw (ShowStage), the
// board of cards, the nails, the particles. It is told what happens (a scene, a new board, a winner, a reroll); it never decides
// who wins.
export class DrawScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly cameraZ = SCREEN_HEIGHT / 2 / Math.tan((17.5 * Math.PI) / 180);
  private readonly scene = new THREE.Scene();
  private readonly backgroundScene = new THREE.Scene();
  private readonly backgroundCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly backgroundMaterial: THREE.ShaderMaterial;
  private readonly atlasCanvas = drawGlyphAtlas();
  private readonly atlas: THREE.CanvasTexture;
  private readonly disposables: { dispose(): void }[] = [];
  private readonly timeline = new Timeline();
  private readonly particles: ParticleSystem;
  private readonly sound = new DrawSound();
  private readonly cardContext: CardContext;
  private readonly show: ShowStage;
  // How far the background is turned steel grey (0 red, 1 steel).
  private readonly steel: THREE.IUniform<number> = { value: 0 };
  private steelTarget = 0;

  private options: SceneOptions = { sound: true, fireworks: true, darknessPercent: 22, nameDelaySeconds: 1, nameStyle: "stamp" };
  private cards: (Card | null)[] = [];
  private dying: Card[] = [];
  private grid: Grid = boardGrid(BOARD_SLOTS);
  private base = 0;
  private boardOut = false;
  private wipe: { t0: number; end: number } | null = null;
  private stage: RerollStage | null = null;
  private dim = 0;
  private pendingCelebration = false;
  private celebrateAt: number | null = null;
  private fontsReady = false;
  private fontsCheckedAt = 0;
  private reducedMotion = false;
  private backgroundTime = 12;
  private last = performance.now();
  private raf = 0;
  private shineElements: { el: HTMLElement; left: number; top: number; height: number }[] = [];
  private shineMeasuredAt = 0;
  // The page before the board is up: a new board under it waits hidden (the old one sinks away instead of burning out).
  private introducing = false;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly shineRoot: HTMLElement | null) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(SCREEN_WIDTH, SCREEN_HEIGHT, false);
    this.renderer.autoClear = false;
    this.renderer.setClearColor(0x5a0008, 1);
    this.camera = new THREE.PerspectiveCamera(35, SCREEN_WIDTH / SCREEN_HEIGHT, 10, 8000);
    this.camera.position.set(0, 0, this.cameraZ);

    this.backgroundMaterial = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: this.backgroundTime }, uDark: { value: 0.22 }, uFlash: { value: 0 }, uSteel: this.steel },
      vertexShader: VERTEX_FULLSCREEN,
      fragmentShader: BACKGROUND_FRAGMENT,
      depthTest: false,
      depthWrite: false,
    });
    const fullscreen = new THREE.PlaneGeometry(2, 2);
    this.backgroundScene.add(new THREE.Mesh(fullscreen, this.backgroundMaterial));

    const plane = new THREE.PlaneGeometry(1, 1);
    const shadow = new THREE.CanvasTexture(shadowCanvas());
    shadow.colorSpace = THREE.SRGBColorSpace;
    this.atlas = new THREE.CanvasTexture(this.atlasCanvas);
    this.atlas.generateMipmaps = false;
    this.atlas.minFilter = THREE.LinearFilter;
    this.atlas.magFilter = THREE.LinearFilter;
    const blank = new THREE.CanvasTexture(makeCanvas(2, 2));

    // Light for the nails (the cards themselves are unlit).
    this.scene.add(new THREE.AmbientLight(0xffffff, 1.3));
    const light = new THREE.DirectionalLight(0xfff0dc, 2.8);
    light.position.set(400, 600, 900);
    this.scene.add(light);
    const nailMaterial = new THREE.MeshStandardMaterial({ color: 0xdfe3e8, metalness: 0.35, roughness: 0.3 });
    const head = new THREE.CylinderGeometry(7, 7, 2.6, 28).rotateX(Math.PI / 2).translate(0, 0, 1.3);
    const shank = new THREE.CylinderGeometry(1.9, 1.9, 44, 12).rotateX(Math.PI / 2).translate(0, 0, -22);
    const tip = new THREE.ConeGeometry(1.9, 6, 12).rotateX(-Math.PI / 2).translate(0, 0, -47);

    this.particles = new ParticleSystem(this.scene, this.cameraZ * pixelRatio, this.timeline);
    this.show = new ShowStage(this.renderer);
    this.disposables.push(this.backgroundMaterial, fullscreen, plane, shadow, this.atlas, blank, nailMaterial, head, shank, tip, this.particles, this.sound, this.show);
    this.cardContext = {
      scene: this.scene,
      plane,
      atlas: this.atlas,
      blank,
      shadow,
      nail: { head, shank, tip, material: nailMaterial },
      particles: this.particles,
      sound: this.sound,
      nameDelaySeconds: () => this.options.nameDelaySeconds,
      reducedMotion: () => this.reducedMotion,
    };
    this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    loadDisplayFonts();
    this.raf = requestAnimationFrame(this.tick);
  }

  configure(options: SceneOptions) {
    this.options = options;
    this.sound.enabled = options.sound;
    this.particles.fireworksEnabled = options.fireworks;
  }

  // Audio may start only after a click or a key on the page.
  unlockSound() {
    this.sound.unlock();
  }

  playSound(name: "whoosh" | "clack") {
    this.sound.play(name);
  }

  // ---------- the show ----------

  // A scene of the show from its start, `elapsedSeconds` of it already gone. Null: the board's scene (the show clears away).
  // `prize`: the prize the Prize cue shows.
  playShow(cue: ShowCue | null, elapsedSeconds = 0, prize?: ShowcasePrize) {
    if (cue) this.dropIntro();
    this.show.play(cue ?? "background", cue ? elapsedSeconds : 0, prize);
  }

  // The colours turn to `theme` over a moment (at once: a display that just opened).
  setTheme(theme: StageTheme, instant = false) {
    this.steelTarget = theme === "steel" ? 1 : 0;
    if (instant || this.reducedMotion) this.steel.value = this.steelTarget;
  }

  // The page before a board (New Board In): the prize and "LƯỢT N" on the red, `elapsedSeconds` of it already gone. It stays
  // until leaveBoardIntro. Call it before showBoard brings the new board in hidden.
  introduceBoard(boardNumber: number, elapsedSeconds = 0) {
    this.show.playIntro(boardNumber, elapsedSeconds);
    this.introducing = true;
  }

  // New Board Out: the page clears away while the board is wiped in (setBoardVisible).
  leaveBoardIntro() {
    this.show.leaveIntro();
    this.introducing = false;
  }

  // Gone at once (a scene of the show cuts in).
  private dropIntro() {
    this.show.stopIntro();
    this.introducing = false;
  }

  setBoardIntroWords(words: BoardIntroWords) {
    this.show.setIntroWords(words);
  }

  setShowPaused(paused: boolean) {
    this.show.setPaused(paused);
  }

  setShowPrizeText(prize: ShowcasePrize, title: string, name: string) {
    this.show.setPrizeText(prize, title, name);
  }

  private styleFor(slot: number): NameStyle {
    return this.options.nameStyle === "mix" ? NAME_STYLES[slot % NAME_STYLES.length] : this.options.nameStyle;
  }

  private indexOf(slot: number) {
    return cardIndex(this.base, slot);
  }

  // ---------- the board ----------

  // A new board. `animate`: the old cards burn out behind the wipe line and the new ones burn in; otherwise they are just there.
  // `visible`: whether the board is on screen (a hidden one waits, cut out, for setBoardVisible).
  showBoard(base: number, specs: CardSpec[], { animate, visible }: { animate: boolean; visible: boolean }) {
    const now = performance.now();
    this.dying.forEach((card) => card.dispose());
    this.dying = [];
    this.stage = null;
    this.pendingCelebration = false;
    this.celebrateAt = null;
    for (const card of this.cards) {
      if (!card) continue;
      card.trip = null;
      card.dead = true;
      // The old board burns out behind the new one's wipe; under a board intro it sinks away at once.
      if (animate && !this.boardOut && !this.introducing) {
        card.cutM = -1;
        card.dieAt = now + WIPE_MS + 200;
      } else {
        card.top = 0;
        card.tz = -360;
        card.dieAt = now + (this.boardOut ? 0 : 900);
      }
      this.dying.push(card);
    }
    this.wipe = null;
    this.boardOut = !visible;
    this.base = base;
    this.grid = boardGrid(Math.max(1, specs.length));
    this.cards = Array.from({ length: BOARD_SLOTS }, () => null);
    for (const spec of specs) {
      const card = new Card(spec.slot, this.grid.cw, this.grid.ch, this.cardContext);
      const home = slotCenter(this.grid, spec.slot);
      card.hx = card.tx = card.x = home.x;
      card.hy = card.ty = card.y = home.y;
      card.setLabel(spec.label, spec.revealed ? spec.name : "", this.indexOf(spec.slot), this.styleFor(spec.slot));
      if (spec.revealed) {
        card.settleQuietly();
        card.redo = spec.redo;
        if (spec.redo) card.np = [card.w / 2, card.h / 2];
        else card.placeNail(...card.nailSpot());
      }
      if (animate && !this.boardOut) {
        card.cutM = 1;
        card.wipeVisible = 0;
        card.z = 6;
        card.setCut(-1e4, 1);
      }
      this.cards[spec.slot] = card;
    }
    if (this.boardOut) {
      for (const card of this.cards) {
        if (!card) continue;
        card.cutM = -1;
        card.wipeVisible = 0;
        card.setCut(1e5, -1);
      }
    } else if (animate) this.startWipe();
    if (animate && !this.introducing) this.sound.play("clack");
  }

  // A winner: the nail flies into the card, the reels stop at `label` one by one, the name comes in after the wait.
  reveal(slot: number, label: string, name: string, lastOfBoard: boolean) {
    const card = this.cards[slot];
    if (!card) return;
    const now = performance.now();
    card.setLabel(label, name, this.indexOf(slot), this.styleFor(slot), true);
    const arrive = now + (this.reducedMotion ? 60 : 260);
    const lockTimes = Array.from({ length: Math.max(1, label.length) }, (_, j) => arrive + 150 + j * 150);
    card.shoot(...card.nailSpot(), now, arrive, lockTimes);
    this.sound.play("nail");
    if (lastOfBoard) this.pendingCelebration = true;
  }

  setBoardVisible(show: boolean) {
    const out = !show;
    if (this.boardOut === out || this.stage) return;
    const now = performance.now();
    if (this.wipe) {
      // Finish the running wipe first.
      this.wipe.end = now;
      this.stepWipe(now);
    }
    this.boardOut = out;
    for (const card of this.cards) {
      if (!card) continue;
      card.cutM = out ? -1 : 1;
      card.wipeVisible = out ? 1 : 0;
      card.landed = false;
      card.setCut(out ? 0 : -1e4, card.cutM);
    }
    this.startWipe();
  }

  private startWipe() {
    const now = performance.now();
    this.wipe = { t0: now + 120, end: now + 120 + WIPE_MS };
    this.sound.play("whoosh");
  }

  private wipeLineX(now: number, wipe: { t0: number; end: number }) {
    return lerp(-260, SCREEN_WIDTH + 0.45 * SCREEN_HEIGHT + 260, easeInOut(seg(now, wipe.t0, wipe.end)));
  }

  private stepWipe(now: number) {
    const wipe = this.wipe;
    if (!wipe) {
      if (this.boardOut) this.cards.forEach((card) => card?.hideNail());
      return;
    }
    const lineX = this.wipeLineX(now, wipe);
    const all = [...this.cards, ...this.dying];
    for (const card of all) {
      if (!card?.cutM) continue;
      const left = card.x + SCREEN_WIDTH / 2 - card.w / 2;
      const top = SCREEN_HEIGHT / 2 - card.y - card.h / 2;
      const cut = lineX - left - 0.45 * top;
      const f = clamp(cut / (card.w + 0.45 * card.h), 0, 1);
      card.setCut(cut, card.cutM);
      card.wipeVisible = card.cutM > 0 ? f : 1 - f;
      if (card.cutM > 0 && !card.landed && f > 0.5) {
        card.landed = true;
        card.pop = now;
      }
      if (card.cutM < 0) card.hideNailBehind(lineX, left, top);
    }
    // The line itself: glow and a few sparks where it crosses the board.
    if (now >= wipe.t0 && now < wipe.end && !this.reducedMotion) {
      for (let n = 0; n < 5; n++) {
        const y = rnd(170, 1040);
        const x = lineX - 0.45 * y - SCREEN_WIDTH / 2;
        if (x >= -980 && x <= 980) this.particles.glow(x, SCREEN_HEIGHT / 2 - y, 40, rnd(60, 130), 0.22, [1, 0.82, 0.5]);
      }
      if (Math.random() < 0.6) {
        const y = rnd(200, 1020);
        this.particles.sparks(lineX - 0.45 * y - SCREEN_WIDTH / 2, SCREEN_HEIGHT / 2 - y, 40, 3, 1);
      }
    }
    if (now >= wipe.end) {
      for (const card of all) {
        if (card && card.cutM > 0) {
          card.cutM = 0;
          card.wipeVisible = 1;
          card.setCut(0, 0);
        }
      }
      this.wipe = null;
    }
  }

  // ---------- reroll ----------

  // Cancelled winners: each card is stamped HỦY, flies to the middle and flips to a rolling card showing `placeholders[slot]`.
  startReroll(placeholders: Map<number, string>) {
    if (this.stage || this.boardOut) return;
    const slots = [...placeholders.keys()].filter((slot) => this.cards[slot]);
    if (!slots.length) return;
    const now = performance.now();
    const places = rerollLayout(slots.length, this.grid, this.cameraZ);
    slots.forEach((slot, k) => {
      const card = this.cards[slot]!;
      card.startTrip({ t0: now + k * 90, from: { x: card.hx, y: card.hy, z: 0, sc: 1 }, to: places[k], next: { label: placeholders.get(slot)!, name: "" } });
    });
    this.stage = { slots, phase: "stamp" };
  }

  // The new winners are known: each card's reels stop at its code, at its own pace, then the name comes in.
  stopReroll(winners: Map<number, { label: string; name: string }>) {
    const stage = this.stage;
    if (!stage || (stage.phase !== "roll" && stage.phase !== "stamp")) return;
    stage.phase = "stopping";
    const now = performance.now();
    const order = [...stage.slots].sort(() => Math.random() - 0.5);
    order.forEach((slot, k) => {
      const card = this.cards[slot];
      const winner = winners.get(slot);
      if (winner) card?.stopTrip(winner, now + 250 + k * rnd(260, 520) + rnd(0, 380));
    });
  }

  finishReroll() {
    const stage = this.stage;
    if (!stage || stage.phase === "back") return;
    stage.phase = "back";
    const now = performance.now();
    stage.slots.forEach((slot, k) => this.cards[slot]?.sendHome(now + k * 70));
    this.sound.play("clack");
  }

  private stepStage() {
    const stage = this.stage;
    if (!stage) {
      this.dim = Math.max(0, this.dim - 0.05);
      return;
    }
    const cards = stage.slots.map((slot) => this.cards[slot]).filter((card): card is Card => !!card?.trip);
    if (stage.phase === "stamp" && cards.every((card) => card.trip!.swapped)) stage.phase = "roll";
    if (stage.phase === "stopping" && cards.every((card) => card.tripShown)) stage.phase = "shown";
    if (stage.phase === "back" && cards.every((card) => card.trip!.home)) {
      cards.forEach((card) => card.endTrip());
      this.stage = null;
    }
    const want = !this.stage || stage.phase === "back" ? 0 : 1;
    this.dim = clamp(this.dim + (want ? 0.04 : -0.05), 0, 1);
  }

  // ---------- the frame ----------

  private readonly tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick);
    try {
      this.frame(now);
    } catch (error) {
      cancelAnimationFrame(this.raf);
      console.error(error);
    }
  };

  private frame(now: number) {
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.checkFonts(now);
    this.timeline.step(now);
    this.stepCards({ now, dt, dim: this.dim, sweepX: sweepX(now) });
    this.stepCelebration(now);
    this.stepStage();
    this.stepWipe(now);
    this.stepShine(now);
    this.particles.step(dt);
    this.show.step(dt);
    if (!this.reducedMotion) this.backgroundTime += dt;
    this.steel.value += (this.steelTarget - this.steel.value) * Math.min(1, dt * THEME_RATE);
    this.backgroundMaterial.uniforms.uTime.value = this.backgroundTime;
    this.backgroundMaterial.uniforms.uDark.value = clamp(this.options.darknessPercent, 0, 60) / 100;
    this.backgroundMaterial.uniforms.uFlash.value = this.show.backgroundFlash;
    this.renderer.clear();
    this.renderer.render(this.backgroundScene, this.backgroundCamera);
    this.show.render(this.renderer);
    this.renderer.clearDepth();
    this.renderer.render(this.scene, this.camera);
  }

  // The glyphs and the names are drawn again once the display fonts have loaded.
  private checkFonts(now: number) {
    if (this.fontsReady || now - this.fontsCheckedAt < 700) return;
    this.fontsCheckedAt = now;
    if (!displayFontsReady()) return;
    this.fontsReady = true;
    this.show.fontsLoaded();
    drawGlyphAtlas(this.atlasCanvas);
    this.atlas.needsUpdate = true;
    [...this.cards, ...this.dying].forEach((card) => card && (card.fontsKey = 1));
  }

  private stepCards(env: FrameEnv) {
    let stopped = false;
    let locked = false;
    for (const card of [...this.cards, ...this.dying]) {
      if (!card) continue;
      const result = card.step(env);
      stopped ||= result.stopped;
      locked ||= result.locked;
    }
    if (stopped) this.sound.play("stamp");
    if (locked) this.sound.play("lock");
    this.dying = this.dying.filter((card) => {
      if (env.now < card.dieAt) return true;
      card.dispose();
      return false;
    });
  }

  // The last winner of the board is in: after its name, confetti and big shells shot up from the bottom of the screen.
  private stepCelebration(now: number) {
    if (this.pendingCelebration && this.cards.every((card) => !card || card.allDone)) {
      this.pendingCelebration = false;
      this.celebrateAt = now + this.options.nameDelaySeconds * 1000 + 1500;
    }
    if (this.celebrateAt == null || now < this.celebrateAt) return;
    this.celebrateAt = null;
    this.sound.play("fanfare");
    if (!this.reducedMotion) {
      this.particles.confetti(260);
      this.timeline.later(450, () => this.particles.confetti(200));
      this.timeline.later(950, () => this.particles.confetti(160));
    }
    this.particles.celebrate({ rise: !this.reducedMotion, onLaunch: () => this.sound.play("whoosh"), onBoom: () => this.sound.play("boom") });
  }

  // The header's `.ld-shine` elements read the same light pass through a CSS variable.
  private stepShine(now: number) {
    const root = this.shineRoot;
    if (!root) return;
    if (now - this.shineMeasuredAt > 1000) {
      this.shineMeasuredAt = now;
      const box = this.canvas.getBoundingClientRect();
      const k = box.width > 0 ? SCREEN_WIDTH / box.width : 1;
      this.shineElements = Array.from(root.querySelectorAll<HTMLElement>(".ld-shine")).map((el) => {
        const r = el.getBoundingClientRect();
        return { el, left: (r.left - box.left) * k, top: (r.top - box.top) * k, height: r.height * k };
      });
    }
    const x = this.reducedMotion ? -1e5 : sweepX(now);
    for (const shine of this.shineElements) {
      shine.el.style.setProperty("--bx", `${(x - shine.left - 0.45 * (shine.top + shine.height / 2) - 70).toFixed(1)}px`);
    }
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.timeline.clear();
    [...this.cards, ...this.dying].forEach((card) => card?.dispose());
    this.cards = [];
    this.dying = [];
    this.disposables.forEach((item) => item.dispose());
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
