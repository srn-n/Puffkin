# 2026-11-26 — Gentle notifications (and About page tidy)

No version change: the app stays **1.0.0 / versionCode 1** until the first Play upload (rule 13 in the project notes §2).
Nothing has been uploaded yet, so the signed AAB is rebuilt and re-signed after this push.

## Asked (owner, 25 Nov 2026)
- "Exactly after how many logs will the user see the estimated next period?" → **after two logged periods**
  (one full cycle). The first estimate is labelled "first guess"; it gets "rough" and then "steadier" as more cycles are
  logged (up to the last 6 are used).
- A notifications-only update, described below. Every notification shows the mate who is "on" that day.
- Remove the credit with the owner's name (About), and the shout-out to the studio's other apps: keep About about
  Puffkin and the studio, with the studio website for anyone who wants more.

## The notifications (Android app only, `js/reminders.js`)
All are worked out by `plan()` from what's logged and **scheduled ahead on the phone** (LocalNotifications), so they
arrive even when the app stays closed. Every sync cancels the old plan and schedules a new one (after every save,
delete, "My period has ended", gender change, and each time the app is opened or comes back to the front).

| # | What | When | Stops when |
|---|---|---|---|
| 1 | "Is today Day N?" | 16 h after she logs a period day, then once a day, up to **Day 7** (logged up to Day 3 → Days 4–7 = 4) | she logs the next day (plan moves on), marks ended, or Day 7 has passed |
| 1b | Days **5, 6, 7** ask "has your period ended?" with **It's ended** / **Still going** buttons | same | "It's ended" (button or Tracker) marks it ended |
| 2 | One self-care tip that fits what she logged (cramps → heat pack, headache → water and rest, low mood → be kind to yourself, heavy flow → change regularly and see a doctor if soaking through…) | 12 h after logging a period day | replaced by the next log |
| 3 | "Your period might start in about N days" | each of the **5 days before** the estimated date (needs two logged periods), 10 am | her period is logged (estimate moves on); nothing after the estimated date |
| 4 | "Mochi misses you… are you okay?" (6 kind lines) | **30 days** after the app was last opened, then monthly, **6 at most** | opening the app restarts the clock; after 6 months nothing more |
| 5 | Guys (gender: male): Partner Academy invite while unfinished, a care tip from it once finished | monthly from a fixed anchor date, 6 pm | no app opening for 6 months |

- **Day 8 rule:** nothing is asked after Day 7. If she logs Day 8 or 9 it still counts as a period day; it just isn't asked about.
- **Quiet hours:** nothing between 9 pm and 9 am; a time that lands there moves to 9 am (logging at 8 am → the
  "16 hours later" nudge comes at 9 am the next day, not at midnight).
- **Mate picture:** each notification's picture (`largeIcon`) and name is the mate "on" the day it arrives (or the pinned mate).
  Pictures: `android/app/src/main/res/drawable-nodpi/mate_<id>.png` (256 px), made by `scripts/make-notify-icons.mjs`.
- **Privacy:** own channel "Gentle notifications" with lock-screen visibility *private* (text hidden on a locked
  screen). Still no internet; nothing is sent anywhere. Permission is asked only once there is something she'd want
  (a log, an estimate, or a guy's academy note), never for the "missing you" note alone, and never before the welcome.
- **Settings:** the toggle is now **Gentle notifications** (same `reminders` setting) and turns all of them off.
- **Store data:** new `notify` block in the saved data: `seen` (last time the app was opened), `log` (last day saved
  and when), `ended` (Day 1 of the period she said has ended), `edu` (anchor date of the monthly guy notes). Sanitised on load
  and import. "My period has ended" now actually records this (before, it only showed a message), so Today/Tracker
  stop showing "period?" for it.
- **Wording:** kind, no guilt, no streaks. For guys the period wording says "her".
- **Privacy policy** (`js/legal.js`, updated 25 Nov 2026) and **How Puffkin works** describe all of the above.

## About page
- The owner's name is removed everywhere in the app (About, Terms, Privacy; `STUDIO.maker` deleted). Terms and Privacy
  now say Puffkin is made by Simply Made Studio, "an independent studio based in New South Wales, Australia".
- The line naming the studio's other apps is gone; About points to the studio website instead.

## Tests
- `tests/reminders.mjs` rewritten for `plan()`: **25/25**. Covers 16 h and 24 h timing, quiet hours, Days 4–7 from
  Day 3, Day 5–7 "ended?" buttons, nothing past Day 7, ended stops everything, away for months, care tip at 12 h and
  matching the log, estimate heads-ups on the 5 days before, none when late, missing-you 30-day steps and kind wording,
  guy notes, mate of the day, unique ids.
- smoke 158/158, native 36/36, attack 27/27 web + app, endpoint 28/28 + 30/30, contrast pass.

## Files
- `js/reminders.js` (rewritten), `js/store.js` (`notify`, `markSeen`, `markEnded`, `setEduAnchor`, ended in `status`),
  `js/app.js` (wiring, Settings text), `js/howto.js`, `js/legal.js`, `js/config.js`
- New: `android/app/src/main/res/drawable-nodpi/mate_*.png` (7), `scripts/make-notify-icons.mjs`
- `tests/reminders.mjs`, `sw.js` (CACHE → `puffkin-v21`), `README.md`, local `PROJECT_NOTES.md`
