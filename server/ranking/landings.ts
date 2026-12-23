// The landings shared with a link (23 Dec 2026, the user: the link opens
// "a detailed report of the landing" and its replay):
//
//   POST /api/landings        keeps one, answers its id for the link
//   GET  /api/landings?id=    the landing, to anyone with the link
//
// No account, as the challenge itself needs none, and nothing about who
// sent it is kept: the film, the weather, the aircraft and its livery, and the touchdown's
// figures (components/community/sharedLanding.ts), which must be those of
// the challenge in the link. Kept until the link expires, 30 days at most.
// Anyone can send one, so the day's and the whole number stop at a ceiling;
// past it a link carries the challenge alone.
import { decodeInvite, landingId } from "../../components/community/invite";
import { factsMatch, packLanding, parseFacts, unpackTrack } from "../../components/community/sharedLanding";
import type { Db } from "../db";
import { BadRequest, failure, json, readJson } from "../http";
import { recordingOf } from "./replays";

const PATH = "/api/landings";
const MAX_BODY = 200_000; // the longest film is about 65,000
export const DAY_CEILING = 500;
export const CEILING = 5_000;

function landingOf(data: Record<string, unknown>, now: Date) {
  const { flight, ...rec } = recordingOf({ ...data, track: unpackTrack(data.track) }, now);
  if (!flight) throw new BadRequest("Invalid challenge");
  const facts = data.facts === undefined ? undefined : parseFacts(data.facts);
  if (facts === null || (facts && !factsMatch(facts, flight, now))) throw new BadRequest("Invalid landing figures");
  return { ...rec, flight, facts };
}

async function handle(request: Request, db: Db, now: Date): Promise<Response> {
  const today = now.toISOString().slice(0, 10);
  if (request.method === "POST") {
    const landing = landingOf(await readJson(request, MAX_BODY), now);
    const id = crypto.randomUUID().replace(/-/g, "");
    await db.run("DELETE FROM shared_landings WHERE expires < ?", [today]);
    const kept = await db.run(
      `INSERT INTO shared_landings(id, created, expires, landing) SELECT ?, ?, ?, ?
       WHERE (SELECT COUNT(*) FROM shared_landings) < ${CEILING}
         AND (SELECT COUNT(*) FROM shared_landings WHERE created = ?) < ${DAY_CEILING}`,
      [id, today, decodeInvite(landing.flight, now)!.expires, packLanding(landing), today]
    );
    return kept.changes ? json(200, { id }) : failure(503, "full", "No more landings can be shared today.");
  }
  if (request.method !== "GET") return failure(405, "method", "Unsupported method");
  const id = landingId(new URL(request.url).searchParams.get("id"));
  const row = id && (await db.first<{ landing: string }>("SELECT landing FROM shared_landings WHERE id = ? AND expires >= ?", [id, today]));
  return row ? json(200, JSON.parse(row.landing)) : failure(404, "missing", "This landing is no longer available.");
}

export async function handleLandings(request: Request, db: Db, now = new Date()): Promise<Response | null> {
  if (new URL(request.url).pathname !== PATH) return null;
  const answer = await handle(request, db, now).catch((e: unknown) =>
    e instanceof BadRequest ? failure(400, "bad_request", e.message) : failure(500, "server_error", "The landing could not be reached.")
  );
  answer.headers.set("access-control-allow-origin", "*"); // the site is on another address
  return answer;
}
