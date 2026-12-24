// The command upgrade interview between the app and the server (10 Dec
// 2026, the user: an AI fleet manager interviewing a first officer for
// command, text only, always in English, with feedback after every answer,
// for a generic airline). The server keeps nothing of the interview: the
// app sends the whole transcript with each answer and gets the fleet
// manager's next turn. The app imports these types (components/interview).
export const INTERVIEW_PATH = "/api/interview/turn";
// The coach on a live interview (22 Dec 2026): one answer's feedback, or the
// verdict once it is over (CoachRequest in, CoachResponse out).
export const COACH_PATH = "/api/interview/coach";
// The fleet manager's words spoken (11 Dec 2026): { text } in, an MP3 out.
export const VOICE_PATH = "/api/interview/voice";
// A development build's key, in place of a sign-in (11 Dec 2026, the user:
// to try the interview and its voice in the iOS simulator, signed out).
export const GUEST_HEADER = "x-interview-guest";
// A live turn and its voice in one answer (23 Dec 2026, the user: "expedite
// the agent response"), for a request with `spoken`: frames, each its length
// (four bytes, the highest first) and its bytes. The first is the
// TurnResponse as JSON, the rest the message's sound as it is made (16-bit
// mono PCM at SPEECH_RATE), and an empty one says that all of it came: an
// answer without it was cut short, and the app asks for the voice apart
// (VOICE_PATH). Without a voice to give, the answer is the plain JSON.
export const SPOKEN_TYPE = "application/vnd.runway35.spoken-turn";
export const SPEECH_RATE = 24_000;

export const FOCUSES = ["mixed", "leadership", "technical", "scenarios"] as const;
export type Focus = (typeof FOCUSES)[number];

// Typed, with the coach after every answer; or spoken both ways against the
// clock, the coach at the end (22 Dec 2026, the user: "no time to think much
// about the answers"). Builds before it send none: written.
export const MODES = ["written", "live"] as const;
export type Mode = (typeof MODES)[number];

// What a live interview sends for a question the pilot let pass in silence.
export const NO_ANSWER = "(The candidate said nothing.)";

// How many planned questions: a quick round or the full interview.
export const LENGTHS = { short: 5, full: 10 } as const;
export type Length = keyof typeof LENGTHS;

// The Airbus types the fleet manager can run (the Profile's aircraft; any
// other answer interviews for the A320).
export const INTERVIEW_AIRCRAFT = ["A320", "A330", "A340", "A350", "A380"] as const;
export type InterviewAircraft = (typeof INTERVIEW_AIRCRAFT)[number];

export type InterviewSetup = {
  aircraft: InterviewAircraft;
  focus: Focus;
  length: Length;
  seed: number; // picks the plan's questions: the same seed, the same plan
  name: string | null; // the pilot's username, for the greeting
  mode: Mode;
};

export const RATINGS = ["strong", "good", "fair", "weak"] as const;
export type Rating = (typeof RATINGS)[number];

// The coach's word on one answer, which the fleet manager does not say.
export type Feedback = {
  rating: Rating;
  assessment: string;
  betterAnswer: string; // a model answer, in the first person
  english: string | null; // the worst sentences put right, when the English was off
};

export const VERDICTS = ["recommend", "borderline", "not_yet"] as const;
export type Verdict = (typeof VERDICTS)[number];

// The closing turn's word on the whole interview.
export type Overall = {
  verdict: Verdict;
  summary: string;
  strengths: string[];
  workOn: string[];
};

export type InterviewerTurn = {
  role: "interviewer";
  feedback: Feedback | null; // on the answer just given; none on the opening, nor on a live turn as it comes
  message: string; // what the fleet manager says
  questionNumber: number; // the planned question it asks (a follow-up keeps it)
  finished: boolean;
  overall: Overall | null; // on the closing turn (a live interview's comes from the coach)
};
export type CandidateTurn = { role: "candidate"; text: string };
export type Turn = InterviewerTurn | CandidateTurn;

// `spoken`: a live interview whose app plays the turn as it comes
// (SPOKEN_TYPE), and has already said a word ("Right.") at the answer's end.
export type TurnRequest = { setup: InterviewSetup; turns: Turn[]; spoken?: boolean };
export type TurnResponse = {
  turn: InterviewerTurn;
  questions: number; // the plan's length
  remainingToday: number; // turns left today for this pilot
};

// `feedback`: on the last turn, an answer (null: it was not one). `verdict`:
// on the whole interview, its last turn the fleet manager's closing.
export const COACH_PARTS = ["feedback", "verdict"] as const;
export type CoachPart = (typeof COACH_PARTS)[number];
export type CoachRequest = { setup: InterviewSetup; turns: Turn[]; part: CoachPart };
export type CoachResponse = { feedback: Feedback | null } | { overall: Overall };

// Limits on what the app sends.
export const MAX_ANSWER = 2000; // characters in one answer
export const MAX_TURN_TEXT = 4000; // characters in any text of an interviewer's turn
export const MAX_SPOKEN = 2000; // characters in a message the voice says (the brief asks for 80 words)
// Answers in one interview: each question, a follow-up each, and room to
// ask for a repeat.
export const maxAnswers = (length: Length) => LENGTHS[length] * 2 + 4;
