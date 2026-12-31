import { all, find, canvasFor, item } from "../client/dom.ts";
import { disc, fit, type Brush } from "./canvas.ts";
import { unit, flat, effect } from "./frames.ts";
import { clamp, lerp, span, easeOut, ease, TAU, rng } from "./math.ts";
const canvas = canvasFor("#orbit"),
  h1 = find(".voices-hero h1"),
  fall = find(".fall"),
  chars = all(".voices-hero .ch");
const letter = item(chars, 2);
const rand = rng(23),
  cols = ["#3d52d5", "#7fa6dc", "#2f98a4", "#cb3d70", "#dc8fae", "#7a50c8"];
const dashes = Array.from({ length: 88 }, () => ({
  a: rand() * TAU,
  r: 0.24 + rand() * 0.76,
  l: 16 + rand() * 24,
  w: 4 + rand() * 4,
  v: 0.25 + rand() * 0.55,
  col: item(cols, (rand() * 6) | 0),
  d: rand() * 0.25,
}));
const drift = [
  [-0.22, -0.05, -9],
  [-0.06, 0.14, 6],
  [0, 0.1, 5],
  [0.08, -0.12, 6],
  [0.14, 0.3, -9],
  [0.4, 0.08, 12],
] as const;
const fontPx = () => Math.min(144.8 * unit, innerWidth * 0.2); // mirrors the h1 font-size
const iDot = () => {
  // home of the ball, in viewport pixels, ignoring the letter's own transform
  const el = letter,
    b = h1.getBoundingClientRect(),
    fs = fontPx();
  return {
    x: b.left + el.offsetLeft - h1.offsetLeft + el.offsetWidth / 2,
    y: b.top + fs * 0.19,
    d: fs * 0.165,
  };
};
function drawOrbit(c: Brush, t: number, cx: number, cy: number, R: number) {
  if (t < 3.1) {
    const fade = 1 - span(t, 2.4, 2.9),
      out = easeOut(span(t, 0.15, 1.1)),
      turn = ease(span(t, 0.8, 1.5)),
      grow = 1 + turn * 1.6;
    c.lineCap = "round";
    c.globalAlpha = fade;
    for (const d of dashes) {
      const k = clamp(out * 1.2 - d.d),
        rad = 24 + (d.r * R - 24) * k,
        a = d.a + turn * d.v * (t - 0.8) * 1.6,
        L = d.l * unit * grow * k;
      c.strokeStyle = d.col;
      c.lineWidth = d.w * unit * (1 - turn * 0.35);
      c.beginPath();
      for (let s = -0.5; s <= 0.5; s += 0.125) {
        const q = rad + s * L * (1 - turn),
          b = a + (s * L * turn) / rad;
        c.lineTo(cx + Math.cos(b) * q, cy + Math.sin(b) * q);
      }
      c.stroke();
    }
    c.globalAlpha = 1;
    c.fillStyle = "#7a50c8";
    disc(
      c,
      cx,
      cy,
      40 * unit * easeOut(span(t, 0, 0.3)) * (1 - ease(span(t, 1.85, 2.15))),
    );
  }
}
function scatter(p: number, t: number) {
  const s = easeOut(clamp(p * 1.7)),
    fs = fontPx();
  chars.forEach((el, i) => {
    const [x, y, rot] = item(drift, i);
    el.style.transform = p
      ? `translate(${x * s * fs}px,${y * s * fs * 1.3}px) rotate(${rot * s}deg)`
      : "";
    el.style.filter = p > 0.1 ? `blur(${(p - 0.1) * 9}px)` : "";
  });
  h1.style.opacity = String(t > 2.75 && p ? 1 - span(p, 0.12, 0.62) : "");
}
function travel(
  p: number,
  t: number,
  r: DOMRect,
  cx: number,
  cy: number,
  R: number,
) {
  const home = iDot(),
    ground = { x: innerWidth * 0.35, y: innerHeight * 0.87 };
  let x,
    y,
    size,
    op = 1;
  if (t < 2.9) {
    const k = ease(span(t, 2.3, 2.9)),
      a = -2.4 + t * 2.2;
    x = lerp(cx + Math.cos(a) * R * 0.36, home.x, k);
    y = lerp(cy + r.top + Math.sin(a) * R * 0.36, home.y, k);
    size = lerp(38 * unit, home.d, k);
    op = span(t, 2, 2.2);
  } else {
    const hop = p < 0.01 ? Math.abs(Math.sin(t * 1.6)) ** 8 * home.d * 0.5 : 0;
    const sy = home.y - r.top,
      k = p ** 1.5;
    x = lerp(home.x, ground.x, p);
    y = lerp(sy, ground.y, k) - hop;
    size = lerp(home.d, 14 * unit, span(p, 0.5, 1));
  }
  const hidden = p >= 1;
  fall.style.cssText = `opacity:${hidden ? 0 : op};width:${size}px;height:${size}px;transform:translate(${x - size / 2}px,${y - size / 2}px)`;
}
effect(find(".voices-hero"), {
  enter() {
    h1.classList.remove("in");
    fall.style.opacity = "0";
  },
  frame(t, r) {
    const { c, w, h } = fit(canvas),
      cx = w / 2,
      cy = h * 0.54,
      R = Math.min(w, h) * 0.31;
    h1.classList.toggle("in", t > 2.75);
    drawOrbit(c, t, cx, cy, R);
    const p = flat ? 0 : clamp(-r.top / r.height);
    scatter(p, t);
    const glyph = flat ? "i" : "ı";
    if (letter.textContent !== glyph) letter.textContent = glyph;
    if (!flat) travel(p, t, r, cx, cy, R);
  },
});
