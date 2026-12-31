import { all, find } from "./dom.ts";
import { enterView, reduced, watchViewport } from "../motion/frames.ts";
/** One continuous gradient across separately animated letters. */
function alignGradients(view: HTMLElement) {
  for (const el of all(".gsplit", view)) {
    const chars = all(".ch", el);
    if (!chars.length) continue;
    const left = Math.min(...chars.map((c) => c.offsetLeft)),
      right = Math.max(...chars.map((c) => c.offsetLeft + c.offsetWidth));
    for (const c of chars) {
      c.style.setProperty("--w", `${right - left}px`);
      c.style.setProperty("--x", `${c.offsetLeft - left}px`);
    }
  }
}

function reveal(
  entries: IntersectionObserverEntry[],
  observer: IntersectionObserver,
) {
  for (const entry of entries)
    if (entry.isIntersecting) {
      entry.target.classList.add("in");
      observer.unobserve(entry.target);
    }
}
const seen = new IntersectionObserver(reveal, { threshold: 0.12 });
const half = new IntersectionObserver(reveal, { threshold: 0.5 });
const near = new IntersectionObserver((entries) => {
  for (const entry of entries)
    entry.target.classList.toggle("near", entry.isIntersecting);
});
const views = all(".view");
let current: HTMLElement | undefined;
let leaving = 0;
// Mark a section’s link while the middle of the screen is inside that section.
const passing = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries)
      for (const link of all('.topics a[href="#' + target.id + '"]'))
        if (isIntersecting) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
  },
  { rootMargin: "-50% 0px" },
);

function highlight(view: HTMLElement) {
  const bar = find(".topics");
  for (const link of all("a", bar)) {
    if (link.getAttribute("href") !== "#" + view.id) {
      if (link.getAttribute("aria-current") === "page")
        link.removeAttribute("aria-current");
      continue;
    }
    link.setAttribute("aria-current", "page");
    bar.scrollLeft =
      link.offsetLeft -
      bar.offsetLeft -
      (bar.clientWidth - link.offsetWidth) / 2;
  }
}
function show(view: HTMLElement) {
  const initial = !current;
  current = view;
  seen.disconnect();
  half.disconnect();
  for (const page of views) {
    page.hidden = page !== view;
    page.classList.remove("leaving");
  }
  all(".in", view).forEach((el) => el.classList.remove("in"));
  alignGradients(view);
  for (const el of all(".reveal,[data-inview]", view)) {
    if (reduced) el.classList.add("in");
    else (el.hasAttribute("data-inview") ? half : seen).observe(el);
  }
  enterView(view);
  const anchor = document.getElementById(location.hash.slice(1));
  const target = anchor && view.contains(anchor) ? anchor : view;
  target.scrollIntoView({ behavior: "instant" });
  if (!initial) target.focus({ preventScroll: true });
}
function route() {
  const id = location.hash.slice(1) || "home";
  const target = document.getElementById(id);
  const view =
    views.find((page) => page === target || page.contains(target)) ??
    find("#home");
  clearTimeout(leaving);
  highlight(view);
  if (!current || current === view || reduced) {
    if (current === view) {
      current.classList.remove("leaving");
      if (!location.hash) scrollTo(0, 0);
    } else show(view);
    return;
  }
  current.classList.add("leaving");
  leaving = window.setTimeout(() => show(view), 400);
}
function handleAnchor(event: MouseEvent) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (!(event.currentTarget instanceof HTMLAnchorElement)) return;
  const target = document.getElementById(event.currentTarget.hash.slice(1));
  if (!target) return;
  event.preventDefault();
  target.focus({ preventScroll: true });
  target.scrollIntoView({ behavior: reduced ? "instant" : "smooth" });
}
export function navigate() {
  history.scrollRestoration = "manual";
  all(".grad").forEach((el) => near.observe(el));
  all(".skip").forEach((el) => el.addEventListener("click", handleAnchor));
  passing.observe(find("#how-it-works"));
  all('#home a[href="#how-it-works"]').forEach((el) =>
    el.addEventListener("click", handleAnchor),
  );
  addEventListener("hashchange", route);
  watchViewport(() => {
    if (current) {
      alignGradients(current);
      if (reduced)
        all(".reveal,[data-inview]", current).forEach((el) =>
          el.classList.add("in"),
        );
    }
  });
  document.documentElement.classList.add("enhanced");
  route();
}
