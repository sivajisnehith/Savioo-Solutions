import { captions } from "../captions.ts";
import { all, item } from "./dom.ts";

const shown = new WeakMap<HTMLElement, number>();

/** The first word of each turn, counted through the whole script. */
function openings(turns: readonly HTMLElement[]) {
  let words = 0;
  return turns.map((turn) => {
    const first = words;
    words += all("[lang=te] span", turn).length;
    return first;
  });
}

function showWords(thread: HTMLElement, count: number) {
  if (shown.get(thread) === count) return;
  shown.set(thread, count);
  const turns = all("li", thread);
  const first = openings(turns);
  turns.forEach((turn, index) => (turn.hidden = item(first, index) >= count));
  all("[lang=te] span", thread).forEach((word, index) =>
    word.classList.toggle("said", index < count),
  );
}

/** Show a recording’s script up to the word being spoken. */
export function spokenWords(thread: HTMLElement, file: keyof typeof captions) {
  const starts = captions[file].split(" ").map((tenths) => Number(tenths) / 10);
  return {
    showAt: (seconds: number) =>
      showWords(thread, starts.filter((start) => start <= seconds).length),
    showTurns: (count: number) =>
      showWords(thread, item(openings(all("li", thread)), count)),
  };
}
