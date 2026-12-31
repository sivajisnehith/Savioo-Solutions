import { canvasFor, item } from "../client/dom.ts";
import { disc, fit, cssVar } from "./canvas.ts";
import { effect } from "./frames.ts";
import { gradAt, lerp, span, easeOut, rng } from "./math.ts";
const canvas = canvasFor("#network"),
  rand = rng(5);
const SPOTS = [
  [0.17, 0.16],
  [0.36, 0.1],
  [0.66, 0.15],
  [0.09, 0.33],
  [0.25, 0.31],
  [0.48, 0.25],
  [0.78, 0.27],
  [0.92, 0.3],
  [0.04, 0.53],
  [0.27, 0.5],
  [0.75, 0.49],
  [0.92, 0.5],
  [0.18, 0.67],
  [0.55, 0.66],
  [0.79, 0.69],
  [0.95, 0.69],
  [0.37, 0.86],
  [0.68, 0.88],
  [0.06, 0.84],
] as const;
const SHAPE = [1, 5, 3, 5, 1].flatMap((n, i) =>
  Array.from({ length: n }, (_, k) => [i * 1.4, 2 + k - (n - 1) / 2] as const),
); // a small sound wave
let trips: ReturnType<typeof trip>[] = [],
  heat: number[] = [];
function trip(t: number) {
  const a = Math.floor(rand() * SPOTS.length);
  const [x, y] = item(SPOTS, a);
  const near = SPOTS.map(([sx, sy], index) => ({
    index,
    distance: Math.hypot(sx - x, sy - y),
  })).filter((s) => s.distance > 0 && s.distance < 0.42);
  return {
    a,
    b: item(near, Math.floor(rand() * near.length)).index,
    t,
    flip: rand() < 0.5,
  };
}
effect(canvas, {
  enter() {
    heat = SPOTS.map(() => -9);
    trips = Array.from({ length: 6 }, (_, i) => trip(1 + i * 0.45));
  },
  frame(t) {
    const { c, w, h } = fit(canvas),
      ink = cssVar("--dot"),
      accent = cssVar("--accent"),
      P = 14;
    trips.forEach((q, i) => {
      const [ax, ay] = item(SPOTS, q.a),
        [bx, by] = item(SPOTS, q.b),
        x0 = ax * w + 8,
        y0 = ay * h + 8,
        x1 = bx * w + 8,
        y1 = by * h + 8;
      const l1 = q.flip ? Math.abs(y1 - y0) : Math.abs(x1 - x0),
        len = Math.abs(x1 - x0) + Math.abs(y1 - y0),
        head = (t - q.t) * 230;
      for (let d = P * 2; d < Math.min(len, head); d += P) {
        const al = 1 - (head - d) / 190;
        if (al <= 0) continue;
        const f = d < l1 ? d / l1 : 1,
          g = d < l1 ? 0 : (d - l1) / Math.max(1, len - l1);
        c.globalAlpha = al * 0.85;
        c.fillStyle = gradAt(x0 / w);
        disc(
          c,
          lerp(x0, x1, q.flip ? g : f),
          lerp(y0, y1, q.flip ? f : g),
          1.5,
        );
      }
      if (head > len) heat[q.b] = Math.max(item(heat, q.b), q.t + len / 230);
      if (head > len + 190) trips[i] = trip(t + rand());
    });
    SPOTS.forEach(([x, y], i) => {
      const on = easeOut(span(t, 0.5 + i * 0.05, 1 + i * 0.05)),
        hot = 1 - span(t - item(heat, i), 0.1, 1.1);
      for (const [gx, gy] of SHAPE) {
        c.globalAlpha = on * lerp(0.5, 1, hot);
        c.fillStyle = hot > 0.05 ? accent : ink;
        disc(c, x * w + gx * 4.6, y * h + gy * 4.6, 1.35 + hot * 0.4);
      }
    });
    c.globalAlpha = 1;
  },
});
