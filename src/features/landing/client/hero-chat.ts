import { reduced } from "../motion/frames.ts";
import { clockText } from "../recordings.ts";
import { find } from "./dom.ts";

export function enableHeroChat() {
  const thread = find(".chat-thread");
  const last = find("li:last-child .chat-bubble", thread);
  const control = find(".chat-controls button");
  const timer = find(".call-timer");
  let seconds = 0;

  last.addEventListener("animationend", () => thread.classList.add("complete"));
  control.addEventListener("click", () => {
    thread.classList.add("in");
    if (thread.classList.toggle("complete")) return;
    seconds = 0;
    timer.textContent = clockText(seconds);
  });
  setInterval(() => {
    const { classList } = thread;
    if (reduced || !classList.contains("in") || classList.contains("complete"))
      return;
    timer.textContent = clockText(++seconds);
  }, 1000);
}
