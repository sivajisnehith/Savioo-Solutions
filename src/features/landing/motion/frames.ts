import { find } from "../client/dom.ts";
import { clamp } from "./math.ts";

interface Scene {
  readonly enter?: () => void;
  readonly frame: (seconds: number, rect: DOMRect) => void;
  readonly animate?: () => boolean;
}
const scenes = new Map<HTMLElement, Scene>();
export function effect(element: HTMLElement, scene: Scene) {
  scenes.set(element, scene);
}
const root = document.documentElement;
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const small = matchMedia("(max-width: 899px), (max-height: 539px)");
export let reduced = motion.matches;
export let flat = small.matches || reduced;
export let unit = 1;
let start = 0;
let frameId = 0;
let visible: readonly [HTMLElement, Scene][] = [];
let moved = 0;
let paintAll = false;
const progress = find(".bar");

export function redraw() {
  if (!frameId) frameId = requestAnimationFrame(tick);
}
function tick(now: number) {
  frameId = 0;
  const t = reduced ? 60 : (now - start) / 1000;
  const max = root.scrollHeight - innerHeight;
  progress.style.transform =
    "scaleX(" + (max > 0 ? clamp(scrollY / max) : 0) + ")";
  const live = visible
    .map(([element, scene]) => ({
      scene,
      rect: element.getBoundingClientRect(),
    }))
    .filter(
      ({ rect }) =>
        paintAll || (rect.bottom > -60 && rect.top < innerHeight + 60),
    );
  paintAll = false;
  root.classList.toggle("gliding", now - moved < 160);
  for (const { scene, rect } of live) scene.frame(t, rect);
  if (
    now - moved < 160 ||
    (!reduced && live.some(({ scene }) => scene.animate?.() ?? true))
  )
    redraw();
}
export function enterView(view: HTMLElement) {
  visible = [...scenes].filter(([element]) => view.contains(element));
  start = performance.now();
  paintAll = reduced;
  for (const [, scene] of visible) scene.enter?.();
  redraw();
}
export function watchViewport(resize: () => void) {
  function measure() {
    reduced = motion.matches;
    flat = reduced || small.matches;
    paintAll = reduced;
    root.classList.toggle("flat", flat);
    unit = parseFloat(getComputedStyle(root).fontSize) / 16;
    resize();
    redraw();
  }
  addEventListener(
    "scroll",
    () => {
      moved = performance.now();
      redraw();
    },
    { passive: true },
  );
  // Mobile viewport units can settle after the window resize event.
  // Recompute the canvas scale from the final CSS layout, once per resize.
  let pending = 0;
  const scheduleMeasure = () => {
    clearTimeout(pending);
    pending = window.setTimeout(measure, 100);
  };
  addEventListener("resize", scheduleMeasure);
  const observer = new ResizeObserver(scheduleMeasure);
  observer.observe(root);
  observer.observe(find(".hero"));
  motion.addEventListener("change", measure);
  measure();
}
