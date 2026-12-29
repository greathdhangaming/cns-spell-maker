# CNS Spell Maker

An Android app for building spells in the [Crown & Skull](https://freeleaguepublishing.com/games/crown-skull/) tabletop RPG. Pick a base spell, add effects (costs points), add limitations (saves points), and get a formatted spell card you can save and reference at the table.

![screenshot](Screenshot_20261228-003033_mobile.png)

## Prerequisites

Install these once before building:

- **Node.js** (LTS) — https://nodejs.org/
- **Eclipse Temurin JDK 17** — https://adoptium.net/
- **Android Studio** — https://developer.android.com/studio (install it and open it once so it downloads the Android SDK)
- **Git Bash** — included with Git for Windows: https://git-scm.com/

## Building the APK

```bash
# 1. Clone the repo
git clone https://github.com/greathdhangaming/cns-spell-maker.git
cd cns-spell-maker

# 2. One-time machine setup (fixes a Windows path-length issue in the Android SDK)
bash setup.sh

# 3. Build the release APK
bash build.sh
```

Output: `mobile/android/app/build/outputs/apk/release/app-release.apk`

Both scripts auto-detect your JDK, Android SDK, and Node.js — no manual environment variables needed on a standard install.

## Installing on your phone

**Option A — USB**

Connect your phone, enable USB debugging in Developer Options, then:

```bash
adb install mobile/android/app/build/outputs/apk/release/app-release.apk
```

**Option B — WiFi**

Enable **Wireless Debugging** in Developer Options, tap **Pair device with pairing code**, then:

```bash
# Pair (use the IP:port and code shown on the phone)
adb pair <IP:PORT> <CODE>

# Push the APK to Downloads
adb push mobile/android/app/build/outputs/apk/release/app-release.apk "//sdcard/Download/cns-spell-maker.apk"
```

Then open the Files app on your phone and tap the APK to install.

## Project structure

```
mobile/       Android app (Expo / React Native)
src/          CLI spell builder (TypeScript) — dev test harness
BUILD.md      Detailed build notes and troubleshooting
```
