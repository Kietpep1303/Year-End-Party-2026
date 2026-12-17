import * as THREE from "three";

import { context2d, displayFonts, makeCanvas } from "../canvas";
import { clamp, easeBack, easeOut, lerp } from "../math";
import { GpuBag } from "./gpu";

// Both are drawn at twice their size on screen.
const RES = 2;

// The light sweep across the title: it lights the letters where a soft vertical band passes.
const SHINE_VERTEX = "varying vec2 vUv; varying float vX; void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vX = wp.x; gl_Position = projectionMatrix * viewMatrix * wp; }";
const SHINE_FRAGMENT =
  "uniform sampler2D map; uniform float uX; uniform float uW; uniform float uOp; varying vec2 vUv; varying float vX; void main(){ float a = texture2D(map, vUv).a; float d = (vX - uX) / uW; gl_FragColor = vec4(1.0, 0.97, 0.86, a * exp(-d * d * 3.0) * uOp); }";

type TitleChar = { pivot: THREE.Group; face: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; index: number };

// The prize's title (GIẢI KHUYẾN KHÍCH), in the colours of the header's consolation plate: italic caps with a silver face and a
// graphite extrude. The letters drop in one after another; a light sweep then crosses it left to right every 3.2 s, half a
// cycle after the card's sheen so the two never shine together.
export class SilverTitle {
  readonly group = new THREE.Group();
  private readonly gpu = new GpuBag();
  private readonly chars: TitleChar[] = [];
  private readonly shine = { uX: { value: -9999 }, uW: { value: 60 }, uOp: { value: 0 } };
  private readonly px: number;
  private readonly width: number;

  constructor(text: string, size: number, maxWidth: number) {
    const font = (px: number) => `italic 900 ${px}px ${displayFonts.vietnam}`;
    const measure = context2d(makeCanvas(1, 1));
    const chars = text.split("");
    const widthAt = (px: number) => {
      measure.font = font(px);
      return chars.reduce((sum, ch) => sum + measure.measureText(ch).width, 0);
    };
    let px = size;
    let width = widthAt(px);
    if (width > maxWidth) {
      px = Math.floor((px * maxWidth) / width);
      width = widthAt(px);
    }
    this.px = px;
    this.width = width;
    const k = px / 76;
    const depth = Math.round(7 * k);
    const pad = Math.ceil(24 * k) + depth;
    let x = -width / 2;
    for (const ch of chars) {
      const advance = measure.measureText(ch).width;
      if (ch !== " ") this.addChar(ch, x + advance / 2, advance, px, k, depth, pad, font(px));
      x += advance;
    }
  }

