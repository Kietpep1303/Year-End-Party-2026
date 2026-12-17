// GLSL of the display: the red (or steel grey) background, the light points (sparks, fireworks), the confetti and the card.
// Kept as in the Revision 9 design; only the JS around them was split up.

export const VERTEX_PLAIN = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
export const VERTEX_FULLSCREEN = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";

// Radial red, a few soft warm blobs drifting, darkening (uDark), a vignette, rare twinkles, a little film grain, and the warm
// flash in the middle when the show's gift box pops (uFlash). uSteel (0–1) turns it steel grey and cool (Scene 05, the fourth prize).
export const BACKGROUND_FRAGMENT = `
varying vec2 vUv; uniform float uTime; uniform float uDark; uniform float uFlash; uniform float uSteel;
vec3 th(vec3 red, vec3 steel){ return mix(red, steel, uSteel); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  vec2 p = vUv; vec2 A = vec2(1.7778, 1.0); float t = uTime;
  float r = length((p - vec2(0.5, 0.52)) * A);
  vec3 col = mix(th(vec3(0.93, 0.04, 0.07), vec3(0.47, 0.53, 0.61)), th(vec3(0.74, 0.0, 0.04), vec3(0.17, 0.2, 0.26)), smoothstep(0.0, 1.1, r));
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    vec2 bc = vec2(fract(0.11 + fi * 0.37 + t * 0.003 * (1.0 + fi * 0.3)), 0.25 + 0.5 * fract(fi * 0.61 + 0.2) + 0.03 * sin(t * 0.15 + fi));
    float br = 0.04 + 0.05 * fract(fi * 0.73);
    col += th(vec3(1.0, 0.7, 0.45), vec3(0.78, 0.88, 1.0)) * smoothstep(br, br * 0.7, length((p - bc) * A)) * 0.05;
  }
  col *= 1.0 - uDark;
  col *= 1.0 - (0.18 + uDark * 0.5) * pow(clamp(length((p - 0.5) * vec2(1.15, 1.0)) * 1.3, 0.0, 1.0), 2.4);
  vec2 g = p * vec2(40.0, 22.5); vec2 id = floor(g); vec2 fr = fract(g) - 0.5; float h = hash(id + 11.0);
  vec2 o = (vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5) * 0.6;
  float tw = pow(0.5 + 0.5 * sin(t * (0.5 + h) + h * 40.0), 4.0);
  col += th(vec3(1.0, 0.85, 0.55), vec3(0.86, 0.93, 1.0)) * smoothstep(0.07, 0.0, length(fr - o)) * step(0.97, h) * tw * 0.42;
  col += (hash(p * vec2(1920.0, 1080.0) + fract(t) * 91.0) - 0.5) * 0.012;
  col += th(vec3(1.0, 0.93, 0.80), vec3(0.92, 0.96, 1.0)) * uFlash * exp(-r * r * 2.6);
  gl_FragColor = vec4(col, 1.0);
}`;

const POINT_VERTEX_HEAD = "attribute vec3 aColor; attribute float aSize; attribute float aAlpha; varying vec3 vC; varying float vA; uniform float uScale;";
const POINT_VERTEX_BODY = "vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uScale / max(1.0, -mv.z); vC = aColor; vA = aAlpha;";

export const POINT_VERTEX = `${POINT_VERTEX_HEAD}\nvoid main(){ ${POINT_VERTEX_BODY} }`;
// Additive glow: a hot core in a soft halo.
export const GLOW_FRAGMENT = "varying vec3 vC; varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float r2 = dot(c, c) * 4.0; if (r2 > 1.0) discard; float a = exp(-r2 * 4.0) + 0.6 * exp(-r2 * 28.0); gl_FragColor = vec4(vC * a * vA, 1.0); }";
// A soft round spark.
export const SPARK_FRAGMENT = "varying vec3 vC; varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); if (d > 0.5) discard; gl_FragColor = vec4(vC, vA * smoothstep(0.5, 0.1, d)); }";

