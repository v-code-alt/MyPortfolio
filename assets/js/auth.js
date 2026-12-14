/* Login, sign up and forgot password, backed by Supabase Auth.
   Accounts are saved in your Supabase project, so they work on any device.
   Supabase hashes the passwords and sends the confirmation and reset emails.
   Setup: see README.md and supabase/schema.sql. */
(function () {
  function $(id) { return document.getElementById(id); }

  /* Only run on the login page, so loading this file elsewhere cannot break the theme toggle */
  if (!$("login-form")) return;

  var sb = window.sb;
  var redirectTo = location.href.split(/[?#]/)[0];

  /* The old localStorage demo accounts are no longer used: remove them */
  try { ["users", "session", "resets"].forEach(function (k) { localStorage.removeItem(k); sessionStorage.removeItem(k); }); } catch (e) {}

  function maskEmail(email) {
    var parts = email.split("@"), domain = parts[1].split(".");
    return parts[0].charAt(0) + "***@" + domain[0].charAt(0) + "***." + domain.slice(1).join(".");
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
    "fe-name": rules.required("Full name"),
    "rs-password": rules.newPassword,
    "rs-confirm": rules.matches("rs-password")
  };

  function setError(id, message) {
    var box = $(id).closest(".field");
    $(id + "-error").textContent = message || "";
    /* Log in, forgot password and forgot email only show errors: a green tick there would wrongly suggest the password is correct */
    var quiet = /^(li|fp|fe)-/.test(id);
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
        .catch(function (err) {
          status(friendly(err), "bad");
        })
        .then(function () { button.disabled = false; });
    });
  }

  function friendly(err) {
    var m = ((err && err.message) || "").toLowerCase();
    if ((err && err.status === 429) || m.indexOf("rate limit") > -1 || m.indexOf("only request this after") > -1) {
      return "Too many attempts or emails. Please wait a minute and try again.";
    }
    if (m.indexOf("failed to fetch") > -1 || m.indexOf("network") > -1) {
      return "Could not reach the server. Check your connection and try again.";
    }
    return "Something went wrong. Please try again.";
  }

  onSubmit("signup-form", function () {
    var email = value("su-email").toLowerCase();
    window.sbRemember(true);
    return sb.auth.signUp({
      email: email,
      password: value("su-password"),
      options: { data: { full_name: value("su-name") }, emailRedirectTo: redirectTo }
    }).then(function (res) {
      if (res.error) {
        if (/already|registered/i.test(res.error.message)) {
          return setError("su-email", "An account with this email already exists.");
        }
        throw res.error;
      }
      var u = res.data.user;
      /* With email confirmation on, Supabase hides existing emails by returning a user with no identities */
      if (u && u.identities && u.identities.length === 0) {
        return setError("su-email", "An account with this email already exists.");
      }
      if (res.data.session) { location.href = "portfolio.html"; return; }   /* confirmation turned off */
      show("login", true);
      $("li-email").value = email;
      status("Account created. We sent a confirmation link to " + email + ". Open it, then log in.", "good");
    });
  });

  onSubmit("login-form", function () {
    var email = value("li-email").toLowerCase();
    window.sbRemember($("li-remember").checked);
    return sb.auth.signInWithPassword({ email: email, password: value("li-password") }).then(function (res) {
      if (res.error) {
        var m = res.error.message.toLowerCase();
        if (m.indexOf("not confirmed") > -1) {
          setError("li-email", "Please confirm your email first. Check your inbox for the link.");
          return $("li-email").focus();
        }
        if (m.indexOf("invalid login") > -1) {
          setError("li-password", "Incorrect email or password. Try again, or use Forgot password.");
          return $("li-password").focus();
        }
        throw res.error;
      }
      location.href = "portfolio.html";
    });
  });

  /* Supabase answers the same way whether or not the account exists, so nobody can probe for emails */
  onSubmit("forgot-form", function () {
    var email = value("fp-email").toLowerCase();
    return sb.auth.resetPasswordForEmail(email, { redirectTo: redirectTo }).then(function (res) {
      if (res.error) throw res.error;
      show("login", true);
      status("If an account exists for " + email + ", a reset link is on its way. Check your spam folder too.", "good");
    });
  });

  onSubmit("reset-form", function () {
    return sb.auth.updateUser({ password: value("rs-password") }).then(function (res) {
      if (res.error) {
        if (/different|same/i.test(res.error.message)) {
          return setError("rs-password", "Choose a password you have not used before.");
        }
        throw res.error;
      }
      return sb.auth.signOut().then(function () {
        var e = resetEmail;
        show("login", true);
        $("li-email").value = e;
        status("Password changed. Log in with your new password.", "good");
      });
    });
  });

  /* Forgot email: match by full name and show only a hidden version of the address */
  onSubmit("findemail-form", function () {
    return sb.rpc("masked_emails_by_name", { p_name: value("fe-name") }).then(function (res) {
      if (res.error) throw res.error;
      var hits = res.data || [];
      if (hits.length) {
        status("Found: " + hits.join(", ") + ". Use your full email to log in.", "good");
      } else {
        status("No account with that name. Try a different spelling, or sign up.", "bad");
      }
    });
  });

  /* ---------- Start-up ---------- */
  if (!sb) {
    status("Supabase is not set up yet. Fill in assets/js/supabase-config.js (see README.md).", "bad");
    document.querySelectorAll("[type=submit]").forEach(function (b) { b.disabled = true; });
    return;
  }

  var hash = new URLSearchParams((window.sbUrlHash || "").replace(/^#/, ""));

  if (hash.get("error_description")) {
    /* Expired or already-used email link */
    show("login");
    status("This link is invalid or has expired. Please request a new one.", "bad");
  } else if (hash.get("type") === "recovery") {
    /* Opened from the reset email: Supabase has signed the visitor in just for this step */
    sb.auth.getSession().then(function (r) {
      var s = r.data && r.data.session;
      if (!s) { show("login"); status("This reset link is invalid or has expired. Please request a new one.", "bad"); return; }
      resetEmail = s.user.email;
      show("reset", true);
      $("rs-email").textContent = resetEmail;
    });
  } else {
    /* Already logged in (or just confirmed their email): straight to the portfolio */
    sb.auth.getSession().then(function (r) {
      if (r.data && r.data.session) location.replace("portfolio.html");
    });
  }
})();
