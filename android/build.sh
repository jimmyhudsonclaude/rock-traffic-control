#!/bin/bash
# Builds RockTrafficControl.apk for the Fire Sticks.
# Needs: Java 17 and the Android SDK (build-tools 34, platform 34).
# The TV key lives in android/tv.key (one line, kept out of GitHub).
set -euo pipefail
cd "$(dirname "$0")"

SDK="${ANDROID_HOME:-/opt/homebrew/share/android-commandlinetools}"
BT="$SDK/build-tools/34.0.0"
JAR="$SDK/platforms/android-34/android.jar"
export JAVA_HOME="${JAVA_HOME:-/opt/homebrew/opt/openjdk@17}"
export PATH="$JAVA_HOME/bin:$PATH"

[ -f tv.key ] || { echo "Missing android/tv.key (the TV key from the Google script)."; exit 1; }
KEY="$(tr -d '[:space:]' < tv.key)"
SITE="https://jimmyhudsonclaude.github.io/rock-traffic-control"

rm -rf build && mkdir -p build/gen/org/therock/trafficcontrol build/classes build/res
cat > build/gen/org/therock/trafficcontrol/Config.java <<EOF
package org.therock.trafficcontrol;
final class Config {
    static final String TV1_URL = "$SITE/tv.html?screen=1&app=1#key=$KEY";
    static final String TV2_URL = "$SITE/tv.html?screen=2&app=1#key=$KEY";
}
EOF

echo "Packing images..."
"$BT/aapt2" compile --dir res -o build/res/
"$BT/aapt2" link -o build/unsigned.apk -I "$JAR" --manifest AndroidManifest.xml build/res/*.flat

echo "Compiling code..."
javac -source 8 -target 8 -nowarn -classpath "$JAR" -d build/classes \
  src/org/therock/trafficcontrol/*.java build/gen/org/therock/trafficcontrol/Config.java 2>&1 | grep -v "bootstrap classpath" || true
"$BT/d8" --min-api 22 --lib "$JAR" --output build $(find build/classes -name '*.class')
(cd build && zip -q unsigned.apk classes.dex)

echo "Signing..."
[ -f release.keystore ] || keytool -genkeypair -keystore release.keystore -alias rtc -keyalg RSA -keysize 2048 \
  -validity 10000 -storepass rocktraffic -keypass rocktraffic -dname "CN=Rock Traffic Control" >/dev/null 2>&1
"$BT/zipalign" -f 4 build/unsigned.apk build/aligned.apk
"$BT/apksigner" sign --ks release.keystore --ks-pass pass:rocktraffic --key-pass pass:rocktraffic \
  --out RockTrafficControl.apk build/aligned.apk
echo "Built android/RockTrafficControl.apk"
