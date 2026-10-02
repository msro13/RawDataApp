// npm run sim:run -- [scenario] [--out .sim-out] [--sample 0.5]
// Flies a scenario headless and writes <out>/<scenario>/trace.csv and
// events.jsonl.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

import { runScenario, traceToCsv } from "./runner";
import { SCENARIOS } from "./scenarios";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: "string", default: ".sim-out" },
    sample: { type: "string", default: "0.5" },
  },
});

const id = positionals[0] ?? Object.keys(SCENARIOS)[0];
const scenario = SCENARIOS[id];
if (!scenario) {
  console.error(`Unknown scenario "${id}". Known: ${Object.keys(SCENARIOS).join(", ")}`);
  process.exit(1);
}

const started = Date.now();
const result = runScenario(scenario, { sampleEveryS: Number(values.sample) });
const dir = join(values.out, id);
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, "trace.csv"), traceToCsv(result.trace));
writeFileSync(join(dir, "events.jsonl"), result.events.map((e) => JSON.stringify(e)).join("\n") + "\n");

console.log(`${scenario.title}`);
console.log(`${scenario.durationS} s simulated in ${Date.now() - started} ms; ${result.trace.length} trace rows → ${dir}`);
for (const e of result.events) {
  console.log(`  ${e.t.toFixed(1).padStart(7)} s  ${e.type}${e.data ? " " + JSON.stringify(e.data) : ""}`);
}
