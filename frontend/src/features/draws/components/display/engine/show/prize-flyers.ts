import * as THREE from "three";

import { context2d, makeCanvas } from "../canvas";
import { clamp, easeBack, easeOutQuint, lerp } from "../math";
import { GpuBag, loadImage } from "./gpu";
import { type DecoySpot, type FlyerSpot, GIFT_DECOYS, PRIZE_FLYERS, SHOW_CAMERA_Z } from "./layout";

// How long a prize flies, s.
const FLIGHT = 0.95;
const TRAIL = [0.34, 0.2, 0.1];
const STREAK = [0.2, 0.11, 0.06];

type Flyer = {
  group: THREE.Group;
  picture: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  ghosts: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[];
  rim: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> | null;
  shadow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> | null;
  target: THREE.Vector3;
  height: number;
  tilt: number;
  start: number;
  side: number;
  spin: number;
  arc: number;
  index: number;
  ready: boolean;
};

// A little red gift box with a gold ribbon, blurred: the decoys flung out with the prizes.
function paintGift(blur: number): HTMLCanvasElement {
  const pad = blur * 3;
  const canvas = makeCanvas(256 + pad * 2, 256 + pad * 2);
  const g = context2d(canvas);
  g.filter = `blur(${blur}px)`;
  g.translate(pad, pad);
  const body = g.createLinearGradient(0, 80, 0, 256);
  body.addColorStop(0, "#F01A2A");
  body.addColorStop(1, "#9A0612");
  g.fillStyle = body;
  g.fillRect(28, 96, 200, 150);
  const lid = g.createLinearGradient(0, 60, 0, 110);
  lid.addColorStop(0, "#FF4A4A");
  lid.addColorStop(1, "#C8091B");
  g.fillStyle = lid;
  g.fillRect(16, 66, 224, 40);
  g.fillStyle = "#F6C24E";
  g.fillRect(114, 66, 28, 180);
  g.fillRect(16, 78, 224, 14);
  g.strokeStyle = "#F6C24E";
  g.lineWidth = 16;
  for (const [x, turn] of [[96, -0.4], [160, 0.4]]) {
    g.beginPath();
    g.ellipse(x, 46, 34, 20, turn, 0, Math.PI * 2);
    g.stroke();
  }
  return canvas;
}

// The programme's prizes, blown out of the popped box like a frozen explosion (the event poster), then hanging in the air behind
// LUCKY DRAW with a faint motion streak, drifting a little. Each has a warm rim and a shadow; the decoys are plain.
export class PrizeFlyers {
  private readonly gpu = new GpuBag();
  private readonly flyers: Flyer[] = [];
  private readonly cancels: (() => void)[] = [];
  private readonly at = new THREE.Vector3();
  private readonly back = new THREE.Vector3();
  private readonly out = new THREE.Vector3();
  private readonly euler = new THREE.Euler();

  constructor(private readonly parent: THREE.Object3D) {
    PRIZE_FLYERS.forEach((spot, index) => this.addPrize(spot, index));
    GIFT_DECOYS.forEach((spot, index) => this.addDecoy(spot, index));
  }

  private plane(opacity: number, renderOrder: number) {
    const mesh = this.gpu.plane({ opacity }, renderOrder);
    mesh.visible = false;
    return mesh;
  }

  private add(spot: FlyerSpot | DecoySpot, index: number, decoy: boolean, plain: boolean, order: number): Flyer {
    // Placed so that it shows at spot.x, spot.y and spot.h on screen, whatever its depth.
    const depth = (SHOW_CAMERA_Z - spot.z) / SHOW_CAMERA_Z;
    const group = new THREE.Group();
    group.visible = false;
    this.parent.add(group);
    const at = (offset: number) => order + offset + index * 0.05;
    const ghosts = [0.02, 0.021, 0.022].map((offset) => this.plane(0, at(offset)));
    const flyer: Flyer = {
      group,
      picture: this.plane(1, at(0.03)),
      ghosts,
      shadow: plain ? null : this.plane(0.5, at(0)),
      rim: plain ? null : this.plane(0.6, at(0.01)),
      target: new THREE.Vector3(spot.x * depth, spot.y * depth, spot.z),
      height: spot.h * depth,
      tilt: spot.r,
      start: 0.02 + (decoy ? 0.05 + index * 0.04 : index * 0.055),
      side: spot.x < 0 ? -1 : 1,
      spin: (decoy ? 3.6 : 2.2) * (spot.x < 0 ? 1 : -1),
      arc: decoy ? 60 : 110,
      index: decoy ? 20 + index : index,
      ready: false,
    };
    group.add(...ghosts);
    if (flyer.shadow) {
      flyer.shadow.position.set(flyer.height * 0.05, -flyer.height * 0.07, -6);
      group.add(flyer.shadow);
    }
    if (flyer.rim) {
      flyer.rim.position.z = -2;
      group.add(flyer.rim);
    }
    group.add(flyer.picture);
    this.flyers.push(flyer);
    return flyer;
  }

  private addPrize(spot: FlyerSpot, index: number) {
    const flyer = this.add(spot, index, false, !!spot.blur, 4);
    this.cancels.push(loadImage(spot.url, (image) => this.dress(flyer, image, image.naturalWidth, image.naturalHeight, spot.blur ?? 0)));
  }

