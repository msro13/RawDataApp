// Structural checks for content built from the extracts. Returns readable
// problems instead of throwing, so a whole file can be reviewed at once.
import { ACTORS, CONTROL_ID, type Checklist, type Command, type Condition, type Procedure } from "./schema";

const COMPARISONS = new Set(["<", "<=", ">", ">=", "==", "!="]);

function checkCondition(c: unknown, where: string, out: string[]): void {
  if (!c || typeof c !== "object") {
    out.push(`${where}: condition must be an object`);
    return;
  }
  const x = c as Record<string, unknown>;
  const keys = Object.keys(x);
  if ("var" in x) {
    if (typeof x.var !== "string" || !x.var) out.push(`${where}: "var" must be a variable path`);
    if (!COMPARISONS.has(x.op as string)) out.push(`${where}: unknown comparison "${String(x.op)}"`);
    if (!["number", "string", "boolean"].includes(typeof x.value)) out.push(`${where}: "value" must be a number, string or boolean`);
  } else if ("all" in x || "any" in x) {
    const list = (x.all ?? x.any) as unknown;
    if (!Array.isArray(list) || list.length === 0) out.push(`${where}: "${keys[0]}" needs a non-empty list`);
    else list.forEach((y, k) => checkCondition(y, `${where}.${keys[0]}[${k}]`, out));
  } else if ("not" in x) {
    checkCondition(x.not, `${where}.not`, out);
  } else if ("event" in x || "phase" in x) {
    const v = x.event ?? x.phase;
    if (typeof v !== "string" || !v) out.push(`${where}: "${keys[0]}" must be a non-empty string`);
  } else if ("elapsedS" in x) {
    if (typeof x.elapsedS !== "number" || x.elapsedS < 0) out.push(`${where}: "elapsedS" must be ≥ 0`);
  } else {
    out.push(`${where}: unknown condition ${JSON.stringify(c)}`);
  }
}

function checkCommand(cmd: Command, where: string, out: string[]): void {
  const id = "set" in cmd ? cmd.set : "press" in cmd ? cmd.press : undefined;
  if (id !== undefined && !CONTROL_ID.test(id)) {
    out.push(`${where}: control id "${id}" is not <PANEL>.<SYSTEM>.<CONTROL> in capitals`);
  }
  if ("mcdu" in cmd && cmd.keys.length === 0) out.push(`${where}: empty MCDU key sequence`);
}

export function validateProcedure(p: Procedure): string[] {
  const out: string[] = [];
  const at = (k: number) => `${p.id} step ${k + 1}`;
  if (!p.ref) out.push(`${p.id}: missing ref`);
  if (p.steps.length === 0) out.push(`${p.id}: no steps`);
  const ids = new Set<string>();
  p.steps.forEach((s, k) => {
    if (ids.has(s.id)) out.push(`${at(k)}: duplicate id "${s.id}"`);
    ids.add(s.id);
    if (!s.ref) out.push(`${at(k)} (${s.item}): missing ref`);
    if (!ACTORS.includes(s.actor)) out.push(`${at(k)}: unknown actor "${s.actor}"`);
    if (!s.item) out.push(`${at(k)}: missing item`);
    if (s.when) checkCondition(s.when, `${at(k)}.when`, out);
    if (s.expect) checkCondition(s.expect, `${at(k)}.expect`, out);
    s.effects?.forEach((c, j) => checkCommand(c, `${at(k)}.effects[${j}]`, out));
    if ((s.kind === "callout" || s.kind === "challenge" || s.kind === "response" || s.kind === "atc") && !s.say) {
      out.push(`${at(k)} (${s.item}): a ${s.kind} needs "say"`);
    }
  });
  return out;
}

export function validateChecklist(c: Checklist): string[] {
  const out: string[] = [];
  if (!c.ref) out.push(`${c.id}: missing ref`);
  if (c.items.length === 0) out.push(`${c.id}: no items`);
  c.items.forEach((item, k) => {
    const where = `${c.id} item ${k + 1}`;
    if (!item.ref) out.push(`${where}: missing ref`);
    if (!item.challenge || !item.response) out.push(`${where}: needs a challenge and a response`);
    for (const a of [item.readBy, item.answeredBy]) {
      if (!ACTORS.includes(a)) out.push(`${where}: unknown actor "${a}"`);
    }
    if (item.sensed) checkCondition(item.sensed as Condition, `${where}.sensed`, out);
  });
  return out;
}
