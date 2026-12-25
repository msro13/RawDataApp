set -euxo pipefail
out=$PWD/shots; app=$RUNNER_TEMP/Check.app; mkdir -p "$out" "$app" "$RUNNER_TEMP/A.xcassets/AppIcon.appiconset"
cp assets/images/icon.png "$RUNNER_TEMP/A.xcassets/AppIcon.appiconset/icon.png"
echo '{"images":[{"filename":"icon.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"x","version":1}}' > "$RUNNER_TEMP/A.xcassets/AppIcon.appiconset/Contents.json"
echo '{"info":{"author":"x","version":1}}' > "$RUNNER_TEMP/A.xcassets/Contents.json"
xcrun swiftc -parse-as-library -swift-version 5 -sdk "$(xcrun --sdk iphonesimulator --show-sdk-path)" -target arm64-apple-ios16.4-simulator \
  .github/sheet-check/App.swift modules/share-card/ios/ShareCard.swift -o "$app/Check"
cat > "$app/Info.plist" <<'P'
<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>com.example.check</string><key>CFBundleExecutable</key><string>Check</string>
<key>CFBundleName</key><string>Check</string><key>CFBundleVersion</key><string>1</string><key>CFBundleShortVersionString</key><string>1</string>
<key>CFBundlePackageType</key><string>APPL</string><key>MinimumOSVersion</key><string>16.4</string><key>UILaunchScreen</key><dict/>
<key>UIDeviceFamily</key><array><integer>1</integer><integer>2</integer></array>
<key>UIApplicationSceneManifest</key><dict><key>UIApplicationSupportsMultipleScenes</key><false/></dict>
</dict></plist>
P
xcrun actool "$RUNNER_TEMP/A.xcassets" --compile "$app" --platform iphonesimulator --minimum-deployment-target 16.4 --app-icon AppIcon --target-device iphone --target-device ipad --output-partial-info-plist "$RUNNER_TEMP/p.plist"
/usr/libexec/PlistBuddy -c "Merge $RUNNER_TEMP/p.plist" "$app/Info.plist"
/usr/libexec/PlistBuddy -c Print "$app/Info.plist"; ls "$app"
codesign -s - --force "$app"
xcrun simctl list devices available
shoot() { # device-pattern name title subtitle
  id=$(xcrun simctl list devices available | grep -E "$1" | tail -1 | grep -oE '[0-9A-F-]{36}')
  xcrun simctl bootstatus "$id" -b; xcrun simctl install "$id" "$app"
  xcrun simctl terminate "$id" com.example.check || true
  SIMCTL_CHILD_CARD_TITLE="$3" SIMCTL_CHILD_CARD_SUBTITLE="$4" xcrun simctl launch --stdout="$out/$2.txt" "$id" com.example.check
  sleep 25; xcrun simctl io "$id" screenshot "$out/$2.png"; cat "$out/$2.txt"
}
shoot 'iPhone [0-9]+ Pro \(' perfect 'Can you match my perfect 100?' '1.19 g touchdown · Runway 35'
shoot 'iPhone [0-9]+ Pro \(' reply 'You win: my 82 to your 87. Rematch?' '1.40 g touchdown · Runway 35'
shoot 'iPad.*11' ipad 'Can you beat my 87/100 landing?' '1.24 g touchdown · Runway 35'
