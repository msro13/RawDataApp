// The fleet manager's voice: Claude Sonnet 5.5 (the user's choice of 10 Dec
// 2026) through Anthropic's SDK, with the API key kept only on the Worker
// (ANTHROPIC_API_KEY, a secret). Each turn is one request: the brief
// (cached across interviews), the conversation (cached as it grows), and a
// turn in the shape of TURN_SCHEMA. Adaptive thinking at low effort: a chat
// that waits on each reply, where the model thinks only when an answer
// needs it. Thinking is not kept: each turn stands on the conversation. The
// live interview's turns and its coach (22 Dec 2026) are the same request
// with a brief and a shape of their own (Task, prompt.ts).
import Anthropic from "@anthropic-ai/sdk";

import { WRITTEN, type PromptMessage, type Task } from "./prompt";

export const INTERVIEW_MODEL = "claude-sonnet-5-5";
const MAX_TOKENS = 4000; // a turn is a few hundred; thinking counts too

export class ModelError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status = 502
  ) {
    super(message);
  }
}

export type ModelUsage = { input: number; output: number };
export type ModelReply = { output: unknown; usage: ModelUsage };

export type ModelOptions = {
  apiKey: string;
  fetch?: typeof fetch; // the tests'
  task?: Task; // default: the written interview's turn
  user?: string; // our account's ID (random), for Anthropic's abuse checks
  // The answer's JSON as it is written, from its start each time: asked for,
  // the request streams.
  onText?: (soFar: string) => void;
};

export async function askInterviewer(messages: PromptMessage[], o: ModelOptions): Promise<ModelReply> {
  const client = new Anthropic({ apiKey: o.apiKey, fetch: o.fetch, maxRetries: 1, timeout: 90_000 });
  const task = o.task ?? WRITTEN;
  const { onText } = o;
  const request = {
    model: INTERVIEW_MODEL,
    max_tokens: MAX_TOKENS,
    // A decline the fallback can rescue goes to the previous Sonnet.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    thinking: { type: "adaptive" },
    output_config: { effort: "low", format: { type: "json_schema", schema: task.schema } },
    system: [{ type: "text", text: task.system, cache_control: { type: "ephemeral" } }],
    cache_control: { type: "ephemeral" }, // the conversation so far, for the next turn
    messages,
    ...(o.user ? { metadata: { user_id: o.user } } : {}),
  } satisfies Anthropic.Beta.MessageCreateParamsNonStreaming;
  let response: Anthropic.Beta.BetaMessage;
  try {
    response = onText
      ? await client.beta.messages
          .stream(request)
          .on("text", (_, soFar) => onText(soFar))
          .finalMessage()
      : await client.beta.messages.create(request);
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError || e instanceof Anthropic.InternalServerError) {
      throw new ModelError("busy", "The interviewer is busy. Try again in a moment.", 503);
    }
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
      console.error("interview: the API key was refused");
      throw new ModelError("not_configured", "The interviewer is not set up yet.", 503);
    }
    if (e instanceof Anthropic.APIConnectionError) throw new ModelError("model_unreachable", "The interviewer could not be reached. Try again.");
    if (e instanceof Anthropic.APIError) {
      console.error("interview: the model answered", e.status, e.message);
      throw new ModelError("model_failed", "The interviewer could not answer. Try again.");
    }
    throw e;
  }
  const usage = {
    input: (response.usage.input_tokens ?? 0) + (response.usage.cache_read_input_tokens ?? 0) + (response.usage.cache_creation_input_tokens ?? 0),
    output: response.usage.output_tokens ?? 0,
  };
  if (response.stop_reason === "refusal") throw new ModelError("declined", "The interviewer would not answer that. Try saying it another way.");
  if (response.stop_reason === "max_tokens") throw new ModelError("model_failed", "The interviewer's answer was cut short. Try again.");
  const text = response.content.find((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")?.text;
  if (!text) throw new ModelError("model_failed", "The interviewer gave no answer. Try again.");
  try {
    return { output: JSON.parse(text), usage };
  } catch {
    throw new ModelError("model_failed", "The interviewer's answer did not read. Try again.");
  }
}
