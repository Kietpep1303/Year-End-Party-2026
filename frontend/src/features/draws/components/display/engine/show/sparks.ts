import * as THREE from "three";

import { clamp, rnd } from "../math";
import type { GiftBox } from "./gift-box";
import { randomDirection } from "./gift-box";
import { GpuBag } from "./gpu";
import { SHOW_CAMERA_Z, TITLE_Z } from "./layout";

const COUNT = 1100;
// How long a streak is: the way the spark went in this many seconds (motion blur).
const SHUTTER = 0.04;

// Each spark is drawn as a streak from where it was a moment ago to where it is, projected through the camera: near the lens long
// and thick, far away fine threads, soft when far from the title's plane (depth of field).
const SPARK_VERTEX = `
attribute vec3 aHead; attribute vec3 aTail; attribute vec4 aCol; uniform vec2 uRes; uniform float uFocus;
varying vec3 vC; varying float vS; varying float vY; varying float vL; varying float vHW; varying float vQ; varying float vSoft;
void main(){
  vec4 ch = projectionMatrix * viewMatrix * vec4(aHead, 1.0); vec4 ct = projectionMatrix * viewMatrix * vec4(aTail, 1.0);
  vec2 hp = ch.xy / ch.w * uRes * 0.5, tp = ct.xy / ct.w * uRes * 0.5;
  vec2 d = hp - tp; float L = length(d); vec2 dn = L > 0.001 ? d / L : vec2(1.0, 0.0); vec2 nn = vec2(-dn.y, dn.x);
  float hw = aCol.w * projectionMatrix[1][1] * uRes.y * 0.5 / ch.w, k = 1.0;
  if (hw < 0.65) { k = hw / 0.65; hw = 0.65; }
  float blur = abs(ch.w - uFocus) / uFocus * (ch.w < uFocus ? 34.0 : 9.0), he = hw + blur * 0.5;
  k *= pow(hw / he, 0.8); float soft = clamp(blur / (blur + hw * 2.0), 0.0, 1.0); hw = he;
  float q = hw * 4.0, x = position.x, y = position.y;
  vec2 p = mix(tp, hp, x) + nn * y * q + dn * (x * 2.0 - 1.0) * q;
  float w = mix(ct.w, ch.w, x);
  gl_Position = vec4(p / (uRes * 0.5) * w, mix(ct.z, ch.z, x), w);
  vC = aCol.rgb * k; vS = mix(-q, L + q, x); vY = y * q; vL = L; vHW = hw; vQ = q; vSoft = soft;
}`;
const SPARK_FRAGMENT = `
varying vec3 vC; varying float vS; varying float vY; varying float vL; varying float vHW; varying float vQ; varying float vSoft;
void main(){
  float da = max(0.0, max(-vS, vS - vL)), dist = length(vec2(da, vY)) / vHW;
  float f = clamp(vS / max(vL, 1.0), 0.0, 1.0), along = mix(0.18, 1.0, f * f);
  float core = mix(smoothstep(1.0, 0.25, dist), exp(-dist * dist * 1.6), vSoft), glow = exp(-dist * dist * 0.3) * 0.5 * (1.0 - 0.6 * vSoft);
  float hd = length(vec2(vS - vL, vY)) / vHW, head = exp(-hd * hd * 0.5) * 0.9 * (1.0 - 0.7 * vSoft);
  gl_FragColor = vec4(vC * ((core * 1.5 + glow) * along + head), 1.0);
}`;

type Spark = { on: boolean; p: THREE.Vector3; v: THREE.Vector3; age: number; life: number; width: number; heat: number; drag: number; gravity: number; phase: number; crackle: boolean };
type Layer = { head: THREE.InstancedBufferAttribute; tail: THREE.InstancedBufferAttribute; color: THREE.InstancedBufferAttribute };

// Hot metal sparks out of the popped gift box, flying in 3D: they cool from white to gold, orange and dull red, flicker, and some
// crackle into smaller sparks at the end. The box hides the ones behind it; the ones behind the title are drawn before the letters.
export class Sparks {
  private readonly gpu = new GpuBag();
  private readonly sparks: Spark[] = [];
  private readonly back: Layer;
  private readonly front: Layer;
  private readonly color = new THREE.Color();
  private readonly at = new THREE.Vector3();
  private readonly dir = new THREE.Vector3();
  private next = 0;
  private clock = 0;

