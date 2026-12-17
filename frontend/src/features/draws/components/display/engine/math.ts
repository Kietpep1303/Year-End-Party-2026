// Numbers and easing for the display engine. Times are in ms (performance.now()) unless a name says seconds.

export const clamp = (value: number, min: number, max: number) => (value < min ? min : value > max ? max : value);
export const lerp = (from: number, to: number, u: number) => from + (to - from) * u;
// Where `t` is between `from` and `to`, as 0..1.
export const seg = (t: number, from: number, to: number) => clamp((t - from) / (to - from), 0, 1);
export const rnd = (min: number, max: number) => min + Math.random() * (max - min);
export const randIndex = (length: number) => Math.floor(Math.random() * length);
export const pick = <T>(items: readonly T[]): T => items[randIndex(items.length)];

export const easeOut = (u: number) => 1 - Math.pow(1 - clamp(u, 0, 1), 3);
export const easeIn = (u: number) => Math.pow(clamp(u, 0, 1), 3);
export const easeInOut = (u: number) => {
  const x = clamp(u, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export const easeOutQuint = (u: number) => 1 - Math.pow(1 - clamp(u, 0, 1), 5);
// Falls and bounces three times on the floor.
export const easeBounce = (u: number) => {
  let x = clamp(u, 0, 1);
  const n = 7.5625;
  const d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
  return n * (x -= 2.625 / d) * x + 0.984375;
};
// 0 → 1 → 0 over `length`, starting at t = 0; 0 outside.
export const bump = (t: number, length: number) => (t > 0 && t < length ? Math.sin((Math.PI * t) / length) : 0);
// Overshoots a little, then settles.
export const easeBack = (u: number, overshoot = 1.2) => {
  const x = clamp(u, 0, 1) - 1;
  return 1 + (overshoot + 1) * x * x * x + overshoot * x * x;
};
