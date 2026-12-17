// Where the show's pieces are, at 1920 × 1080. The show's camera sees 1 world unit as 1 px on the z = 0 plane (origin at the
// middle of the screen, y up); z < 0 is further back.

export const SHOW_CAMERA_Z = 2000;
// The plane LUCKY DRAW lands on: sparks nearer than it are drawn over the letters, the rest under them.
export const TITLE_Z = 260;

// public/milwaukee-logo.png (red wordmark + bolt), recoloured white. The PNG has a margin, so it is drawn a little wider than the
// 1000 px the logo shows at.
export const LOGO_URL = "/milwaukee-logo.png";
export const LOGO_WIDTH = 1080;
export const BOX_LOGO_WIDTH = 324;

// The prize card of Scene 03 (the consolation prize).
export const PRIZE_CARD_URL = "/show/urbox-card.png";
export const PRIZE_CARD_HEIGHT = 520;
// The vouchers Scene 03 shows: the PNG's own (500.000 Đ) in front, the other two fanned out behind it, left then right; their
// amount is painted over the PNG's.
export const PRIZE_CARD_AMOUNTS = ["200.000 Đ", "100.000 Đ"] as const;

// A prize blown out of the gift box, hanging in the air behind LUCKY DRAW like the event poster: x, y, h in screen px from the
// centre, z the depth, r the tilt, blur a soft far copy. Laid out as a V opening up from the box; the order is the launch order.
export type FlyerSpot = { url: string; x: number; y: number; z: number; h: number; r: number; blur?: number };

export const PRIZE_FLYERS: FlyerSpot[] = [
  { url: "/show/scooter.png", x: 570, y: -150, z: 220, h: 430, r: -0.26 },
  { url: "/show/tv.png", x: -410, y: -115, z: 120, h: 270, r: 0.28 },
  { url: "/show/rice-cooker.png", x: -530, y: 215, z: -60, h: 190, r: 0.32 },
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
