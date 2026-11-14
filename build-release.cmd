@echo off
rem Builds Puffkin for Google Play on this PC and signs it, without the key ever leaving PuffkinApp\keys.
rem   1. builds the AAB + APK unsigned (same as GitHub Actions)
rem   2. signs them with ..\PuffkinApp\keys\puffkin-upload.jks (read in place, never copied)
rem   3. writes ..\PuffkinApp\Puffkin-<version>.aab / .apk + SHA256SUMS.txt
rem Needs: Node.js 22+, Android Studio (its JDK and Android SDK with build-tools 36.0.0).
setlocal EnableDelayedExpansion
cd /d "%~dp0"
set "APPDIR=%~dp0..\PuffkinApp"
set "KEYS=%APPDIR%\keys"
if not exist "%KEYS%\keystore.properties" ( echo Missing %KEYS%\keystore.properties & exit /b 1 )
if not defined JAVA_HOME if exist "C:\Program Files\Android\Android Studio\jbr\bin\java.exe" set "JAVA_HOME=C:\Program Files\Android\Android Studio\jbr"
if not defined ANDROID_HOME if exist "%LOCALAPPDATA%\Android\Sdk" set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
if not defined JAVA_HOME ( echo Install Android Studio, or set JAVA_HOME to a JDK 21. & exit /b 1 )
if not defined ANDROID_HOME ( echo Open Android Studio once so it installs the Android SDK, or set ANDROID_HOME. & exit /b 1 )
set "BT=%ANDROID_HOME%\build-tools\36.0.0"
if not exist "%BT%\apksigner.bat" ( echo Install Android SDK build-tools 36.0.0 in Android Studio ^(SDK Manager^). & exit /b 1 )

for /f "usebackq tokens=1,* delims==" %%a in ("%KEYS%\keystore.properties") do set "KP_%%a=%%b"
for /f "tokens=2 delims== " %%v in ('findstr /r /c:"^ *versionName " android\app\build.gradle') do set "VN=%%~v"
for /f "tokens=2 delims= " %%v in ('findstr /r /c:"^ *versionCode " android\app\build.gradle') do set "VC=%%~v"
echo Building Puffkin %VN% (versionCode %VC%)...

call npm install --no-audit --no-fund || exit /b 1
call npm run android:sync || exit /b 1
pushd android
call gradlew.bat --no-daemon clean bundleRelease assembleRelease || ( popd & exit /b 1 )
popd

set "OUT_AAB=%APPDIR%\Puffkin-%VN%.aab"
set "OUT_APK=%APPDIR%\Puffkin-%VN%.apk"
copy /y android\app\build\outputs\bundle\release\app-release.aab "%OUT_AAB%" >nul || exit /b 1
"%JAVA_HOME%\bin\jarsigner.exe" -keystore "%KEYS%\%KP_storeFile%" -storepass "!KP_storePassword!" -keypass "!KP_keyPassword!" -sigalg SHA256withRSA -digestalg SHA-256 "%OUT_AAB%" %KP_keyAlias% >nul || exit /b 1
call "%BT%\apksigner.bat" sign --ks "%KEYS%\%KP_storeFile%" --ks-pass "pass:!KP_storePassword!" --ks-key-alias %KP_keyAlias% --key-pass "pass:!KP_keyPassword!" --out "%OUT_APK%" android\app\build\outputs\apk\release\app-release-unsigned.apk || exit /b 1
if exist "%OUT_APK%.idsig" del "%OUT_APK%.idsig"

"%JAVA_HOME%\bin\jarsigner.exe" -verify "%OUT_AAB%" | findstr /c:"jar verified" || exit /b 1
call "%BT%\apksigner.bat" verify --print-certs "%OUT_APK%" | findstr /c:"SHA-256"
pushd "%APPDIR%"
certutil -hashfile "Puffkin-%VN%.aab" SHA256 | findstr /v ":" > "%TEMP%\pk1.txt"
certutil -hashfile "Puffkin-%VN%.apk" SHA256 | findstr /v ":" > "%TEMP%\pk2.txt"
set /p H1=<"%TEMP%\pk1.txt"
set /p H2=<"%TEMP%\pk2.txt"
( echo !H1!  Puffkin-%VN%.aab& echo !H2!  Puffkin-%VN%.apk ) > SHA256SUMS.txt
del "%TEMP%\pk1.txt" "%TEMP%\pk2.txt"
popd
echo.
echo Done: %OUT_AAB%  (upload to Play)
echo       %OUT_APK%  (install on your phone)
echo Update PuffkinApp\PLAY-STORE-UPLOAD.md and delete the previous version's .aab/.apk.
