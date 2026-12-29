#!/usr/bin/env bash
set -euo pipefail

# ---------------------------------------------------------------------------
# CNS Spell Maker — one-time machine setup (run before your first build)
# Run from the project root in Git Bash on Windows.
# ---------------------------------------------------------------------------

RED='\033[0;31m'; YELLOW='\033[1;33m'; GREEN='\033[0;32m'; CYAN='\033[0;36m'; NC='\033[0m'
info()  { echo -e "${CYAN}[setup]${NC} $*"; }
ok()    { echo -e "${GREEN}[ok]${NC}    $*"; }
warn()  { echo -e "${YELLOW}[warn]${NC}  $*"; }
die()   { echo -e "${RED}[error]${NC} $*"; exit 1; }

# ---------------------------------------------------------------------------
# 1. Node.js
# ---------------------------------------------------------------------------
if ! command -v node &>/dev/null; then
  export PATH="/c/Program Files/nodejs:$PATH"
fi
command -v node &>/dev/null \
  || die "Node.js not found.\nDownload and install from https://nodejs.org/ (LTS), then re-run this script."
ok "Node: $(node --version)"

# ---------------------------------------------------------------------------
# 2. Java JDK 17
# ---------------------------------------------------------------------------
if [[ -z "${JAVA_HOME:-}" ]]; then
  ADOPTIUM="/c/Program Files/Eclipse Adoptium"
  if [[ -d "$ADOPTIUM" ]]; then
    JDK17=$(find "$ADOPTIUM" -maxdepth 1 -type d -name "jdk-17*" | sort | head -1)
    [[ -n "$JDK17" ]] && export JAVA_HOME="$JDK17"
  fi
fi
[[ -z "${JAVA_HOME:-}" ]] \
  && die "JDK 17 not found.\nInstall Eclipse Temurin JDK 17 from https://adoptium.net/ and re-run this script."
[[ -f "$JAVA_HOME/bin/java" || -f "$JAVA_HOME/bin/java.exe" ]] \
  || die "JAVA_HOME='$JAVA_HOME' but no java binary found there."
ok "Java: $JAVA_HOME"

# ---------------------------------------------------------------------------
# 3. Android SDK
# ---------------------------------------------------------------------------
if [[ -z "${ANDROID_HOME:-}" ]]; then
  LOCALAPPDATA_UNIX=$(echo "$LOCALAPPDATA" | sed 's|\\|/|g' | sed 's|^\([A-Za-z]\):|/\L\1|')
  CANDIDATE="$LOCALAPPDATA_UNIX/Android/Sdk"
  [[ -d "$CANDIDATE" ]] && export ANDROID_HOME="$CANDIDATE"
fi
[[ -z "${ANDROID_HOME:-}" ]] \
  && die "Android SDK not found.\nInstall Android Studio from https://developer.android.com/studio, open it once to install the SDK, then re-run this script."
[[ -d "$ANDROID_HOME" ]] \
  || die "ANDROID_HOME='$ANDROID_HOME' does not exist."
ok "Android SDK: $ANDROID_HOME"

# ---------------------------------------------------------------------------
# 4. Ninja fix — replace the ninja bundled with cmake 3.22.1 with v1.12.1
#
#    The Android SDK's cmake 3.22.1 ships with a ninja that has a hardcoded
#    260-character path limit in its source. React Native's CMake build
#    encodes full absolute source paths into .o filenames, which exceeds this.
#    The Windows long-paths registry setting does NOT fix it — the limit is
#    compiled into ninja itself. Replacing it is the standard community fix.
#    This only needs to be done once per machine.
# ---------------------------------------------------------------------------
NINJA_TARGET="$ANDROID_HOME/cmake/3.22.1/bin/ninja.exe"

if [[ ! -f "$NINJA_TARGET" ]]; then
  warn "cmake/3.22.1 not found in Android SDK at: $ANDROID_HOME/cmake/3.22.1"
  warn "Open Android Studio → SDK Manager → SDK Tools → CMake and install version 3.22.1, then re-run this script."
  exit 1
fi

NINJA_VER=$("$NINJA_TARGET" --version 2>/dev/null || echo "unknown")
if [[ "$NINJA_VER" == "1.12.1" ]]; then
  ok "Ninja already up to date (1.12.1) — nothing to do"
else
  info "Replacing ninja $NINJA_VER → 1.12.1..."
  NINJA_ZIP="$TEMP/ninja-win.zip"
  NINJA_TMP="$TEMP/ninja-extracted"
  curl -L -o "$NINJA_ZIP" "https://github.com/ninja-build/ninja/releases/download/v1.12.1/ninja-win.zip" \
    || die "Download failed. Check your internet connection."
  mkdir -p "$NINJA_TMP"
  unzip -o "$NINJA_ZIP" ninja.exe -d "$NINJA_TMP" \
    || die "Failed to unzip ninja."
  cp "$NINJA_TMP/ninja.exe" "$NINJA_TARGET" \
    || die "Failed to copy ninja.exe — try running Git Bash as Administrator."
  ok "Ninja updated to $("$NINJA_TARGET" --version)"
fi

echo ""
ok "Machine setup complete. Run ./build.sh to build the APK."
