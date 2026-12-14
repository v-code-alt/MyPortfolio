/* Supabase settings. Paste the two values from Supabase > Project Settings > API.
   The anon (publishable) key is meant to be public: Row Level Security in
   supabase/schema.sql is what protects the data. NEVER paste the service_role key here. */
window.SUPABASE_CONFIG = {
  url: "https://YOUR-PROJECT-REF.supabase.co",
  anonKey: "YOUR-ANON-PUBLIC-KEY"
};
