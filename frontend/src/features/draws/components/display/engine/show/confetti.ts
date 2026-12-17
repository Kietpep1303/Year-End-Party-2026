import * as THREE from "three";

import { lerp, rnd } from "../math";
import { GpuBag } from "./gpu";

const COUNT = 520;
const PALETTE = ["#FFD45A", "#F6B73C", "#FFE9A8", "#F2C14E", "#E8A33A", "#FFF1C4", "#D99A2B", "#FF3B3B"];

type Foil = { on: boolean; p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; w: THREE.Vector3; sx: number; sy: number; phase: number };

// Small metallic foils that catch the studio light as they turn: blown out of the gift box, thrown up by the prize, then a gentle
// rain from the top of the screen.
export class Confetti {
  private readonly gpu = new GpuBag();
  private readonly mesh: THREE.InstancedMesh;
  private readonly foils: Foil[] = [];
  private readonly dummy = new THREE.Object3D();
  private readonly at = new THREE.Vector3();
  private readonly velocity = new THREE.Vector3();
  private next = 0;
  private clock = 0;
  private rainDue = 0;

  constructor(parent: THREE.Object3D) {
    const material = this.gpu.keep(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, metalness: 0.55, roughness: 0.28, envMapIntensity: 1.5 }));
    this.mesh = new THREE.InstancedMesh(this.gpu.keep(new THREE.PlaneGeometry(1, 1)), material, COUNT);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 40;
    const colors = PALETTE.map((hex) => new THREE.Color(hex));
    for (let i = 0; i < COUNT; i++) {
      this.foils.push({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), sx: 1, sy: 1, phase: 0 });
      this.mesh.setColorAt(i, colors[i % colors.length]);
    }
    parent.add(this.mesh);
  }

  spawn(p: THREE.Vector3, v: THREE.Vector3) {
    const foil = this.foils[this.next];
    this.next = (this.next + 1) % COUNT;
    foil.on = true;
    foil.p.copy(p);
    foil.v.copy(v);
    foil.r.set(rnd(0, 6.3), rnd(0, 6.3), rnd(0, 6.3));
    foil.w.set(rnd(-6, 6), rnd(-6, 6), rnd(-4, 4));
    const square = Math.random() < 0.3;
    foil.sx = square ? rnd(12, 18) : rnd(16, 28);
    foil.sy = square ? foil.sx : rnd(7, 11);
    foil.phase = rnd(0, 6.3);
  }

  // `count` foils thrown up and out from around (x, y, z): up to `fan` radians either side of straight up, at minSpeed..maxSpeed px/s.
  burst(x: number, y: number, z: number, count: number, { fan = 1.25, spreadX = 160, spreadZ = 120, minSpeed = 900, maxSpeed = 2100, depthSpeed = 500 } = {}) {
    for (let i = 0; i < count; i++) {
      const angle = rnd(-fan, fan);
      const speed = rnd(minSpeed, maxSpeed);
      this.at.set(x + rnd(-spreadX / 2, spreadX / 2), y, z + rnd(-spreadZ / 2, spreadZ / 2));
      this.velocity.set(Math.sin(angle) * speed, Math.cos(angle) * speed, rnd(-0.2, 0.8) * depthSpeed);
      this.spawn(this.at, this.velocity);
    }
  }

  // A gentle rain from above the screen, `perSecond` foils.
  rain(dt: number, perSecond: number) {
    this.rainDue += dt * perSecond;
    while (this.rainDue > 1) {
      this.rainDue -= 1;
      this.at.set(rnd(-1000, 1000), 640, rnd(-200, 200));
      this.velocity.set(rnd(-30, 30), rnd(-200, -120), 0);
      this.spawn(this.at, this.velocity);
    }
  }

  step(dt: number) {
    this.clock += dt;
    for (let i = 0; i < COUNT; i++) {
      const foil = this.foils[i];
      if (foil.on) {
        foil.v.y -= 1500 * dt;
        const drag = Math.exp(-2.2 * dt);
        foil.v.x *= drag;
        foil.v.z *= drag;
        if (foil.v.y < -260) foil.v.y = lerp(foil.v.y, -260, 1 - Math.exp(-6 * dt));
        foil.p.x += (foil.v.x + Math.sin(this.clock * 2.3 + foil.phase) * 60) * dt;
        foil.p.y += foil.v.y * dt;
        foil.p.z += foil.v.z * dt;
        foil.r.x += foil.w.x * dt;
        foil.r.y += foil.w.y * dt;
        foil.r.z += foil.w.z * dt;
        if (foil.p.y < -720) foil.on = false;
      }
      this.dummy.position.copy(foil.p);
      this.dummy.rotation.copy(foil.r);
      if (foil.on) this.dummy.scale.set(foil.sx, foil.sy, 1);
      else this.dummy.scale.setScalar(0.0001);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  reset() {
    this.foils.forEach((foil) => (foil.on = false));
    this.rainDue = 0;
  }

  dispose() {
    this.gpu.dispose();
    this.mesh.dispose();
  }
}