  private addChar(ch: string, x: number, advance: number, px: number, k: number, depth: number, pad: number, font: string) {
    const cw = Math.ceil(advance + px * 0.3 + pad * 2);
    const chh = Math.ceil(px * 1.55 + pad * 2);
    const base = pad + px * 1.2;
    const cx = cw / 2;
    const surface = () => {
      const canvas = makeCanvas(cw * RES, chh * RES);
      const g = context2d(canvas);
      g.scale(RES, RES);
      g.font = font;
      g.textAlign = "center";
      g.textBaseline = "alphabetic";
      return { canvas, g };
    };
    const face = surface();
    const g = face.g;
    g.save();
    g.shadowColor = "rgba(20,0,3,0.6)";
    g.shadowBlur = 16 * k;
    g.shadowOffsetY = depth + 5 * k;
    g.fillStyle = "#1E2023";
    g.fillText(ch, cx + depth * 0.35, base + depth);
    g.restore();
    const extrude = g.createLinearGradient(0, base - px * 0.9, 0, base + depth);
    extrude.addColorStop(0, "#6A7078");
    extrude.addColorStop(1, "#2A2C30");
    for (let s = depth; s >= 1; s--) {
      g.fillStyle = extrude;
      g.fillText(ch, cx + s * 0.35, base + s);
    }
    const silver = g.createLinearGradient(0, base - px * 0.95, 0, base);
    silver.addColorStop(0, "#FFFFFF");
    silver.addColorStop(0.5, "#F3F4F6");
    silver.addColorStop(1, "#C9CED6");
    g.fillStyle = silver;
    g.fillText(ch, cx, base);
    // What the light sweep lights: the letter's face, glowing.
    const lit = surface();
    lit.g.fillStyle = "#FFFFFF";
    lit.g.shadowColor = "rgba(255,250,235,0.95)";
    lit.g.shadowBlur = 14 * k;
    lit.g.fillText(ch, cx, base);
    lit.g.fillText(ch, cx, base);

    const geometry = this.gpu.keep(new THREE.PlaneGeometry(cw, chh));
    geometry.translate(0, base - chh / 2, 0);
    const mesh = new THREE.Mesh(geometry, this.gpu.keep(new THREE.MeshBasicMaterial({ map: this.gpu.texture(face.canvas), transparent: true, depthWrite: false, toneMapped: false })));
    const sweep = new THREE.Mesh(
      geometry,
      this.gpu.keep(
        new THREE.ShaderMaterial({
          uniforms: { map: { value: this.gpu.texture(lit.canvas) }, ...this.shine },
          vertexShader: SHINE_VERTEX,
          fragmentShader: SHINE_FRAGMENT,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      ),
    );
    mesh.renderOrder = 12;
    sweep.renderOrder = 12.6;
    const pivot = new THREE.Group();
    pivot.position.x = x;
    pivot.add(mesh, sweep);
    this.group.add(pivot);
    this.chars.push({ pivot, face: mesh, index: this.chars.length });
  }

  // `age`: seconds into the scene; `y`: the title's line; `start`: when the first letter drops (s); `opacity`: the whole title's.
  update(age: number, y: number, start = 0.5, opacity = 1) {
    const settled = start + 1.4;
    this.group.position.set(0, y + (age > settled ? 3 * Math.sin((age - settled) * 1.4) : 0), 40);
    for (const char of this.chars) {
      const lt = clamp((age - start - char.index * 0.04) / 0.6, 0, 1);
      char.pivot.position.y = lerp(150, 0, easeBack(lt, 1.8));
      char.pivot.position.z = lerp(120, 0, easeOut(lt));
      char.pivot.rotation.z = (1 - easeOut(lt)) * (char.index % 2 ? 0.14 : -0.14);
      char.pivot.scale.setScalar(Math.max(0.001, lerp(1.4, 1, easeOut(lt))));
      char.face.material.opacity = clamp(lt * 3, 0, 1) * opacity;
    }
    const sweepFrom = start + 2.2;
    const sweep = age > sweepFrom ? ((age - sweepFrom) % 3.2) / 1.1 : 2;
    this.shine.uOp.value = sweep < 1 ? 0.9 * opacity : 0;
    this.shine.uW.value = this.px * 1.1;
    this.shine.uX.value = lerp(-this.width / 2 - 220, this.width / 2 + 220, clamp(sweep, 0, 1));
  }

  dispose() {
    this.gpu.dispose();
  }
}

// The prize's name (URBOX VOUCHERS): small, widely tracked caps between two silver hairlines with diamond ends.
export class SilverLabel {
  readonly group = new THREE.Group();
  private readonly gpu = new GpuBag();
  private readonly text: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly lines: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[];
  private readonly diamonds: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[];
  private readonly textWidth: number;

  constructor(label: string, px: number) {
    const font = `800 ${px}px ${displayFonts.vietnam}`;
    const tracking = px * 0.24;
    const measure = context2d(makeCanvas(1, 1));
    measure.font = font;
    measure.letterSpacing = `${tracking}px`;
    const width = measure.measureText(label).width - tracking;
    const pad = Math.ceil(px * 0.5);
    const cw = Math.ceil(width + pad * 2);
    const chh = Math.ceil(px * 1.4 + pad * 2);
    const canvas = makeCanvas(cw * RES, chh * RES);
    const g = context2d(canvas);
    g.scale(RES, RES);
    g.font = font;
    g.letterSpacing = `${tracking}px`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#F3F4F6";
    g.shadowColor = "rgba(20,0,3,0.6)";
    g.shadowBlur = 8;
    g.shadowOffsetY = 3;
    g.fillText(label, cw / 2 + tracking / 2, chh / 2 + px * 0.04);
    this.text = this.gpu.plane({ map: this.gpu.texture(canvas), opacity: 0 }, 12);
    this.text.scale.set(cw, chh, 1);
    this.textWidth = cw;

    const LINE = 230;
    const lineMap = this.gpu.paint(256, 8, (c, w, h) => {
      const gradient = c.createLinearGradient(0, 0, w, 0);
      gradient.addColorStop(0, "rgba(227,231,236,0)");
      gradient.addColorStop(1, "rgba(227,231,236,1)");
      c.fillStyle = gradient;
      c.fillRect(0, 0, w, h);
    });
    const lineGeometry = this.gpu.keep(new THREE.PlaneGeometry(LINE, 3)).translate(-LINE / 2, 0, 0);
    this.lines = [-1, 1].map((side) => {
      const line = new THREE.Mesh(lineGeometry, this.gpu.keep(new THREE.MeshBasicMaterial({ map: lineMap, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 })));
      line.position.x = side * (width / 2 + px * 1.05);
      line.renderOrder = 12;
      return line;
    });
    const diamondMap = this.gpu.paint(64, 64, (c) => {
      c.translate(32, 32);
      c.rotate(Math.PI / 4);
      const gradient = c.createLinearGradient(-16, -16, 16, 16);
      gradient.addColorStop(0, "#FFFFFF");
      gradient.addColorStop(1, "#8C99A6");
      c.fillStyle = gradient;
      c.fillRect(-15, -15, 30, 30);
    });
    this.diamonds = [-1, 1].map((side) => {
      const diamond = this.gpu.plane({ map: diamondMap, opacity: 0 }, 12);
      diamond.scale.set(15, 15, 1);
      diamond.position.x = side * (width / 2 + px * 0.6);
      return diamond;
    });
    this.group.add(this.text, ...this.lines, ...this.diamonds);
  }

  // `age`: seconds into the prize scene; `y`: the label's line.
  update(age: number, y: number) {
    const lt = clamp((age - 1.3) / 0.7, 0, 1);
    const e = easeOut(lt);
    const s = Math.max(0.001, easeOut((age - 1.6) / 0.7));
    this.group.position.set(0, y + lerp(-24, 0, e), 40);
    this.text.material.opacity = clamp(lt * 2, 0, 1);
    this.text.scale.x = this.textWidth * lerp(1.25, 1, e);
    this.lines[0].scale.x = s;
    this.lines[1].scale.x = -s;
    this.lines.forEach((line) => (line.material.opacity = clamp((age - 1.6) / 0.3, 0, 1)));
    this.diamonds.forEach((diamond) => {
      diamond.material.opacity = clamp((age - 1.5) / 0.3, 0, 1);
      diamond.rotation.z = (1 - s) * Math.PI;
    });
  }

  dispose() {
    this.gpu.dispose();
  }
}
