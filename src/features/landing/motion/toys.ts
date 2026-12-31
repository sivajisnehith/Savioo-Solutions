import { canvasFor } from "../client/dom.ts";
import { disc, fit, type Brush } from "./canvas.ts";
import { unit, effect } from "./frames.ts";
import { lerp, span, easeOut, ease, TAU } from "./math.ts";
const G = 3.6; // dot pitch
const grid = <T>(fn: (x: number, y: number) => T | 0, n = 14) => {
  const out: [number, number, T][] = [];
  for (let y = -n; y <= n; y++)
    for (let x = -n; x <= n; x++) {
      const v = fn(x, y);
      if (v) out.push([x * G, y * G, v]);
    }
  return out;
};
const RED = "#d2466e",
  BLUE = "#3f8fc0",
  PALE = "#cfcbe0",
  VIO = "#6d55d0";
// The rocket points up in its own space and is rotated when drawn.
const fin = (a: number, y: number) =>
  y >= 1 && y <= 9 && a > 4 && a <= 5 + (y - 1) * 0.5;
const rocket = grid<string>((x, y) => {
  const a = Math.abs(x);
  if (y < -7 && y >= -13 && a <= (y + 13) * 0.6) return RED;
  if (y >= -7 && y <= 6 && a <= 4)
    return Math.hypot(x, y + 2) < 2.6 ? BLUE : PALE;
  if (fin(a, y)) return RED;
  return 0;
});
const cup = grid((x, y) => {
  // flask body: 1 = liquid zone, 2 = glass
  const half = y < -3 ? 2.6 : 2.6 + (y + 3) * 0.62;
  return y < -10 || y > 9 || Math.abs(x) > half ? 0 : y > 1 ? 1 : 2;
}, 12);
const draw = {
  rocket(c: Brush, t: number) {
    const T = t % 6,
      k = ease(span(T, 1.6, 4.4)),
      a = k * TAU;
    const x = Math.sin(a) * 46 + (1 - Math.cos(a)) * 14,
      y =
        -(1 - Math.cos(a)) * 26 + Math.sin(a * 2) * 14 + Math.sin(t * 5) * 1.2;
    c.save();
    c.translate(x, y);
    c.rotate(0.72 + a);
    for (const [px, py, col] of rocket) {
      c.fillStyle = col;
      disc(c, px, py, 1.45);
    }
    for (let i = 0; i < 26; i++) {
      const q = (t * 1.8 + i * 0.137) % 1,
        s = Math.sin(i * 91.7);
      c.globalAlpha = 1 - q;
      c.fillStyle = i % 3 ? "#4b8f96" : VIO;
      disc(c, s * 13 * (0.4 + q), 28 + q * 26, 1.4);
    }
    c.restore();
    c.globalAlpha = 1;
  },
  watch(c: Brush, t: number) {
    c.fillStyle = VIO;
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU;
      disc(c, Math.cos(a) * 32, 6 + Math.sin(a) * 32, 1.5);
    }
    c.fillStyle = PALE;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      disc(c, Math.cos(a) * 25, 6 + Math.sin(a) * 25, 1.2);
    }
    c.fillStyle = RED;
    for (let x = -1; x <= 1; x++)
      for (let y = 0; y < 4; y++) disc(c, x * G, -30 - y * G, 1.4);
    c.fillStyle = VIO;
    disc(c, 26, -24, 2);
    disc(c, 29, -27, 2);
    const a = t * 1.5 - Math.PI / 2;
    c.fillStyle = "#3d3a5c";
    for (let i = 0; i < 7; i++)
      disc(c, Math.cos(a) * i * 3.6, 6 + Math.sin(a) * i * 3.6, 1.6);
    for (let l = 0; l < 3; l++)
      for (let i = 0; i < 5; i++) {
        const q = (t * 1.4 + l * 0.33) % 1;
        c.globalAlpha = (1 - q) * (1 - i / 6);
        c.fillStyle = VIO;
        disc(c, -40 - q * 14 - i * 3.6, -6 + l * 12, 1.2);
      }
    c.globalAlpha = 1;
  },
  flask(c: Brush, t: number) {
    const T = t % 5,
      blow = easeOut(span(T, 2.2, 3.1)),
      back = ease(span(T, 3.9, 4.8)),
      up = blow * (1 - back);
    const swell =
        Math.sin((span(T, 1.2, 2.2) * Math.PI) / 2) * (T < 2.2 ? 1 : 0),
      jig = swell * Math.sin(t * 40) * 1.2;
    cup.forEach(([x, y, v], i) => {
      const s = Math.sin(i * 57.3);
      if (v === 2) {
        c.fillStyle = PALE;
        c.globalAlpha = 0.75;
        disc(c, x + jig, y, 1.2);
        return;
      }
      c.globalAlpha = 1;
      c.fillStyle = y < 8 * G * 0.4 ? "#c4527f" : VIO;
      const wave = Math.sin(t * 4 + x * 0.16) * 2 * (y < 4 * G ? 1 : 0);
      const a = i * 2.4,
        m = Math.sqrt((i % 97) / 97),
        stem = i % 7 === 0;
      const tx = stem ? s * 3 : Math.cos(a) * 29 * m,
        ty = stem
          ? -50 + (i % 5) * 6
          : -72 +
            Math.sin(a) * (Math.sin(a) < 0 ? 19 : 10) * m +
            Math.sin(t * 6 + i) * 1.5;
      disc(c, lerp(x + jig, tx, up), lerp(y + wave - swell * 3, ty, up), 1.5);
    });
    c.globalAlpha = 1;
    c.fillStyle = "#5a5570"; // stopper flips off, then lands again
    c.save();
    c.translate(up * 26, -11 * G - up * 34 - swell * 3);
    c.rotate(up * 2.4);
    for (let x = -2; x <= 2; x++)
      for (let y = -1; y <= 0; y++) disc(c, x * G, y * G, 1.4);
    c.restore();
    c.fillStyle = RED;
    for (let x = -8; x <= 8; x++) disc(c, x * G, 11 * G, 1.2);
  },
};
for (const toy of ["rocket", "watch", "flask"] as const) {
  const canvas = canvasFor('[data-toy="' + toy + '"]');
  effect(canvas, {
    frame(t) {
      const { c } = fit(canvas);
      c.scale(1.043 * unit, 1.043 * unit);
      c.translate(138, 180);
      draw[toy](c, t);
    },
  });
}
