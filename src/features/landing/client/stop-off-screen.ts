import { find } from "./dom.ts";

let watching: IntersectionObserver | undefined;

/** Stop a recording once both its phone and the button that started it have left the screen. */
export function stopOffScreen(button: HTMLElement, audio: HTMLAudioElement) {
  watching?.disconnect();
  const stage = button.closest(".hero, .voice-demo");
  if (!stage) return;
  const visible = new Set<Element>();
  const header = find(".nav").getBoundingClientRect().bottom;
  watching = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries)
        if (isIntersecting) visible.add(target);
        else visible.delete(target);
      if (!visible.size) audio.pause();
    },
    // The last sliver of the phone, or what the header covers, is not on screen.
    { rootMargin: `${-Math.round(header)}px 0px 0px`, threshold: 0.12 },
  );
  watching.observe(find(".chat-phone", stage));
  watching.observe(button);
}
