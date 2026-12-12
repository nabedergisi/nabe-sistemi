#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-/opt/android-sdk}}"
BUILD_TOOLS="${BUILD_TOOLS_DIR:-$(ls -d "$SDK/build-tools"/* 2>/dev/null | sort -V | tail -n 1)}"
PLATFORM_JAR="${ANDROID_JAR:-$SDK/platforms/android-35/android.jar}"

if [[ ! -f "$PLATFORM_JAR" ]]; then
  PLATFORM_JAR="$(ls "$SDK"/platforms/android-*/android.jar | sort -V | tail -n 1)"
fi

SRC_ROOT="$SCRIPT_DIR/app/src/main"
OUT_DIR="${OUT_DIR:-$SCRIPT_DIR/build}"
APK_OUT="${APK_OUT:-$OUT_DIR/Nabe.apk}"

KEYSTORE="${KEYSTORE_PATH:-$OUT_DIR/debug.jks}"
KEY_ALIAS="${KEY_ALIAS:-nabe}"
KEYSTORE_PASS="${KEYSTORE_PASS:-nabedebug}"
KEY_PASS="${KEY_PASS:-$KEYSTORE_PASS}"

rm -rf "$OUT_DIR/gen" "$OUT_DIR/obj" "$OUT_DIR/dex" "$OUT_DIR/res.zip" "$OUT_DIR/unaligned.apk" "$OUT_DIR/aligned.apk"
mkdir -p "$OUT_DIR/gen" "$OUT_DIR/obj" "$OUT_DIR/dex"

echo "==> Compiling Android resources with aapt2..."
"$BUILD_TOOLS/aapt2" compile --dir "$SRC_ROOT/res" -o "$OUT_DIR/res.zip"

echo "==> Linking resources & generating R.java..."
"$BUILD_TOOLS/aapt2" link \
  -I "$PLATFORM_JAR" \
  --manifest "$SRC_ROOT/AndroidManifest.xml" \
  --java "$OUT_DIR/gen" \
  -o "$OUT_DIR/unaligned.apk" \
  "$OUT_DIR/res.zip"

echo "==> Compiling Java sources..."
mapfile -t JAVA_FILES < <(find "$SRC_ROOT/java" "$OUT_DIR/gen" -name '*.java')
javac --release 11 \
  -classpath "$PLATFORM_JAR" \
  -d "$OUT_DIR/obj" \
  "${JAVA_FILES[@]}"

echo "==> Dexing bytecode with d8..."
mapfile -t CLASS_FILES < <(find "$OUT_DIR/obj" -name '*.class')
"$BUILD_TOOLS/d8" \
  --release \
  --min-api 26 \
  --lib "$PLATFORM_JAR" \
  --output "$OUT_DIR/dex" \
  "${CLASS_FILES[@]}"

echo "==> Packaging classes.dex into APK..."
(cd "$OUT_DIR/dex" && zip -q -u "$OUT_DIR/unaligned.apk" classes.dex)

echo "==> Aligning APK..."
"$BUILD_TOOLS/zipalign" -f -p 4 "$OUT_DIR/unaligned.apk" "$OUT_DIR/aligned.apk"

if [[ ! -f "$KEYSTORE" ]]; then
  echo "==> Generating temporary debug keystore at $KEYSTORE..."
  keytool -genkeypair -v \
    -keystore "$KEYSTORE" \
    -storepass "$KEYSTORE_PASS" \
    -keypass "$KEY_PASS" \
    -alias "$KEY_ALIAS" \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Nabe, OU=Nabe, O=NabeDergisi, L=Istanbul, C=TR" >/dev/null 2>&1
fi

echo "==> Signing APK..."
"$BUILD_TOOLS/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-key-alias "$KEY_ALIAS" \
  --ks-pass "pass:$KEYSTORE_PASS" \
  --key-pass "pass:$KEY_PASS" \
  --out "$APK_OUT" \
  "$OUT_DIR/aligned.apk"

echo "==> Verifying APK signature..."
"$BUILD_TOOLS/apksigner" verify --print-certs "$APK_OUT"

ls -lh "$APK_OUT"
