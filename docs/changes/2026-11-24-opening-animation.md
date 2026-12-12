# 2026-11-24 — Opening animation optimised and in sync (app stays 1.0.0, versionCode 1)

> **Version rule (owner, 24 Nov 2026):** the app stays **1.0.0 / versionCode 1** until it is first uploaded to Google Play.
> Puffkin is not in the Play Console yet (checked 24 Nov), so the internal builds 1.3.0–1.8.0 (codes 1–5) never reached
> anyone and the version was reset to 1.0.0 / 1. Changes before the first upload are recorded here in `docs/changes/`.

## Earlier internal builds (never uploaded)
- **1.8.0 (code 5), 17 Nov 2026**, record `docs/releases/1.8.0.md`, pushed as `28efe91`, signed in `PuffkinApp` (now
  replaced by this 1.0.0 build):
  - Start-day picker and filled missed days; period reminders in the app.
  - How Puffkin works page; Back goes to the previous page.
  - Buddy in the middle of the bar; swipeable message card; softer opening.
- **1.7.0 (code 4), 15 Nov**, record `docs/releases/1.7.0.md`: buddy in the bottom bar, upcoming mates in the top bar.
- **1.6.0 (code 3)**, **1.5.0 (code 2)**, **1.3.0 (code 1)**: see their records.

## What changed
One Puffkin task marked **Up next** in Notion (17 Nov 2026).

### Opening animation optimised and in sync from the very beginning
- **Asked:** "Opening animation needs to be optimized and sync perfectly from the very beginning."
- **Found** (measured in Chromium with the CPU slowed 4×, phone-sized screen):
  1. **Colour jump.** Android's launch screen is always mint (`#EEF6EC`, `colors.xml` "ground"). The loading screen
     uses today's mate colours, so on 6 days of 7 the colour switched. On the very first launch it was white.
  2. **A dead pause before anything moved.** The 26 JS modules loaded level by level (app → activities → progress →
     sound → store), and the animation started only after all of them had run.
  3. **Stutter at the start.** The animation started while the main thread was still busy. The first frames took
     100–117 ms (6–7 frames), so the mate's pop-in and the letter drops started part-way through. The hidden
     Today page under the splash also kept its 11 idle animations running.
- **Built:**
  - **No colour jump (app):** `preload.js` marks the app (`html.boot-ground`), and the loading screen starts with a
    mint layer the same colour as the launch screen. That layer melts away (0.55 s) while the mate pops in, so
    launch screen → loading screen → today's colours is one smooth blend. The first launch starts on mint too, not
    white. The website is unchanged.
  - **Faster start:** `index.html` now has `<link rel="modulepreload">` for every module, so they are fetched at once
    instead of level by level.
  - **Everything starts together:** `runSplash()` builds the screen first (`.prep` paints the pieces invisibly), then
    `splashReady()` waits for the Fredoka logo font, two painted frames and a quiet moment (never more than 0.9 s).
    Only then do all the animations and the 5-second timer start, on the same frame. Tap-to-skip still works at
    any point.
  - **Less work per frame:** while the splash is up, the page underneath holds still (`html.splashing`, animations
    paused). It starts moving again at the hand-off, where its entrance replays as before. Nothing visible changes.
- **Result (same 4× slowdown):** the animation starts on the first quiet frame, and every later frame is on time
  (before: 100–117 ms stalls in the first 0.3 s). Everything the owner liked is unchanged: the same 5 s length, the
  same pieces and the same melt into the app.

## Tests and checks
- contrast: all themes pass
- `smoke.mjs` **157/157**. New: every JS module is modulepreloaded (none missing or stale); the website doesn't use
  the app-only mint.
- `native.mjs` **36/36**. New: the app starts on the launch-screen mint.
- `attack.mjs` 27/27 web + app. The loading-screen scenario now also checks that the hero, letters and bar start on
  the same frame, that the page underneath is paused while the splash shows, and that it is unpaused afterwards.
- `reminders.mjs` 7/7 · `endpoint.mjs` 28/28 web, 30/30 app
- `journey.mjs`: the same two known Snack Stack fake-clock failures (project notes §12)
- Filmstrip of the app opening: mint → today's colours while the mate pops in, then letters, tagline, family, credit

## Files touched
- `js/preload.js` (`boot-ground`), `js/splash.js` (`prep`, `splashReady()`, `splashing`), `css/app.css` (opening block,
  first-launch mint)
- `index.html` (modulepreload for every module)
- `tests/smoke.mjs`, `tests/native.mjs`, `tests/attack.mjs`
- Version reset to **1.0.0 / code 1**: `android/app/build.gradle`, `package.json`, `package-lock.json`, `js/config.js`
- `sw.js` CACHE → `puffkin-v20`
- this file, `README.md`, and the local `PROJECT_NOTES.md`

## Play Console notes
- Not uploaded yet. This build becomes the **first upload** (1.0.0, code 1). Permissions: VIBRATE, POST_NOTIFICATIONS,
  RECEIVE_BOOT_COMPLETED, WAKE_LOCK; no INTERNET. Data safety: no data collected.

## Play Console release notes (first release)
```
<en-AU>
Hello from Puffkin! Log your period in a couple of taps, meet seven cute mates, and relax with calm games. Everything stays on your phone.
• Pick the day your period started; missed days fill in for you
• Optional gentle reminders during your period
• A "How Puffkin works" guide for every feature
</en-AU>
```
