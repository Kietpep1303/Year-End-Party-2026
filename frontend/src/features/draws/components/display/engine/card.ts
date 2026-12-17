import * as THREE from "three";

import { drawOverlay, drawStampCanvas, type NameStyle } from "./card-overlay";
import { ATLAS_CELL_HEIGHT, ATLAS_CELL_WIDTH, ATLAS_CELLS, GLYPH_CAP_HEIGHT, reelOf } from "./glyph-atlas";
import { cardGeometry, codeCenterY, nailRadius, nailSpot, nameCenterY, type CardGeometry, type Placement } from "./layout";
import { clamp, easeBack, easeIn, easeInOut, easeOut, lerp, rnd, seg } from "./math";
import type { ParticleSystem } from "./particles";
import { CARD_FRAGMENT, VERTEX_PLAIN } from "./shaders";
import type { DrawSound } from "./sound";

const MAX_GLYPHS = 8;

// What every card shares: the GL resources, the effects and the settings of the moment.
export type CardContext = {
  scene: THREE.Scene;
  plane: THREE.PlaneGeometry;
  atlas: THREE.Texture;
  blank: THREE.Texture;
  shadow: THREE.Texture;
  nail: { head: THREE.BufferGeometry; shank: THREE.BufferGeometry; tip: THREE.BufferGeometry; material: THREE.Material };
  particles: ParticleSystem;
  sound: DrawSound;
  nameDelaySeconds: () => number;
  reducedMotion: () => boolean;
};

// The frame's values every card reads.
export type FrameEnv = { now: number; dt: number; dim: number; sweepX: number };

type Reel = {
  base: number;
  range: number;
  offset: number;
  pos: number;
  speed: number;
  phase: number | null;
  lockAt: number;
  settle: { from: number; to: number; t0: number; dur: number } | null;
  done: boolean;
  blur: number;
  popT: number;
  x: number;
};

type Shot = { landed: boolean; t0: number; arrive: number; from: THREE.Vector3; to: THREE.Vector3; tilt: THREE.Vector3 };

// A rerolled card's trip: stamped HỦY, flown to the middle, flipped to a rolling card, home again.
export type RerollTrip = {
  t0: number;
  from: Placement;
  to: Placement;
  hitDone: boolean;
  flySound: boolean;
  swapped: boolean;
  lit: boolean;
  home: boolean;
  back: number | null;
  backFrom: Placement | null;
  // The placeholder shown while the new code is still secret; the code and name once the operator stops the reels.
  next: { label: string; name: string };
  // When the reels start to stop (set by stopTrip).
  lockAt: number | null;
};

const AXIS_IN = new THREE.Vector3(0, 0, -1);
const randomTilt = () => new THREE.Vector3(rnd(-0.12, 0.12), rnd(-0.12, 0.12), -1).normalize();

export class Card {
  readonly group = new THREE.Group();
  private readonly front: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly shadowMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly uniforms: Record<string, THREE.IUniform>;
  private readonly overlayCanvas = document.createElement("canvas");
  private overlayTexture: THREE.CanvasTexture | null = null;
  private overlayKey = "";
  private stamp: { canvas: HTMLCanvasElement; width: number; height: number; key: string } | null = null;

  geometry!: CardGeometry;
  label = "";
  name = "";
  index = "";
  style: NameStyle = "rise";
  reels: Reel[] = [];
  nail: THREE.Group | null = null;
  shot: Shot | null = null;
  // The nail spot in card px (the gold opens out from it).
  np: [number, number];

  // Place: now, target, home.
  x = 0; y = 0; z = 0; sc = 1; ry = 0; op = 1;
  tx = 0; ty = 0; tz = 0; tsc = 1; try = 0; top = 1;
  hx = 0; hy = 0;
  delay = 0;

  // Moments: the last pop, the last hit, when the plate lit, when the name comes.
  pop = -1e9;
  hit = -1e9;
  litT0: number | null = null;
  nameT0: number | null = null;
  // Code moved up (Rc), name in (Rn), nail out (out), flip turn (-1..1).
  rc = 0; rn = 0; out = 0; flip = 0;
  // Quiet: restored, no effects. Dead: leaving the board.
  quiet = false;
  dead = false;
  allDone = false;
  stamped = false;
  revealSound = false;
  redo = false;
  // The HỦY stamp: alpha and scale.
  stampAlpha = 0;
  stampScale = 1;
  // The wipe: -1 cut out, 1 cut in, 0 none; and how much of the card shows.
  cutM = 0;
  wipeVisible = 1;
  landed = false;
  dieAt = 0;
  trip: RerollTrip | null = null;

