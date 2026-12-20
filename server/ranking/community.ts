import { replayAction } from "./replays";
import { AuthError, clerkUserOf } from "../auth/clerk";
import { ensureAccount, type AuthConfig } from "../auth/handlers";
import type { Db } from "../db";
import { BadRequest, failure, json, readJson, text } from "../http";
import { NAME, scoreOf } from "./handlers";
import { eventPoints, weeklyEvent, weekOf, type Attempt } from "../../sim/game/events";
import { decodeInvite } from "../../components/community/invite";

const uuid = () => crypto.randomUUID().replace(/-/g, "");
const prefix = "/api/community/";
const closed = () => failure(409, "closed", "The event has changed. Open the weekly board again.");
const denied = () => failure(403, "members_only", "Only crew members can open this board.");

function attempt(o: unknown): Attempt {
  const a = o as Attempt;
  if (!a || scoreOf(a.score) === null || !Number.isInteger(a.centre) || Math.abs(a.centre) > 4500 || typeof a.stable !== "boolean")
    throw new BadRequest("Invalid landing figures");
  return { score: a.score, centre: a.centre, stable: a.stable };
}

async function handle(request: Request, db: Db, cfg: AuthConfig, action: string) {
  const now = cfg.now?.() ?? new Date();
  const week = weekOf(now);
  const url = new URL(request.url);
  const post = request.method === "POST";
  if (post !== ["create", "join", "leave", "rotate", "set", "submit", "saveReplay", "deleteReplay", "visibility"].includes(action) || (!post && request.method !== "GET"))
    return failure(405, "method", "Unsupported method");
  const data = post ? await readJson(request, action === "saveReplay" ? 350000 : undefined) : Object.fromEntries(url.searchParams);
  const board = text(data.board, "board", 32) ?? "public";
  const isPublic = board === "public";
  const anonymous = (action === "replay" || (action === "board" && isPublic)) && !request.headers.has("authorization");
  const id = anonymous ? null : (await ensureAccount(db, cfg, await clerkUserOf(request, cfg, now))).id;
  if (["library", "replay", "saveReplay", "deleteReplay", "visibility"].includes(action)) return replayAction(db, id, action, data, now);
  if (action === "crews") {
    const crews = await db.all(`SELECT c.id, c.title, c.owner = ? AS owner, CASE WHEN c.owner = ? THEN c.code END AS code,
      (SELECT COUNT(*) FROM crew_members WHERE crew=c.id) AS members FROM crews c
      JOIN crew_members m ON m.crew=c.id WHERE m.account_id=? ORDER BY c.title`, [id, id, id]);
    return json(200, { crews });
  }
  if (action === "create") {
    const title = text(data.title, "title", 40, true);
    if (!title || [...title].some(c => c.charCodeAt(0) < 32)) throw new BadRequest("Choose a crew name");
    const crew = uuid();
    await db.run("INSERT INTO crews(id, owner, title, code) VALUES(?,?,?,?)", [crew, id, title, uuid().slice(0, 12)]);
    return json(200, { id: crew });
  }
  if (action === "join") {
    const code = text(data.code, "code", 12, true)?.toLowerCase();
    const crew = await db.first<{ id: string }>("SELECT id FROM crews WHERE code=?", [code]);
    if (!crew) return failure(404, "code", "That invitation code is no longer valid.");
    await db.run("INSERT OR IGNORE INTO crew_members(crew,account_id) VALUES(?,?)", [crew.id, id]);
    return json(200, { id: crew.id });
  }
  if (!isPublic) {
    const member = await db.first<{ owner: string }>("SELECT owner FROM crews JOIN crew_members ON crew=id WHERE id=? AND account_id=?", [board, id]);
    if (!member) return denied();
    if (action === "rotate") {
      if (member.owner !== id) return denied();
      await db.run("UPDATE crews SET code=? WHERE id=?", [uuid().slice(0, 12), board]);
      return json(200, { ok: true });
    }
    if (action === "leave") {
      if (member.owner === id) await db.run("DELETE FROM crews WHERE id=?", [board]);
      else await db.run("DELETE FROM crew_members WHERE crew=? AND account_id=?", [board, id]);
      return json(200, { ok: true });
    }
    if (action === "set") {
      const flight = text(data.flight, "flight", 164, true);
      const invite = decodeInvite(flight, now);
      if (!invite || Date.parse(invite.expires) < Date.parse(week) + 6 * 86400000) throw new BadRequest("Choose a fresh Runway 35 challenge link");
      const saved = await db.run("INSERT OR IGNORE INTO crew_tasks(crew, author, week, flight) VALUES(?,?,?,?)", [board, id, week, flight]);
      return saved.changes ? json(200, { ok: true }) : failure(409, "already_set", "This week’s crew challenge is already set.");
    }
  }
  const task = isPublic ? null : await db.first<{ flight: string }>("SELECT flight FROM crew_tasks WHERE crew=? AND week=?", [board, week]);
  const custom = data.custom === "1" ? 1 : 0;
  if (custom && !task) return closed();
  const index = custom ? 0 : weeklyEvent(week).index;
  if (action === "submit") {
    if (data.week !== week || (custom && data.flight !== task?.flight)) return closed();
    const name = text(data.name, "name", 20, true);
    if (!name || !NAME.test(name)) throw new BadRequest("Choose a username in Settings");
    if (!Array.isArray(data.runs) || data.runs.length !== (index === 3 ? 3 : 1)) throw new BadRequest("Incomplete entry");
    const points = eventPoints(index, data.runs.map(attempt));
    // Repeat the membership and task checks in the write itself. A leave or
    // task deletion must not allow a concurrent upload to orphan a score.
    const result = await db.run(`INSERT INTO event_results(board,week,custom,account_id,name,points,achieved)
      SELECT ?,?,?,?,?,?,?
      WHERE (?='public' OR EXISTS (SELECT 1 FROM crew_members WHERE crew=? AND account_id=?))
      AND (?=0 OR EXISTS (SELECT 1 FROM crew_tasks WHERE crew=? AND week=? AND flight=?))
      ON CONFLICT(board,week,custom,account_id)
      DO UPDATE SET name=excluded.name,points=excluded.points,achieved=excluded.achieved WHERE excluded.points>event_results.points`,
      [board, week, custom, id, name, points, now.toISOString(), board, board, id, custom, board, week, task?.flight ?? null]);
    return json(200, { improved: result.changes > 0 });
  }
  if (action !== "board") return failure(404, "unknown", "Unknown board");
  const places = await db.all(`WITH ranked AS (SELECT name, points, account_id = ? AS me,
    ROW_NUMBER() OVER (ORDER BY points DESC, achieved, account_id) AS position
    FROM event_results WHERE board=? AND week=? AND custom=?)
    SELECT * FROM ranked WHERE position<=100 OR me=1 ORDER BY position`, [id, board, week, custom]);
  const captain = index === 2 ? await db.first(`SELECT r.name, r.points FROM event_results r
    JOIN guest_captains g ON g.week=r.week AND g.account_id=r.account_id
    WHERE r.board='public' AND r.week=? AND r.custom=0`, [week]) : null;
  let badges: string[] = [];
  if (isPublic && id) {
    // Finalize closed weeks. Deleting a winner’s account frees the badge for the next eligible result.
    await db.run(`INSERT OR IGNORE INTO event_badges(week,account_id)
      SELECT week,account_id FROM (SELECT week,account_id,
      ROW_NUMBER() OVER (PARTITION BY week ORDER BY points DESC, achieved, account_id) AS n
      FROM event_results WHERE board='public' AND week<? AND custom=0) WHERE n=1`, [week]);
    badges = (await db.all<{ week: string }>("SELECT week FROM event_badges WHERE account_id=? ORDER BY week DESC", [id])).map(r => r.week);
  }
  return json(200, { week, places, captain, badges, challenge: task?.flight ?? null }, isPublic ? { "access-control-allow-origin": "*" } : {});
}

export async function handleCommunity(request: Request, db: Db, cfg: AuthConfig) {
  const path = new URL(request.url).pathname;
  if (!path.startsWith(prefix)) return null;
  try { return await handle(request, db, cfg, path.slice(prefix.length)); }
  catch (e) {
    if (e instanceof AuthError) return failure(e.status, e.code, e.message);
    if (e instanceof BadRequest) return failure(400, "bad_request", e.message);
    return failure(500, "server_error", "The community board could not be reached.");
  }
}
