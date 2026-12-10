// The interview's endpoint on our server (server/interview/handlers.ts):
// the fleet manager's next turn for the interview so far, with Clerk's
// session token. In a development build on the web, `demo` plays a
// scripted interview instead (demo.ts), for the preview.
import { API_URL } from "@/components/account/config";
import { INTERVIEW_PATH } from "@/server/interview/protocol";

import { demoTurn } from "./demo";
import { parseTurnReply, type InterviewEntry, type TurnReply } from "./interview";

type GetToken = () => Promise<string | null>;

export class InterviewError extends Error {
  constructor(
    message: string,
    readonly code: string
  ) {
    super(message);
  }
}

export const interviewAvailable = () => API_URL !== null;

export async function askTurn(entry: InterviewEntry, getToken: GetToken, demo = false): Promise<TurnReply> {
  if (demo) return demoTurn(entry);
  if (!API_URL) throw new InterviewError("The interviewer is not open yet.", "not_configured");
  const token = await getToken().catch(() => null);
  if (!token) throw new InterviewError("Sign in to talk to the fleet manager.", "no_session");
  let res: Response;
  try {
    res = await fetch(`${API_URL}${INTERVIEW_PATH}`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ setup: entry.setup, turns: entry.turns }),
    });
  } catch {
    throw new InterviewError("No connection. Check it and try again.", "offline");
  }
  const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok) {
    const code = typeof body?.error === "string" ? body.error : `http_${res.status}`;
    if (code === "invalid_session" || code === "no_session") throw new InterviewError("Your sign-in could not be checked. Sign out and in again, in Profile.", code);
    const message = typeof body?.message === "string" && body.message ? body.message : `The server answered ${res.status}.`;
    throw new InterviewError(message, code);
  }
  const reply = parseTurnReply(body);
  if (!reply) throw new InterviewError("The fleet manager's answer did not read. Try again.", "unreadable");
  return reply;
}