  constructor(parent: THREE.Object3D) {
    const material = this.gpu.keep(
      new THREE.ShaderMaterial({
        uniforms: { uRes: { value: new THREE.Vector2(1920, 1080) }, uFocus: { value: SHOW_CAMERA_Z - 156 } },
        vertexShader: SPARK_VERTEX,
        fragmentShader: SPARK_FRAGMENT,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.back = this.layer(parent, material, 8);
    this.front = this.layer(parent, material, 30);
    for (let i = 0; i < COUNT; i++) {
      this.sparks.push({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), age: 0, life: 1, width: 1, heat: 1, drag: 1.5, gravity: 950, phase: 0, crackle: false });
    }
  }

  private layer(parent: THREE.Object3D, material: THREE.Material, renderOrder: number): Layer {
    const geometry = this.gpu.keep(new THREE.InstancedBufferGeometry());
    const attribute = (size: number) => new THREE.InstancedBufferAttribute(new Float32Array(COUNT * size), size).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("position", new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    const layer = { head: attribute(3), tail: attribute(3), color: attribute(4) };
    geometry.setAttribute("aHead", layer.head);
    geometry.setAttribute("aTail", layer.tail);
    geometry.setAttribute("aCol", layer.color);
    geometry.instanceCount = COUNT;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = renderOrder;
    parent.add(mesh);
    return layer;
  }

  private add(p: THREE.Vector3, v: THREE.Vector3, life: number, width: number, heat: number, drag: number, crackle: boolean, gravity = 950) {
    const spark = this.sparks[this.next];
    this.next = (this.next + 1) % COUNT;
    Object.assign(spark, { on: true, age: 0, life, width, heat, drag, crackle, gravity, phase: rnd(0, 100) });
    spark.p.copy(p);
    spark.v.copy(v);
  }

  // The pop: a big spray from inside the box, leaving through the open top.
  burst(box: GiftBox) {
    for (let n = 0; n < 460; n++) {
      box.mouthPoint(rnd(30, 140), this.at);
      box.upCone(0.95, this.dir).multiplyScalar(650 + Math.pow(Math.random(), 0.6) * 1600);
      this.add(this.at, this.dir, rnd(0.6, 1.8), rnd(0.55, 1.75), rnd(0.85, 1), rnd(1.3, 2.5), Math.random() < 0.25);
    }
  }

  // The fountain that keeps spraying out of the open box, like a stage spark machine.
  fountain(box: GiftBox) {
    box.mouthPoint(rnd(20, 110), this.at);
    box.upCone(0.3, this.dir).multiplyScalar(rnd(1000, 1650));
    this.add(this.at, this.dir, rnd(1.1, 2), rnd(0.7, 1.6), rnd(0.85, 1), rnd(0.55, 1.05), Math.random() < 0.14);
  }

  private crackle(spark: Spark) {
    const n = 3 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      randomDirection(this.dir, 0.1).multiplyScalar(rnd(160, 540)).addScaledVector(spark.v, 0.2);
      this.add(spark.p, this.dir, rnd(0.16, 0.42), rnd(0.45, 0.75), 1, 3.2, false, 500);
    }
  }

  // White hot → gold → orange → dull red as it cools.
  private heatColor(heat: number): THREE.Color {
    if (heat > 0.7) {
      const a = (heat - 0.7) / 0.3;
      return this.color.setRGB(1, 0.8 + 0.18 * a, 0.42 + 0.5 * a);
    }
    if (heat > 0.35) {
      const b = (heat - 0.35) / 0.35;
      return this.color.setRGB(1, 0.46 + 0.34 * b, 0.1 + 0.32 * b);
    }
    const c = heat / 0.35;
    return this.color.setRGB(0.5 + 0.5 * c, 0.1 + 0.36 * c, 0.03 + 0.07 * c);
  }

  step(dt: number) {
    this.clock += dt;
    const layers = [this.back, this.front];
    layers.forEach((layer) => (layer.color.array as Float32Array).fill(0));
    for (let i = 0; i < COUNT; i++) {
      const spark = this.sparks[i];
      if (spark.on) {
        spark.age += dt;
        if (spark.age > spark.life) {
          spark.on = false;
          if (spark.crackle) this.crackle(spark);
        } else {
          spark.v.y -= spark.gravity * dt;
          spark.v.multiplyScalar(Math.exp(-spark.drag * dt));
          spark.p.addScaledVector(spark.v, dt);
        }
      }
      if (!spark.on) continue;
      const k = spark.age / spark.life;
      const heat = spark.heat * (1 - Math.pow(k, 1.5) * 0.92);
      const color = this.heatColor(heat);
      let flicker = 0.72 + 0.28 * Math.sin(this.clock * 63 + spark.phase) * Math.sin(this.clock * 41 + spark.phase * 1.7);
      if (Math.random() < 0.025) flicker = 1.9;
      const intensity = flicker * (0.35 + 1.5 * heat * heat) * clamp(spark.age / 0.03, 0, 1) * clamp((spark.life - spark.age) / 0.22, 0, 1);
      const layer = spark.p.z > TITLE_Z ? this.front : this.back;
      const head = layer.head.array as Float32Array;
      const tail = layer.tail.array as Float32Array;
      const rgba = layer.color.array as Float32Array;
      const shutter = Math.min(SHUTTER, 160 / Math.max(1, spark.v.length()));
      head.set([spark.p.x, spark.p.y, spark.p.z], i * 3);
      tail.set([spark.p.x - spark.v.x * shutter, spark.p.y - spark.v.y * shutter, spark.p.z - spark.v.z * shutter], i * 3);
      rgba.set([color.r * intensity, color.g * intensity, color.b * intensity, spark.width * (0.6 + 0.4 * heat)], i * 4);
    }
    layers.forEach((layer) => {
      layer.head.needsUpdate = true;
      layer.tail.needsUpdate = true;
      layer.color.needsUpdate = true;
    });
  }

  reset() {
    this.sparks.forEach((spark) => (spark.on = false));
  }

  dispose() {
    this.gpu.dispose();
  }
}
