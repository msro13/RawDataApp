// Writes the Unity windshield's countryside under short final
// (unity/Windshield/Assets/Scripts/CountrysideData.cs) from the layout both
// windshields share (components/flightgame/outside/countryside.ts). Run it
// whenever the layout changes; components/__tests__/countryside.test.ts
// fails until it has been.
//
//   npx tsx scripts/scenery/countryside.ts
import { writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { layCountryside } from "../../components/flightgame/outside/countryside";
import { countrysideCs } from "../../components/flightgame/outside/countrysideCs";
import { waterMap } from "../../components/flightgame/outside/waterMap";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const COUNTRYSIDE_CS = join(root, "unity/Windshield/Assets/Scripts/CountrysideData.cs");

const land = layCountryside();
const text = countrysideCs(land);
writeFileSync(join(root, "unity/Windshield/Assets/Art/Water.bytes"), waterMap(land));
writeFileSync(COUNTRYSIDE_CS, text);
console.log(`wrote ${COUNTRYSIDE_CS} (${(text.length / 1024).toFixed(0)} KB)`);
