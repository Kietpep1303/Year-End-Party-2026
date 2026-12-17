import * as THREE from "three";

import { context2d, makeCanvas } from "../canvas";

type Disposable = { dispose(): void };
export type Paint = (g: CanvasRenderingContext2D, width: number, height: number) => void;
// [offset 0..1, CSS colour] of a gradient.
export type Stops = [number, string][];

// What one part of the show made on the GPU (geometries, materials, textures, render targets), freed together by its dispose().
export class GpuBag {
  private items: Disposable[] = [];

  keep<T extends Disposable>(item: T): T {
    this.items.push(item);
    return item;
  }

  texture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
    const texture = this.keep(new THREE.CanvasTexture(canvas));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }

  // A texture painted once on a 2D canvas.
  paint(width: number, height: number, paint: Paint): THREE.CanvasTexture {
    const canvas = makeCanvas(width, height);
    paint(context2d(canvas), width, height);
    return this.texture(canvas);
  }

  // A soft round blob, from the centre out.
  radial(stops: Stops): THREE.CanvasTexture {
    return this.paint(256, 256, (g) => {
      const gradient = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
      g.fillStyle = gradient;
      g.fillRect(0, 0, 256, 256);
    });
  }

  // An unlit 1 × 1 plane (scaled to size) that blends over the scene.
  plane(material: THREE.MeshBasicMaterialParameters, renderOrder = 0): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
    const mesh = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(1, 1)), this.keep(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, ...material })));
    mesh.renderOrder = renderOrder;
    return mesh;
  }

  // A camera-facing glow that adds light.
  glow(map: THREE.Texture, renderOrder = 0): THREE.Sprite {
    const sprite = new THREE.Sprite(this.keep(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
    sprite.renderOrder = renderOrder;
    return sprite;
  }

  dispose() {
    this.items.forEach((item) => item.dispose());
    this.items = [];
  }
}

// Loads a picture for a texture. The returned function cancels it (the part was disposed before it arrived).
export function loadImage(url: string, onLoad: (image: HTMLImageElement) => void): () => void {
  let cancelled = false;
  const image = new Image();
  image.onload = () => !cancelled && onLoad(image);
  image.src = url;
  return () => {
    cancelled = true;
  };
}

// The little four-point star of the twinkles (title, prize).
export const paintStar: Paint = (g) => {
  g.translate(64, 64);
  const gradient = g.createRadialGradient(0, 0, 0, 0, 0, 64);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.15, "rgba(255,240,200,0.6)");
  gradient.addColorStop(1, "rgba(255,220,150,0)");
  g.fillStyle = gradient;
  g.beginPath();
  g.moveTo(0, -64);
  g.quadraticCurveTo(5, -5, 64, 0);
  g.quadraticCurveTo(5, 5, 0, 64);
  g.quadraticCurveTo(-5, 5, -64, 0);
  g.quadraticCurveTo(-5, -5, 0, -64);
  g.fill();
};
