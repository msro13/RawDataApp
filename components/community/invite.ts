import { FEEL } from "@/data/feel";
import { isDay, utcDay } from "@/sim/game/daily";
import { weeklyEvent, weekOf } from "@/sim/game/events";
import { LANDING_START_RA_FT } from "@/sim/game/landing";
import type { GameStart } from "@/sim/headless/scenarios";
import { TURN_DEG, turnWind } from "@/sim/world/runways";
import { CALM, windText } from "@/sim/world/wind";
import { parseChoices, parseStartParams, startParams } from "../flightgame/setup/choices";
import { conditionsOf, conditionsSuffix, customConditions, type Conditions } from "../flightgame/setup/conditions";
import { CHALLENGE_GAME, dailyGame } from "../flightgame/landing/games";
import { conditionsText } from "../progress/career";
import { DEFAULT_USERNAME, usernameProblem } from "../tester/profile";

export type Result = { score: number; g: number; centre: number; distance: number };
export type Scenario = Partial<Conditions> & { seed: number; day?: string; week?: string; approach?: GameStart; ceiling?: number | null };
export type Invite = Scenario & { target: Result; expires: string };
// `from`: who sent the invitation, when they gave a name; `passed`: opened
// with Pass the controls on the sender's own device, not from a link.
export type Round = { scenario: Scenario; invite?: Invite; from?: string | null; passed?: boolean; board?: string; week?: string; challenge?: string };

export function resultOf(score: number, g: number, td: { centreM: number; distM: number }): Result {
  return { score, g, centre: Math.round(td.centreM * 100), distance: Math.round(td.distM) };
}

export function invitation(scenario: Scenario, target: Result, now = new Date()): Invite {
  return { ...scenario, target, expires: utcDay(new Date(now.getTime() + 30 * 86400000)) };
}

// Only simulator settings and four rounded results travel in a link. No account or device data; the landing's
// report and replay are on our server, under the link's `landing` (sharedLanding.ts). The wind is runway 36's, as
// in the links sent before runway 35 (choices.ts reads it back).
export function encodeInvite(i: Invite) {
  const { score, g, centre, distance } = i.target;
  const a = i.approach;
  const w = a?.wind;
  const mode = i.week ? "w" + i.week : i.day ? "d" + i.day : a ? "a" : "c";
  const extra = a && !i.week ? [a.distNm, a.angleDeg, a.side, windText(turnWind(w ?? CALM, -TURN_DEG)).replace("/", "-"), w?.turbulence ?? "NONE", i.ceiling ?? "none"] : [];
  const { timeOfDay, rain } = conditionsOf(i);
  if (mode === "a" && (timeOfDay !== "day" || rain !== "off")) extra.push(timeOfDay, rain);
  return ["1", i.expires, mode, i.seed, score, Math.round(g * 100), centre, distance, ...extra].join(".");
}

export const webOrigin = (process.env.EXPO_PUBLIC_WEB_ORIGIN || "https://runway35.com").replace(/\/$/, "");

// The sender's name (21 Dec 2026, the user: the invite loop), beside the
// flight in the link rather than in it, so a link opens in every version.
// Anyone can edit an address: only what the app takes as a username is
// shown, and the default one says nothing.
export function senderName(raw: unknown): string | null {
  if (typeof raw !== "string" || usernameProblem(raw) !== null) return null;
  const name = raw.trim();
  return name === DEFAULT_USERNAME ? null : name;
}

// The landing itself, when it was sent with the link (23 Dec 2026, the user:
// the recipient sees its report and its replay): `landing`, where it is
// kept, beside the flight as the name is, so older versions still open the
// challenge; `watch`, shared from the replay, which opens on it.
export type Shown = { landing?: string | null; watch?: boolean };
export const landingId = (raw: unknown): string | null => (typeof raw === "string" && /^[a-f0-9]{32}$/.test(raw) ? raw : null);
export const WATCH = "replay"; // the link's `view`

const gText = (r: Result) => r.g.toFixed(2) + " g";
const landingToBeat = (i: Invite, from?: string | null, watch = false) =>
  (from ? from + ": " : "") + gText(i.target) + " · " + i.target.score + "/100. " + (watch ? "Watch the replay" : "Your controls");
export const inviteUrl = (i: Invite, from?: string | null, { landing, watch }: Shown = {}) =>
  webOrigin + "/duel?flight=" + encodeInvite(i) + (from ? "&from=" + encodeURIComponent(from) : "") +
  (landing ? "&landing=" + landing + (watch ? "&view=" + WATCH : "") : "");
