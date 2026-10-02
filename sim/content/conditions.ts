// Evaluates content conditions against the running simulation.
import type { Comparison, Condition } from "./schema";

export type Value = number | string | boolean;

export interface ConditionContext {
  get(variable: string): Value | undefined; // undefined: unknown or not set
  happened(eventType: string): boolean; // since the step became due
  phase: string;
  elapsedS: number; // since the step became due
}

const compare = (a: Value, op: Comparison, b: Value): boolean => {
  switch (op) {
    case "==":
      return a === b;
    case "!=":
      return a !== b;
    default:
      if (typeof a !== "number" || typeof b !== "number") return false;
      return op === "<" ? a < b : op === "<=" ? a <= b : op === ">" ? a > b : a >= b;
  }
};

export function evaluate(c: Condition, ctx: ConditionContext): boolean {
  if ("var" in c) {
    const v = ctx.get(c.var);
    return v !== undefined && compare(v, c.op, c.value);
  }
  if ("event" in c) return ctx.happened(c.event);
  if ("phase" in c) return ctx.phase === c.phase;
  if ("elapsedS" in c) return ctx.elapsedS >= c.elapsedS;
  if ("all" in c) return c.all.every((x) => evaluate(x, ctx));
  if ("any" in c) return c.any.some((x) => evaluate(x, ctx));
  return !evaluate(c.not, ctx);
}

// Variables a condition reads, for validation against what the sim exposes.
export function variablesOf(c: Condition): string[] {
  if ("var" in c) return [c.var];
  if ("all" in c) return c.all.flatMap(variablesOf);
  if ("any" in c) return c.any.flatMap(variablesOf);
  if ("not" in c) return variablesOf(c.not);
  return [];
}
