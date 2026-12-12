# 2026-11-24 — Store screenshots retaken; 7-inch and 10-inch tablet sets added

No version change (the app stays 1.0.0 / versionCode 1 until the first Play upload).

## Asked
"Update the screenshots, also add tab 7 and 11inch."

## Done
- `scripts/make-store-art.mjs` (`npm run store:art`, needs `npm run start:app` on :8766) now makes three sets from the
  real app bundle with sample data (user "Ava", pinned mates, buddy in the bottom bar, daytime clock):

  | Folder | Size | Shots |
  |---|---|---|
  | `release/store/screenshots/` | phone 1080×1920 (360×640 at 3×) | 8: Today on Day 3, log sheet with "When did this period start?", calendar, Today between periods, Play, Dress Up, health guide, For guys & partners |
  | `release/store/screenshots-tablet-7/` | 7-inch 1224×2176 (612×1088 at 2×) | 6: Today, log sheet, calendar, Play, health guide, partners |
  | `release/store/screenshots-tablet-10/` | 10-inch 1620×2880 (810×1440 at 2×) | the same 6 |

- Play has two tablet slots, "7-inch" and "10-inch". The 10-inch slot is the one for 11-inch tablets, so the
  "11 inch" set goes there. **Update 25 Nov:** the Play Console only accepts 16:9 or 9:16 in all three slots (the first sets were 1:2 and 10:16 and would have been rejected), so all sets were remade at exactly 9:16. The 10-inch slot also needs each side ≥ 1,080 px.
- The sample data now has the newest period starting on a day that wasn't logged, so the Day bar and the calendar
  show the striped "flow not logged" day. Today's log is open in the log-sheet shot, so the start-date picker shows.
- Each folder is cleared before it is remade, so renamed shots don't leave old files behind.
- Small fix found while retaking them: Tracker's quick button said **Log today** even when today was already logged
  (Today said "Edit today's log"). It now says **Edit today** (kept short so it fits the half-width button on small
  phones). New smoke check; smoke 158/158, attack 27/27, native 36/36.

## Files
- `scripts/make-store-art.mjs`, `release/store/screenshots*/`, `release/store/LISTING.md`
- `js/app.js` (Tracker button label), `tests/smoke.mjs`
- `README.md`, local `PROJECT_NOTES.md`; copies in `PuffkinApp\store\`

## 25 Nov 2026 — store listing rewritten around the key features
The owner set the order of Puffkin's key features: 1) the cute interactive mate, 2) a real tracker, 3) estimates of the
next period after a few logs, 4) a guide for her and for partners, 5) simple games. The short and full descriptions in
`release/store/LISTING.md` were rewritten in that order, and typed into the Play Console's default store listing
(en-US) when the app was created there (package `com.simplymadestudio.puffkin`).
