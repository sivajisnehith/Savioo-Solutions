import { all, find, item } from "../client/dom.ts";

import { flat, effect } from "./frames.ts";
import { clamp, lerp, span, ease } from "./math.ts";
const sec = find(".robot"),
  robot = find("svg", sec),
  stars = find("#stars"),
  title = find("#goals"),
  chars = all(".ch", title),
  sparks = all(".spark", sec);
effect(sec, {
  frame(t, r) {
    if (flat) {
      robot.style.opacity = "";
      chars.forEach((c) => {
        c.style.opacity = "1";
        c.style.filter = "";
      });
      return;
    }
    const st = stars.getBoundingClientRect(),
      tb = title.getBoundingClientRect(),
      first = item(chars, 0).getBoundingClientRect(),
      last = item(chars, -1).getBoundingClientRect();
    const lift = span(st.top, innerHeight * 0.62, innerHeight * 0.46),
      write = span(st.top, innerHeight * 0.46, innerHeight * 0.14);
    const glow = span(st.top, innerHeight * 0.74, innerHeight * 0.62);
    stars.style.fill =
      glow > 0.05 ? `color-mix(in srgb,#ffb24d ${glow * 100}%,#fdebc9)` : "";
    stars.style.filter =
      glow > 0.05 ? `drop-shadow(0 0 ${glow * 9}px #ff9d2e)` : "";
    robot.style.opacity = String(
      1 - span(st.top, innerHeight * 0.2, innerHeight * 0.02),
    );
    const mid = tb.top + tb.height / 2,
      sx = st.left + st.width / 2,
      sy = st.top + st.height / 2;
    const k = ease(lift),
      hx =
        write > 0
          ? lerp(first.left, last.right, write)
          : lerp(sx, first.left, k) + Math.sin(k * Math.PI) * -60,
      hy = write > 0 ? mid : lerp(sy, mid, k);
    sparks.forEach((s, i) => {
      s.style.opacity = String(lift > 0 && write < 1 ? 0.95 - i * 0.35 : 0);
      s.style.transform = `translate(${hx - r.left - i * 20 + Math.sin(t * 5 + i * 2) * 5}px,${hy - r.top + (i ? 22 : 0) + Math.cos(t * 6 + i) * 6}px) scale(${1 - i * 0.45})`;
    });
    chars.forEach((c, i) => {
      const q = write * (chars.length + 2) - i,
        hot = q > 0 ? 1 - span(q, 0.4, 2) : 0;
      c.style.opacity = String(write >= 1 ? 1 : clamp(q));
      c.style.filter =
        write < 1
          ? `grayscale(1) sepia(${hot}) saturate(${1 + hot * 7}) brightness(${0.6 + hot * 0.9})`
          : "";
    });
  },
});
