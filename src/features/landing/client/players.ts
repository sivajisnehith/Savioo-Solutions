import { all, find } from "./dom.ts";
import { clockText, recordings } from "../recordings.ts";
import { redraw } from "../motion/frames.ts";
import { heroWave } from "../motion/hero-wave.ts";
import { heroSample } from "../wave.ts";
import { heroVoice } from "./hero-voice.ts";
import { stopOffScreen } from "./stop-off-screen.ts";
import { addVoice } from "./voice-demo.ts";

const errors = all(".audio-error");
const report = (message: string) =>
  errors.forEach((error) => (error.textContent = message));
let current: HTMLAudioElement | undefined;

async function toggle(audio: HTMLAudioElement, name: string) {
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
    report(message);
    current = undefined;
  }
}

function setPlayback(button: HTMLElement, playing: boolean) {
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
  const audio = document.querySelector<HTMLAudioElement>(
    'audio[src$="/' + file + '"]',
  );
  if (!audio) return;
  const duration = loud.length / 20;
  const sampleTime = document.querySelector(
    '.hero-sample[data-play="' + file + '"] small',
  );
  const paint = () => {
    const playing = !audio.paused;
    for (const button of buttons) setPlayback(button, playing);
    redraw();
  };
  const show = () => {
    const at = audio.currentTime;
    if (sampleTime) sampleTime.textContent = clockText(at || duration);
    redraw();
  };
  buttons.forEach((button) =>
    button.addEventListener("click", () => {
      if (audio.paused) stopOffScreen(button, audio);
      return toggle(audio, name);
    }),
  );
  audio.addEventListener("play", paint);
  audio.addEventListener("pause", paint);
  audio.addEventListener("timeupdate", show);
  audio.addEventListener("ended", () => {
    audio.currentTime = 0;
    show();
    paint();
  });
  show();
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
