// The Daily Challenge's ranking (13 Dec 2026, the plan's "Fun and
// progression" row, Phase 2): one landing a day, the same for every pilot
// (the app draws it from the UTC date, sim/game/daily.ts), each pilot's
// best of the day ranked as the Challenge's is (handlers.ts), the softest
// first, a tie to whoever reached it first.
//
//   GET  /api/ranking/daily/<day>  that day's ranking ("2026-12-13", UTC),
//                                  the first `limit`; with a session token,
//                                  the pilot's own place too
//   POST /api/ranking/daily/<day>  the pilot's best landing of that day:
//                                  taken for today or yesterday only (a
//                                  landing flown before midnight, sent
//                                  after it), and only a landing flown that
//                                  day (409 wrong_day), the lower kept
import type { Db } from "../db";
import { AuthError, clerkUserOf } from "../auth/clerk";
import { ensureAccount, type AuthConfig } from "../auth/handlers";
import { BadRequest, failure, json, readJson, text } from "../http";

import {
  accountIdOf,
  CLIENT_ID,
  COLUMNS,
  entryOf,
  gOf,
  landedAtOf,
  NAME,
  neighbours,
  RANKING_LIMIT,
  scoreOf,
  type RankingBoard,
  type RankingEntry,
  type Row,
} from "./handlers";

export const DAILY_PREFIX = "/api/ranking/daily/";
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const utcDay = (d: Date) => d.toISOString().slice(0, 10);

// The day in the path, if it is a real date.
export function dayOfPath(path: string): string | null {
  if (!path.startsWith(DAILY_PREFIX)) return null;
  const day = path.slice(DAILY_PREFIX.length);
  if (!DAY.test(day)) return null;
  const t = Date.parse(`${day}T00:00:00Z`);
  return Number.isFinite(t) && utcDay(new Date(t)) === day ? day : null;
}

// Today and yesterday by the server's clock (UTC): the days a best is
// taken for.
function openDays(now: Date): string[] {
  return [utcDay(now), utcDay(new Date(now.getTime() - 86_400_000))];
}

// A landing goes on the board of the day it was flown: from that day's
// midnight (UTC) to the next, and up to an hour after it, for a Daily
// begun just before midnight and landed after (the app keeps the day the
// game began with).
const DAY_MS = 86_400_000;
const LATE_MS = 3_600_000;
export function flownOn(day: string, landedAt: string): boolean {
  const start = Date.parse(`${day}T00:00:00Z`);
  const t = Date.parse(landedAt);
  return t >= start && t < start + DAY_MS + LATE_MS;
}

async function positionOf(db: Db, day: string, r: Row): Promise<number> {
  const ahead = await db.first<{ n: number }>(
    `SELECT COUNT(*) AS n FROM daily_ranking
     WHERE day = ? AND (g_x100 < ? OR (g_x100 = ? AND (achieved_at < ? OR (achieved_at = ? AND account_id < ?))))`,
    [day, r.g_x100, r.g_x100, r.achieved_at, r.achieved_at, r.account_id]
  );
  return (ahead?.n ?? 0) + 1;
}

async function myEntry(db: Db, day: string, accountId: string | null): Promise<RankingEntry | null> {
  if (!accountId) return null;
  const mine = await db.first<Row>(`SELECT ${COLUMNS} FROM daily_ranking WHERE day = ? AND account_id = ?`, [day, accountId]);
  return mine ? entryOf(mine, await positionOf(db, day, mine), accountId) : null;
}

const totalOf = async (db: Db, day: string) =>
  (await db.first<{ n: number }>("SELECT COUNT(*) AS n FROM daily_ranking WHERE day = ?", [day]))?.n ?? 0;