// What the pilot sends, in their own words (25 Dec 2026, the user: "good luck
// beating that", the g before the score, then the height over the threshold
// and where it touched down). `title` and `subtitle` are the share sheet's
// top on an iPhone, which cuts a line at about 30 letters; `opening` is the
// message's first line. With `replyTo` it answers a colleague's landing. A
// firm touchdown does not boast.
const FIRM_G = FEEL.words.find((w) => w.word === "Positive")!.maxG;
export type ShareCard = { title: string; subtitle: string };
export type Sent = Shown & { replyTo?: Invite; thresholdFt?: number | null };
function opening({ target }: Invite, { landing, watch, replyTo }: Sent): { title: string; opening: string } {
  const g = gText(target);
  const same = (line: string) => ({ title: line, opening: line });
  if (landing && watch) return same("Watch my " + g + " touchdown");
  if (replyTo) {
    const theirs = replyTo.target.g;
    if (target.g === theirs) return same(g + " each. Go again?");
    return same(g + " to your " + theirs.toFixed(2) + (target.g < theirs ? ". Your turn" : ". Rematch?"));
  }
  if (target.g > FIRM_G) return same(g + ". Can you go softer?");
  return { title: g + ". Good luck beating that", opening: g + " touchdown, good luck beating that" };
}
// The height over the threshold and the landing distance, to the touchdown.
export const runwayText = (r: Result, thresholdFt?: number | null) =>
  thresholdFt == null ? "Touchdown at " + r.distance + " m" : "Threshold " + thresholdFt + " ft · touchdown " + r.distance + " m";
export const shareCardOf = (i: Invite, sent: Sent = {}): ShareCard => ({
  title: opening(i, sent).title,
  subtitle: runwayText(i.target, sent.thresholdFt),
});
export const shareText = (i: Invite, from?: string | null, sent: Sent = {}) =>
  opening(i, sent).opening + "\n" +
  (sent.thresholdFt == null ? "Touchdown " + i.target.distance + " m past the threshold" : sent.thresholdFt + " ft over the threshold, touchdown " + i.target.distance + " m past it") +
  ". Score " + i.target.score + "/100" + (sent.replyTo ? " vs your " + sent.replyTo.target.score + "/100" : "") + ".\n" +
  "Fly in your browser. No sign-in.\n" +
  (sent.landing && sent.watch ? "Watch it, then fly it" : "Your controls") + ", from " + describe(i) + ":\n" + inviteUrl(i, from, sent);
// The card WhatsApp and the like show for the link (server/web).
export const previewOf = (i: Invite, from: string | null, shown: Shown = {}) => ({
  title: landingToBeat(i, from, !!shown.landing && shown.watch) + ".",
  description: "Touchdown at " + i.target.distance + " m. " + describe(i) + ". " +
    (shown.landing ? "See the landing’s report and replay. " : "") + "Fly in your browser without signing in. Highest score wins.",
});

export function weeklyScenario(week: string): Scenario {
  const { index, wind, seed } = weeklyEvent(week);
  return index === 4 ? { week, seed, approach: { distNm: 5, angleDeg: 0, side: "R", wind }, ceiling: 1000 } : { week, seed };
}

export function gameFor(s: Scenario) {
  if (s.approach) return null;
  if (s.week) {
    const e = weeklyEvent(s.week);
    return { ...CHALLENGE_GAME, kicker: e.title, wind: e.wind, detail: conditionsText(e.wind, null) };
  }
  return s.day ? dailyGame(s.day) : CHALLENGE_GAME;
}

export function describe(s: Scenario) {
  const a = s.approach;
  if (a) return a.distNm + " NM · " + (a.angleDeg ? a.angleDeg + "° " + a.side + " · " : "") + conditionsText(a.wind, s.ceiling ?? null) + conditionsSuffix(s);
  return LANDING_START_RA_FT + " ft · " + (s.week || s.day ? gameFor(s)!.detail : "Calm and clear");
}

export function decodeInvite(raw: unknown, now = new Date()): Invite | null {
  if (typeof raw !== "string" || raw.length > 164) return null;
  const [, expires, mode, seedText, points, load, lateral, dist, nm, angle, side, wind, turbulence, cloud, timeOfDay, rain] = raw.split(".");
  if (!isDay(expires) || expires < utcDay(now) || !mode) return null;
  if (expires > utcDay(new Date(now.getTime() + 30 * 86400000))) return null;
  const [seed, score, gx, centre, distance] = [seedText, points, load, lateral, dist].map(Number);
  if (![seed, score, gx, centre, distance].every(Number.isInteger) || seed < 1 || seed > 0xffffffff ||
      score < 0 || score > 100 || gx < 100 || gx > 400 || Math.abs(centre) > 4500 || distance < 0 || distance > 3000) return null;
  const date = mode.slice(1);
  let scenario: Scenario;
  if (mode === "c") scenario = { seed };
  else if (mode === "a" && wind) {
    const setup = parseChoices(JSON.stringify({ v: 2, dist: Number(nm), angle: Number(angle), side, timeOfDay, rain,
      wind: wind.replace("-", "/"), turbulence, ceilingFt: cloud === "none" ? null : Number(cloud) }));
    if (!setup) return null;
    scenario = { seed, approach: parseStartParams(startParams(setup)), ceiling: setup.ceilingFt, ...customConditions(setup) };
  } else if (mode.startsWith("d") && isDay(date)) scenario = { seed, day: date };
  else if (mode.startsWith("w") && isDay(date) && weekOf(new Date(date)) === date) scenario = weeklyScenario(date);
  else return null;
  const i = { ...scenario, expires, target: { score, g: gx / 100, centre, distance } };
  return encodeInvite(i) === raw ? i : null;
}

export function outcome(score: number, target: number) {
  const delta = score - target;
  return delta === 0 ? "It’s a tie" : (delta > 0 ? "You win by " : "You’re behind by ") + Math.abs(delta) + (Math.abs(delta) === 1 ? " point" : " points");
}
