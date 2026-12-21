import { missingFiles } from "./framework.mjs";
// EAS runs this before it installs the packages (package.json's
// eas-build-pre-install). An iOS device build needs the Unity windshield's
// framework in unity/builds/ios: without it, the Unity bridge does not
// compile. This check makes the build fail at once with the fix, rather than
// after the pods. Simulator builds compile the bridge's stub and skip it.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, mkdirSync, writeFileSync, unlinkSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const out = path.join(root, "unity/builds/ios");

if (process.env.EAS_BUILD_PLATFORM !== "ios" || process.env.EAS_BUILD_PROFILE === "simulator") process.exit(0);

// Git-based Expo Launch runs npm ci without the ignored Unity artifacts.
// The regular TestFlight workflow already supplies the matching framework.
// Pin the public binary for source-only builds, including builders without .git.
if (process.env.EAS_BUILD === "true" && !existsSync(path.join(out, "UnityFramework.framework"))) {
  const tag = "unity-460e586b1e49";
  const digest = "511333fac03cd74b3ef88b27544a570143ebd69cd9c3a1a37c36885af6b8fa99";
  if (existsSync(path.join(root, ".git"))) {
    const tree = execFileSync("git", ["rev-parse", "HEAD:unity"], { cwd: root, encoding: "utf8" });
    if (tag !== "unity-" + tree.slice(0, 12)) throw Error("Update the pinned Unity release and digest for this commit.");
  }
  mkdirSync(out, { recursive: true });
  const zip = path.join(out, "UnityFramework.zip");
  try {
    execFileSync("curl", ["-fsSL", "--retry", "3", "-o", zip,
      "https://github.com/msro13/RawDataApp/releases/download/" + tag + "/UnityFramework.zip"]);
    if (createHash("sha256").update(readFileSync(zip)).digest("hex") !== digest) throw Error("Unity release checksum mismatch");
    execFileSync("unzip", ["-qo", zip, "-d", out]);
    writeFileSync(path.join(out, "release.txt"), tag + "\n");
  } finally {
    if (existsSync(zip)) unlinkSync(zip);
  }
}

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
