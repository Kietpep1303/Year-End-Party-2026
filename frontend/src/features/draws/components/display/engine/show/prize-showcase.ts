import * as THREE from "three";

import { roundRectPath, displayFonts } from "../canvas";
import { bump, clamp, easeBack, easeOut, lerp } from "../math";
import type { Confetti } from "./confetti";
import { GpuBag, loadImage, paintStar } from "./gpu";
import type { ShowcaseLook } from "./layout";
import { SilverLabel, SilverTitle } from "./silver-lettering";

const TITLE_Y = 318;
const LABEL_Y = -420;
const TWINKLES = [[-300, 230], [300, 180], [-250, -200], [280, -230], [-560, 330], [600, 300], [-90, 270], [150, -300]];
// How far a product swings in from the side (rad): never so far that its back would show.
const PRODUCT_SWING = 1.1;

type Plane = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

// A prize's scene (03 the consolation prize, 05 the fourth). Light in the look's colours and a slowly turning sunburst come up;
// the prize flies up from below and lands big in the middle: a card spins in, two more fan out behind it and a sheen sweeps
// across it; a product swings round from the side and stands on a soft shadow. The title drops in letter by letter above, the
// name plate slides up below, a little confetti and twinkles.
export class PrizeShowcase {
  readonly group = new THREE.Group();
  private readonly gpu = new GpuBag();
  private readonly cancel: () => void;
  private readonly isCard: boolean;
  private readonly warm: Plane;
  private readonly sunburst: Plane;
  private readonly prize = new THREE.Group();
  private readonly glow: THREE.Sprite;
  private readonly face: Plane;
  private readonly back: Plane;
  private readonly fans: Plane[];
  private readonly shadow: Plane;
  private readonly sheen: Plane;
  private readonly twinkles: THREE.Sprite[];
  private aspect = 0.464;
  private title: SilverTitle | null = null;
  private label: SilverLabel | null = null;
  private text = { title: "", name: "" };
  private boomed = false;

  constructor(private readonly look: ShowcaseLook, private readonly confetti: Confetti) {
    const gpu = this.gpu;
    this.isCard = look.kind === "card";
    this.warm = gpu.plane({ map: gpu.radial(look.wash), blending: THREE.AdditiveBlending, opacity: 0 }, -1);
    this.warm.position.set(0, -10, -900);
    this.warm.scale.set(3000, 2400, 1);
    const burstMap = gpu.paint(1024, 1024, (g, w, h) => {
      g.translate(w / 2, h / 2);
      const rays = 28;
      for (let i = 0; i < rays; i++) {
        g.rotate((Math.PI * 2) / rays);
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(-w * 0.06, -h * 0.5);
        g.lineTo(w * 0.06, -h * 0.5);
        g.closePath();
        g.fillStyle = look.rays[i % 2 ? 0 : 1];
        g.fill();
      }
      g.globalCompositeOperation = "destination-in";
      const fade = g.createRadialGradient(0, 0, 0, 0, 0, w / 2);
      fade.addColorStop(0, "rgba(0,0,0,1)");
      fade.addColorStop(0.55, "rgba(0,0,0,0.5)");
      fade.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = fade;
      g.fillRect(-w, -h, w * 2, h * 2);
    });
    this.sunburst = gpu.plane({ map: burstMap, blending: THREE.AdditiveBlending, opacity: 0 });
    this.sunburst.scale.set(2300, 2300, 1);
    this.sunburst.position.set(0, -20, -400);

    this.glow = gpu.glow(gpu.radial(look.halo), 1);
    this.glow.scale.set(900, 900, 1);
    const prizePlane = (order: number, side: THREE.Side = THREE.DoubleSide) => {
      const mesh = gpu.plane({ side }, order);
      mesh.visible = false;
      return mesh;
    };
    this.fans = [prizePlane(2), prizePlane(2)];
    this.fans.forEach((fan) => fan.material.color.setRGB(0.78, 0.72, 0.72));
    this.shadow = prizePlane(2.5);
    this.face = prizePlane(3, THREE.FrontSide);
    this.back = prizePlane(3, THREE.FrontSide);
    this.back.rotation.y = Math.PI;
    this.sheen = prizePlane(3.1, THREE.FrontSide);
    this.sheen.material.blending = THREE.AdditiveBlending;
    this.sheen.material.map = gpu.paint(512, 64, (g, w, h) => {
      const gradient = g.createLinearGradient(0, 0, w, 0);
      gradient.addColorStop(0, "rgba(255,255,255,0)");
      gradient.addColorStop(0.42, "rgba(255,250,230,0)");
      gradient.addColorStop(0.5, "rgba(255,250,230,0.85)");
      gradient.addColorStop(0.58, "rgba(255,250,230,0)");
      gradient.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gradient;
      g.fillRect(0, 0, w, h);
    });
    this.sheen.material.map.repeat.set(0.35, 1);
    this.prize.add(this.glow, ...this.fans, this.shadow, this.face, this.back, this.sheen);
    this.cancel = loadImage(look.url, (image) => this.dress(image));

    const starMap = gpu.paint(128, 128, paintStar);
    this.twinkles = TWINKLES.map(([x, y]) => {
      const star = gpu.glow(starMap, 14);
      star.position.set(x, y, 120);
      return star;
    });
    this.group.add(this.warm, this.sunburst, this.prize, ...this.twinkles);
  }

