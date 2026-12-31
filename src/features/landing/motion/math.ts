export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const span = (v: number, a: number, b: number) =>
  clamp((v - a) / (b - a)); // where v sits between a and b, 0..1
export const easeOut = (t: number) => 1 - (1 - t) ** 3;
export const ease = (t: number) =>
  t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
export const TAU = Math.PI * 2;
export function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}
export const pinned = (r: DOMRect) =>
  clamp(-r.top / Math.max(1, r.height - innerHeight));
const STOPS = [
  [51, 80, 216],
  [44, 154, 178],
  [79, 91, 216],
  [138, 73, 192],
  [201, 60, 114],
];
export function gradAt(u: number) {
  const x = clamp(u) * (STOPS.length - 1);
  const i = Math.min(STOPS.length - 2, Math.floor(x));
  const start = STOPS[i],
    end = STOPS[i + 1];
  if (!start || !end) return "#3350d8";
  return (
    "rgb(" +
    start.map((c, k) => Math.round(lerp(c, end[k] ?? c, x - i))).join() +
    ")"
  );
}
