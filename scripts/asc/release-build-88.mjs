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
function apiHeaders() {
  const unsigned = [
    encode({ alg: "ES256", kid: ios.ascApiKeyId, typ: "JWT" }),
    encode({ iss: ios.ascApiKeyIssuerId, exp: Math.floor(Date.now() / 1000) + 600, aud: "appstoreconnect-v1" }),
  ].join(".");
  const signature = sign("sha256", Buffer.from(unsigned), { key: privateKey, dsaEncoding: "ieee-p1363" }).toString("base64url");
  return { Authorization: `Bearer ${unsigned}.${signature}` };
}

const number = "88";
const version = "3.2";
const testers = "0e7ad5b5-799e-460f-91c5-80a577d51eaa";
const whatsNew = "Fly a short final to see the new motorway interchange, freight yards, pond and rescue apron. Watch aircraft taxi to the holding point and back to a stand, then scrub the replay to check their timing.";

async function request(method, path, { params = {}, data } = {}) {
  const url = new URL(path, "https://api.appstoreconnect.apple.com");
  url.search = new URLSearchParams(params);
  const headers = apiHeaders();
  const response = await fetch(url, {
    method,
    headers: data ? { ...headers, "Content-Type": "application/json" } : headers,
    body: data ? JSON.stringify({ data }) : undefined,
    signal: AbortSignal.timeout(20000),
    redirect: "error",
  });
  const result = await response.text();
  if (!response.ok) {
    const errors = JSON.parse(result || "{}").errors ?? [];
    const detail = errors.map(e => [e.code, e.title, e.detail].filter(Boolean).join(" ")).join(" / ");
    throw new Error(`App Store Connect returned HTTP ${response.status} for ${method} ${path}. ${detail.slice(0, 360)}`);
  }
  return result ? JSON.parse(result) : {};
}

const appPath = `/v1/apps/${ios.ascAppId}`;
const [app, groups] = await Promise.all([
  request("GET", appPath, { params: { "fields[apps]": "bundleId" } }),
  request("GET", "/v1/betaGroups", { params: {
    "filter[app]": ios.ascAppId,
    "fields[betaGroups]": "name,isInternalGroup,hasAccessToAllBuilds",
    limit: 200,
  } }),
]);
if (ios.ascAppId !== "6832934485" || app.data.attributes.bundleId !== "com.msro13.flighttrain") {
  throw new Error("Unrecognized app.");
}
const group = groups.data.find(g => g.id === testers);
if (group?.attributes.name !== "Testers" || group.attributes.isInternalGroup) {
  throw new Error("The existing external Testers group could not be verified.");
}

const buildFilter = {
  "filter[app]": ios.ascAppId,
  "filter[version]": number,
  "filter[preReleaseVersion.version]": version,
  "filter[preReleaseVersion.platform]": "IOS",
  limit: 2,
};
let build;
const deadline = Date.now() + 15 * 60 * 1000;
let lastState;
while (Date.now() < deadline) {
  const matching = (await request("GET", "/v1/builds", { params: buildFilter })).data;
  if (matching.length > 1) throw new Error("The build number is ambiguous.");
  build = matching[0];
  const state = build?.attributes.processingState ?? "Awaiting upload";
  if (state !== lastState) console.log(`Apple processing for ${version} (${number}): ${state}`);
  lastState = state;
  if (state === "VALID") break;
  if (state === "FAILED" || state === "INVALID" || build?.attributes.expired) {
    throw new Error(`The build cannot be distributed in state ${state}.`);
  }
  await new Promise(resolve => setTimeout(resolve, 15000));
}
if (lastState !== "VALID") throw new Error(`Timed out waiting for Apple. Last state: ${lastState}`);

const buildPath = `/v1/builds/${build.id}`;
const buildRelationship = { data: { type: "builds", id: build.id } };
const currentDetail = (await request("GET", `${buildPath}/buildBetaDetail`)).data;
if ([currentDetail.attributes.externalBuildState, currentDetail.attributes.internalBuildState].includes("MISSING_EXPORT_COMPLIANCE")) {
  throw new Error("App Store Connect requires export compliance information for this build.");
}
const localizations = (await request("GET", `${buildPath}/betaBuildLocalizations`)).data;
const english = localizations.find(l => l.attributes.locale === "en-US");
if (!english) {
  await request("POST", "/v1/betaBuildLocalizations", { data: {
    type: "betaBuildLocalizations",
    attributes: { locale: "en-US", whatsNew },
    relationships: { build: buildRelationship },
  } });
} else if (english.attributes.whatsNew !== whatsNew) {
  await request("PATCH", `/v1/betaBuildLocalizations/${english.id}`, { data: {
    type: "betaBuildLocalizations",
    id: english.id,
    attributes: { whatsNew },
  } });
}

const groupBuilds = `/v1/betaGroups/${testers}/relationships/builds`;
const linked = async () => {
  const found = (await request("GET", "/v1/builds", { params: { ...buildFilter, "filter[betaGroups]": testers } })).data;
  return found.some(b => b.id === build.id);
};
if (currentDetail.attributes.autoNotifyEnabled !== true) {
  await request("PATCH", `/v1/buildBetaDetails/${currentDetail.id}`, { data: {
    type: "buildBetaDetails",
    id: currentDetail.id,
    attributes: { autoNotifyEnabled: true },
  } });
}
if (!await linked()) {
  await request("POST", groupBuilds, { data: [buildRelationship.data] });
}
let verified = false;
for (let check = 0; check < 5; check++) {
  if (await linked()) {
    verified = true;
    break;
  }
  await new Promise(resolve => setTimeout(resolve, 2000));
}
if (!verified) throw new Error("App Store Connect did not confirm the build assignment to Testers.");

const reviewPath = "/v1/betaAppReviewSubmissions";
const reviewForBuild = async () => {
  const found = (await request("GET", reviewPath, { params: { "filter[build]": build.id } })).data;
  return found.sort((a, b) => (b.attributes.submittedDate ?? "").localeCompare(a.attributes.submittedDate ?? ""))[0];
};
let review = await reviewForBuild();
const detailAfterAssignment = (await request("GET", `${buildPath}/buildBetaDetail`)).data.attributes;
if (review?.attributes.betaReviewState === "REJECTED") {
  throw new Error("Apple has already rejected this build for external TestFlight review.");
}
if (!review && !["IN_BETA_TESTING", "WAITING_FOR_BETA_REVIEW", "IN_BETA_REVIEW", "BETA_APPROVED"].includes(detailAfterAssignment.externalBuildState)) {
  review = (await request("POST", reviewPath, { data: {
    type: "betaAppReviewSubmissions",
    relationships: { build: buildRelationship },
  } })).data;
}
const final = (await request("GET", `${buildPath}/buildBetaDetail`)).data.attributes;
console.log(JSON.stringify({
  version,
  number,
  appleBuildId: build.id,
  internalGroups: groups.data.filter(g => g.attributes.isInternalGroup && g.attributes.hasAccessToAllBuilds).map(g => g.attributes.name),
  externalGroup: group.attributes.name,
  externalGroupAssigned: true,
  reviewState: review?.attributes?.betaReviewState ?? null,
  ...final,
}));
