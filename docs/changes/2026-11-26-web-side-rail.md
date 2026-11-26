# 26 Nov 2026 — website side rail lists every page

**Asked by the owner:** "On the left side instead of More, list all the options. This way it will look web friendly."

## What changed
- On the **website**, on screens 900 px wide or more, the left rail no longer has a **More** item. It lists every page in three groups:
  - Today · Tracker · Play
  - **Guide:** For you · For guys & partners · Period products
  - **Puffkin:** How Puffkin works · Settings · Send feedback · About the studio
- The page you're on is highlighted in the rail (the same pill and icon hop as before).
- The rail footer keeps today's mate, "Entries stay in this browser only", the studio line and Terms · Privacy. Its extra "Send feedback" link went, because Feedback is in the list now.
- On short screens (under 860 px tall) the rail is a little more compact, so it fits a 1366×768 laptop without scrolling.

## What did not change
- **Phones** (website or app) keep the bottom bar: Today · Tracker · Play · More.
- **The Android app** keeps its rail exactly as before (Today · Tracker · Play · More), including on tablets.
- Because the app behaves the same, the signed **1.0.0 (versionCode 2)** AAB/APK in `PuffkinApp` stays as it is. **No versionCode 3** is needed for this change.

## Technical
- `js/app.js`: `RAIL_WEB`, `railId(view, sub)`; `renderNav()` builds the website rail (links use `data-rail`); `markNav(id, rail)` lights the tab bar and the rail separately.
- `css/app.css`: the "website side rail lists every page" block, all under `html[data-platform="web"]`.
- `sw.js`: cache `puffkin-v22`.
- Tests: `tests/smoke.mjs` (the rail lists all 10 pages with no More, fits 1366×900, and each item lights alone); `tests/native.mjs` (the app rail is unchanged).

## Test results
smoke 164/164 · attack 27/27 · endpoint web 28/28, app 30/30 · native 37/37 · reminders 25/25 · contrast OK · journey 181/183. The journey test fails the same 2 game-timing checks in the app build, which this change doesn't touch, so the failures aren't caused by it.
