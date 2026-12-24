// The fleet manager's voice (11 Dec 2026, the user: a play button after
// every question, spoken by ElevenLabs): one of the fleet manager's
// messages in, an MP3 out. The key stays on the Worker (ELEVENLABS_API_KEY,
// a secret). The model is the half-price conversational one; the voice is
// ELEVENLABS_VOICE_ID, a var, else DEFAULT_VOICE.
import { ModelError } from "./model";
import { SPEECH_RATE } from "./protocol";

export const VOICE_MODEL = "eleven_v4_turbo";
// "George", one of ElevenLabs' own voices: the free plan's API refuses the
// Voice Library's (the cockpit's The Curator among them).
export const DEFAULT_VOICE = "JBFqnCBsd6RMkjVDRZzb";
const FORMAT = "mp3_44100_64"; // speech: about 240 KB for half a minute
const TIMEOUT_MS = 30_000;

export type VoiceOptions = {
  apiKey: string;
  voiceId?: string;
  fetch?: typeof fetch; // the tests'
};

const request = (path: string, text: string, o: VoiceOptions) =>
  (o.fetch ?? fetch)(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(o.voiceId ?? DEFAULT_VOICE)}${path}`, {
    method: "POST",
    headers: { "xi-api-key": o.apiKey, "content-type": "application/json" },
    body: JSON.stringify({ text, model_id: VOICE_MODEL, language_code: "en" }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
const unreachable = () => new ModelError("voice_unreachable", "The voice could not be reached. Try again.");

export async function speak(text: string, o: VoiceOptions): Promise<ArrayBuffer> {
  let res: Response;
  try {
    res = await request(`?output_format=${FORMAT}`, text, o);
    if (res.ok) {
      const audio = await res.arrayBuffer();
      if (audio.byteLength > 0) return audio;
    }
  } catch {
    throw unreachable();
  }
  throw await refused(res);
}

// The same as it is made, for a live interview (spoken.ts): PCM at
// SPEECH_RATE, which plays from its first bytes.
export async function speakAsMade(text: string, o: VoiceOptions): Promise<ReadableStream<Uint8Array>> {
  let res: Response;
  try {
    res = await request(`/stream?output_format=pcm_${SPEECH_RATE}`, text, o);
  } catch {
    throw unreachable();
  }
  if (res.ok && res.body) return res.body;
  throw await refused(res);
}

// Why ElevenLabs gave no sound, as the interview says it.
async function refused(res: Response): Promise<ModelError> {
  const body = (await res.json().catch(() => null)) as { detail?: { code?: unknown; status?: unknown } } | null;
  const code = String(body?.detail?.code ?? body?.detail?.status ?? "none");
  console.error("interview: the voice answered", res.status, code); // never the text
  if (code === "insufficient_credits" || code === "quota_exceeded") return new ModelError("voice_spent", "The voice is used up for now. The interview goes on in writing.", 503);
  if (res.status === 429 || res.status >= 500) return new ModelError("busy", "The voice is busy. Try again in a moment.", 503);
  if (res.status === 401 || res.status === 402 || res.status === 403 || res.status === 404) return new ModelError("voice_not_configured", "The voice is not set up yet.", 503);
  return new ModelError("voice_failed", "The voice could not say that. Try again.");
}
