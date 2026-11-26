# 26 Nov 2026 — Today hero uses its whole card (website, wide screens)

**Asked by the owner** (with a screenshot of the Today card): "use the empty space properly".

## What was wrong
On a computer the side menu takes 250 px, so the Today hero is a narrow column. It stretches to the height of the cycle card beside it, but its words were centred vertically next to the mate, which left a big empty band at the top. Between 900 and 1100 px it was worse: the title was squeezed to a few letters per line.

## What changed (website only)
- **1180 px and wider:** the greeting, "Today with …", the date and the mate's line sit at the top at full width (the bubble now points down to the mate). Below them, the window, the mate (up to 250 px) and the rug fill the rest of the card, with the mate standing on the rug.
- **900–1179 px:** the hero and the cycle card sit one above the other at full width. The hero keeps the side-by-side layout tablets use.
- Unchanged: phones, the Android app, and the "simple" vibe's compact card. The 1.0.0 (versionCode 2) AAB/APK doesn't need rebuilding.

## Technical
- `css/app.css`: the "Today hero on the website's wide layout" block at the end, under `html[data-platform="web"]:not([data-vibe="simple"])`.
- `sw.js`: cache `puffkin-v23`.
- `tests/smoke.mjs`: new check that the hero's words start near the top of the card (32 px), the title fits in one or two lines, and the mate is below the words.

## Test results
smoke 165/165 · attack 27/27 · endpoint web 28/28 · native 37/37 · contrast OK.
