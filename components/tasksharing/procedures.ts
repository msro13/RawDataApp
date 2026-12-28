// The user's own Task Sharing procedures: the Airbus default
// (data/tasksharing.ts) with the airline's changes on top. Every airline
// adapts the task sharing to its operation, so the user can change who
// does an action (CM1, CM2 or both; PF, PM or both), delete actions, add
// their own after any action or at the start of a section, and delete a
// whole phase (an airline without the after-takeoff/climb checklist, say).
// The changes are kept apart from the default as `Overrides`, so the
// default can be restored item by item, phase by phase or entirely, and a
// new version of the default picks the changes up by item ID. Pure
// functions, tested in components/__tests__/tasksharing.test.ts; the store
// and hooks are in stores.ts.
import type { CrewRole, FlightPhase, TaskItem } from "@/data/tasksharing";

// Date of the source noted in data/tasksharing.ts, shared by both lists.
export const PRACTICE_NOTE = "A350 · December 2023 baseline. Check your operator’s current procedures before practising. Local edits apply to practice and quizzes.";

export type AddedItem = {
  id: string;
  sectionId: string;
  after: string | null; // the default item it follows; null at the section's start
  action: string;
  value: string;
  role: CrewRole;
  condition?: string;
};

export type Overrides = {
  v: 1;
  roles: Record<string, CrewRole>; // item ID → the airline's role, where it differs
  deletedItems: string[];
  deletedPhases: string[];
  added: AddedItem[];
};

export const EMPTY_OVERRIDES: Overrides = { v: 1, roles: {}, deletedItems: [], deletedPhases: [], added: [] };

const ROLES: CrewRole[] = ["CM1", "CM2", "PF", "PM", "BOTH"];
const isRole = (v: unknown): v is CrewRole => typeof v === "string" && (ROLES as string[]).includes(v);
const str = (v: unknown, max = 200) => (typeof v === "string" ? v.slice(0, max) : "");

// Saved text to overrides, dropping anything malformed; null if unusable.
export function parseOverrides(text: string | null): Overrides | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text);
    if (!o || o.v !== 1) return null;
    const roles: Record<string, CrewRole> = {};
    for (const [id, role] of Object.entries(o.roles ?? {})) if (isRole(role)) roles[id] = role;
    const strings = (a: unknown) => (Array.isArray(a) ? a.filter((x): x is string => typeof x === "string") : []);
    const added: AddedItem[] = [];
    for (const a of Array.isArray(o.added) ? o.added : []) {
      if (!a || typeof a.id !== "string" || typeof a.sectionId !== "string" || !isRole(a.role)) continue;
      const action = str(a.action).trim();
      if (!action) continue;
      added.push({
        id: a.id,
        sectionId: a.sectionId,
        after: typeof a.after === "string" ? a.after : null,
        action,
        value: str(a.value).trim(),
        role: a.role,
        ...(str(a.condition).trim() ? { condition: str(a.condition).trim() } : {}),
      });
    }
    return { v: 1, roles, deletedItems: strings(o.deletedItems), deletedPhases: strings(o.deletedPhases), added };
  } catch {
    return null;
  }
}

export const isDefault = (o: Overrides) =>
  Object.keys(o.roles).length === 0 && o.deletedItems.length === 0 && o.deletedPhases.length === 0 && o.added.length === 0;

// How many changes the overrides hold, in all or within one phase.
export function changeCount(o: Overrides, phase?: FlightPhase): number {
  if (!phase) return Object.keys(o.roles).length + o.deletedItems.length + o.deletedPhases.length + o.added.length;
  const ids = new Set(phase.sections.flatMap((s) => s.items.map((i) => i.id)));
  const sections = new Set(phase.sections.map((s) => s.id));
  return (
    Object.keys(o.roles).filter((id) => ids.has(id)).length +
    o.deletedItems.filter((id) => ids.has(id)).length +
    (o.deletedPhases.includes(phase.id) ? 1 : 0) +
    o.added.filter((a) => sections.has(a.sectionId)).length
  );
}

const toItem = (a: AddedItem): TaskItem => ({
  id: a.id,
  action: a.action,
  value: a.value,
  role: a.role,
  ...(a.condition ? { condition: a.condition } : {}),
  custom: "added",
});

