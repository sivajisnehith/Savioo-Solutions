import { find, canvasFor } from "../client/dom.ts";
import { disc, dot, fit, cssVar, type Brush } from "./canvas.ts";
import { unit, flat, effect } from "./frames.ts";
import { lerp, span, easeOut, TAU, pinned } from "./math.ts";
const wc = canvasFor("#voice"),
  track = find(".track"),
  lag = find(".lag");
let landed: number | null = null;
function guide(
  c: Brush,
  shift: number,
  w: number,
  ring: number,
  x: number,
  base: number,
  line: number,
) {
  const ink = cssVar("--dot"),
    accent = cssVar("--accent");
  const walked = new Path2D(),
    ahead = new Path2D();
  for (let wx = Math.ceil(shift / 9) * 9; wx - shift < w; wx += 9) {
    const sx = wx - shift;
    if (wx < ring) continue;
    const done = sx < x;
    dot(done ? walked : ahead, sx, base, done ? 1.5 : 1);
  }
  c.fillStyle = ink;
  c.globalAlpha = 0.9 * line;
  c.fill(walked);
  c.globalAlpha = 0.22 * line;
  c.fill(ahead);
  c.globalAlpha = line;
  c.lineWidth = 1.5;
  c.strokeStyle = accent;
  c.beginPath();
  c.arc(ring - shift, base, 8 * unit, 0, TAU);
  c.stroke();
}
function badge(
  c: Brush,
  t: number,
  x: number,
  base: number,
  h: number,
  age: number,
) {
  const voice = new Path2D(),
    accent = cssVar("--accent");
  const reach = 190 * unit,
    pitch = 7 * unit,
    tall = Math.min(h * 0.34, 74 * unit),
    open = easeOut(span(age, 0.2, 1));
  for (let i = -Math.floor(reach / pitch); i * pitch <= reach; i++) {
    const near = 1 - Math.abs(i * pitch) / reach,
      talk = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.1 + i * 0.16)),
      n = Math.abs(Math.sin(i * 1.7 + t * 5) * Math.cos(i * 0.63 - t * 3.1));
    const rows = Math.round(
      (tall * near ** 1.4 * talk * (0.15 + n) * open) / (5 * unit),
    );
    for (let q = -rows; q <= rows; q++)
      dot(voice, x + i * pitch, base + q * 5 * unit, 1.7 * unit);
  }
  c.globalAlpha = 0.85;
  c.fillStyle = accent;
  c.fill(voice);
  for (let k = 0; k < 2; k++) {
    const q = (t * 0.7 + k * 0.5) % 1;
    c.globalAlpha = (1 - q) * 0.35 * open;
    c.beginPath();
    c.arc(x, base, (18 + q * 34) * unit, 0, TAU);
    c.stroke();
  }
  c.globalAlpha = 1;
  c.fillStyle = accent;
  disc(c, x, base, 18 * unit * open);
  drawBars(c, t, x, base, open);
}
function drawBars(c: Brush, t: number, x: number, base: number, open: number) {
  c.strokeStyle = "#fff";
  c.lineWidth = 2.4 * unit;
  c.lineCap = "round";
  c.beginPath(); // bars inside the badge
  for (const [bx, bh] of [
    [-6, 3],
    [0, 7],
    [6, 4],
  ] as const) {
    const v = bh * (0.6 + 0.4 * Math.sin(t * 9 + bx)) * unit * open;
    c.moveTo(x + bx * unit, base - v);
    c.lineTo(x + bx * unit, base + v);
  }
  c.stroke();
}
effect(find(".time"), {
  enter() {
    landed = null;
  },
  frame(t, r) {
    if (flat) {
      track.style.transform = "";
      lag.style.transform = "";
      return;
    }
    const p = pinned(r),
      vw = document.documentElement.clientWidth,
      go = span(p, 0.06, 0.9),
      shift = go * vw;
    track.style.transform = `translateX(${-shift}px)`;
    lag.style.transform = `translateX(${(1 - span(go, 0.3, 1)) * 130 * unit}px)`;
    const { c, w, h } = fit(wc),
      top = innerHeight - h,
      base = innerHeight * 0.87 - top,
      ring = vw * 0.35;
    if (r.top > 2) {
      landed = null;
    } else if (landed === null) landed = t;
    const x = lerp(ring, vw * 0.8, go),
      age = landed === null ? 0 : t - landed;
    const line = landed === null ? 0 : span(age, 0.1, 0.7);
    guide(c, shift, w, ring, x, base, line);
    if (landed !== null) badge(c, t, x, base, h, age);
  },
});
