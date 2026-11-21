// The ranking's endpoints on our server (server/ranking/handlers.ts). Anyone
// may read the board; a session token adds the pilot's own place, and
// sending a best needs one.
import { API_URL } from "@/components/account/config";

import { parseBoard, parseEntry, type RankingBoard, type RankingEntry, type Submission } from "./ranking";

type GetToken = () => Promise<string | null>;
const PATH = "/api/ranking/challenge";

export const rankingAvailable = () => API_URL !== null;

export async function fetchRanking(getToken: GetToken | null): Promise<RankingBoard> {
  if (!API_URL) throw new Error("The ranking is not open yet");
  const token = getToken ? await getToken().catch(() => null) : null;
  const res = await fetch(`${API_URL}${PATH}`, { headers: token ? { authorization: `Bearer ${token}` } : {} });
  if (!res.ok) throw new Error(`The ranking did not load (${res.status})`);
  const board = parseBoard(await res.json());
  if (!board) throw new Error("The ranking did not read");
  return board;
}

// The pilot's place once the server has the best.
export async function sendBest(getToken: GetToken, s: Submission): Promise<{ me: RankingEntry; total: number }> {
  if (!API_URL) throw new Error("The ranking is not open yet");
  const token = await getToken();
  if (!token) throw new Error("Not signed in");
  const res = await fetch(`${API_URL}${PATH}`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(s),
  });
  if (!res.ok) throw new Error(`The best was not taken (${res.status})`);
  const o = (await res.json()) as { me?: unknown; total?: unknown };
  const me = parseEntry(o.me);
  if (!me) throw new Error("The answer did not read");
  return { me, total: typeof o.total === "number" ? o.total : 0 };
}
