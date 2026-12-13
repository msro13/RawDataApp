// The Cloudflare build's step after `npx expo export -p web` (the root
// wrangler.jsonc): no `@` in the exported paths. Expo puts a package's assets
// under its name, so the scoped packages' land in `assets/node_modules/@expo/…`
// (every icon font of @expo/vector-icons, @expo-google-fonts' Material
// Symbols). Workers Assets answers a path with `@` with a redirect to its `%40`
// spelling, and Chromium's request for that is redirected again (curl's gets
// the file): the font loads end in ERR_TOO_MANY_REDIRECTS and the icons are
// blank (13 Dec 2026). So the files
// whose paths hold an `@` move to the same path with `_at_` in its place, and
// the pages and chunks that name them name the new path. Only the exact paths
// of the files moved are replaced (they carry content hashes), never an `@`
// in CSS or code. The apps and the EAS Hosting deploy export on their own and
// are untouched.
//
//   node scripts/web/atFreeAssets.mjs dist
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

/** The files whose references are rewritten. */
const TEXT = new Set([".html", ".js", ".css", ".json", ".map", ".txt", ".xml", ".webmanifest"]);

/** A relative path with every `@` replaced. */
export function atFree(rel) {
  return rel.replaceAll("@", "_at_");
}

/** Every file under `dir`, as `/`-separated paths relative to it. */
function files(dir, rel = "") {
  return readdirSync(path.join(dir, rel), { withFileTypes: true }).flatMap((entry) => {
    const child = rel ? `${rel}/${entry.name}` : entry.name;
    return entry.isDirectory() ? files(dir, child) : [child];
  });
}

/** Removes the directories under `dir` whose path holds an `@` once they are empty. */
function pruneAtDirs(dir, rel = "") {
  for (const entry of readdirSync(path.join(dir, rel), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const child = rel ? `${rel}/${entry.name}` : entry.name;
    pruneAtDirs(dir, child);
    if (child.includes("@") && readdirSync(path.join(dir, child)).length === 0) rmdirSync(path.join(dir, child));
  }
}

/**
 * Moves the files of an exported site (`dist`) whose paths hold an `@` to
 * `atFree` paths and rewrites the text files that name them. Refuses, moving
 * nothing, if a destination exists already. A second run changes nothing.
 * @returns {{ moved: [string, string][], rewritten: string[] }}
 */
export function atFreeAssets(dist) {
  const moved = files(dist)
    .filter((rel) => rel.includes("@"))
    .map((rel) => [rel, atFree(rel)]);
  for (const [from, to] of moved) {
    if (existsSync(path.join(dist, to))) throw new Error(`${to} already exists: ${from} cannot move there.`);
  }
  for (const [from, to] of moved) {
    mkdirSync(path.dirname(path.join(dist, to)), { recursive: true });
    renameSync(path.join(dist, from), path.join(dist, to));
  }
  pruneAtDirs(dist);

  const rewritten = [];
  if (moved.length === 0) return { moved, rewritten };
  // The longest first, so that a path which begins another is never replaced inside it.
  const replacements = [...moved].sort(([a], [b]) => b.length - a.length);
  for (const rel of files(dist)) {
    if (!TEXT.has(path.extname(rel))) continue;
    const text = readFileSync(path.join(dist, rel), "utf8");
    const next = replacements.reduce((out, [from, to]) => out.replaceAll(from, to), text);
    if (next === text) continue;
    writeFileSync(path.join(dist, rel), next);
    rewritten.push(rel);
  }
  return { moved, rewritten };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const dist = path.resolve(process.argv[2] ?? "dist");
  if (!existsSync(dist)) {
    console.error(`Cloudflare assets: ${dist} does not exist. Run \`npx expo export -p web\` first.`);
    process.exit(1);
  }
  const { moved, rewritten } = atFreeAssets(dist);
  const left = files(dist).filter((rel) => rel.includes("@"));
  if (left.length > 0) {
    console.error(`Cloudflare assets: paths with an @ are left:\n  ${left.join("\n  ")}`);
    process.exit(1);
  }
  console.log(
    `Cloudflare assets: ${moved.length} file(s) moved off paths with an @, ${rewritten.length} file(s) naming them rewritten.`,
  );
}
