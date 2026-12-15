// Speaking an answer (13 Dec 2026, the user: "reply speaking instead of
// typing"): what the recogniser has heard, put after what was in the field.
// Pure; the recogniser itself is speech.ts, the screen's hook useDictation.ts.
//
// The recogniser (expo-speech-recognition, continuous) sends each utterance
// as it forms (interim) and once more when it ends (final); the next one
// starts afresh. So the words are the finished utterances, then the one
// being said.

export type Heard = { pieces: string[]; interim: string };

export const NOTHING_HEARD: Heard = { pieces: [], interim: "" };

export function hear(h: Heard, transcript: string, isFinal: boolean): Heard {
  const t = transcript.trim();
  if (!isFinal) return { pieces: h.pieces, interim: t };
  // iOS 18 and later can end an utterance twice (the library's early final,
  // then the recogniser's own): the same words are kept once.
  if (!t || h.pieces[h.pieces.length - 1] === t) return { pieces: h.pieces, interim: "" };
  return { pieces: [...h.pieces, t], interim: "" };
}

export function spoken(h: Heard): string {
  return [...h.pieces, h.interim].filter((s) => s.length > 0).join(" ");
}

// The field as it reads while the pilot speaks: what was typed before, then
// the words heard, a space between.
export function withSpoken(before: string, words: string): string {
  if (!words) return before;
  const head = before.replace(/\s+$/, "");
  return head ? `${head} ${words}` : words;
}

// The recogniser's level (about -2 to 10, below 0 not heard) as 0 to 1, for
// the button's ring.
export function levelOf(value: number): number {
  return Math.max(0, Math.min(1, value / 10));
}

// What to tell the pilot when listening stops on an error; null where there
// is nothing to say (stopped, or nothing said).
// `android`: the phone's words (its settings, its offline speech model).
export function dictationProblem(code: string, android = false): string | null {
  switch (code) {
    case "aborted":
    case "no-speech":
    case "speech-timeout":
      return null;
    case "not-allowed":
      return android
        ? "Speaking needs the microphone. Allow it for Runway 35 in Settings, Apps, or type your answer."
        : "Speaking needs the microphone and speech recognition. Turn them on for Runway 35 in Settings, or type your answer.";
    case "language-not-supported":
    case "service-not-allowed":
      if (android)
        return "This phone needs its offline English speech model first. It is downloading now: try again in a minute, or type your answer.";
      return "This iPhone cannot turn English speech into text on the device yet. Turn on Dictation with English in Settings, General, Keyboard, or type your answer.";
    case "audio-capture":
    case "interrupted":
      return "The microphone stopped. Try again.";
    default:
      return "Speaking did not work this time. Try again, or type your answer.";
  }
}

// Words the interview is full of, that the recogniser would otherwise
// mishear.
export const INTERVIEW_WORDS = [
  "Airbus",
  "A320",
  "A330",
  "A350",
  "Boeing",
  "CRM",
  "TEM",
  "SOP",
  "SOPs",
  "QRH",
  "ECAM",
  "FCOM",
  "MEL",
  "captain",
  "first officer",
  "line training",
  "upgrade",
  "go-around",
  "fleet manager",
];
