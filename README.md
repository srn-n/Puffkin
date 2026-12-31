# Puffkin 🐼 — by Simply Made Studio

A cute, kind period companion — **website + Android app (v1.3.0, Google Play release prepared)**. Period tracking, seven daily animal "mates", calming activities, games with cute synthesised sounds, and a health guide based on cited sources. Entries stay on your device.

## Run it

```bash
cd PuffkinWeb
python3 serve.py            # → http://localhost:8000
```

Any static file server works (`python3 -m http.server` too). It has no build step and no dependencies. `serve.py` adds a strict Content-Security-Policy and no-referrer headers.

Quick tour:
1. **Today**: empty state, or tap *Try it with sample data* to see estimates.
2. **Log today**: choose a flow, plus optional symptoms, mood or a note. Then open **Tracker** to edit or delete days, log a past range, and see your history.
3. **Settings**: choose one of 7 mates (the whole site re-themes), set motion to Minimal, export or delete your data.
4. **Play**: Cozy Corner, Breathe with me, Petal Match, Heart check-in. Each one earns a sticker.
5. **Guide**: plain-language topics, each with sources and dates, plus a *Get help now* section.

Checks:

```bash
node tests/contrast-check.mjs                 # WCAG contrast for all 7 themes
python3 serve.py --port 8765 &  node tests/smoke.mjs   # Playwright smoke test (115 checks; add `firefox` or `webkit` after the URL to test those engines)
```

## Data & privacy (what the code actually does)

- Entries, settings and stickers are stored in **this browser's `localStorage`** (key `puffkin.v1`). The theme colours are also cached in `puffkin.paint` so the page doesn't flash on load.
- **Nothing is sent to a server.** The app makes no POST requests, loads no third-party resources, and has no analytics or ads. The smoke test checks this. The server only delivers the site's files. Hash routes (`#/tracker`) are never sent to it.
- **Data can be lost.** Clearing site data, using private windows, or switching browser or device removes or hides entries. There's an export/import (JSON) backup.
- **No passcode.** Anyone using the same browser profile can see the entries.
- **Offline:** a service worker (`sw.js`) caches the app's files after the first visit, so the site opens without internet. Entries never pass through the service worker.

## Project layout

```
index.html            app shell
css/app.css           the whole design system ("felt & stitches") + phase 2 styles
js/themes.js          7 daily mates: tokens, colours, personality, jokes (plain data)
js/characters.js      SVG mate builder: 7 species, expressions, props, dress-up outfits, reactions
js/lines.js           what mates say: time of day, period day, reactions per mood/vibe
js/store.js           localStorage store, period grouping, estimate & status logic
js/app.js             router + Today / Tracker / Play / Guide / Settings views
js/onboarding.js      first-visit welcome + vibe picker
js/buddy.js           bottom-right corner buddy
js/activities.js      Calm corner: Cozy Corner, Breathe, Petal Match, Heart check-in
js/games.js           Game garden: Snack Time, Dress Up, Sprout Garden, Treat Catch
js/guide-content.js   health guide text, sources, quiz, tips
js/partners.js        For guys & partners + Partner Academy test
js/feedback.js        feedback page (saved on device; copy / download / email)
js/config.js          settings you can edit, e.g. the feedback email address
js/sound.js           synthesised sound effects + Settings → Sounds
js/platform.js        website vs Android app detection
scripts/              build-web.mjs (app bundle), make-android-icons.mjs
android/              Capacitor Android project
.github/workflows/    Android APK build + browser tests
js/icons.js           custom icon set, flow glyphs, flower art
js/ui.js              toasts, dialogs, mate moments, confetti, escaping
js/preload.js         pre-paint theme colours
sw.js, manifest.webmanifest, assets/   offline + install + fonts (Fredoka, Nunito — SIL OFL)
serve.py              local static server
tests/                contrast check, Playwright smoke test (screenshots go to tests/screens, git-ignored)
```

## Estimates — how they work

- Period days are light, medium or heavy. Spotting is saved but doesn't start a period. A single gap day doesn't split a period.
- **No estimate until 2 periods are logged.** After that: average of up to the last 6 cycles, ignoring gaps under 15 or over 90 days (likely missed logs). The window is ± max(2, SD + 1) days, capped at 7. It's labelled *first guess*, *rough* or *steadier*.
- The app handles "late" (past the window, nothing logged) and "came earlier/later than estimated" with neutral wording and a link to the guide.
- The copy repeats that estimates can be wrong and **can't be used as contraception**.

## Phase 2 — what's new

- **Daily mates (light themes only).** A different mate visits each day of the week, and the whole site re-themes automatically at midnight. In Settings you can turn off "New mate every day" and pin a favourite. The family is named after sweet treats:

