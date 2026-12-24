// The interview's endpoint on our server (server/interview/handlers.ts):
// the fleet manager's next turn for the interview so far, a live interview's
// coach, and the fleet manager's words spoken, with Clerk's session token;
// signed out, a development build may go as a guest (GUEST_KEY). In a development build on the web, `demo` plays a
// scripted interview instead (demo.ts), for the preview. Nothing leaves the
// device without the pilot's permission (consent.ts): the interview's turns
// without it throw `no_consent`, the voice without its own `no_voice_consent`.
import { fetch as streamingFetch } from "expo/fetch";

import { API_URL } from "@/components/account/config";
import { COACH_PATH, GUEST_HEADER, INTERVIEW_PATH, SPOKEN_TYPE, VOICE_PATH, type CoachRequest } from "@/server/interview/protocol";

import { interviewAllowed, voiceAllowed } from "./consent";
import { consentStore } from "./consentStore";
import { demoFeedback, demoTurn, demoVerdict } from "./demo";
import { demoVoice } from "./demoVoice";
import { parseCoachFeedback, parseCoachOverall, parseTurnReply, type Feedback, type InterviewEntry, type Overall, type TurnReply } from "./interview";
import { readSpokenTurn, type SpokenAudio } from "./spokenTurn";

type GetToken = () => Promise<string | null>;

export class InterviewError extends Error {
  constructor(
    message: string,
    readonly code: string
  ) {
    super(message);
  }
}

// Where trying again cannot help: the day's turns spent, the server without
// its key, the sign-in refused, the pilot's permission withdrawn (consent.ts:
// the consent screen asks again).
export const FINAL_ERRORS: ReadonlySet<string> = new Set(["daily_limit", "not_configured", "no_session", "invalid_session", "no_consent"]);

export const interviewAvailable = () => API_URL !== null;

// For now (11 Dec 2026, the user: to try the interview in the iOS simulator
// without signing in): the Worker's INTERVIEW_GUEST_KEY, kept in .env.local,
// which git ignores. Development builds only: the key must never ship.
const GUEST_KEY = __DEV__ ? (process.env.EXPO_PUBLIC_INTERVIEW_GUEST_KEY ?? "") : "";
export const guestsAllowed = GUEST_KEY !== "";

// What is used of an answer: the app's own fetch gives it whole, Expo's as
// it comes.
type Answer = Pick<Response, "ok" | "status" | "headers" | "body" | "json" | "arrayBuffer">;

// One request to the interview, signed in or a guest's; what is not a good answer throws.
async function post(path: string, body: unknown, getToken: GetToken, streaming = false): Promise<Answer> {
  if (!API_URL) throw new InterviewError("The interviewer is not open yet.", "not_configured");
  const token = await getToken().catch(() => null);
  if (!token && !guestsAllowed) throw new InterviewError("Sign in to talk to the fleet manager.", "no_session");
  let res: Answer;
  try {
    res = await (streaming ? streamingFetch : fetch)(`${API_URL}${path}`, {
      method: "POST",
      headers: { ...(token ? { authorization: `Bearer ${token}` } : { [GUEST_HEADER]: GUEST_KEY }), "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new InterviewError("No connection. Check it and try again.", "offline");
  }
  if (res.ok) return res;
  const error = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  const code = typeof error?.error === "string" ? error.error : `http_${res.status}`;
  if (!token && code === "no_session") throw new InterviewError("The server does not know this build's guest key (INTERVIEW_GUEST_KEY).", code);
  if (code === "invalid_session" || code === "no_session") throw new InterviewError("Your sign-in could not be checked. Sign out and in again, in Profile's Settings.", code);
  const message = typeof error?.message === "string" && error.message ? error.message : `The server answered ${res.status}.`;
  throw new InterviewError(message, code);
}

function needConsent(): void {
  if (!interviewAllowed(consentStore.get())) throw new InterviewError("Agree to share your answers with Anthropic to talk to the fleet manager.", "no_consent");
}

export async function askTurn(entry: InterviewEntry, getToken: GetToken, demo = false): Promise<TurnReply> {
  if (demo) return demoTurn(entry);
  needConsent();
  const res = await post(INTERVIEW_PATH, { setup: entry.setup, turns: entry.turns }, getToken);
  const reply = parseTurnReply(await res.json().catch(() => null));
  if (!reply) throw new InterviewError("The fleet manager's answer did not read. Try again.", "unreadable");
  return reply;
}

// A live turn with its voice as it is made (server/interview/spoken.ts).
// `audio` is null where there is none to play so: no permission for the
// voice, a server without it or from before it; the voice is then asked for
// apart (askVoice).
export async function askSpokenTurn(entry: InterviewEntry, getToken: GetToken): Promise<{ reply: TurnReply; audio: SpokenAudio | null }> {
  if (!voiceAllowed(consentStore.get())) return { reply: await askTurn(entry, getToken), audio: null };
  needConsent();
  const res = await post(INTERVIEW_PATH, { setup: entry.setup, turns: entry.turns, spoken: true }, getToken, true);
  const unreadable = () => new InterviewError("The fleet manager's answer did not read. Try again.", "unreadable");
  const live = res.headers.get("content-type")?.startsWith(SPOKEN_TYPE) && res.body;
  const { turn, audio } = await (live ? readSpokenTurn(live.getReader()) : res.json().then((v: unknown) => ({ turn: v, audio: null }))).catch(() => {
    throw unreadable();
  });
  const reply = parseTurnReply(turn);
  if (!reply) throw unreadable();
  return { reply, audio };
}

async function askCoach<T>(request: CoachRequest, getToken: GetToken, read: (v: unknown) => T | undefined): Promise<T> {
  needConsent();
  const answer = read(await (await post(COACH_PATH, request, getToken)).json().catch(() => null));
  if (answer === undefined) throw new InterviewError("The coach's answer did not read. Try again.", "unreadable");
  return answer;
}

// The coach on a live interview: its word on the answer at `answer` in the
// turns (null: it was not one), and the verdict once it is over.
export async function askFeedback(entry: InterviewEntry, answer: number, getToken: GetToken, demo = false): Promise<Feedback | null> {
  if (demo) return demoFeedback(entry, answer);
  return askCoach({ setup: entry.setup, turns: entry.turns.slice(0, answer + 1), part: "feedback" }, getToken, parseCoachFeedback);
}
export async function askVerdict(entry: InterviewEntry, getToken: GetToken, demo = false): Promise<Overall> {
  if (demo) return demoVerdict();
  return askCoach({ setup: entry.setup, turns: entry.turns, part: "verdict" }, getToken, parseCoachOverall);
}

// One of the fleet manager's messages spoken, as an MP3.
export async function askVoice(text: string, getToken: GetToken, demo = false): Promise<ArrayBuffer> {
  if (demo) return demoVoice();
  if (!voiceAllowed(consentStore.get())) throw new InterviewError("Allow the voice in Profile's Settings to hear the fleet manager.", "no_voice_consent");
  const res = await post(VOICE_PATH, { text }, getToken);
  try {
    return await res.arrayBuffer();
  } catch {
    throw new InterviewError("No connection. Check it and try again.", "offline");
  }
}
