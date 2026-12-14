/* Creates one shared Supabase client (window.sb) for the login and portfolio pages.
   "Remember me" decides where the session is kept: localStorage (stays after the
   browser closes) or sessionStorage (cleared when the tab closes). */
(function () {
  /* Read the link hash now: the client removes it once it has signed the visitor in */
  window.sbUrlHash = location.hash;

  var cfg = window.SUPABASE_CONFIG || {};
  var ready = window.supabase && /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(cfg.url || "") &&
    cfg.anonKey && cfg.anonKey.indexOf("YOUR-") !== 0;
  if (!ready) { window.sb = null; return; }

  function keep() { try { return localStorage.getItem("sb-remember") !== "0"; } catch (e) { return true; } }
  var store = {
    getItem: function (k) {
      try {
        var s = sessionStorage.getItem(k);
        return s !== null ? s : localStorage.getItem(k);
      } catch (e) { return null; }
    },
    setItem: function (k, v) {
      try {
        var persist = keep();
        (persist ? localStorage : sessionStorage).setItem(k, v);
        (persist ? sessionStorage : localStorage).removeItem(k);
      } catch (e) {}
    },
    removeItem: function (k) {
      try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (e) {}
    }
  };

  window.sb = window.supabase.createClient(cfg.url, cfg.anonKey, {
    auth: { storage: store, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  window.sbRemember = function (on) {
    try { localStorage.setItem("sb-remember", on ? "1" : "0"); } catch (e) {}
  };
})();
