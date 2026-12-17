// The Challenge's ranking (decided 21 Nov 2026, the user): every signed-in
// pilot's best Challenge landing, ranked by the touchdown's load factor,
// the softest first. A tie goes to whoever reached it first (by the
// server's clock, so a landing kept offline and sent later counts from
// when it arrives).
//
//   GET  /api/ranking/challenge  the ranking, the first `limit` (default
//                                and most 100); with a session token, the
//                                pilot's own place too, wherever it is
//   POST /api/ranking/challenge  the pilot's best landing: kept if it beats
//                                the one already there; the name shown is
//                                updated either way; refused (409) when
//                                another account has that landing ranked
//
// The app decides which landings count (no crash, bounce or tail strike,
// on the runway: components/ranking/ranking.ts) and sends the best; the
// server takes its word for the figure, within what a landing can give.
import type { Db } from "../db";
import { AuthError, clerkUserOf } from "../auth/clerk";
import { ensureAccount, type AuthConfig } from "../auth/handlers";
import { BadRequest, failure, json, readJson, text } from "../http";

export const RANKING_PATH = "/api/ranking/challenge";
export const RANKING_LIMIT = 100;
// What a landing that did not crash can give, in hundredths of a g.
export const G_X100_MIN = 100;
export const G_X100_MAX = 400;
// The app's username rule (components/tester/profile.ts).
export const NAME = /^[A-Za-z0-9._-]{3,20}$/;
export const CLIENT_ID = /^[A-Za-z0-9_-]{1,64}$/;

export type RankingEntry = {
  position: number; // 1 = the softest
  name: string;
  g: number; // 1.04
  score: number | null;
  landedAt: string;
  me: boolean;
  // Set while the pilot's results are under review (ranking_reviews): the
  // place stands, shown with an asterisk as pending verification.
  review?: string;
};
export type RankingBoard = { entries: RankingEntry[]; total: number; me: RankingEntry | null; around?: RankingEntry[] };

export type Row = {
  account_id: string;
  display_name: string;
  g_x100: number;
  score: number | null;
  landed_at: string;
  achieved_at: string;
  review: string | null;
};
export const COLUMNS =
  "account_id, display_name, g_x100, score, landed_at, achieved_at, (SELECT note FROM ranking_reviews WHERE account = account_id) AS review";

export const entryOf = (r: Row, position: number, meId: string | null): RankingEntry => ({
  position,
  name: r.display_name,
  g: r.g_x100 / 100,
  score: r.score,
  landedAt: r.landed_at,
  me: r.account_id === meId,
  ...(r.review ? { review: r.review } : {}),
});

// The place of a row: one more than the rows ahead of it.
async function positionOf(db: Db, r: Row): Promise<number> {
  const ahead = await db.first<{ n: number }>(
    `SELECT COUNT(*) AS n FROM challenge_ranking
     WHERE g_x100 < ? OR (g_x100 = ? AND (achieved_at < ? OR (achieved_at = ? AND account_id < ?)))`,
    [r.g_x100, r.g_x100, r.achieved_at, r.achieved_at, r.account_id]
  );
  return (ahead?.n ?? 0) + 1;
}

export async function accountIdOf(db: Db, clerkUserId: string): Promise<string | null> {
  const a = await db.first<{ id: string }>("SELECT id FROM accounts WHERE clerk_user_id = ?", [clerkUserId]);
  return a?.id ?? null;
}

async function myEntry(db: Db, accountId: string | null): Promise<RankingEntry | null> {
  if (!accountId) return null;
  const mine = await db.first<Row>(`SELECT ${COLUMNS} FROM challenge_ranking WHERE account_id = ?`, [accountId]);
  return mine ? entryOf(mine, await positionOf(db, mine), accountId) : null;
}

export async function neighbours(db: Db, me: RankingEntry, meId: string, day?: string) {
  const offset = Math.max(0, me.position - 3);
  const table = day ? "daily_ranking WHERE day = ?" : "challenge_ranking";
  const rows = await db.all<Row>(`SELECT ${COLUMNS} FROM ${table} ORDER BY g_x100, achieved_at, account_id LIMIT 5 OFFSET ?`,
    day ? [day, offset] : [offset]);
  return rows.map((r, i) => entryOf(r, offset + i + 1, meId));
}

async function board(request: Request, db: Db, cfg: AuthConfig): Promise<Response> {
  const url = new URL(request.url);
  const asked = Number(url.searchParams.get("limit") ?? RANKING_LIMIT);
  const limit = Number.isInteger(asked) && asked >= 1 ? Math.min(asked, RANKING_LIMIT) : RANKING_LIMIT;
  // Anyone may look; a session token adds the pilot's own place.
  const meId = request.headers.has("authorization") ? await accountIdOf(db, await clerkUserOf(request, cfg, cfg.now?.())) : null;
  const rows = await db.all<Row>(`SELECT ${COLUMNS} FROM challenge_ranking ORDER BY g_x100, achieved_at, account_id LIMIT ?`, [limit]);
  const total = (await db.first<{ n: number }>("SELECT COUNT(*) AS n FROM challenge_ranking"))?.n ?? 0;
  const entries = rows.map((r, i) => entryOf(r, i + 1, meId));
  const me = entries.find((e) => e.me) ?? (await myEntry(db, meId));
  const body: RankingBoard = { entries, total, me };
  if (me && meId && url.searchParams.has("around")) body.around = await neighbours(db, me, meId);
  // Public and read-only, so the web build may read it from its own origin.
  return json(200, body, { "access-control-allow-origin": "*" });
}

