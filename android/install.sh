#!/bin/bash
# Installs the app on one Fire Stick over Wi-Fi.
# Usage: ./android/install.sh 192.168.1.50   (the stick's IP address)
set -euo pipefail
cd "$(dirname "$0")"
IP="${1:?Give the Fire Stick IP address, like: ./android/install.sh 192.168.1.50}"
ADB=/opt/homebrew/share/android-commandlinetools/platform-tools/adb
PKG=org.therock.trafficcontrol

echo "Connecting to $IP (look at the TV and choose Allow if it asks)..."
"$ADB" connect "$IP:5555"
for i in $(seq 1 30); do
  "$ADB" -s "$IP:5555" get-state 2>/dev/null | grep -q device && break
  sleep 2
done
"$ADB" -s "$IP:5555" get-state | grep -q device || { echo "The stick didn't allow the connection. Check the TV for an Allow prompt and run this again."; exit 1; }

echo "Installing..."
"$ADB" -s "$IP:5555" install -r RockTrafficControl.apk
# Lets the app reopen itself after the stick restarts.
"$ADB" -s "$IP:5555" shell appops set $PKG SYSTEM_ALERT_WINDOW allow || true
# Save it to storage now; otherwise a restart soon after install can wipe it.
"$ADB" -s "$IP:5555" shell appops write-settings || true
"$ADB" -s "$IP:5555" shell am start -n $PKG/.MainActivity
echo "Done. Pick TV 1 or TV 2 on the screen."
