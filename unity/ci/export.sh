#!/usr/bin/env bash
# Inside GameCI's Unity image (unityci/editor:ubuntu-<version>-ios-<n>), from
# .github/workflows/unity-windshield.yml: activates the Unity licence, exports
# the windshield's Xcode project (unity/Windshield, WindshieldBuild.Export) to
# unity/builds/xcode, and gives the licence back however the export ends.
#
# The licence, from the repository's Actions secrets:
#   UNITY_EMAIL and UNITY_PASSWORD: a Unity account with a Personal licence
#     and no two-step verification, signed in by Unity's licensing client
#     (Unity stopped manual activation for Personal licences; GameCI's CLI
#     0.1.61 does the same);
#   or UNITY_LICENSE: the text of a Unity_lic.ulf from Unity Hub, if that
#     route fails (a .ulf is bound to its machine, so it may not hold).
set -euo pipefail
cd "$(dirname "$0")/../.."

EDITOR=/opt/unity/Editor/Unity
# GameCI's wrapper (a virtual display round the editor), else the editor.
if command -v unity-editor >/dev/null; then RUN=(unity-editor); elif command -v xvfb-run >/dev/null; then RUN=(xvfb-run -a "$EDITOR"); else RUN=("$EDITOR"); fi
CLIENT=$(find /opt/unity -type f -name Unity.Licensing.Client 2>/dev/null | head -1 || true)
echo "Unity: $("$EDITOR" -version 2>/dev/null || echo unknown)  licensing client: ${CLIENT:-none}"

# Signed in with the account, the seat is given back with it (--return-ulf
# only returns a licence file: "Ulf license file not found", run 2 of 9 Dec 2026).
give_back() {
  if [ "${ACTIVATED:-}" = account ]; then
    "$CLIENT" --deactivate-all --username "$UNITY_EMAIL" --password "$UNITY_PASSWORD" || true
  fi
  # The files the container made, back to the runner's user (its cache and upload).
  if [ -n "${HOST_UID:-}" ]; then chown -R "$HOST_UID:${HOST_GID:-$HOST_UID}" unity || true; fi
}
trap give_back EXIT

if [ -n "${UNITY_EMAIL:-}" ] && [ -n "${UNITY_PASSWORD:-}" ] && [ -n "$CLIENT" ]; then
  echo "Activating the Personal licence with the account"
  "$CLIENT" --activate-all --include-personal --username "$UNITY_EMAIL" --password "$UNITY_PASSWORD"
  ACTIVATED=account
elif [ -n "${UNITY_LICENSE:-}" ]; then
  echo "Activating with the licence file"
  mkdir -p ~/.local/share/unity3d/Unity
  printf '%s' "$UNITY_LICENSE" > ~/.local/share/unity3d/Unity/Unity_lic.ulf
  "${RUN[@]}" -batchmode -nographics -quit -logFile - \
    -manualLicenseFile ~/.local/share/unity3d/Unity/Unity_lic.ulf || true
else
  echo "::error::No Unity licence: add UNITY_EMAIL and UNITY_PASSWORD (or UNITY_LICENSE) to the repository's Actions secrets."
  exit 1
fi

mkdir -p unity/builds

# `export.sh preview` (unity-preview.yml): WindshieldPreview's pictures
# instead, drawn on Mesa's software Vulkan. Not OpenGL: its depth is not
# reversed, so the ground's layers, 1 to 3 cm apart, fight beyond 100 m
# (the apron under the grass), which Metal never shows.
if [ "${1:-}" = preview ]; then
  apt-get update -qq && apt-get install -y -qq mesa-vulkan-drivers libvulkan1 >/dev/null
  export VK_ICD_FILENAMES=$(ls /usr/share/vulkan/icd.d/lvp_icd*.json | head -1)
  "${RUN[@]}" -batchmode -force-vulkan -logFile - \
    -projectPath unity/Windshield \
    -executeMethod WindshieldPreview.Render
  ls unity/builds/preview/*.png
  exit 0
fi

"${RUN[@]}" -batchmode -nographics -quit -logFile - \
  -buildTarget iOS \
  -projectPath unity/Windshield \
  -executeMethod WindshieldBuild.Export

test -d unity/builds/xcode/Unity-iPhone.xcodeproj
echo "Exported: $(du -sh unity/builds/xcode | cut -f1)"
