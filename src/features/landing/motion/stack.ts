import { all, item } from "../client/dom.ts";
import { effect } from "./frames.ts";
import { span } from "./math.ts";

/** Each card shrinks and darkens a little for every card that slides over it. */
function stack(root: HTMLElement) {
  const dims = all(".dim", root);
  const cards = dims.map((dim) => dim.parentElement ?? root);
  const last: number[] = [];

  function flatten() {
    last.length = 0;
    for (const card of cards) card.style.transform = "";
    for (const dim of dims) dim.style.opacity = "0";
  }
  function frame() {
    const styles = cards.map((card) => getComputedStyle(card));
    if (item(styles, 0).position !== "sticky") {
      flatten();
      return;
    }
    const tops = cards.map((card) => card.getBoundingClientRect().top);
    const rests = styles.map(({ top }) => parseFloat(top));
    cards.forEach((card, i) => {
      let depth = 0;
      for (let j = i + 1; j < cards.length; j++)
        depth += span(item(tops, j), innerHeight * 0.9, item(rests, j));
      if (depth === last[i]) return;
      last[i] = depth;
      card.style.transform = depth ? `scale(${1 - depth * 0.013})` : "";
      item(dims, i).style.opacity = String(depth * 0.045);
    });
  }
  effect(root, { animate: () => false, frame });
}
all("[data-stack]").forEach(stack);
