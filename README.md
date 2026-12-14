# Joellen Villaflores | Computer Science Portfolio

Static portfolio site (HTML, CSS, JavaScript). No build step.

## Structure

```
index.html            Portfolio page
login.html            Login / sign up / forgot password (demo, browser-only)
404.html              Page not found
.nojekyll             Tells GitHub Pages to serve files as they are
assets/
  css/style.css       Shared styles (both pages)
  js/theme.js         Dark / light theme (loaded in <head>)
  js/main.js          Portfolio page: nav highlight, Login/Account label
  js/auth.js          Login page: validation, password checklist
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

- Replace `assets/img/profile-placeholder.svg` with your real photo (keep the file name or update `index.html`), and update the `alt` text.
- The login page is a front-end demo: accounts are stored only in the visitor's browser. Do not use real passwords.
