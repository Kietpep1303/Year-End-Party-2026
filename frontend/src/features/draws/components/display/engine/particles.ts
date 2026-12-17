import * as THREE from "three";

import { CONFETTI_FRAGMENT, CONFETTI_VERTEX, GLOW_FRAGMENT, POINT_VERTEX, SPARK_FRAGMENT } from "./shaders";
import { lerp, pick, rnd } from "./math";
import type { Timeline } from "./timeline";

export type Rgb = [number, number, number];

type Particle = {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  life: number; max: number;
  size: number; color: Rgb;
  gravity: number; drag: number;
  // A glow that only fades (no motion), a firework star (twinkles as it dies), or a hot one (bright until the end).
  flat?: boolean; twinkle?: boolean; hot?: boolean; phase?: number;
};

type Confetto = {
  x: number; y: number; z: number; vx: number; vy: number;
  terminal: number; sway: number; freq: number; phase: number;
  life: number; size: number; color: Rgb; rot: number; spin: number;
};

// A firework on its way up, from below the screen to where it bursts.
type Rocket = { x0: number; y0: number; x1: number; y1: number; t: number; duration: number; burst: () => void };

// The warm colours of the fireworks.
const FIREWORK_COLORS: Rgb[] = [[1, 0.84, 0.5], [1, 0.95, 0.82], [1, 0.62, 0.36], [1, 0.36, 0.32], [0.98, 0.72, 0.3]];
// Red, gold, cream and white paper.
const CONFETTI_COLORS: Rgb[] = [[0.88, 0.02, 0.12], [1, 0.8, 0.4], [1, 0.95, 0.86], [1, 1, 1], [0.95, 0.68, 0.3], [0.72, 0, 0.06]];

// A fixed-size buffer of points drawn in one call. `extra` adds per-point attributes (the confetti's rotation).
class PointPool<T> {
  items: T[] = [];
  readonly positions: Float32Array;
  readonly colors: Float32Array;
  readonly sizes: Float32Array;
  readonly alphas: Float32Array;
  readonly geometry = new THREE.BufferGeometry();
  readonly points: THREE.Points;
  private readonly attributes: THREE.BufferAttribute[] = [];

  constructor(readonly capacity: number, material: THREE.ShaderMaterial, scene: THREE.Scene, renderOrder: number, extra: Record<string, Float32Array> = {}) {
    this.positions = new Float32Array(capacity * 3);
    this.colors = new Float32Array(capacity * 3);
    this.sizes = new Float32Array(capacity);
    this.alphas = new Float32Array(capacity);
    const all: Record<string, [Float32Array, number]> = {
      position: [this.positions, 3],
      aColor: [this.colors, 3],
      aSize: [this.sizes, 1],
      aAlpha: [this.alphas, 1],
      ...Object.fromEntries(Object.entries(extra).map(([name, array]) => [name, [array, 1] as [Float32Array, number]])),
    };
    for (const [name, [array, itemSize]] of Object.entries(all)) {
      const attribute = new THREE.BufferAttribute(array, itemSize);
      this.geometry.setAttribute(name, attribute);
      this.attributes.push(attribute);
    }
    this.geometry.setDrawRange(0, 0);
    this.points = new THREE.Points(this.geometry, material);
    this.points.frustumCulled = false;
    this.points.renderOrder = renderOrder;
    scene.add(this.points);
  }

  add(item: T) {
    if (this.items.length >= this.capacity) this.items.shift();
    this.items.push(item);
  }

  write(index: number, x: number, y: number, z: number, color: Rgb, brightness: number, size: number, alpha: number) {
    this.positions.set([x, y, z], index * 3);
    this.colors.set([color[0] * brightness, color[1] * brightness, color[2] * brightness], index * 3);
    this.sizes[index] = size;
    this.alphas[index] = alpha;
  }

  commit(count: number) {
    this.geometry.setDrawRange(0, count);
    this.attributes.forEach((attribute) => (attribute.needsUpdate = true));
  }

  dispose() {
    this.geometry.dispose();
    (this.points.material as THREE.Material).dispose();
  }
}

// Sparks, glows, fireworks and confetti. World units are screen pixels on the card plane, origin in the middle, y up.
export class ParticleSystem {
  fireworksEnabled = true;
  private readonly sparksPool: PointPool<Particle>;
  private readonly glowPool: PointPool<Particle>;
  private readonly confettiPool: PointPool<Confetto>;
  private readonly rotations: Float32Array;
  private rockets: Rocket[] = [];

