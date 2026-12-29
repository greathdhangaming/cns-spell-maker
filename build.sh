#!/usr/bin/env bash
set -euo pipefail

# ---------------------------------------------------------------------------
# CNS Spell Maker — Android release APK build script
# Run from the project root in Git Bash on Windows.
# First-time setup: run ./setup.sh once before using this script.
# ---------------------------------------------------------------------------

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MOBILE_DIR="$SCRIPT_DIR/mobile"
OUTPUT_APK="$MOBILE_DIR/android/app/build/outputs/apk/release/app-release.apk"

RED='\033[0;31m'; YELLOW='\033[1;33m'; GREEN='\033[0;32m'; CYAN='\033[0;36m'; NC='\033[0m'
info()  { echo -e "${CYAN}[build]${NC} $*"; }
ok()    { echo -e "${GREEN}[ok]${NC}    $*"; }
warn()  { echo -e "${YELLOW}[warn]${NC}  $*"; }
die()   { echo -e "${RED}[error]${NC} $*"; exit 1; }

# ---------------------------------------------------------------------------
# 1. Resolve JAVA_HOME — prefer Eclipse Adoptium JDK 17, fall back to env/PATH
# ---------------------------------------------------------------------------
if [[ -z "${JAVA_HOME:-}" ]]; then
  ADOPTIUM="/c/Program Files/Eclipse Adoptium"
  if [[ -d "$ADOPTIUM" ]]; then
    # pick the first jdk-17* directory found
    JDK17=$(find "$ADOPTIUM" -maxdepth 1 -type d -name "jdk-17*" | sort | head -1)
    if [[ -n "$JDK17" ]]; then
      export JAVA_HOME="$JDK17"
      info "JAVA_HOME auto-detected: $JAVA_HOME"
    fi
  fi
fi

[[ -z "${JAVA_HOME:-}" ]] && die "JAVA_HOME is not set and could not be auto-detected.\nInstall Eclipse Temurin JDK 17 from https://adoptium.net/ or set JAVA_HOME manually."
[[ -f "$JAVA_HOME/bin/java" || -f "$JAVA_HOME/bin/java.exe" ]] || die "JAVA_HOME set to '$JAVA_HOME' but java binary not found there."
ok "Java: $JAVA_HOME"

# ---------------------------------------------------------------------------
# 2. Resolve ANDROID_HOME
# ---------------------------------------------------------------------------
if [[ -z "${ANDROID_HOME:-}" ]]; then
  LOCALAPPDATA_UNIX=$(echo "$LOCALAPPDATA" | sed 's|\\|/|g' | sed 's|^\([A-Za-z]\):|/\L\1|')
  CANDIDATE="$LOCALAPPDATA_UNIX/Android/Sdk"
  if [[ -d "$CANDIDATE" ]]; then
    export ANDROID_HOME="$CANDIDATE"
    info "ANDROID_HOME auto-detected: $ANDROID_HOME"
  fi
fi

[[ -z "${ANDROID_HOME:-}" ]] && die "ANDROID_HOME is not set and could not be auto-detected.\nInstall Android Studio and the Android SDK, or set ANDROID_HOME manually."
[[ -d "$ANDROID_HOME" ]] || die "ANDROID_HOME set to '$ANDROID_HOME' but directory does not exist."
ok "Android SDK: $ANDROID_HOME"

# ---------------------------------------------------------------------------
# 3. Ensure Node.js is on PATH
# ---------------------------------------------------------------------------
if ! command -v node &>/dev/null; then
  export PATH="/c/Program Files/nodejs:$PATH"
fi
command -v node &>/dev/null || die "Node.js not found. Install from https://nodejs.org/"
ok "Node: $(node --version)"

# ---------------------------------------------------------------------------
# 4. npm install (mobile deps)
# ---------------------------------------------------------------------------
info "Installing JS dependencies..."
cd "$MOBILE_DIR"
npm install
ok "npm install done"

# ---------------------------------------------------------------------------
# 5. expo prebuild — generate android/ folder
# ---------------------------------------------------------------------------
info "Running expo prebuild..."
npx expo prebuild --platform android --clean
ok "prebuild done"

# ---------------------------------------------------------------------------
# 6. Check ninja is the correct version (run ./setup.sh if not)
# ---------------------------------------------------------------------------
NINJA_TARGET="$ANDROID_HOME/cmake/3.22.1/bin/ninja.exe"
if [[ -f "$NINJA_TARGET" ]]; then
  NINJA_VER=$("$NINJA_TARGET" --version 2>/dev/null || echo "unknown")
  if [[ "$NINJA_VER" != "1.12.1" ]]; then
    die "Ninja is version $NINJA_VER — build will fail on Windows due to 260-char path limit.\nRun ./setup.sh first to fix this (one-time setup)."
  fi
  ok "Ninja: $NINJA_VER"
fi

# ---------------------------------------------------------------------------
# 7. Build release APK
# ---------------------------------------------------------------------------
info "Building release APK (this takes a few minutes)..."
cd "$MOBILE_DIR/android"

JAVA_HOME="$JAVA_HOME" ANDROID_HOME="$ANDROID_HOME" PATH="/c/Program Files/nodejs:$PATH" \
  ./gradlew assembleRelease

# ---------------------------------------------------------------------------
# Done
# ---------------------------------------------------------------------------
if [[ -f "$OUTPUT_APK" ]]; then
  ok "Build succeeded!"
  echo ""
  echo -e "  APK: ${GREEN}${OUTPUT_APK}${NC}"
  echo ""
  echo "To install via ADB WiFi:"
  echo "  1. Enable Wireless Debugging on your phone (Developer Options)"
  echo "  2. Tap 'Pair device with pairing code' and run:"
  echo "       adb pair <IP:PORT> <CODE>"
  echo "  3. Then push the APK:"
  echo "       adb push \"$OUTPUT_APK\" \"//sdcard/Download/cns-spell-maker.apk\""
  echo "  4. Open Files on the phone and tap the APK to install."
else
  die "Gradle exited successfully but APK not found at expected path:\n  $OUTPUT_APK"
fi