export const CONFETTI_VERTEX = `${POINT_VERTEX_HEAD} attribute float aRot; varying float vR;\nvoid main(){ ${POINT_VERTEX_BODY} vR = aRot; }`;
// A small turning strip of paper.
export const CONFETTI_FRAGMENT = "varying vec3 vC; varying float vA; varying float vR; void main(){ vec2 c = gl_PointCoord - 0.5; float s = sin(vR), k = cos(vR); vec2 q = vec2(k * c.x - s * c.y, s * c.x + k * c.y); if (abs(q.x) > 0.42 || abs(q.y) > 0.19) discard; gl_FragColor = vec4(vC, vA); }";

// The card (Mẫu C): red card, gold rim, dark number plate that turns gold from the nail outwards (uLit), the code as reels read
// from the glyph atlas (uG, uGX), the index, name and stamp from the card's overlay texture (red, green and blue channels), the
// light sweep, and the wipe that cuts the card in or out with a burning edge (uCut, uCutM).
export const CARD_FRAGMENT = `
varying vec2 vUv;
uniform vec2 uSize; uniform float uLit; uniform vec2 uNp; uniform float uDent; uniform float uNailR; uniform float uRedo; uniform float uVoid;
uniform float uFlash; uniform float uSweep; uniform float uOp; uniform float uIdxCov; uniform float uCut; uniform float uCutM;
float wh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wh(i), wh(i + vec2(1.0, 0.0)), f.x), mix(wh(i + vec2(0.0, 1.0)), wh(i + vec2(1.0, 1.0)), f.x), f.y); }
uniform sampler2D uAtlas; uniform float uCells; uniform sampler2D uOvl;
uniform vec4 uG[8]; uniform vec2 uGX[8]; uniform float uN; uniform float uGH; uniform float uGW; uniform float uCx; uniform float uCy; uniform float uCk;
float sdRR(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float glyph(vec2 lp, vec4 g){
  if (lp.x < 0.0 || lp.x > 1.0 || lp.y < 0.0 || lp.y > 1.0) return 0.0;
  float q = g.z + lp.y, a = 0.0;
  for (int t = -1; t <= 1; t++) {
    float qq = q + float(t) * g.w * 0.12;
    float k = g.x + mod(floor(qq), g.y) + (1.0 - fract(qq));
    a += texture2D(uAtlas, vec2(lp.x, 1.0 - k / uCells)).a;
  }
  return a / 3.0;
}
vec3 goldAt(float u){
  vec3 c0 = vec3(0.790, 0.590, 0.290), c1 = vec3(0.945, 0.830, 0.580), c2 = vec3(1.000, 0.935, 0.760), c3 = vec3(0.925, 0.780, 0.480), c4 = vec3(0.975, 0.885, 0.660), c5 = vec3(0.770, 0.565, 0.275);
  if (u < 0.16) return mix(c0, c1, u / 0.16);
  if (u < 0.36) return mix(c1, c2, (u - 0.16) / 0.2);
  if (u < 0.6) return mix(c2, c3, (u - 0.36) / 0.24);
  if (u < 0.8) return mix(c3, c4, (u - 0.6) / 0.2);
  return mix(c4, c5, clamp((u - 0.8) / 0.2, 0.0, 1.0));
}
void main(){
  vec2 S = uSize; float W = S.x, H = S.y;
  vec2 p = vec2(vUv.x * W, (1.0 - vUv.y) * H);
  float r = min(8.0, H * 0.11);
  float d = sdRR(p - S * 0.5, S * 0.5 - 1.0, r);
  float mask = 1.0 - smoothstep(-0.75, 0.75, d); if (mask <= 0.001) discard;
  vec3 col = mix(vec3(0.800, 0.020, 0.070), vec3(0.560, 0.0, 0.045), p.y / H);
  float bw = uRedo > 0.5 ? max(3.0, H * 0.04) : max(1.5, H * 0.022);
  float edge = 1.0 - smoothstep(-0.6, 0.6, abs(d + bw * 0.5) - bw * 0.5);
  col = mix(col, uRedo > 0.5 ? vec3(0.36, 0.82, 1.0) : vec3(0.957, 0.808, 0.549), edge * (uRedo > 0.5 ? 1.0 : 0.92));
  if (uRedo > 0.5) col += vec3(0.2, 0.55, 0.85) * 0.35 * (1.0 - smoothstep(0.0, bw * 2.2, abs(d + bw * 0.5))) * (1.0 - edge);
  float m = max(5.0, H * 0.075); vec2 ps = S - 2.0 * m; float pr = max(3.0, r - 3.0);
  float dp = sdRR(p - S * 0.5, ps * 0.5, pr);
  float pm = 1.0 - smoothstep(-0.6, 0.6, dp);
  vec3 pl = mix(vec3(0.270, 0.022, 0.052), vec3(0.150, 0.010, 0.030), clamp((p.y - m) / ps.y, 0.0, 1.0));
  float e = uLit * (max(uNp.x - m, m + ps.x - uNp.x) + 10.0), ax = abs(p.x - uNp.x);
  float inG = uLit > 0.0 ? 1.0 - smoothstep(e - 0.7, e + 0.7, ax) : 0.0;
  pl = mix(pl, goldAt(clamp((p.x - m) / ps.x, 0.0, 1.0)), inG);
  if (uLit > 0.0 && uLit < 1.0) pl = mix(pl, vec3(1.0, 0.92, 0.74), 0.8 * (1.0 - smoothstep(0.0, 1.0, abs(ax - (e - 1.5)) - 1.0)));
  if (uDent > 0.0) { float dd = length(p - uNp); pl = mix(pl, vec3(0.157, 0.039, 0.0), 0.35 * uDent * clamp(1.0 - dd / (uNailR * 1.6), 0.0, 1.0)); }
  pl = mix(pl, vec3(1.0, 0.965, 0.894), uFlash);
  float pe = 1.0 - smoothstep(-0.5, 0.5, abs(dp + 0.6) - max(1.0, H * 0.012) * 0.5);
  pl = mix(pl, vec3(0.957, 0.808, 0.549), pe * 0.45);
  col = mix(col, pl, pm);
  float ink = 0.0, icov = 0.0;
  for (int i = 0; i < 8; i++) {
    if (float(i) >= uN) break;
    vec2 gx = uGX[i]; float k = uCk * gx.y, gh = uGH * k, gw = uGW * k, x = uCx + (gx.x - uCx) * uCk;
    vec2 lp = vec2((p.x - (x - gw * 0.5)) / gw, ((uCy + gh * 0.5) - p.y) / gh);
    float a = glyph(lp, uG[i]);
    if (a > ink) { ink = a; icov = clamp((e - abs(gx.x - uNp.x)) / 14.0, 0.0, 1.0); }
  }
  vec3 inkC = mix(vec3(0.80, 0.60, 0.36), vec3(0.478, 0.039, 0.071), icov);
  col = mix(col, inkC, ink * mix(0.7, 1.0, icov) * (1.0 - 0.72 * uVoid));
  if (uSweep > -1000.0) { float sx = (p.x + 0.45 * p.y - uSweep) / 34.0; col += vec3(1.0, 0.94, 0.84) * exp(-sx * sx) * (0.3 * pm * inG + (0.22 * edge + 0.04) * uLit); }
  vec4 o = texture2D(uOvl, vUv);
  col = mix(col, mix(vec3(1.0, 0.90, 0.66), vec3(0.42, 0.09, 0.06), uIdxCov), o.a * o.r * (1.0 - 0.6 * uVoid));
  col = mix(col, vec3(0.431, 0.039, 0.071), o.a * o.g * (1.0 - 0.72 * uVoid));
  col = mix(col, vec3(0.86, 0.04, 0.10), o.a * o.b * 0.96);
  float cutA = 1.0;
  if (uCutM != 0.0) {
    float n = (wn(p * 0.07) * 0.65 + wn(p * 0.21) * 0.35 - 0.5) * 34.0;
    float sx = p.x + 0.45 * p.y - uCut + n;
    float side = -uCutM * sx;
    if (side < -0.5) discard;
    cutA = smoothstep(-0.5, 0.5, side);
    float eg = exp(-side * side / 30.0), eh = exp(-side * side / 120.0);
    col = mix(col, vec3(0.42, 0.05, 0.04), clamp(1.0 - side / 22.0, 0.0, 1.0) * 0.55 * step(0.0, -uCutM));
    col += vec3(1.0, 0.72, 0.32) * eh * 0.9 + vec3(1.0, 0.97, 0.88) * eg * 1.1;
  }
  gl_FragColor = vec4(col, mask * uOp * cutA);
}`;
