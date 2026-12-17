import * as THREE from "three";

import type { Confetti } from "./confetti";
import { GiftBox } from "./gift-box";
import { Glitter } from "./glitter";
import type { LogoArt } from "./logo";
import { PopDebris } from "./pop-debris";
import { PrizeFlyers } from "./prize-flyers";
import { Sparks } from "./sparks";
import { TitleLetters } from "./title-letters";

// Scene 02: the gift box drops in and hops; told to open, it swells and pops: sparks, smoke, streamers and confetti burst out,
// LUCKY DRAW is flung out letter by letter, the prizes fly out behind it, glitter keeps rising in the light and confetti rains.
export class GiftScene {
  readonly group = new THREE.Group();
  private readonly box: GiftBox;
  private readonly sparks: Sparks;
  private readonly glitter: Glitter;
  private readonly debris: PopDebris;
  private readonly letters: TitleLetters;
  private readonly flyers: PrizeFlyers;
  private glitterDue = 0;
  private fountainDue = 0;
  private glitterBurst = false;

  constructor(logo: LogoArt, private readonly confetti: Confetti) {
    this.box = new GiftBox(logo);
    this.group.add(this.box.group);
    this.sparks = new Sparks(this.group);
    this.glitter = new Glitter(this.group);
    this.debris = new PopDebris(this.group);
    this.letters = new TitleLetters(this.group);
    this.flyers = new PrizeFlyers(this.group);
  }

  get backgroundFlash() {
    return this.box.backgroundFlash;
  }

  get cameraPush() {
    return this.box.cameraPush;
  }

  // The letters need their font.
  buildText() {
    this.letters.build();
  }

  // Back to the box closed and nothing out.
  reset() {
    this.box.reset();
    this.letters.hide();
    this.flyers.hide();
    this.sparks.reset();
    this.glitter.reset();
    this.debris.reset();
    this.confetti.reset();
    this.glitterDue = 0;
    this.fountainDue = 0;
    this.glitterBurst = false;
  }

  // `dropAge`: seconds since the box started to drop in; `openAge`: seconds since it was told to open (-1 if not).
  update(t: number, dt: number, dropAge: number, openAge: number) {
    const box = this.box;
    if (box.update(t, dropAge, openAge)) {
      const { x, y, z } = box.mouth;
      this.confetti.burst(x, y, z + 40, 320);
      this.sparks.burst(box);
      this.debris.burst(box.mouth);
    }
    const p = box.popAge;
    if (box.popped) {
      if (!this.glitterBurst) {
        this.glitterBurst = true;
        for (let n = 0; n < 260; n++) this.glitter.spawn(box.mouth, true);
      }
      this.glitterDue += dt * 120;
      for (; this.glitterDue > 1; this.glitterDue--) this.glitter.spawn(box.mouth, false);
      if (p > 0.45 && p < 7) {
        this.fountainDue += dt * 240 * (p > 5 ? (7 - p) / 2 : 1);
        for (; this.fountainDue > 1; this.fountainDue--) this.sparks.fountain(box);
      }
      if (p > 1.4) this.confetti.rain(dt, 26);
    }
    this.letters.update(p, box.mouth);
    this.flyers.update(p, box.mouth);
  }

  // The particles move on whatever the scene does.
  step(dt: number) {
    this.sparks.step(dt);
    this.glitter.step(dt);
    this.debris.step(dt);
  }

  dispose() {
    [this.box, this.sparks, this.glitter, this.debris, this.letters, this.flyers].forEach((part) => part.dispose());
  }
}
