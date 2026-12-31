import { all } from "./dom.ts";
import { reduced } from "../motion/frames.ts";
import { site } from "../../../config/site.ts";

const appUrl = import.meta.env.DEV ? site.localAppUrl : site.appUrl;
const screen = document.querySelector("dialog.opening");
let timer = 0;
function go() {
  if (screen instanceof HTMLDialogElement && screen.open)
    location.assign(appUrl);
}
function leave() {
  if (!screen || screen.classList.contains("out")) return;
  window.clearTimeout(timer);
  screen.classList.add("out");
  timer = window.setTimeout(go, 520);
}
export function enableLogin(pause: () => void) {
  const video = screen?.querySelector("video");
  if (!(screen instanceof HTMLDialogElement) || !video) return;
  for (const link of all("a")) {
    if (link.getAttribute("href") !== appUrl) continue;
    link.addEventListener("click", (event) => {
      if (
        event.button ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey ||
        reduced
      )
        return;
      event.preventDefault();
      pause();
      screen.showModal();
      timer = window.setTimeout(leave, 7000);
      video.muted = true;
      video.currentTime = 0;
      video.play().catch(go);
    });
  }
  video.addEventListener("ended", leave);
  screen.addEventListener("close", () => {
    clearTimeout(timer);
    video.pause();
    screen.classList.remove("out");
  });
  addEventListener("pageshow", (event) => {
    if (event.persisted) screen.close();
  });
}
