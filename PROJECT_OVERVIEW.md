# Puffkin — Project Overview (my understanding)

*Written 7 Nov 2026 from a read-through of `PuffkinWeb/` (code, config, README, git state).*

## What it is

**Puffkin** is a privacy-first, "cute and kind" **period-tracking companion** by **Simply Made Studio** (Samiur Rahman, Sydney). Version **1.0.0** ships as:

1. **A static website / PWA**, which can be installed and works offline. It's hosted on Vercel.
2. **An Android app**: the same web code wrapped with **Capacitor 8** (`net.simplymadestudio.puffkin`, minSdk 24, target/compile SDK 36).

The core idea is **cycle tracking plus a cosy virtual-pet layer**. Seven animal "mates" re-theme the whole app day by day. There are calming activities, mini-games, a cited health guide and a section for partners. **All data stays on the device.**

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | Vanilla JS (ES modules), no framework, **no build step** for the website |
| Styling | One hand-written design system in `css/app.css` (~1,250 lines, "felt & stitches" look) |
| Fonts | Fredoka + Nunito, self-hosted woff2 (SIL OFL) |
| Graphics | SVG built in code (`characters.js`, `icons.js`), no image assets for mates |
| Sound | Synthesised live with the Web Audio API (`sound.js`), no audio files |
| Storage | `localStorage` (`puffkin.v1`, plus `puffkin.paint` for the theme pre-paint) |
| Offline | Service worker `sw.js` (network-first, allow-listed cache `puffkin-v7`) |
| Mobile | Capacitor 8 → Android (Gradle, JDK 21) |
| Local server | `serve.py`: a hardened static server with a file allow-list and security headers |
| Hosting | Vercel (`vercel.json` headers, `.vercelignore`) |
| Tests | Playwright (Chromium) + a Node contrast checker |
| CI | GitHub Actions: `web-tests.yml` (all tests + `npm audit`) and `android.yml` (debug APK; signed APK/AAB if the secrets exist) |

Size: about **4,700 lines of app JS/CSS/HTML** and about **1,250 lines of tests**.

## Architecture

```
index.html ── preload.js (paints theme colours before first frame)
           └─ app.js  (hash router + Today / Tracker / Play / Guide / Settings views)
                ├─ store.js        state, sanitising, period grouping, estimates, status
                ├─ themes.js       7 mates → colour tokens, personality, jokes
                ├─ characters.js   SVG mate builder (species, expressions, outfits)
                ├─ lines.js        what mates say (time of day / period day / mood)
                ├─ insights.js     phase plan, expected-vs-actual, charts, patterns
                ├─ activities.js   Calm corner (Cozy Corner, Breathe, Petal Match, Heart check-in)
                ├─ games.js        Game garden (Snack Time, Dress Up, Sprout Garden, Treat Catch,
                │                   Bubble Pop, Mate Says, Snack Stack, Garden Hop)
                ├─ progress.js     hearts XP → level (cap 20), unlocks
                ├─ guide-content.js, partners.js, products.js, legal.js, feedback.js
                ├─ buddy.js, onboarding.js, splash.js, ui.js, sound.js
                └─ platform.js     web vs Android detection; config.js studio settings
```

