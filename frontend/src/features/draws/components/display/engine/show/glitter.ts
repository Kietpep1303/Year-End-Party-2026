import * as THREE from "three";

import { rnd } from "../math";
import { GpuBag } from "./gpu";

const COUNT = 700;

type Mote = { on: boolean; x: number; y: number; z: number; vx: number; vy: number; age: number; life: number; phase: number; bright: number };

// Gold glitter dust rising out of the open gift box in its cone of light: a burst on the pop, then a steady stream.
export class Glitter {
  private readonly gpu = new GpuBag();
  private readonly motes: Mote[] = [];
  private readonly geometry: THREE.BufferGeometry;
  private readonly positions = new Float32Array(COUNT * 3);
  private readonly colors = new Float32Array(COUNT * 3);
  private next = 0;
  private clock = 0;

  constructor(parent: THREE.Object3D) {
    this.geometry = this.gpu.keep(new THREE.BufferGeometry());
    this.geometry.setAttribute("position", new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute("color", new THREE.BufferAttribute(this.colors, 3));
    const map = this.gpu.radial([[0, "rgba(255,255,240,1)"], [0.25, "rgba(255,225,140,0.7)"], [1, "rgba(255,190,80,0)"]]);
    const points = new THREE.Points(
      this.geometry,
      this.gpu.keep(new THREE.PointsMaterial({ map, size: 62, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })),
    );
    points.frustumCulled = false;
    points.renderOrder = 9.5;
    parent.add(points);
    for (let i = 0; i < COUNT; i++) this.motes.push({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, age: 0, life: 1, phase: 0, bright: 1 });
  }

  // One mote over the box's mouth: a fast one of the burst, or a slow one anywhere up the light.
  spawn(mouth: THREE.Vector3, burst: boolean) {
    const mote = this.motes[this.next];
    this.next = (this.next + 1) % COUNT;
    const height = burst ? rnd(0, 200) : rnd(0, 900);
    const half = 70 + height * 0.55;
    Object.assign(mote, { on: true, age: 0, life: rnd(1.6, 4.2), phase: rnd(0, 6.3), bright: rnd(0.5, 1.3) });
    mote.x = mouth.x + rnd(-half, half);
    mote.y = mouth.y + height;
    mote.z = mouth.z + rnd(-200, 200);
    const speed = burst ? rnd(400, 1300) : rnd(30, 120);
    const angle = ((mote.x - mouth.x) / Math.max(60, half)) * 0.6;
    mote.vx = Math.sin(angle) * speed;
    mote.vy = Math.cos(angle) * speed;
  }

  step(dt: number) {
    this.clock += dt;
    for (let i = 0; i < COUNT; i++) {
      const mote = this.motes[i];
      if (mote.on) {
        mote.age += dt;
        if (mote.age > mote.life) mote.on = false;
        const drag = Math.exp(-2.5 * dt);
        mote.vx *= drag;
        mote.vy = mote.vy * drag + 26 * dt;
        mote.x += mote.vx * dt;
        mote.y += mote.vy * dt;
      }
      if (!mote.on) {
        this.positions.set([0, -9999, 0], i * 3);
        continue;
      }
      const fade = Math.min(1, mote.age / 0.2) * Math.min(1, (mote.life - mote.age) / 0.6);
      const k = fade * mote.bright * (0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(this.clock * 9 + mote.phase * 3), 3));
      this.positions.set([mote.x, mote.y, mote.z], i * 3);
      this.colors.set([k, k * 0.88, k * 0.62], i * 3);
    }
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.color.needsUpdate = true;
  }

  reset() {
    this.motes.forEach((mote) => (mote.on = false));
  }

  dispose() {
    this.gpu.dispose();
  }
}
