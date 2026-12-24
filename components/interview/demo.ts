// A scripted interview for development builds (`demo=1` on the interview's
// address, where __DEV__): the screens without the server or a sign-in,
// for the web preview. The same fleet manager's turns whatever is typed.
import type { Feedback, InterviewEntry, InterviewerTurn, Overall, TurnReply } from "./interview";

const SCRIPT: Omit<InterviewerTurn, "role">[] = [
  {
    feedback: null,
    message: "Good morning, and thank you for coming in. I'm Captain Alex Morgan, fleet manager. Take a seat and relax. Let's start simply: tell me why you are here today.",
    questionNumber: 1,
    finished: false,
    overall: null,
  },
  {
    feedback: {
      rating: "fair",
      assessment:
        "You said you want to be a captain, which panels hear as ambition for the stripes. They want to hear that you are ready to start command training, and why: your experience, what you have learnt, what you bring.",
      betterAnswer:
        "I'm here because I believe I'm ready to start command training. In six years on the A320 I've flown with many captains, handled a fair share of abnormal days, and I've been a line training first officer for two years. I'd like to bring that experience to the left seat and lead my own crews.",
      english: "\"I am wanting to be captain since long time\" → \"I have wanted to become a captain for a long time.\"",
    },
    message: "Thank you. Let's talk about operations. Explain the components of the fuel plan, as your OM-A defines them.",
    questionNumber: 2,
    finished: false,
    overall: null,
  },
  {
    feedback: {
      rating: "good",
      assessment: "All the components were there, in order. You missed the final reserve's definition (30 minutes holding at 1,500 ft above the aerodrome, ISA), which a panel expects you to give without being asked.",
      betterAnswer:
        "The fuel plan has taxi, trip, contingency, destination alternate and final reserve, which is 30 minutes of holding at 1,500 ft above the aerodrome in ISA. On top come additional fuel where the plan needs it, and extra or discretionary fuel at the commander's decision, for weather, delays or ATC.",
      english: null,
    },
    message: "Good. Now a scenario. In the briefing room you smell alcohol on your first officer. What do you do?",
    questionNumber: 3,
    finished: false,
    overall: null,
  },
  {
    feedback: {
      rating: "strong",
      assessment: "Clear and safety-first: you removed them from duty discreetly, called crew control for a replacement and looked after their welfare. Mentioning the company's support programme was a strong touch.",
      betterAnswer:
        "Safety first: I would speak to them privately straight away, and if I had any doubt I would remove them from duty. I'd call crew control for a replacement and accept the delay, report it as the OM-A requires, and treat them with respect: there may be a problem behind it, and the company has a support programme.",
      english: null,
    },
    message: "Thank you, that's all from me. You'll hear from us within the week. Do you have any questions for us? No? Then thank you for your time.",
    questionNumber: 3,
    finished: true,
    overall: {
      verdict: "borderline",
      summary: "Strong judgement in the scenario and solid knowledge, but the opening sounded like ambition rather than readiness. Prepare your first answer until it is crisp.",
      strengths: ["Safety-first decisions", "Structured operational answers"],
      workOn: ["Your opening: readiness, not ambition", "Give definitions without being asked"],
    },
  },
];

export async function demoTurn(entry: InterviewEntry): Promise<TurnReply> {
  await new Promise((r) => setTimeout(r, 900));
  const asked = entry.turns.filter((t) => t.role === "interviewer").length;
  const turn = SCRIPT[Math.min(asked, SCRIPT.length - 1)];
  // Live, the coach comes apart.
  const coach = entry.setup.mode === "live" ? { feedback: null, overall: null } : {};
  return { turn: { role: "interviewer", ...turn, ...coach }, questions: 3, remainingToday: 77 };
}

export async function demoFeedback(entry: InterviewEntry, answer: number): Promise<Feedback | null> {
  await new Promise((r) => setTimeout(r, 2500));
  const asked = entry.turns.slice(0, answer).filter((t) => t.role === "interviewer").length;
  return SCRIPT[Math.min(asked, SCRIPT.length - 1)].feedback;
}
export async function demoVerdict(): Promise<Overall> {
  await new Promise((r) => setTimeout(r, 2500));
  return SCRIPT[SCRIPT.length - 1].overall!;
}
