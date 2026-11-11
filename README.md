# Raw Data Flight

**Airbus A320 / A350 procedures trainer and hand-flying simulator for iOS, Android and the web.**

![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)
![React Native 0.88](https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Platforms](https://img.shields.io/badge/platforms-iOS%20%7C%20Android%20%7C%20Web-lightgrey)
![License: MIT](https://img.shields.io/badge/license-MIT-green)

Raw Data Flight is an Expo app built around a deterministic, headless flight-simulation core. It lets pilots practise raw-data ILS approaches by hand in an A320 with Airbus-style displays and pedestal controls, and drill A350 crew task sharing by flight phase. A full A320 simulator training session (London Gatwick → London Stansted, flown by a virtual crew) is under active development.

> **Training aid only.** Raw Data Flight is not certified, approved or endorsed by Airbus or any authority. Never use it in place of approved documentation, training devices or instruction.

---

## Contents

- [Features](#features)
- [Project status](#project-status)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Builds and releases](#builds-and-releases)
- [Testing and headless runs](#testing-and-headless-runs)
- [Project structure](#project-structure)
- [Source documents](#source-documents)
- [Credits](#credits)
- [License](#license)

---

## Features

### ✈️ Flight Game: hand-fly the A320 ILS

The app opens on the flight game's approach setup.

- **Approach setup.** Choose where to join the localizer (2–20 NM), the intercept angle (0–90°), the side to join from, the tower wind and the turbulence. A navigation display in ARC mode, modelled on the A350 ND, previews the route, the localizer and the vertical profile.
- **Flight model.** A320ceo (CFM56-5B) profile with the Airbus normal law and its protections, engine spool, slats and flaps, gear, speedbrakes, ground spoilers, reversers and autobrake. The start configuration follows the SOP decelerated approach.
- **Wind and turbulence.** Surface wind with a height gradient and veer, gusts and Dryden turbulence. The FPV, track diamond and ground speed follow the motion over the ground.
- **Cockpit displays.** PFD with speed, altitude and heading tapes, VSI, LS scales and an FMA driven by the autoflight; an ECAM strip with slats/flaps, LDG GEAR lights, memos and N1.
- **Pedestal controls.** Thrust levers with detents and reverse, speedbrake lever with ground-spoiler ARM, flaps and gear levers, and a sidestick, all cut from cockpit poster artwork. Levers and stick run on the UI thread for smooth tracking.
- **Go-around.** Thrust levers to TOGA with the flaps out: the flight directors come on in SRS / GA TRK and the A/THR arms.
- **Sound.** Engine loop from a real A320 cabin recording, airflow, buffet, runway and reverse loops, radio-height callouts, RETARD, EGPWS alerts, OVER SPEED and gear warnings.
- **Layouts.** Phone portrait and landscape; dedicated iPad layouts on iOS.

### 👥 Task Sharing (A350)

FCOM crew duties by flight phase, with three modes:

- **Browse** the duties of each phase by CM1/CM2 or PF/PM.
- **Practice** the flows step by step.
- **Quiz** yourself on who does what.

### 🎓 A320 simulator session (in development)

A self-running re-creation of a full-flight-simulator session from cold & dark at EGKK to securing at EGSS, including an RNP APCH, a go-around at the minimum and an ILS with a manual landing. The full plan and every design decision are in [`docs/plans/a320-sim-session.md`](docs/plans/a320-sim-session.md).

---

## Project status

| Area | Status |
|---|---|
| A350 Task Sharing (Browse, Practice, Quiz) | ✅ Shipped |
| A320 flight model (`sim/aircraft/profiles/a320ceo-cfm56.ts`) | ✅ Done, calibrated in tests |
| Autoflight core: AP/FD, A/THR, FMA (`sim/autoflight`) | ✅ Done; FMS modes (NAV, DES, FINAL APP) to come |
| Flight game: setup, PFD, ECAM, pedestal, wind, sound | ✅ Shipped |
| iOS-native look (Liquid Glass, SwiftUI controls) and iPad layouts | ✅ Shipped |
| Document intake and extracts (`docs/extracts/`) | 🟡 In progress |
| A320 session: FMS, crew and ATC agents, systems, 3D view, cockpit panels | 🔜 Planned (milestones M1–M4 in the plan) |

---

## Architecture

```
┌─────────────── App (Expo Router, React Native, react-native-web) ───────────────┐
│  app/flightgame   app/tasksharing   app/session   app/menu                       │
│  components/      PFD · ECAM · ND · pedestal controls · sound · iOS glass UI     │
└───────────────────────── subscribes to the sim store ───────────────────────────┘
┌─────────────── sim/: pure TypeScript, no React, runs headless in Node ───────────┐
│  core/        fixed-step clock, store, event log, history                        │
│  aircraft/    profiles (A320ceo, A350-900), aero, engines, systems, integrator,  │
│               kinematics, speeds, warnings, aural alerts                         │
│  autoflight/  AP/FD, A/THR, flight-control laws, FMA                             │
│  world/       ISA atmosphere, WGS-84 geometry, ILS, wind and turbulence          │
│  content/     session content schemas and validation                             │
│  headless/    scenario runner and CLI                                            │
└──────────────────────────────────────────────────────────────────────────────────┘
```

**Design principles**

- **Deterministic and headless.** The same simulation code runs in the app, in tests and in the CLI. Seeded turbulence makes every run reproducible.
- **One command API.** Autoflight and crew act only through commands (levers, FCU, pushbuttons), so the user can take over later at little cost.
- **Orders through the normal law.** The autopilot sends load-factor and roll-rate orders into the fly-by-wire law, so the protections stay active.
- **Stable A350 output.** The A350 profile must stay bit-for-bit unchanged as the A320 work progresses.

---

## Getting started

### Prerequisites

- Node.js LTS and npm
- For native runs: Xcode (iOS) or Android Studio (Android)
- An [Expo](https://expo.dev) account for EAS builds

### Install and run

```bash
npm install
```

```bash
npm run web
```

```bash
npm run ios
```

```bash
npm run android
```

`npm run ios` and `npm run android` build the **development client** (`APP_VARIANT=development`). It installs as *Raw Data Flight (Dev)* with its own bundle ID (`com.msro13.flighttrain.dev`), so it sits next to the preview build. Expo Go is not supported because the app uses native modules (audio, glass effects, SwiftUI controls).

### Platform files

iOS-only screens are `*.ios.tsx` twins that only the iOS build loads, with Liquid Glass (`components/ios/Glass.tsx`) and SwiftUI controls (`@expo/ui`). Android and the web keep the plain `*.tsx` versions. When a screen with a twin changes, update both. The iPad layouts depend on the window size and apply on iOS only.

---

## Builds and releases

Builds run on [EAS](https://docs.expo.dev/build/introduction/). Profiles are defined in [`eas.json`](eas.json).

| Profile | What it is | Needs Metro |
|---|---|---|
| `development` | Dev client for day-to-day work; internal distribution | Yes |
| `preview` | Standalone build with JS embedded, `preview` update channel | No |
| `simulator` | iOS Simulator build, no Apple account required | No |
| `production` | Store build, auto-incremented, `production` channel | No |

```bash
eas build --profile development --platform ios
```

Installing an internal-distribution build on an iPhone requires a paid Apple Developer account and the device registered with `eas device:create`. Over-the-air updates use [EAS Update](https://docs.expo.dev/eas-update/introduction/); the **Publish update** workflow is manual-only. The app version follows the `appVersion` runtime policy, so bump `version` in `app.json` whenever native code changes.

---

## Testing and headless runs

| Command | What it runs |
|---|---|
| `npm run test:sim` | Every simulation test (aircraft, autoflight, world, core, content, headless) |
| `npm run test:physics` | Flight models only (A350 and A320) |
| `npm run test:intake` | Document intake scripts (requires poppler and ImageMagick) |
| `npm run lint` | ESLint (Expo config) |

Fly a scenario headless and write a trace to `.sim-out/<scenario>/` (`trace.csv` and `events.jsonl`):

```bash
npm run sim:run -- a320-game-approach
```

| Scenario | Description |
|---|---|
| `a350-ils-hands-off` | A350 hands-off ILS demo |
| `a320-game-approach` | Headless twin of the flight game's approach |
| `a320-game-crosswind` | Same approach in 130/15G25 with light turbulence (seed 7) |

---

## Project structure

```
app/                     Expo Router screens
├── flightgame/          approach setup and game
├── tasksharing/         Browse, Practice, Quiz
├── session/             A320 session player (work in progress)
└── menu.tsx             modules menu
components/
├── flightgame/          game screen, PFD, ECAM, ND, pedestal controls, sound
├── tasksharing/         Task Sharing screens (with *.ios.tsx twins)
├── session/             session screen and sim hooks
└── ios/                 Liquid Glass toolkit
data/tasksharing.ts      A350 crew duties by phase
sim/                     simulation core (see Architecture)
assets/                  fonts (B612 Mono), pedestal artwork, sounds, images
scripts/
├── intake/              PDF split, render and tile tools for source documents
├── poster/              rebuilds pedestal artwork from the cockpit poster
└── sound/               voice, engine-loop and synthesised sound generators
docs/
├── plans/               A320 session plan and decision log
├── extracts/            referenced extracts from the source documents
├── guide/               printable session guides (FO session, LPC)
└── intake/              document intake workflow
```

---

## Source documents

Procedures, limits and callouts come from FCOM, FCTM, QRH, OM-A/C, charts and cockpit posters. These documents are proprietary:

- Raw files are never committed. They live in a separate private repository and are processed in `.intake/`, which is ignored.
- Large PDFs are split with the `npm run intake:*` scripts, then read section by section into compact, referenced extracts under `docs/extracts/`. See [`docs/intake/README.md`](docs/intake/README.md).
- Document-derived content is committed only while this repository is private.

---

## Credits

- **[B612 Mono](https://github.com/polarsys/b612)**, the open cockpit display font designed for Airbus, under the SIL Open Font License.
- **Voices** generated with [Piper](https://github.com/OHF-Voice/piper1-gpl) and a LibriTTS voice, licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Full sound credits in [`assets/sound/CREDITS.md`](assets/sound/CREDITS.md).
- A320 fly-by-wire and CFM56 reference data informed by the open-source [FlyByWire A32NX](https://github.com/flybywiresim/aircraft) project.

Airbus, A320 and A350 are trademarks of Airbus. This project is not affiliated with Airbus.

---

## License

[MIT](LICENSE) © 2026 msro13
