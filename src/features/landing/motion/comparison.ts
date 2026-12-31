import { all, find } from "../client/dom.ts";

import { unit, flat, reduced, effect } from "./frames.ts";
import { clamp, lerp, span, easeOut, ease, pinned } from "./math.ts";
const L = find("#sameL"),
  R = find("#sameR"),
  duo = find(".duo"),
  a = find(".duo article:first-child"),
  b = find(".duo article:last-child"),
  flow = find(".flow"),
  rule = find(".same .rule");
const paths = all("path", flow);
effect(find(".same"), {
  animate: () => false,
  frame(_t, r) {
    if (flat) {
      a.classList.add("in");
      b.classList.add("in");
      return;
    }
    const p = pinned(r),
      draw = span(r.top, innerHeight * 0.55, 0),
      k = ease(span(p, 0.14, 0.42)),
      lw = L.offsetWidth,
      rw = R.offsetWidth,
      gap = innerWidth * 0.013;
    const scale = lerp(1, 0.46, k),
      y = lerp(
        0,
        duo.offsetTop - duo.offsetHeight / 2 - 76 * unit - innerHeight / 2,
        k,
      ),
      half = (lw + rw + gap) / 2; // read before the transforms below are written
    const colW = Math.min(1120 * unit, innerWidth - 48) / 4 + 5 * unit;
    const lx = lerp(-half + lw / 2, -colW, k),
      rx = lerp(half - rw / 2, colW, k);
    L.style.transform = `translate(-50%,-50%) translate(${lx}px,${y}px) scale(${scale})`;
    R.style.transform = `translate(-50%,-50%) translate(${rx}px,${y}px) scale(${scale})`;
    flow.style.opacity = String(0.42 * (1 - span(p, 0.1, 0.24)));
    rule.style.opacity = String(1 - span(p, 0.4, 0.6));
    paths.forEach((q, i) => {
      q.style.strokeDashoffset = String(1 - clamp(draw * 1.4 - i * 0.04));
    });
    (
      [
        [a, 0.34, 0.6],
        [b, 0.48, 0.78],
      ] as const
    ).forEach(([el, s, e]) => {
      const q = easeOut(span(p, s, e));
      el.style.transform = `translateY(${(1 - q) * 75}svh)`;
      el.style.opacity = String(clamp(q * 1.6));
      el.classList.toggle("in", q > 0.9);
    });
  },
});
const box = find(".ask"),
  q = find(".ask .q"),
  text = "Call my new enquiries.";
let from: number | null = null,
  shown = -1;
function updateText(n: number) {
  if (n === shown) return;
  shown = n;
  q.className = n ? "q caret" : "q ph";
  q.textContent = n ? text.slice(0, n) : "What should your agent do?";
}
effect(box, {
  enter() {
    from = null;
  },
  frame(t, r) {
    if (r.top > innerHeight * 0.45 || r.bottom < 0) {
      if (!reduced) from = null;
    } else from ??= reduced ? 0 : t;
    const e = from === null ? 0 : t - from,
      n = from === null ? 0 : clamp(Math.floor((e - 0.5) * 9), 0, text.length);
    updateText(n);
    box.style.setProperty("--z", flat ? "0" : ease(span(e, 0.8, 4)).toFixed(4));
  },
});
