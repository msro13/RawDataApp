#!/usr/bin/env bash
# Optional, on the CI's Linux runner before the export: the Low-Poly Simple
# Nature Pack (JustCreate, free, Standard Asset Store EULA) through Unity's
# Asset Library CLI (experimental), into the Unity project, for the nature
# scene. Needs a Unity service account in the Actions secrets
# UNITY_SERVICE_ACCOUNT_ID and UNITY_SERVICE_ACCOUNT_SECRET; without one, or
# if the pack is not in the Asset Library, WindshieldBuild makes up its own
# low-poly trees and rocks and the stats say "procedural".
set -uo pipefail
cd "$(dirname "$0")"
if [ -z "${UNITY_SERVICE_ACCOUNT_ID:-}" ] || [ -z "${UNITY_SERVICE_ACCOUNT_SECRET:-}" ]; then
  echo "No Unity service account: the nature scene's models will be made up."
  exit 0
fi

# The Unity CLI from Unity's signed apt repository.
curl -fsSL https://hub.unity3d.com/linux/keys/public | sudo gpg --dearmor -o /usr/share/keyrings/Unity_Technologies_ApS.gpg
for suite in stable unstable; do
  printf 'Types: deb\nURIs: https://hub.unity3d.com/linux/repos/deb\nSuites: %s\nComponents: main\nSigned-By: /usr/share/keyrings/Unity_Technologies_ApS.gpg\n' "$suite" \
    | sudo tee /etc/apt/sources.list.d/unity-cli.sources >/dev/null
  sudo apt-get update -qq && sudo apt-get install -y -qq unity-cli && break
done
command -v unity >/dev/null || { echo "::warning::The Unity CLI did not install"; exit 0; }
unity --version
unity plugin install assetlibrary --accept-eula || { echo "::warning::No Asset Library plug-in"; exit 0; }
unity assetlibrary --no-hints || true
unity assetlibrary import --help || true

unity assetlibrary search "Low-Poly Simple Nature Pack JustCreate" --format json --non-interactive > /tmp/search.json || true
python3 -I pick_assets.py /tmp/search.json > /tmp/ids.txt || true
echo "Assets from the pack: $(wc -l < /tmp/ids.txt)"
cd ../Windshield
mkdir -p Assets/ThirdParty
got=0
while read -r id; do
  [ -n "$id" ] || continue
  # The URP variant, else the built-in one, else the asset as it is.
  for rp in urp builtin ""; do
    if unity assetlibrary import "$id" ${rp:+--render-pipeline "$rp"} --non-interactive; then got=$((got + 1)); break; fi
  done
done < /tmp/ids.txt
echo "Imported $got assets"
find Assets -path Assets/Scripts -prune -o -path Assets/Editor -prune -o -path Assets/Plugins -prune -o -type f \( -iname '*.fbx' -o -iname '*.prefab' -o -iname '*.obj' \) -print | head -40
