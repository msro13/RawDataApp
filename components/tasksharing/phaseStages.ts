// The Task Sharing phase list, shared by PhaseListScreen.tsx and its iOS
// twin: the phases grouped by stage of flight, each with its duties split
// between the two pilots.
import { flightPhases, getPhaseStats, type FlightPhase } from "@/data/tasksharing";

// Each stage runs from the phase named here to the next stage, in the data's
// order, so a phase added to the data joins the stage it falls in.
const STAGES = [
  { title: "Preflight", from: "safety-exterior-inspection" },
  { title: "Start and taxi", from: "engine-start" },
  { title: "Takeoff and climb", from: "takeoff" },
  { title: "Cruise and descent", from: "cruise" },
  { title: "Approach and landing", from: "approach" },
  { title: "After landing", from: "after-landing" },
];

// The CM1 or PF column of the duty tables, the CM2 or PM column, and both.
export type Side = "left" | "right" | "both";

export type PhaseSummary = {
  phase: FlightPhase;
  total: number;
  roles: { side: Side; label: string; count: number }[];
  accessibilityLabel: string; // e.g. "Takeoff, 29 items: PF 17, PM 12"
};

export type Stage = { title: string; phases: PhaseSummary[] };

function summarise(phase: FlightPhase): PhaseSummary {
  const stats = getPhaseStats(phase);
  const cm = phase.sections[0]?.roleLabeling === "CM1_CM2";
  const roles: PhaseSummary["roles"] = [
    { side: "left", label: cm ? "CM1" : "PF", count: stats.cm1OrPf },
    { side: "right", label: cm ? "CM2" : "PM", count: stats.cm2OrPm },
    { side: "both", label: "Both", count: stats.both },
  ];
  const counts = roles
    .filter((s) => s.count > 0)
    .map((s) => `${s.label} ${s.count}`)
    .join(", ");
  return {
    phase,
    total: stats.total,
    roles,
    accessibilityLabel: `${phase.name}, ${stats.total} items: ${counts}`,
  };
}

function group(phases: FlightPhase[]): Stage[] {
  const stages: Stage[] = [];
  for (const phase of phases) {
    const start = STAGES.find((s) => s.from === phase.id);
    if (start || stages.length === 0) {
      stages.push({ title: start?.title ?? STAGES[0].title, phases: [] });
    }
    stages[stages.length - 1].phases.push(summarise(phase));
  }
  return stages;
}

export const phaseStages = group(flightPhases);

export const totalItems = phaseStages.reduce(
  (n, stage) => n + stage.phases.reduce((m, p) => m + p.total, 0),
  0
);
