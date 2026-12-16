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
  js/auth.js          Login page: validation, password checklist, reset emails
  js/email-config.js  Your EmailJS keys (fill in, see below)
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
- The login page is a front-end demo: accounts are stored only in the visitor's browser. Do not use real passwords.

## Make "Forgot password" send a real email (EmailJS, free tier)

GitHub Pages has no server, so the email is sent through [EmailJS](https://www.emailjs.com).

1. Create a free EmailJS account and **Add New Service** (Gmail or another provider). Copy its **Service ID**.
2. **Email Templates > Create New Template**. Set:
   - **To Email:** `{{to_email}}`
   - **Subject:** `Reset your password`
   - **Body:** `Hi {{to_name}}, open this link to choose a new password (it expires in {{expires_in}} minutes): {{reset_link}}`
   Save and copy the **Template ID**.
3. **Account > General**: copy your **Public Key**.
4. Paste the three values into `assets/js/email-config.js`.
5. In EmailJS, restrict the key to your site's domain (**Account > Security**) so others cannot use it.

Until the three values are filled in, Forgot password uses the old direct-reset demo.

**Limits to know about:** accounts are still stored only in each visitor's browser, so a reset link works only in the browser that requested it. Reset links are single-use and expire after 15 minutes. For real accounts that work on any device, use a backend such as Firebase Authentication or Supabase.

## Real accounts on any device (Supabase, free tier)

1. Create a project at [supabase.com](https://supabase.com).
2. **SQL Editor > New query**: paste everything from `supabase-setup.sql` and **Run**.
3. **Project Settings > API**: copy the **Project URL** and the **anon public** key into `assets/js/supabase-config.js`. Never use the `service_role` key.
4. **Authentication > URL Configuration**: set **Site URL** to your GitHub Pages address (for example `https://yourname.github.io/repo/`) and add the same address under **Redirect URLs**. Reset and confirmation links will not work without this.
5. Optional: **Authentication > Sign In / Providers > Email**: turn **Confirm email** off while testing.

Once the two values are filled in, sign up, log in, Forgot password and Forgot email use Supabase, and Supabase sends the reset emails (EmailJS is no longer used). While they are empty, the browser-only demo still runs.

Supabase's built-in mailer is limited to a few emails per hour. For more, add your own SMTP under **Authentication > SMTP Settings**.

## Forgot email

On the login page, **Forgot email?** asks for the full name used at sign up and shows a partly hidden address (for example `j***@g***.com`).
