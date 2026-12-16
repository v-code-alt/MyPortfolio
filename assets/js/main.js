/* Portfolio page: log out link and active nav highlighting */
(function () {
  // The top-right link logs the visitor out and returns to the login page
  function logOut() {
    try {
      localStorage.removeItem("session"); sessionStorage.removeItem("session");
      /* also end a Supabase login */
      [localStorage, sessionStorage].forEach(function (st) {
        Object.keys(st).forEach(function (k) { if (/^sb-.+-auth-token$/.test(k)) st.removeItem(k); });
      });
    } catch (e) {}
  }
  var out = document.getElementById("account-link");
  if (out) {
    out.textContent = "Log out";
    out.addEventListener("click", logOut);
  }
  var outMenu = document.querySelector(".nav-logout");
  if (outMenu) outMenu.addEventListener("click", logOut);

  // Mobile menu: the burger button opens and closes the nav dropdown
  var menuBtn = document.getElementById("menu-toggle");
  var menuNav = document.getElementById("main-nav");
  if (menuBtn && menuNav) {
    function setMenu(open) {
      menuNav.classList.toggle("open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
    menuBtn.addEventListener("click", function () {
      setMenu(menuBtn.getAttribute("aria-expanded") !== "true");
    });
    menuNav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menuNav.classList.contains("open")) { setMenu(false); menuBtn.focus(); }
    });
    document.addEventListener("click", function (e) {
      if (!e.target.closest("header")) setMenu(false);
    });
    window.addEventListener("resize", function () { if (window.innerWidth > 960) setMenu(false); });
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
