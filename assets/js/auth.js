/* Login, sign up and forgot password for a static site.
   Front-end demo only: accounts live in this browser's localStorage, so this
   does NOT protect anything. A real system needs a server to check passwords.
   Reset links are emailed through EmailJS (see email-config.js and README.md);
   because accounts live in one browser, a link only works in the browser that
   asked for it. */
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

  function sha(text) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)).then(hex);
  }

  /* ---------- Supabase (accounts that work on any device) ---------- */
  var sbCfg = window.SUPABASE_CONFIG || {};
  function sbReady() { return !!(sbCfg.url && sbCfg.anonKey && window.supabase); }
  var pageUrl = location.href.split(/[?#]/)[0];
  /* "Remember me" decides whether the login lives in localStorage (kept) or sessionStorage (until the tab closes) */
  function remembered() { try { return localStorage.getItem("sb-remember") !== "0"; } catch (e) { return true; } }
  var sbStorage = {
    getItem: function (k) { try { return sessionStorage.getItem(k) || localStorage.getItem(k); } catch (e) { return null; } },
    setItem: function (k, v) {
      try {
        var keep = remembered();
        (keep ? localStorage : sessionStorage).setItem(k, v);
        (keep ? sessionStorage : localStorage).removeItem(k);
      } catch (e) {}
    },
    removeItem: function (k) { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (e) {} }
  };
  var sb = sbReady() ? window.supabase.createClient(sbCfg.url, sbCfg.anonKey, {
    auth: { storage: sbStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  }) : null;

  /* ---------- Reset emails (EmailJS) ---------- */
  var cfg = window.EMAIL_CONFIG || {};
  var linkMinutes = cfg.linkMinutes || 15;
  function emailReady() { return !!(cfg.serviceId && cfg.templateId && cfg.publicKey); }
  function sendEmail(params) {
    return fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_id: cfg.serviceId, template_id: cfg.templateId,
        user_id: cfg.publicKey, template_params: params
      })
    }).then(function (r) { if (!r.ok) throw new Error("send failed"); });
  }
  /* Only a hash of each token is stored, with an expiry; the token itself exists only in the email */
  function resets() { return read("localStorage", "resets") || {}; }
  function saveResets(r) { localStorage.setItem("resets", JSON.stringify(r)); }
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
    /* The login password keeps its "incorrect password" message when you leave the field, so the layout does not jump under a tap on Forgot password */
    el.addEventListener("blur", function () { if (el.value && id !== "li-password") check(id); });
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
  var resetEmail = "", resetToken = null;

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
        .catch(function () {
          status("Something went wrong. Open the site over https or localhost and allow browser storage.", "bad");
        })
        .then(function () { button.disabled = false; });
    });
  }

  onSubmit("signup-form", function () {
    var email = value("su-email").toLowerCase();
    if (sb) {
      return sb.auth.signUp({
        email: email, password: value("su-password"),
        options: { data: { name: value("su-name") }, emailRedirectTo: pageUrl }
      }).then(function (r) {
        var taken = (r.error && /registered|exists/i.test(r.error.message)) ||
          (r.data && r.data.user && r.data.user.identities && !r.data.user.identities.length);
        if (taken) return setError("su-email", "An account with this email already exists.");
        if (r.error) throw r.error;
        var confirmNeeded = !r.data.session;
        return (r.data.session ? sb.auth.signOut() : Promise.resolve()).then(function () {
          show("login", true);
          $("li-email").value = email;
          status(confirmNeeded ? "Account created. Check your email to confirm it, then log in."
                               : "Account created. You can log in now.", "good");
        });
      });
    }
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
    if (sb) {
      try { localStorage.setItem("sb-remember", remember ? "1" : "0"); } catch (e) {}
      return sb.auth.signInWithPassword({ email: email, password: value("li-password") }).then(function (r) {
        if (r.error) {
          if (/confirm/i.test(r.error.message)) return status("Please confirm your email first: open the link we sent you, then log in.", "bad");
          if (/invalid login/i.test(r.error.message)) return fail("li-password", "Incorrect email or password. Try again, or use Forgot password.");
          throw r.error;
        }
        location.href = "portfolio.html";
      });
    }
    if (!user) return fail("li-email", "No account with this email in this browser. Sign up first.");
    return hash(value("li-password"), user.salt).then(function (h) {
      if (h !== user.password) return fail("li-password", "Incorrect password. Try again, or use Forgot password.");
      endSession();
      (remember ? localStorage : sessionStorage).setItem("session", JSON.stringify(email));
      location.href = "portfolio.html";
    });
  });

  onSubmit("forgot-form", function () {
    var email = value("fp-email").toLowerCase(), user = users()[email];

    if (sb) {
      var last = 0;
      try { last = +localStorage.getItem("sb-reset-sent") || 0; } catch (e) {}
      if (Date.now() - last < 60000) return setError("fp-email", "Please wait a minute before asking for another email.");
      return sb.auth.resetPasswordForEmail(email, { redirectTo: pageUrl }).then(function (r) {
        if (r.error) throw r.error;
        try { localStorage.setItem("sb-reset-sent", String(Date.now())); } catch (e) {}
        show("login", true);
        status("If an account exists for " + email + ", a reset link is on its way. It works on any device. Check your spam folder too.", "good");
      }).catch(function () {
        status("We could not send the email. Please try again in a few minutes.", "bad");
      });
    }

    /* Email not set up yet: keep the old direct-reset demo so the page still works */
    if (!emailReady()) {
      if (!user) return setError("fp-email", "No account with this email in this browser.");
      resetEmail = email; resetToken = null;
      show("reset", true);
      $("rs-email").textContent = email;
      status("Email sending is not set up yet, so you can reset directly (demo mode).", "good");
      return;
    }

    var all = resets(), now = Date.now();
    if (all[email] && now - all[email].sent < 60000) {
      return setError("fp-email", "Please wait a minute before asking for another email.");
    }
    function done() {
      show("login", true);
      status("If an account exists for " + email + ", a reset link is on its way. It expires in " +
        linkMinutes + " minutes. Check your spam folder too.", "good");
    }
    /* Same message whether or not the account exists, so nobody can probe for emails */
    if (!user) { all[email] = { sent: now }; saveResets(all); return done(); }

    var token = newSalt() + newSalt();
    var link = location.href.split(/[?#]/)[0] + "?reset=" + token + "&email=" + encodeURIComponent(email);
    return sha(token).then(function (h) {
      all[email] = { hash: h, exp: now + linkMinutes * 60000, sent: now };
      saveResets(all);
      return sendEmail({
        to_email: email, to_name: user.name, reset_link: link, expires_in: linkMinutes
      });
    }).then(done, function () {
      var undo = resets(); delete undo[email]; saveResets(undo);
      status("We could not send the email. Please try again later.", "bad");
    });
  });

  onSubmit("reset-form", function () {
    if (sb) {
      return sb.auth.updateUser({ password: value("rs-password") }).then(function (r) {
        if (r.error) throw r.error;
        return sb.auth.signOut();
      }).then(function () {
        show("login", true);
        $("li-email").value = resetEmail;
        status("Password changed. Log in with your new password.", "good");
      });
    }
    var all = users(), user = all[resetEmail];
    return hash(value("rs-password"), user.salt).then(function (p) {
      user.password = p;
      saveUsers(all);
      var r = resets(); delete r[resetEmail]; saveResets(r);   /* a link works once */
      resetToken = null;
      endSession();
      show("login", true);
      $("li-email").value = resetEmail;
      status("Password changed. Log in with your new password.", "good");
    });
  });

  /* Forgot email: match by full name and show only a hidden version of the address */
  onSubmit("findemail-form", function () {
    function clean(t) { return t.toLowerCase().replace(/\s+/g, " ").trim(); }
    var name = clean(value("fe-name")), all = users();
    if (sb) {
      return sb.rpc("find_email_by_name", { full_name: name }).then(function (r) {
        if (r.error) throw r.error;
        if (r.data && r.data.length) status("Found: " + r.data.join(", ") + ". Use your full email to log in.", "good");
        else status("No account with that name. Try a different spelling, or sign up.", "bad");
      });
    }
    var hits = Object.keys(all).filter(function (e) { return clean(all[e].name) === name; }).map(maskEmail);
    if (hits.length) {
      status("Found: " + hits.join(", ") + ". Use your full email to log in.", "good");
    } else {
      status("No account with that name in this browser. Try a different spelling, or sign up.", "bad");
    }
  });

  /* Opening the link from the email: check the token, then show the reset form */
  function openResetLink() {
    var q = new URLSearchParams(location.search);
    var token = q.get("reset"), email = (q.get("email") || "").toLowerCase();
    history.replaceState(null, "", location.href.split(/[?#]/)[0]);   /* keep the token out of the address bar */
    return sha(token).then(function (h) {
      var rec = resets()[email];
      if (!rec || rec.hash !== h || Date.now() > rec.exp || !users()[email]) {
        show("login");
        status("This reset link is invalid, already used, or expired. Please request a new one.", "bad");
        return;
      }
      resetEmail = email; resetToken = token;
      show("reset", true);
      $("rs-email").textContent = email;
    }).catch(function () {
      show("login");
      status("This reset link could not be checked. Open it in the same browser where you asked for it.", "bad");
    });
  }

  if (sb) {
    var note = $("auth-note");
    if (note) note.textContent = "Your account is saved securely online, so you can log in from any device.";
    var hash = location.hash;
    /* Opening the reset link from the email: Supabase signs the visitor in briefly so they can choose a new password */
    sb.auth.onAuthStateChange(function (event, sess) {
      if (event === "PASSWORD_RECOVERY" && sess) {
        resetEmail = sess.user.email;
        history.replaceState(null, "", pageUrl);
        show("reset", true);
        $("rs-email").textContent = resetEmail;
      }
    });
    if (/error_code=|error=/.test(hash)) {
      history.replaceState(null, "", pageUrl);
      show("login");
      status("This link is invalid or has expired. Please request a new one.", "bad");
    } else if (!/type=recovery/.test(hash)) {
      sb.auth.getSession().then(function (r) {
        if (r.data && r.data.session) location.replace("portfolio.html");   /* already logged in */
      });
    }
    return;
  }

  var current = session();
  if (new URLSearchParams(location.search).get("reset")) openResetLink();
  else if (current && users()[current]) location.replace("portfolio.html");   /* already logged in: straight to the portfolio */
})();