| Day | Mate | Theme | Personality | Signature move |
|---|---|---|---|---|
| Mon | Mochi 🐼 panda | Bamboo Morning (mint) | calm, unhurried | sway + slow blink |
| Tue | Taffy 🐱 cat | Peach Parlour (peach) | curious, cheeky | head-tilt + tail flick |
| Wed | Waffle 🐶 puppy | Snow-Cone Sky (ice blue) | bouncy, encouraging | ear-flop wiggle |
| Thu | Truffle 🦌 deer | Rose Meadow (rose-lilac) | gentle, shy | antler flowers bloom |
| Fri | Fudge 🧸 teddy bear | Honey Picnic (honey gingham) | warm hugger | big squishy hug |
| Sat | Sweetpea 🐰 bunny | Cloud Garden (lavender) | dreamy | ear twitch |
| Sun | Sunny 🦊 fox | Citrus Grove (aqua + orange) | brave, warm | tail swish |

- **Time-aware mates.** The Today scene's window changes for morning, afternoon, evening and night. Greetings know the time and the period day ("Day 2 — often one of the heavier days…"). The page refreshes itself when the hour band or day changes.
- **First-visit vibe picker.** The choice changes the whole interface:
  - **Bubbly:** full bounce, chatty mates.
  - **Funny:** goofy jokes and dramatic reactions.
  - **Balanced:** gentle nods, shorter chats, no confetti.
  - **Simple:** sticker-style mates, minimal motion, no corner buddy, plain wording.
- **Hover pops** on buttons, cards, chips and calendar days, for mouse and trackpad only. They respect Minimal motion.
- **Journey bar** (Day 1, Day 2, Day 3…) appears after the first entry. The mate hops along it on Today and the Tracker. Outside a period it becomes a cycle bar with the estimated window.
- **Corner buddy** sits bottom-right doing time-of-day activities: drinking tea, watering, reading, snoozing. Tap it for quick actions, or hide it.
- **Emoji moods and symptoms**, with a new "Grumpy" mood. After saving, a **mate moment** plays several reaction lines in a row (e.g. grumpy → "Eep! Please don't bonk me! 🙈" …). Pain, heavy flow and low mood always get calm, kind lines.
- **Play is split in two:**
  - **Calm corner:** the original four activities.
  - **Game garden:** Snack Time (feed your mate; each mate has a favourite food), Dress Up (hats, glasses, neckwear, glam; the outfit is worn everywhere), Sprout Garden (plant, water, pick; plants are saved) and Treat Catch (30-second catching game with a personal best).
- **Guide:** a "Myth or fact?" quiz, a mate tip on each topic, and "Mark as read" progress.
- **For guys & partners** (Guide → second tab): what periods are, why moods and behaviour can change, how to help, "say this, not that", and when to help someone get care. The **Partner Academy** test has 3 levels × 5 questions; scoring 4 or more passes a level and unlocks the next. Progress, stars and ranks are saved on the device.
- **Feedback page** (Settings, the sidebar, or the corner buddy). Feedback is saved on the device and can be copied, downloaded or emailed. To turn on the email button, set your address in `js/config.js`. Automatic sending can be added later.

All 7 themes pass WCAG AA (`node tests/contrast-check.mjs`). Flow and status never rely on colour alone.

## Phase 3 — what's new

**Fixes**
- **Hover jitter:** hovering near a button's bottom edge made it jump repeatedly. Hover effects now grow the button in place instead of lifting it, so the cursor never falls off the edge.
- **"Nothing logged yet" after logging:** this showed when only a mood, symptom or spotting was logged. Today now always shows a **Today's log** card, and explains that light, medium or heavy days start the Day 1, 2, 3… bar.
- **Today hero:** text is on the left and the mate on the right, and they never overlap. Tested at 320–1366px.
- **Small phones:** no horizontal scrolling down to 320px wide.
- **Hidden buttons:** anything marked hidden now really is hidden.

**New**
- **Expected date:** set when you think your next period will start, even with no history. It shows on Today and as a ★ on the calendar. When the period is logged, Puffkin records whether it came early, on time or late.
- **Insights** (Tracker → Insights):
  - a phase-by-phase plan (feel-good stretch → PMS window → 3 days before → day 1–2 → rest of period → wrap-up), with the current phase marked and sources for factual tips;
  - expected vs actual history;
  - cycle and period length charts, unlocked at 3 logged periods;
  - mood and symptom patterns, e.g. "bloating usually 2–3 days before".
