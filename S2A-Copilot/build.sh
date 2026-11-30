#!/bin/zsh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
BUILD="$ROOT/build-beta"
APP="$BUILD/S2A Pilot Bridge.app"
MACOS="$APP/Contents/MacOS"
RESOURCES="$APP/Contents/Resources"

rm -rf "$BUILD"
mkdir -p "$MACOS" "$RESOURCES"

for S2A_ARCH in arm64 x86_64; do
  xcrun swiftc -swift-version 5 -parse-as-library \
    "$ROOT/Sources/S2ACopilot.swift" "$ROOT/Sources/BridgeStrings.swift" "$ROOT/Sources/BridgeWorkspaceQuery.swift" "$ROOT/Sources/BridgeRuntime.swift" "$ROOT/Sources/BridgeEditing.swift" "$ROOT/Sources/BridgeFlowFilter.swift" "$ROOT/Sources/BridgeWindowChrome.swift" "$ROOT/Sources/BridgeShowView.swift" "$ROOT/Sources/BridgeRemoteControl.swift" "$ROOT/Sources/BridgeRundownPayload.swift" "$ROOT/Sources/BridgeShareMemory.swift" \
    -o "$BUILD/S2ACopilot-$S2A_ARCH" \
    -framework SwiftUI -framework AppKit -framework Foundation -framework WebKit \
    -module-cache-path "$BUILD/module-cache" \
    -target "$S2A_ARCH-apple-macos13.0"
done
/usr/bin/lipo -create "$BUILD/S2ACopilot-arm64" "$BUILD/S2ACopilot-x86_64" -output "$MACOS/S2A Pilot Bridge"

ICONSET="$BUILD/S2APilotBridgeIcon.iconset"
rm -rf "$ICONSET"
mkdir -p "$ICONSET"

/usr/bin/sips -z 16 16 "$ROOT/Resources/S2APilotBridgeIcon.png" --out "$ICONSET/icon_16x16.png" >/dev/null
/usr/bin/sips -z 32 32 "$ROOT/Resources/S2APilotBridgeIcon.png" --out "$ICONSET/icon_16x16@2x.png" >/dev/null
/usr/bin/sips -z 32 32 "$ROOT/Resources/S2APilotBridgeIcon.png" --out "$ICONSET/icon_32x32.png" >/dev/null
/usr/bin/sips -z 64 64 "$ROOT/Resources/S2APilotBridgeIcon.png" --out "$ICONSET/icon_32x32@2x.png" >/dev/null
/usr/bin/sips -z 128 128 "$ROOT/Resources/S2APilotBridgeIcon.png" --out "$ICONSET/icon_128x128.png" >/dev/null
/usr/bin/sips -z 256 256 "$ROOT/Resources/S2APilotBridgeIcon.png" --out "$ICONSET/icon_128x128@2x.png" >/dev/null
/usr/bin/sips -z 256 256 "$ROOT/Resources/S2APilotBridgeIcon.png" --out "$ICONSET/icon_256x256.png" >/dev/null
/usr/bin/sips -z 512 512 "$ROOT/Resources/S2APilotBridgeIcon.png" --out "$ICONSET/icon_256x256@2x.png" >/dev/null
/usr/bin/sips -z 512 512 "$ROOT/Resources/S2APilotBridgeIcon.png" --out "$ICONSET/icon_512x512.png" >/dev/null
/usr/bin/sips -z 1024 1024 "$ROOT/Resources/S2APilotBridgeIcon.png" --out "$ICONSET/icon_512x512@2x.png" >/dev/null
/usr/bin/iconutil -c icns "$ICONSET" -o "$RESOURCES/S2APilotBridgeIcon.icns"

