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

const [app, groups, builds] = await Promise.all([
  read(`/v1/apps/${ios.ascAppId}`, { "fields[apps]": "bundleId" }),
  read("/v1/betaGroups", { "filter[app]": ios.ascAppId, "fields[betaGroups]": "name,isInternalGroup,hasAccessToAllBuilds,publicLinkEnabled", limit: 200 }),
  read("/v1/builds", { "filter[app]": ios.ascAppId, sort: "-uploadedDate", limit: 3, "fields[builds]": "version,processingState,buildBetaDetail", include: "buildBetaDetail", "fields[buildBetaDetails]": "autoNotifyEnabled,externalBuildState,internalBuildState" }),
]);
if (app.data.attributes.bundleId !== "com.msro13.flighttrain") throw new Error("Unrecognized app.");
console.log(JSON.stringify({
  groups: groups.data.map(g => ({ id: g.id, ...g.attributes })),
  builds: builds.data.map(b => ({
    ...b.attributes,
    ...builds.included?.find(d => d.id === b.relationships?.buildBetaDetail?.data?.id)?.attributes,
  })),
}, null, 2));
