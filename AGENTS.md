# Notes for Codex and other agents

This repository is worked on alternately by Codex and Claude Code. Both read the same two files before starting:

1. **`PROJECT_STATE.md`**: what is on `main` now, the latest merges, what is verified and what is open. Update it in the same PR when your change alters what it says.
2. **`CLAUDE.md`**: the project's standing rules and the user's dated decisions. The rules apply to every agent, despite the file's name. Some of its feature descriptions are behind `main`; `PROJECT_STATE.md` lists which ones.

Ignore `WARP.md`: it describes an unrelated project.

Rules that most often matter:

- Never start an EAS build, update publish, workflow or TestFlight submission unless the user asks.
- Never read a whole source PDF (FCOM, FCTM, QRH…); follow `docs/intake/README.md`. Never commit `.intake/` or raw files.
- `sim/` is pure TypeScript. The A350 profile's output must stay bit-for-bit unchanged.
- Reanimated worklets call only worklets (`npm run test:app` checks it).
- When a screen with an `*.ios.tsx` twin changes, update both.
- Before pushing: `npx tsc --noEmit`, `npm run lint`, `npm run test:sim`, `npm run test:app`, `npm run test:server`.
- Ask before reverting a feature the user chose, and say so in the PR body.
- Record decisions, with their date, in `docs/plans/a320-sim-session.md`.
