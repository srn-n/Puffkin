# Puffkin on Google Play: release guide

App: **Puffkin: Cute Period Tracker** · package `com.simplymadestudio.puffkin` (permanent once uploaded) · version 1.5.0 (versionCode 2).

The app is the website bundled with Capacitor 8. It has **no INTERNET permission**. Since 1.8.0 the permissions are `VIBRATE`, plus `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED` and `WAKE_LOCK` for the optional on-phone period reminder (from `@capacitor/local-notifications`). `SCHEDULE_EXACT_ALARM` is removed in the manifest, so no exact-alarm declaration is needed.
Everything a person logs stays in the app's own storage on their phone.

## 1. The upload key

Play App Signing keeps the real app-signing key at Google. You sign uploads with your own **upload key**. If you ever
lose it, Play support can reset it, but that takes days, so back it up.

**Done 14 Nov 2026:** `C:\Working Projects\PuffkinApp\keys\puffkin-upload.jks` + `keystore.properties` (alias
`upload`, upload cert SHA-256 `20:72:FD:…:42:29`). It was made on your PC and has never left it.

- It **stays in that folder**: never copy it into the repo or to GitHub, never send it to anyone (PROJECT_NOTES.md §2 rule 11).
- Back it up in two places (a USB stick and a password manager).
- For a fresh key (only if Play support resets it): `keytool -genkeypair -keystore puffkin-upload.jks -storetype PKCS12 -alias upload -keyalg RSA -keysize 4096 -validity 10000`
  (`keytool` ships with Android Studio: `"C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe"`).

## 2. Build and sign (same flow as Bouncy Calculator)

Builds come out **unsigned** everywhere. Signing happens only on your PC, reading the key where it is.

**On your PC:** double-click `build-release.cmd`. It builds, signs with `..\PuffkinApp\keys`, and writes
`PuffkinApp\Puffkin-<version>.aab` (for Play), `Puffkin-<version>.apk` (for your phone) and `SHA256SUMS.txt`.

**From GitHub:** every push to main runs **Actions → Android app**. Artifact `puffkin-android` (14 days):
`app-release.aab`, `app-release-unsigned.apk`, `apksigner.jar`, `SHA256SUMS.txt`. Download it, check the checksums
and sign the files on your PC with the key read in place (steps in PROJECT_NOTES.md §15). The workflow
fails if the INTERNET permission ever creeps back in. No GitHub secrets are needed.

## 3. Check before uploading

- Permissions: `aapt2 dump permissions PuffkinApp\Puffkin-<ver>.apk` → VIBRATE, POST_NOTIFICATIONS, RECEIVE_BOOT_COMPLETED, WAKE_LOCK (no INTERNET, no SCHEDULE_EXACT_ALARM)
  (plus androidx's internal `…DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`, which is normal). No `INTERNET`.
- Signature: `apksigner verify --print-certs PuffkinApp\Puffkin-1.5.0.apk` shows your upload key.
- **On a real phone** (install the APK, or Android Studio → Run):
  - [ ] First open: splash, onboarding, girl/guy step, mate appears.
  - [ ] Log a day, close the app fully, reopen: the entry is still there.
  - [ ] Back button: from a guide topic goes to Guide, from Settings → Privacy goes to Settings, from any tab goes to
        Today, on Today the app goes to the background (reopen: same state). Back closes an open sheet/dialog first.
  - [ ] Status bar and gesture bar: nothing hidden under them (top bar, tab bar, bottom sheets).
  - [ ] Tap the mate: sounds play and the phone buzzes (Settings → Sounds → vibration).
  - [ ] Airplane mode: everything works the same (the app never needs the internet).
  - [ ] Settings → export backup and the feedback page's email/copy buttons.
  - [ ] A guide source link opens in the phone's browser (the app itself has no internet).

## 4. Play Console (first time)

1. Create app → name **Puffkin: Cute Period Tracker**, default language English, **App**, **Free**.
2. **Play App Signing: keep it on** (default).
3. Fill **App content** and the **Main store listing** from `release/store/LISTING.md`.
4. **Health apps declaration:** tick *Period tracking* (and nothing else). The listing and the app both say Puffkin is not
   a medical device and can't be used as contraception.
5. **New personal developer accounts:** before production you need a **closed test with at least 12 testers opted in for
   14 days in a row**. Testing → Closed testing → create a track, upload the .aab, add testers (an email list or a Google
   Group), share the opt-in link. Start this as soon as the first bundle is ready. Organisation accounts are exempt.
6. After the 14 days: apply for production access, answer the questions about the test, then promote the release.

## 5. Every update

- [ ] Change the app (website code), run the tests (`npm run test:all`, `npm run test:app`).
- [ ] Raise `versionCode` by 1 in `android/app/build.gradle` (Play rejects a code it has seen). The name is the code's
      tens and ones: 13 = 1.1.3, 19 = 1.1.9, 20 = 1.2.0. Keep `versionName` equal to `js/config.js` and `package.json`.
- [ ] Write `docs/releases/<version>.md` (from `_TEMPLATE.md`), update PROJECT_NOTES.md and README.
- [ ] Push, then `build-release.cmd` (or sign the CI build on the PC) → update `PuffkinApp\PLAY-STORE-UPLOAD.md`, delete the previous version's files → upload the new .aab with the release notes from the record.
- [ ] Target SDK: Play raises the minimum every year (36 for 2026). Google announces the next one each spring; bump
      `targetSdkVersion` in `android/variables.gradle` then.