  private addDecoy(spot: DecoySpot, index: number) {
    const flyer = this.add(spot, index, true, true, spot.front ? 60 : 2.5);
    const canvas = paintGift(spot.blur);
    this.dress(flyer, canvas, canvas.width, canvas.height, 0);
  }

  // The picture is in: the flyer, its ghosts, its rim and its shadow take it.
  private dress(flyer: Flyer, source: CanvasImageSource, w: number, h: number, blur: number) {
    const width = (flyer.height * w) / h;
    const map = this.gpu.paint(w, h, (g) => {
      if (blur) g.filter = `blur(${Math.round((blur * w) / 300)}px)`;
      g.drawImage(source, 0, 0);
    });
    [flyer.picture, ...flyer.ghosts].forEach((mesh) => {
      mesh.material.map = map;
      mesh.material.needsUpdate = true;
      mesh.scale.set(width, flyer.height, 1);
      mesh.visible = true;
    });
    const pad = Math.round(Math.max(w, h) * 0.07);
    const silhouette = (soft: number, color: string) =>
      this.gpu.paint(w + pad * 2, h + pad * 2, (g, cw, ch) => {
        g.filter = `blur(${soft}px)`;
        g.drawImage(source, pad, pad);
        g.drawImage(source, pad, pad);
        g.filter = "none";
        g.globalCompositeOperation = "source-in";
        g.fillStyle = color;
        g.fillRect(0, 0, cw, ch);
      });
    const outline: [THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> | null, number, string][] = [
      [flyer.rim, 0.3, "#FFE2A0"],
      [flyer.shadow, 0.6, "#1E0003"],
    ];
    for (const [mesh, soft, color] of outline) {
      if (!mesh) continue;
      mesh.material.map = silhouette(Math.round(pad * soft), color);
      mesh.material.needsUpdate = true;
      mesh.scale.set((width * (w + pad * 2)) / w, (flyer.height * (h + pad * 2)) / h, 1);
      mesh.visible = true;
    }
    flyer.ready = true;
  }

  // Where a flyer is `lt` of the way through its flight from the box's mouth (0..1, more = hanging).
  private flightPosition(flyer: Flyer, lt: number, mouth: THREE.Vector3, out: THREE.Vector3) {
    const e = easeOutQuint(lt);
    return out.set(
      lerp(mouth.x, flyer.target.x, e),
      lerp(mouth.y + 30, flyer.target.y, e) + Math.sin(Math.PI * clamp(lt, 0, 1)) * flyer.arc,
      lerp(mouth.z + 30, flyer.target.z, e),
    );
  }

  // `popAge`: seconds since the box popped (-1 before); `mouth`: where the box's opening is.
  update(popAge: number, mouth: THREE.Vector3) {
    const p = popAge;
    for (const flyer of this.flyers) {
      const lt = p >= 0 && flyer.ready ? (p - flyer.start) / FLIGHT : -1;
      flyer.group.visible = lt > 0;
      if (lt <= 0) continue;
      const e = easeOutQuint(lt);
      this.flightPosition(flyer, lt, mouth, this.at);
      if (lt >= 1) {
        const idle = p - flyer.start - FLIGHT;
        this.out.copy(this.at).sub(mouth).setZ(0).normalize();
        this.at.addScaledVector(this.out, 18 * Math.sin(idle * 0.7 + flyer.index));
        this.at.y += 9 * Math.sin(idle * 1.25 + flyer.index * 1.7);
      }
      const group = flyer.group;
      group.position.copy(this.at);
      group.scale.setScalar(Math.max(0.001, 0.16 + 0.84 * easeBack(Math.min(1, lt * 1.2), 1.3)));
      const sway = lt >= 1 ? 0.03 * Math.sin((p - flyer.start) * 1.05 + flyer.index) : 0;
      group.rotation.set(0, flyer.side * 0.8 * Math.pow(1 - e, 2) * Math.sin(lt * 10), flyer.tilt + flyer.spin * Math.pow(1 - e, 1.6) + sway);
      // Fading copies behind it on the flight path; once it hangs, a faint streak stays behind it (the poster's motion blur).
      const trail = 1 - clamp(lt / 0.5, 0, 1);
      const hang = clamp((lt - 0.4) / 0.6, 0, 1);
      flyer.ghosts.forEach((ghost, i) => {
        this.flightPosition(flyer, lt - (i + 1) * 0.03, mouth, this.back).sub(group.position);
        this.out.copy(flyer.target).sub(mouth).setZ(0).normalize().multiplyScalar(-flyer.height * 0.07 * (i + 1));
        this.back.lerp(this.out, hang).divideScalar(group.scale.x).applyEuler(this.euler.set(0, 0, -group.rotation.z));
        ghost.position.set(this.back.x, this.back.y, -1 - i);
        ghost.material.opacity = Math.max(trail * TRAIL[i], hang * STREAK[i]);
      });
      if (flyer.rim) flyer.rim.material.opacity = (0.45 + 0.25 * Math.sin(p * 2.2 + flyer.index * 1.7)) * clamp(lt / 0.4, 0, 1);
      if (flyer.shadow) flyer.shadow.material.opacity = 0.55 * clamp((lt - 0.4) / 0.5, 0, 1);
    }
  }

  hide() {
    this.flyers.forEach((flyer) => (flyer.group.visible = false));
  }

  dispose() {
    this.cancels.forEach((cancel) => cancel());
    this.gpu.dispose();
  }
}
