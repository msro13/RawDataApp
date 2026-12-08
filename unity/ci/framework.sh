#!/usr/bin/env bash
# On a macOS runner, from .github/workflows/unity-windshield.yml: builds
# UnityFramework.framework from the Xcode export (unity/builds/xcode) for a
# device, checks the Data folder and the bridge's header are in it, and zips
# it to unity/builds/UnityFramework.zip.
set -euo pipefail
cd "$(dirname "$0")/../builds/xcode"
xcodebuild -version

set +e
xcodebuild -project Unity-iPhone.xcodeproj -target UnityFramework \
  -configuration Release -sdk iphoneos ARCHS=arm64 \
  SYMROOT="$PWD/build" \
  CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY="" \
  ENABLE_BITCODE=NO \
  build > ../xcodebuild.log 2>&1
status=$?
set -e
if [ $status -ne 0 ]; then
  grep -E "error:|BUILD FAILED" ../xcodebuild.log | head -60 || true
  tail -n 80 ../xcodebuild.log
  exit $status
fi

FW=build/Release-iphoneos/UnityFramework.framework
test -d "$FW/Data" || { echo "::error::Data is not in UnityFramework.framework"; exit 1; }
test -f "$FW/Headers/NativeCallProxy.h" || { echo "::error::NativeCallProxy.h is not public"; exit 1; }
echo "UnityFramework: $(du -sh "$FW" | cut -f1) (Data $(du -sh "$FW/Data" | cut -f1))"
(cd build/Release-iphoneos && ditto -c -k --keepParent UnityFramework.framework ../../../UnityFramework.zip)
ls -la ../UnityFramework.zip
