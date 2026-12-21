import { sign } from "node:crypto";
import { readFileSync } from "node:fs";

const { submit: { production: { ios } } } = JSON.parse(readFileSync("eas.json", "utf8"));
const keyPath = process.env.ASC_API_KEY_P8;
if (!keyPath) {
  console.error("The existing App Store Connect key is unavailable in the production environment.");
  process.exit(1);
}
const privateKey = keyPath.startsWith("-----BEGIN PRIVATE KEY-----") ? keyPath : readFileSync(keyPath, "utf8");
const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");
const unsigned = [
  encode({ alg: "ES256", kid: ios.ascApiKeyId, typ: "JWT" }),
  encode({ iss: ios.ascApiKeyIssuerId, exp: Math.floor(Date.now() / 1000) + 600, aud: "appstoreconnect-v1" }),
].join(".");
const signature = sign("sha256", Buffer.from(unsigned), { key: privateKey, dsaEncoding: "ieee-p1363" }).toString("base64url");
const headers = { Authorization: `Bearer ${unsigned}.${signature}` };

async function read(endpoint, params = {}) {
  const url = new URL(endpoint, "https://api.appstoreconnect.apple.com");
  url.search = new URLSearchParams(params);
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(15000), redirect: "error" });
  if (!response.ok) throw new Error(`App Store Connect returned HTTP ${response.status} for ${endpoint}`);
  return await response.json();
}

const buildId = "3f36c6c6-5148-467d-8ce9-b7df07293f38";
const groupId = "0e7ad5b5-799e-460f-91c5-80a577d51eaa";
const [build, detail, reviews, groupBuilds] = await Promise.all([
  read(`/v1/builds/${buildId}`, { "fields[builds]": "version,processingState", include: "preReleaseVersion", "fields[preReleaseVersions]": "version,platform" }),
  read(`/v1/builds/${buildId}/buildBetaDetail`),
  read("/v1/betaAppReviewSubmissions", { "filter[build]": buildId }),
  read("/v1/builds", { "filter[app]": ios.ascAppId, "filter[id]": buildId, "filter[betaGroups]": groupId }),
]);
const prerelease = build.included?.find(row => row.type === "preReleaseVersions")?.attributes;
if (build.data.attributes.version !== "88" || prerelease?.version !== "3.2" || prerelease?.platform !== "IOS") {
  throw new Error("App Store Connect returned an unexpected build.");
}
console.log(JSON.stringify({
  version: prerelease.version,
  build: build.data.attributes.version,
  processingState: build.data.attributes.processingState,
  ...detail.data.attributes,
  reviewStates: reviews.data.map(row => row.attributes.betaReviewState),
  assignedToTesters: groupBuilds.data.some(row => row.id === buildId),
}));
