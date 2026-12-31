# Build tool packages updated — 31 Dec 2026 (no version change)

Web tests run #40 (1.1.3) stopped at the security audit, before any test ran. New advisories had been published for five packages that only Capacitor's command-line tool uses: `glob`, `minimatch`, `@isaacs/nonrecursive-glob-match`, `rimraf` and `tar`, all moderate.

- **The app and the website were never affected.** `npm audit --omit=dev` found 0 before and after.
- **Fix:** newer lower limits in `overrides` (`package.json`): `minimatch ^11.0.25`, `glob ^15.0.14`, `tar ^8.2.1`. The audit rule itself is unchanged.
- **The signed 1.1.3 stays valid.** A release build with the new packages has the same app files as the one from GitHub; only Android's generated start-up profile (`baseline.prof`, `baseline.profm`) differs.
- **Web tests time limit:** 50 minutes instead of 30 (`.github/workflows/web-tests.yml`). It was announced in 1.1.3 but was not in that commit.

Checked: `npm audit` 0, Android sync and release build, app checks 113/113, website smoke 165/165.
