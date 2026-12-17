import * as THREE from "three";

import { easeOut, lerp, rnd } from "../math";
import { GpuBag } from "./gpu";

const PUFFS = 14;
const STREAMERS = 18;

type Puff = { sprite: THREE.Sprite; p: THREE.Vector3; v: THREE.Vector3; age: number; life: number; from: number; to: number; turn: number };
type Streamer = { mesh: THREE.Mesh; p: THREE.Vector3; v: THREE.Vector3; w: THREE.Vector3; age: number };

// A curly paper streamer: a ribbon wound round a line.
function streamerGeometry(): THREE.BufferGeometry {
  const steps = 48;
  const length = rnd(200, 350);
  const radius = rnd(14, 22);
  const turns = rnd(2.5, 4);
  const width = rnd(11, 16);
  const vertices: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= steps; j++) {
    const t = j / steps;
    const angle = t * turns * Math.PI * 2;
    const x = t * length - length / 2;
    const y = Math.sin(angle) * radius;
    const z = Math.cos(angle) * radius;
    vertices.push(x - width / 2, y, z, x + width / 2, y, z);
    if (j < steps) index.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

// What the pop throws out besides the sparks: a soft puff of smoke and curly gold, red and white streamers.
export class PopDebris {
  private readonly gpu = new GpuBag();
  private readonly puffs: Puff[] = [];
  private readonly streamers: Streamer[] = [];

  constructor(parent: THREE.Object3D) {
    const puffMap = this.gpu.paint(256, 256, (g) => {
      for (let i = 0; i < 22; i++) {
        const x = 128 + rnd(-55, 55);
        const y = 128 + rnd(-55, 55);
        const r = rnd(40, 90);
        const gradient = g.createRadialGradient(x, y, 0, x, y, r);
        gradient.addColorStop(0, "rgba(255,255,255,0.22)");
        gradient.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = gradient;
        g.fillRect(0, 0, 256, 256);
      }
    });
    for (let i = 0; i < PUFFS; i++) {
      const sprite = new THREE.Sprite(this.gpu.keep(new THREE.SpriteMaterial({ map: puffMap, color: 0xffe9d2, transparent: true, depthWrite: false, opacity: 0 })));
      sprite.visible = false;
      parent.add(sprite);
      this.puffs.push({ sprite, p: new THREE.Vector3(), v: new THREE.Vector3(), age: 9, life: 1.5, from: 80, to: 400, turn: 0 });
    }
    const gold = this.gpu.keep(new THREE.MeshStandardMaterial({ color: 0xf2be55, metalness: 1, roughness: 0.22, envMapIntensity: 1.3, side: THREE.DoubleSide }));
    const red = this.gpu.keep(new THREE.MeshStandardMaterial({ color: 0xe3101e, roughness: 0.35, side: THREE.DoubleSide, envMapIntensity: 0.9 }));
    const white = this.gpu.keep(new THREE.MeshStandardMaterial({ color: 0xfff4e4, roughness: 0.35, side: THREE.DoubleSide, envMapIntensity: 0.8 }));
    const materials = [gold, red, white];
    for (let i = 0; i < STREAMERS; i++) {
      const mesh = new THREE.Mesh(this.gpu.keep(streamerGeometry()), materials[i % 3]);
      mesh.visible = false;
      parent.add(mesh);
      this.streamers.push({ mesh, p: new THREE.Vector3(), v: new THREE.Vector3(), w: new THREE.Vector3(), age: 9 });
    }
  }

  // The pop at the box's mouth.
  burst(mouth: THREE.Vector3) {
    for (const puff of this.puffs) {
      const angle = rnd(-1.3, 1.3);
      puff.age = 0;
      puff.life = rnd(1.1, 1.9);
      puff.p.set(mouth.x + rnd(-80, 80), mouth.y + 20 + rnd(0, 30), mouth.z + 30 + rnd(-40, 40));
      puff.v.set(Math.sin(angle) * rnd(200, 620), rnd(140, 480), 0);
      puff.from = rnd(90, 150);
      puff.to = rnd(300, 560);
      puff.turn = rnd(-0.75, 0.75);
      puff.sprite.material.rotation = rnd(0, 6.3);
    }
    for (const streamer of this.streamers) {
      const angle = rnd(-1.2, 1.2);
      const speed = rnd(650, 1300);
      streamer.age = 0;
      streamer.p.set(mouth.x + rnd(-70, 70), mouth.y, mouth.z + 50 + rnd(-50, 50));
      streamer.v.set(Math.sin(angle) * speed, Math.cos(angle) * speed + 200, rnd(-60, 240));
      streamer.w.set(rnd(-3.5, 3.5), rnd(-3.5, 3.5), rnd(-4.5, 4.5));
      streamer.mesh.rotation.set(rnd(0, 6), rnd(0, 6), rnd(0, 6));
    }
  }

  step(dt: number) {
    for (const puff of this.puffs) {
      puff.age += dt;
      puff.sprite.visible = puff.age <= puff.life;
      if (!puff.sprite.visible) continue;
      const k = puff.age / puff.life;
      puff.v.multiplyScalar(Math.exp(-2.4 * dt));
      puff.p.addScaledVector(puff.v, dt);
      puff.sprite.position.copy(puff.p);
      const size = lerp(puff.from, puff.to, easeOut(k));
      puff.sprite.scale.set(size, size, 1);
      puff.sprite.material.rotation += puff.turn * dt;
      puff.sprite.material.opacity = 0.75 * Math.pow(1 - k, 1.6) * Math.min(1, puff.age / 0.06);
    }
    for (const streamer of this.streamers) {
      streamer.age += dt;
      streamer.mesh.visible = streamer.age <= 6 && streamer.p.y >= -800;
      if (!streamer.mesh.visible) continue;
      streamer.v.y -= 900 * dt;
      streamer.v.x *= Math.exp(-2.4 * dt);
      streamer.v.z *= Math.exp(-2.4 * dt);
      if (streamer.v.y < -210) streamer.v.y = lerp(streamer.v.y, -210, 1 - Math.exp(-5 * dt));
      streamer.p.addScaledVector(streamer.v, dt);
      streamer.mesh.position.copy(streamer.p);
      streamer.mesh.rotation.x += streamer.w.x * dt;
      streamer.mesh.rotation.y += streamer.w.y * dt;
      streamer.mesh.rotation.z += streamer.w.z * dt;
      streamer.mesh.scale.setScalar(lerp(0.25, 1, easeOut(streamer.age / 0.25)));
    }
  }

  reset() {
    this.puffs.forEach((puff) => {
      puff.age = 9;
      puff.sprite.visible = false;
    });
    this.streamers.forEach((streamer) => {
      streamer.age = 9;
      streamer.mesh.visible = false;
    });
  }

  dispose() {
    this.gpu.dispose();
  }
}
