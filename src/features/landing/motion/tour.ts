import { all, find, canvasFor, item } from "../client/dom.ts";
import { disc, textDots, fit } from "./canvas.ts";
import { unit, reduced, effect, redraw } from "./frames.ts";
import { gradAt, span, easeOut, TAU, rng } from "./math.ts";
for (const link of all(".next-link")) {
  const canvas = canvasFor("canvas", link),
    title = find("h2", link),
    rand = rng(11);
  let dots: {
      x: number;
      y: number;
      dx: number;
      dy: number;
      d: number;
      r: number;
      col: string;
    }[] = [],
    began: number | null = null,
    builtFor = 0;
  const on = () => {
    if (reduced) return;
    link.classList.add("on");
    began = performance.now();
    redraw();
  };
  const off = () => {
    link.classList.remove("on");
    began = null;
  };
  link.addEventListener("pointerenter", on);
  link.addEventListener("pointerleave", off);
  link.addEventListener("focus", () => link.matches(":focus-visible") && on());
  link.addEventListener("blur", off);
  effect(link, {
    enter: off,
    animate: () => began !== null && performance.now() - began < 1500,
    frame() {
      if (began === null) return;
      const t = (performance.now() - began) / 1000,
        { c } = fit(canvas),
        size = parseFloat(getComputedStyle(title).fontSize);
      if (builtFor !== size) {
        builtFor = size;
        const step = size / 14.5,
          { pts, width } = textDots(title.textContent, size, 700, step),
          b = title.offsetTop + title.offsetHeight / 2 + size * 0.35;
        dots = pts.map((p) => {
          const a = rand() * TAU,
            m = (25 + rand() * 65) * unit;
          return {
            x: 94 * unit + title.offsetLeft + p.x,
            y: 62.6 * unit + b + p.y,
            dx: Math.cos(a) * m,
            dy: Math.sin(a) * m * 0.6,
            d: rand() * 0.25,
            r: step * 0.34,
            col: gradAt(p.x / width),
          };
        });
      }
      for (const p of dots) {
        const k = Math.sin(
          Math.PI * easeOut(span(t, 0.08 + p.d * 0.5, 1.15 + p.d)),
        );
        c.globalAlpha = 1 - k * 0.55;
        c.fillStyle = p.col;
        disc(c, p.x + p.dx * k, p.y + p.dy * k, p.r * (1 - k * 0.5));
      }
      c.globalAlpha = 1;
    },
  });
}

const cards = all(".stack article"),
  dims = all(".stack .dim"),
  last: number[] = [];
effect(find(".stack"), {
  animate: () => false,
  frame() {
    const styles = cards.map((card) => getComputedStyle(card));
    if (item(styles, 0).position !== "sticky") {
      last.length = 0;
      cards.forEach((card) => {
        card.style.transform = "";
        card.classList.add("in");
      });
      dims.forEach((dim) => (dim.style.opacity = "0"));
      return;
    }
    const tops = cards.map((card) => card.getBoundingClientRect().top),
      rests = styles.map(({ top }) => parseFloat(top));
    cards.forEach((card, i) => {
      let depth = 0;
      for (let j = i + 1; j < cards.length; j++)
        depth += span(item(tops, j), innerHeight * 0.9, item(rests, j));
      if (depth !== last[i]) {
        last[i] = depth;
        card.style.transform = depth ? `scale(${1 - depth * 0.013})` : "";
        item(dims, i).style.opacity = String(depth * 0.045);
      }
      if (item(tops, i) < innerHeight * 0.85) card.classList.add("in");
    });
  },
});