  constructor(scene: THREE.Scene, pointScale: number, private readonly timeline: Timeline) {
    const material = (fragmentShader: string, vertexShader = POINT_VERTEX, additive = false) =>
      new THREE.ShaderMaterial({
        uniforms: { uScale: { value: pointScale } },
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        ...(additive ? { blending: THREE.AdditiveBlending } : {}),
      });
    this.sparksPool = new PointPool<Particle>(4000, material(SPARK_FRAGMENT), scene, 10);
    this.glowPool = new PointPool<Particle>(12000, material(GLOW_FRAGMENT, POINT_VERTEX, true), scene, 10);
    this.rotations = new Float32Array(900);
    this.confettiPool = new PointPool<Confetto>(900, material(CONFETTI_FRAGMENT, CONFETTI_VERTEX), scene, 11, { aRot: this.rotations });
  }

  private emit(particle: Particle, additive: boolean) {
    (additive ? this.glowPool : this.sparksPool).add(particle);
  }

  // A soft burst of light, gone in a moment.
  glow(x: number, y: number, z: number, size: number, life: number, color: Rgb = [1, 0.86, 0.62]) {
    this.emit({ x, y, z, vx: 0, vy: 0, vz: 0, life, max: life, size, color, gravity: 0, drag: 0, flat: true }, true);
  }

  // A short spray of hot sparks (a nail hit, a stamp).
  sparks(x: number, y: number, z: number, count: number, scale: number) {
    for (let i = 0; i < count; i++) {
      const angle = rnd(0, Math.PI * 2);
      const speed = rnd(200, 600) * scale;
      this.emit(
        {
          x, y, z: z + 4,
          vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed + 100 * scale, vz: rnd(0, 250),
          life: rnd(0.22, 0.5), max: 0.5, size: rnd(3, 6) * scale,
          color: Math.random() < 0.6 ? [1, 0.86, 0.52] : [1, 0.56, 0.26],
          gravity: 900, drag: 2.5,
        },
        i % 2 === 0,
      );
    }
  }

