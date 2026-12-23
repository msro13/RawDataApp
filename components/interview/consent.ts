// The pilot's permission for the interview to use outside AI (13 Dec 2026,
// App Store guideline 5.1.2(i): explicit permission before personal data
// goes to a third-party AI). Two choices, each asked before anything is
// sent and each withdrawn in Profile:
// - the interview itself: the answers, the setup and the username go
//   through our server to Anthropic (Claude) for every reply;
// - the voice: a fleet manager's message goes to ElevenLabs when Listen is
//   tapped, and each of them in a live interview (22 Dec 2026); the pilot's
//   answers never do.
// A new VERSION asks again (what is shared changed). Pure, tested in
// components/__tests__/interview.test.ts; kept by consentStore.ts.

export const CONSENT_VERSION = 1;

export type AiConsent = {
  version: number;
  interview: string | null; // when the pilot agreed (ISO), null if not or withdrawn
  voice: string | null; // when the pilot allowed the voice (ISO), null if not
};

export const NO_CONSENT: AiConsent = { version: CONSENT_VERSION, interview: null, voice: null };

const isoOrNull = (v: unknown): string | null => (typeof v === "string" && !Number.isNaN(Date.parse(v)) ? v : null);

// What the saved file reads as; an older version's permission is no
// permission.
export function parseConsent(text: string | null): AiConsent | null {
  if (!text) return null;
  try {
    const raw = JSON.parse(text) as Record<string, unknown> | null;
    if (!raw || typeof raw !== "object" || raw.version !== CONSENT_VERSION) return null;
    return { version: CONSENT_VERSION, interview: isoOrNull(raw.interview), voice: isoOrNull(raw.voice) };
  } catch {
    return null;
  }
}

export const interviewAllowed = (c: AiConsent | null | undefined) => !!c && c.version === CONSENT_VERSION && c.interview !== null;
export const voiceAllowed = (c: AiConsent | null | undefined) => !!c && c.version === CONSENT_VERSION && c.voice !== null;

export const withInterview = (c: AiConsent, allowed: boolean, now: Date = new Date()): AiConsent => ({
  ...c,
  version: CONSENT_VERSION,
  interview: allowed ? now.toISOString() : null,
});
export const withVoice = (c: AiConsent, allowed: boolean, now: Date = new Date()): AiConsent => ({
  ...c,
  version: CONSENT_VERSION,
  voice: allowed ? now.toISOString() : null,
});

// The words, shared by the consent screen, the voice's question and
// Profile, so that what the pilot agrees to is said the same way
// everywhere.
export const AI_PROVIDERS = {
  interview: { name: "Anthropic", product: "Claude", policy: "https://www.anthropic.com/legal/privacy" },
  voice: { name: "ElevenLabs", product: "ElevenLabs", policy: "https://elevenlabs.io/privacy-policy" },
} as const;

export const CONSENT_COPY = {
  title: "Before your interview",
  lead: "The fleet manager and the coach are written by an outside AI. To run the interview, the app needs your permission to share your answers with it.",
  shared: [
    "Every answer you type, or speak (as text), and the interview so far",
    "The focus, length and aircraft you chose",
    "Your username, so the fleet manager can greet you",
    "A random account number from our server, so Anthropic can detect misuse",
  ],
  notShared: "Your name, email, photo, landings and anything else in the app are not shared.",
  where:
    "These go through our server to Anthropic, whose AI, Claude, writes each reply. Our server keeps only how many turns you used each day; the interviews themselves are kept on this device.",
  voiceTitle: "Read the fleet manager's messages aloud",
  voiceDetail:
    "When you tap Listen, that message goes to ElevenLabs, which makes the voice with AI; in a live interview, every one of their messages does. Your own answers and your voice are never sent to ElevenLabs.",
  revoke: "You can change either choice at any time in Profile's Settings.",
  agree: "Agree and continue",
  decline: "Not now",
  voiceAskTitle: "Hear the fleet manager?",
  voiceAskMessage:
    "To read the fleet manager's messages aloud, the app sends their text to ElevenLabs, which makes the voice with AI. Your answers and your voice are never sent. You can turn this off in Profile's Settings.",
  voiceAskAllow: "Allow",
  // Beside the voice's question, for a live interview.
  voiceLive: "Without the voice, a live interview shows the questions in writing.",
} as const;
