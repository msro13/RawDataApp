import { missingFiles } from "./framework.mjs";
// Fetches the UnityFramework that the "Unity windshield" workflow built for
// this checkout's unity/ folder (the release unity-<HEAD's unity/ tree hash,
// 12 characters>, .github/workflows/unity-windshield.yml) into
// unity/builds/ios. The Unity bridge's podspec and config plugin
// (app.config.js) read it from there. Run it before an iOS EAS build, which
// must then upload the working tree with EAS_NO_VCS=1, because git ignores
// the framework (scripts/unity/check.mjs stops a build without it).
//
//   npm run unity:fetch                    the release for HEAD's unity/
//   npm run unity:fetch -- --tag unity-…   another release
//
// It needs the GitHub CLI signed in (`gh api`). UNITY_REPO overrides the
// repository.
import { execFileSync } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const out = path.join(root, "unity/builds/ios");
const framework = path.join(out, "UnityFramework.framework");
const stamp = path.join(out, "release.txt");
const zip = path.join(root, "unity/builds/UnityFramework.zip");
const repo = process.env.UNITY_REPO ?? "msro13/RawDataApp";

const run = (cmd, args) => execFileSync(cmd, args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

function fail(message) {
  console.error(`unity:fetch: ${message}`);
  process.exit(1);
}

function wantedTag() {
  const i = process.argv.indexOf("--tag");
  if (i > 0) {
    if (!process.argv[i + 1]) fail("--tag needs a release's tag, such as unity-0123456789ab.");
    return process.argv[i + 1];
  }
  const changed = run("git", ["status", "--porcelain", "--", "unity"]).trim();
  if (changed) {
    console.warn(
      "unity:fetch: unity/ has changes that are not committed; this fetches the framework built for HEAD's unity/:\n" +
        changed,
    );
  }
  return `unity-${run("git", ["rev-parse", "HEAD:unity"]).trim().slice(0, 12)}`;
}

const tag = wantedTag();
if (!missingFiles(framework).length && existsSync(stamp) && readFileSync(stamp, "utf8").trim() === tag) {
  console.log(`unity:fetch: unity/builds/ios already holds ${tag}.`);
  process.exit(0);
}

let release;
try {
  release = JSON.parse(run("gh", ["api", `repos/${repo}/releases/tags/${tag}`]));
} catch {
  fail(
    `there is no release ${tag} in ${repo}. The "Unity windshield" workflow builds one when unity/ changes ` +
      "on main or a claude/ branch (about 25 minutes): wait for it, or pass --tag for another.",
  );
}
const asset = release.assets?.find((a) => a.name === "UnityFramework.zip");
if (!asset) fail(`the release ${tag} has no UnityFramework.zip yet.`);

console.log(`unity:fetch: downloading ${tag} (${(asset.size / 1048576).toFixed(0)} MB)…`);
mkdirSync(path.dirname(zip), { recursive: true });
const fd = openSync(zip, "w");
try {
  execFileSync("gh", ["api", "-H", "Accept: application/octet-stream", `repos/${repo}/releases/assets/${asset.id}`], {
    cwd: root,
    stdio: ["ignore", fd, "inherit"],
  });
} finally {
  closeSync(fd);
}
if (statSync(zip).size !== asset.size) fail(`the download is ${statSync(zip).size} bytes, the release's ${asset.size}.`);

rmSync(framework, { recursive: true, force: true });
rmSync(stamp, { force: true });
mkdirSync(out, { recursive: true });
execFileSync("unzip", ["-q", "-o", zip, "-d", out], { cwd: root, stdio: "inherit" });
rmSync(zip, { force: true });
const missing = missingFiles(framework);
if (missing.length) fail(`incomplete UnityFramework.framework, missing ${missing.join(", ")}.`);
writeFileSync(stamp, `${tag}\n`);
console.log(`unity:fetch: unity/builds/ios/UnityFramework.framework is ${tag}.`);
