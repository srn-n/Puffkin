# 2026-11-14: Android build flow now matches Bouncy Calculator

## Why
The v1.4 setup signed the app on GitHub using four repository secrets holding the upload key. That puts a copy
of the key on GitHub. Bouncy Calculator's flow keeps the key on the owner's PC only, and the owner chose that
flow for Puffkin. The secrets were never added to GitHub.

## What changed
- `.github/workflows/android.yml` builds **unsigned** files only. Artifact `puffkin-android` (14 days):
  `app-release.aab`, `app-release-unsigned.apk`, `apksigner.jar`, `SHA256SUMS.txt`. It still fails if the INTERNET
  permission comes back. No secrets are used.
- `android/app/build.gradle` no longer has a signing config (and never reads `keys/`).
- `build-release.cmd` builds unsigned on the PC, then signs **in place** with
  `..\PuffkinApp\keys\puffkin-upload.jks` and writes `PuffkinApp\Puffkin-<version>.aab/.apk` + `SHA256SUMS.txt`.
  The key is never copied.
- `PuffkinApp\keys\GITHUB-SECRETS.txt` was emptied (it held the key as base64). Delete the file.
- New record files, as in Bouncy Calculator: `docs/releases/<version>.md` for every app update (from
  `_TEMPLATE.md`), `docs/changes/YYYY-MM-DD-<topic>.md` for changes without a version bump.
- `PROJECT_NOTES.md`: house rules for releases, §1 current state, §15 Releasing + release history.
- `PuffkinApp\PLAY-STORE-UPLOAD.md` added (version, code, checksums, what to paste in Play Console).

## How a release works now
1. Bump `versionCode` (+1) and `versionName` in `android/app/build.gradle` (+ `package.json`, `js/config.js`).
2. Write `docs/releases/<version>.md`, update PROJECT_NOTES.md and README. Tests pass.
3. Owner pushes. Vercel deploys the site; GitHub Actions builds the unsigned files.
4. Signing on the owner's PC, either:
   - `build-release.cmd` (builds and signs locally), or
   - download the `puffkin-android` artifact, check `SHA256SUMS.txt`, and sign it on the PC with the key
     read in place (AAB: JAR signature with SHA-256; APK: `apksigner.jar`).
5. Put `Puffkin-<version>.aab/.apk` in `PuffkinApp`, update `PLAY-STORE-UPLOAD.md`, delete the previous version's
   files and any temporary copies. Upload the AAB in Play Console.
