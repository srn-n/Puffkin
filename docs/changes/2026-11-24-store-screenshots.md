# 2026-11-24 — Store screenshots retaken; 7-inch and 10-inch tablet sets added

No version change (the app stays 1.0.0 / versionCode 1 until the first Play upload).

## Asked
"Update the screenshots, also add tab 7 and 11inch."

## Done
- `scripts/make-store-art.mjs` (`npm run store:art`, needs `npm run start:app` on :8766) now makes three sets from the
  real app bundle with sample data (user "Ava", pinned mates, buddy in the bottom bar, daytime clock):

  | Folder | Size | Shots |
  |---|---|---|
  | `release/store/screenshots/` | phone 1080×2160 (360×720 at 3×) | 8: Today on Day 3, log sheet with "When did this period start?", calendar, Today between periods, Play, Dress Up, health guide, For guys & partners |
  | `release/store/screenshots-tablet-7/` | 7-inch 1200×1920 (600×960 at 2×) | 6: Today, log sheet, calendar, Play, health guide, partners |
  | `release/store/screenshots-tablet-10/` | 10-inch 1600×2560 (800×1280 at 2×) | the same 6 |

- Play has two tablet slots, "7-inch" and "10-inch". The 10-inch slot is the one for 11-inch tablets, so the
  "11 inch" set goes there. All are portrait and within Play's limits (each side 320–3840 px, long side ≤ 2× short).
- The sample data now has the newest period starting on a day that wasn't logged, so the Day bar and the calendar
  show the striped "flow not logged" day. Today's log is open in the log-sheet shot, so the start-date picker shows.
- Each folder is cleared before it is remade, so renamed shots don't leave old files behind.
- Small fix found while retaking them: Tracker's quick button said **Log today** even when today was already logged
  (Today said "Edit today's log"). It now says **Edit today** (kept short so it fits the half-width button on small
  phones). New smoke check; smoke 158/158, attack 27/27, native 36/36.

## Files
- `scripts/make-store-art.mjs`, `release/store/screenshots*/`, `release/store/LISTING.md`
- `js/app.js` (Tracker button label), `tests/smoke.mjs`
- `README.md`, local `AGENTS.md`; copies in `PuffkinApp\store\`
