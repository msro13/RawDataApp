// The testers' feedback (decided 13 Nov 2026, the user: "very important":
// what to improve, what to add, what to change in the screens, and what
// will help decide what comes next). The questions, and the email they
// make: sent with the iPhone's Mail to the user's address (the user chose
// it), and kept on the device for the database once the server is online.
import { flagLines, type QuestionFlag } from "@/components/tasksharing/flags";

// The app's support address since 7 Dec 2026 (the user's own before).
export const FEEDBACK_EMAIL = "support@flyairbus.app";

export type Option = { id: string; label: string };

// What to improve first (several).
export const AREAS: Option[] = [
  { id: "handling", label: "Flight model & handling" },
  { id: "instruments", label: "PFD & ND" },
  { id: "controls", label: "Sidestick & levers" },
  { id: "setup", label: "Setup" },
  { id: "visuals", label: "Windshield & weather" },
  { id: "sound", label: "Sound & callouts" },
  { id: "procedures", label: "Procedures" },
  { id: "speed", label: "Speed & bugs" },
];

// What to add next (several).
export const FEATURES: Option[] = [
  { id: "night", label: "Night approaches" },
  { id: "airports", label: "Real airports & charts" },
  { id: "full", label: "Full flights, take-off to landing" },
  { id: "failures", label: "Failures & abnormal procedures" },
  { id: "autoflight", label: "Autopilot & FMA practice" },
  { id: "instructor", label: "Instructor feedback on my flight" },
  { id: "crew", label: "Two-crew practice with a colleague" },
  { id: "aircraft", label: "Other Airbus types" },
  { id: "npa", label: "Non-precision approaches (RNP, VOR)" },
  { id: "teams", label: "Crew against crew tournaments" },
];

// How they use the app (one).
export const USAGE: Option[] = [
  { id: "checks", label: "Preparing for sim checks" },
  { id: "recurrent", label: "Staying current" },
  { id: "learning", label: "Learning the Airbus" },
  { id: "fun", label: "For fun" },
];

// Would they recommend it to a colleague (one).
export const RECOMMEND: Option[] = [
  { id: "yes", label: "Yes" },
  { id: "maybe", label: "Maybe" },
  { id: "no", label: "Not yet" },
];

export type Feedback = {
  rating: number | null; // how useful, 1–5
  improve: string[]; // AREAS ids
  features: string[]; // FEATURES ids
  share?: string;
  screens: string; // what they would change in the interface
  usage: string | null; // USAGE id
  recommend: string | null; // RECOMMEND id
  other: string; // bugs, ideas, anything
  contact: boolean; // may we write back about it
};

export const EMPTY_FEEDBACK: Feedback = {
  rating: null,
  improve: [],
  features: [],
  screens: "",
  usage: null,
  recommend: null,
  other: "",
  contact: true,
};

// Whether there is anything to send.
export const hasAnswers = (f: Feedback) =>
  f.rating !== null ||
  f.improve.length > 0 ||
  f.features.length > 0 ||
  !!f.share?.trim() ||
  f.screens.trim() !== "" ||
  f.usage !== null ||
  f.recommend !== null ||
  f.other.trim() !== "";

export type FeedbackContext = {
  username: string;
  seat: string; // "A320 · First Officer"
  appVersion: string;
  platform: string; // "ios 26.1"
  date: Date;
};

const labels = (ids: string[], options: Option[]) =>
  options.filter((o) => ids.includes(o.id)).map((o) => `- ${o.label}`);
const one = (id: string | null, options: Option[]) => options.find((o) => o.id === id)?.label ?? "–";

// The email: a subject that sorts in an inbox, and a plain body a person
// (or a script, later) can read.
// The quiz questions the tester flagged as possibly incorrect
// (components/tasksharing/flags.ts) go with it, when there are any.
export function feedbackEmail(f: Feedback, ctx: FeedbackContext, flags: QuestionFlag[] = []): { subject: string; body: string } {
  const lines: string[] = [];
  const section = (title: string, body: string[]) => {
    lines.push(title.toUpperCase(), ...(body.length ? body : ["–"]), "");
  };
  section("How useful (1-5)", [f.rating === null ? "–" : `${f.rating} / 5`]);
  section("Improve first", labels(f.improve, AREAS));
  section("Add next", labels(f.features, FEATURES));
  if (f.share?.trim()) section("Would share", [f.share.trim()]);
  section("Change in the screens", f.screens.trim() ? [f.screens.trim()] : []);
  section("How I use it", [one(f.usage, USAGE)]);
  section("Would recommend", [one(f.recommend, RECOMMEND)]);
  section("Anything else", f.other.trim() ? [f.other.trim()] : []);
  if (flags.length > 0) section("Quiz questions that may be wrong", flagLines(flags));
  lines.push(
    "--",
    `Tester: ${ctx.username} (${ctx.seat})`,
    `May contact: ${f.contact ? "yes" : "no"}`,
    `App: Runway 35 ${ctx.appVersion}, ${ctx.platform}`,
    `Sent: ${ctx.date.toISOString()}`
  );
  return { subject: `Runway 35 feedback: ${ctx.username} (${ctx.appVersion})`, body: lines.join("\n") };
}

export const mailtoUrl = (to: string, subject: string, body: string) =>
  `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

// What was sent, kept on the device for the database to come.
export type SentFeedback = { at: string; feedback: Feedback; flags?: QuestionFlag[] };

export function parseSent(text: string | null): SentFeedback[] | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text);
    return Array.isArray(o?.sent) ? (o.sent as SentFeedback[]).filter((s) => typeof s?.at === "string" && s.feedback) : null;
  } catch {
    return null;
  }
}
export const serializeSent = (sent: SentFeedback[]) => JSON.stringify({ v: 1, sent: sent.slice(-100) });
