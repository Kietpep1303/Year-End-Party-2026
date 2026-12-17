import * as THREE from "three";

import { roundRectPath, displayFonts } from "../canvas";
import { bump, clamp, easeBack, easeOut, lerp } from "../math";
import type { Confetti } from "./confetti";
import { GpuBag, loadImage, paintStar } from "./gpu";
import { PRIZE_CARD_AMOUNTS, PRIZE_CARD_HEIGHT, PRIZE_CARD_URL } from "./layout";
import { SilverLabel, SilverTitle } from "./silver-lettering";

const TITLE_Y = 318;
const LABEL_Y = -420;
const TWINKLES = [[-300, 230], [300, 180], [-250, -200], [280, -230], [-560, 330], [600, 300], [-90, 270], [150, -300]];

type Plane = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

// Where the PNG prints its amount ("500.000 Đ", white on the purple band), as parts of its width and height.
const AMOUNT = { left: 0.125, right: 0.89, top: 0.119, bottom: 0.194, x: 0.138, baseline: 0.187, width: 0.72 };

// The voucher PNG with another amount: the band under the printed one is filled in with its own purple (sampled either side),
// and `amount` written in its place, as wide as the printed one at most.
function paintAmount(g: CanvasRenderingContext2D, image: HTMLImageElement, w: number, h: number, amount: string) {
  g.drawImage(image, 0, 0);
  const x0 = w * AMOUNT.left;
  const x1 = w * AMOUNT.right;
  const y0 = h * AMOUNT.top;
  const y1 = h * AMOUNT.bottom;
  const sample = (x: number) => {
    const [r, gr, b] = g.getImageData(Math.round(x), Math.round((y0 + y1) / 2), 1, 1).data;
    return `rgb(${r},${gr},${b})`;
  };
  const band = g.createLinearGradient(x0, 0, x1, 0);
  band.addColorStop(0, sample(x0 - w * 0.02));
  band.addColorStop(1, sample(x1 + w * 0.02));
  g.fillStyle = band;
  g.fillRect(x0, y0, x1 - x0, y1 - y0);
  const size = Math.round((y1 - y0) * 0.92);
  g.font = `800 ${size}px ${displayFonts.vietnam}`;
  const fit = Math.min(1, (w * AMOUNT.width) / g.measureText(amount).width);
  g.save();
  g.translate(w * AMOUNT.x, h * AMOUNT.baseline);
  g.scale(fit, 1);
  g.fillStyle = "#FFFFFF";
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  g.fillText(amount, 0, 0);
  g.restore();
}

// Scene 03: the first prize of the draw, the consolation prize. Warm light and a slowly turning sunburst come up; the voucher card
// flies up from below spinning, lands big in the middle with two more fanned out behind it and a sheen sweeping across it; the
// title drops in letter by letter above, the name plate slides up below, a little confetti and twinkles.
export class PrizeShowcase {
  readonly group = new THREE.Group();
  private readonly gpu = new GpuBag();
  private readonly cancel: () => void;
  private readonly warm: Plane;
  private readonly sunburst: Plane;
  private readonly card = new THREE.Group();
  private readonly glow: THREE.Sprite;
  private readonly face: Plane;
  private readonly back: Plane;
  private readonly fans: Plane[];
  private readonly shadow: Plane;
  private readonly sheen: Plane;
  private readonly twinkles: THREE.Sprite[];
  private aspect = 0.464;
  private image: HTMLImageElement | null = null;
  private amountsInFont = false;
  private title: SilverTitle | null = null;
  private label: SilverLabel | null = null;
  private text = { title: "", name: "" };
  private boomed = false;

  constructor(private readonly confetti: Confetti) {
    const gpu = this.gpu;
    this.warm = gpu.plane({ map: gpu.radial([[0, "rgba(255,214,120,1)"], [0.3, "rgba(255,165,65,0.6)"], [0.65, "rgba(255,110,30,0.2)"], [1, "rgba(255,90,20,0)"]]), blending: THREE.AdditiveBlending, opacity: 0 }, -1);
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
        g.fillStyle = i % 2 ? "rgba(255,226,150,0.55)" : "rgba(255,200,110,0.3)";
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

    this.glow = gpu.glow(gpu.radial([[0, "rgba(255,236,170,0.9)"], [0.35, "rgba(255,190,90,0.4)"], [1, "rgba(255,150,60,0)"]]), 1);
    this.glow.scale.set(900, 900, 1);
    const cardPlane = (order: number, side: THREE.Side = THREE.DoubleSide) => {
      const mesh = gpu.plane({ side }, order);
      mesh.visible = false;
      return mesh;
    };
    this.fans = [cardPlane(2), cardPlane(2)];
    this.fans.forEach((fan) => fan.material.color.setRGB(0.78, 0.72, 0.72));
    this.shadow = cardPlane(2.5);
    this.face = cardPlane(3, THREE.FrontSide);
    this.back = cardPlane(3, THREE.FrontSide);
    this.back.rotation.y = Math.PI;
    this.sheen = cardPlane(3.1, THREE.FrontSide);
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
    this.card.add(this.glow, ...this.fans, this.shadow, this.face, this.back, this.sheen);
    this.cancel = loadImage(PRIZE_CARD_URL, (image) => this.dressCard(image));

    const starMap = gpu.paint(128, 128, paintStar);
    this.twinkles = TWINKLES.map(([x, y]) => {
      const star = gpu.glow(starMap, 14);
      star.position.set(x, y, 120);
      return star;
    });
    this.group.add(this.warm, this.sunburst, this.card, ...this.twinkles);
  }