  // One firework shell: a sphere of stars that fall and twinkle out.
  shell(x: number, y: number, z: number, scale: number, count: number, speed: number, color: Rgb, color2: Rgb = [1, 1, 1]) {
    this.glow(x, y, z, 240 * scale, 0.28, [1, 0.8, 0.55]);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const b = Math.acos(2 * Math.random() - 1);
      const v = speed * scale * (0.8 + 0.2 * Math.random());
      this.emit(
        {
          x, y, z,
          vx: Math.cos(a) * Math.sin(b) * v, vy: Math.sin(a) * Math.sin(b) * v, vz: Math.cos(b) * v * 0.5,
          life: rnd(1.3, 2.1), max: 2.1, size: rnd(7, 12) * scale,
          color: Math.random() < 0.85 ? color : color2,
          gravity: 90, drag: 1.35, twinkle: true, phase: rnd(0, 6.28), hot: true,
        },
        true,
      );
    }
  }

  // A card's code has stopped: a shell bursts from it, and a smaller one a moment later.
  firework(at: THREE.Vector3, scale: number) {
    if (!this.fireworksEnabled) return;
    const c1 = pick(FIREWORK_COLORS);
    const c2 = pick(FIREWORK_COLORS);
    this.shell(at.x, at.y, at.z, scale, 160, 620, c1, c2);
    this.shell(at.x, at.y, at.z, scale, 60, 280, c2, c1);
    this.timeline.later(220, () => this.shell(at.x + rnd(-160, 160) * scale, at.y + rnd(60, 150) * scale, at.z, scale * 0.85, 90, 480, pick(FIREWORK_COLORS), c1));
  }

  // The whole board is drawn: big shells across the screen, each one shot up from the bottom edge on a trail of sparks and
  // bursting at the top of its climb (`rise` false: they burst in place, for reduced motion). `onLaunch` and `onBoom` play the
  // sounds of each.
  celebrate({ rise, onLaunch, onBoom }: { rise: boolean; onLaunch: () => void; onBoom: () => void }) {
    if (!this.fireworksEnabled) return;
    for (let k = 0; k < 9; k++) {
      this.timeline.later(k * 260 + rnd(0, 160), () => {
        const x = rnd(-780, 780);
        const y = rnd(-60, 330);
        const c1 = pick(FIREWORK_COLORS);
        const c2 = pick(FIREWORK_COLORS);
        const burst = () => {
          this.shell(x, y, 120, 1.9, 230, 620, c1, c2);
          this.shell(x, y, 120, 1.9, 90, 280, c2, c1);
          onBoom();
        };
        if (!rise) return burst();
        this.rockets.push({ x0: x + rnd(-90, 90), y0: -600, x1: x, y1: y, t: 0, duration: rnd(0.95, 1.3), burst });
        onLaunch();
      });
    }
  }

  // A shower of confetti from the top of the screen.
  confetti(count: number) {
    for (let i = 0; i < count; i++) {
      this.confettiPool.add({
        x: rnd(-1050, 1050), y: rnd(580, 900), z: rnd(40, 320),
        vx: rnd(-160, 160), vy: rnd(-560, -300),
        terminal: rnd(230, 360), sway: rnd(35, 95), freq: rnd(2.2, 4.6), phase: rnd(0, 6.28),
        life: rnd(5.5, 7), size: rnd(16, 26), color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        rot: rnd(0, 6.28), spin: rnd(-6, 6),
      });
    }
  }

  step(dt: number) {
    this.stepRockets(dt);
    this.stepParticles(this.sparksPool, dt);
    this.stepParticles(this.glowPool, dt);
    this.stepConfetti(dt);
  }

  // Each rocket slows as it climbs: a bright head and a trail of sparks falling behind it, then the burst.
  private stepRockets(dt: number) {
    this.rockets = this.rockets.filter((rocket) => {
      rocket.t += dt;
      const u = Math.min(1, rocket.t / rocket.duration);
      const e = 1 - (1 - u) * (1 - u);
      const x = lerp(rocket.x0, rocket.x1, e);
      const y = lerp(rocket.y0, rocket.y1, e);
      this.glow(x, y, 120, 120, 0.1, [1, 0.72, 0.4]);
      this.glow(x, y, 121, 40, 0.08, [1, 1, 0.92]);
      for (let i = 0; i < 4; i++) {
        this.emit(
          {
            x: x + rnd(-4, 4), y: y - rnd(0, 14), z: 120,
            vx: rnd(-40, 40), vy: rnd(-160, -50), vz: 0,
            life: rnd(0.4, 0.8), max: 0.8, size: rnd(5, 9),
            color: Math.random() < 0.7 ? [1, 0.78, 0.42] : [1, 0.95, 0.8],
            gravity: 200, drag: 1.5,
          },
          true,
        );
      }
      if (u < 1) return true;
      rocket.burst();
      return false;
    });
  }

  private stepParticles(pool: PointPool<Particle>, dt: number) {
    let count = 0;
    pool.items = pool.items.filter((p) => {
      p.life -= dt;
      if (p.life <= 0) return false;
      const damping = Math.exp(-p.drag * dt);
      p.vx *= damping;
      p.vy *= damping;
      p.vz *= damping;
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const u = p.life / p.max;
      let alpha = p.flat ? u * u : p.hot ? Math.min(1, p.life * 1.6) : Math.min(0.92, p.life * 2.2);
      if (p.twinkle && u < 0.5) alpha *= 0.45 + 0.55 * Math.abs(Math.sin((p.phase ?? 0) + p.life * 30));
      const size = p.flat ? p.size * (0.7 + 0.3 * u) : p.size * (0.35 + 0.65 * u);
      pool.write(count++, p.x, p.y, p.z, p.color, 1, size, alpha);
      return true;
    });
    pool.commit(count);
  }

  private stepConfetti(dt: number) {
    const pool = this.confettiPool;
    let count = 0;
    pool.items = pool.items.filter((c) => {
      c.life -= dt;
      if (c.life <= 0 || c.y < -700) return false;
      const target = -c.terminal * (0.65 + 0.5 * Math.abs(Math.sin(c.phase)));
      c.vy += (target - c.vy) * (1 - Math.exp(-2.4 * dt));
      c.vx *= Math.exp(-1.6 * dt);
      c.phase += dt * c.freq;
      c.x += (c.vx + Math.cos(c.phase) * c.sway) * dt;
      c.y += c.vy * dt;
      c.rot += c.spin * dt;
      this.rotations[count] = c.rot;
      pool.write(count++, c.x, c.y, c.z, c.color, 0.55 + 0.45 * Math.abs(Math.cos(c.phase)), c.size, Math.min(1, c.life));
      return true;
    });
    pool.commit(count);
  }

  dispose() {
    this.sparksPool.dispose();
    this.glowPool.dispose();
    this.confettiPool.dispose();
  }
}
