# Joellen Villaflores | Computer Science Portfolio

Static portfolio site (HTML, CSS, JavaScript). No build step.

## Structure

```
index.html            Login page: the first page visitors see (log in / sign up / forgot password / forgot email). Logged-in visitors go straight to portfolio.html
portfolio.html        Portfolio page (visitors who are not logged in are sent to index.html)
404.html              Page not found
.nojekyll             Tells GitHub Pages to serve files as they are
assets/
  css/style.css       Shared styles (both pages)
  js/theme.js         Dark / light theme (loaded in <head>)
  js/main.js          portfolio.html: nav highlight, Login/Account label
  js/auth.js          Login page: validation, password checklist, Supabase sign up / log in / reset
  js/supabase-config.js  Your Supabase URL and anon key (fill in, see below)
  js/supabase-client.js  Creates the shared Supabase client
  js/vendor/supabase.js  supabase-js 2.119.2 (UMD build, no CDN needed)
supabase/schema.sql   Run once in the Supabase SQL Editor
  js/assistant.js     "Ask me" portfolio assistant
  img/                Favicon and profile placeholder
```

## Publish on GitHub Pages

1. Create a repository and upload the **contents** of this folder to the root (so `index.html` is at the top level).
2. Repository **Settings > Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
4. After a minute the site is live at `https://<username>.github.io/<repository>/`.

All links are relative, so it works both at that address and on a custom domain.

## Before you publish

- Replace `assets/img/profile-placeholder.svg` with your real photo (keep the file name or update `portfolio.html`), and update the `alt` text.
- Fill in `assets/js/supabase-config.js` (see below), otherwise the login page shows "Supabase is not set up yet".

## Accounts with Supabase (free tier)

Accounts are saved in your Supabase project, so they work on any device. Supabase hashes the passwords and sends the confirmation and password-reset emails.

1. Create a project at [supabase.com](https://supabase.com) (free plan).
2. **SQL Editor > New query**: paste `supabase/schema.sql` and **Run**.
3. **Project Settings > API**: copy the **Project URL** and the **anon / publishable key** into `assets/js/supabase-config.js`. Never use the `service_role` key.
4. **Authentication > URL Configuration**: set **Site URL** to your live address (for example `https://<username>.github.io/<repository>/`) and add these to **Redirect URLs**: `https://<username>.github.io/<repository>/index.html` and `http://localhost:*` for testing.
5. **Authentication > Sign In / Providers > Email**: keep **Confirm email** on, and optionally raise the minimum password length to 8.
6. Test: sign up, open the confirmation email, log in. Your accounts show under **Authentication > Users** and the names under **Table Editor > profiles**.

**Good to know**
- Open the site over `https://` or `http://localhost` (not by double-clicking the file) so the email links come back to it.
- Supabase's built-in email sender has a very low hourly limit. For heavy use, add your own SMTP under **Authentication > SMTP Settings**.
- The members-only check hides `portfolio.html` in the browser. It does not stop someone from reading the raw HTML file, so keep private information out of it.
- Old accounts from the previous browser-only version are not carried over; people sign up again.

## Forgot email

On the login page, **Forgot email?** asks for the full name used at sign up and shows a partly hidden address (for example `j***@g***.com`). It uses the `masked_emails_by_name` function from `schema.sql`.
