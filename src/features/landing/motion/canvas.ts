import { TAU } from "./math.ts";
export type Brush = CanvasRenderingContext2D;
export const cssVar = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();
function context(canvas: HTMLCanvasElement, willReadFrequently = false) {
  const brush = canvas.getContext("2d", { willReadFrequently });
  if (!brush) throw new Error("Canvas drawing unavailable");
  return brush;
}
interface CanvasBox {
  readonly c: Brush;
  readonly w: number;
  readonly h: number;
  readonly dpr: number;
}
const boxes = new WeakMap<HTMLCanvasElement, CanvasBox>();
/** Match a canvas' backing store to its CSS box; returns a cleared, scaled context. Sizes are cached to avoid forced layout. */
export function fit(canvas: HTMLCanvasElement) {
  let box = boxes.get(canvas);
  if (
    !box ||
    box.w !== canvas.clientWidth ||
    box.h !== canvas.clientHeight ||
    box.dpr !== Math.min(devicePixelRatio || 1, 2)
  ) {
    const dpr = Math.min(devicePixelRatio || 1, 2),
      w = canvas.clientWidth,
      h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    boxes.set(canvas, (box = { c: context(canvas), w, h, dpr }));
  }
  box.c.setTransform(box.dpr, 0, 0, box.dpr, 0, 0);
  box.c.clearRect(0, 0, box.w, box.h);
  return box;
}
export function disc(c: Brush, x: number, y: number, r: number) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}
/** Add a disc to the current path, so many of one colour are painted by a single fill(). */
export function dot(c: Path2D | Brush, x: number, y: number, r: number) {
  c.moveTo(x + r, y);
  c.arc(x, y, r, 0, TAU);
}
