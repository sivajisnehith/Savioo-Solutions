import type { captions } from "../captions.ts";
import { effect } from "../motion/frames.ts";
import { clockText } from "../recordings.ts";
import { find } from "./dom.ts";
import { spokenWords } from "./spoken-words.ts";

/** While the hero’s sample plays, its phone shows the call being heard instead of the example chat. */
export function heroVoice(
  file: keyof typeof captions,
  audio: HTMLAudioElement,
) {
  const hero = find(".hero-chat");
  const chat = find(".chat-thread", hero);
  const thread = find(".voice-thread", hero);
  const timer = find(".call-timer", hero);
  const words = spokenWords(thread, file);
  let chatTime = timer.textContent;

  const follow = () => {
    const live = !audio.paused || audio.currentTime > 0;
    if (live && !chat.hidden) {
      chatTime = timer.textContent;
      chat.classList.add("in", "complete");
    }
    if (!live && chat.hidden) timer.textContent = chatTime;
    chat.hidden = live;
    thread.hidden = !live;
    hero.classList.toggle("live", live);
    hero.classList.toggle("speaking", !audio.paused);
    if (!live) return;
    words.showAt(audio.currentTime);
    timer.textContent = clockText(audio.currentTime);
  };
  for (const event of ["play", "pause", "timeupdate", "seeked"])
    audio.addEventListener(event, follow);
  effect(find(".chat-phone", hero), {
    animate: () => !audio.paused,
    frame: follow,
  });
}
