/* Login, sign up and forgot password for a static site.
   Front-end demo only: accounts live in this browser's localStorage, so this
   does NOT protect anything. A real system needs a server to check passwords
   and to email reset links. */
(function () {
  function $(id) { return document.getElementById(id); }

  /* Only run on the login page, so loading this file elsewhere cannot break the theme toggle */
  if (!$("login-form")) return;

  /* ---------- Storage ---------- */
  function read(store, key) {
    try { return JSON.parse(window[store].getItem(key)); } catch (e) { return null; }
  }
  function users() { return read("localStorage", "users") || {}; }
  function saveUsers(u) { localStorage.setItem("users", JSON.stringify(u)); }
  function session() { return read("sessionStorage", "session") || read("localStorage", "session"); }
  function endSession() {
    try { localStorage.removeItem("session"); sessionStorage.removeItem("session"); } catch (e) {}
  }

  /* Passwords are stored as salted hashes, never as plain text */
  function hex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) {
      return ("0" + b.toString(16)).slice(-2);
    }).join("");
  }
  function newSalt() { return hex(crypto.getRandomValues(new Uint8Array(16))); }
  function hash(text, salt) {
    var enc = new TextEncoder();
    return crypto.subtle.importKey("raw", enc.encode(text), "PBKDF2", false, ["deriveBits"])
      .then(function (key) {
        return crypto.subtle.deriveBits(
          { name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 100000 }, key, 256);
      }).then(hex);
  }

  /* ---------- Password checklist ---------- */
  var tests = {
    len:  function (v) { return v.length >= 8; },
    upper: function (v) { return /[A-Z]/.test(v); },
    lower: function (v) { return /[a-z]/.test(v); },
    num:  function (v) { return /\d/.test(v); },
    sym:  function (v) { return /[^A-Za-z0-9\s]/.test(v); }
  };
  function allMet(v) {
    return Object.keys(tests).every(function (k) { return tests[k](v); });
  }
  /* Ticks each requirement live as the user types (not by colour alone: the symbol and hidden text change too) */
  function renderChecklist(id, v) {
    var list = $(id + "-checklist");
    if (!list) return;
    list.querySelectorAll("li").forEach(function (li) {
      var ok = !!v && tests[li.dataset.rule](v);
      li.classList.toggle("met", ok);
      li.querySelector(".mark").textContent = ok ? "\u2713" : "\u25CB";
      li.querySelector(".sr-only").textContent = ok ? " (met)" : " (not met)";
    });
  }

  /* ---------- Validation ---------- */
  function value(id) { return $(id).value.trim(); }
  var rules = {
    email: function (v) {
      if (!v) return "Email is required.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Enter a valid email.";
    },
    password: function (v) {
      if (!v) return "Password is required.";
      if (v.length < 6) return "Password must be at least 6 characters.";
    },
    /* New passwords (sign up / reset) must meet every item in the checklist */
    newPassword: function (v) {
      if (!v) return "Password is required.";
      if (!allMet(v)) return "Password must meet all the requirements below.";
    },
    required: function (label) {
      return function (v) { if (!v) return label + " is required."; };
    },
    matches: function (otherId) {
      return function (v) {
        if (!v) return "Please confirm your password.";
        if (v !== value(otherId)) return "Passwords do not match.";
      };
    }
  };
  var fields = {
    "li-email": rules.email,
    "li-password": rules.password,
    "su-name": rules.required("Name"),
    "su-email": rules.email,
    "su-password": rules.newPassword,
    "su-confirm": rules.matches("su-password"),
    "fp-email": rules.email,
    "rs-password": rules.newPassword,
    "rs-confirm": rules.matches("rs-password")
  };

  function setError(id, message) {
    var box = $(id).closest(".field");
    $(id + "-error").textContent = message || "";
    /* Log in and forgot password only show errors: a green tick there would wrongly suggest the password is correct */
    var quiet = /^(li|fp)-/.test(id);
    box.classList.toggle("invalid", !!message);
    box.classList.toggle("valid", !message && !quiet);
    $(id).setAttribute("aria-invalid", String(!!message));
  }
  function check(id) {
    var message = fields[id](value(id));
    setError(id, message);
    return !message;
  }
  /* Checks every field in a form and focuses the first wrong one */
  function validate(form) {
    var bad = null;
    form.querySelectorAll(".field input").forEach(function (el) {
      if (!check(el.id) && !bad) bad = el;
    });
    if (bad) bad.focus();
    return !bad;
  }

  function strength(v) {
    if (!v) return "";
    var score = [v.length >= 8, /[a-z]/.test(v) && /[A-Z]/.test(v), /\d/.test(v), /[^A-Za-z0-9]/.test(v)]
      .filter(Boolean).length;
    if (v.length < 6 || score < 2) return "weak";
    return score < 4 ? "medium" : "strong";
  }

  /* Real-time feedback: after leaving a field, then on every keystroke */
  Object.keys(fields).forEach(function (id) {
    var el = $(id);
    el.addEventListener("blur", function () { if (el.value) check(id); });
    el.addEventListener("input", function () {
      if (el.closest(".field").matches(".valid, .invalid")) check(id);
      renderChecklist(id, el.value.trim());
      var meter = $(id + "-strength");
      if (meter) {
        var level = strength(value(id));
        meter.textContent = level ? "Password strength: " + level : "";
        meter.dataset.level = level;
      }
      var confirm = id.replace("password", "confirm");
      if (confirm !== id && fields[confirm] && $(confirm).value) check(confirm);
    });
  });

  document.querySelectorAll(".peek").forEach(function (b) {
    b.addEventListener("click", function () {
      var input = b.parentNode.querySelector("input");
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      b.textContent = show ? "Hide" : "Show";
      b.setAttribute("aria-label", show ? "Hide password" : "Show password");
      b.setAttribute("aria-pressed", String(show));
    });
  });

  /* ---------- Views ---------- */
  var resetEmail = "";

  function status(message, type) {
    var s = $("status");
    s.hidden = !message;
    s.textContent = message || "";
    s.className = "status " + (type || "");
  }
  function show(view, focus) {
    status("");
    document.querySelectorAll("[data-view]").forEach(function (el) {
      el.hidden = el.dataset.view !== view;
      if (el.tagName === "FORM") el.reset();
    });
    document.querySelectorAll(".field").forEach(function (f) { f.classList.remove("valid", "invalid"); });
    document.querySelectorAll(".error, .strength").forEach(function (e) { e.textContent = ""; });
    ["su-password", "rs-password"].forEach(function (id) { renderChecklist(id, ""); });
    document.querySelectorAll("[aria-invalid]").forEach(function (e) { e.removeAttribute("aria-invalid"); });
    document.querySelectorAll(".peek[aria-pressed=true]").forEach(function (b) { b.click(); });
    if (focus) document.querySelector('[data-view="' + view + '"] h2').focus();
  }
  function showAccount(email, focus) {
    show("account", focus);
    $("ac-email").textContent = email;
  }
  document.querySelectorAll("[data-go]").forEach(function (b) {
    b.addEventListener("click", function () { show(b.dataset.go, true); });
  });

  /* Runs a form handler once, with validation and an error message if it fails */
  function onSubmit(formId, handler) {
    var form = $(formId), button = form.querySelector("[type=submit]");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      status("");
      if (button.disabled || !validate(form)) return;
      button.disabled = true;
      Promise.resolve().then(handler)
        .catch(function () {
          status("Something went wrong. Open the site over https or localhost and allow browser storage.", "bad");
        })
        .then(function () { button.disabled = false; });
    });
  }

  onSubmit("signup-form", function () {
    var email = value("su-email").toLowerCase();
    if (users()[email]) return setError("su-email", "An account with this email already exists.");
    var user = { name: value("su-name"), salt: newSalt() };
    return hash(value("su-password"), user.salt)
      .then(function (h) {
        user.password = h;
        var all = users();
        all[email] = user;
        saveUsers(all);
        show("login", true);
        $("li-email").value = email;
        status("Account created. You can log in now.", "good");
      });
  });

  onSubmit("login-form", function () {
    var email = value("li-email").toLowerCase(), user = users()[email];
    var remember = $("li-remember").checked;
    /* Say which part is wrong, right under that field */
    function fail(id, message) { setError(id, message); $(id).focus(); }
    if (!user) return fail("li-email", "No account with this email in this browser. Sign up first.");
    return hash(value("li-password"), user.salt).then(function (h) {
      if (h !== user.password) return fail("li-password", "Incorrect password. Try again, or use Forgot password.");
      endSession();
      (remember ? localStorage : sessionStorage).setItem("session", JSON.stringify(email));
      showAccount(email, true);
    });
  });

  onSubmit("forgot-form", function () {
    var email = value("fp-email").toLowerCase(), user = users()[email];
    if (!user) return setError("fp-email", "No account with this email in this browser.");
    resetEmail = email;
    show("reset", true);
    $("rs-email").textContent = email;
  });

  onSubmit("reset-form", function () {
    var all = users(), user = all[resetEmail];
    return hash(value("rs-password"), user.salt).then(function (p) {
      user.password = p;
      saveUsers(all);
      endSession();
      show("login", true);
      $("li-email").value = resetEmail;
      status("Password changed. Log in with your new password.", "good");
    });
  });

  $("logout").addEventListener("click", function () {
    endSession();
    show("login", true);
    status("You have logged out.", "good");
  });

  var current = session();
  if (current && users()[current]) showAccount(current);
})();