  private dress(image: HTMLImageElement) {
    const w = image.naturalWidth;
    const h = image.naturalHeight;
    const height = this.look.height;
    this.aspect = w / h;
    const width = height * this.aspect;
    this.face.material.map = this.gpu.paint(w, h, (g) => g.drawImage(image, 0, 0));
    const shown = this.isCard ? [this.face, ...this.fans] : [this.face];
    shown.forEach((mesh) => {
      mesh.material.map = this.face.material.map;
      mesh.material.needsUpdate = true;
      mesh.scale.set(width, height, 1);
      mesh.visible = true;
    });
    if (this.isCard) this.dressCard(image, width);
    else this.dressProduct(width);
  }

  // The card's drop shadow, its sheen and its printed back (seen while it spins in).
  private dressCard(image: HTMLImageElement, width: number) {
    const w = image.naturalWidth;
    const h = image.naturalHeight;
    const height = this.look.height;
    const pad = Math.round(h * 0.08);
    this.shadow.material.map = this.gpu.paint(w + pad * 2, h + pad * 2, (g) => {
      g.filter = `blur(${Math.round(pad * 0.45)}px)`;
      g.fillStyle = this.look.shadow;
      g.fillRect(pad, pad, w, h);
    });
    this.shadow.material.needsUpdate = true;
    this.shadow.scale.set((width * (w + pad * 2)) / w, (height * (h + pad * 2)) / h, 1);
    this.shadow.position.set(26, -34, -4);
    this.shadow.visible = true;
    this.sheen.scale.set(width, height, 1);
    this.sheen.visible = true;
    this.back.material.map = this.gpu.paint(w, h, (g) => {
      roundRectPath(g, 0, 0, w, h, w * 0.045);
      g.clip();
      const paper = g.createLinearGradient(0, 0, 0, h);
      paper.addColorStop(0, "#FFFFFF");
      paper.addColorStop(1, "#E7DDF6");
      g.fillStyle = paper;
      g.fillRect(0, 0, w, h);
      const band = g.createLinearGradient(0, 0, w, 0);
      band.addColorStop(0, "#6B2BD6");
      band.addColorStop(1, "#8E4BEA");
      g.fillStyle = band;
      g.fillRect(w * 0.06, h * 0.36, w * 0.88, h * 0.28);
      g.fillStyle = "#FFFFFF";
      g.font = `900 ${Math.round(w * 0.2)}px ${displayFonts.vietnam}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("URBOX", w / 2, h / 2);
    });
    this.back.material.needsUpdate = true;
    this.back.scale.set(width, height, 1);
    this.back.visible = true;
  }

  // The product stands on a soft oval of shadow.
  private dressProduct(width: number) {
    const height = this.look.height;
    this.shadow.material.map = this.gpu.paint(256, 64, (g, w, h) => {
      g.translate(w / 2, h / 2);
      g.scale(1, h / w);
      const oval = g.createRadialGradient(0, 0, 0, 0, 0, w / 2);
      oval.addColorStop(0, this.look.shadow);
      oval.addColorStop(0.55, `${this.look.shadow}99`);
      oval.addColorStop(1, `${this.look.shadow}00`);
      g.fillStyle = oval;
      g.fillRect(-w / 2, -w / 2, w, w);
    });
    this.shadow.material.needsUpdate = true;
    this.shadow.scale.set(width * 1.15, height * 0.2, 1);
    this.shadow.position.set(0, -height * 0.47, -4);
    this.shadow.visible = true;
  }

  // The title and the name: drawn again when they change (once their font has loaded).
  setText(title: string, name: string, fontsReady: boolean) {
    if (!fontsReady || (this.title && title === this.text.title && name === this.text.name)) return;
    this.text = { title, name };
    [this.title, this.label].forEach((part) => {
      if (!part) return;
      this.group.remove(part.group);
      part.dispose();
    });
    this.title = new SilverTitle(title, 112, 1300);
    this.label = new SilverLabel(name, 42);
    this.group.add(this.title.group, this.label.group);
  }

  reset() {
    this.boomed = false;
  }

  // `age`: seconds into the scene; `t`: the show's clock.
  update(age: number, t: number, dt: number) {
    const b = age;
    this.warm.material.opacity = 0.75 * clamp(b / 0.4, 0, 1);
    this.sunburst.material.opacity = 0.9 * clamp((b - 0.1) / 0.6, 0, 1);
    this.sunburst.rotation.z = -t * 0.08;
    this.sunburst.scale.setScalar(2300 * (0.7 + 0.3 * easeOut(b / 0.8)));
    // The prize flies up from below, lands big in the middle, then floats: a card spins twice, a product swings round.
    const ct = clamp((b - 0.1) / 0.95, 0, 1);
    const landed = ct >= 1;
    const float = b - 1.05;
    const turn = this.isCard ? Math.PI * 4 : PRODUCT_SWING;
    this.prize.position.set(0, lerp(-900, -20, easeOut(ct)) + (landed ? 10 * Math.sin(float * 1.2) : 0), lerp(-300, 0, easeOut(ct)));
    this.prize.scale.setScalar(Math.max(0.001, lerp(0.35, 1, easeBack(ct, 1.4))));
    this.prize.rotation.set(0, (1 - easeOut(ct)) * turn + (landed ? 0.14 * Math.sin(float * 0.9) : 0), (1 - easeOut(ct)) * 0.4 + (landed ? 0.025 * Math.sin(float * 0.7) : 0));
    this.glow.material.opacity = (0.55 + 0.15 * Math.sin(t * 2.2)) * clamp((b - 0.4) / 0.6, 0, 1);
    if (this.isCard) this.updateCard(b);
    else this.shadow.material.opacity = 0.7 * clamp((b - 0.6) / 0.5, 0, 1);
    this.title?.update(b, TITLE_Y);
    this.label?.update(b, LABEL_Y);
    if (!this.boomed && b > 1.05) {
      this.boomed = true;
      this.confetti.burst(0, 300, 200, 60, { fan: 1.2, spreadX: 300, spreadZ: 100, minSpeed: 600, maxSpeed: 1300, depthSpeed: 300 });
    }
    this.twinkles.forEach((star, i) => {
      const w = ((b - 1.2) * 0.6 + i * 0.61) % 1.5;
      const k = b > 1.2 ? bump(w, 0.5) : 0;
      star.visible = k > 0;
      star.scale.setScalar(24 + 80 * k);
      star.material.opacity = k;
      star.material.rotation = w;
    });
    if (b > 1.4) this.confetti.rain(dt, 5);
  }

  // The two cards fanned out behind, the drop shadow, and the sheen sweeping across every 3.2 s once the card has landed.
  private updateCard(b: number) {
    const fan = easeBack(clamp((b - 0.75) / 0.6, 0, 1), 1.6);
    const width = this.look.height * this.aspect;
    this.fans.forEach((mesh, i) => {
      const side = i ? 1 : -1;
      // Far enough out that the card behind peeks out beside the one in front.
      mesh.position.set(side * width * 0.92 * fan, -18 * fan, -30);
      mesh.rotation.z = -side * 0.2 * fan;
      mesh.material.opacity = clamp((b - 0.75) / 0.25, 0, 1);
    });
    this.shadow.material.opacity = 0.55 * clamp((b - 0.6) / 0.5, 0, 1);
    const sweep = b > 1.1 ? ((b - 1.1) % 3.2) / 1.3 : 2;
    this.sheen.material.map!.offset.x = lerp(0.85, -0.35, clamp(sweep, 0, 1));
    this.sheen.material.opacity = sweep < 1 ? 1 : 0;
  }

  dispose() {
    this.cancel();
    [this.title, this.label].forEach((part) => part?.dispose());
    this.gpu.dispose();
  }
}
