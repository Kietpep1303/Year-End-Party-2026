import * as THREE from "three";

import { bump, clamp, easeBack, easeBounce, easeInOut, easeOut, lerp, rnd } from "../math";
import { GpuBag } from "./gpu";
import { BOX_LOGO_WIDTH } from "./layout";
import type { LogoArt } from "./logo";

// The box: width, height, depth and wall thickness, in px.
const BW = 420;
const BH = 300;
const BD = 420;
const T = 12;
// The lid.
const LW = BW + 26;
const LH = 74;
const LD = BD + 26;
const LID_HOME = new THREE.Vector3(0, BH / 2 + LH / 2 - 14, 0);
// How long the box swells before it pops, s.
export const POP_BUILD_UP = 0.8;
// Where the box rests, and where it settles after the pop (smaller, low on the screen, under LUCKY DRAW).
const REST = { y: -40, rx: 0.34, ry: -0.5 };
const AFTER = { y: -318, s: 0.6, rx: 0.3, ry: -0.42 };
// Where the lid is thrown to: top right, turned, small.
const LID_AWAY = { p: new THREE.Vector3(980, 820, -300), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.9, -0.6, -0.5)), s: 0.5 };
const LID_SPIN_AXIS = new THREE.Vector3(0.3, 0, 1).normalize();

const SHAFT_FRAGMENT = `
varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform float uK; uniform float uT;
void main(){
  float v = vUv.y, x = vUv.x * 6.2831853;
  float fall = pow(1.0 - v, 2.4);
  float face = pow(abs(dot(normalize(vN), normalize(vV))), 1.3);
  float rays = 0.55 + 0.45 * sin(x * 19.0 + 1.7 * sin(x * 5.0 + uT * 0.35) + uT * 0.25) * (0.6 + 0.4 * sin(x * 7.0 - uT * 0.2));
  vec3 col = mix(vec3(1.0, 0.62, 0.28), vec3(1.0, 0.9, 0.66), 1.0 - v);
  gl_FragColor = vec4(col * fall * face * rays * uK * 0.42, 1.0);
}`;
const SHAFT_VERTEX =
  "varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }";

