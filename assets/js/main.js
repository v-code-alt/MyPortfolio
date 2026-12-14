/* Portfolio page: account link label and active nav highlighting */
(function () {
  // Show "Account" instead of "Login" when signed in
  try {
    if (localStorage.getItem("session") || sessionStorage.getItem("session")) {
      var acc = document.getElementById("account-link");
      if (acc) acc.textContent = "Account";
    }
  } catch (e) {}

  // Highlight the nav link of the section currently in view
  var links = document.querySelectorAll("nav a");
  var sections = document.querySelectorAll("main section");
  if (!("IntersectionObserver" in window)) return;
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        links.forEach(function (a) {
          var on = a.getAttribute("href") === "#" + entry.target.id;
          a.classList.toggle("active", on);
          if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
        });
      }
    });
  }, { rootMargin: "-40% 0px -55% 0px" });
  sections.forEach(function (sec) { observer.observe(sec); });
})();
