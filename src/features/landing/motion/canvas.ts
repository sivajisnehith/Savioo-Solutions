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

/** Turn text into a grid of dot positions, relative to the text's left edge and baseline. */
export function textDots(
  text: string,
  size: number,
  weight: number,
  step: number,
  family = getComputedStyle(document.body).fontFamily,
) {
  const cv = document.createElement("canvas"),
    c = context(cv, true);
  const font = `${weight} ${size}px ${family}`;
  c.font = font;
  c.letterSpacing = `${-size * 0.025}px`;
  const width = c.measureText(text).width;
  cv.width = Math.ceil(width + step);
  cv.height = Math.ceil(size * 1.4);
  c.font = font;
  c.letterSpacing = `${-size * 0.025}px`;
  c.fillText(text, 0, size);
  const data = c.getImageData(0, 0, cv.width, cv.height).data,
    pts = [];
  for (let y = step / 2; y < cv.height; y += step)
    for (let x = step / 2; x < cv.width; x += step)
      if ((data[((y | 0) * cv.width + (x | 0)) * 4 + 3] ?? 0) > 120)
        pts.push({ x, y: y - size });
  return { pts, width };
}