export function gOf(v: unknown): number {
  if (typeof v !== "number" || !Number.isFinite(v)) throw new BadRequest("g must be a number");
  const x100 = Math.round(v * 100);
  if (x100 < G_X100_MIN || x100 > G_X100_MAX) throw new BadRequest(`g must be between ${G_X100_MIN / 100} and ${G_X100_MAX / 100}`);
  return x100;
}

export function scoreOf(v: unknown): number | null {
  if (v === undefined || v === null) return null;
  if (typeof v !== "number" || !Number.isInteger(v) || v < 0 || v > 100) throw new BadRequest("score must be a whole number from 0 to 100");
  return v;
}

export function landedAtOf(v: unknown, now: Date): string {
  const t = new Date(text(v, "landedAt", 40, true));
  if (Number.isNaN(t.getTime())) throw new BadRequest("landedAt must be an ISO time");
  // Not in the future, whatever the phone's clock says.
  return (t.getTime() > now.getTime() ? now : t).toISOString();
}

async function submit(request: Request, db: Db, cfg: AuthConfig): Promise<Response> {
  const userId = await clerkUserOf(request, cfg, cfg.now?.());
  const body = await readJson(request);
  const now = cfg.now?.() ?? new Date();
  const name = text(body.name, "name", 20, true);
  if (!NAME.test(name)) throw new BadRequest("name must be 3 to 20 letters, numbers, dots, dashes or underscores");
  const clientId = text(body.clientId, "clientId", 64, true);
  if (!CLIENT_ID.test(clientId)) throw new BadRequest("clientId is not a landing's ID");
  const gX100 = gOf(body.g);
  const score = scoreOf(body.score);
  const landedAt = landedAtOf(body.landedAt, now);
  const appVersion = text(body.appVersion, "appVersion", 40);

  const account = await ensureAccount(db, cfg, userId);
  // One landing, one pilot (28 Nov 2026, the user): a landing ranked under
  // one account is not ranked again under another (one phone signed in
  // with Google, then with Apple, had sent its best for each, and the same
  // landing held first and second place).
  const taken = await db.first<{ n: number }>("SELECT COUNT(*) AS n FROM challenge_ranking WHERE client_id = ? AND account_id <> ?", [
    clientId,
    account.id,
  ]);
  if ((taken?.n ?? 0) > 0) return failure(409, "landing_ranked", "This landing is already ranked under another account");
  const at = now.toISOString();
  const before = await db.first<{ g_x100: number }>("SELECT g_x100 FROM challenge_ranking WHERE account_id = ?", [account.id]);
  // The best stays unless this one is lower: the same landing sent again,
  // or one as soft, changes nothing but the name.
  await db.run(
    `INSERT INTO challenge_ranking (account_id, display_name, g_x100, score, landed_at, client_id, app_version, achieved_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (account_id) DO UPDATE SET
       g_x100 = excluded.g_x100,
       score = excluded.score,
       landed_at = excluded.landed_at,
       client_id = excluded.client_id,
       app_version = excluded.app_version,
       achieved_at = excluded.achieved_at
     WHERE excluded.g_x100 < challenge_ranking.g_x100`,
    [account.id, name, gX100, score, landedAt, clientId, appVersion, at, at]
  );
  await db.run("UPDATE challenge_ranking SET display_name = ?, updated_at = ? WHERE account_id = ?", [name, at, account.id]);
  const me = await myEntry(db, account.id);
  if (!me) throw new Error("The ranking was not saved");
  const total = (await db.first<{ n: number }>("SELECT COUNT(*) AS n FROM challenge_ranking"))?.n ?? 0;
  return json(200, { me, total, improved: before === null || gX100 < before.g_x100 });
}

const METHODS: Record<string, typeof board> = { GET: board, POST: submit };

// The ranking's response, or null for any other path.
export async function handleRanking(request: Request, db: Db, cfg: AuthConfig): Promise<Response | null> {
  if (new URL(request.url).pathname !== RANKING_PATH) return null;
  const handler = METHODS[request.method];
  if (!handler) return failure(405, "method_not_allowed", "Use GET or POST");
  try {
    return await handler(request, db, cfg);
  } catch (e) {
    if (e instanceof BadRequest) return failure(400, "bad_request", e.message);
    if (e instanceof AuthError) return failure(e.status, e.code, e.message);
    console.error("ranking:", (e as Error).message); // never the tokens
    return failure(500, "server_error", "Something went wrong");
  }
}
