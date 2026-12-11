// The fleet manager's voice (11 Dec 2026, the user: a play button after
// every question, spoken by ElevenLabs): one of the fleet manager's
// messages in, an MP3 out. The key stays on the Worker (ELEVENLABS_API_KEY,
// a secret). The model is the half-price conversational one; the voice is
// ELEVENLABS_VOICE_ID, a var, else DEFAULT_VOICE.
import { ModelError } from "./model";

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

export async function speak(text: string, o: VoiceOptions): Promise<ArrayBuffer> {
  const send = o.fetch ?? fetch;
  let res: Response;
  try {
    res = await send(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(o.voiceId ?? DEFAULT_VOICE)}?output_format=${FORMAT}`, {
      method: "POST",
      headers: { "xi-api-key": o.apiKey, "content-type": "application/json" },
      body: JSON.stringify({ text, model_id: VOICE_MODEL, language_code: "en" }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.ok) {
      const audio = await res.arrayBuffer();
      if (audio.byteLength > 0) return audio;
    }
  } catch {
    throw new ModelError("voice_unreachable", "The voice could not be reached. Try again.");
  }
  const body = (await res.json().catch(() => null)) as { detail?: { code?: unknown; status?: unknown } } | null;
  const code = String(body?.detail?.code ?? body?.detail?.status ?? "none");
  console.error("interview: the voice answered", res.status, code); // never the text
  if (code === "insufficient_credits" || code === "quota_exceeded") throw new ModelError("voice_spent", "The voice is used up for now. The interview goes on in writing.", 503);
  if (res.status === 429 || res.status >= 500) throw new ModelError("busy", "The voice is busy. Try again in a moment.", 503);
  if (res.status === 401 || res.status === 402 || res.status === 403 || res.status === 404) throw new ModelError("voice_not_configured", "The voice is not set up yet.", 503);
  throw new ModelError("voice_failed", "The voice could not say that. Try again.");
}