// The default phases with the overrides applied. `phases` are the ones
// in use; `deleted` the phases the user removed (restorable). With
// `showDeleted`, deleted items stay in place marked `deleted` (the editor
// shows them struck through); otherwise they are left out.
export function applyOverrides(
  base: FlightPhase[],
  o: Overrides,
  showDeleted = false
): { phases: FlightPhase[]; deleted: FlightPhase[] } {
  const deletedItem = new Set(o.deletedItems);
  const phases: FlightPhase[] = [];
  const deleted: FlightPhase[] = [];
  for (const ph of base) {
    const sections = ph.sections.map((s) => {
      const addedAfter = (after: string | null) =>
        o.added.filter((a) => a.sectionId === s.id && a.after === after).map(toItem);
      const items: TaskItem[] = [...addedAfter(null)];
      for (const it of s.items) {
        if (deletedItem.has(it.id)) {
          if (showDeleted) items.push({ ...it, deleted: true });
        } else {
          const role = o.roles[it.id];
          items.push(role && role !== it.role ? { ...it, role, custom: "role" } : it);
        }
        items.push(...addedAfter(it.id));
      }
      return { ...s, items };
    });
    (o.deletedPhases.includes(ph.id) ? deleted : phases).push({ ...ph, sections });
  }
  return { phases, deleted };
}

// The quiz's questions: every item with one role (not both), with its
// phase and section.
export function quizItems(phases: FlightPhase[]) {
  const out: (TaskItem & { phaseId: string; phaseName: string; sectionTitle: string; roleLabeling: "CM1_CM2" | "PF_PM" })[] = [];
  for (const phase of phases) {
    for (const section of phase.sections) {
      for (const item of section.items) {
        if (item.role !== "BOTH" && !item.deleted) {
          out.push({ ...item, phaseId: phase.id, phaseName: phase.name, sectionTitle: section.title, roleLabeling: section.roleLabeling });
        }
      }
    }
  }
  return out;
}

// Who does an item in the Airbus default (undefined for the user's own).
export function defaultRoleOf(base: FlightPhase[], itemId: string): CrewRole | undefined {
  for (const phase of base) for (const section of phase.sections) for (const item of section.items) if (item.id === itemId) return item.role;
  return undefined;
}

// The roles an item in a section can take, in the order the editor shows.
export const roleOptions = (labeling: "CM1_CM2" | "PF_PM"): CrewRole[] =>
  labeling === "CM1_CM2" ? ["CM1", "BOTH", "CM2"] : ["PF", "BOTH", "PM"];

// ── Changes: each returns new overrides. ──

// Who does a default item; back to the default removes the change.
export function withRole(o: Overrides, item: TaskItem, defaultRole: CrewRole, role: CrewRole): Overrides {
  if (item.custom === "added") {
    return { ...o, added: o.added.map((a) => (a.id === item.id ? { ...a, role } : a)) };
  }
  const roles = { ...o.roles };
  if (role === defaultRole) delete roles[item.id];
  else roles[item.id] = role;
  return { ...o, roles };
}

// Deletes an item: a default one is marked deleted (restorable), an added
// one is dropped.
export function withItemDeleted(o: Overrides, item: TaskItem): Overrides {
  if (item.custom === "added") return { ...o, added: o.added.filter((a) => a.id !== item.id) };
  if (o.deletedItems.includes(item.id)) return o;
  return { ...o, deletedItems: [...o.deletedItems, item.id] };
}

export function withItemRestored(o: Overrides, itemId: string): Overrides {
  return { ...o, deletedItems: o.deletedItems.filter((id) => id !== itemId) };
}

export function withAdded(o: Overrides, item: Omit<AddedItem, "id">): Overrides {
  const id = `u-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
  return { ...o, added: [...o.added, { ...item, id }] };
}

export function withPhaseDeleted(o: Overrides, phaseId: string): Overrides {
  if (o.deletedPhases.includes(phaseId)) return o;
  return { ...o, deletedPhases: [...o.deletedPhases, phaseId] };
}

export function withPhaseRestored(o: Overrides, phaseId: string): Overrides {
  return { ...o, deletedPhases: o.deletedPhases.filter((id) => id !== phaseId) };
}

// A phase back to the default: its roles, deletions and additions dropped.
export function withPhaseReset(o: Overrides, phase: FlightPhase): Overrides {
  const ids = new Set(phase.sections.flatMap((s) => s.items.map((i) => i.id)));
  const sections = new Set(phase.sections.map((s) => s.id));
  const roles = Object.fromEntries(Object.entries(o.roles).filter(([id]) => !ids.has(id)));
  return {
    v: 1,
    roles,
    deletedItems: o.deletedItems.filter((id) => !ids.has(id)),
    deletedPhases: o.deletedPhases.filter((id) => id !== phase.id),
    added: o.added.filter((a) => !sections.has(a.sectionId)),
  };
}