- **Whole-body mates:** idle waves, tail wags, ear flicks and foot taps. Tapping the mate on Today triggers a wave, dance, spin, jump or its signature move. Small critters of the day's species roam and play with their toy in the scene (🎋 🧶 🎾 🦋 🍯 🥕 🍊).
- **Themed journey bars:** each mate has its own segment shape (bamboo, paw, scoop, petal, honeycomb, cloud, citrus), and the hopping mate carries its toy.
- **Products page** (sidebar and tab bar): popular pad brands for Bangladesh, India, Pakistan, Nepal, Sri Lanka, Australia, the UK and the US, with official links only where verified and no prices. The country is guessed from the device time zone; Puffkin never asks for location. The page notes there are no sponsorships.
- **Corner buddy check-in** every 10 minutes ("How are you doing?"), with quick emoji replies. Skipped in the Simple vibe, during dialogs and games, and while the tab is hidden.
- **Feedback by email:** opens the person's email app addressed to the studio (address set in `js/config.js`, never printed on the site) with the message filled in. Copy and download remain as fallbacks.
- **About / Terms of Use / Privacy Policy** pages, matched to simplymadestudio.net. They cover the studio's four promises, NSW governing law, the Australian Consumer Law, the Australian Privacy Principles, the health and contraception disclaimers, and Vercel hosting.
- **Games for the long term:**
  - Puffkin level from hearts 💗, with dress-up unlocks at levels 2, 3, 5, 6, 8 and 10, and golden blooms at level 4.
  - A daily challenge worth +40 💗, plus "days played this week" (no streaks to lose).
  - Treat Catch: speeds up, combos up to ×4, ⭐ double points, 🧲 magnet, 🥦 combo-breaker.
  - Bubble Pop: endless levels, 🌈 rainbow bubbles pop everything, chains.
  - Mate Says: speeds up, milestones at 5, 10 and 15.
  - Snack Time: the mate places orders, and each mate has a hidden favourite to discover.
  - Sprout Garden: plants grow every 3 hours while you're away, rare golden blooms, a flower album.
  - **New: Snack Stack** (timing tower with a perfect-drop bonus) and **Garden Hop** (three-lane runner).
- **More quiz:** 15 myth/fact questions, 7 at random per round, with a streak counter and best score.
- PNG icons for iPhone home screens, plus manifest updates.

## Phase 4: break-it testing, fixes, loading screen, 70 countries

**Three test suites, all passing in Chromium:**
- `tests/smoke.mjs`: 115 feature checks across phone and desktop.
- `tests/attack.mjs`: 27 hostile scenarios.
  - **Injection:** cross-site scripting through every input, tampered and huge backups, corrupted storage.
  - **Bad URLs:** crafted page addresses such as `#/__proto__`.
  - **Abuse:** spam-clicking, and leaving games mid-play.
  - **Dates and time:** 4 time zones, midnight and leap-day rollover, a daylight-saving change.
  - **Hostile conditions:** full or blocked storage, two tabs at once, offline use.
  - **Layout and access:** 280px screens, keyboard-only use.
  - **Content checks:** long feedback emails, the studio email never shown, all 70 countries on the Products page.
  - **Server:** path traversal, folder listings and security headers.
- `tests/journey.mjs`: 183 checks simulating 4 months of daily use with the clock moving forward.

Run everything with `npm run test:all` (with `python serve.py --port 8765` running).

