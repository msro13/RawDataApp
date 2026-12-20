import { isDay, utcDay } from "@/sim/game/daily";
import { weeklyEvent, weekOf } from "@/sim/game/events";
import type { GameStart } from "@/sim/headless/scenarios";
import { CALM, windText } from "@/sim/world/wind";
import { parseChoices, parseStartParams, startParams } from "../flightgame/setup/choices";
import { conditionsOf, conditionsSuffix, customConditions, type Conditions } from "../flightgame/setup/conditions";
import { CHALLENGE_GAME, dailyGame } from "../flightgame/landing/games";
import { conditionsText } from "../progress/career";

export type Result = { score: number; g: number; centre: number; distance: number };
export type Scenario = Partial<Conditions> & { seed: number; day?: string; week?: string; approach?: GameStart; ceiling?: number | null };
export type Invite = Scenario & { target: Result; expires: string };
export type Round = { briefed?: boolean; scenario: Scenario; invite?: Invite; board?: string; week?: string; challenge?: string };

export function resultOf(score: number, g: number, td: { centreM: number; distM: number }): Result {
  return { score, g, centre: Math.round(td.centreM * 100), distance: Math.round(td.distM) };
}

export function invitation(scenario: Scenario, target: Result, now = new Date()): Invite {
  return { ...scenario, target, expires: utcDay(new Date(now.getTime() + 30 * 86400000)) };
}

// Only simulator settings and four rounded results travel in a link. No account, replay or device data.
export function encodeInvite(i: Invite) {
  const { score, g, centre, distance } = i.target;
  const a = i.approach;
  const w = a?.wind;
  const mode = i.week ? "w" + i.week : i.day ? "d" + i.day : a ? "a" : "c";
  const extra = a && !i.week ? [a.distNm, a.angleDeg, a.side, windText(w ?? CALM).replace("/", "-"), w?.turbulence ?? "NONE", i.ceiling ?? "none"] : [];
  const { timeOfDay, rain } = conditionsOf(i);
  if (mode === "a" && (timeOfDay !== "day" || rain !== "off")) extra.push(timeOfDay, rain);
  return ["1", i.expires, mode, i.seed, score, Math.round(g * 100), centre, distance, ...extra].join(".");
}

export const webOrigin = (process.env.EXPO_PUBLIC_WEB_ORIGIN || "https://runway35.com").replace(/\/$/, "");
export const inviteUrl = (i: Invite) => webOrigin + "/duel?flight=" + encodeInvite(i);
export const shareText = (i: Invite) =>
  "Can you beat this " + i.target.score + "/100 landing? " + describe(i) + "\nFly free in your browser. No sign-in.\n" + inviteUrl(i);

export function crewInviteText(title: string, code: string, flight?: string | null) {
  const match = decodeInvite(flight);
  const url = webOrigin + "/community?join=" + code;
  const intro = match ? "Can you beat " + match.target.score + "/100? Fly in your browser without signing in.\n" : "";
  return intro + "Join " + title + " on Runway 35 · " + code + "\n" + url + (match ? "&flight=" + encodeInvite(match) : "");
}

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
  return "400 ft · " + (s.week || s.day ? gameFor(s)!.detail : "Calm and clear");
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
