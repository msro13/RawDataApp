// The ranking's endpoints on our server (server/ranking/handlers.ts, and
// the Daily Challenge's, server/ranking/daily.ts). Anyone may read a
// board; a session token adds the pilot's own place, and sending a best
// needs one.
import { API_URL } from "@/components/account/config";

import { parseBoard, parseEntry, type RankingBoard, type RankingEntry, type Submission } from "./ranking";

type GetToken = () => Promise<string | null>;
const PATH = "/api/ranking/challenge";
const dailyPath = (day: string) => `/api/ranking/daily/${day}`;

export const rankingAvailable = () => API_URL !== null;

// The server's reason for an answer that is not OK, as the pilot reads it:
// a refused sign-in in words, else its message when it gave one, else the
// status.
async function reasonOf(res: Response): Promise<string> {
  const body = (await res.json().catch(() => null)) as { error?: unknown; message?: unknown } | null;
  if (body?.error === "invalid_session" || body?.error === "no_session") return "your sign-in could not be checked (sign out and in again, in Profile's Settings)";
  return typeof body?.message === "string" && body.message ? body.message : `the server answered ${res.status}`;
}

// The board, and whether the session token was refused: a refused token
// (expired, or from another Clerk instance) still shows the board, only
// without the pilot's own place (28 Nov 2026: it took the whole board down
// as "Check the connection").
export type FetchedBoard = RankingBoard & { tokenRefused: boolean };

export const fetchRanking = (getToken: GetToken | null) => fetchBoard(PATH + "?around=1", getToken);
// The Daily Challenge's board for a day ("2026-12-13", UTC).
export const fetchDaily = (day: string, getToken: GetToken | null) => fetchBoard(dailyPath(day) + "?around=1", getToken);

async function fetchBoard(path: string, getToken: GetToken | null): Promise<FetchedBoard> {
  if (!API_URL) throw new Error("The ranking is not open yet");
  const token = getToken ? await getToken().catch(() => null) : null;
  const get = (t: string | null) => fetch(`${API_URL}${path}`, { headers: t ? { authorization: `Bearer ${t}` } : {} });
  let res = await get(token);
  const tokenRefused = token !== null && res.status === 401;
  if (tokenRefused) res = await get(null);
  if (!res.ok) throw new Error(`The ranking did not load: ${await reasonOf(res)}`);
  const board = parseBoard(await res.json());
  if (!board) throw new Error("The ranking did not read");
  return { ...board, tokenRefused };
}

// The pilot's place once the server has the best.
export const sendBest = (getToken: GetToken, s: Submission) => sendTo(PATH, getToken, s);
// The day's best (today's or yesterday's only).
export const sendDailyBest = (day: string, getToken: GetToken, s: Submission) => sendTo(dailyPath(day), getToken, s);

async function sendTo(path: string, getToken: GetToken, s: Submission): Promise<{ me: RankingEntry; total: number }> {
  if (!API_URL) throw new Error("The ranking is not open yet");
  const token = await getToken();
  if (!token) throw new Error("Not signed in");
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(s),
  });
  if (!res.ok) throw new Error(await reasonOf(res));
  const o = (await res.json()) as { me?: unknown; total?: unknown };
  const me = parseEntry(o.me);
  if (!me) throw new Error("The answer did not read");
  return { me, total: typeof o.total === "number" ? o.total : 0 };
}
