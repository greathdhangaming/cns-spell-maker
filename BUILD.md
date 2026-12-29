# Build Instructions

## Project Structure

- `src/` — CLI app (TypeScript, Node.js) — test harness during development
- `mobile/` — Android app (Expo / React Native)

## Prerequisites

- Node.js — `C:\Program Files\nodejs\`
- Java JDK 17 — `C:\Program Files\Eclipse Adoptium\jdk-17.0.10.7-hotspot\` (use this path — NOT Program Files\Microsoft)
- Android SDK — `C:\Users\donal\AppData\Local\Android\Sdk`
- Android device (USB debugging on) or a running emulator

Set these env vars if not already in your system environment:

```
ANDROID_HOME=C:\Users\donal\AppData\Local\Android\Sdk
JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-17.0.10.7-hotspot
```

## Running the CLI (test harness)

From the project root:

```
npm install
npm start
```

## Building and Running the Android App (local)

All commands run from the `mobile/` directory:

```
cd mobile
npm install
npx expo run:android
```

This compiles with Gradle and installs the debug APK directly onto the connected device or emulator. No cloud services needed.

To just start the Expo dev server (requires Expo Go app on the device):

```
npm start
```

## Generating a Release APK (local, no EAS)

Run from Git Bash. `PATH` must include Node.js or Gradle will fail to start.

```
cd mobile
npx expo prebuild --platform android --clean   # regenerate android/ folder (--clean required if project path changed)
cd android
JAVA_HOME="/c/Program Files/Eclipse Adoptium/jdk-17.0.10.7-hotspot" \
ANDROID_HOME="/c/Users/donal/AppData/Local/Android/Sdk" \
PATH="/c/Program Files/nodejs:$PATH" \
./gradlew assembleRelease
```

Output: `android/app/build/outputs/apk/release/app-release.apk`

For a debug APK (faster, no JS bundle — only useful with Metro running):

```
./gradlew assembleDebug
```

Output: `android/app/build/outputs/apk/debug/app-debug.apk`

**Important:** debug APKs do not bundle JS — they connect to Metro at runtime. The app will show "Unable to load script" if installed standalone. Use `assembleRelease` for a self-contained APK.

## Transferring APK to Phone via ADB WiFi

Enable **Wireless debugging** in Developer Options on the phone, then tap **Pair device with pairing code**.

```bash
# Pair (use the IP:port and code shown on the phone's pairing screen)
adb pair 192.168.x.x:PORT CODE

# Check it connected automatically (it usually does after pairing)
adb devices

# Push APK to Downloads folder (use // prefix in Git Bash to avoid path mangling)
adb push path/to/app.apk "//sdcard/Download/app.apk"
```

Then open the file manager on the phone, tap the APK, and install it.

## EAS Cloud Build (optional, for signed release builds)

The project is linked to EAS: `@donaldpetersongamedev/cns-spell-maker`

Run from the **project root** (not `mobile/`) in Git Bash:

```
PATH="/c/Program Files/nodejs:$PATH" EAS_NO_VCS=1 eas build --platform android --profile preview --non-interactive
```

Build profiles (`eas.json`): `development`, `preview`, `production`

Logs: https://expo.dev/accounts/donaldpetersongamedev/projects/cns-spell-maker/builds

## Notes

- `npx expo run:android` is the recommended local dev workflow on Windows.
- `eas build --local` does not support Windows (requires macOS or Linux).
- `EAS_NO_VCS=1` is needed because there is no git repo. Run `git init` in the project root to remove this requirement.
- The mobile app config is in `mobile/app.json`. The root `app.json` is only for EAS project linkage.
- If the project is moved to a new path, re-run `npx expo prebuild --platform android --clean` — the android/ folder embeds absolute paths at generation time.

## Windows Path Length Fix (one-time setup)

The Android SDK's bundled `ninja.exe` (cmake 3.22.1) has a hardcoded 260-character path limit in its source — the Windows long paths registry setting does **not** fix it. React Native's CMake build encodes full absolute source paths into `.o` filenames, which exceeds 260 chars.

Fix: replace ninja with a newer build that removed the limit.

```bash
curl -L -o "$TEMP/ninja-win.zip" "https://github.com/ninja-build/ninja/releases/download/v1.12.1/ninja-win.zip"
unzip -o "$TEMP/ninja-win.zip" ninja.exe -d "$TEMP/ninja-extracted"
cp "$TEMP/ninja-extracted/ninja.exe" "/c/Users/donal/AppData/Local/Android/Sdk/cmake/3.22.1/bin/ninja.exe"
```

This only needs to be done once per machine (or after reinstalling the Android SDK).
