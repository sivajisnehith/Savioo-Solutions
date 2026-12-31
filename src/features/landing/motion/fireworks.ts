import { find, canvasFor } from "../client/dom.ts";
import { disc, dot, textDots, fit, type Brush } from "./canvas.ts";
import { unit, reduced, effect, redraw } from "./frames.ts";
import { lerp, span, easeOut, ease, TAU, rng } from "./math.ts";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  d: number;
  r: number;
}
const canvas = canvasFor("#fireworks"),
  copy = find(".hero-copy"),
  rand = rng(7);
let dots: Particle[] = [],
  key = "",
  start = 0,
  entered = 0,
  settled = "",
  mouse = { x: -999, y: -999 };
function layout(w: number, h: number) {
  const k = `${w}x${h}@${unit}`;
  if (k === key) return;
  key = k;
  const size = Math.min(w * (w < 600 ? 0.235 : 0.15), 235 * unit),
    step = (size * 0.7) / 14;
  const { pts, width } = textDots("Savioo.", size, 700, step);
  const ox = (w - width) / 2,
    oy = h * 0.43;
  dots = pts.map((p) => {
    const a = rand() * TAU,
      f = Math.sqrt(rand());
    return {
      x: ox + p.x,
      y: oy + p.y,
      vx: Math.cos(a) * f * w * 0.46,
      vy: Math.sin(a) * f * h * 0.5,
      d: rand() * 0.5,
      r: step * 0.42,
    };
  });
}
const at = (p: Particle, t: number, cx: number, cy: number) => {
  const b = easeOut(span(t, 0.5, 1.7)),
    g = Math.max(0, t - 0.5) ** 2 * 14,
    k = ease(span(t, 1.35 + p.d, 2.7 + p.d));
  return [
    lerp(cx + p.vx * b, p.x, k),
    lerp(cy + p.vy * b + g, p.y, k),
    k,
  ] as const;
};
function paint(c: Brush, t: number, cx: number, cy: number) {
  if (t < 0.8) {
    const r = 50 * unit * Math.sin(span(t, 0, 0.8) * Math.PI),
      g = c.createRadialGradient(cx, cy, 0, cx, cy, r + 0.1);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.5, "rgba(255,255,255,.7)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    disc(c, cx, cy, r + 0.1);
  }
  if (t < 0.5) return;
  c.fillStyle = "#fffaf4";
  c.strokeStyle = "rgba(225,232,255,.6)";
  c.lineWidth = 1;
  const trails = new Path2D();
  c.beginPath();
  for (const p of dots) {
    const [px0, py0, k] = at(p, t, cx, cy);
    let x = px0,
      y = py0;
    if (k < 0.98) {
      const [px, py] = at(p, t - lerp(0.3, 0.035, span(t, 0.5, 1.3)), cx, cy);
      trails.moveTo(px, py);
      trails.lineTo(x, y);
    }
    const dx = x - mouse.x,
      dy = y - mouse.y,
      d = Math.hypot(dx, dy);
    if (k > 0.9 && d < 60 && d > 0) {
      const f = ((60 - d) * 0.22) / d;
      x += dx * f;
      y += dy * f;
    }
    dot(c, x, y, lerp(1.3, p.r, k));
  }
  c.fill();
  c.stroke(trails);
}
canvas.addEventListener("pointermove", (e) => {
  if (reduced) return;
  redraw();
  mouse = { x: e.offsetX, y: e.offsetY };
});
canvas.addEventListener("pointerleave", () => {
  redraw();
  mouse = { x: -999, y: -999 };
});
canvas.addEventListener("click", () => {
  if (!reduced) {
    start = (performance.now() - entered) / 1000;
    settled = "";
    redraw();
  }
});
effect(canvas, {
  animate: () => performance.now() - entered - start * 1000 < 3650,
  enter() {
    start = 0;
    entered = performance.now();
    settled = "";
    copy.classList.remove("in");
  },
  frame(time) {
    const dimensions = `${canvas.clientWidth}x${canvas.clientHeight}@${unit}:${devicePixelRatio}`;
    const calm = reduced || (time - start > 3.6 && mouse.x < 0);
    if (calm && settled === dimensions) return;
    settled = calm ? dimensions : "";
    const t = reduced ? 60 : time - start,
      { c, w, h } = fit(canvas),
      cx = w / 2,
      cy = h * 0.37;
    layout(w, h);
    copy.classList.toggle("in", t > 3);
    paint(c, t, cx, cy);
  },
});