  constructor(readonly slot: number, readonly w: number, readonly h: number, private readonly ctx: CardContext) {
    const glyphs = Array.from({ length: MAX_GLYPHS }, () => new THREE.Vector4(ATLAS_CELLS - 1, 1, 0, 0));
    const glyphX = Array.from({ length: MAX_GLYPHS }, () => new THREE.Vector2(0, 1));
    this.np = [w * 0.92, h * 0.5];
    this.uniforms = {
      uSize: { value: new THREE.Vector2(w, h) }, uLit: { value: 0 }, uNp: { value: new THREE.Vector2(...this.np) }, uDent: { value: 0 },
      uNailR: { value: nailRadius(w, h) }, uRedo: { value: 0 }, uVoid: { value: 0 }, uFlash: { value: 0 }, uSweep: { value: -5000 },
      uOp: { value: 1 }, uIdxCov: { value: 0 }, uCut: { value: 0 }, uCutM: { value: 0 },
      uAtlas: { value: ctx.atlas }, uCells: { value: ATLAS_CELLS }, uOvl: { value: ctx.blank },
      uG: { value: glyphs }, uGX: { value: glyphX }, uN: { value: 0 }, uGH: { value: 10 }, uGW: { value: 7 },
      uCx: { value: w / 2 }, uCy: { value: h / 2 }, uCk: { value: 1 },
    };
    this.front = new THREE.Mesh(
      ctx.plane,
      new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: VERTEX_PLAIN, fragmentShader: CARD_FRAGMENT, transparent: true, depthWrite: false }),
    );
    this.front.scale.set(w, h, 1);
    this.group.add(this.front);
    ctx.scene.add(this.group);
    this.shadowMesh = new THREE.Mesh(ctx.plane, new THREE.MeshBasicMaterial({ map: ctx.shadow, transparent: true, depthWrite: false, opacity: 0.55 }));
    this.shadowMesh.renderOrder = -1;
    ctx.scene.add(this.shadowMesh);
  }

  // A new code on the card: big and centred while it rolls. `keepSpin` keeps the reels turning (the code came in mid-roll).
  setLabel(label: string, name: string, index: string, style: NameStyle, keepSpin = false) {
    const geometry = (this.geometry = cardGeometry(this.w, this.h, label));
    const digits = geometry.digits;
    const count = Math.min(MAX_GLYPHS, label.length);
    const cell = (digits.gh * ATLAS_CELL_HEIGHT) / GLYPH_CAP_HEIGHT;
    this.uniforms.uGH.value = cell;
    this.uniforms.uGW.value = (cell * ATLAS_CELL_WIDTH) / ATLAS_CELL_HEIGHT;
    this.uniforms.uN.value = count;
    this.uniforms.uCx.value = digits.cx;
    this.uniforms.uCy.value = this.h / 2;
    this.uniforms.uCk.value = 1;
    const previous = this.reels;
    this.reels = Array.from({ length: count }, (_, j) => {
      const reel = reelOf(label[j]);
      const spinning = keepSpin && previous[j] && !previous[j].done;
      return {
        ...reel,
        pos: spinning ? previous[j].pos % reel.range : reel.range > 1 ? Math.random() * reel.range : 0,
        speed: spinning ? previous[j].speed : rnd(12, 16),
        phase: null,
        lockAt: 0,
        settle: null,
        done: reel.range <= 1,
        blur: 0,
        popT: 0,
        x: digits.xs[j],
      };
    });
    (this.uniforms.uGX.value as THREE.Vector2[]).forEach((v, j) => j < count && v.set(digits.xs[j], 1));
    this.label = label;
    this.name = name;
    this.index = index;
    this.style = style;
    this.allDone = false;
    this.nameT0 = null;
    this.rc = this.rn = this.out = this.flip = 0;
    this.stamped = false;
    this.revealSound = false;
  }

  // Stop the rolling reels at the code, one after another from `at`, `gap()` ms apart.
  private lockReels(at: number, gap: () => number) {
    let t = at;
    for (const reel of this.reels) {
      if (reel.range <= 1) continue;
      reel.lockAt = t;
      reel.done = false;
      reel.settle = null;
      t += gap();
    }
    this.allDone = false;
  }

  private makeNail(): THREE.Group {
    const { head, shank, tip, material } = this.ctx.nail;
    const nail = new THREE.Group();
    [head, shank, tip].forEach((geometry) => nail.add(new THREE.Mesh(geometry, material)));
    nail.scale.setScalar(nailRadius(this.w, this.h) / 7);
    this.group.add(nail);
    this.nail = nail;
    return nail;
  }

  clearNail() {
    if (this.nail) this.group.remove(this.nail);
    this.nail = null;
    this.shot = null;
  }

  private toLocal(u: number, v: number) {
    return new THREE.Vector3(u * this.w - this.w / 2, this.h / 2 - v * this.h, 0);
  }

  // A random free spot for the nail, as card fractions.
  nailSpot(): [number, number] {
    return nailSpot(this.w, this.h, this.geometry, !!this.name);
  }

  // The nail already in (a restored card).
  placeNail(u: number, v: number) {
    this.clearNail();
    const nail = this.makeNail();
    const to = this.toLocal(u, v);
    const tilt = randomTilt();
    nail.position.copy(to);
    nail.quaternion.setFromUnitVectors(AXIS_IN, tilt);
    this.np = [u * this.w, v * this.h];
    this.shot = { landed: true, t0: 0, arrive: 0, from: to, to, tilt };
  }

  // The nail flies in from the camera side; the reels stop at `lockTimes` once it is in.
  shoot(u: number, v: number, t0: number, arrive: number, lockTimes: number[]) {
    this.clearNail();
    const nail = this.makeNail();
    const s = Math.max(0.2, this.tsc);
    const to = this.toLocal(u, v);
    const from = new THREE.Vector3(to.x + rnd(-280, 280) / s, to.y - rnd(260, 480) / s, (this.trip ? 900 : 1150) / s);
    nail.position.copy(from);
    const world = this.group.localToWorld(from.clone());
    const size = Math.max(0.6, this.sc);
    this.ctx.particles.glow(world.x, world.y, world.z, 300 * size, 0.16, [1, 0.9, 0.7]);
    this.ctx.particles.glow(world.x, world.y, world.z, 90 * size, 0.1, [1, 1, 0.95]);
    this.shot = { landed: false, t0, arrive, from, to, tilt: randomTilt() };
    this.np = [u * this.w, v * this.h];
    this.litT0 = null;
    this.quiet = false;
    this.out = this.rc = this.rn = 0;
    this.nameT0 = null;
    this.reels.forEach((reel, j) => {
      if (reel.range <= 1) return;
      reel.lockAt = lockTimes[Math.min(j, lockTimes.length - 1)];
      reel.done = false;
      reel.settle = null;
    });
    this.allDone = false;
  }

  // A restored card: reels at the code, plate lit, name in, nothing moving.
  settleQuietly() {
    this.reels.forEach((reel) => {
      reel.done = true;
      reel.pos = reel.offset;
    });
    this.allDone = true;
    this.quiet = true;
    this.litT0 = -1e9;
  }

  // ---------- every frame ----------

  // Returns whether a reel stopped (for the shared stamp sound) and whether the whole code just locked.
  step(env: FrameEnv): { stopped: boolean; locked: boolean } {
    const { now, dt } = env;
    const k = 1 - Math.exp(-dt * 8);
    const kr = 1 - Math.exp(-dt * 6.5);
    if (now >= this.delay) {
      this.x += (this.tx - this.x) * k;
      this.y += (this.ty - this.y) * k;
      this.z += (this.tz - this.z) * k;
      this.sc += (this.tsc - this.sc) * k;
      this.ry += (this.try - this.ry) * kr;
      this.op += (this.top - this.op) * k;
    }
    const stopped = this.stepReels(now, dt);
    let locked = false;
    if (this.reels.length && !this.allDone && this.reels.every((reel) => reel.done)) {
      this.allDone = true;
      if (!this.quiet && !this.dead) {
        locked = true;
        this.pop = now;
        this.ctx.particles.firework(this.worldAt(0, 0, 30), 1.15 * Math.min(1.8, Math.sqrt((this.h * this.sc) / 74.8)));
        this.ctx.sound.play("crack");
      }
    }
    if (this.allDone && this.name && this.nameT0 == null) this.nameT0 = this.quiet ? -1e9 : now + this.ctx.nameDelaySeconds() * 1000;
    this.stepName(now);
    if (this.trip) this.stepTrip(now);
    this.uniforms.uCy.value = lerp(this.h / 2, codeCenterY(this.h), this.rc);
    this.uniforms.uCk.value = lerp(1, this.geometry.digits.kF, this.rc);
    this.redrawOverlay();
    this.stepNail(now, env.dim);
    this.applyUniforms(env);
    return { stopped, locked };
  }

  private stepReels(now: number, dt: number): boolean {
    const reducedMotion = this.ctx.reducedMotion();
    const glyphs = this.uniforms.uG.value as THREE.Vector4[];
    const glyphX = this.uniforms.uGX.value as THREE.Vector2[];
    let stopped = false;
    this.reels.forEach((reel, j) => {
      if (reel.range <= 1) {
        reel.pos = 0;
        reel.blur = 0;
      } else if (reel.done) {
        if (!reel.settle) reel.pos = reel.offset;
        reel.blur = 0;
      } else if (reel.lockAt && now >= reel.lockAt) {
        // Roll on to the code and overshoot a little.
        if (!reel.settle) {
          const base = Math.ceil(reel.pos + 1.3);
          const distance = (((reel.offset - base) % reel.range) + reel.range) % reel.range;
          reel.settle = { from: reel.pos, to: base + distance, t0: now, dur: clamp((4200 * (base + distance - reel.pos)) / (reel.speed * 1000), 300, 1000) };
        }
        const u = seg(now, reel.settle.t0, reel.settle.t0 + reel.settle.dur);
        reel.pos = lerp(reel.settle.from, reel.settle.to, easeBack(u, 1.2));
        reel.blur = (1 - u) * 0.8;
        if (u >= 1) {
          reel.done = true;
          reel.pos = reel.offset;
          reel.settle = null;
          reel.popT = now;
          if (!this.quiet) stopped = true;
        }
      } else {
        // Spinning: one step per character, eased, blurred in the middle of the step.
        const speed = reducedMotion ? 1.5 : reel.speed;
        reel.phase = (reel.phase ?? reel.pos) + speed * dt;
        if (reel.phase > reel.range * 100) reel.phase -= reel.range * 100;
        const whole = Math.floor(reel.phase);
        const part = reel.phase - whole;
        reel.pos = whole + easeInOut(part);
        reel.blur = reducedMotion ? 0 : 0.7 * Math.sin(Math.PI * part);
      }
      const pop = reel.popT ? 1 + 0.22 * (1 - easeOut(seg(now, reel.popT, reel.popT + 240))) : 1;
      glyphs[j].set(reel.base, reel.range, reel.pos, reel.blur);
      glyphX[j].set(reel.x, pop);
    });
    return stopped;
  }

  private stepName(now: number) {
    this.flip = 0;
    if (this.nameT0 == null) {
      this.rc = this.rn = 0;
      return;
    }
    const t = (now - this.nameT0) / 1000;
    switch (this.style) {
      case "type":
        this.rc = easeInOut(seg(t, 0, 0.4));
        this.rn = seg(t, 0.2, 1.4);
        this.out = 0;
        break;
      case "flip": {
        // The nail comes out, the card turns over and shows the name on the way back.
        const f = seg(t, 0.32, 0.92);
        this.rc = this.rn = f >= 0.5 ? 1 : 0;
        this.out = easeIn(seg(t, 0, 0.28));
        this.flip = f <= 0 || f >= 1 ? 0 : f < 0.5 ? easeIn(f * 2) : -(1 - easeOut((f - 0.5) * 2));
        break;
      }
      case "stamp":
        this.rc = easeInOut(seg(t, 0, 0.25));
        this.rn = seg(t, 0.12, 0.44);
        this.out = 0;
        if (this.rn >= 1 && !this.stamped) {
          this.stamped = true;
          if (!this.quiet && t < 2) {
            this.pop = this.hit = now;
            const at = this.worldAt(0, this.h / 2 - nameCenterY(this.h), 20);
            this.ctx.particles.sparks(at.x, at.y, at.z, 18, (nailRadius(this.w, this.h) * this.sc) / 7);
            this.ctx.sound.play("stamp");
          }
        }
        break;
      default:
        this.rc = this.rn = easeInOut(seg(t, 0, 0.65));
        this.out = 0;
    }
    if (!this.revealSound && t >= 0) {
      this.revealSound = true;
      if (!this.quiet && t < 2) this.ctx.sound.play("pop");
    }
  }

  // ---------- the reroll trip ----------

  startTrip(trip: Pick<RerollTrip, "t0" | "from" | "to" | "next">) {
    this.trip = { ...trip, hitDone: false, flySound: false, swapped: false, lit: false, home: false, back: null, backFrom: null, lockAt: null };
  }

  // The new winner is known: the reels stop at its code from `at`. A card still on its way out stops once it has flipped.
  stopTrip(winner: { label: string; name: string }, at: number) {
    const trip = this.trip;
    if (!trip) return;
    trip.next = winner;
    trip.lockAt = at;
    if (!trip.swapped) return;
    this.setLabel(winner.label, winner.name, this.index, this.style, true);
    this.lockReels(at, () => rnd(150, 420));
  }

  sendHome(at: number) {
    if (!this.trip) return;
    this.trip.back = at;
    this.trip.backFrom = { x: this.x, y: this.y, z: this.z, sc: this.sc };
  }

  // Shown once the stopped code is lit and its name is in.
  get tripShown(): boolean {
    const trip = this.trip;
    if (!trip?.lit) return false;
    const now = performance.now();
    return this.name ? this.nameT0 != null && now > this.nameT0 + 900 : this.litT0 != null && now > this.litT0 + 900;
  }

  private stepTrip(now: number) {
    const trip = this.trip!;
    const t = (now - trip.t0) / 1000;
    if (t < 0) return;
    if (!trip.hitDone && t >= 0.14) {
      trip.hitDone = true;
      this.hit = this.pop = now;
      this.ctx.sound.play("stamp");
      const at = this.worldAt(0, 0, 20);
      const scale = (nailRadius(this.w, this.h) * this.sc) / 7;
      this.ctx.particles.sparks(at.x, at.y, at.z, 20, scale);
      this.ctx.particles.glow(at.x, at.y, at.z + 6, 280 * scale, 0.18, [1, 0.3, 0.25]);
    }
    if (!trip.swapped) {
      this.stampAlpha = clamp(t / 0.14, 0, 1);
      this.stampScale = t < 0.14 ? lerp(1.6, 1, easeIn(t / 0.14)) : 1;
    }
    if (trip.back == null) {
      // Out to the middle (1.0 s → 1.8 s), lifted towards the camera on the way.
      const f = seg(t, 1.0, 1.8);
      const e = easeInOut(f);
      if (f > 0) {
        if (!trip.flySound) {
          trip.flySound = true;
          this.ctx.sound.play("whoosh");
        }
        this.moveTo({
          x: lerp(trip.from.x, trip.to.x, e),
          y: lerp(trip.from.y, trip.to.y, e),
          z: lerp(trip.from.z, trip.to.z, e) + Math.sin(Math.PI * f) * 120,
          sc: lerp(trip.from.sc, trip.to.sc, e),
        });
      }
      if (!trip.swapped) this.out = Math.max(this.out, easeIn(seg(t, 1.0, 1.4)));
      // The flip at the middle: the new card shows its rolling face.
      if (t < 1.8) this.flip = 0;
      else if (t < 2.1) this.flip = easeIn(seg(t, 1.8, 2.1));
      else {
        if (!trip.swapped) this.swapToRolling(now);
        this.flip = t < 2.45 ? -(1 - easeOut(seg(t, 2.1, 2.45))) : 0;
      }
    } else {
      const bt = (now - trip.back) / 1000;
      const g = easeInOut(seg(bt, 0, 0.75));
      const from = trip.backFrom!;
      if (bt >= 0) {
        this.moveTo({ x: lerp(from.x, this.hx, g), y: lerp(from.y, this.hy, g), z: lerp(from.z, 0, g) + Math.sin(Math.PI * g) * 60, sc: lerp(from.sc, 1, g) });
        if (bt >= 0.75) trip.home = true;
      }
    }
    // Stopped: the gold opens from the middle (no nail this time), then the name.
    if (trip.swapped && this.allDone && !trip.lit) {
      trip.lit = true;
      this.np = [this.w / 2, this.h / 2];
      this.litT0 = this.hit = now;
    }
  }

  private swapToRolling(now: number) {
    const trip = this.trip!;
    trip.swapped = true;
    this.clearNail();
    this.litT0 = null;
    this.quiet = false;
    this.setLabel(trip.next.label, trip.next.name, this.index, this.style);
    this.stampAlpha = 0;
    this.stampScale = 1;
    this.pop = now;
    this.redo = true;
    this.reels.forEach((reel) => (reel.speed = rnd(10, 17)));
    if (trip.lockAt != null) this.lockReels(Math.max(trip.lockAt, now + 600), () => rnd(150, 420));
  }

  endTrip() {
    this.trip = null;
    this.tz = 0;
    this.tsc = 1;
    this.tx = this.hx;
    this.ty = this.hy;
  }

  private moveTo(p: Placement) {
    this.x = this.tx = p.x;
    this.y = this.ty = p.y;
    this.z = this.tz = p.z;
    this.sc = this.tsc = p.sc;
  }

  // ---------- drawing ----------

  worldAt(x: number, y: number, z: number): THREE.Vector3 {
    this.group.updateMatrixWorld(true);
    return this.group.localToWorld(new THREE.Vector3(x, y, z));
  }

  // The index, name and stamp texture; redrawn only when what it shows has changed. `fontsKey` forces a redraw once the fonts load.
  fontsKey = 0;
  private redrawOverlay() {
    const key = [this.index, this.name, this.rn.toFixed(3), this.style, this.fontsKey, this.stampAlpha.toFixed(2), this.stampScale.toFixed(2)].join("|");
    if (key === this.overlayKey) return;
    this.overlayKey = key;
    let stamp = null;
    if (this.stampAlpha > 0.001) {
      const stampKey = `${this.h.toFixed(1)}|${this.fontsKey}`;
      if (this.stamp?.key !== stampKey) {
        const canvas = this.stamp?.canvas ?? document.createElement("canvas");
        this.stamp = { canvas, key: stampKey, ...drawStampCanvas(canvas, this.h, 7 + this.slot * 7919) };
      }
      stamp = this.stamp;
    }
    drawOverlay(
      this.overlayCanvas,
      {
        w: this.w, h: this.h, margin: this.geometry.margin, index: this.index, name: this.name, nameProgress: this.rn, style: this.style,
        nameCenterX: this.geometry.digits.cx, nameMaxWidth: this.geometry.nameMaxWidth, stampAlpha: this.stampAlpha, stampScale: this.stampScale,
      },
      stamp,
    );
    if (!this.overlayTexture) {
      this.overlayTexture = new THREE.CanvasTexture(this.overlayCanvas);
      this.overlayTexture.generateMipmaps = false;
      this.overlayTexture.minFilter = THREE.LinearFilter;
      this.uniforms.uOvl.value = this.overlayTexture;
    } else this.overlayTexture.needsUpdate = true;
  }

  private stepNail(now: number, dim: number) {
    const shot = this.shot;
    const nail = this.nail;
    if (!shot || !nail) return;
    if (!shot.landed) {
      if (now >= shot.arrive) {
        // The hit: sparks, the thunk, the plate starts to light.
        shot.landed = true;
        nail.position.copy(shot.to);
        nail.quaternion.setFromUnitVectors(AXIS_IN, shot.tilt);
        this.litT0 = this.hit = now;
        const at = this.worldAt(shot.to.x, shot.to.y, shot.to.z);
        const scale = (nailRadius(this.w, this.h) * this.sc) / 7;
        this.ctx.particles.sparks(at.x, at.y, at.z, 26, scale);
        this.ctx.particles.glow(at.x, at.y, at.z + 6, 360 * scale, 0.22, [1, 0.78, 0.5]);
        this.ctx.particles.glow(at.x, at.y, at.z + 8, 110 * scale, 0.14, [1, 1, 0.92]);
        this.ctx.sound.play("thunk");
        this.ctx.sound.play("hit", this.slot);
      } else if (now >= shot.t0) {
        const u = clamp((now - shot.t0) / (shot.arrive - shot.t0), 0, 1);
        nail.position.lerpVectors(shot.from, shot.to, 1 - Math.pow(1 - u, 1.6));
        nail.quaternion.setFromUnitVectors(AXIS_IN, shot.to.clone().sub(shot.from).normalize());
        const at = this.worldAt(nail.position.x, nail.position.y, nail.position.z);
        this.ctx.particles.glow(at.x, at.y, at.z, 34 * Math.max(0.6, this.sc), 0.18, [1, 0.85, 0.6]);
      }
    }
    if (shot.landed) {
      // The nail is pulled out before the card flips over for the name.
      const scale = nailRadius(this.w, this.h) / 7;
      nail.position.copy(shot.to).addScaledVector(shot.tilt, -60 * scale * this.out);
      nail.scale.setScalar(scale * Math.max(0.001, 1 - this.out));
      nail.visible = this.out < 0.999 && Math.cos(this.ry) > 0.05 && (!!this.trip || dim < 0.4);
    }
  }

  // Hide the nail once the wipe line has passed it (`lineX` in screen px on the slant).
  hideNailBehind(lineX: number, left: number, top: number) {
    if (!this.nail) return;
    if (left + this.np[0] + 0.45 * (top + this.np[1]) < lineX) this.nail.visible = false;
  }

  hideNail() {
    if (this.nail) this.nail.visible = false;
  }

  setCut(cut: number, mode: number) {
    this.uniforms.uCut.value = cut;
    this.uniforms.uCutM.value = mode;
  }

  private applyUniforms(env: FrameEnv) {
    const { now, dim } = env;
    const lit = this.litT0 == null ? 0 : easeOut(seg(now, this.litT0, this.litT0 + 400));
    const pp = Math.exp(-(now - this.pop) / 140);
    const hh = Math.exp(-(now - this.hit) / 180);
    const flash = Math.max(Math.max(0, 1 - (now - this.pop) / 420) * 0.3, Math.max(0, 1 - (now - this.hit) / 300) * 0.55);
    const u = this.uniforms;
    const g = this.geometry;
    u.uLit.value = lit;
    (u.uNp.value as THREE.Vector2).set(this.np[0], this.np[1]);
    u.uDent.value = lit > 0 && this.shot?.landed ? 1 - this.out : 0;
    u.uFlash.value = flash;
    u.uOp.value = clamp(this.op, 0, 1) * (this.trip ? 1 : 1 - 0.74 * dim);
    u.uRedo.value = this.redo ? 1 : 0;
    u.uVoid.value = this.stampAlpha;
    // The index turns dark once the gold has reached it.
    const corner = g.margin + 10;
    u.uIdxCov.value = clamp((lit * (Math.max(this.np[0] - g.margin, g.margin + g.plateWidth - this.np[0]) + 10) - Math.abs(corner - this.np[0])) / 14, 0, 1);
    u.uSweep.value = this.ctx.reducedMotion() ? -5000 : env.sweepX - (this.x + 960 - this.w / 2) - 0.45 * (540 - this.y - this.h / 2);

    // Place, pop, the knock of the nail, the flip for the name.
    this.group.position.set(this.x, this.y, this.z + (18 * pp - 10 * hh) * this.sc);
    this.group.rotation.set((this.flip * Math.PI) / 2 + 0.05 * hh * Math.sin((now - this.hit) / 28), this.ry + 0.03 * hh * Math.sin((now - this.hit) / 34), 0);
    this.group.scale.setScalar(this.sc * (1 + 0.04 * pp));
    this.front.renderOrder = this.trip ? 10 : 0;
    this.shadowMesh.renderOrder = this.trip ? 9 : -1;
    const facing = Math.abs(Math.cos(this.ry));
    this.shadowMesh.position.set(this.x, this.y - 8 * this.sc, this.z - 8);
    this.shadowMesh.scale.set(this.w * 1.63 * this.sc * Math.max(0.12, facing), this.h * 2.29 * this.sc * Math.max(0.1, Math.cos((this.flip * Math.PI) / 2)), 1);
    this.shadowMesh.material.opacity = 0.55 * clamp(this.op, 0, 1) * (this.cutM ? this.wipeVisible : 1);
  }

  dispose() {
    this.ctx.scene.remove(this.group);
    this.ctx.scene.remove(this.shadowMesh);
    this.front.material.dispose();
    this.shadowMesh.material.dispose();
    this.overlayTexture?.dispose();
  }
}
