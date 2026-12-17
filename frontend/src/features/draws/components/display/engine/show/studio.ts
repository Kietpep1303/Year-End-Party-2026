import * as THREE from "three";

// The lighting of the show: a warm studio baked into an environment map once (the gold, the lacquer and the satin reflect it), a
// soft fill, a key light from the top left and two warm rims from behind.
export class Studio {
  private readonly target: THREE.WebGLRenderTarget;
  private readonly lights: THREE.Light[];

  constructor(renderer: THREE.WebGLRenderer, private readonly scene: THREE.Scene) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new THREE.Scene();
    const sphere = new THREE.SphereGeometry(50, 48, 24);
    const position = sphere.attributes.position;
    const floor = new THREE.Color(0x1e0204);
    const wall = new THREE.Color(0x8e2414);
    const ceiling = new THREE.Color(0xffe6bc);
    const color = new THREE.Color();
    const colors: number[] = [];
    for (let i = 0; i < position.count; i++) {
      const up = position.getY(i) / 100 + 0.5;
      if (up < 0.5) color.lerpColors(floor, wall, up * 2);
      else color.lerpColors(wall, ceiling, (up - 0.5) * 2);
      colors.push(color.r, color.g, color.b);
    }
    sphere.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    room.add(new THREE.Mesh(sphere, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    // Soft boxes: [x, y, z, width, height, brightness].
    const softBoxes = [
      [-26, 30, 26, 34, 20, 5],
      [34, 10, 16, 14, 30, 3.4],
      [0, 44, -10, 40, 12, 2.6],
      [-38, -6, 8, 10, 26, 1.6],
    ];
    for (const [x, y, z, width, height, k] of softBoxes) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
      panel.material.color.setRGB(k, k * 0.93, k * 0.82);
      panel.position.set(x, y, z);
      panel.lookAt(0, 0, 0);
      room.add(panel);
    }
    this.target = pmrem.fromScene(room, 0.03);
    scene.environment = this.target.texture;
    room.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        (object.material as THREE.Material).dispose();
      }
    });
    pmrem.dispose();

    const key = new THREE.DirectionalLight(0xffffff, 2.0);
    key.position.set(-700, 1000, 1300);
    const rimRight = new THREE.DirectionalLight(0xffcf7a, 3.2);
    rimRight.position.set(900, 700, -900);
    const rimLeft = new THREE.DirectionalLight(0xffe2b0, 1.8);
    rimLeft.position.set(-1000, 300, -700);
    this.lights = [new THREE.HemisphereLight(0xffffff, 0x3a0a0a, 0.55), key, rimRight, rimLeft];
    this.lights.forEach((light) => scene.add(light));
  }

  dispose() {
    this.lights.forEach((light) => this.scene.remove(light));
    this.scene.environment = null;
    this.target.dispose();
  }
}