- **Routing:** hash-based (`#/today`, `#/tracker`, `#/play/...`). Routes are checked against an own-keys list, so `#/__proto__` and similar can't crash the app.
- **State:** a single object in `store.js`, with a subscribe/notify pattern. Every load and import goes through `sanitize()`, which validates field by field, uses allow-listed IDs, clamps numbers and caps the data at 5,000 days. A `storage` event listener keeps two open tabs in sync. Failed saves are reported to the person rather than shown as "Saved!".
- **Website vs app build:** `scripts/build-web.mjs` copies the public files into `dist/`, swaps the CSP (the app needs `'unsafe-inline'` for Capacitor's bridge), adds `<meta name="puffkin-platform" content="app">`, and **drops the service worker**.

## Core domain logic (`store.js`)

- Flows are spotting / light / medium / heavy. **Spotting doesn't start a period.** A single gap day doesn't split one.
- **No estimate until 2 periods are logged.** After that it uses the mean of up to the last 6 cycles, ignoring cycles under 15 or over 90 days (likely missed logs).
- The window is ±max(2, SD+1) days, capped at 7.
- Confidence labels: *first guess*, then *rough estimate*, then *steadier estimate* (needs 4 or more cycles and SD ≤ 4).
- A user-set **expected date** works even with no history. When the period is logged, the app records whether it came early, on time or late (`expectHistory`, last 24 entries).
- Wording is neutral about lateness, and the app repeats that the estimate is **not contraception**.

## Product and design principles (as implemented)

- **Privacy:** no POST requests, analytics, third-party loads or ads. The CSP is `connect-src 'self'`. Data can be exported and imported as JSON, and deleted.
- **No guilt mechanics:** no streaks to lose, and mates never sulk when you're away. They react calmly to pain, heavy flow or low mood.
- **Accessibility:** WCAG AA contrast on all themes, information never shown by colour alone, Minimal motion and `prefers-reduced-motion`, `prefers-reduced-transparency` and a "Solid surfaces" switch, keyboard-tested, works down to 280px wide.
- **Personalisation:** the onboarding "vibe" (Bubbly / Funny / Balanced / Simple) changes motion, how chatty the mates are and how plain the wording is.
- **Avoiding template looks:** no purple gradients, no landing-page hero, no glass everywhere.

## Security posture

- The CSP is set in three places: the `<meta>` tag, `serve.py` headers and `vercel.json`. Other headers: X-Frame-Options DENY, nosniff, no-referrer, a locked-down Permissions-Policy, and COOP.
- `serve.py` blocks dotfiles, directory listings and path traversal, and serves only allow-listed paths.
- Android: `allowBackup=false` plus data-extraction rules, no cleartext traffic, WebView debugging off, FileProvider not exported. INTERNET is kept only because the WebView needs it.
- Test coverage includes 27 hostile scenarios in `attack.mjs` (XSS through inputs, tampered or huge backups, prototype-pollution URLs, full storage, time zone and DST changes, two tabs).

## Tests

| Suite | What it covers |
|---|---|
| `contrast-check.mjs` | WCAG contrast for every theme |
| `smoke.mjs` | 115 feature checks, phone + desktop |
| `attack.mjs` | 27 break-it scenarios |
| `journey.mjs` | 183 checks across a simulated 4 months of daily use |
| `endpoint.mjs` | clicks like a real user, checks sounds and settings persistence, no outbound requests, offline mode, app-only behaviour |

Run with `npm run test:all` (website, port 8765) and `npm run test:app` (app bundle, port 8766).
Not yet tested: a real Android phone, Firefox and WebKit/Safari.

## Things I noticed (worth fixing)

1. **105 files show as "modified" but have no content changes.** These are file-mode changes only (`100644 → 100755`), probably from the folder being mounted or copied. Fix: `git config core.fileMode false`, but keep `gradlew` executable with `git update-index --chmod=+x android/gradlew`.
2. **`app-debug.apk` (4.5 MB) sits untracked in the project root.** It isn't in `.gitignore` or `.vercelignore`, so a `git add .` would commit it. A `vercel` CLI deploy from this folder would also **publish it on the live site**. Add `*.apk` / `*.aab` to both files, or move the APK out.
3. **The studio email is in the public JS** (`js/config.js`). It isn't shown on any page, as the README says, but anyone who views the source can read it and scrapers can harvest it. If spam is the worry, use a form or a forwarding alias.
4. **The README says "8 mates" / "8 themes"** (Quick tour step 3 and the contrast-check comment). The code has **7** (Mon–Sun).
5. The Android test stubs are still the Capacitor template ones (`com.getcapacitor.myapp`). This is harmless but untidy.
6. Only Chromium has been tested. Before release, run the Firefox and WebKit smoke tests and install on a real Android phone.

## How to run

```bash
python serve.py                 # website → http://localhost:8000
npm ci && npm run build:web     # app bundle → dist/
npm run android:debug           # APK (needs Android SDK + JDK 21), or push to GitHub and take the CI artifact
```