async function board(request: Request, db: Db, cfg: AuthConfig, day: string): Promise<Response> {
  const url = new URL(request.url);
  const asked = Number(url.searchParams.get("limit") ?? RANKING_LIMIT);
  const limit = Number.isInteger(asked) && asked >= 1 ? Math.min(asked, RANKING_LIMIT) : RANKING_LIMIT;
  const meId = request.headers.has("authorization") ? await accountIdOf(db, await clerkUserOf(request, cfg, cfg.now?.())) : null;
  const rows = await db.all<Row>(`SELECT ${COLUMNS} FROM daily_ranking WHERE day = ? ORDER BY g_x100, achieved_at, account_id LIMIT ?`, [
    day,
    limit,
  ]);
  const entries = rows.map((r, i) => entryOf(r, i + 1, meId));
  const me = entries.find((e) => e.me) ?? (await myEntry(db, day, meId));
  const body: RankingBoard = { entries, total: await totalOf(db, day), me };
  if (me && meId && url.searchParams.has("around")) body.around = await neighbours(db, me, meId, day);
  return json(200, body, { "access-control-allow-origin": "*" });
}

async function submit(request: Request, db: Db, cfg: AuthConfig, day: string): Promise<Response> {
  const userId = await clerkUserOf(request, cfg, cfg.now?.());
  const now = cfg.now?.() ?? new Date();
  if (!openDays(now).includes(day)) return failure(409, "day_closed", "That day's ranking is closed");
  const body = await readJson(request);
  const name = text(body.name, "name", 20, true);
  if (!NAME.test(name)) throw new BadRequest("name must be 3 to 20 letters, numbers, dots, dashes or underscores");
  const clientId = text(body.clientId, "clientId", 64, true);
  if (!CLIENT_ID.test(clientId)) throw new BadRequest("clientId is not a landing's ID");
  const gX100 = gOf(body.g);
  const score = scoreOf(body.score);
  const landedAt = landedAtOf(body.landedAt, now);
  const appVersion = text(body.appVersion, "appVersion", 40);
  if (!flownOn(day, landedAt)) return failure(409, "wrong_day", "That landing was not flown on that day");

  const account = await ensureAccount(db, cfg, userId);
  const taken = await db.first<{ n: number }>(
    "SELECT COUNT(*) AS n FROM daily_ranking WHERE day = ? AND client_id = ? AND account_id <> ?",
    [day, clientId, account.id]
  );
  if ((taken?.n ?? 0) > 0) return failure(409, "landing_ranked", "This landing is already ranked under another account");
  const at = now.toISOString();
  const before = await db.first<{ g_x100: number }>("SELECT g_x100 FROM daily_ranking WHERE day = ? AND account_id = ?", [day, account.id]);
  await db.run(
    `INSERT INTO daily_ranking (day, account_id, display_name, g_x100, score, landed_at, client_id, app_version, achieved_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (day, account_id) DO UPDATE SET
       g_x100 = excluded.g_x100,
       score = excluded.score,
       landed_at = excluded.landed_at,
       client_id = excluded.client_id,
       app_version = excluded.app_version,
       achieved_at = excluded.achieved_at
     WHERE excluded.g_x100 < daily_ranking.g_x100`,
    [day, account.id, name, gX100, score, landedAt, clientId, appVersion, at, at]
  );
  await db.run("UPDATE daily_ranking SET display_name = ?, updated_at = ? WHERE day = ? AND account_id = ?", [name, at, day, account.id]);
  const me = await myEntry(db, day, account.id);
  if (!me) throw new Error("The ranking was not saved");
  return json(200, { me, total: await totalOf(db, day), improved: before === null || gX100 < before.g_x100 });
}

// The Daily's response, or null for any other path.
export async function handleDaily(request: Request, db: Db, cfg: AuthConfig): Promise<Response | null> {
  const path = new URL(request.url).pathname;
  if (!path.startsWith(DAILY_PREFIX)) return null;
  const day = dayOfPath(path);
  if (!day) return failure(404, "not_found", "No such day");
  try {
    if (request.method === "GET") return await board(request, db, cfg, day);
    if (request.method === "POST") return await submit(request, db, cfg, day);
    return failure(405, "method_not_allowed", "Use GET or POST");
  } catch (e) {
    if (e instanceof BadRequest) return failure(400, "bad_request", e.message);
    if (e instanceof AuthError) return failure(e.status, e.code, e.message);
    console.error("daily ranking:", (e as Error).message); // never the tokens
    return failure(500, "server_error", "Something went wrong");
  }
}
