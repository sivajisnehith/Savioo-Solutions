import { all, find } from "./dom.ts";
import { enterView, reduced, watchViewport } from "../motion/frames.ts";
/** One continuous gradient across separately animated letters, also over a line break. */
function alignGradients(view: HTMLElement) {
  for (const el of all(".gsplit", view)) {
    const chars = all(".ch", el);
    let line: HTMLElement | undefined;
    let before = 0;
    let end = 0;
    for (const c of chars) {
      if (!line || c.offsetTop > line.offsetTop + line.offsetHeight / 2) {
        line = c;
        before = end;
      }
      const x = before + c.offsetLeft - line.offsetLeft;
      c.style.setProperty("--x", `${x}px`);
      end = x + c.offsetWidth;
    }
    for (const c of chars) c.style.setProperty("--w", `${end}px`);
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
// Play a title once it is well on screen. Leaving the screen resets it to play again.
const arriving = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries)
      if (isIntersecting) target.classList.add("in");
  },
  { rootMargin: "0px 0px -25%" },
);
const gone = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries)
    if (!isIntersecting) target.classList.remove("in");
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
  for (const title of all("[data-replay]")) {
    arriving.observe(title);
    gone.observe(title);
  }
  for (const id of ["#how-it-works", "#pricing", "#promises"]) {
    passing.observe(find(id));
    all('#home a[href="' + id + '"]').forEach((el) =>
      el.addEventListener("click", handleAnchor),
    );
  }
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
