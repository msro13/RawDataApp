// Malé's terrain as the windshield loads it: the baked tiles' manifest
// (assets/terrain/vrmm, scripts/terrain/bake.py) and their files' URLs, the
// files required (vrmmTiles.ts) so the bundler ships them and an
// over-the-air update carries them.
import { Asset } from "expo-asset";

import manifest from "@/assets/terrain/vrmm/manifest.json";

import { VRMM_FILES } from "./vrmmTiles";
import type { TerrainSource } from "./terrain";

type AssetModule = Parameters<typeof Asset.fromModule>[0];

export const VRMM_TERRAIN: TerrainSource = {
  manifest,
  // An asset id on the web; in the app's web view, the file's URL beside
  // the page ({ uri: "<hash>.jpg" }), where the build and the updates put it.
  url: (file) => {
    const mod = VRMM_FILES[file];
    return mod === undefined ? undefined : Asset.fromModule(mod as AssetModule).uri;
  },
};
