import { missingFiles } from "./framework.mjs";
// EAS runs this before it installs the packages (package.json's
// eas-build-pre-install). An iOS device build needs the Unity windshield's
// framework in unity/builds/ios: without it, the Unity bridge does not
// compile. This check makes the build fail at once with the fix, rather than
// after the pods. Simulator builds compile the bridge's stub and skip it.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const out = path.join(root, "unity/builds/ios");

if (process.env.EAS_BUILD_PLATFORM !== "ios" || process.env.EAS_BUILD_PROFILE === "simulator") process.exit(0);

const missing = missingFiles(path.join(out, "UnityFramework.framework"));
if (!missing.length) {
  const stamp = path.join(out, "release.txt");
  const tag = existsSync(stamp) ? readFileSync(stamp, "utf8").trim() : "from an unknown release";
  console.log(`Unity windshield: UnityFramework.framework ${tag}.`);
  process.exit(0);
}
console.error(
  `Unity windshield: missing ${missing.join(", ")} in unity/builds/ios/UnityFramework.framework. ` + "Run `npm run unity:fetch`, " +
    "then start the build with EAS_NO_VCS=1, so that EAS uploads the working tree (.easignore) and not git's files.",
);
process.exit(1);
