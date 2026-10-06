# Flight Train: notes for Claude

- Expo SDK 57 app in TypeScript (React Native 0.86). A350 module: Task Sharing (`data/tasksharing.ts`). The flight game (`components/flightgame`: game screen, PFD, pedestal controls) flies the A320 profile from `flightGameStart()`; its headless twin is the `a320-game-approach` scenario in `sim/headless/scenarios.ts`. Its sound: `components/flightgame/sound` (loop mix and Web Audio player), with the callouts and alerts in `sim/aircraft/aural.ts`; sound files in `assets/sound`, made by `scripts/sound`.
- `sim/` is the simulation core: pure TypeScript, no React, runs headless in Node. Flight model in `sim/aircraft` (one `AircraftProfile` per type in `profiles/`; optional systems such as flaps, gear, spoilers and brakes in `systems.ts`; the A350 output must stay bit-for-bit unchanged), environment and navigation in `sim/world`, AP/FD and A/THR in `sim/autoflight` (orders go into the normal law; the crew acts through `Command`s), units in `sim/units.ts`.
- Current project: the A320 EGKK → EGSS simulator training session. The plan and every decision are in `docs/plans/a320-sim-session.md`; update it when a decision changes.
- Source documents (FCOM, FCTM, QRH, OM-A/C, charts, cockpit posters) are large and proprietary:
  - never read a whole PDF; follow `docs/intake/README.md` (split with `npm run intake:*`, then delegate to the `doc-intake` agent);
  - once extracts exist, work from `docs/extracts/`;
  - commit document-derived content only while `msro13/Flight-Train` is private, and never commit `.intake/` or raw files.
- EAS (Expo's build service): never start a build, an update publish or a workflow unless the user asks for it. The `Publish update` workflow is manual-only. Check changes with the tests and the Expo web preview instead.
- Tests: `npm run test:sim` (every simulation test; `test:physics` is just the flight models, A350 and A320; needs `npm install`), `npm run test:intake` (plain Node, needs poppler and ImageMagick). Headless runs: `npm run sim:run -- <scenario>` writes `.sim-out/`.