// The light standing up out of the open box: a soft shaft whose foot is exactly the opening (it can never stick out past the
// walls), widening as it rises.
function shaftGeometry(): THREE.BufferGeometry {
  const w = BW - 2 * T - 4;
  const d = BD - 2 * T - 4;
  const height = 1150;
  const widen = 2.1;
  const steps = 32;
  const corners = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  corners.forEach((a, side) => {
    const b = corners[(side + 1) % 4];
    const first = positions.length / 3;
    for (let j = 0; j <= steps; j++) {
      const f = j / steps;
      const x = lerp(a[0], b[0], f);
      const z = lerp(a[1], b[1], f);
      const u = (side + f) / 4;
      positions.push(x, 0, z, x * widen, height, z * widen);
      uvs.push(u, 0, u, 1);
      if (j < steps) {
        const q = first + j * 2;
        index.push(q, q + 2, q + 1, q + 1, q + 2, q + 3);
      }
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

// A top flap of the box, curled: it springs open on the pop (red outside, white inside).
function flapGeometry(width: number, length: number, curl: number): THREE.PlaneGeometry {
  const geometry = new THREE.PlaneGeometry(width, length, 1, 16);
  geometry.translate(0, length / 2, 0);
  const position = geometry.attributes.position;
  const radius = length / curl;
  for (let i = 0; i < position.count; i++) {
    const angle = (curl * position.getY(i)) / length;
    position.setY(i, radius * Math.sin(angle));
    position.setZ(i, radius * (1 - Math.cos(angle)));
  }
  geometry.computeVertexNormals();
  return geometry;
}

// The Milwaukee gift box of Scene 02: it drops in and hops (something inside), swells with light leaking from under the lid,
// then pops: the lid is thrown away, the flaps spring open and a shaft of light stands up out of it. Everything that bursts out
// starts from its opening (mouthPoint, upCone).
export class GiftBox {
  readonly group = new THREE.Group();
  // The middle of the opening, in world space, and the box's up direction; updated every frame.
  readonly mouth = new THREE.Vector3();
  readonly up = new THREE.Vector3(0, 1, 0);
  popped = false;
  // Seconds since the pop, -1 before it.
  popAge = -1;
  // What the pop does to the rest of the screen: the background's warm flash, the camera's little push.
  backgroundFlash = 0;
  cameraPush = 0;

  private readonly gpu = new GpuBag();
  private readonly box = new THREE.Group();
  private readonly base = new THREE.Group();
  private readonly lid = new THREE.Group();
  private readonly flaps: { hinge: THREE.Group; open: number }[] = [];
  private readonly mouthGlow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly shaft: THREE.Mesh;
  private readonly shaftUniforms = { uK: { value: 0 }, uT: { value: 0 } };
  private readonly seam: THREE.Sprite;
  private readonly seamBand: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>;
  private readonly halo: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly shadow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly blaze: THREE.Sprite;
  private readonly warm: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly popLight = new THREE.PointLight(0xffc27a, 0, 1900, 0);
  private readonly lidFrom = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 };
  private readonly boxFrom = { y: 0, s: 1, rx: 0, ry: 0, rz: 0 };
  private readonly v = new THREE.Vector3();
  private readonly q = new THREE.Quaternion();
  private readonly spin = new THREE.Quaternion();

  constructor(logo: LogoArt) {
    const gpu = this.gpu;
    const red = gpu.keep(new THREE.MeshStandardMaterial({ color: 0xc8071b, roughness: 0.36, envMapIntensity: 0.5 }));
    const inside = gpu.keep(new THREE.MeshStandardMaterial({ color: 0x4a0309, roughness: 0.85, envMapIntensity: 0.3 }));
    const satin = gpu.keep(new THREE.MeshStandardMaterial({ color: 0xfff6ec, roughness: 0.3, envMapIntensity: 0.8 }));
    const gold = gpu.keep(new THREE.MeshStandardMaterial({ color: 0xf2be55, metalness: 1, roughness: 0.22, envMapIntensity: 1.3 }));
    const paper = gpu.keep(new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.6, side: THREE.BackSide, envMapIntensity: 0.7 }));
    const part = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D) => {
      const mesh = new THREE.Mesh(gpu.keep(geometry), material);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    };
    const cube = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

    // What keeps the box off the background: a dark halo behind it and a contact shadow under it.
    this.halo = gpu.plane({ map: gpu.radial([[0, "rgba(18,0,2,0.7)"], [0.45, "rgba(18,0,2,0.42)"], [1, "rgba(18,0,2,0)"]]) }, -2);
    this.shadow = gpu.plane({ map: gpu.radial([[0, "rgba(10,0,1,0.95)"], [0.3, "rgba(10,0,1,0.78)"], [0.65, "rgba(10,0,1,0.3)"], [1, "rgba(14,0,2,0)"]]) }, -1);
    this.group.add(this.halo, this.shadow, this.box, this.popLight);
    this.box.add(this.base);

    part(cube(BW, T, BD), red, 0, -BH / 2 + T / 2, 0, this.base);
    part(cube(BW, BH, T), red, 0, 0, BD / 2 - T / 2, this.base);
    part(cube(BW, BH, T), red, 0, 0, -BD / 2 + T / 2, this.base);
    part(cube(T, BH, BD - 2 * T), red, -BW / 2 + T / 2, 0, 0, this.base);
    part(cube(T, BH, BD - 2 * T), red, BW / 2 - T / 2, 0, 0, this.base);
    part(cube(BW - 2 * T - 2, 2, BD - 2 * T - 2), inside, 0, -BH / 2 + T + 1, 0, this.base);
    part(cube(4, BH, 60), satin, BW / 2 + 2, 0, 0, this.base);
    part(cube(4, BH, 60), satin, -BW / 2 - 2, 0, 0, this.base);
    part(cube(60, BH, 4), satin, 0, 0, -BD / 2 - 2, this.base);
    part(cube(BW + 4, 12, BD + 4), gold, 0, -BH / 2 + 6, 0, this.base);
    const boxLogo = logo.mesh(BOX_LOGO_WIDTH, { lit: true });
    boxLogo.position.set(0, -10, BD / 2 + 1);
    this.base.add(boxLogo);

    // Light from inside the box.
    this.mouthGlow = gpu.plane({ map: gpu.radial([[0, "rgba(255,246,220,1)"], [0.4, "rgba(255,200,110,0.75)"], [1, "rgba(255,140,60,0)"]]), blending: THREE.AdditiveBlending });
    this.mouthGlow.scale.set(BW - 2 * T, BD - 2 * T, 1);
    this.mouthGlow.rotation.x = -Math.PI / 2;
    this.mouthGlow.position.y = BH / 2 - 8;
    this.base.add(this.mouthGlow);

    this.shaft = new THREE.Mesh(
      gpu.keep(shaftGeometry()),
      gpu.keep(
        new THREE.ShaderMaterial({
          uniforms: this.shaftUniforms,
          vertexShader: SHAFT_VERTEX,
          fragmentShader: SHAFT_FRAGMENT,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        }),
      ),
    );
    this.shaft.position.y = BH / 2 - 2;
    this.shaft.renderOrder = 3.5;
    this.shaft.frustumCulled = false;
    this.base.add(this.shaft);

    // The top flaps, folded away under the lid: [x, z, turn, width, how far they open].
    const flapSpots = [
      [0, BD / 2, 0, BW - 6, 0.62],
      [BW / 2, 0, Math.PI / 2, BD - 6, 0.74],
      [0, -BD / 2, Math.PI, BW - 6, 0.5],
      [-BW / 2, 0, -Math.PI / 2, BD - 6, 0.7],
    ];
    for (const [x, z, turn, width, open] of flapSpots) {
      const edge = new THREE.Group();
      edge.position.set(x, BH / 2 - 1, z);
      edge.rotation.y = turn;
      const hinge = new THREE.Group();
      const geometry = gpu.keep(flapGeometry(width, 175, 1.25));
      hinge.add(new THREE.Mesh(geometry, red), new THREE.Mesh(geometry, paper));
      edge.add(hinge);
      this.base.add(edge);
      this.flaps.push({ hinge, open });
    }

    // The lid with ribbon, gold trim and bow.
    part(cube(LW, LH, LD), red, 0, 0, 0, this.lid);
    part(cube(LW + 3, LH + 3, 62), satin, 0, 0, 0, this.lid);
    part(cube(62, LH + 3, LD + 3), satin, 0, 0, 0, this.lid);
    part(cube(LW + 5, 10, LD + 5), gold, 0, -LH / 2 + 5, 0, this.lid);
    const loop = gpu.keep(new THREE.TorusGeometry(62, 11, 12, 48));
    for (const side of [-1, 1]) {
      const bow = new THREE.Group();
      bow.position.set(side * 58, LH / 2 + 36, -6);
      bow.rotation.set(-0.5, side * 0.35, side * -0.38);
      const ring = new THREE.Mesh(loop, satin);
      ring.scale.set(1, 0.62, 0.32);
      bow.add(ring);
      this.lid.add(bow);
      part(cube(40, 5, 150), satin, side * 40, LH / 2 + 3, 58, this.lid).rotation.set(0.12, side * 0.55, 0);
    }
    part(new THREE.SphereGeometry(22, 20, 14), satin, 0, LH / 2 + 26, 4, this.lid).scale.set(1.1, 0.9, 0.7);

    // Light leaking from the seam while the box gets ready to pop.
    this.seam = gpu.glow(gpu.radial([[0, "rgba(255,248,225,1)"], [0.3, "rgba(255,214,130,0.7)"], [1, "rgba(255,150,60,0)"]]));
    this.seamBand = new THREE.Mesh(
      gpu.keep(new THREE.BoxGeometry(BW + 6, 1, BD + 6)),
      gpu.keep(new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })),
    );
    this.base.add(this.seamBand);

    // The golden blaze at the mouth that everything bursts out of, and the warm gold it puts into the red.
    this.blaze = gpu.glow(gpu.radial([[0, "rgba(255,238,180,1)"], [0.14, "rgba(255,205,110,0.7)"], [0.42, "rgba(255,150,60,0.25)"], [1, "rgba(255,110,40,0)"]]), 3);
    this.warm = gpu.plane({ map: gpu.radial([[0, "rgba(255,214,120,1)"], [0.28, "rgba(255,170,70,0.7)"], [0.6, "rgba(255,115,35,0.26)"], [1, "rgba(255,90,20,0)"]]), blending: THREE.AdditiveBlending, opacity: 0 }, -1.5);
    this.warm.position.set(0, 240, -900);
    this.warm.scale.set(3300, 2500, 1);
    this.group.add(this.seam, this.blaze, this.warm);
    this.reset();
  }

  // Back to the box closed, lid on, nothing out.
  reset() {
    if (this.lid.parent) this.lid.parent.remove(this.lid);
    this.box.add(this.lid);
    this.lid.position.copy(LID_HOME);
    this.lid.rotation.set(0, 0, 0);
    this.lid.scale.setScalar(1);
    this.lid.visible = true;
    this.flaps.forEach((flap) => {
      flap.hinge.parent!.visible = false;
      flap.hinge.rotation.x = -Math.PI / 2;
    });
    this.blaze.visible = false;
    this.shaft.visible = false;
    this.popped = false;
    this.popAge = -1;
    this.backgroundFlash = 0;
    this.cameraPush = 0;
  }

  // One frame. `dropAge`: seconds since the box started to drop in; `openAge`: seconds since it was told to open (-1 if not).
  // True on the frame it pops.
  update(t: number, dropAge: number, openAge: number): boolean {
    let y = REST.y;
    let s = 1;
    let sx = 1;
    let sy = 1;
    let rx = REST.rx;
    let ry = REST.ry;
    let rz = 0;
    let lidLift = 0;
    let glow = 0;
    let seamK = 0;
    let poppedNow = false;

    // Drop in, squash on landing, then the little hops of something inside.
    const drop = (dropAge - 0.35) / 0.8;
    y = lerp(820, REST.y, easeBounce(drop));
    ry += (1 - easeOut(drop)) * 0.9;
    const land = dropAge - 1.15;
    if (land > 0 && land < 0.32) {
      const k = bump(land, 0.32);
      sy = 1 - 0.1 * k;
      sx = 1 + 0.06 * k;
    }
    if (openAge < 0 && dropAge > 1.6) {
      const hop = (dropAge - 1.6) % 2.6;
      rz = 0.02 * Math.sin(dropAge * 2.1) + (hop < 0.34 ? 0.05 * Math.sin((Math.PI * 2 * hop) / 0.34) : 0);
      y += 26 * bump(hop, 0.34);
      lidLift = 16 * bump(hop - 0.04, 0.3);
      seamK = 0.35 * bump(hop - 0.04, 0.3);
    }
    if (openAge >= 0 && openAge < POP_BUILD_UP) {
      // Three swelling heartbeats, light leaking out of the seam.
      const pre = openAge / POP_BUILD_UP;
      s = 1 + 0.055 * Math.abs(Math.sin(pre * Math.PI * 3)) * (0.5 + pre);
      rz = Math.sin(openAge * 55) * 0.014 * pre;
      lidLift = 30 * easeInOut(pre);
      seamK = 0.3 + 0.9 * pre;
      glow = pre;
    }
    if (openAge >= POP_BUILD_UP && !this.popped) {
      this.popped = poppedNow = true;
      this.box.position.y = y;
      this.box.updateMatrixWorld(true);
      this.group.attach(this.lid);
      this.lidFrom.p.copy(this.lid.position);
      this.lidFrom.q.copy(this.lid.quaternion);
      this.lidFrom.s = this.lid.scale.x;
      Object.assign(this.boxFrom, { y: this.box.position.y, s: this.box.scale.x, rx: this.box.rotation.x, ry: this.box.rotation.y, rz: this.box.rotation.z });
    }
    const p = this.popped ? openAge - POP_BUILD_UP : -1;
    this.popAge = p;
    this.backgroundFlash = 0;
    this.cameraPush = 0;
    if (this.popped) {
      const e = easeInOut(p / 0.95);
      const from = this.boxFrom;
      y = lerp(from.y, AFTER.y, e);
      s = lerp(from.s, AFTER.s, e);
      rx = lerp(from.rx, AFTER.rx, e);
      ry = lerp(from.ry, AFTER.ry, e);
      rz = lerp(from.rz, 0, e);
      const squash = bump(p, 0.22);
      sy = 1 - 0.16 * squash;
      sx = 1 + 0.09 * squash;
      glow = Math.max(0.35, 1 - p / 1.2);
      // The lid: thrown up, one turn, then away to the top right.
      const el = easeOut(p / 1.25);
      this.lid.position.lerpVectors(this.lidFrom.p, LID_AWAY.p, el);
      this.lid.position.y += Math.sin(Math.PI * clamp(p / 1.25, 0, 1)) * 380;
      this.q.copy(this.lidFrom.q).slerp(LID_AWAY.q, el);
      this.spin.setFromAxisAngle(LID_SPIN_AXIS, (1 - el) * Math.PI * 2.2);
      this.lid.quaternion.copy(this.spin).multiply(this.q);
      this.lid.scale.setScalar(lerp(this.lidFrom.s, LID_AWAY.s, el));
      this.lid.visible = p < 1.3;
      this.flaps.forEach((flap, i) => {
        flap.hinge.parent!.visible = true;
        const wobble = p > 0.6 ? 0.035 * Math.sin((p - 0.6) * 2.2 + i * 1.7) : 0;
        flap.hinge.rotation.x = lerp(-Math.PI / 2, flap.open, easeBack((p - i * 0.035) / 0.42, 2.4)) + wobble;
      });
      this.backgroundFlash = Math.max(0, 1 - p / 0.3) * 0.3;
      this.cameraPush = 70 * Math.sin(Math.PI * clamp(p / 0.8, 0, 1));
    }

    this.box.position.y = y;
    this.box.rotation.set(rx, ry, rz);
    this.box.scale.set(s * sx, s * sy, s * sx);
    if (!this.popped) this.lid.position.set(LID_HOME.x, LID_HOME.y + lidLift, LID_HOME.z);
    this.box.updateMatrixWorld(true);
    this.base.localToWorld(this.mouth.set(0, BH / 2, 0));
    this.base.getWorldQuaternion(this.q);
    this.up.set(0, 1, 0).applyQuaternion(this.q);

    this.mouthGlow.material.opacity = glow * (0.85 + 0.15 * Math.sin(t * 9));
    if (!this.popped) {
      this.seamBand.visible = lidLift > 0.5;
      this.seamBand.position.y = BH / 2 + lidLift / 2 - 4;
      this.seamBand.scale.y = Math.max(1, lidLift + 6);
      this.seamBand.material.opacity = Math.min(1, seamK * 1.2);
      this.base.localToWorld(this.v.set(0, BH / 2 + lidLift * 0.5, 0));
      this.seam.position.set(this.v.x, this.v.y, this.v.z + 40);
      this.seam.scale.set(BW * 1.5 * s, (60 + lidLift * 4) * s, 1);
      this.seam.material.opacity = seamK * 0.45;
    } else {
      this.seam.material.opacity = 0;
      this.seamBand.visible = false;
    }
    // Every light of the pop comes from inside the box: a point light below the rim (it lights the inner walls and the flaps, not
    // the outside), and the blaze and the shaft start inside the opening and lean with the box.
    this.base.localToWorld(this.popLight.position.set(0, BH / 2 - 90, 0));
    this.popLight.intensity = this.popped ? 0.6 + 9 * Math.exp(-p * 5) : glow * 2.2;

    // The contact shadow and the halo follow the box.
    const near = 1 - clamp((y - (BH / 2) * s * sy - (REST.y - BH / 2)) / 700, 0, 1);
    const edge = y - ((BH / 2) * Math.cos(rx) + (BD / 2) * Math.sin(rx)) * s * sy;
    this.shadow.position.set(-10 * s, Math.min(edge, REST.y - 171) - 4 * s, -60);
    this.shadow.scale.set(BW * 2.2 * s * (0.55 + 0.45 * near), 190 * s * (0.55 + 0.45 * near), 1);
    this.shadow.material.opacity = 0.15 + 0.85 * near;
    this.halo.position.set(0, y + 20 * s, -300);
    this.halo.scale.set(1250 * s, 1050 * s, 1);
    this.halo.material.opacity = (0.3 + 0.7 * near) * (this.popped ? 1 - 0.65 * clamp(p / 0.6, 0, 1) : 1);

    this.shaft.visible = this.popped;
    this.blaze.visible = false;
    this.warm.material.opacity = 0;
    if (this.popped) {
      this.base.localToWorld(this.blaze.position.set(0, BH / 2 - 40, 0));
      const size = lerp(700, 1250, easeOut(p / 0.5)) * s;
      this.blaze.scale.set(size * 1.15, size, 1);
      this.blaze.material.opacity = Math.min(1, p / 0.06) * (0.5 + 0.35 * Math.exp(-p * 4)) * (0.9 + 0.1 * Math.sin(t * 5.3));
      this.warm.material.opacity = 0.7 * clamp(p / 0.25, 0, 1) + 0.15 * Math.exp(-p * 3);
      this.shaft.scale.y = Math.max(0.001, easeOut(p / 0.4));
      this.shaftUniforms.uK.value = clamp(p / 0.15, 0, 1) * (0.8 + 0.3 * Math.exp(-p * 2));
      this.shaftUniforms.uT.value = t;
    }
    return poppedNow;
  }

  // A random point inside the box, `depth` px under the rim, in world space.
  mouthPoint(depth: number, out: THREE.Vector3): THREE.Vector3 {
    return this.base.localToWorld(out.set(rnd(-1, 1) * (BW / 2 - T - 20), BH / 2 - depth, rnd(-1, 1) * (BD / 2 - T - 20)));
  }

  // A direction out of the opening: around the box's own up axis (so it follows its tilt), `spread` wide.
  upCone(spread: number, out: THREE.Vector3): THREE.Vector3 {
    randomDirection(out).multiplyScalar(spread).add(this.up);
    const along = out.dot(this.up);
    if (along < 0.3) out.addScaledVector(this.up, 0.3 - along);
    out.z *= 1.3;
    return out.normalize();
  }

  dispose() {
    this.gpu.dispose();
  }
}

// A random unit direction, `lift` of the way bent towards up.
export function randomDirection(out: THREE.Vector3, lift = 0): THREE.Vector3 {
  do out.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1));
  while (out.lengthSq() > 1 || out.lengthSq() < 0.01);
  out.normalize();
  out.y = out.y * (1 - lift) + lift;
  return out.normalize();
}
