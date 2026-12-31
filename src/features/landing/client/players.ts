import { all, find, canvasFor } from "./dom.ts";
import { clockText, recordings } from "../recordings.ts";
import { redraw } from "../motion/frames.ts";
import { heroWave } from "../motion/hero-wave.ts";
import { waveform } from "../motion/waveform.ts";
import { heroSample } from "../wave.ts";
import { heroVoice } from "./hero-voice.ts";
import { addVoice } from "./voice-demo.ts";

const note = find("#audio-note");
const hint = note.textContent;
const errors = all(".audio-error");
const report = (message: string) =>
  errors.forEach((error) => (error.textContent = message));
let current: HTMLAudioElement | undefined;

async function toggle(audio: HTMLAudioElement, name: string) {
  note.textContent = hint;
  report("");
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
    const message =
      name + "’s recording could not be played. Please try again.";
    note.textContent = message;
    report(message);
    current = undefined;
  }
}

function setPlayback(button: HTMLElement, playing: boolean, name: string) {
  if (button.classList.contains("play")) {
    button.setAttribute("aria-label", (playing ? "Pause " : "Play ") + name);
    return;
  }
  button.toggleAttribute("data-playing", playing);
  if (button.classList.contains("voice-pick")) {
    find(".sr", button).textContent = playing ? "Pause " : "Play ";
    return;
  }
  find("span", button).textContent = playing
    ? "Pause Telugu sample"
    : "Hear a Telugu sample";
}

function prepare({ name, file, loud }: (typeof recordings)[number]) {
  const buttons = all('[data-play="' + file + '"]');
  const card = find('.voice:has([data-play="' + file + '"])');
  const input = card.querySelector("input");
  const audio = card.querySelector("audio");
  if (!audio || !input) return;
  const duration = loud.length / 20;
  const time = find("small", card);
  const sampleTime = document.querySelector(
    '.hero-sample[data-play="' + file + '"] small',
  );
  const paint = () => {
    const playing = !audio.paused;
    card.classList.toggle("playing", playing);
    for (const button of buttons) setPlayback(button, playing, name);
    redraw();
  };
  const show = () => {
    const at = audio.currentTime;
    if (sampleTime) sampleTime.textContent = clockText(at || duration);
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
  if (file === heroSample.file) {
    heroWave(audio);
    heroVoice(file, audio);
  }
  addVoice(file, audio, duration);
}

export function enablePlayers() {
  recordings.forEach(prepare);
  const pause = () => current?.pause();
  addEventListener("hashchange", pause);
  addEventListener("pagehide", pause);
  return pause;
}
