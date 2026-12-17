import type { Stops } from "./gpu";

// Where the show's pieces are, at 1920 × 1080. The show's camera sees 1 world unit as 1 px on the z = 0 plane (origin at the
// middle of the screen, y up); z < 0 is further back.

export const SHOW_CAMERA_Z = 2000;
// The plane LUCKY DRAW lands on: sparks nearer than it are drawn over the letters, the rest under them.
export const TITLE_Z = 260;

// public/milwaukee-logo.png (red wordmark + bolt), recoloured white. The PNG has a margin, so it is drawn a little wider than the
// logo shows at: Scene 01 sets it inside the culture wheel, at the artwork's proportions (about 575 px of logo).
export const LOGO_URL = "/milwaukee-logo.png";
export const LOGO_WIDTH = 620;
// The logo sits a little above the wheel's middle, as on the artwork.
export const LOGO_IN_WHEEL_Y = 10;
// Scene 01's culture wheel (Milwaukee Culture Wheel, VN): its two rings of values, white, each cut from the same square around
// the wheel's middle, so both planes are this size and share a centre. The outer ring reaches about 430 px from the middle.
export const CULTURE_RING_URLS = { inner: "/show/culture-ring-inner.png", outer: "/show/culture-ring-outer.png" } as const;
export const CULTURE_WHEEL_SIZE = 865;
// Seconds a ring takes to go round once: slowly, the two turning opposite ways.
export const CULTURE_RING_TURN = { inner: 80, outer: 100 } as const;
export const BOX_LOGO_WIDTH = 324;

// The prize card of Scene 03 (the consolation prize): the voucher with no amount printed on it.
export const PRIZE_CARD_URL = "/show/urbox-card.png";
const RICE_COOKER_URL = "/show/rice-cooker.png";

// How a prize's scene shows it. `card`: a flat card that spins in, two more fanned out behind it, a printed back and a sheen
// sweeping across; `product`: a photo that swings in and stands on a soft floor shadow. The light behind it in its theme's
// colours: the wash, the sunburst's two ray colours, the halo, the shadow's colour.
export type ShowcaseLook = {
  url: string;
  height: number;
  kind: "card" | "product";
  wash: Stops;
  rays: [string, string];
  halo: Stops;
  shadow: string;
};

// Scene 03 (the consolation prize, warm gold on red) and Scene 05 (the fourth prize, cool light on steel grey).
export const PRIZE_SHOWCASES = {
  Consolation: {
    url: PRIZE_CARD_URL,
    height: 520,
    kind: "card",
    wash: [[0, "rgba(255,214,120,1)"], [0.3, "rgba(255,165,65,0.6)"], [0.65, "rgba(255,110,30,0.2)"], [1, "rgba(255,90,20,0)"]],
    rays: ["rgba(255,226,150,0.55)", "rgba(255,200,110,0.3)"],
    halo: [[0, "rgba(255,236,170,0.9)"], [0.35, "rgba(255,190,90,0.4)"], [1, "rgba(255,150,60,0)"]],
    shadow: "#1E0003",
  },
  Fourth: {
    url: RICE_COOKER_URL,
    height: 470,
    kind: "product",
    wash: [[0, "rgba(225,238,255,1)"], [0.3, "rgba(165,190,225,0.6)"], [0.65, "rgba(95,120,160,0.2)"], [1, "rgba(60,80,115,0)"]],
    rays: ["rgba(230,240,255,0.5)", "rgba(185,205,235,0.28)"],
    halo: [[0, "rgba(240,247,255,0.9)"], [0.35, "rgba(175,200,235,0.42)"], [1, "rgba(120,150,200,0)"]],
    shadow: "#05080E",
  },
} satisfies Record<string, ShowcaseLook>;

// The prizes the show has a scene for.
export type ShowcasePrize = keyof typeof PRIZE_SHOWCASES;
export const SHOWCASE_PRIZES = Object.keys(PRIZE_SHOWCASES) as ShowcasePrize[];

// A prize blown out of the gift box, hanging in the air behind LUCKY DRAW like the event poster: x, y, h in screen px from the
// centre, z the depth, r the tilt, blur a soft far copy. Laid out as a V opening up from the box; the order is the launch order.
export type FlyerSpot = { url: string; x: number; y: number; z: number; h: number; r: number; blur?: number };

export const PRIZE_FLYERS: FlyerSpot[] = [
  { url: "/show/scooter.png", x: 570, y: -150, z: 220, h: 430, r: -0.26 },
  { url: "/show/tv.png", x: -410, y: -115, z: 120, h: 270, r: 0.28 },
  { url: RICE_COOKER_URL, x: -530, y: 215, z: -60, h: 190, r: 0.32 },
  { url: "/show/tablet.png", x: 540, y: 265, z: -80, h: 200, r: -0.36 },
  { url: PRIZE_CARD_URL, x: -235, y: 420, z: -250, h: 190, r: 0.5 },
  { url: "/show/air-fryer.png", x: 270, y: 440, z: -350, h: 140, r: -0.4 },
  { url: PRIZE_CARD_URL, x: 25, y: 480, z: -800, h: 100, r: -0.3, blur: 2.5 },
  { url: PRIZE_CARD_URL, x: -640, y: 450, z: -700, h: 100, r: 0.55, blur: 2.5 },
  { url: PRIZE_CARD_URL, x: 660, y: 470, z: -650, h: 100, r: -0.5, blur: 2.5 },
];

// Little red gift boxes flung out with the prizes: two big blurred ones close to the lens (front), two small far ones.
export type DecoySpot = { blur: number; x: number; y: number; z: number; h: number; r: number; front?: boolean };

export const GIFT_DECOYS: DecoySpot[] = [
  { blur: 14, x: -820, y: -420, z: 760, h: 300, r: 0.45, front: true },
  { blur: 12, x: 870, y: 420, z: 700, h: 250, r: -0.5, front: true },
  { blur: 10, x: -470, y: 470, z: -700, h: 110, r: -0.3 },
  { blur: 10, x: 800, y: -40, z: -650, h: 120, r: 0.35 },
];