# Native icon catalog for modern macOS; retain the generated ICNS fallback.
MODERN_ICON="$BUILD/S2APilotBridgeIcon.icon"
mkdir -p "$MODERN_ICON/Assets"
cp "$ROOT/Resources/S2APilotBridgeIcon.icon/icon.json" "$MODERN_ICON/icon.json"
/usr/bin/sips -z 1024 1024 "$ROOT/Resources/S2APilotBridgeIcon.png" --out "$MODERN_ICON/Assets/Bridge.png" >/dev/null
xcrun actool "$MODERN_ICON" --compile "$RESOURCES" --platform macosx \
  --minimum-deployment-target 13.0 --app-icon S2APilotBridgeIcon --include-all-app-icons \
  --output-partial-info-plist "$BUILD/icon-partial.plist"
test -s "$RESOURCES/Assets.car"


cat > "$APP/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key>
  <string>S2A Pilot Bridge</string>
  <key>CFBundleDisplayName</key>
  <string>S2A Pilot Bridge</string>
  <key>CFBundleIdentifier</key>
  <string>fr.s2aproduction.bridge.beta</string>
  <key>CFBundleVersion</key>
  <string>19003</string>
  <key>CFBundleShortVersionString</key>
  <string>1.7.3</string>
  <key>CFBundleExecutable</key>
  <string>S2A Pilot Bridge</string>
  <key>CFBundleIconName</key>
  <string>S2APilotBridgeIcon</string>
  <key>CFBundleIconFile</key>
  <string>S2APilotBridgeIcon</string>
  <key>LSMinimumSystemVersion</key>
  <string>13.0</string>
  <key>NSAppleEventsUsageDescription</key>
  <string>S2A Pilot Bridge doit contrôler QLab afin d’importer la conduite S2A Pilot dans le workspace sélectionné.</string>
</dict>
</plist>
PLIST

python3 - "$ROOT/version.json" "$APP/Contents/Info.plist" <<'PYVERSION'
import json,plistlib,sys
version=json.load(open(sys.argv[1]))
assert version['channel']=='beta'
with open(sys.argv[2],'rb') as f: info=plistlib.load(f)
info['CFBundleShortVersionString']=version['version']
info['CFBundleVersion']=str(version['build'])
with open(sys.argv[2],'wb') as f:plistlib.dump(info,f)
PYVERSION

mkdir -p "$RESOURCES/fr.lproj" "$RESOURCES/en.lproj" "$RESOURCES/es.lproj" "$RESOURCES/de.lproj"
printf '%s\n' '"NSAppleEventsUsageDescription" = "S2A Pilot Bridge doit contrôler QLab afin d’importer la conduite dans le workspace sélectionné.";' > "$RESOURCES/fr.lproj/InfoPlist.strings"
printf '%s\n' '"NSAppleEventsUsageDescription" = "S2A Pilot Bridge needs to control QLab to import the show into the selected workspace.";' > "$RESOURCES/en.lproj/InfoPlist.strings"
printf '%s\n' '"NSAppleEventsUsageDescription" = "S2A Pilot Bridge necesita controlar QLab para importar el espectáculo en el workspace seleccionado.";' > "$RESOURCES/es.lproj/InfoPlist.strings"
printf '%s\n' '"NSAppleEventsUsageDescription" = "S2A Pilot Bridge muss QLab steuern, um den Ablauf in den ausgewählten Workspace zu importieren.";' > "$RESOURCES/de.lproj/InfoPlist.strings"
cp "$ROOT/../locales/interface.json" "$RESOURCES/interface.json"
cp "$ROOT/LICENSE" "$RESOURCES/LICENSE"
S2A_BRIDGE_BUILD="$BUILD" python3 "$ROOT/../tools/build-bridge-show.py"
chmod +x "$MACOS/S2A Pilot Bridge"

/usr/bin/codesign --force --deep --sign - "$APP"
/usr/bin/codesign --verify --deep --strict "$APP"

echo ""
echo "Build terminé :"
echo "$APP"
echo ""
if [[ "${S2A_OPEN_AFTER_BUILD:-0}" == "1" ]]; then open "$APP"; fi
