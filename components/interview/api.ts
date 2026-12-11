// The interview's endpoint on our server (server/interview/handlers.ts):
// the fleet manager's next turn for the interview so far, and their words
// spoken, with Clerk's session token. In a development build on the web, `demo` plays a
// scripted interview instead (demo.ts), for the preview.
import { API_URL } from "@/components/account/config";
import { INTERVIEW_PATH, VOICE_PATH } from "@/server/interview/protocol";

import { demoTurn } from "./demo";
import { demoVoice } from "./demoVoice";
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

// One signed-in request to the interview; what is not a good answer throws.
async function post(path: string, body: unknown, getToken: GetToken): Promise<Response> {
  if (!API_URL) throw new InterviewError("The interviewer is not open yet.", "not_configured");
  const token = await getToken().catch(() => null);
  if (!token) throw new InterviewError("Sign in to talk to the fleet manager.", "no_session");
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new InterviewError("No connection. Check it and try again.", "offline");
  }
  if (res.ok) return res;
  const error = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  const code = typeof error?.error === "string" ? error.error : `http_${res.status}`;
  if (code === "invalid_session" || code === "no_session") throw new InterviewError("Your sign-in could not be checked. Sign out and in again, in Profile.", code);
  const message = typeof error?.message === "string" && error.message ? error.message : `The server answered ${res.status}.`;
  throw new InterviewError(message, code);
}

export async function askTurn(entry: InterviewEntry, getToken: GetToken, demo = false): Promise<TurnReply> {
  if (demo) return demoTurn(entry);
  const res = await post(INTERVIEW_PATH, { setup: entry.setup, turns: entry.turns }, getToken);
  const reply = parseTurnReply(await res.json().catch(() => null));
  if (!reply) throw new InterviewError("The fleet manager's answer did not read. Try again.", "unreadable");
  return reply;
}

// One of the fleet manager's messages spoken, as an MP3.
export async function askVoice(text: string, getToken: GetToken, demo = false): Promise<ArrayBuffer> {
  if (demo) return demoVoice();
  const res = await post(VOICE_PATH, { text }, getToken);
  try {
    return await res.arrayBuffer();
  } catch {
    throw new InterviewError("No connection. Check it and try again.", "offline");
  }
}