  private dressCard(image: HTMLImageElement) {
    const w = image.naturalWidth;
    const h = image.naturalHeight;
    this.aspect = w / h;
    const width = PRIZE_CARD_HEIGHT * this.aspect;
    this.image = image;
    this.face.material.map = this.gpu.paint(w, h, (g) => g.drawImage(image, 0, 0));
    this.paintAmounts();
    [this.face, ...this.fans].forEach((mesh) => {
      mesh.material.needsUpdate = true;
      mesh.scale.set(width, PRIZE_CARD_HEIGHT, 1);
      mesh.visible = true;
    });
    const pad = Math.round(h * 0.08);
    this.shadow.material.map = this.gpu.paint(w + pad * 2, h + pad * 2, (g) => {
      g.filter = `blur(${Math.round(pad * 0.45)}px)`;
      g.fillStyle = "#1E0003";
      g.fillRect(pad, pad, w, h);
    });
    this.shadow.material.needsUpdate = true;
    this.shadow.scale.set((width * (w + pad * 2)) / w, (PRIZE_CARD_HEIGHT * (h + pad * 2)) / h, 1);
    this.shadow.position.set(26, -34, -4);
    this.shadow.visible = true;
    this.sheen.scale.set(width, PRIZE_CARD_HEIGHT, 1);
    this.sheen.visible = true;
    // The back of the card, seen while it spins in.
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
    this.back.scale.set(width, PRIZE_CARD_HEIGHT, 1);
    this.back.visible = true;
  }

  // The cards behind with their own amounts (again once the font has loaded).
  private paintAmounts() {
    const image = this.image;
    if (!image) return;
    const w = image.naturalWidth;
    const h = image.naturalHeight;
    this.fans.forEach((mesh, i) => {
      mesh.material.map?.dispose();
      mesh.material.map = this.gpu.paint(w, h, (g) => paintAmount(g, image, w, h, PRIZE_CARD_AMOUNTS[i]));
      mesh.material.needsUpdate = true;
    });
  }

  // The title and the name: drawn again when they change (once their font has loaded).
  setText(title: string, name: string, fontsReady: boolean) {
    if (fontsReady && this.image && !this.amountsInFont) {
      this.amountsInFont = true;
      this.paintAmounts();
    }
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
    // The card flies up from below, spinning, lands big in the middle, then floats.
    const ct = clamp((b - 0.1) / 0.95, 0, 1);
    const landed = ct >= 1;
    const float = b - 1.05;
    this.card.position.set(0, lerp(-900, -20, easeOut(ct)) + (landed ? 10 * Math.sin(float * 1.2) : 0), lerp(-300, 0, easeOut(ct)));
    this.card.scale.setScalar(Math.max(0.001, lerp(0.35, 1, easeBack(ct, 1.4))));
    this.card.rotation.set(0, (1 - easeOut(ct)) * Math.PI * 4 + (landed ? 0.14 * Math.sin(float * 0.9) : 0), (1 - easeOut(ct)) * 0.4 + (landed ? 0.025 * Math.sin(float * 0.7) : 0));
    this.glow.material.opacity = (0.55 + 0.15 * Math.sin(t * 2.2)) * clamp((b - 0.4) / 0.6, 0, 1);
    const fan = easeBack(clamp((b - 0.75) / 0.6, 0, 1), 1.6);
    const width = PRIZE_CARD_HEIGHT * this.aspect;
    this.fans.forEach((mesh, i) => {
      const side = i ? 1 : -1;
      // Far enough out that each card's amount shows beside the one in front.
      mesh.position.set(side * width * 0.92 * fan, -18 * fan, -30);
      mesh.rotation.z = -side * 0.2 * fan;
      mesh.material.opacity = clamp((b - 0.75) / 0.25, 0, 1);
    });
    this.shadow.material.opacity = 0.55 * clamp((b - 0.6) / 0.5, 0, 1);
    // The sheen sweeps across every 3.2 s once the card has landed.
    const sweep = b > 1.1 ? ((b - 1.1) % 3.2) / 1.3 : 2;
    this.sheen.material.map!.offset.x = lerp(0.85, -0.35, clamp(sweep, 0, 1));
    this.sheen.material.opacity = sweep < 1 ? 1 : 0;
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

  dispose() {
    this.cancel();
    [this.title, this.label].forEach((part) => part?.dispose());
    this.gpu.dispose();
  }
}
