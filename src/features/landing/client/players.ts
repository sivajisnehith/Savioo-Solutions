import { all, find, canvasFor } from "./dom.ts";
import { clockText, recordings } from "../recordings.ts";
import { redraw } from "../motion/frames.ts";
import { waveform } from "../motion/waveform.ts";

const note = find("#audio-note");
const hint = note.textContent;
const error = find(".audio-error");
let current: HTMLAudioElement | undefined;

async function toggle(audio: HTMLAudioElement, name: string) {
  note.textContent = hint;
  error.textContent = "";
  if (!audio.paused) {
    audio.pause();
    return;
  }
  current?.pause();
  current = audio;
  try {
    await audio.play();
  } catch (cause) {
    if (
      current !== audio ||
      (cause instanceof DOMException && cause.name === "AbortError")
    )
      return;
    note.textContent = error.textContent =
      name + "’s recording could not be played. Please try again.";
    current = undefined;
  }
}

function prepare({ name, file, loud }: (typeof recordings)[number]) {
  const buttons = all('[data-play="' + file + '"]');
  const card = find('.voice:has([data-play="' + file + '"])');
  const input = card.querySelector("input");
  const audio = card.querySelector("audio");
  if (!audio || !input) return;
  const duration = loud.length / 20;
  const time = find("small", card);
  const paint = () => {
    const playing = !audio.paused;
    card.classList.toggle("playing", playing);
    for (const button of buttons) {
      if (button.classList.contains("play"))
        button.setAttribute(
          "aria-label",
          (playing ? "Pause " : "Play ") + name,
        );
      else button.textContent = (playing ? "Pause " : "Hear ") + name;
    }
    redraw();
  };
  const show = () => {
    const at = audio.currentTime;
    time.textContent = (at ? clockText(at) + " / " : "") + clockText(duration);
    input.value = String((at / duration) * 100);
    input.setAttribute("aria-valuetext", clockText(at));
    redraw();
  };
  buttons.forEach((button) =>
    button.addEventListener("click", () => toggle(audio, name)),
  );
  audio.addEventListener("play", paint);
  audio.addEventListener("pause", paint);
  audio.addEventListener("timeupdate", show);
  audio.addEventListener("ended", () => {
    audio.currentTime = 0;
    show();
    paint();
  });
  input.addEventListener("input", () => {
    audio.currentTime = (input.valueAsNumber / 100) * duration;
    show();
  });
  show();
  waveform(canvasFor("canvas", card), audio, loud);
}

export function enablePlayers() {
  recordings.forEach(prepare);
  const pause = () => current?.pause();
  addEventListener("hashchange", pause);
  addEventListener("pagehide", pause);
  return pause;
}
