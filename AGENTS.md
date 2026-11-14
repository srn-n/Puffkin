# Puffkin — project context for coding agents

> **Read this whole file before changing anything.**
> Codex and other agents read `AGENTS.md` automatically. `CLAUDE.md` points here too.
>
> **Every change must update this file.** Add an entry to the [Update log](#14-update-log) and fix any section the change makes out of date. Do this in the same change as the code. A change without an AGENTS.md update is not finished.

---

## 1. What Puffkin is

Puffkin is a cute, kind, **privacy-first period-tracking companion** by **Simply Made Studio** (owner: Samiur Rahman, Sydney). It ships as:

- a **static website / installable PWA** (offline via a service worker), hosted on **Vercel**;
- an **Android app**: the same web code wrapped with **Capacitor 8**, published on Google Play as **Puffkin: Cute Period Tracker** (`com.simplymadestudio.puffkin`, no INTERNET permission).

It combines period logging and cautious cycle estimates with a cosy virtual-pet layer:

- **7 animal "mates"**, one per weekday, each re-themes the whole app;
- a touchable mate on Today (Talking Tom-style), with per-mate sounds and vibration;
- calming activities and mini-games;
- a cited health guide, a section for partners, and a products-by-country page.

All user data stays on the device.

- **Repo:** https://github.com/srn-n/Puffkin (branch `main`)
- **Local folder:** `C:\Working Projects\PuffkinWeb`
- **Release folder (not git):** `C:\Working Projects\PuffkinApp`: upload key (`keys\`), store graphics, signed builds, `PLAY-STORE-UPLOAD.md`, `HANDOVER.md`, `PLAY-CHECKLIST.md`. Upload cert SHA-256 `20:72:FD:61:19:F1:44:8F:9E:E8:50:92:8B:FA:A6:5B:58:27:0E:78:A6:39:EC:BD:6D:0D:76:1E:51:90:42:29`.
- **Current state:** **1.6.0 (versionCode 3)** in the working tree, waiting for the owner's push; then the GitHub artifact gets signed into `PuffkinApp` (replacing 1.5.0). 1.5.0 (code 2, `a5dd6f1`) was signed but never uploaded. Nothing is on Play yet (codes 1 and 2 were built but never uploaded). See [§15 Releasing](#15-releasing-and-release-history) and the [Update log](#14-update-log).
- **Task source:** Notion → Tasks database (Status: Not started / Up next / In progress / Done). Tasks whose **Project** relation is the "Puffkin" project page are this app's backlog; other tasks there belong to other apps (Islam Everyday, Bouncy Calculator…). When asked to "do the Up next tasks", do those and set them to Done.

---

## 2. Non-negotiable rules

1. **No network for user data.**
   - No POST requests, analytics, ads, trackers or third-party resources: no CDNs, Google Fonts or remote images.
   - Entries live only in `localStorage`.
   - The CSP is `connect-src 'self'`. Don't loosen it.
2. **Never trust stored or imported data.** Everything goes through `sanitize()` in `js/store.js`. When you add a new field, add it to `DEFAULT()` and validate it in `sanitize()`.
3. **Escape all user text** with `esc()` from `js/ui.js` before putting it in `innerHTML`.
4. **No guilt mechanics.**
   - No streaks to lose and no sad or needy mates.
   - Pain, heavy flow and low mood always get calm, gentle responses.
5. **Health honesty.**
   - No estimate before 2 periods are logged.
   - Show ranges, not single dates.
   - Always say that estimates **can't be used as contraception**.
   - Factual health content must have sources.
6. **Accessibility.**
   - WCAG AA contrast on all 7 themes (`tests/contrast-check.mjs`).
   - Never use colour alone to convey meaning.
   - Keep keyboard paths working.
   - Respect Minimal motion, `prefers-reduced-motion` and the Simple vibe.
7. **Keep the existing animations the owner likes.**
   - Keep the springy page entrance, including on **load and refresh**.
   - Keep the splash/loading screen.
   - Keep the hero entrance.
   - Fix glitches without removing animations. **Ask before removing any visual behaviour.**
8. **The studio email is never printed on the page.** It lives in `js/config.js` and is only used to pre-address the feedback email.
9. **Git:** don't commit or push unless the owner asks; he pushes himself. Give him the `git add / commit / push` commands at the end. **Don't add AI co-author trailers** (`Co-Authored-By: …`, `Claude-Session: …`) to commit messages. The owner removed these from history on purpose.
10. **Don't commit build output:** `*.apk`, `*.aab`, `dist/`, `android/app/build/`, keystores (`*.jks`). These are already in `.gitignore`.
11. **The upload key stays in `C:\Working Projects\PuffkinApp\keys`.** Never copy it into the repo, to GitHub (no signing secrets), or anywhere else; never print its password. Sign by reading it in place (§15). Delete any temporary file made while signing.
12. **Every update ships with a Markdown record** (same as Bouncy Calculator):
    - app changes (version bump) → `docs/releases/<version>.md` from `docs/releases/_TEMPLATE.md`, starting with a short summary of every previous release;
    - changes with no version bump (docs, tooling, CI) → `docs/changes/YYYY-MM-DD-<topic>.md`;
    - then this file (§1 current state, §14 update log, §15 history) and the README.
13. **Clean up superseded files** after a release: the previous version's AAB/APK in `PuffkinApp`, downloaded CI zips, temporary copies.

---

## 3. Stack

| Layer | Choice |
|---|---|
| UI | Vanilla JS ES modules. No framework, and **no build step for the website** |
| Styles | One file: `css/app.css` (~1,500 lines, "felt & stitches" design system). Later rules override earlier ones, and newer sections are appended at the end with banner comments |
| Fonts | Fredoka + Nunito, self-hosted woff2 in `assets/fonts/` (SIL OFL) |
| Art | All mates/icons are SVG generated in JS (`js/characters.js`, `js/icons.js`) |
| Sound | Synthesised live with the Web Audio API (`js/sound.js`). There are no audio files |
| Vibration | `navigator.vibrate` (Android browsers + the app; iOS doesn't support it) |
| Storage | `localStorage` |
| Offline | `sw.js`: network-first, with an allow-listed cache |
| Mobile | Capacitor 8 → Android (minSdk 24, target/compile 36, JDK 21) |
| Local server | `serve.py`: hardened static server with a file allow-list and security headers |
| Hosting | Vercel (`vercel.json`, `.vercelignore`) |
| Tests | Playwright (Chromium) + Node scripts in `tests/` |
| CI | `.github/workflows/web-tests.yml` (all tests + `npm audit`) and `android.yml` (signed AAB + APK for Play when the `ANDROID_*` secrets exist) |

Node ≥ 22. Python 3 for `serve.py`.

---

## 4. Run, build, test

```bash
python serve.py                    # website → http://localhost:8000
python serve.py --port 8765        # port the tests expect
npm ci                             # once (Capacitor CLI; Playwright is installed separately)
npm install --no-save playwright@1.63.0 && npx playwright install chromium

npm run test:all                   # contrast + smoke + attack + journey + endpoint (website)
npm run build:web                  # dist/ = app bundle (no SW, app-only CSP)
python serve.py --dir dist --port 8766
npm run test:app                   # endpoint + native + attack + journey against the app bundle
npm run store:art                  # Play icon, feature graphic, 8 screenshots → release/store/ (needs :8766)

npm run android:sync               # build:web + cap sync android
npm run android:debug              # debug APK (needs Android SDK + JDK 21)
build-release.cmd                  # Windows: build + sign → ..\PuffkinApp\Puffkin-<ver>.aab/.apk (key read in place)
npm run android:icons              # launcher icons/splash from assets/icon.svg
```

Expected results:

| Suite | Result |
|---|---|
| contrast | all themes pass |
| `smoke.mjs` | **142/142** |
| `attack.mjs` | **27/27** |
| `journey.mjs` | 183 checks |
| `endpoint.mjs` | **28/28** web, **30/30** app |
| `native.mjs` | **31/31** (app bundle) |

- `journey.mjs` currently ends **181/183**: "hearts earned over months (xp=0)" and "days played tracked" fail on unchanged v1.3 code too (checked 14 Nov 2026 against a clean checkout). The Snack Stack play loop under the fake clock no longer earns hearts. Not a v1.4 regression; open item in §12.
- In some sandboxes, the journey test's headless Chromium crashes partway through (around simulated day 70–100) on unchanged code too. That's environmental, not an app bug; CI runs it properly.
- Debug sound log: `localStorage['puffkin.debug']='1'`. Every sound and vibration then appears in `window.__pmSounds` as `name:played|blocked`, e.g. `part-belly-cat:played` or `buzz-belly-cat:played`.

---

## 5. Repo map

```
index.html            app shell; CSP <meta>; splash markup; loads preload.js then app.js
css/app.css           whole design system + all animations (see §7)
sw.js                 service worker; FILES list + CACHE name (bump on every public-file change)
manifest.webmanifest  PWA manifest
serve.py              local server (allow-list: / index.html manifest sw.js + /css/ /js/ /assets/)
vercel.json           live-site security headers
.vercelignore         keeps tests/scripts/android/docs/apk out of deploys
capacitor.config.json Capacitor (appId com.simplymadestudio.puffkin, webDir dist, logging off, SystemBars insets → CSS vars)
build-release.cmd     Windows: unsigned build, then signs in place with ..\PuffkinApp\keys → ..\PuffkinApp\Puffkin-<ver>.aab/.apk
docs/releases/        one record per app version (<version>.md, from _TEMPLATE.md)
docs/changes/         records for changes with no version bump
keys/                 upload keystore + keystore.properties. NEVER committed (git + vercel ignored)
release/PLAY-RELEASE.md  how to make the upload key, build, check, and release on Google Play
release/store/        LISTING.md (store text + App content answers), icon-512, feature graphic, screenshots/
scripts/make-store-art.mjs  regenerates release/store/ graphics from the app bundle
scripts/build-web.mjs builds dist/: copies public files, swaps in the app CSP, drops sw.js
scripts/make-android-icons.mjs
android/              Capacitor Android project. Manifest removes INTERNET (tools:node="remove"), keeps VIBRATE.
                      Signing reads ../keys/keystore.properties. versionCode/versionName in app/build.gradle
tests/                contrast-check, smoke, attack, journey, endpoint, native (see §11)

js/app.js             router + views (Today, Tracker, Play, Guide, Settings, extras), document-level
                      click/change/submit handlers, nav, sheets, settings UI, boot
js/hero.js            Today hero interactivity: look-at-pointer, touch body parts, petting,
                      dizzy, bubble/window/critter taps, one-tap mood (bindHero)
js/store.js           state, localStorage, sanitize(), period grouping, estimate(), status()
js/themes.js          7 daily mates: colours, personality, lines, toy, food, signature move
js/characters.js      mateSVG() builder (species, expressions, outfits), react(), burst(),
                      partAt() hit-testing for body parts
js/lines.js           greetings, period-day lines, mood reaction scripts
js/ui.js              $/$$, esc(), toast, dialogs, cheer(), expr(), vibe(), motionOn()
js/sound.js           play(name, opts), MATE_SOUND, PART_SOUND, MATE_BUZZ, buzz(part, species)
js/insights.js        phase plan, expected-vs-actual, charts, patterns
js/activities.js      Calm corner (Cozy, Breathe, Petal Match, Heart check-in); MOODS
js/games.js           Game garden (Snack Time, Dress Up, Sprout Garden, Treat Catch, Bubble Pop,
                      Mate Says, Snack Stack, Garden Hop)
js/progress.js        hearts XP → level (cap 20), unlocks, daily challenge
js/guide-content.js   guide topics, sources, quiz
js/partners.js        For guys & partners + Partner Academy
js/products.js        products by country (70 countries); productsView(main, tabsHTML)
js/legal.js           About / Terms / Privacy (Android: no internet permission, VIBRATE only)
js/feedback.js        feedback saved on device; copy/download/email
js/onboarding.js      first-visit welcome: hello → vibe → girl/guy (skippable) → name (empty = cute nickname)
js/nicknames.js       randomNickname(gender, avoid): girl / guy / neutral "Adjective Noun" nicknames
js/buddy.js           bottom-right corner buddy + 10-minute check-in; genie() minimises the chat into the buddy on close
js/splash.js          5 s loading screen, once per visit (sessionStorage puffkin.splash)
js/preload.js         paints theme colours before first frame; adds html.no-splash on revisit
js/platform.js        IS_APP (Capacitor or meta puffkin-platform=app)
js/native.js          app only: html.native, Android Back button (backTarget(), dialogs first, Today → minimize)
js/config.js          studio info + feedback email (never displayed)
js/icons.js           icon set, flow glyphs, flowers
```

---

## 6. Architecture

### Routing (`js/app.js`, `route()`)

- **Hash routes:** `#/today`, `#/tracker[/insights]`, `#/play[/garden|/<activity>]`, `#/guide[/partners|/<topic>]`, `#/products`, `#/settings`, `#/feedback`, `#/about`, `#/terms`, `#/privacy`.
- Only known routes are accepted. Guard against `__proto__`/`constructor`.
- **Nav** has 5 items: Today, Tracker, Play, Guide, Settings. **Products lives under Guide** as a third tab (`guideTabs('you'|'partners'|'products')`). The `UNDER` map in `route()` makes `#/products` highlight Guide.
- How a page arrives depends on what changed (the `lastRoute = { hash, section }` comparison):

| What happened | Class on `main > .page` | Effect |
|---|---|---|
| A new section, or first load/refresh | `.page.enter` | full springy entrance |
| A tab change inside a section where both pages have `.play-tabs` | `.page.enter-tab` | content slides in; `--dir` is -1/1 from the tab index |
| The same hash re-rendered (save, setting, storage sync, hourly refresh) | none | no animation, scroll position kept |

- **Navigation (1.6.0):** tabs are Today · Tracker · Play · **More** (`NAV`). Guide (+ Partners/Products tabs), Settings, Feedback, About, Terms and Privacy are reached from the More page (`more()`) and keep More highlighted (`UNDER_MORE`). Android Back from them goes to `#/more` (`backTarget()` in `js/native.js`).
- `route()` sets `data-section` on `<html>` (today, tracker, play, guide, settings, about…). CSS uses it to treat sections differently; e.g. the app-only compact typography skips Play.
- **App vs website:** `js/native.js` adds `html.native` in the app bundle. App-only styling goes under `html.native` (safe areas; on phones: lighter headings, Tracker mate 46 px in the header's top-right corner, Insights/Partners/Products/About mates 64 px floated top-right, no mate in the Guide intro or the Settings mate card). Today's hero mate is untouched. The website keeps its layout. The website must look the same as before.
- **Day bar (Today / Tracker):** period segments get `data-flow` + `.fill` like the calendar (no drop icons since 1.6.0).
- **Calendar cells:** a logged day has `data-flow` and a `.fill` that rises from the bottom (spotting 14 %, light 34 %, medium 67 %, heavy 100 %), plus `.fill-num`, a white copy of the date clipped to the fill so the number stays readable.
- `markNav(id)` adds `.just` to the nav link only when the section really changes, which drives the icon hop and pill bounce.
- `main.focus({ preventScroll: true })` runs on every route (for screen readers). `#main` has `outline: none` on purpose; see §7.

### Rendering and events

- Views build HTML strings into `main.innerHTML`.
- Interactivity uses `data-*` attributes and **one delegated document `click` listener** in `app.js` (`[data-log]`, `[data-day]`, `[data-poke]`, `[data-theme]`, `[data-sound-test]`, …), plus delegated `change`/`submit` handlers.
- `hero.js` binds its own listeners per render using an `AbortController` (`bindHero(scene, { iso, theme, onMood })`).
- After a re-render, any element-local state is gone. Keep state in `store`.

### State (`js/store.js`)

- localStorage key `puffkin.v1`. Shape (see `DEFAULT()`):
  - `days`: `'YYYY-MM-DD' → { flow, symptoms[], mood, note }`
  - `settings`: theme, themeMode `daily|pinned`, vibe `engaging|funny|balanced|simple`, motion, solid, name, gender (`''|'female'|'male'`, only used for nickname style), buddy, outfit, country, `sound: { on, volume, ui, mates, games, celebrate, vibrate }`
  - `play`: stickers, garden, plots, best, xp, …
  - `feedback`, `expected`, `expectHistory`, `demo`
- Other keys:
  - `puffkin.paint` / `puffkin.paints`: cached theme colours for pre-paint
  - `puffkin.debug`: sound log
  - sessionStorage `puffkin.splash`: splash already shown
- API: `store.get()`, `getDay()`, `saveDay(iso, entry)`, `lastSaveOk` (false when storage is full or blocked; show a warning, never "Saved!"), `subscribe()`, `onExternalChange()` (two tabs stay in sync), `exportJSON()`, import with validation, `MAX_DAYS = 5000`.
- Estimates:
  - Spotting doesn't start a period, and a single gap day doesn't split one.
  - Uses the mean of up to the last 6 cycles, ignoring cycles under 15 or over 90 days.
  - The window is ±max(2, SD+1), capped at 7.
  - Labels: *first guess*, *rough estimate*, *steadier estimate*.

### Theming

- `data-theme`, `data-mode`, `data-vibe` and `data-motion-resolved` (`minimal` | …) are set on `<html>`.
- CSS custom properties come from `themes.js` and are cached for `preload.js`.
- The theme changes at midnight unless the mate is pinned. Theme swaps use a View Transition (`withTransition`).

---

## 7. Animation and motion rules (learned the hard way — follow them)

1. **Entrance animations must be scoped** to `.page.enter …` or `.page.enter-tab …`. An unscoped entrance animation replays on every re-render and shows up as flashing.
2. Entrance animations use **`animation-fill-mode: backwards`**, not `both`. `both` holds `transform` after the animation ends and kills hover effects.
3. **Hover effects use transitions**, not one-shot `forwards` animations, which snap back on mouse-out and replay on re-render.
4. **One-off "pop" feedback** goes through `.just`: `justPicked(el)` in `app.js` for chips, ratings and theme cards. Never put an animation on a `:checked` or `[aria-pressed]` state, because it replays on every render.
5. The cycle-bar hopper keeps its rhythm across renders with `--jt` (a negative delay derived from `Date.now()`). Use the same trick for any looping animation that gets re-rendered.
6. `#main { overflow-x: clip }`: sliding content must never cause a sideways scrollbar or wobble.
7. **Never style a bare `.today`.** The class `today` is on both the Today page container (`.today.stagger`) and the calendar's today cell (`.day.today`). Use `.today:not(.day)` or `.day.today`.
8. `#main:focus, #main:focus-visible { outline: none }`. Without it, a refresh drew the focus ring as **two coloured vertical side lines**.
9. Every decorative motion respects `html[data-motion-resolved="minimal"]` and `html[data-vibe="simple"]`.
10. Main keyframes: `pk-rise`, `pk-slide`, `pk-title`, `pk-tab`, `pk-pill` (pages); `mate-drop`, `bubble-in`, `hm-in`, `seg-in` (hero/journey); `hit-*` (body-part reactions).

---

## 8. The 7 daily mates

| Day | id | Mate | Species | Theme | Sound family (`MATE_SOUND`) | Vibration `[buzz ms, gap ms]` (`MATE_BUZZ`) |
|---|---|---|---|---|---|---|
| Mon | `mochi` | Mochi | panda | Bamboo Morning | deep, slow, soft hum (220 Hz, triangle) | `[35, 70]` slow and soft |
| Tue | `pudding` | Pudding | cat | Peach Parlour | mews (620 Hz, triangle + meow) | `[12, 18]` purry |
| Wed | `bingsu` | Bingsu | puppy | Snow-Cone Sky | bouncy yaps (700 Hz, square + arf) | `[25, 35]` bouncy |
| Thu | `macaron` | Macaron | deer | Rose Meadow | chimes (1180 Hz, sine + bell) | `[10, 60]` delicate |
| Fri | `dango` | Dango | teddy | Honey Picnic | warm rumbles (165 Hz, triangle + sub) | `[60, 60]` big hug |
| Sat | `mallow` | Mallow | bunny | Cloud Garden | tiny squeaks (1400 Hz, sine, fast) | `[8, 25]` quick taps |
| Sun | `yuzu` | Yuzu | fox | Citrus Grove | bright yips (880 Hz, triangle + yip) | `[20, 30]` swishy |

Theme ids are validated in `store.js` (`THEME_IDS`). If you add a mate, update `themes.js`, `THEME_IDS`, `characters.js` (species + `EARS`/`TAIL` hit zones), `MATE_SOUND`, `MATE_BUZZ`, `MATE_LINES` in `hero.js` and this table.

---

## 9. Touchable mate (Today hero)

- **Hit-testing:** `partAt(svg, clientX, clientY)` in `characters.js` maps the tap into the mate's **200 × 220 viewBox** and returns `{ part, side }`.
  - Check order: nose → mouth → eyes → cheeks → ears/antlers (per species) → arms → feet → tail (cat/fox/puppy/bunny only) → head → belly.
  - Cheeks are checked before ears because the puppy's ears hang behind its cheeks.
- **SVG part classes:** `m-head`, `m-ear-l/r` (all species), `m-antlers` (deer), `m-eyes`, `m-nose`, `m-mouth`, `m-cheek-l/r`, `m-arm-l/r`, `m-body`, `m-belly`, `m-foot-l/r`, `m-tail`, `m-all`.
- **Reaction:** `hero.js` `touch(part, side)`:
  - sets `svg.dataset.hit = part` and `dataset.side = 'l'|'r'`; CSS `.mate[data-hit="…"]` runs the `hit-*` animation on that part only;
  - sets an expression and a burst;
  - picks a line from `LINES[engaging|funny][part]`, or 50% of the time from `MATE_LINES[species][part]`;
  - plays `play('part', { part, species })` and calls `buzz(part, species)`.
- **Dizzy:** 7 taps within 2.2 s.
- **Petting:** side-to-side stroke with ≥3 direction flips. It plays the `pet` sound and buzz.
- **Keyboard:** Enter/Space on the mate does the random whole-body move (`[data-poke]` handler in `app.js`). Part touches stop propagation.
- **Simple vibe:** no part sounds and no animations. Vibration still follows its own switch.
- **Vibration:** `buzz()` checks `settings.sound.vibrate !== false`, `!document.hidden` and support for `navigator.vibrate`. Total pattern length is capped at 600 ms. Vibration is **on by default and independent of the sound master switch**.
- **Sound:** on by default. Browsers only start audio after the first user gesture.

---

## 10. Security

- **CSP is defined in three places; keep them in sync:**
  - the `<meta>` tag in `index.html`
  - `SECURITY_HEADERS` in `serve.py`
  - `vercel.json`
- The app bundle gets its own CSP in `scripts/build-web.mjs`. It allows `'unsafe-inline'` scripts for Capacitor's bridge and `worker-src 'none'`.
- Other headers: `X-Frame-Options DENY`, `nosniff`, `Referrer-Policy no-referrer`, a locked-down `Permissions-Policy`, `COOP same-origin`.
- **Adding a public file:**
  - add it to `FILES` in `sw.js` and **bump `CACHE`** (currently `puffkin-v17`);
  - make sure it sits under `/css/`, `/js/` or `/assets/`, otherwise `serve.py` will 404 it.
- **Android:** `allowBackup=false` plus data-extraction rules, no cleartext traffic, WebView debugging off, FileProvider not exported. Permissions: **`VIBRATE` only**. Capacitor's `INTERNET` is stripped in the manifest; the app loads its files locally and must never need the network. CI fails if INTERNET comes back. External links (guide sources, products) open in the phone's browser.
- **Signing:** builds are unsigned everywhere (Gradle has no signing config). They are signed only on the owner's PC with `PuffkinApp\keys\puffkin-upload.jks`, read in place (§15). No GitHub secrets. Never commit or upload keys, `.apk` or `.aab` files.

---

## 11. Tests

| File | What it covers |
|---|---|
| `tests/contrast-check.mjs` | WCAG contrast for every theme |
| `tests/smoke.mjs` | Feature checks on phone + desktop: nav (5 items), Guide → Products tab, hero mood tap/clear, bubble tap, body-part touches + vibration, hover eases back, re-render doesn't replay entrances, refresh has no focus-ring lines, section/tab transitions, corner buddy never covers end-of-page text, … |
| `tests/attack.mjs` | XSS through inputs, tampered/huge backups, crafted URLs, full/blocked storage, two tabs, time zones/DST, 280 px screens, server path traversal/headers |
| `tests/journey.mjs` | 4 simulated months of daily use with a moving clock |
| `tests/native.mjs` | App bundle with a stand-in Capacitor bridge: Back button routes (sub-page → section, extras → Settings, section → Today, Today → minimize), dialogs close first, onboarding steps back, app-only small page mates and lighter headings (Play unchanged), safe-area insets on the top bar and tab bar |
| `tests/endpoint.mjs` | Clicks like a user. Checks which sounds played, that Settings → Sounds & vibration works and persists, that nothing contacts another server, offline mode and app-only behaviour. Lines starting `buzz-` don't count as sound |

Selectors the tests depend on (don't rename without updating the tests): `.day[data-flow] > .fill`, `.buddy-panel.closing`, `[data-cal-mate]`, `.guide-intro .mate`, `[data-log]`, `[data-qmood]`, `[data-bubble]`, `.scene-mate .mate` (+ `data-hit`), `.ptab`, `.rail/.tabbar [data-nav]`, `.today-log`, `[data-sound-test]`, `#snd-volume`, `input[name="snd-*"]`, `#expect-date`, `.day`, `.day.today`, `dialog label.choice`, onboarding `[data-next]`, `[data-gender]`, `#ob-name`, `.ob-suggest`, `[data-reroll]`, `[data-done]`, Settings `[data-nickname]`.

---

## 12. Known issues and open items

- Only **Chromium** has been tested automatically. Run the smoke test with `firefox` / `webkit` on a PC, and test on a real Android phone and an iPhone (no vibration there).
- Versions: `package.json`, `js/config.js` and Android `versionName` are **1.5.0**; `versionCode` is **2**. For every Play upload raise `versionCode` by 1 and keep the three version names equal (§15).
- **Not yet checked on a real phone:** the app without INTERNET, the Back button, safe areas under the status/gesture bars, vibration. Checklist in `release/PLAY-RELEASE.md` §3.
- Journey test: 2 Play-progress checks fail on v1.3 code too (§4).
- `js/config.js` contains the studio email. It isn't displayed, but anyone can read it in the page source.
- Android test stubs are still the Capacitor template (`com.getcapacitor.myapp`).
- `android/gradle/wrapper/gradle-wrapper.properties` has an uncommitted local change made by the owner. Leave it alone unless asked.
- `app-debug.apk` sits in the repo root. It's ignored by git and Vercel; don't commit it.

---

## 13. How to work on this repo (checklist for every task)

1. Read this file and the relevant README section.
2. Make the change, following §2 and §7.
3. If any public file changed (html/css/js/assets/manifest), **bump `CACHE` in `sw.js`**.
4. Run the tests (§4) and fix regressions. Add a smoke or endpoint check for new behaviour.
5. Update the docs:
   - **AGENTS.md:** add an [Update log](#14-update-log) entry (date, what, why, files, test results), and update any affected section (repo map, mates table, rules, known issues).
   - **README.md:** add or update the user-facing "what's new" section.
   - **Release record:** `docs/releases/<version>.md` for a version bump, otherwise `docs/changes/YYYY-MM-DD-<topic>.md` (§2 rule 12).
6. Don't commit. Give the owner the git commands, for example:
   ```bash
   git add <files>
   git commit -m "<short summary>"
   git push origin main
   ```
7. If a request is ambiguous (e.g. "those two bars"), **ask or confirm with a screenshot first**. Don't guess and remove features.

---

## 14. Update log

Newest first. Every change adds an entry here.

### 2026-11-15 — 1.6.0 (code 3): six Notion tasks after testing 1.5.0 on a phone
Record: `docs/releases/1.6.0.md`.
- **More tab:** Today · Tracker · Play · More; Guide, Products, Settings (and Feedback, About, Terms, Privacy) live on the new More page and keep More highlighted; Back from them → More.
- **Day bar fills by flow** (Today / Tracker): no more full blocks with drop icons; legend "Period day (fills up with your flow)".
- **Buddy close smoother:** 560 ms ease-in-out minimise that moves from the first frame (was an accelerating 440 ms curve that looked like a jump).
- **App layout:** Tracker mate 46 px in the header's top-right corner; Insights mate top-right; no mate in the Guide intro or the Settings mate card; Guide tabs fit the width on phones (the chosen tab no longer presses into the box edge).
- Version 1.6.0 / code 3. `sw.js` CACHE → `puffkin-v17`. Tests: smoke 142/142, native 31/31, attack 27/27 web + app, endpoint 28/28 + 30/30, contrast pass.

### 2026-11-14 — 1.5.0 (code 2): Notion "Up next" tasks + Bouncy Calculator build flow
Record: `docs/releases/1.5.0.md` and `docs/changes/2026-11-14-build-flow.md`.
- **Calendar fills by flow** (Notion): logged days fill from the bottom by flow (heavy full, medium 2/3, light 1/3, spotting a sliver) instead of drop icons; the date turns white where the fill covers it; the fill rises on save; legend shows the four levels. `js/app.js`, `css/app.css`.
- **Corner buddy minimises** (Notion): closing the chat squeezes it down into the buddy like a macOS window going into the Dock (`genie()` in `js/buddy.js`), for every way it closes, including redraws (a copy is minimised). Opening unchanged; reduced motion instant.
- **App only, compact page tops** (Notion): under `html.native` on phones, the page mates are small: 58 px beside the Tracker title, 64 px in the top-right corner of the Guide / Partners / Products / Settings / About cards with the text flowing around them (Insights keeps a 64 px mate on the left), and headings/bold text are lighter. `data-section` keeps Play untouched; the website and the Today hero are unchanged.
- **Build flow like Bouncy Calculator:** CI builds unsigned files + `apksigner.jar` + `SHA256SUMS.txt`; no GitHub secrets; Gradle has no signing config; signing only on the owner's PC with the key read in place (`build-release.cmd` or Claude). `GITHUB-SECRETS.txt` emptied. Release records (`docs/releases/`, `docs/changes/`), house rules 11–13 in §2, §15 Releasing + history, `PuffkinApp\PLAY-STORE-UPLOAD.md`.
- Version 1.5.0 / code 2 (`build.gradle`, `package.json`, lockfile, `js/config.js`). `sw.js` CACHE → `puffkin-v16`.
- Tests: smoke 139/139 (new: fill levels, buddy minimise), native 27/27 (new: app compact tops, mate top-right on Guide, Play unchanged), attack 27/27 web + app, endpoint 28/28 web + 30/30 app, contrast pass.

### 2026-11-14 — v1.4: Google Play release prepared
Modelled on the owner's Islam Everyday (CI signing secrets, `keys/keystore.properties`, `build-release.cmd`, PLAY-CHECKLIST) and Bouncy Calculator (no INTERNET, `release/store/LISTING.md` + graphics) repos. Owner's answers: app ID `com.simplymadestudio.puffkin`, remove INTERNET, Play name "Puffkin: Cute Period Tracker".
- **App identity:** `com.simplymadestudio.puffkin` everywhere (capacitor.config.json, build.gradle namespace/applicationId, strings.xml, `MainActivity` moved to `java/com/simplymadestudio/puffkin/`). versionCode 1, versionName 1.3.0.
- **No INTERNET permission:** `AndroidManifest.xml` removes it with `tools:node="remove"`; only `VIBRATE`. Privacy policy (`js/legal.js`) updated to say so. Verified with `aapt2 dump badging` on the release APK.
- **Android Back button** (`js/native.js`, new, added to `sw.js` FILES): open dialog closes first (onboarding steps back), then the buddy menu, then sub-page → section, Products → Guide, About/Terms/Privacy/Feedback → Settings, section → Today, Today → app goes to the background. Uses `window.Capacitor.addListener` / `nativePromise` directly (no bundler), with `@capacitor/app` added to package.json.
- **Edge-to-edge (target SDK 36):** SystemBars `insetsHandling: "css"`; `css/app.css` "v1.4 — safe areas" block pads the top bar, tab bar, sheets, rail, buddy and toasts by `--safe-area-inset-*` (falls back to `env()`, then 0). Website looks unchanged (insets are 0).
- **Native polish:** `res/values/colors.xml` (was missing; styles referenced it), light themes, Android 12 splash uses the mint ground + launcher foreground, Capacitor logging off.
- **Signing + CI:** `android/app/build.gradle` signs release builds from `keys/keystore.properties` when present (old `PUFFKIN_*` env signing removed). `.github/workflows/android.yml` rewritten: SDK 36, `npm run android:sync`, writes `keys/` from the `ANDROID_*` secrets, `bundleRelease assembleRelease`, fails if INTERNET is present, outputs `Puffkin-<ver>-<code>-signed|unsigned.aab/.apk` + SHA256SUMS as artifact `puffkin-android`, deletes keys. No more debug-APK artifact. `build-release.cmd` does the same locally on Windows into `release/out/`.
- **Play docs + art:** `release/PLAY-RELEASE.md` (upload key, secrets, checks, Play Console steps incl. Health apps declaration and the 12-tester / 14-day closed test), `release/store/LISTING.md` (name, short + full description, App content answers: no ads, no data collected, 13+, Period tracking), and `scripts/make-store-art.mjs` → `icon-512.png`, `feature-graphic-1024x500.png`, 8 screenshots at 1080×2160.
- Ignores: `keys/`, `release/out/` (git); `keys`, `release` (vercel).
- Tests: new `tests/native.mjs` 22/22 (in `test:app`). Smoke 137/137, attack 27/27 (web + app), endpoint 28/28 web, 30/30 app, contrast pass. Journey 181/183, same 2 failures on clean v1.3 (§4). Release build verified with a throwaway key (apksigner + jarsigner OK, key deleted).
- `sw.js` CACHE → `puffkin-v15`.
- **Release folder** `C:\Working Projects\PuffkinApp` set up like IslamEverydayApp: upload key generated on the owner's PC (`keys\puffkin-upload.jks`, PKCS12 RSA 4096, alias `upload`, password in `keystore.properties`, values for the GitHub secrets in `GITHUB-SECRETS.txt`), first signed build `Puffkin-1.3.0-1-signed.aab/.apk` + SHA256SUMS (apksigner/jarsigner OK, permissions VIBRATE only), store kit copy, README, PLAY-CHECKLIST, HANDOVER. GitHub secrets not set yet.
- **Key replaced the same day (owner's choice):** the first upload key had been copied to Claude's build machine once. A new one was generated on the owner's PC, and the build was compiled unsigned in the cloud and signed on the PC (AAB: apksig v1/JAR signature, APK: apksigner v2+v3), so the current key has never left the PC. Upload cert SHA-256 now `20:72:FD:…:42:29` (full value in §1). Never uploaded the old one to Play.

### 2026-11-13 — v1.3: girl/guy step, cute default nicknames, today's calendar cell shows its flow
Notion "Up next" tasks (Projects → Puffkin → Tasks):
- **Ask girl or guy before the name (onboarding).** New step 3 of 4, "Are you a girl or a guy?", with 👧 Girl / 👦 Guy cards. Tapping one saves `settings.gender` (`'female'|'male'`) and moves on after 380 ms. There's also a quiet **Skip**, which gives neutral nicknames (`gender: ''`). The Skip was the agent's addition so nobody is forced to answer; remove it if the owner doesn't want it.
- **Random cute nickname if no name is entered.** New `js/nicknames.js` → `randomNickname(gender, avoid)` returns an "Adjective Noun" from girl, guy or neutral word lists (e.g. "Peachy Muffin", "Chill Pancake", "Snuggly Noodle"). The name step tells the user in advance which nickname they'll get, and 🎲 rolls another. Leaving the name empty saves the shown nickname and shows a toast. Settings → "What should your mates call you?" gains a 🎲 button (`[data-nickname]`), and a "Nickname style" choice (Girl / Guy / Neutral, `input[name="gender"]`) was added.
- **Calendar: today's cell shows the logged flow.** Two causes:
  - The today ring was a 3px border inside the cell, which shrank it. It's now an outline just outside the cell.
  - **A v1.1 selector leak:** the Today page container's rule `.today { align-items: stretch }` also matched the calendar cell `.day.today`, which pushed the drops left where they were clipped. Those rules are now scoped to `.today:not(.day)`, and `.day.today` pins `display:flex; align-items:center`. **Lesson: the class `today` exists on both the Today page container and the calendar cell. Never style a bare `.today`.**
- Files: `js/nicknames.js` (new, added to `sw.js` FILES), `js/onboarding.js`, `js/app.js` (settings field + `[data-nickname]` handler), `js/store.js` (`gender` in `DEFAULT()` + `sanitize()`), `js/legal.js` (privacy: the girl/guy answer is stored locally, only for the nickname style), `css/app.css` (v1.3 sections), `tests/smoke.mjs` (onboarding with the gender step, empty name → nickname, 🎲, calendar today cell), `tests/journey.mjs` (onboarding has 4 steps now).
- `sw.js` CACHE → `puffkin-v14`. Smoke 137/137, attack 27/27, endpoint 28/28. Journey passed onboarding and 100 simulated days before the sandbox's usual browser crash.

### 2026-11-13 — v1.2.1: corner buddy no longer covers page text (QA report P2)
- **Bug (browser QA, live site, 412 × 548):** the fixed corner buddy covered the last line of Guide → Partners (the Partner Academy note). The same happened at the end of Guide, Products, Tracker and About on phones and tablets: the page's bottom padding only allowed for the tab bar, while the buddy floats higher (up to 166 px from the bottom on phones, 180 px on tablets).
- **Fix (`css/app.css`, appended section "v1.2.1"):** while the buddy is on the page (`body:has(> #buddy)`), `main` gets bottom padding for the buddy's footprint: phones `nav-h + 30 + 60 + 20`, tablets `nav-h + 30 + 74 + 20`, desktop `22 + 74 + 24`. When the buddy is hidden (Simple vibe, turned off, in games), `#buddy` is removed, so no extra space is added. No visual change apart from the extra end-of-page space.
- **Tests (`tests/smoke.mjs`):**
  - New check: at 412 × 548, no text under the buddy at the end of Partners, Guide, Products, Tracker or About.
  - Fixed a date-dependent test bug: after logging a past range, the calendar intentionally shows that range's month, and the test assumed today's cell was still visible (it failed on 13 Nov). The test now steps forward to the current month first.
- `sw.js` CACHE → `puffkin-v13`. Smoke 131/131, attack 27/27, endpoint 28/28.

### 2026-11-10 — AGENTS.md added
- Added this file (full project context for Codex and other agents) and `CLAUDE.md` (a pointer here). `PROJECT_OVERVIEW.md` now points here too.
- From now on, every update must also update AGENTS.md (§13).

### 2026-11-08 — v1.2: touchable mates, per-mate sounds and vibration (`83eeea8`)
- Tap individual body parts (nose, mouth, eyes, cheeks, head, ears/antlers, arms, belly, feet, tail); left/right where it applies. Dizzy after 7 quick taps. Talking Tom-style.
- 7 sound families (`MATE_SOUND`) and 7 vibration rhythms (`MATE_BUZZ`). Sound and vibration are on by default, and vibration has its own switch in Settings → Sounds & vibration.
- `characters.js`: part classes for every species + `partAt()`. `sound.js`: `part` sounds + `buzz()`. `store.js`: `sound.vibrate`. `AndroidManifest.xml`: `VIBRATE`. `legal.js`: privacy text.
- Fixes along the way:
  - On the puppy, tapping a cheek counted as the ear (fixed by checking cheeks first).
  - Removed the dizzy eye-spin (it swapped the eyes).
  - The endpoint test now ignores `buzz-` entries.
  - The hover test samples inside the page.
- Tests: smoke 130/130, attack 27/27, endpoint 28/28.

### 2026-11-08 — Focus-ring "side lines" fixed; load animation restored (`a0a5e00`)
- The "two bars on refresh" were the `:focus-visible` outline on `#main` (focused programmatically on load). Fix: `#main { outline: none }`.
- Reverted `1117219`, which had wrongly removed the load/refresh entrance animation after guessing what "two bars" meant. **Lesson: confirm ambiguous reports before changing behaviour.**

### 2026-11-08 — Punchy page and tab transitions (`72b19a3`)
- `pk-rise` springy entrance block by block on section change; `pk-slide` direction-aware slide on tab switch; nav pill bounce.
- `#main overflow-x: clip` (it was a 13 px horizontal wobble on phones).

### 2026-11-07 — v1.1: calmer layout, interactive hero, animation flashing fixed (`2c4a0e7`)
- Today went from 8 blocks to 3: hero, cycle card and today card. Play's stat cards became 1 card, and the sticker shelf and garden share 1. Products moved under Guide (the nav has 5 items).
- New `js/hero.js`: look-at-pointer, stroke to pet, one-tap mood strip, bubble/window/critter taps.
- Flashing fix: entrances only on real navigation; same-hash re-render is static and keeps scroll; hover uses transitions; `.just` one-off pops.
- Repo hygiene: `*.apk`/`*.aab` ignored (git + Vercel); README mate count fixed (7); `core.fileMode false`.

### 2026-11-02 — v1.0.0: website + Android app (`4edc486`)
- Synthesised sounds with full Settings control, the hardened Capacitor Android app, security fixes, and CI for the APK and browser tests. The earlier phases (1–4) are described in README.md.

---

## 15. Releasing and release history

### Every app update
1. Bump the version: `versionCode` +1 and `versionName` in `android/app/build.gradle`; the same `versionName` in `package.json` (+ lockfile) and `js/config.js`. Play rejects a versionCode it has seen.
2. Write `docs/releases/<version>.md` from `_TEMPLATE.md` (previous releases summary, what changed and why, checks, files, Play release notes in `<en-AU>` tags, tester email). Update §1, §14, the table below and the README.
3. All tests pass (§4). Bump `CACHE` in `sw.js` if public files changed.
4. Hand over: the owner commits and pushes. Vercel deploys the site; GitHub Actions builds the unsigned `puffkin-android` artifact.

### Signing (after the push, when asked)
The key: `C:\Working Projects\PuffkinApp\keys\puffkin-upload.jks` + `keystore.properties` (`storeFile`, `storePassword`, `keyAlias` = `upload`, `keyPassword`). Read it in place; never copy it.
- **Owner on his PC:** `build-release.cmd` (builds, signs, writes `PuffkinApp\Puffkin-<ver>.aab/.apk` + `SHA256SUMS.txt`).
- **Claude:** download the artifact (or build unsigned), check `sha256sum -c SHA256SUMS.txt`, then on the PC (device shell):
  - AAB: `jarsigner -keystore puffkin-upload.jks -sigalg SHA256withRSA -digestalg SHA-256 app-release.aab upload`. If the shell has no `jarsigner`, `java -jar apksigner.jar sign --min-sdk-version 24 --v1-signing-enabled true --v2-signing-enabled false --v3-signing-enabled false --v4-signing-enabled false …` gives the same JAR signature (used for 1.5.0).
  - APK: `java -jar apksigner.jar sign --ks puffkin-upload.jks --ks-key-alias upload --out Puffkin-<ver>.apk app-release-unsigned.apk`; delete the `.idsig`.
- **Verify:** `jarsigner -verify` says "jar verified"; `apksigner verify --print-certs` shows upload cert SHA-256 `20:72:FD:61:19:F1:44:8F:9E:E8:50:92:8B:FA:A6:5B:58:27:0E:78:A6:39:EC:BD:6D:0D:76:1E:51:90:42:29`; package `com.simplymadestudio.puffkin`, right versionCode/versionName, only permission VIBRATE.
- **Deliver:** `Puffkin-<ver>.aab/.apk` + `SHA256SUMS.txt` in `PuffkinApp`; update `PuffkinApp\PLAY-STORE-UPLOAD.md`; delete the previous version's files, the CI zip and every temporary file.

### Play Console
Closed testing → Create new release → upload the AAB → paste the notes from the release record → Save → Publishing overview → Send changes for review. Store listing text and App content answers: `release/store/LISTING.md` (mirrored in `PuffkinApp\store\`). Personal developer account: 12+ testers opted in for 14 days in a row before applying for Production.

### Release history

| Version | Code | Highlights | Record |
|---|---|---|---|
| 1.3.0 | 1 | Play groundwork (app ID, no INTERNET, Back button, safe areas, store kit). Signed, **never uploaded** | §14 (v1.4) |
| 1.5.0 | 2 | Calendar fills by flow, buddy chat minimises, compact page tops in the app; Bouncy Calculator build flow. Signed, not uploaded | `docs/releases/1.5.0.md` |
| 1.6.0 | 3 | More tab, Day bar fills by flow, smoother buddy close, roomier app pages. **First upload to Play** | `docs/releases/1.6.0.md` |

