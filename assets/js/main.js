/* Portfolio page: log out link and active nav highlighting */
(function () {
  // The top-right link logs the visitor out and returns to the login page
  var out = document.getElementById("account-link");
  if (out) {
    out.textContent = "Log out";
    out.addEventListener("click", function () {
      try { localStorage.removeItem("session"); sessionStorage.removeItem("session"); } catch (e) {}
    });
  }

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
