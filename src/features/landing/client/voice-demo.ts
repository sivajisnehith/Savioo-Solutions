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
const small = matchMedia("(max-width: 899px)");
const RESTING_TURNS = 4; // shown before anything plays
const demo = find(".voice-demo");
const timer = find(".call-timer", demo);
let active: Voice | undefined;

function follow() {
  if (!active) return;
  const { audio, duration, pick, words } = active;
  const at = audio.currentTime;
  if (audio.paused && at === 0) words.showTurns(RESTING_TURNS);
  else words.showAt(at);
  demo.classList.toggle("speaking", !audio.paused);
  timer.textContent = clockText(at);
  pick.style.setProperty("--played", String(at / duration));
}

function select(voice: Voice) {
  if (voice !== active) {
    active = voice;
    find(".call-header strong", demo).textContent =
      voice.pick.dataset.voice ?? "";
    for (const pick of all(".voice-pick", demo))
      pick.setAttribute("aria-current", String(pick === voice.pick));
    for (const thread of all(".voice-thread", demo))
      thread.hidden = thread !== voice.thread;
  }
  follow();
}

export function addVoice(
  file: File,
  audio: HTMLAudioElement,
  duration: number,
) {
  const pick = find(`.voice-pick[data-play="${file}"]`, demo);
  const thread = find(
    `.voice-thread[data-script="${pick.dataset.script ?? ""}"]`,
    demo,
  );
  const words = spokenWords(thread, file);
  const voice = { audio, duration, pick, thread, words };
  audio.addEventListener("play", () => select(voice));
  for (const event of ["pause", "timeupdate", "seeked"])
    audio.addEventListener(event, () => active === voice && follow());
  // On small screens the voices sit above the phone, so make room for both.
  pick.addEventListener("click", () => {
    if (audio.paused || !small.matches) return;
    find(".voice-picks", demo).scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
    });
  });
  if (!active) select(voice);
}

effect(demo, {
  animate: () => active?.audio.paused === false,
  frame: follow,
});
