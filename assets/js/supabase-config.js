/* Supabase settings. Paste the two values from Supabase > Project Settings > API.
   The anon (public) key is meant to be public: it is safe in a GitHub Pages site because
   Row Level Security (see supabase-setup.sql) controls what it can do.
   NEVER paste the "service_role" key here. While these are empty, the login page keeps
   using the browser-only demo accounts. */
window.SUPABASE_CONFIG = {
  url: "",      // e.g. "https://abcdxyzcompany.supabase.co"
  anonKey: ""   // the long "anon public" key
};
