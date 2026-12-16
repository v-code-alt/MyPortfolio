/* Shared dark / light theme. Load in <head> (no defer) so the theme is set before the page paints.
   Phones and tablets: always follow the browser / device setting (there is no toggle button).
   Computers: a saved choice from the moon / sun button wins, otherwise the device setting. */
(function () {
  var root = document.documentElement;
  var prefersDark = window.matchMedia("(prefers-color-scheme: dark)");
  var touchDevice = window.matchMedia("(hover: none) and (pointer: coarse)");

  function isDark() {
    if (touchDevice.matches) return prefersDark.matches;
    try {
      var saved = localStorage.getItem("theme");
      return saved ? saved === "dark" : prefersDark.matches;
    } catch (e) { return prefersDark.matches; }
  }
  function label() {
    var btn = document.getElementById("theme-toggle");
    if (!btn) return;
    btn.title = isDark() ? "Switch to light mode" : "Switch to dark mode";
    btn.setAttribute("aria-label", btn.title);
  }
  function apply() {
    root.setAttribute("data-theme", isDark() ? "dark" : "light");
    label();
  }
  apply();

  /* Stay in tune: the device switches light / dark, or the theme is changed in another tab */
  try { prefersDark.addEventListener("change", apply); } catch (e) {}
  window.addEventListener("storage", function (e) { if (e.key === "theme") apply(); });

  document.addEventListener("DOMContentLoaded", function () {
    var btn = document.getElementById("theme-toggle");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var next = isDark() ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) {}
      label();
    });
    label();
  });
})();