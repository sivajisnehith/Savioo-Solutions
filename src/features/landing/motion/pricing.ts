import { all, find, item } from "../client/dom.ts";

import { unit, flat, reduced, effect } from "./frames.ts";
import { lerp, span, easeOut, ease, pinned } from "./math.ts";
import { clockText } from "../recordings.ts";
const hero = find(".pricing-hero"),
  title = find("h2", hero),
  words = all(".w", hero),
  balls = all(".ball", hero);
let began: number | undefined; // the balls wait until the title is on screen
effect(hero, {
  enter() {
    began = undefined;
  },
  frame(now, r) {
    if (began === undefined && !reduced && r.top > innerHeight * 0.6) return;
    began ??= reduced ? 0 : now;
    const t = now - began;
    const box = hero.getBoundingClientRect(),
      cx = r.width / 2,
      cy = r.height * 0.54;
    balls.forEach((b, i) => {
      const w = item(words, i).getBoundingClientRect(),
        k = ease(span(t, 3 + i * 0.1, 3.6 + i * 0.1)),
        burst = span(t, 3.5 + i * 0.16, 3.85 + i * 0.16);
      const hop =
        Math.sin(t * 6.5 - i * 0.8) * 24 * unit * span(t, 0.5, 0.9) * (1 - k);
      const x = lerp(
          cx + (i - 1) * 72 * unit,
          w.left - box.left + w.width / 2,
          k,
        ),
        y = lerp(cy, w.top - box.top + w.height / 2, k) + hop;
      b.style.opacity = String(t < 0.15 * i ? 0 : 1 - burst);
      b.style.filter = burst ? `blur(${burst * 12}px)` : "";
      b.style.transform = `translate(${x - 22 * unit}px,${y - 22 * unit}px) scale(${easeOut(span(t, 0.15 * i, 0.15 * i + 0.35)) * (1 + burst * 2)})`;
      const s = span(t, 3.6 + i * 0.16, 4.1 + i * 0.16);
      item(words, i).style.opacity = String(s);
      item(words, i).style.filter = s < 1 ? `blur(${(1 - s) * 16}px)` : "";
    });
    title.style.opacity = String(
      1 - span(-r.top, innerHeight * 0.04, innerHeight * 0.46),
    );
  },
});
const LINE = 4.5,
  CALL = 70; // rem per line of speech; seconds in the example call
const phone = find(".phone"),
  feed = find("#feed"),
  timer = find("#timer");
const lines = all("p", feed);
// Where each record comes to rest, in rem from the middle of the phone, and the part of the scroll it moves in.
const REST = [
  { x: -25.5, y: -9.6, turn: -2, on: [0.3, 0.56] },
  { x: 25.5, y: -9.6, turn: 1.6, on: [0.38, 0.64] },
  { x: -25.5, y: 9.6, turn: 1.4, on: [0.46, 0.72] },
  { x: 25.5, y: 9.6, turn: -1.8, on: [0.54, 0.8] },
] as const;
const sheets = all(".call-demo .sheet").map((el, i) => ({
  el,
  at: 0,
  ...item(REST, i),
}));
let shown = "",
  active = -1,
  last = 0;
effect(find(".call-demo"), {
  enter() {
    last = 0;
    for (const s of sheets) s.at = 0;
  },
  frame(t, r) {
    const p = flat ? 0 : pinned(r),
      over = p > 0.24,
      beat = t / 2.1,
      step = Math.floor(beat),
      now = (step % (lines.length / 2)) + 2;
    const label = over
      ? `Call ended · ${clockText(CALL)}`
      : clockText(t % CALL);
    if (label !== shown) {
      shown = label;
      timer.textContent = label;
      phone.classList.toggle("ended", over);
    }
    if (now !== active) {
      active = now;
      lines.forEach((l, i) =>
        l.classList.toggle(
          "now",
          i % (lines.length / 2) === now % (lines.length / 2),
        ),
      );
    }
    if (!over)
      feed.style.transform = `translateY(${-(now - 1 - (1 - ease(span(beat - step, 0, 0.32)))) * LINE - 0.2}rem)`;
    if (flat) return;
    const follow = 1 - Math.exp(-Math.min(0.05, Math.max(0, t - last)) * 8);
    last = t; // same glide at any screen refresh rate
    for (const s of sheets) {
      s.at += (ease(span(p, s.on[0], s.on[1])) - s.at) * follow; // trails the scroll, so uneven scrolling still moves softly
      const e = s.at,
        float = Math.sin(t * 0.8 + s.x + s.y) * 0.2 * e;
      s.el.style.opacity = String(e > 0.002 ? 1 : 0); // starts fully hidden behind the phone
      s.el.style.transform = `translate3d(${s.x * e}rem,${s.y * e + float}rem,0) rotate(${s.turn * e}deg) scale(${lerp(0.92, 1, e)})`;
    }
  },
});
