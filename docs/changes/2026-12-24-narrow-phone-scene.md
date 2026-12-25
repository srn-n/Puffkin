# 24 Dec 2026 — the Today scene no longer stretches on narrow phones

**Reported:** on an Honor 200 the scene at the top of Today was stretched, with the mate out of place and no window.

## Cause
`css/app.css` had a rule for screens 360 px wide or less that stacked the scene: one column, the mate under the words, the window hidden. A 1200 px wide screen can report 360 px or less when the phone's **Display size** is set larger, so a big phone could fall into it. (Reproduced at that width in a browser; the setting on the reported phone was not checked.)

## Fix
At 360 px and below the scene keeps its two columns: words on the left, the mate on the right with the window above. The mate, text and padding are slightly smaller. Wider phones are unchanged. Applies to the website and the Android app (from 1.0.9).

## Tests
`tests/bugs.mjs`: the mate stays beside the words, under the window, from 280 to 400 px wide, for all seven mates at 360 px and three app styles. It fails on the old rule.
