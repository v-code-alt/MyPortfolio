/* Shared dark / light theme. Load in <head> (no defer) so the theme is set before the page paints. */
(function () {
  try {
    var saved = localStorage.getItem("theme");
    var dark = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
  } catch (e) {
    document.documentElement.setAttribute("data-theme", "light");
  }

  /* Stay in tune: follow the device setting when no choice is saved, and a change made in another tab */
  function sync() {
    var dark;
    try {
      var s = localStorage.getItem("theme");
      dark = s ? s === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    } catch (e) { return; }
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    var btn = document.getElementById("theme-toggle");
    if (btn) { btn.title = dark ? "Switch to light mode" : "Switch to dark mode"; btn.setAttribute("aria-label", btn.title); }
  }
  try { window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", sync); } catch (e) {}
  window.addEventListener("storage", function (e) { if (e.key === "theme") sync(); });

  document.addEventListener("DOMContentLoaded", function () {
    var btn = document.getElementById("theme-toggle");
    if (!btn) return;
    function label() {
      var dark = document.documentElement.getAttribute("data-theme") === "dark";
      btn.title = dark ? "Switch to light mode" : "Switch to dark mode";
      btn.setAttribute("aria-label", btn.title);
    }
    btn.addEventListener("click", function () {
      var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) {}
      label();
    });
    label();
  });
})();
