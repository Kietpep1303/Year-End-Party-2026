import * as THREE from "three";

import { clamp, easeBack, easeOut, lerp } from "../math";
import { GpuBag, loadImage } from "./gpu";
import { LOGO_URL, LOGO_WIDTH } from "./layout";

type LogoMaterial = THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
type LogoUser = { mesh: THREE.Mesh; material: LogoMaterial; shadow: boolean; width: number };

// The shadow is drawn on a canvas this much larger on each side than the picture.
const SHADOW_PAD = 60;

// The Milwaukee logo recoloured white, and its soft dark shadow. Planes made from it stay hidden until the picture has loaded, then
// take its proportions.
export class LogoArt {
  private readonly gpu = new GpuBag();
  private readonly cancel: () => void;
  private readonly users: LogoUser[] = [];
  private white: THREE.Texture | null = null;
  private shadow: THREE.Texture | null = null;
  private size = { w: 1, h: 1 };

  constructor() {
    this.cancel = loadImage(LOGO_URL, (image) => {
      const w = image.naturalWidth;
      const h = image.naturalHeight;
      this.size = { w, h };
      this.white = this.gpu.paint(w, h, (g) => {
        g.drawImage(image, 0, 0);
        g.globalCompositeOperation = "source-in";
        g.fillStyle = "#FFFFFF";
        g.fillRect(0, 0, w, h);
      });
      this.shadow = this.gpu.paint(w + SHADOW_PAD * 2, h + SHADOW_PAD * 2, (g, cw, ch) => {
        g.filter = "blur(18px)";
        g.drawImage(image, SHADOW_PAD, SHADOW_PAD);
        g.filter = "none";
        g.globalCompositeOperation = "source-in";
        g.fillStyle = "#2A0004";
        g.fillRect(0, 0, cw, ch);
      });
      this.users.forEach((user) => this.fit(user));
    });
  }

  // A plane of the logo `width` px wide: lit (on the box) or flat (on the red), the logo or its shadow.
  mesh(width: number, { lit = false, shadow = false } = {}): THREE.Mesh {
    const material = this.gpu.keep(
      lit
        ? new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.4, depthWrite: false, envMapIntensity: 0.6 })
        : new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }),
    );
    material.visible = false;
    const user = { mesh: new THREE.Mesh(this.gpu.keep(new THREE.PlaneGeometry(1, 1)), material), material, shadow, width };
    this.users.push(user);
    this.fit(user);
    return user.mesh;
  }

  private fit(user: LogoUser) {
    const map = user.shadow ? this.shadow : this.white;
    if (!map) return;
    const { w, h } = this.size;
    const pad = user.shadow ? SHADOW_PAD * 2 : 0;
    user.material.map = map;
    user.material.needsUpdate = true;
    user.material.visible = true;
    user.mesh.scale.set((user.width * (w + pad)) / w, ((user.width * h) / w) * ((h + pad) / h), 1);
  }

  dispose() {
    this.cancel();
    this.gpu.dispose();
  }
}

// Scene 01: the white logo in the middle of the red. It springs in, breathes, and swells away as the next scene cuts in.
export class LogoScene {
  readonly group = new THREE.Group();
  private readonly logo: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly shadow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

  constructor(art: LogoArt) {
    this.shadow = art.mesh(LOGO_WIDTH, { shadow: true }) as typeof this.shadow;
    this.logo = art.mesh(LOGO_WIDTH) as typeof this.logo;
    this.shadow.position.set(10, -16, -2);
    this.group.add(this.shadow, this.logo);
  }

  // `age`: seconds since the logo came in; `outAge`: seconds since it was cut away (null while it is on).
  update(age: number, outAge: number | null) {
    let opacity: number;
    if (outAge == null) {
      opacity = clamp(age / 0.55, 0, 1);
      this.group.scale.setScalar((0.72 + 0.28 * easeBack(age / 1.0, 1.4)) * (1 + 0.008 * Math.sin(age * 1.3)));
      this.group.position.y = lerp(-30, 0, easeOut(age / 1.0));
    } else {
      opacity = 1 - clamp(outAge / 0.45, 0, 1);
      this.group.scale.setScalar(1 + easeOut(outAge / 0.45) * 0.35);
    }
    this.group.visible = opacity > 0;
    this.logo.material.opacity = opacity;
    this.shadow.material.opacity = opacity * 0.55;
  }
}