**Bugs found and fixed:**
- **Tampered backups:** imports are now strictly validated, field by field, so a hostile backup can no longer blank pages.
- **Speed:** a 30,000-day backup took 13 seconds to render; it now takes 0.14 seconds (cycle maths is cached and imports keep the most recent 5,000 days).
- **Crafted URLs:** addresses like `#/__proto__`, `#/play/constructor` and `#/guide/a"]b` crashed the page; routes are now checked against the app's own pages only.
- **Storage full or blocked:** the app no longer says "Saved!" when nothing was saved; it shows a clear warning instead.
- **Two tabs:** they now stay in sync, so an edit in one tab can't erase another.
- **Long feedback:** the email link is shortened for email apps that reject long links, and the full text is copied to the clipboard (or there's a Copy button if clipboard access is blocked).
- **Tiny phones:** no sideways scrolling at 280px, even with very long names or notes.
- **Server:** serves only the site's own files (no folder listings, tests, scripts or dotfiles) and adds Permissions-Policy, X-Frame-Options and COOP headers. `vercel.json` gives the live site the same headers, and `.vercelignore` keeps tests and scripts out of deployment.

**New:**
- **5-second loading screen,** themed to the day's mate: colours from the first frame, the mate as the star, a "Monday is Mochi's day 🎋" line, floating toys, the family doing a hopping wave, a progress bar, and the "made with 💗 by Simply Made Studio" credit.
  - Shows once per visit and can be skipped with a tap.
  - Calmer and 2.5 seconds long with reduced motion.
  - A pure-CSS failsafe hides it even if scripts fail.
- **The studio email is no longer printed anywhere** on the site; the feedback page opens a pre-addressed email instead.
- **Products: 70 countries in 7 regions.**
  - Only established manufacturers.
  - Every "Official site" link was confirmed on the brand's or parent company's own website (including the official country directories of Unicharm/Sofy, Essity/Libresse and Kimberly-Clark).
  - Brands without a confirmed site say so instead of linking.
  - Softcare was left out after a February 2026 product-quality controversy in Senegal.

## v1.1 — calmer layout, interactive hero

- **Fewer sections.** Today went from 8 blocks to 3: the hero, one cycle card (journey bar, expected date, Log today / Calendar / Log past dates, one Insights line) and one Today card (today's log, two quick links, tomorrow's mate). Play's three stat cards are now one progress card, and the sticker shelf and garden share one card. **Products moved into Guide** as a third tab (*For you · Partners · Products*), so the nav has 5 items; `#/products` still works.
- **Interactive hero.** The mate's eyes and head follow your pointer, and the room shifts slightly for depth. Tap the mate for a move, or **stroke it side to side to pet it** (hearts and rosy cheeks). Tap the speech bubble for a new line, the window for a sky surprise, or the critters to make them hop. A **"How's today?" mood strip** saves today's mood in one tap (tap again to clear); the mate reacts, and low moods get a gentle link.
- **No more flashing.** Entrance animations play only when you move to a different section. Saving, changing a setting, flipping the calendar month, changing country, or a sync from another tab re-draws the page quietly and keeps your scroll position. Switching tabs inside a section (Guide → Partners → Products, Tracker → Insights, Play tabs) uses a short fade. Hover effects ease in and out instead of snapping back. Checked chips, ratings and theme cards pop only when you pick them. The nav icon hops only when the section changes, and the cycle-bar mate keeps its hop rhythm across re-draws.
- **Motion polish:** the mate drops in, the bubble and mood buttons pop in, journey beads fill in one by one, cards enter with a springier stagger, and the active nav icon hops. All of it is off with Minimal motion, the Simple vibe or the device's reduced-motion setting.



This environment only has Chromium. To run the same 115 checks in Firefox and Safari's engine (WebKit):

```bash
npm install --save-dev playwright
npx playwright install firefox webkit
python serve.py --port 8765
node tests/smoke.mjs http://127.0.0.1:8765/ firefox
node tests/smoke.mjs http://127.0.0.1:8765/ webkit
```

Screenshots for each engine go to `tests/screens/<engine>/`. Also try a real iPhone (Safari) and an Android phone (Chrome): run `python serve.py --host 0.0.0.0` and open `http://YOUR-PC-IP:8000` on the phone (same Wi-Fi).

## 1.1.3 — 31 Dec 2026
- **New version names:** from code 13 on, the name follows the code's digits (13 = 1.1.3, 19 = 1.1.9, 20 = 1.2.0).
- **Android 14 and older:** no more empty space at the top and bottom of the app.
- **Clearer wording** in the app and the privacy policy about where entries are kept.
- Details: `docs/releases/1.1.3.md`.

## 1.0.12 — 28 Dec 2026
- **Tap a reminder and your mate says it again** inside Puffkin, with the buttons to answer it. It stays until you close it, then waits as the mate's last suggestion for a day.
- **Tapping the mate** goes through three suggestions instead of repeating one.
- **Reminder fixes:** an old tap can't undo a newer "It's ended", Today updates at once, long reminders can be pulled open, answered ones leave the notification panel.
- Details: `docs/releases/1.0.12.md`.

## 1.0.11 — 28 Dec 2026
- **Mochi is a little rounder**, with a belly you can see, like the other mates.
- Details: `docs/releases/1.0.11.md`.

## 1.0.10 — 26 Dec 2026
- **Emergency numbers for 70 countries** in Get help now, Bangladesh's helplines included. Tap to open them in the phone app.
- **Going back keeps your place** on the page, and a tap anywhere closes the mate's options.
- **Smoother section switching**, a head jiggle for the characters in the top bar, and a soft shade in the calendar.
- **Layout fixes** on every screen size: numbers that ran together, hidden critters, cut-off names and more.
- Details: `docs/releases/1.0.10.md`.

## 1.0.9 — 25 Dec 2026
- **No more blue flash** when you tap a tab, the logo or a card, and no empty moment between sections.
- **Puffkin's own calendar and lists** instead of the phone's stock pop-ups, in the day's colours. A phone in dark mode no longer changes how Puffkin looks.
- The app asks about gentle reminders (its only permission) on the very first screen.
- The Today scene no longer stretches on screens 360 px wide or less.
- Details: `docs/releases/1.0.9.md`.

## Website: install from the browser — 24 Dec 2026
- An **Install** button (top bar, or beside the logo on wide screens) and a card at the end of Today. Chrome and Edge open their own install window; iPhone, iPad, Safari on Mac and Firefox show short steps.
- Website only: the Android app has none of it. Details: `docs/changes/2026-12-24-install-from-browser.md`.

## 1.0.8 — 24 Dec 2026
- **Full test before production.** No new features: 24 bugs fixed, most with their own check in the new `tests/bugs.mjs`.
- Your own entries are safer: sample data can't replace them, and importing a backup asks first.
- Snack Stack and Mate Says keep going after you switch apps, and "Log today" is always today.
- "Delete all my data" also cancels the app's waiting notifications.
- Details: `docs/releases/1.0.8.md`.

## 1.0.7 — 17 Dec 2026

- **Calendar in shades of red only:** logged days fill by flow; a soft pink shows when the next period could start; an outlined drop marks Puffkin's guess and a filled drop your own expected date; today has a deep wine ring. No more green/blue tags or stars.
- **Your next period** card: a date tile that matches the calendar, red buttons.
- **Smarter date entry:** dates in either order, the same date twice, a period typed as two starts, a date years ahead and very late periods are all handled kindly.
- Details: `docs/releases/1.0.7.md`.

## 1.0.6 — 14 Dec 2026

- **Today is your mate's page:** when you're not on your period, your mate asks a little question that fits the time of day and answers back — a new one every time you open Puffkin. **Period here or on its way? Log it** opens the Tracker.
- **First run** asks when your last two periods started (Skip → just the latest; Not sure → nothing).
- **Period ended** replaces "None" when logging a day: that day becomes the period's last day.
- **Clearer calendar:** your expected date has stripes and a **due** tag; Puffkin's guess has dots and a **guess** tag.
- **Mates match their weekday:** Mochi, Taffy, Waffle, Truffle, Fudge, Sweetpea, Sunny.
- Details: `docs/releases/1.0.6.md`.

## 1.0.5 — 13 Dec 2026

- **Fixed: past dates are kept.** Adding the first days of your current period no longer splits it in two or restarts the day count, and logging an older period no longer wipes your expected date.
- **Next period, asked once:** tell Puffkin when your last two periods started and it shows its guess (☆, lighter). Tap **Looks right** to make it your date (★); it won't ask again.
- **Calendar:** tap a future day to set the date you expect your period; tap a past day and choose **My period started this day**.
- **Log past dates** starts from a sensible past date, and the start picker can go up to two weeks back.
- Details: `docs/releases/1.0.5.md`.

## 1.0.4 — 11 Dec 2026

- **Gentle reminders, asked up front:** right after the welcome, your mate asks if you'd like reminders, then Android asks for permission. "Not now" is fine; turn them on any time in Settings.
- **"My period has ended" on Today**, not just in the notification.
- **Aftercare:** for 3 days after a period ends, Today and your mate share what to do and what to notice (and when to see a doctor). Guys get how to help her.
- **A heads-up every day for the week before** your next estimated period (or the date you set).
- **New game, Be a Good Mate:** everyday period moments with three answers; pick the kindest and your mate explains why (guys: how to support her).
- **"How are you feeling?" on Play:** pick comfort, fun or just passing time and get three suggestions.
- **Lighter on your battery:** Today no longer keeps the phone busy while it sits open.
- Details: `docs/releases/1.0.4.md`.

## 27 Nov 2026 — for him, for her, and games that fit (Android 1.0.0, code 3)

- **Guys log their partner's period.** Pick "Guy" on the welcome screen or in Settings → I am. Puffkin then talks about *her* ("Log her day", "How's she feeling?", "Her calendar") and your mate coaches you: what she may be feeling today and how to help. Girls see no change.
- **Welcome fits the screen:** a pop-up in the middle that sizes itself to the phone, so "Let's go" never needs a scroll.
- **Games fit phones** (also with large text), **Mate Says works again** (notes were restarting the pattern), new **sounds** for feeding, Cozy Corner and Dress Up, and a reworked **Dress Up** (tap to wear, tap again to take off, Surprise, Pose).
- Details: `docs/changes/2026-11-27-partner-voice-and-games.md`.

## 27 Nov 2026 — fix: no more "Alarms & reminders" loop (Android 1.0.0, code 3)

- On some phones the app kept opening Android's **Alarms & reminders** settings page again and again. Puffkin no longer asks for exact alarms at all, so that page never opens; gentle notifications still arrive (they may be a few minutes off the planned time). Details: `docs/changes/2026-11-27-alarm-loop-fix.md`.

## 26 Nov 2026 — every page in the website's side menu

- **Today on a computer:** the top card no longer has an empty band above the words. The greeting, title and your mate's line sit at the top and your mate stands below in its corner of the room. On mid-size windows (900–1179 px) the two Today cards sit one above the other. Details: `docs/changes/2026-11-26-today-hero-space.md`.

- **Website on a computer:** the left side menu now lists every page — Today, Tracker, Play, the guide (For you, For guys & partners, Period products) and Puffkin (How it works, Settings, Send feedback, About the studio) — instead of hiding them behind "More". Phones and the Android app keep the Today · Tracker · Play · More bar. Details: `docs/changes/2026-11-26-web-side-rail.md`.

## 26 Nov 2026 — gentle notifications (still 1.0.0)

- **Notifications from your mate (Android app):** log nudges during a period (16 h after a log, up to Day 7, asking from Day 5 whether it has ended, with buttons), one self-care tip 12 h after logging a period day, a heads-up on the 5 days before the estimated next period, a kind monthly "are you okay?" after a month away (6 at most), and monthly Partner Academy notes for guys. Each shows the mate of the day, nothing arrives 9 pm–9 am, and the text is hidden on a locked screen. All made on the phone. Details: `docs/changes/2026-11-26-notifications.md`.
- **Estimates** of the next period appear after two logged periods.
- **About** is now only about Puffkin and the studio (no personal name, no other apps).

## 24 Nov 2026 — smoother opening (version back to 1.0.0)

- **Version is 1.0.0 (versionCode 1) until the first Google Play upload.** Puffkin hasn't been uploaded yet, so the internal 1.3–1.8 numbers were dropped.

- **The opening animation starts sooner and runs smoothly from the first frame.** Every module is fetched at once (modulepreload), and the animation waits for the logo font and the first painted frames, so the mate, letters and progress bar all start together. The hidden page underneath holds still until the hand-off.
- **No colour flash in the app.** The loading screen starts on the same mint as Android's launch screen and blends into today's colours as the mate pops in. The first launch starts on mint, not white.

## 1.8.0 — start-day picker, period reminders, how-it-works guide

- **“When did this period start?”** When you log bleeding, pick Day 1 from a row of dates (three before, three after, never in the future). Missed days in between are filled as **“Period day (flow not logged)”**, striped on the calendar, so the day count stays right.
- **Period day reminders (Android app only).** During a period, if a day isn't logged by midday, your mate sends one gentle notification. Made on the phone, nothing sent anywhere, off in Settings. Inexact scheduling, so no exact-alarm permission.
- **How Puffkin works.** A new page under More explains every feature in plain steps, with topic chips that jump to each one.
- **Back goes back.** In the app, Back returns to the page you came from. The health guide row in More is now **For you**.
- **Buddy in the middle of the bottom bar**, and its message cards grow out of it: tap or swipe left for the next line, swipe right to go back, swipe past the end to close.
- **Softer opening.** The loading screen melts away and the bars slide in.

## 1.7.0 — buddy in the bar, who's coming next

- **The round buddy now lives in the bottom bar**, last on the right, with every tab evenly spaced. Its chat still pops up above it.
- **See who's visiting next.** In the top bar, next to "Puffkin with …", are the faces of the mates coming over the next six days, tomorrow first.
- **Pinned a favourite mate?** Then it goes on little trips across the top bar instead: driving, swimming or floating on a balloon, depending on the day.

## 1.6.0 — More tab, fuller period bar, roomier app

- **New More tab.** The bottom bar is now Today · Tracker · Play · More. The health guide, period products, settings, feedback and About live under More.
- **The Day 1, Day 2… bar fills up with your flow**, just like the calendar: heavy is full, light about a third. No more drop icons.
- **Smoother corner buddy.** Its chat now glides down into it when it closes.
- **Roomier pages in the app.** The Tracker character sits small in the top-right corner, and the Guide intro and the Settings mate card no longer have a character squeezing the text. The Guide tabs fit the screen on small phones.

## 1.5.0 — fuller calendar, smoother buddy, roomier app

- **The calendar fills up with your flow.** A heavy day is a full cell, medium about two thirds, light a third and spotting a thin line, so a month reads at a glance. The date stays readable on top, and the fill rises when you save.
- **The corner buddy tucks its chat away** with a smooth slide down into itself, like a window minimising on a Mac, instead of just disappearing.
- **Roomier pages in the Android app.** On Guide, Partners, Products, Settings and About the character is small and sits in the top-right corner so the text gets the full width; on Tracker it's small beside the title. Headings are lighter. Play and the Today mate stay as they were, and the website is unchanged.
- **Release flow like Bouncy Calculator:** unsigned builds on GitHub, signing only on the owner's PC, and a record for every version in `docs/releases/`.

## v1.4 — ready for Google Play

The Android app is now set up as a proper Play Store app, the same way as Islam Everyday and Bouncy Calculator.

- **Name and ID:** "Puffkin: Cute Period Tracker", package `com.simplymadestudio.puffkin` (can't change after the first upload).
- **No internet permission.** The app only asks to send notifications (optional); vibration needs no question. What you log can't leave the phone, and Play's Data safety form is simply "no data collected".
- **Back button works like a real app:** it closes an open sheet first, goes from a game back to Play, from a guide page back to Guide, from Privacy back to Settings, from any tab back to Today, and on Today the app goes to the background.
- **Edge-to-edge screens** (Android 15/16): the top bar, tab bar and sheets stay clear of the status bar and the gesture bar.
- **Signed builds:** GitHub builds the app unsigned; it is signed only on your PC (`build-release.cmd`), so the upload key never leaves `PuffkinApp\keys` (changed in 1.5.0 to match Bouncy Calculator).
- **Store kit:** `release/store/` has the listing text, App content answers, a 512 px icon, the 1024×500 feature graphic, 8 phone screenshots and 6 each for 7- and 10-inch tablets (`npm run store:art` remakes them). Since 28 Dec 2026 the store uses captioned 3D pictures of the same screens; they are kept with the release files, outside this repo.

Step-by-step (upload key, signing, phone checks, Play Console, closed test): **[release/PLAY-RELEASE.md](release/PLAY-RELEASE.md)**.

## v1.3 — nicknames, girl/guy step, calendar today fix

- **Onboarding asks "Are you a girl or a guy?"** before the name (👧 Girl / 👦 Guy, or Skip for neutral). It's only used to pick a matching nickname style and stays on the device.
- **Cute default nickname.** Leave the name empty and Puffkin picks one, such as *Peachy Muffin*, *Chill Pancake* or *Snuggly Noodle*. The name step shows which one you'll get, and 🎲 rolls another. In Settings you can roll a new nickname or change the nickname style any time.
- **Calendar:** today's cell now shows the flow you logged (drops or spotting dot) like every other day. The "today" ring no longer covers it.

## v1.2.1 — corner buddy fix

- The corner buddy no longer covers the last line of a page on phones and tablets (found in browser QA on Guide → Partners at 412 × 548; the same happened on Guide, Products, Tracker and About). While the buddy is showing, pages get enough bottom space to scroll their last line clear above it.

## v1.2 — touchable mates, sounds & vibration

- **Touch any body part** of the mate on Today, like a Talking Tom-style pet: nose (boop), mouth, eyes, cheeks, head (pat), ears or antlers, arms (high five), belly (tickle), feet (stomp) and tail. Only that part reacts (left or right where it applies), the mate answers in its own words, and **poking 7 times in quick succession makes it dizzy**. Stroke side to side to pet it. Keyboard Enter/Space keeps the random move. Hit areas live in `partAt()` in `js/characters.js`.
- **7 sound families, one per mate** (`MATE_SOUND` in `js/sound.js`): Mochi deep and slow, Taffy mews, Waffle bouncy yaps, Truffle chimes, Fudge warm rumbles, Sweetpea tiny squeaks, Sunny bright yips. Every body part has its own sound shape, played in that mate's voice.
- **7 vibration rhythms** (`MATE_BUZZ`): each mate buzzes in its own pattern when touched, petted, or when you pick a mood. Uses the Vibration API, which works on Android phones and in the Android app (`VIBRATE` permission added); iPhones don't allow websites to vibrate.
- **Sound and vibration are on by default.** Settings → Sounds & vibration has its own Vibration switch, and *Test sounds & vibration* plays today's mate.

## Research notes & design direction

**Observations from sources** (checked 1 Nov 2026):
- **Clue** ([how to use](https://helloclue.com/articles/how-to-use-clue/how-to-use-clue-plus), [bulk logging](https://support.helloclue.com/hc/en-us/articles/24841292585885)): has calendar and cycle views, bulk-logs past periods, and says predictions need about 3 cycles. Users on Reddit struggle to *end* a period that was auto-predicted.
- **Flo / Stardust / Bearable review** ([Bearable](https://bearable.app/the-best-period-tracker-apps-of-2025/)): polished UI is a selling point. Simpler apps are valued for "not trying to do too much".
- **Mozilla Foundation privacy reviews** ([period trackers](https://www.mozillafoundation.org/en/nothing-personal/period-ovulation-trackers/)) and the [BBC (Jul 2026)](https://www.bbc.com/future/article/20260715-how-period-trackers-share-womens-private-details): data sharing varies widely; Stardust scored 2/10.
- **Finch** ([site](https://finchcare.com/)): a self-care pet that the user looks after. The Slate review (Sep 2026) warns that pet guilt can feel manipulative.
- **NN/g on Liquid Glass** ([article](https://www.nngroup.com/articles/liquid-glass/)): transparency hurts legibility, so it should stay optional.
- **Juicy design** ([DiGRA framework, Candy Crush analysis](https://dl.digra.org/index.php/dl/article/download/936/936/933), [Yu-kai Chou](https://yukaichou.com/gamification-study/game-mechanics-research-candy-crush-addicting/)): satisfaction comes from immediate, exaggerated, clear feedback and visible progress.
- **Virtual-pet engagement** ([r/gamedesign](https://www.reddit.com/r/gamedesign/comments/bqk4fk/why_virtual_pet_games_are_so_engaging/)): characters respond to touch often and visibly.
- **Generic-template tells**: purple→blue gradients, Inter everywhere, a centred hero above three icon cards, glass everywhere, a stock section order, tracked all-caps eyebrows.

**Recommendations (mine) → what was built:**
- No predicted end date to fight with: a period simply ends on the last logged day, and "My period has ended" explains this.
- No estimate before 2 periods. Estimates show a range and a confidence label, never a single confident date.
- Local-only storage, said plainly in the UI, with export and delete.
- Mates react to *your* actions but are never sad or needy when you're away. There are no streaks and no guilt.
- Juicy but sparing: bounces, floating hearts and per-species signature moves. Confetti appears only when an optional activity is finished. Pain, heavy flow and low mood get a quiet nod and a soft expression instead.
- Glass is used only on the navigation bars, with a "Solid surfaces" switch and `prefers-reduced-transparency` support.
- Anti-template choices: no landing-page hero. The Today screen is a little *room* (window, rug, mate). Surfaces are felt-and-stitch cards with chunky press-down buttons, the cycle is a bead string, each theme has its own background pattern, the fonts are Fredoka + Nunito, the icon set is custom, and there's no purple gradient.

## v1.0 — sounds, Android app, full-scale testing

### Sounds 🔊
- `js/sound.js` synthesises every sound with the Web Audio API — **no audio files, nothing downloaded**, works offline.
- Taps, page chimes, sheet open/close, switches, save chimes, gentle bells for caring moments, a **different voice for each mate** (panda, cat, puppy, deer, teddy, bunny, fox), game pops/dings/boings, breathing tones, sparkles, confetti and level-up fanfares.
- **Settings → Sounds**: master switch, volume, and four categories (Buttons & taps, Mate voices, Game sounds, Celebrations) plus a *Test sounds* button. Volume 0 or the master switch = total silence.
- Sound never plays before the first tap (browser rule and good manners), never while the tab is hidden, and the Simple vibe skips mate voices.

### Android app 📱 (Capacitor 8)
The app is the same Puffkin, packaged with all its files inside it.

```bash
npm ci                  # once
npm run build:web       # builds dist/ — the app copy (no service worker, app-only security policy)
npm run start:app       # preview the app bundle at http://localhost:8766
npm run android:sync    # copies dist/ into android/
npm run android:debug   # builds android/app/build/outputs/apk/debug/app-debug.apk (needs Android Studio / SDK + JDK 21)
build-release.cmd       # Windows: build + sign with ..\PuffkinApp\keys → ..\PuffkinApp\Puffkin-<version>.aab + .apk
```

**No Android Studio?** Push to GitHub: `.github/workflows/android.yml` builds the app on GitHub's servers. Open the repo → **Actions → Android app → latest run → Artifacts → puffkin-android**. Those files are unsigned; to install one on a phone, sign it on your PC first (or run `build-release.cmd` once Android Studio is installed).

**Signed release for Google Play:** see [release/PLAY-RELEASE.md](release/PLAY-RELEASE.md). GitHub builds unsigned files (`puffkin-android` artifact); they're signed on your PC with the key in `C:\Working Projects\PuffkinApp\keys`, read in place. **Never commit or upload the key.** Every version gets a record in `docs/releases/`.

App hardening:
- `allowBackup="false"` + data-extraction rules: entries are excluded from Google cloud backup and device-to-device transfer.
- `usesCleartextTraffic="false"`, WebView debugging off, release builds not debuggable, FileProvider not exported.
- The app's Content-Security-Policy allows `connect-src 'self'` only, so the app cannot contact any server, and since v1.4 it has **no INTERNET permission at all** (only VIBRATE).
- Export backup in the app shows the backup as copyable text (WebViews can't download files). Links open in the phone's browser.
- Launcher icons + splash screens are generated from `assets/icon.svg` (`npm run android:icons`).

### Security fixes in this round
- Content-Security-Policy is now also a `<meta>` tag, so the site is protected on hosts that don't send headers (e.g. GitHub Pages).
- Sound settings are validated on load/import (junk values are clamped or dropped).
- `npm audit`: **0 vulnerabilities** (transitive `minimatch`/`glob` issues in the Capacitor CLI fixed with `overrides`).
- `serve.py --dir` only serves folders inside the project and keeps the file allow-list.
- Vercel ignores `android/`, `scripts/`, `dist/`, `.github/` so only the website is published.

### Tests (all Chromium)
Start both servers, then run:

```bash
python serve.py --port 8765
```

```bash
python serve.py --dir dist --port 8766
```

```bash
npm run test:all    # contrast + smoke + attack + journey + endpoint (website)
```

```bash
npm run test:app    # endpoint + native (Back button, safe areas) + attack + journey against the app bundle
```

`tests/endpoint.mjs` is the new end-user test: it clicks like a person and checks which sounds actually played (debug log `localStorage['puffkin.debug']='1'`), that every Settings → Sounds control works and persists, that nothing contacts another server, offline mode on the website, and the app-only behaviour. `.github/workflows/web-tests.yml` runs all of this on every push.

**Not tested here:** a real Android phone (the Android SDK download host is blocked in this environment, so the APK is built by GitHub Actions), Firefox and Safari (only Chromium is available here — see the section above to run them on your PC).
