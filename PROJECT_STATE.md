# Runway 35: current state of the project

**Snapshot of `main` at `8993026` (merge of #169), 21 Dec 2026, plus PR #170, which brings back the native replay controls and the saved replay library (section 4).**
This file is the shared hand-off between Claude Code and Codex. Read it before starting work. When you merge something that changes what is written here, update this file in the same PR.

- `CLAUDE.md` holds the project's standing rules and the long history of the user's decisions. It is still authoritative for the rules (EAS, source documents, worklets, tests). **Some of its feature descriptions are out of date since #169; see [Where CLAUDE.md is now wrong](#where-claudemd-is-now-wrong).**
- `docs/plans/a320-sim-session.md` is the plan and decision log. It has no rows yet for the 3D cockpit, the A350 deck, the replay library or the build 82 restore.
- `WARP.md` describes an unrelated "Expo UI Playground" (Expo SDK 54). **Ignore it.**

---

## 1. What the app is

**Runway 35** (App Store name; bundle ID `com.msro13.flighttrain`, Expo slug `runway35`, owner `final-approach`). It's an Expo SDK 58 / React Native 0.88 / TypeScript app for airline pilots. Version `3.2` in `app.json`.

| Area | Where | Notes |
|---|---|---|
| Flight game (landing Challenge, Career, Daily, customised approach, memory-item drills) | `app/flightgame`, `components/flightgame`, `sim/` | The core of the app. A320 flight model for every flight, whichever aircraft is chosen. |
| Simulation core | `sim/` | Pure TypeScript, no React, runs headless (`npm run sim:run -- <scenario>`). The A350 profile's output must stay bit-for-bit unchanged. |
| Windshield | iOS: Unity (`unity/Windshield`, via `@dolami-inc/react-native-expo-unity`). Elsewhere: Three.js WebGPU/WebGL 2 in a DOM component (`components/flightgame/outside/three`) | Unity framework fetched with `npm run unity:fetch` before an iOS build. |
| Replay | `components/flightgame/replay`, `outside/three/Replay3D.ts`, `sim/game/replay.ts` | See [section 4](#4-the-landing-replay-as-it-is-now). |
| 3D cockpit | `components/flightgame/cockpit` | See [section 3](#3-the-3d-cockpit-a320-and-a350). |
| Home, tabs (Home, Train, Ranking, Profile), onboarding | `app/(tabs)`, `components/home`, `components/tester` | Home now has a rotating aircraft carousel (#169). |
| Ranking, Daily board, community and crews, accounts | `server/` (Cloudflare Worker `raw-data-api`, D1), `components/ranking`, `components/community`, `components/account` | Clerk sign-in, iOS only. |
| Command upgrade interview | `server/interview`, `components/interview`, `app/interview` | Claude Sonnet via the Worker; ElevenLabs voice; consent required. |
| Task Sharing / Procedures, A320 Systems Quiz, memory-item flashcards | `data/`, `components/tasksharing`, `components/systemsquiz`, `components/flashcards` | |

---

## 2. Recent history (15 to 20 Dec 2026)

Agents alternate on this repo. Branches are `claude/*` (Claude Code) and `codex/*` (Codex); the user also commits directly.

| PR | Merged | Branch | What it did |
|---|---|---|---|
| #160 | 17 Dec | `rain` | Rain, wipers, time of day in Setup's Conditions step. |
| #161 | 17 Dec | `ci/testflight-unity-build` | Manual `testflight.yml` workflow (main only): Unity-backed EAS build and submit. |
| #163 | 18 Dec | `codex/cockpit-native-replay` | First 3D cockpit (paused inspection). Native replay controls: SwiftUI/Compose, scrubbing, pause, jump to touchdown, 40% slow motion near contact. |
| #164 | 20 Dec | `claude/project-thread-udyajd` | 3D cockpit became live: flight continues, one-finger look, pinch zoom, double-tap recentre; thrust lever and stick over its foot. |
| #165 | 20 Dec | `claude/project-thread-h6242c` | Tidy-up: removed the hard-coded "Sander" ranking flag, stray files; CLAUDE.md updated. |
| #166 | 20 Dec | `codex/challenge-friends-replays` | Guest challenges, saved replay library (`app/replays.tsx`), crew sharing; server `replays` table; ExpoUnity header search path fix for iOS builds. |
| #167 | 20 Dec | `claude/gracious-planck-oxhq9e` | Expo project moved to the `final-approach` organization (same project ID). |
| #168 | 20 Dec | `codex/a350-live-deck` | **A350 3D cockpit**: the detailed A350 deck in the live 3D view, live PFD/ND projected onto both panels, five camera stations. |
| **#169** | **20 Dec (latest)** | `codex/build82-a350` | **"Restore build 82"**: rolls the client back to the iOS 3.2 (82) experience, keeping #168's A350 deck. Details below. |

### What #169 changed (the latest merge)

PR #169 rebuilt the iOS 3.2 (82) client from the 17 Dec TestFlight source and archive artwork. Build 82's own source commit was never recorded. The PR states that exact parity still needs a device comparison.

**Added or restored**
- **Home aircraft carousel** (`components/home/AircraftSelector.tsx`, `AircraftCanvas.tsx`): a rotating Lufthansa A320 / Delta A350 above the sheet. Swipe or arrows; static `.webp` stills as fallback. It replaced the compact A321/A350 switch on the greeting line.
- **Aircraft choice is now `A320 | A350`** (`components/aircraft/choice.ts`), default `A320`. A stored `"A321"` is read as `"A320"`.
- **A320 3D deck** (`cockpit/A320Deck.tsx`, `A320Canvas.tsx`, `deckLayout.ts`, `a320.data.json`). See section 3.
- **The game opens in the 3D deck**: `looking` now starts `true` in `FlightGameScreen.tsx`. **Panel** (A320) or **2D** (A350) goes to the flat panel; **3D** comes back. If the A320 deck fails, it falls back to the panel and the button reads **Retry 3D**.
- **First-landing coach** replaces "How to land": `landing/lesson.ts` (pure state machine, tested in `landingLesson.test.ts`) and `landing/LandingCoach.tsx`. It runs only on the first unranked training landing with a flare cue. It pauses the sim while it waits for the pilot (`waiting`) and highlights the stick and thrust lever (new `highlight` props on `Sidestick` and `ThrustLever`). On the first landing's report, **Replay** is the primary action and **Next level** is hidden.
- **Onboarding**: "Your first landing / Start landing" over the night photo. This replaces "Can you grease an A320?".
- **Replay exteriors**: Lufthansa A320 (`outside/three/a320.ts`, `a320.data.ts`, moving fans, flaps, slats, spoilers, reversers, gear) and Delta A350-900 (`a350.ts`, `a350.data.ts`, gear only). Bake scripts: `scripts/aircraft/bake-a320.py`, `bake-a350-exterior.py` (Blender). Shared unpacking is in `replayGeometry.ts`.
- **Settings → Replay credits** and README credits for the two CC BY 4.0 Sketchfab models.

**Removed**
- The replay library and sharing from #166: `app/replays.tsx`, `components/community/library.ts`, the Profile entries and the privacy text about saved replays (**restored by #170**), and the share action on every report, now only on invite rounds (not restored).
- **#163's native replay controls**: `ReplayTools.tsx`, `.ios.tsx`, `.android.tsx`, `.types.ts`, `PlaybackButtons.tsx`, `playback.ts` and its test. **Restored by #170** (the user's call, 21 Dec 2026).
- "How to land" (`HowToLand`) from `LandingOverlay.tsx`.

**Kept**
- Server storage and APIs from #166 (`server/ranking/replays.ts`, `replays` table in `server/schema.sql`). Used again by the client since #170.
- #167's Expo organization and the signing and TestFlight workflows. Shared flight dynamics.

---

## 3. The 3D cockpit (A320 and A350)

Both aircraft fly the same A320 flight model. The aircraft choice changes only the cockpit and the replay exterior. `FlightGameScreen.tsx` chooses between them:

```
looking && !replaying && W > 0:
  a350 ? <CockpitView a350 …/>      // Codex's A350 deck (#168)
       : <A320Deck …/>              // build 82's A320 deck (#169)
```

The flat 2D panel is rendered only when `!looking`. At most one 3D view uses the GPU: the replay hides the cockpit.

### A350: `CockpitView` → `CockpitCanvas` (#168, Codex)

| File | Role |
|---|---|
| `cockpit/CockpitView.tsx` | Native side. Reads the live values about 30×/s (`SEND_MS`) and sends pose, alt, V/S and a `PfdLive` sample. Gauges are sent only when `gaugesKey` changes (`feed.ts`). |
| `cockpit/CockpitCanvas.tsx` | `"use dom"` component. `Windshield3D.renderCockpit()` draws the outside world plus the cabin. `PoseTrack` replays poses by their own timestamps. Screens repaint about 15×/s (`PAINT_MS`). Pointer handling: drag, pinch, wheel, double tap. A camera button cycles stations. |
| `cockpit/a350.ts` | Unpacks `a350.data.json` (41 gzip+base64 parts, 5 PNG atlases; baked by `scripts/aircraft/bake-a350.py`). Lever groups: thrust, flaps, speedbrake, gear. Adds a roof and bulkhead lining so the sky stays outside. |
| `cockpit/a350Layout.ts` | Camera **stations**: `Flight` (default, looks along the centreline), `Captain`, `Deck`, `Overhead`, `Pedestal`, with focal fits per station. `leverOffsets()` maps game levers to model travel. |
| `cockpit/a350Displays.ts` | Canvas-textured screens painted in the panel's poster coordinates (engines/E-WD, FCU windows, standby); `instruments.ts` paints them. |
| `cockpit/A350Glass.tsx` + `glassProjection.ts` | The **game's real 2D `PFD` and `GameNavDisplay`** rendered by RN Web inside the web view, then placed onto both pilots' panels with CSS `matrix3d` from the 3D camera (`projectGlass`). |
| `cockpit/look.ts` | Drag/pinch/blend math, tap and double-tap detection. On the A350 a double tap returns to `Flight` station first. |
| Tests | `components/__tests__/a350Cockpit.test.ts` (geometry, lever motion, camera limits, instrument updates), `cockpitLook.test.ts`. |

PR #168's own caveats: some panel pages and switches are illustrative only. Performance and memory on an iPhone were **not yet checked**. Bar button label: **A350 3D** / **2D**.

### A320: `A320Deck` (#169)

Built differently from the A350. A **transparent** WebGPU canvas (`A320Canvas.tsx`, `three/webgpu`, `forceWebGL`; it retries with reduced settings if init fails) draws the cabin mesh (`a320.data.json`, 9 parts, adapted from Sketchfab "A320 Cockpit 2"). It sits over a strip of the normal windshield (`OutsideView`, Unity on iOS). **Native RN components** are absolutely positioned over it, at coordinates projected by `deckLayout.ts`:
- both PFDs and NDs (tap to open that page in the 2D panel), the ISIS, engine dials, flaps and warnings, the wheel/autobrake page;
- a gear lever hotspot, gear lights, the FCU's four windows (text), MASTER WARN and CAUT hotspots, a glareshield tap that opens `FcuZoom`;
- two `1013` baro labels (static text, not live).

It renders only on change: the eye position, gear lever angle and light. A horizontal drag "leans" the eye a little (`lean`) and springs back. **Pilot / Wide** toggles the framing. It has no free look, no zoom and no stations, unlike the A350.

### Dead or unreachable code from earlier rounds
- `cockpit/interior.ts`, the procedural A321 cockpit from #163/#164, is reached only when `CockpitCanvas` gets `a350={false}`. The screen now always passes `a350`, so the app never shows it.
- `outside/three/a321.ts` and `a321.data.ts` (the user's A321neo replay model, 15 Dec) are now imported only by `replayAircraft.test.ts`. The `LIVERY` comment in `theme.ts` still points at it.

---

## 4. The landing replay as it is now

**#169 replaced #163's native controls with build 82's simpler replay. #170 brought them back on 21 Dec 2026, when the user chose "Restore replay controls".** #169's exteriors stay.

- `ReplayOverlay.tsx` holds the controls in native UI: the close button (`landing/CloseButton`), **Technical/Cinematic** (`ReplayMode`), the **•••** menu (`ReplayMenu`: reset camera, show/hide personal best, make/share clip, invite a pilot), and play/pause, restart and jump to touchdown (`PlaybackButtons`). It also has the `@expo/ui` `Slider` timeline, in seconds from touchdown with the contact marked, and the height/speed/V/S figures. The controls are SwiftUI in `ReplayTools.ios.tsx`, Compose in `.android.tsx`, and React Native in `.tsx` for the web. A phone in landscape puts everything in one row.
- `ReplayCanvas.tsx` (`"use dom"`) draws the picture and owns the clock: `playback.ts`'s `Playback` (2.5× slower between −1 s and +1 s, tested in `replayPlayback.test.ts`), the drag orbit and double tap (`shot.ts`), and clip capture (`clip.ts`). Native code drives it through `useDOMImperativeHandle` commands (`play`, `pause`, `seek`, `compare`, `centre`, `record`), validated at the bridge. Progress comes back through `onProgress`.
- The aircraft is Home's choice, read once by the overlay and passed as `aircraft` to `Replay3D.create`. `Replay3D`'s `MODELS` table sets each exterior's shadow, fuselage middle, main-gear half track and camera `scale` (A320 0.92, A350 1.55). #169 declared the scale but never passed it to `shotAt`; #170 passes it, so the A350 is filmed from further off.
- **Saved replay library** (#166, removed by #169, restored by #170 on 21 Dec 2026, the user's call):
  - The **•••** menu's **Save locally** / **Save privately** action becomes **View replays** once saved; it's hidden when the overlay is opened from the library (`archived`).
  - Signed out, saves go to the device: `components/community/library.ts`, `guest-replays-v1.json`, 12 at most. Signed in, they go to the account through `community("saveReplay")`: 100 at most, private at first.
  - `app/replays.tsx` (modal, from **Profile → Fly together → Replays**) lists My replays, On this device and Friends' shared ones. It sets who can watch (Private, Friends meaning everyone in your crews, Public), shares a public link (`/replays?id=`), copies a device save to the account, deletes, and offers **Fly this landing** as a `mode=match` rematch when the save carries a challenge.
  - Server: `server/ranking/replays.ts`, D1 table `replays`. Each recording keeps its `aircraft` (A320 or A350, anything else dropped by the server; tested in `server/__tests__/community.test.ts`), so it replays with the exterior it was flown in.
  - **Deployed 21 Dec 2026** (the user asked). Before that, the live Worker had no community routes at all.
    - D1 `raw-data-beta`: `server/schema.sql` was applied after every live table's columns were checked against it. It created `crews`, `crew_members`, `crew_tasks`, `event_results`, `guest_captains`, `event_badges` and `replays`, with their indexes and triggers; no existing rows changed.
    - `raw-data-api` was deployed from this branch at `512b3e2` (version `614f9c40-4046-462e-8ad6-c5bda568b74c`), so production runs #170's server code, including the replay's `aircraft` field, ahead of the merge.
    - Checked live: the weekly board (200), `replay` (404 "missing"), `library` (401 "Sign in first"), the Challenge ranking and the Daily board (200), health OK.
  - #166's other client changes (duel page wording, share button on every report, crew invite links carrying a challenge) stay as #169 left them.

---

## 5. Build, release and environments

- **EAS project** `@final-approach/runway35`, ID `b26da935-fb2a-43d8-b69b-68031a70eece`. `app.json` `owner` must be `final-approach`. **Never start an EAS build, update or workflow unless the user asks.**
- **iOS builds** need the Unity framework: `npm run unity:fetch` (release `unity-<tree hash of unity/>`), then `EAS_NO_VCS=1`. #166 added `scripts/unity/check.mjs` and `framework.mjs`, which validate the binary and both bridge headers. `app.config.js` sets the ExpoUnity device framework search path during prebuild.
- **GitHub workflows**: `checks.yml` (types, lint, sim, app and server tests, `expo install --check` on every PR), `expo-versions.yml` (weekly), `unity-windshield.yml` (Unity framework), `testflight.yml` (manual, main only; needs `EXPO_TOKEN` from a final-approach robot and `ASC_API_KEY_P8`).
- **Still to do after #167** (from that PR): the `EXPO_TOKEN` robot on final-approach (session and Actions secret), and the iOS distribution credentials plus `ASC_API_KEY_P8` on the new organization.
- **API Worker** `raw-data-api` (Cloudflare account `bc50da6862148b00360a045fbb294877`, not the connector's): deployed 21 Dec 2026 from `512b3e2` with the community tables (section 4).
  - From a Claude Code session on the environment "Full On", the token is a network secret for `api.cloudflare.com`. Run `CLOUDFLARE_API_TOKEN=proxy-injected CLOUDFLARE_ACCOUNT_ID=bc50da6862148b00360a045fbb294877 npx wrangler@4 deploy` in `server/worker`, a dry run first, and only when the user asks.
  - Before applying `schema.sql`, compare the live tables' columns with it (one `PRAGMA table_info(t)` per table; D1 refuses `pragma_table_info` in a join).
- **Web**: Cloudflare Workers Builds deploys `main` to `rawdataapp.maseromiguel.workers.dev`, with a Preview for every other branch.

---

## 6. Verification status of `main` at `8993026`

Run in this session on Node 22 after `npm ci`:

| Check | Result |
|---|---|
| `npx tsc --noEmit` | pass |
| `npm run lint` | pass |
| `npm run test:app` | 487/487 |
| `npm run test:sim` | 435/435 |
| `npm run test:server` | 68/68 |
| GitHub `checks` and Workers Builds on `8993026` | success |

**Not verified anywhere yet** (both #168 and #169 asked for these before release):
- On an iPhone: startup, Home carousel, flying and replay on **both** aircraft against build 82. Controls, frame rate, cockpit alignment.
- A350 deck performance and memory on device.
- Running the A320 deck's transparent web view over the Unity windshield strip on iOS (two GPU surfaces at once).
- The PR body for #169 said "Check on iPhone before merging". It was merged about 4 minutes after its last commit.

---

## 7. Open issues and risks found reviewing #168/#169

Judgement calls; none of them breaks the build.

1. **A user decision was reverted without a record.** #169 removed the native replay controls (the user's choice of 18 Dec 2026) as part of "restore build 82". The user had them restored on 21 Dec 2026 (#170). The library of #166 came back the same day.
2. **Production runs unmerged server code.** The API Worker was deployed on 21 Dec 2026 from #170's branch, so the community and replay API is live. If #170 isn't merged, redeploy from `main`. The only server difference is the stored `aircraft` field.
3. **Bundle size.** New 3D data is inlined into JS: `cockpit/a320.data.json` 9.3 MB, `outside/three/a320.data.ts` 4.3 MB, `cockpit/a350.data.json` 3.1 MB, `a350.data.ts` 1.4 MB. On top of that, `a321.data.ts` (0.5 MB) is dead. This affects OTA update size, web load and DOM-component start-up.
4. **Opening in 3D by default** (`looking` starts `true`) means every flight, including Challenge, Career, Daily and drills, starts in a web-view cockpit. On the A350 that's the heaviest view in the app.
5. **CLAUDE.md conventions not followed in #169** (documented rules):
   - `A320Deck` uses the builder API `Gesture.Pan().runOnJS(true)`. CLAUDE.md says gestures with JS callbacks use RNGH 3's hook API (`usePanGesture`).
   - Hex colours inlined in `A320Deck.tsx`, `LandingCoach.tsx` and `AircraftSelector.tsx`. CLAUDE.md says to take values from `theme.ts`.
   - The dated decision comments heading `Onboarding.tsx` and parts of `FlightGameScreen.tsx` were deleted, not updated.
6. **Static data presented as live.** `1013` baro labels in the A320 deck.
7. **Dead code to clean up**: `cockpit/interior.ts` (if the A320 stays on `A320Deck`), `outside/three/a321.ts` + `a321.data.ts` + their test, `LIVERY` in `theme.ts` (A321 livery no longer drawn), and `scripts/aircraft/bake.mjs` (A321 bake).

---

## Where CLAUDE.md is now wrong

Update these the next time CLAUDE.md is touched, or ask the user first if a feature should come back instead:

| CLAUDE.md says | Actually on `main` |
|---|---|
| The replay's aircraft is the user's A321neo (`a321.ts`), in the app's livery | Lufthansa A320 (`a320.ts`) or Delta A350 (`a350.ts`), by the Home choice. The A321neo model is unused. |
| The aircraft choice is A321 or A350, a compact switch on Home's greeting, A321 by default | A320 or A350, a rotating carousel above Home's sheet, A320 by default. |
| The bar's 3D button lays a live 3D cockpit over the panel (`interior.ts`'s cabin) | The game **starts** in 3D. A320: `A320Deck` (mesh plus native instruments, Pilot/Wide). A350: `CockpitView` (stations, live glass). Panel/2D goes to the flat panel. |
| Onboarding: "Can you grease an A320?", Fly; "How to land" card before the first countdown | "Your first landing", Start landing; the `LandingCoach` lesson (`lesson.ts`) on the first unranked training landing. |
| (nothing about) the replay library, crews' replay sharing (#166) | On `main` after #170: Save in the ••• menu, Profile → Replays (section 4). |

---

## 8. Working rules for both agents (short form of CLAUDE.md)

- Never start an EAS build, update publish or workflow unless the user asks. No TestFlight submissions unasked.
- Source documents (FCOM, FCTM, QRH, …) go through `docs/intake/README.md` only. Never read a whole PDF, and never commit `.intake/` or raw files.
- `sim/` stays pure TypeScript. Keep the A350 profile's output bit-for-bit (`npm run test:physics`).
- Reanimated worklets call only worklets; reach JS through `scheduleOnRN`. `npm run test:app` checks this.
- When a screen with an `*.ios.tsx` twin changes, update both.
- Run `tsc`, lint, `test:sim`, `test:app` and `test:server` before pushing. CI runs the same on every PR.
- Record user decisions in `docs/plans/a320-sim-session.md` and CLAUDE.md, with the date. **Update this file when the state above changes.**
- Ask the user before reverting a feature they chose. #169 reverted #163 and #166 wholesale. Say so in the PR body when you do.
