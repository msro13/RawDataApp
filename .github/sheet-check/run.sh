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
id=$(xcrun simctl list devices available | grep -E "$DEVICE" | tail -1 | grep -oE '[0-9A-F-]{36}')
xcrun simctl bootstatus "$id" -b > /dev/null
xcrun simctl install "$id" "$app"
n=0
while IFS='|' read -r title subtitle; do
  n=$((n+1))
  SIMCTL_CHILD_CARD_TITLE="$title" SIMCTL_CHILD_CARD_SUBTITLE="$subtitle" xcrun simctl launch --stdout="$out/$NAME-$n.txt" --terminate-running-process "$id" com.example.check < /dev/null
  sleep 20; xcrun simctl io "$id" screenshot "$out/$NAME-$n.png" < /dev/null
done <<< "$CARDS"
