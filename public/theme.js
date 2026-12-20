// Sets the colour theme before the first paint, so dark-mode users never see a white
// flash. A separate file, not an inline script, so a strict Content-Security-Policy holds.
(function () {
  var stored = null;
  try {
    stored = localStorage.getItem("vaani.theme");
  } catch {
    /* storage blocked: follow the system setting */
  }
  var dark =
    stored === "dark" ||
    (stored !== "light" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
})();
