# 24 Dec 2026 — install Puffkin from the browser (website only, no version bump)

**Asked by the owner:** make the website installable as an app (PWA) on iPhone, Windows, Mac and Android, with an Install button, and leave the Android app as it is.

## What was there already (kept)
Manifest, 180/192/512 icons, and a service worker that opens the site offline.

## What changed
- **Install button** in the top bar (phones, tablets) and beside the logo in the side rail (wide screens), and a **"Keep Puffkin close"** card at the end of Today.
- **What a tap does** (`js/install.js`):
  | Browser | Result |
  |---|---|
  | Chrome, Edge and others that offer it | the browser's own install window (`beforeinstallprompt`) |
  | iPhone, iPad (any browser) | steps: Share → Add to Home Screen → Add |
  | inside Instagram, Facebook… on iPhone | "Open in Safari first", with a copy-link button |
  | Safari 17+ on Mac | steps: File → Add to Dock |
  | Firefox 143+ on Windows, Firefox on Android | its own steps |
  | anything else | no button |
- **Hidden** once installed (`appinstalled`) and inside the installed app. iPhone, Safari and Firefox don't tell a website it was installed, so their steps have **"It's installed, hide this"** (`localStorage['puffkin.installed']`).
- **Entries note:** on Apple devices the installed app has its own storage and starts empty. If there are entries, the steps say so and explain Export backup → Import backup.
- **Manifest:** `id`, separate maskable icons. **Icons:** see-through corners (they had white ones), full-bleed 180 px for iPhone. `scripts/make-web-icons.mjs` makes them.
- **Service worker** (`puffkin-v32`): installs fresh copies, reads only its own version's cache.

## Android app
`scripts/build-web.mjs` leaves out the manifest, `js/install.js`, `css/install.css`, the maskable icons and everything between `website-only` comments in `index.html` (it fails if any is left). `js/app.js` only gained a `puffkin:render` event, which nothing in the app listens to. This change alone needs no new versionCode.

## Security
No change to the Content-Security-Policy or other headers; no outside scripts, trackers or services.

## Every deploy
Bump `CACHE` in `sw.js` when public files change, and list new public files in `FILES` (`tests/install.mjs` fails if one is missing).

## Tests
`tests/install.mjs` (42 checks; in `test:all`, or `npm run test:install`). The real Chromium install window was also opened, cancelled and accepted by hand on a virtual screen. Not tested: real iPhone, iPad, Mac, Windows or Android devices.
