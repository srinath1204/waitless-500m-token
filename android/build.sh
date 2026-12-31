#!/usr/bin/env bash
# Build the Rapid Dine v5.12.0 debug-signed
# sideload APK. Loads the live server first (multi-phone sync) and
# bundles ../index.html as an offline fallback asset. Uses the local Android toolchain in
# ~/workspace/android-build and the same debug keystore as v3, so the APK
# installs over the previous version (package com.srinath.waitless).
set -euo pipefail

APP_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_DIR="$(cd "$APP_DIR/.." && pwd)"
TOOLCHAIN="$HOME/workspace/android-build"
JDK="$TOOLCHAIN/toolchain/jdk-17.0.21.1+2"
BT="$TOOLCHAIN/sdk/build-tools/34.0.0"
ANDROID_JAR="$TOOLCHAIN/sdk/platforms/android-34/android.jar"
KEYSTORE="$TOOLCHAIN/app/build/debug.keystore"
BUILD="$APP_DIR/build"
OUT_DIR="$HOME/workspace/your_files"
APK="$OUT_DIR/rapid-dine-v512.apk"

export JAVA_HOME="$JDK"
export PATH="$JDK/bin:$BT:$PATH"

rm -rf "$BUILD"
mkdir -p "$BUILD/classes" "$BUILD/dex" "$OUT_DIR" "$APP_DIR/assets"

echo "== Bundle web app as asset =="
cp "$REPO_DIR/index.html" "$APP_DIR/assets/index.html"
mkdir -p "$APP_DIR/assets/assets"
cp "$REPO_DIR/assets/splash.mp4" "$APP_DIR/assets/assets/splash.mp4"
cp "$REPO_DIR/assets/splash-poster.jpg" "$APP_DIR/assets/assets/splash-poster.jpg"
rm -rf "$APP_DIR/assets/assets/furniture" "$APP_DIR/assets/assets/furniture-dark"
mkdir -p "$APP_DIR/assets/assets/furniture" "$APP_DIR/assets/assets/furniture-dark"
for f in stool cafe2 square4 rect6 family8 banquet10; do
  cp "$REPO_DIR/assets/furniture/$f.webp" "$APP_DIR/assets/assets/furniture/$f.webp"
  cp "$REPO_DIR/assets/furniture-dark/$f.webp" "$APP_DIR/assets/assets/furniture-dark/$f.webp"
done

echo "== Compile resources =="
"$BT/aapt2" compile --dir "$APP_DIR/res" -o "$BUILD/compiled.zip"

echo "== Link APK (with assets) =="
"$BT/aapt2" link \
  -o "$BUILD/unsigned.apk" \
  -I "$ANDROID_JAR" \
  --manifest "$APP_DIR/AndroidManifest.xml" \
  -A "$APP_DIR/assets" \
  "$BUILD/compiled.zip"

echo "== Compile Java =="
find "$APP_DIR/src" -name '*.java' > "$BUILD/sources.txt"
"$JDK/bin/javac" -encoding UTF-8 -source 8 -target 8 \
  -bootclasspath "$ANDROID_JAR" \
  -d "$BUILD/classes" \
  @"$BUILD/sources.txt"

echo "== Dex =="
"$BT/d8" --lib "$ANDROID_JAR" --min-api 24 \
  --output "$BUILD/dex" \
  $(find "$BUILD/classes" -name '*.class')

echo "== Package dex =="
cd "$BUILD/dex"
zip -q "$BUILD/unsigned.apk" classes.dex

echo "== Zipalign =="
"$BT/zipalign" -f 4 "$BUILD/unsigned.apk" "$BUILD/aligned.apk"

echo "== Sign (debug key, sideload only) =="
"$BT/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-pass pass:android \
  --key-pass pass:android \
  --out "$APK" \
  "$BUILD/aligned.apk"

echo "== Verify =="
"$BT/apksigner" verify --verbose "$APK"
"$BT/aapt2" dump badging "$APK"
ls -lh "$APK"
echo "APK: $APK"
