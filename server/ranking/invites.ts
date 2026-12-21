// The invitations' daily totals (21 Dec 2026, the user: the invite loop):
//
//   POST /api/invites/<step>   one more today (UTC) of a step of
//                              components/community/counts.ts
//
// No account, no body, and nothing about who asked is kept: a day, a step
// and how many. Anyone can add to them, so they are an indication, and stop
// at a ceiling. Read with the query in docs/community.md.
import { INVITE_EVENTS } from "../../components/community/counts";
import type { Db } from "../db";
import { failure, json } from "../http";

const PREFIX = "/api/invites/";
const CEILING = 100_000;

export async function handleInvites(request: Request, db: Db, now = new Date()): Promise<Response | null> {
  const path = new URL(request.url).pathname;
  if (!path.startsWith(PREFIX)) return null;
  if (request.method !== "POST") return failure(405, "method", "Unsupported method");
  const event = INVITE_EVENTS.find((e) => e === path.slice(PREFIX.length));
  if (!event) return failure(404, "unknown", "Unknown step");
  try {
    await db.run(
      `INSERT INTO invite_counts(day, event, n) VALUES(?, ?, 1)
       ON CONFLICT(day, event) DO UPDATE SET n = n + 1 WHERE n < ${CEILING}`,
      [now.toISOString().slice(0, 10), event]
    );
  } catch {
    return failure(500, "server_error", "Not counted");
  }
  return json(200, { ok: true }, { "access-control-allow-origin": "*" });
}
