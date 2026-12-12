# Puffkin X.Y.Z (versionCode N)

## Previous releases (short summary)
<!-- One to four bullets per earlier release, newest first, each with its record path. -->
- **X.Y.Z-1 (code N-1)**, full record in `docs/releases/X.Y.Z-1.md`:
  - ...

## What changed in X.Y.Z
<!-- One numbered section per request or fix: what was asked, the cause if it was a bug, what was
     built, and anything deliberately not built (and why). -->

### 1. <Title>
- **Asked:** ...
- **Cause:** ...
- **Built:** ...

## Tests and checks
- contrast: all themes pass · `smoke.mjs` n/n · `attack.mjs` web + app n/n · `endpoint.mjs` web n/n, app n/n · `native.mjs` n/n · `journey.mjs` n/n
- Visual checks: phone (360 px) and desktop, app bundle (`html.native`) and website
- Release files: signatures verified (upload cert SHA-256 `20:72:FD:…:42:29`), permissions VIBRATE only

## Files touched
- ...
- `android/app/build.gradle` (X.Y.Z, code N), `package.json`, `js/config.js`
- `sw.js` CACHE → `puffkin-vNN`
- `docs/releases/X.Y.Z.md`, `PROJECT_NOTES.md` (§1 current state, §14 update log, §15 release history), `README.md`

## Play Console release notes
```
<en-AU>
What's new in X.Y.Z
• ...
</en-AU>
```

## Tester email (draft)

**Subject:** Puffkin X.Y.Z: ...

Hey everyone,

...

**Already testing?** Open [paste link] on your phone and tap **Update**.

**New here? Welcome!** Make sure your Play Store uses the Gmail address you joined with, open
[paste link], tap **Become a tester**, install the app, and keep it for **14 days**.

Thanks heaps,
Samiur
