import { effect, reduced } from "../motion/frames.ts";
import { clockText, type recordings } from "../recordings.ts";
import { all, find } from "./dom.ts";
import { spokenWords } from "./spoken-words.ts";

type File = (typeof recordings)[number]["file"];
interface Voice {
  readonly audio: HTMLAudioElement;
  readonly duration: number;
  readonly pick: HTMLElement;
  readonly thread: HTMLElement;
  readonly words: ReturnType<typeof spokenWords>;
}
interface Demo {
  readonly root: HTMLElement;
  active?: Voice;
}
const small = matchMedia("(max-width: 899px)");
const RESTING_TURNS = 4; // shown before anything plays

function follow({ root, active }: Demo) {
  if (!active) return;
  const { audio, duration, pick, words } = active;
  const at = audio.currentTime;
  if (audio.paused && at === 0) words.showTurns(RESTING_TURNS);
  else words.showAt(at);
  root.classList.toggle("speaking", !audio.paused);
  find(".call-timer", root).textContent = clockText(at);
  pick.style.setProperty("--played", String(at / duration));
}

function select(demo: Demo, voice: Voice) {
  const { root } = demo;
  if (voice !== demo.active) {
    demo.active = voice;
    find(".call-header strong", root).textContent =
      voice.pick.dataset.voice ?? "";
    for (const pick of all(".voice-pick", root))
      pick.setAttribute("aria-current", String(pick === voice.pick));
    for (const thread of all(".voice-thread", root))
      thread.hidden = thread !== voice.thread;
  }
  follow(demo);
}

// The home page and the Voices page each have a phone. Both follow the same recordings.
const demos = all(".voice-demo").map((root): Demo => {
  const demo: Demo = { root };
  effect(root, {
    animate: () => demo.active?.audio.paused === false,
    frame: () => follow(demo),
  });
  return demo;
});

function connect(
  demo: Demo,
  file: File,
  audio: HTMLAudioElement,
  duration: number,
) {
  const { root } = demo;
  const pick = find(`.voice-pick[data-play="${file}"]`, root);
  const thread = find(
    `.voice-thread[data-script="${pick.dataset.script ?? ""}"]`,
    root,
  );
  const words = spokenWords(thread, file);
  const voice = { audio, duration, pick, thread, words };
  audio.addEventListener("play", () => select(demo, voice));
  for (const event of ["pause", "timeupdate", "seeked"])
    audio.addEventListener(event, () => demo.active === voice && follow(demo));
  // On small screens the voices sit above the phone, so make room for both.
  pick.addEventListener("click", () => {
    if (audio.paused || !small.matches) return;
    find(".voice-picks", root).scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
    });
  });
  if (!demo.active) select(demo, voice);
}

export function addVoice(
  file: File,
  audio: HTMLAudioElement,
  duration: number,
) {
  for (const demo of demos) connect(demo, file, audio, duration);
}
