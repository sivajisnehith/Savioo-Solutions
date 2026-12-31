import { cssVar, dot, fit } from "./canvas.ts";
import { effect, reduced, unit } from "./frames.ts";
function average(levels: readonly number[], start: number, end: number) {
  let total = 0,
    count = 0;
  for (let i = Math.floor(start); i < end && i < levels.length; i++) {
    total += levels[i] ?? 0;
    count++;
  }
  return total / Math.max(1, count);
}

export function waveform(
  canvas: HTMLCanvasElement,
  audio: HTMLAudioElement,
  envelope: string,
) {
  const levels = Array.from(envelope, (ch) =>
    Math.max(0, parseInt(ch, 36) / 35 - 0.1),
  );
  let drawn = "";
  effect(canvas, {
    animate: () => !audio.paused,
    frame() {
      const now = audio.currentTime;
      const key = `${canvas.clientWidth}x${canvas.clientHeight}:${now}:${audio.paused}`;
      if (key === drawn) return;
      drawn = key;
      const { c, w, h } = fit(canvas);
      const pitch = 6.4 * unit,
        cols = Math.floor(w / pitch),
        per = levels.length / cols;
      const head = (now * 20) / per;
      const done = new Path2D(),
        rest = new Path2D();
      const spoken =
        reduced || audio.paused ? 0 : (levels[Math.floor(now * 20)] ?? 0);
      for (let x = 0; x < cols; x++) {
        const near = Math.max(0, 1 - Math.abs(x - head) / 5);
        const level =
          average(levels, x * per, (x + 1) * per) * 1.25 + near * spoken * 0.6;
        const rows = Math.round(Math.min(1, level) * (h / 2 / pitch - 1));
        for (let y = -rows; y <= rows; y++) {
          dot(
            x < head ? done : rest,
            x * pitch + pitch / 2,
            h / 2 + y * pitch,
            2 * unit,
          );
        }
      }
      c.fillStyle = cssVar("--dot");
      c.globalAlpha = 0.38;
      c.fill(rest);
      c.globalAlpha = 1;
      c.fillStyle = cssVar("--accent");
      c.fill(done);
    },
  });
}
