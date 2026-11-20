// Gatwick's terrain as the windshield loads it: the baked tiles' manifest
// (assets/terrain/egkk, scripts/terrain/bake.py) and their files' URLs, the
// files required (egkkTiles.ts) so the bundler ships them and an
// over-the-air update carries them.
import { Asset } from "expo-asset";

import manifest from "@/assets/terrain/egkk/manifest.json";

import { EGKK_FILES } from "./egkkTiles";
import type { TerrainSource } from "./terrain";

type AssetModule = Parameters<typeof Asset.fromModule>[0];

export const EGKK_TERRAIN: TerrainSource = {
  manifest,
  // An asset id on the web; in the app's web view, the file's URL beside
  // the page ({ uri: "<hash>.jpg" }), where the build and the updates put it.
  url: (file) => {
    const mod = EGKK_FILES[file];
    return mod === undefined ? undefined : Asset.fromModule(mod as AssetModule).uri;
  },
};
