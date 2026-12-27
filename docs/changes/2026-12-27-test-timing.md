# 27 Dec 2026 — two 1.0.10 checks depended on the machine they ran on

**Seen:** the Web tests for 1.0.10 failed on GitHub (51/52 bug checks) and one check took ten minutes. The app itself was right both times, so the version stays 1.0.10.

## Cause
- **Emergency numbers:** her country comes from the time zone. GitHub's machine is on UTC, which has no country, so the list to pick from is open on purpose. The check expected it to be folded.
- **Mate's options:** the check tapped and started listening at the same moment. On a slow machine the tap landed first, so it waited for the next closing: the mate's own check-in, ten minutes later.

## Fix
`tests/bugs.mjs` only: the check sets its own time zone, a new check covers "country unknown", and the listener is in place before the tap, with a 5-second limit.

## Tests
Both suites pass on UTC (website 53/53, app 55/55). With the outside tap and the folding broken on purpose, the checks fail within seconds. The options closed 36 times out of 36, also with the processor slowed 20 times.
