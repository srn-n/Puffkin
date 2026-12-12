# 27 Nov 2026 — fix: "Alarms & reminders" loop (Android 1.0.0, versionCode 3)

## What testers saw
On the closed-testing build (1.0.0, code 2) the app kept jumping to Android's **Settings → Alarms and reminders → Puffkin** page, then back to the app, then to the page again. It went back and forth 4–5 times before it stopped. Several testers hit it.

## Why
- The notification plugin (`@capacitor/local-notifications` 8.3) treats every notification as an **exact** alarm unless told otherwise.
- If the app can't set exact alarms, the plugin's `schedule()` opens the Alarms & reminders page to ask for the permission.
- Puffkin removes that permission (`SCHEDULE_EXACT_ALARM`) from its manifest on purpose, so the switch could never really turn on.
- Coming back to the app re-builds the notification plan (`visibilitychange` → `syncReminder()`), which called `schedule()` again and opened the page again: a loop.

## Fix
- Every notification is now scheduled with `isExactNotification: false`. Android delivers it with a normal, battery-friendly alarm; it may arrive a few minutes after the planned time, which is fine for gentle reminders. The plugin never opens the settings page for these.
- `syncReminder()` never runs twice at the same time: calls that arrive during a run are folded into one follow-up run.
- Rule added to PROJECT_NOTES.md: never schedule exact alarms or add the exact-alarm permissions.

## Version
`versionCode 3`, `versionName "1.0.0"` (unchanged until first published).

## Tests
`tests/reminders.mjs` 29/29, with a new app-side check: every notification sent to the plugin has `isExactNotification: false`, and three quick syncs never overlap. The check was confirmed to **fail** on the old code. native 37/37 · endpoint app 30/30 · smoke 165/165.
