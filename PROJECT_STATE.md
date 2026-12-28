# Runway 35: current state of the project

**Snapshot of `main` at `a95314d` (merge of #183), 22 Dec 2026, released the same day: TestFlight build 3.2 (90), the API Worker and runway35.com (section 5).**
This file is the shared hand-off between Claude Code and Codex. Read it before starting work. When you merge something that changes what is written here, update this file in the same PR.

- `CLAUDE.md` holds the project's standing rules and the long history of the user's decisions. It is still authoritative for the rules (EAS, source documents, worklets, tests). **Some of its feature descriptions are out of date since #169; see [Where CLAUDE.md is now wrong](#where-claudemd-is-now-wrong).**
- `docs/plans/a320-sim-session.md` is the plan and decision log. It has rows for the 3D cockpit, the invite loop, the native controls and the replay; none for the A350 deck or the build 82 restore.
- `WARP.md` describes an unrelated "Expo UI Playground" (Expo SDK 54). **Ignore it.**

---

## 1. What the app is

**Runway 35** (App Store name; bundle ID `com.msro13.flighttrain`, Expo slug `runway35`, owner `final-approach`). It's an Expo SDK 58 / React Native 0.88 / TypeScript app for airline pilots. Version `4.0` in `app.json`.

| Area | Where | Notes |
|---|---|---|
| Flight game (landing Challenge, Career, Daily, customised approach, memory-item drills) | `app/flightgame`, `components/flightgame`, `sim/` | The core of the app. The A320's flight model, or since 27 Dec 2026 the game's A350, the same with slower responses and a flare from 45 ft (`sim/aircraft/profiles/a350-game.ts`). |
| Simulation core | `sim/` | Pure TypeScript, no React, runs headless (`npm run sim:run -- <scenario>`). The A350 profile's output must stay bit-for-bit unchanged. |
| Windshield | iOS: Unity (`unity/Windshield`, via `@dolami-inc/react-native-expo-unity`). Elsewhere: Three.js WebGPU/WebGL 2 in a DOM component (`components/flightgame/outside/three`) | Unity framework fetched with `npm run unity:fetch` before an iOS build. |
| Replay | `components/flightgame/replay`, `sim/game/replay.ts`; drawn on iOS by Unity (`outside/unity/UnityReplay.tsx`, `Replay.cs`), elsewhere by `outside/three/Replay3D.ts` | See [section 4](#4-the-landing-replay-as-it-is-now). |
| 3D cockpit | `components/flightgame/cockpit` | See [section 3](#3-the-3d-cockpit). |
| Home, tabs (Home, Train, Ranking, Profile), onboarding | `app/(tabs)`, `components/home`, `components/tester` | Home now has a rotating aircraft carousel (#169). Since 23 Dec 2026 its sheet is over a deep black page with small colour blooms that answer the scroll (`Blooms.tsx`), its tiles grouped as Train and Your record. Since 26 Dec 2026 the Challenge card has the user's briefing words, the pilot's best and the ranking's top 3, and the Daily Challenge a card of its own (`DailyCard.tsx`). |
| Engine failure after take-off (EFATO) | `sim/efato`, `components/efato`, `app/efato.tsx` (its page, from Train), `app/efatoflight` (the flight) | Since 23 Dec 2026: flown by hand from 70 kt on the roll to the after take-off checklist, coached or alone, scored against the manuals. The game's flight model of the aircraft chosen, untouched: `flight.ts` takes the dead engine's thrust off and turns its yaw into rudder. Its own screen, not `FlightGameScreen`. Since 27 Dec the view turns by itself to the control being worked, in the 3D cockpit's own deck (`components/efato/look`), a hand on it, and what is the pilot's to do is done on the control. The pilot monitoring's callouts are heard as well as read since the same day (`sim/efato/calls.ts`, `components/efato/voice`). Since 28 Dec (#232) flown in real time with the failure at V1 itself, the gear and the trim on the rudder's own slide, the clearance checked on the FCU or the AFS CP, the acceleration at 1,000 ft AGL; the plan's "EFATO revision" rows. Since the same day (#233) the left thumb has the rudder and the right one the trim over the stick, the gear and flaps levers show what the crew set, the speed has a knob, and the pilot flying is heard too. |
| Ranking, Daily board, community and crews, accounts | `server/` (Cloudflare Worker `raw-data-api`, D1), `components/ranking`, `components/community`, `components/account` | Clerk sign-in, iOS only. |
| Command upgrade interview | `server/interview`, `components/interview`, `app/interview` | Claude Sonnet via the Worker; ElevenLabs voice; consent required. Written, or live since 22 Dec 2026: spoken both ways against the clock, the coaching at the end (`live.ts`, `app/interview/live.tsx`; the Worker's `/api/interview/coach`, deployed 22 Dec 2026). |
| Memory items step by step in the 3D cockpit | `data/memoryFlows.ts`, `components/memoryflow`, `app/memoryflow` | Since 28 Dec 2026 (the user): every card of `data/memoryitems.ts` worked control by control on the game's own decks, scripted, not the flight model; the drill is its option, Fly it. Its pieces are cut out of the decks by the engine failure practice's `carve` (`components/efato/look/rig.ts`). A step lasts until all it moves has arrived (`stepS` in `player.ts`), as the next begins from where it ends. |
| Task Sharing / Procedures, A320 Systems Quiz, memory-item flashcards | `data/`, `components/tasksharing`, `components/systemsquiz`, `components/flashcards` | |

---

## 2. Recent history (15 to 21 Dec 2026)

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
| **#169** | **20 Dec** | `codex/build82-a350` | **"Restore build 82"**: rolls the client back to the iOS 3.2 (82) experience, keeping #168's A350 deck. Details below. |
| #172 | 21 Dec | `codex/a350-first-officer-sides` | A350 side consoles, sidesticks and tillers; the 3D view starts in the right seat. |
| #175 | 21 Dec | `codex/a320-cockpit-controls-integration` | A320 pedestal: thrust detents, flap and speedbrake levers, half-width rudder, haptics. |
| #176 | 21 Dec | `claude/vigilant-bell-vnekgo` | **The A320's 3D cockpit removed** (the user): it flies from the 2D panel. The A350 keeps its deck. |
| #178 | 21 Dec | `codex/a350-flight-framing` | The A350's default camera at the first officer's eye, with a larger, sharper PFD. |
| #179 | 21 Dec | `codex/replay-zoom-runway-camera` | Replay: pinch and wheel zoom, and the runway camera. |
| #180 | 21 Dec | `codex/approach-scenery-taxi-traffic` | Scenery on final and taxiing traffic, in Unity and on the web, on the simulation's clock. |
| #181 | 21 Dec | `claude/stoic-clarke-cmd5jp` | **The invite loop** (`docs/community.md`), the landing game from 340 ft, native controls on iOS (`nativeControls.test.ts` keeps them so). |
| #182 | 21 Dec | `claude/stoic-clarke-cmd5jp` | Get Runway 35 opens the TestFlight public link. |
| #170 | 22 Dec | `claude/happy-heisenberg-wfavs3` | The native replay controls and the saved replay library back (section 4), with #179's zoom and runway camera. |
| #177 | 22 Dec | `claude/vigilant-bell-vnekgo` | The TestFlight script names the Testers group. |
| #183 | 22 Dec | `claude/trusting-meitner-qucsys` | The live command interview, voice to voice, with the coaching at the end; the Worker's `/api/interview/coach`. |
| #173 | 22 Dec | `claude/project-thread-n6q1mx` | The engine heard on a phone's speaker. |
| #187 | 23 Dec | `claude/project-thread-mmyj54` | **The landing report as a full page on black** (the user): the flare drawn over the runway, what cost points, the ranking as a row (`landing/ChallengeReport.tsx`, `RunwayPicture.tsx`, `runwayTrace.ts`; the plan's "Landing report" row). Not yet seen on an iPhone. |
| #190 | 23 Dec | `claude/project-thread-xysj9w` | **The callouts and chimes from the user's recording of the Airbus aurals** (`scripts/sound/aurals.py`, `assets/sound/CREDITS.md`): 21 of the 29 voices, the repetitive chime, the cavalry charge, the single chime and the triple click; PULL UP is WHOOP WHOOP PULL UP. The eight phrases it lacks stay ElevenLabs'. Not yet heard on a device. |
| #192 | 23 Dec | `claude/project-thread-cquwsz` | **The engines and the wind are one loop**, the user's cockpit recording (`engine.wav`, `scripts/sound/engine.py`); the synthesised wind is gone. Not yet heard on a device. |
| #186 | 23 Dec | `claude/project-thread-2pbe4y` | **Home on deep black with small colour blooms** that move with the sheet and the scroll (`components/home/Blooms.tsx`, `bloomField.ts`), and a tidier menu. |
| #194 | 23 Dec | `claude/project-thread-8m0veg` | **A new app icon, the user's picture**: an airliner head on over a runway in glass (`scripts/icon/build.py`; `ios.icon` is now `assets/images/icon.png`). The splash still animates the icon before it. |
| #196 | 23 Dec | `claude/project-thread-vq49vf` | **The engine failure after take-off, a hands-on practice** (the user), from Train: `sim/efato`, `components/efato`. On the PFD: the β target, V1 and VR on the speed scale, LVR MCT. New callout: V1, from the user's recording. The plan's "EFATO practice" row. |
| #197 | 23 Dec | `claude/project-thread-2m5wwv` | **Shared links open the app** (the user): iOS universal links for `/duel`, `/replays` and crew invitations; the link shows the sender's full report and replay (`app/duel.tsx`, `components/community/sharedLanding.ts`, D1's `shared_landings`). Released the same day (section 5), in build 93; the steps are in `docs/community.md`. |
| #198 | 23 Dec | `claude/project-thread-brc1lz` | **Two more liveries, from the user's pictures**: Vueling on the A320 and Iberia's older colours (EC-MLD) on the A350, chosen on Home beside Lufthansa and Delta. The API Worker keeps a saved or shared replay's livery since 23 Dec 2026. Not yet seen on an iPhone. |
| (this PR) | 23 Dec | `claude/project-thread-2p6obr` | **A joystick on a computer** (the user): the web version flies with whatever the browser's Gamepad API sees, a stick, a throttle quadrant and pedals as separate devices too (`controls/joystick.ts`, pure and tested in `joystick.test.ts`; `gamepads.ts`, `useJoystick.ts`). Set up on `app/joystick.tsx`, from Settings and the game's bar while one is connected. The on-screen stick, levers and rudder follow it and still work. Tested with a simulated joystick only. |
| #203 | 23 Dec | `claude/project-thread-t0dzlg` | **The memory items' flashcards are black and white by turns** (the user), in the debrief after a drill and in the study deck: the first card black, the next white with black text (`components/flashcards/face.ts`, `CARD_FACES` in `theme.ts`). Not yet seen on an iPhone. |
| #204 | 24 Dec | `claude/project-thread-fw9cc5` | **No countdown in the landing game** (the user): the aircraft flies as soon as the cockpit opens, and at once on Fly again (`sim/game/challengeFlow.ts`). Not yet tried on an iPhone, tilt control included. |
| #174 | 24 Dec | `claude/project-thread-5zgho3` | **The 2D cockpit in three dimensions, slate blue-grey** (the user, 21 Dec): lit panels on shadows, the pedestal art in `assets/pedestal/slate`; in a phone's portrait the window's frame, the ECAM strip's instruments either side of the PFD (`EcamColumn`), the rudder in the left half; the stick's panel without its takeover pushbutton, in the 3D cockpit too (EFATO keeps its own). The plan's "Flight game layout" row. Not yet seen on an iPhone. |
| #206 | 25 Dec | `claude/project-thread-0hv1kn` | **The share sheet's top and the message** (the user): the app's icon and a dare ("1.12 g. Good luck beating that", the user's) where iOS put a text symbol, by our first local native module, `modules/share-card`; the message opens with "1.12 g touchdown, good luck beating that". Everything shared leads with the g, then the height over the threshold and the landing distance (`thresholdFt`, from the replay's film), then the score: the message, the scorecard and WhatsApp's card. The icon needs a new iOS build; builds before it take the words by update. |
| #207 | 25 Dec | `claude/project-thread-to7wrr` | **A stricter landing score** (the user): every figure loses from a narrow best, the touchdown's g the most, so 95 takes a greaser that is also in 300 to 450 m, on the centreline and on speed (`landingReport`, `SCORING` in `sim/game/landing.ts`). Old scores and stars stay; a best is only among today's scoring; the ghost starts anew; the Career's landing levels have lower star thresholds. The API Worker it needs is deployed (section 5). |
| #208 | 25 Dec | `claude/project-thread-5zgho3` | **The portrait cockpit rearranged** (the user, 25 Dec): the N1 dials at the foot of the column left of the PFD, the landing gear lever under AUTO BRK on its right, the flaps lever as large as the speedbrake (`controls/flapsArt.ts`). An iPad and landscape as before. Not yet seen on an iPhone. |
| #209 | 26 Dec | `claude/project-thread-rx3l07` | **Signed-in pilots watch their replays without a connection** (the user, 25 Dec): copies on the device, `components/community/keptReplays.ts` (section 4). |
| #210 | 26 Dec | `claude/project-thread-lg2p1s` | **A PS4 controller on an iPhone or iPad** (the user, 25 Dec): the web's joystick, now read on iOS too from any paired controller by the native module `modules/gamepads`, so it needs a new build. Its setup from Settings and the game's bar, the buttons by the controller's own names (`buttonName`, `axisName` in `joystick.ts`). Not yet tried with a real controller. |
| #211 | open | `claude/project-thread-lg2p1s` | **The iOS build after #210**: the controller module's calls to its main-actor reader, which stopped build 95; two controllers of one kind told apart. |
| #212 | 26 Dec | `claude/project-thread-2pbe4y` | **Home's Challenge card briefs the approach and lists the top 3** (the user), and the Daily Challenge has its own card (`components/home/ChallengeCard.tsx`, `DailyCard.tsx`). The words are the user's: "ILS Z RWY 35", "Landing checklist complete", "Cleared to land". |
| #213 | 26 Dec | `claude/project-thread-k6e02f` | **Scenery from scans, a first test in Unity** (the user, 26 Dec): the iPhone windshield's runway, apron and terminal with scanned asphalt, concrete and grass, a terminal modelled and baked in Blender with its rooms lit at dusk, floodlit stands and a dusk sky. `scripts/scenery/airport` makes the art; the new "Unity preview" workflow draws the scene from a session. The web, Android, Setup's preview and every replay keep the Three.js airport as it was. Needs a new Unity framework and a new build; not yet seen on an iPhone, its frame rate not measured. |
| #214 | 27 Dec | `claude/project-thread-k6e02f` | **The game lands on runway 35** (the user), 36 before: the painted number, the ILS course, the headings, the displays and the texts; the winds turned with it, so crosswinds, scores and the Daily Challenge are as they were. Replays, links and saved setups from before still work, both ways (CLAUDE.md's "Runway 35"). |
| #215 | 27 Dec | `claude/project-thread-2p6obr` | **The controller in 3D on the Game controller page** (the user, their PS5 model): a label on each control saying what it does in the setup in use, whether one is paired, and every button, stick and trigger moving and lighting as it is pressed on the real one (`components/flightgame/controls/pad`, baked by `scripts/controller/bake.mjs`). On iPhone it needs a build with `modules/gamepads` (3.2 (96) on). Not yet tried with a real controller. |
| #216 | 27 Dec | `claude/project-thread-w82e3s` | **The A350 handles heavier than the A320** (the user): slower to roll, to pitch and to spool up, and its flare begins at 45 ft where the A320's begins at 30, by the cue, the lesson, the coach's tips, the report's line and the autoland. The A320 is unchanged, and so are the scores. Tuned on simulated landings; not yet flown on an iPhone. |
| #218 | 27 Dec | `claude/project-thread-epkg6z` | **A light mode, by the device's setting** (the user): dark is as it was; every page, report and debrief has a light look, the cockpit, the replay and the onboarding stay dark (CLAUDE.md's "Light and dark"). `userInterfaceStyle` is native, so it needs a new iOS build; not yet seen on an iPhone. |
| #220 | 27 Dec | `claude/project-thread-k6e02f` | **A wild valley beyond the airport, on the iPhone** (the user, with a render of an Icelandic valley: "please redo the scenery further away from the airport to look like the render i attached"): mossy hills, mountains with snow, a braided river, drifting cloud shadows, clearer blue air and a brighter sky, made by `scripts/scenery/land` (CLAUDE.md's "The valley"). The storm over the airport is gone (the user's choice), with the far city, lake and fields; the airport and its near fields and towns stay. The web, Android, Setup's preview and every replay keep the old land. Needs a new Unity framework and a new build; not yet seen on an iPhone. |
| #221 | 27 Dec | `claude/project-thread-k6e02f` | **The iPhone's replay in the windshield's own scenery** (the user): Unity draws it, in the valley and the scanned airport, with the four liveries, the moving parts, the personal best, the smoke and the clip (section 4; CLAUDE.md's "The Unity replay"). The web and Android are as they were. Needs a new iOS build; not yet seen on an iPhone. |
| (this PR) | 27 Dec | `claude/project-thread-w82e3s` | **The A350 lighter than #216 made it** (the user, from an iPhone: "very slow and heavy … only 20% heavier"): every response a fifth slower than the A320's, by one number (`HEAVIER` in `a350-game.ts`); the flare still from 45 ft. The A320 and the scores are unchanged. Not yet flown on an iPhone. |
| #225 | 27 Dec | `claude/project-thread-k6e02f` | **The new scenery outside the 3D cockpit** (the user: "I can see the new scenery from the 2d cockpit view but not from the 3d"): on an iPhone Unity draws the valley and the scanned airport behind the deck, both aircraft's (section 3; CLAUDE.md's "Outside the 3D cockpit"). The web and Android keep their own windshield's scenery. Needs a new iOS build; not yet seen on an iPhone. |
| #226 | 27 Dec | `claude/project-thread-vq49vf` | **The engine failure practice looks at each control** (the user: "The view should point automatically towards the item and then expect an action from the user"): the 3D deck over the windshield, a pointing hand on the lever, master, FIRE pushbutton, agent, FCU key or flaps, the pilot monitoring's waiting for the word, the pilot's own pressed, pulled or dragged there; a small PFD and E/WD stay in sight. The decks' readings gained each engine's own (`engines`) and the gear lever's place (`gearLever`). CLAUDE.md's EFATO entry. Not yet seen on an iPhone. |
| #227 | 27 Dec | `claude/project-thread-vq49vf` | **The PM's standard callouts in the engine failure practice** (the user: "add the standard callouts from the PM in each situation"), read on the strip and heard: 64 calls (`sim/efato/calls.ts`) in one voice, `assets/sound/crew.mp3`, cut by `scripts/sound/crew.py`, played one at a time by `components/efato/voice`. New: CHECKED to each FMA read-out, CLEAR ENGINE? and REMOVE STATUS? on the pilot flying's word, 1,000 to go, BANK and SINK RATE. CLAUDE.md's EFATO entry. Not yet heard on an iPhone. |
| #228 | 27 Dec | `claude/project-thread-vq49vf` | **More outside in the 2D cockpit** (the user, 27 Dec, on a drawing over a screenshot): in a phone's portrait the rudder moves up to a strip under the PFD or the ND and everything else down, the windshield taking the height, about a third more in view on a 15 Pro (`phonePortrait.ts`, pure and tested; `RudderSlider`'s `beside`). The brake panel of LOSS OF BRAKING, whose PARK BRK was cut off on a phone, has an arrangement for a low pedestal. iPads and landscape unchanged. Tried in the web preview, not on an iPhone. Also the notes of 4.0's first iOS update, and the Unity pin of `scripts/unity/check.mjs` at `unity-46963259eb8e` (#225's tree). |
| `codex/a320-flight-audio` | 27 Dec | A320 cockpit effects | 14 recordings from the supplied A320-family Sounds.zip are in `assets/sound/a320`. Four bands per engine follow N1 with separate left and right playback, plus wind, gear, flaps, clicks, touchdown and runway roll. Web Audio preview checked. Device listening and redistribution terms pending review. See `assets/sound/CREDITS.md`. |
| `codex/a320-flight-audio` | 27 Dec | Flight game sound | The landing game and approach practice use six pilot recordings from #227 for deviations and go-arounds. The Airbus recording from #190 supplies AUTOBRAKE OFF when active braking disarms on rollout. See `components/flightgame/sound/approachVoice.ts` and `sim/aircraft/aural.ts`. Pending a listening check on a phone. |
| #232 | 28 Dec | `claude/project-thread-vq49vf` | **The engine failure practice flown as in the simulator** (the user's brief to Codex, whose session stopped partway: "whenever the engine fails at V1, it takes a few seconds until you notice the aircraft starting to veer off the runway centerline"; "The difficulty should come from flying the aircraft, never from the interface"). The failure comes at V1 and no slow motion hides it (the physics are unchanged); gear and trim by a stroke up on the rudder's slide; the FCU or the AFS CP after the AP; RUD TRIM on the A350's PFD; 1,000 ft for the acceleration; new PM calls; a debrief of the feet, the pull and the trim, with four crew decisions. Flown in a browser only, not yet on an iPhone. JavaScript and assets only. |
| #233 | 28 Dec | `claude/project-thread-vq49vf` | **The engine failure practice's controls rearranged, and the pilot flying's voice** (the user's drawing on a screenshot: "just half of the width of the screen. Then on top of the side stick, place the rudder trim"). The rudder half the width under the levers; the trim one row over the stick; a landing gear lever with its lights and a flaps lever where the trim was, moved by the crew; ALT (A350) and V/S 0 (A320) to level off; a speed knob, tapped to pull or manage; every line of the pilot flying recorded (`assets/sound/pf.mp3`). Flown in a browser only, not yet on an iPhone. JavaScript and assets only. |

**Runway 35 lake, 27 Dec 2026.** A lake runs down the pilot’s right, beyond the service road, in both 3D windshields and their replays. The new water also covers the pond under short final. WebGL views checked at several times of day and in rain. Unity and iPhone rendering still need verification.

### What #169 changed

PR #169 rebuilt the iOS 3.2 (82) client from the 17 Dec TestFlight source and archive artwork. Build 82's own source commit was never recorded. The PR states that exact parity still needs a device comparison.

**Added or restored**
- **Home aircraft carousel** (`components/home/AircraftSelector.tsx`, `AircraftCanvas.tsx`): a rotating aircraft above the sheet, the A320 in Lufthansa's or Vueling's colours, the A350 in Delta's or Iberia's (`components/aircraft/choice.ts`: the choice is a livery, the aircraft follows from it; stills by `scripts/aircraft/stills.mjs`). Swipe or arrows; static `.webp` stills as fallback. It replaced the compact A321/A350 switch on the greeting line.
- **Aircraft choice is now `A320 | A350`** (`components/aircraft/choice.ts`), default `A320`. A stored `"A321"` is read as `"A320"`.
- **A320 3D deck** (removed again by #176) (`cockpit/A320Deck.tsx`, `A320Canvas.tsx`, `deckLayout.ts`, `a320.data.json`). See section 3.
- **The game opens in the 3D deck** (the A350 only since #176): `looking` now starts `true` in `FlightGameScreen.tsx`. **Panel** (A320) or **2D** (A350) goes to the flat panel; **3D** comes back. If the A320 deck fails, it falls back to the panel and the button reads **Retry 3D**.
- **First-landing coach** replaces "How to land": `landing/lesson.ts` (pure state machine, tested in `landingLesson.test.ts`) and `landing/LandingCoach.tsx`. It runs only on the first unranked training landing with a flare cue. It pauses the sim while it waits for the pilot (`waiting`) and highlights the stick and thrust lever (new `highlight` props on `Sidestick` and `ThrustLever`). On the first landing's report, **Replay** is the primary action and **Next level** is hidden.
- **Onboarding**: "Your first landing / Start landing" over the night photo. This replaces "Can you grease an A320?".
- **Replay exteriors**: Lufthansa A320 (`outside/three/a320.ts`, `a320.data.ts`, moving fans, flaps, slats, spoilers, reversers, gear) and Delta A350-900 (`a350.ts`, `a350.data.ts`, gear only). Bake scripts: `scripts/aircraft/bake-a320.py`, `bake-a350-exterior.py` (Blender). Vueling's and Iberia's textures are in `outside/three/liveries`, painted onto the same models by `scripts/aircraft/liveries.py` (no Blender: it reads the data files back); `liveries.ts` builds each one. Shared unpacking is in `replayGeometry.ts`.
- **Settings → Replay credits** and README credits for the two CC BY 4.0 Sketchfab models.

**Removed**
- The replay library and sharing from #166: `app/replays.tsx`, `components/community/library.ts`, the Profile entries and the privacy text about saved replays (**restored by #170**), and the share action on every report, now only on invite rounds (not restored).
- **#163's native replay controls**: `ReplayTools.tsx`, `.ios.tsx`, `.android.tsx`, `.types.ts`, `PlaybackButtons.tsx`, `playback.ts` and its test. **Restored by #170** (the user's call, 21 Dec 2026).
- "How to land" (`HowToLand`) from `LandingOverlay.tsx`.

**Kept**
- Server storage and APIs from #166 (`server/ranking/replays.ts`, `replays` table in `server/schema.sql`). Used again by the client since #170.
- #167's Expo organization and the signing and TestFlight workflows. Shared flight dynamics.

---

## 3. The 3D cockpit

The aircraft choice changes the cockpit, the replay exterior and, since 27 Dec 2026, how the aircraft handles: the A350 has the A320's speeds and limits with slower responses, and its flare begins at 45 ft (`sim/aircraft/profiles/a350-game.ts`). The A350 opens in its 3D deck; the A320 opens on the 2D panel with a **3D** button beside it, its deck built from the user's own model since 23 Dec 2026 (#176 had removed the earlier one on 21 Dec). `looking` in `FlightGameScreen.tsx` says which is up; **2D** in the 3D view's bar goes back. In 3D the thrust levers, the rudder knob and the sidestick (or tilt) work; flaps, gear, speedbrake and the FCU are flown from the 2D panel. Their sizes are in `cockpit/foot.ts` (23 Dec 2026, the user: the levers about 39% of a phone's width in portrait; the knob between them and the stick, `controls/RudderKnob.tsx`, slid left or right to decrab, springing back; in landscape it sits over the levers, clear of the displays). The knob's pictures come from `scripts/knob/render.mjs`; tested in `cockpitFoot.test.ts`.

The flat 2D panel is rendered only when `!looking`. The replay hides the cockpit. On an iPhone two views share the GPU in 3D since 27 Dec 2026: Unity's, of what is outside, and the web view over it, which draws the deck alone, its windows clear (`outside/unity/UnityCockpit.tsx`, `cockpit/DeckView.ts`, `cockpit/aim.ts`). How fast that runs on an iPhone is not yet known.

Both share `CockpitView`, `CockpitCanvas`, `Glass.tsx`, `look.ts` and the stations (Flight, Captain, Deck, Overhead, Pedestal, Right, Stowage, Left); `decks.ts` gives the canvas each aircraft's views, lens, display faces and model. Both open on **Flight**, the first officer's view at the same eye and angle over the glareshield whatever the seat in Profile, with the PFD and the ND floating forward. A tap on either sends both back to their places on the panel, a tap there brings them forward again, each move animated (`DOCK_MS` in `look.ts`; 23 Dec 2026, the user).

### A320: the user's model

**Train → A320 cockpit preparation** (28 Dec 2026) opens `app/cockpitprep.tsx` over the tabs, independently of Home's aircraft. Watch follows the external-power branch of FlyByWire's A320-251N `POWERUP_CONFIG_ON` through APU bleed. Practise waits for the pilot to tap each control in the same 3D deck or use the corresponding native button. This is a simulator example with illustrative lamps and displays, shortened computer and APU readiness times, and visual tests only. It runs locally and leaves flights and scores alone.

`cockpit/preparation/flow.ts` links to the XML revision and holds the steps and timing. `targets.ts` takes the camera and tap positions from the actual panel cutouts and the fire TEST buttons in `EXTRAS`. `PrepCanvas.tsx` renders the parked cockpit with `deck.ts` supplying the moving fittings and lights. Tests live in `components/__tests__/cockpitPrep.test.ts`. Checked in Chrome, still to try on a phone.

| File | Role |
|---|---|
| `scripts/aircraft/bake-a320-cockpit.py` | Bakes the user's USDZ (Sketchfab's "A320 Part Cockpit" by CloudHub, CC BY 4.0: credited in README and Settings; the file is not in the repository) into `cockpit/a320.data.json`: the geometry at life size, the lever groups, and every cutout of its 35 panels, measured. Run it with a Python that has `usd-core`, `numpy` and `scipy`. |
| `scripts/aircraft/bake-a320-cabin.py` | Run it after the one above (needs `embreex` and `trimesh` too). Writes `cockpit/a320Cabin.data.json`: the parts of the A350's cabin the A320 borrows (windows, lining, ceiling, seats, pedals), drawn in to its narrower deck, the soft shade each vertex gets from what stands round it, and which of the model's triangles can be seen at all; the rest are dropped on loading. |
| `cockpit/a320Panels.ts` | What fills each cutout, in the bake's order, and `EXTRAS`, what stands on bare panel. Checked against the user's three A320 panel posters (23 Dec 2026), which are reference only and not in the repository. The test fails if a panel's list and its cutouts differ. |
| `cockpit/a320Kit.ts`, `a320Fittings.ts` | Distinct FCU grips, raised display bezels, knobs, pushbuttons, guards, keys, screws and legends, merged into one mesh and one sheet of text, each with a soft contact shadow. |
| `cockpit/a320Markings.ts`, `a320Breakers.ts` | What is printed on the panels (headings, rules, the synoptics' lines, the levers' scales) and the circuit breaker panel. The A320 uses physical clearance for print and contact shadows. Negative polygon offset hid both at oblique Flight angles with reversed depth. Verified in Chromium with WebGPU and WebGL 2, pending iPhone verification. |
| `cockpit/a320Materials.ts`, `a320Light.ts`, `a320Cabin.ts` | The paints, plastics and metals with their grain and reflections; the sun's shadow, drawn again only when a lever moves; the cabin's parts and the baked shade. |
| `cockpit/a320Displays.ts` | The live screens and lights (E/WD, WHEEL page, ISIS, clock, DDRMI, FCU windows, gear panel, MCDU), painted in millimetres on three sheets, each face only when what it shows changes. |
| `cockpit/a320Shell.ts` | What stands round the panels besides the cabin: the plates closing the gaps, the footrests and tables, the landing gear's panel and lever, the flap lever, the quadrant's detents, placards. The side consoles, sidesticks and tillers are the A350's (`sides.ts`, `stick.ts`). |
| `cockpit/a320Layout.ts` | The A350's stations moved to the A320's narrower deck, the lever travel, where the four display units are and what the glareshield hides of them. |
| Tests | `components/__tests__/a320Cockpit.test.ts`, `cockpitDisplays.test.ts` (the floating pair, docking, the taps; both aircraft). |

Illustrative only: the radios, the MCDU's page, the overhead, and the engine figures other than N1 (worked out from it). About 335,000 triangles (the A350's deck about 296,000). Not yet seen on an iPhone.

### A350: `CockpitView` → `CockpitCanvas` (#168, Codex)

| File | Role |
|---|---|
| `cockpit/CockpitView.tsx` | Native side. Reads the live values about 30×/s (`SEND_MS`) and sends pose, alt, V/S and a `PfdLive` sample. Gauges are sent only when `gaugesKey` changes (`feed.ts`). |
| `cockpit/CockpitCanvas.tsx` | `"use dom"` component. `Windshield3D.renderCockpit()` draws the outside world plus the cabin; with `onAim` (Unity behind it, on an iPhone) `DeckView` draws the cabin alone. `PoseTrack` replays poses by their own timestamps. Screens repaint about 15×/s (`PAINT_MS`). Pointer handling: drag, pinch, wheel, double tap. A camera button cycles stations. |
| `cockpit/a350.ts` | Unpacks `a350.data.json` (41 gzip+base64 parts, 5 PNG atlases; baked by `scripts/aircraft/bake-a350.py`). Lever groups: thrust, flaps, speedbrake, gear. Adds a roof and bulkhead lining so the sky stays outside. |
| `cockpit/a350Layout.ts` | Camera **stations**: `Flight` (default, looks along the centreline), `Captain`, `Deck`, `Overhead`, `Pedestal`, with focal fits per station. `leverOffsets()` maps game levers to model travel. |
| `cockpit/a350Displays.ts` | Canvas-textured screens painted in the panel's poster coordinates (engines/E-WD, FCU windows, standby); `instruments.ts` paints them. |
| `cockpit/Glass.tsx` + `glassProjection.ts` (both aircraft's) | The **game's real 2D `PFD` and `GameNavDisplay`** rendered by RN Web inside the web view, then placed onto both pilots' panels with CSS `matrix3d` from the 3D camera (`projectGlass`). |
| `cockpit/look.ts` | Drag/pinch/blend math, tap and double-tap detection. A double tap returns to the `Flight` station first. |
| `cockpit/CockpitLoading.tsx`, `deckReady.ts` (both aircraft's) | The loading screen over the deck each time it comes up (23 Dec 2026, the user): Home's still of the aircraft on black, approach lights running under it. The simulation and the sounds wait (`deckLoading` in `FlightGameScreen.tsx`) until the canvas has drawn a few even frames with the displays on them (`onReady`). No 3D, or not within 20 s: the 2D panel, with a notice. |
| Tests | `components/__tests__/a350Cockpit.test.ts` (geometry, lever motion, camera limits, instrument updates), `cockpitLook.test.ts`. |

PR #168's own caveats: some panel pages and switches are illustrative only. Performance and memory on an iPhone were **not yet checked**. Bar button label: **A350 3D** / **2D**.

### Dead or unreachable code from earlier rounds
- `outside/three/a321.ts` and `a321.data.ts` (the user's A321neo replay model, 15 Dec) are now imported only by `replayAircraft.test.ts`. The `LIVERY` comment in `theme.ts` still points at it.

---

## 4. The landing replay as it is now

**#169 replaced #163's native controls with build 82's simpler replay. #170 brought them back on 21 Dec 2026, when the user chose "Restore replay controls".** #169's exteriors stay, and so do #179's zoom and runway camera, now inside the native controls.

- `ReplayOverlay.tsx` holds the controls in native UI: the close button (`landing/CloseButton`), **Technical/Cinematic** (`ReplayMode`), the **•••** menu (`ReplayMenu`: save, **Runway camera** or **Follow camera**, reset camera, show/hide personal best, make/share clip, Share replay (Invite a pilot where the replay is not the pilot's own) through `shareInvite`, so with the sender's name and the invite loop's totals), and play/pause, restart and jump to touchdown (`PlaybackButtons`). It also has the `@expo/ui` `Slider` timeline, in seconds from touchdown with the contact marked, and the height/speed/V/S figures. The controls are SwiftUI in `ReplayTools.ios.tsx`, Compose in `.android.tsx`, and React Native in `.tsx` for the web. A phone in landscape puts everything in one row.
- **Who draws it** (27 Dec 2026, the user: the same scenery as the windshield): `ReplayPicture.tsx` picks Unity on iOS (`outside/unity/UnityReplay.tsx`), in the windshield's own scene, else the web view (`ReplayCanvas.tsx`), which is also the way out where the build's Unity is older than the replay. Both share the clock and commands (`director.ts`), the film (`film.ts`) and the bridge's checks (`picture.ts`); Unity records its own clip. It needs a new iOS build. Not yet seen on an iPhone: its speed, the hand-over from the windshield and back, and the clip are the things to try.
- `ReplayCanvas.tsx` (`"use dom"`) draws the web view's picture on that clock: `playback.ts`'s `Playback` (2.5× slower between −1 s and +1 s, tested in `replayPlayback.test.ts`), the drag, pinch, wheel and double tap (`gestures.ts`'s `ReplayGestures`, #179, over `shot.ts`), and clip capture (`clip.ts`). Native code drives it through `useDOMImperativeHandle` commands (`play`, `pause`, `seek`, `compare`, `centre`, `runway`, `record`), validated at the bridge. Progress comes back through `onProgress`.
- The aircraft is Home's choice, read once by the overlay and passed as `aircraft` to `Replay3D.create`. `Replay3D`'s `MODELS` table sets each exterior's shadow, fuselage middle, main-gear half track and camera `scale` (A320 0.92, A350 1.55). #169 declared the scale but never passed it to `shotAt`; #170 passes it, so the A350 is filmed from further off.
- **Saved replay library** (#166, removed by #169, restored by #170 on 21 Dec 2026, the user's call):
  - The **•••** menu's **Save locally** / **Save privately** action becomes **View replays** once saved; it's hidden when the overlay is opened from the library (`archived`).
  - Signed out, saves go to the device: `components/community/library.ts`, `guest-replays-v1.json`, 12 at most. Signed in, they go to the account through `community("saveReplay")`: 100 at most, private at first.
  - **Without a connection** (25 Dec 2026, the user): the account's own replays are kept on the device too, a file each and their list (`components/community/keptReplays.ts`, pure, tested; `keptStore.ts`), fetched by `ReplaySync.tsx` at launch and by the Replays page, removed at sign-out. Clerk never loads without a connection, so the page then shows the pilot last signed in here (`keptReplays.owner()`), and a save that cannot reach the account goes to the device. Whatever asks Clerk for a token on this page goes through `freshToken` (`offline.ts`): offline, `getToken` retries for minutes. Friends' replays need a connection.
  - `app/replays.tsx` (modal, from **Profile → Fly together → Replays**) lists My replays, On this device and Friends' shared ones. It sets who can watch (Private, Friends meaning everyone in your crews, Public), shares a public link (`/replays?id=`), copies a device save to the account, deletes, and offers **Fly this landing** as a `mode=match` rematch when the save carries a challenge.
  - Server: `server/ranking/replays.ts`, D1 table `replays`. Each recording keeps its `aircraft` (A320 or A350, anything else dropped by the server; tested in `server/__tests__/community.test.ts`), so it replays with the exterior it was flown in, and #180's `taxiSecondsAtTouchdown`, so the taxiing traffic moves in it.
  - **Deployed 21 Dec 2026** (the user asked). Before that, the live Worker had no community routes at all.
    - D1 `raw-data-beta`: `server/schema.sql` was applied after every live table's columns were checked against it. It created `crews`, `crew_members`, `crew_tasks`, `event_results`, `guest_captains`, `event_badges` and `replays`, with their indexes and triggers; no existing rows changed.
    - `raw-data-api` was deployed from this branch at `512b3e2`, then on 21 Dec again for the invite loop (version `37ea75de-c202-4c9d-81bc-d8374de03327`): `main` at `a5e3b91` with `512b3e2`'s `aircraft` field, and on 22 Dec from `main` at `65b9c63` (section 5).
    - Checked live: the weekly board (200), `replay` (404 "missing"), `library` (401 "Sign in first"), the Challenge ranking and the Daily board (200), health OK.
  - #166's other client changes (duel page wording, share button on every report, crew invite links carrying a challenge) stay as #169 left them.

---

## 5. Build, release and environments

- **iOS builds on GitHub's Mac, 28 Dec 2026** (the user, Expo's 15 free iOS builds of the month being used up). `testflight.yml`, run by hand on `main`, compiles and signs with `eas build --local` on GitHub's `xcode-27` runner (Xcode 27.1, as Expo's image for SDK 58) and uploads with `scripts/asc/upload.py`; it takes none of Expo's builds. Expo still keeps the signing credentials, the build number and the App Store Connect key (`ASC_API_KEY_P8`). Its one Actions secret is `EXPO_TOKEN`, a Developer robot's token of final-approach. The logs are public, so the build's own stays on the runner. `npx eas-cli account:usage final-approach` shows what is left of the month's builds on Expo, which start again on the 1st.
- **4.0 release preparation, 27 Dec 2026**. The app version and Expo runtime are 4.0. Git-based iOS builds take the framework pinned in `scripts/unity/check.mjs`: `unity-e683b3f76494` since 28 Dec 2026, the lake's (#230). Pin the new release's tag and digest there whenever `unity/` changes.

- **Latest release, 23 Dec 2026 (evening), newer than the API Worker entry below**: `main` at `1a7361a`, the live interview's quicker reply (#201).
  - API Worker version `20dcddd1-acde-4da5-aed5-1a48f41cee0b` (to roll back: `368aca21-63e8-472b-843d-c8ec1ffe3eb2`, #197's). No table changed.
  - iOS update on `production` (runtime 3.2), group `00770dbb-8cfd-415a-8dea-caa08e1cfa2a`. It reaches every 3.2 build, the external testers' included, with all of `main` since `abf34e1`. Shared links open the app only in builds from 93 on, and the new icon shows only in builds from 92 on: both are native.
  - The quicker reply has not been tried on an iPhone or with the real voices. The Worker's log gives its times, `interview: spoken turn`; before it, a reply took about 6.5 s from the pilot's last word.
- **API Worker, 25 Dec 2026** (the user), newer than every Worker entry here: version `e40a298e-88f5-48d7-b377-a584467c88c2`, from #207's branch at `0fea8cb`, before its merge (to roll back: `20dcddd1-acde-4da5-aed5-1a48f41cee0b`). Checked live: it takes a shared landing scored by the old rules or the new, and refuses one whose g is not the link's. No table changed.
- **EAS project** `@final-approach/runway35`, ID `b26da935-fb2a-43d8-b69b-68031a70eece`. `app.json` `owner` must be `final-approach`. **Never start an EAS build, update or workflow unless the user asks.**
- **iOS builds** need the Unity framework: `npm run unity:fetch` (release `unity-<tree hash of unity/>`), then `EAS_NO_VCS=1`. #166 added `scripts/unity/check.mjs` and `framework.mjs`, which validate the binary and both bridge headers. `app.config.js` sets the ExpoUnity device framework search path during prebuild.
- **GitHub workflows**: `checks.yml` (types, lint, sim, app and server tests, `expo install --check` on every PR), `expo-versions.yml` (weekly), `unity-windshield.yml` (Unity framework), `testflight.yml` (manual, main only: builds, signs and uploads on GitHub's Mac; needs the secret `EXPO_TOKEN` from a final-approach robot).
- **Still to do after #167** (from that PR): the `EXPO_TOKEN` robot on final-approach (session and Actions secret), and the iOS distribution credentials plus `ASC_API_KEY_P8` on the new organization.
- **API Worker** `raw-data-api` (Cloudflare account `bc50da6862148b00360a045fbb294877`, not the connector's): last deployed 23 Dec 2026 with the shared landings (#197) and the liveries on saved replays (#198), the tree of `main` at `0ceefd9`, version `368aca21-63e8-472b-843d-c8ec1ffe3eb2` (before it `401190f8-5933-4119-9db7-243dccc89296`, 22 Dec 2026). D1 has every table of `server/schema.sql`, `shared_landings` included.
  - From a Claude Code session on the environment "Full On", the token is a network secret for `api.cloudflare.com`. Run `CLOUDFLARE_API_TOKEN=proxy-injected CLOUDFLARE_ACCOUNT_ID=bc50da6862148b00360a045fbb294877 npx wrangler@4 deploy` in `server/worker`, a dry run first, and only when the user asks.
  - Before applying `schema.sql`, compare the live tables' columns with it (one `PRAGMA table_info(t)` per table; D1 refuses `pragma_table_info` in a join).
- **Latest TestFlight build, 28 Dec 2026**: **4.0 (101)**, `main` at `2215ed0` (#234), the first built and signed on GitHub's Mac: [the run](https://github.com/msro13/RawDataApp/actions/runs/52256641008), 30 minutes from start to Apple's processing. New since 99: the lake (#230), the A320's stereo sounds and the pilot's calls on final (#231), the engine failure practice in real time (#232) with its controls rearranged and the pilot flying heard (#233). Unity framework `unity-e683b3f76494`, uploaded with `scripts/asc/upload.py` (App Store Connect build `40fd25df-fcf1-4328-9f7a-4471b33de991`), its What to Test set. In beta testing for the internal groups and, sent with `scripts/asc/testflight.py` the same day at the user's word, for the external group **Testers** (approved at once). Not yet tried on an iPhone. There is no build 100: Expo gave the number to a build it then refused.
- The build before, 27 Dec 2026: **4.0 (99)**, the tree of `main` at `cc47b60` (#228): the bigger windshield in the 2D cockpit (#228), Unity's scenery outside the 3D cockpit (#225), the engine failure practice's view on each control (#226), the PM's callouts (#227) and the contact address (#224). EAS build `ace4578c-266b-41a3-9f12-8817977df7d7`, Unity framework `unity-46963259eb8e`, uploaded with `scripts/asc/upload.py` (App Store Connect build `0d8d3d1e-a5a7-4e5c-a134-e14d7260625e`). In beta testing for the internal groups and in the external group **Testers** too (seen in App Store Connect on 28 Dec 2026). Its own code is newer than the 4.0 iOS update below, so it keeps it. Not yet tried on an iPhone.
- The build before, 27 Dec 2026: **4.0 (98)**, `main` at `ab14260` (#223): everything of 97, the valley (#220), the replays in Unity (#221), the lighter A350 (#222), the 3D cockpit's labels (#223), #217 and #219. EAS build `8d9e0d4f-89de-40e7-bf8e-20176f5c157a`, built from git and sent to App Store Connect by EAS Submit (finished). In beta testing for the internal groups only, not sent to **Testers**.
- The build before, 27 Dec 2026: **3.2 (97)**, `main` at `f384375`: runway 35 (#214), the iPhone's airport from scans (#213), Home's briefing and top 3 (#212), the controller in 3D (#215), the A350's handling (#216) and the light mode (#218, which needs a build from here on). Not in it: the valley (#220) and #217. EAS build `c0850c8d-8f10-481b-9667-89dfaae0421c`, Unity framework `unity-8bfa678396f0`, uploaded with `scripts/asc/upload.py` (App Store Connect build `10f885cd-7be6-4df5-b69c-dc032ee565ed`). In beta testing for the internal groups only, not sent to **Testers**; not yet tried on an iPhone.
- The build before, 26 Dec 2026: **3.2 (96)**, `main` at `97a816d` plus #211's two fixes (`89a5f8a`): the paired game controller (#210), offline replays (#209), the portrait cockpit (#208), the stricter score (#207) and the share sheet's top (#206). EAS build `0c550eb8-7d87-4952-b64a-99c814b789a2`, Unity framework `unity-460e586b1e49`, uploaded with `scripts/asc/upload.py` (App Store Connect build `dfacdcd0-2a49-4b57-9b70-7c7243ece073`). In beta testing for the internal groups only, not sent to **Testers**. Not yet tried with a real controller. Build 95 failed on a Swift error in `modules/gamepads` that #211 fixes.
- **Web**: Cloudflare Workers Builds deploys `main` to runway35.com, with a Preview for every other branch. Only `/duel` and Apple's association file pass through its own code (`server/web`).
- **iOS update, 27 Dec 2026** (the user), the first for runtime 4.0: `main` at `4ec37fe`, group `e51bff86-0d69-4888-bfa6-f372e462b463` on `production`. It brings what was merged after build 98: the engine failure practice's view on each control (#226), the PM's callouts (#227) and the contact address (#224). An update reaches only the builds of its own version: 4.0 (98) takes it, every 3.2 build does not. The scenery outside the 3D cockpit (#225) needs a new build; on 98 the 3D cockpit keeps the older one. The live update's 150 files were downloaded and their hashes checked; not tried on an iPhone.
- **The last iOS update for 3.2 builds** (runtime 3.2) is from `main` at `a244f75`, 23 Dec 2026, the black and white memory item cards (#203), group `676df5fc-28cb-4363-9673-36b94520c61f`. Before it, the same evening, group `00770dbb-8cfd-415a-8dea-caa08e1cfa2a` from `1a7361a` (above). Nothing merged since has gone out as an update: it comes with the TestFlight builds, 94 and later.
- **TestFlight**: build **3.2 (93)**, 23 Dec 2026, shared links opening the app (#197) and the liveries (#198): `main` at `0ceefd9`, EAS build `b4ebad68-5b16-406a-b763-8dd150e52e80`, Unity framework `unity-460e586b1e49`, uploaded with `scripts/asc/upload.py` (App Store Connect build `c43ae020-0494-412a-8c28-41ad9f314bac`). In beta testing for the internal groups and in the external group **Testers** too (seen in App Store Connect on 28 Dec 2026). The first with `applinks:runway35.com`: the App ID has Associated Domains and the provisioning profile is new (`2XQV294JA5`). Not yet tried on an iPhone when it went out.
- The build before, **3.2 (92)**, 23 Dec 2026: the landing report (#187), the A320's 3D cockpit with its loading screen, wider levers and rudder knob (#188, #193), the callouts (#190), the engine loop (#192), Home's colour blooms (#186) and the new app icon (#194). Built from #194's branch (`main` at `1c14fa9` plus the icon); `main` at `f8dae52` differs from it only in the plan document, as #171's merge kept `main`'s cockpit. EAS build `407a7d09-87f9-435c-9939-25d3aaf35bfa`, Unity framework `unity-460e586b1e49`, uploaded with `scripts/asc/upload.py` (App Store Connect build `c3335fc7-49ae-488b-9e95-3926648413f0`). In beta testing for the internal groups; not sent to the external group **Testers**. Build 91 was cancelled on EAS for the icon.
- Before that, **3.2 (90)**, 22 Dec 2026, the live command interview (#183) and the engine on a phone's speaker (#173): the tree of `main` at `a95314d`, EAS build `cd065b6e-aac3-4c76-99b0-080f8471703d`, Unity framework `unity-460e586b1e49`, uploaded with `scripts/asc/upload.py` (App Store Connect build `8e734d69-0daa-4367-a8d9-50ef43713f45`). In beta testing for the internal groups and, sent with `scripts/asc/testflight.py` the same day at the user's word, for the external group **Testers**. The live interview had not been tried on an iPhone when it went out (section 6).
- Before that, **3.2 (89)**, 22 Dec 2026, from `main` at `65b9c63`: EAS build `810cf33c-8fcd-4cfe-9af8-b8287784715c`, Unity framework `unity-460e586b1e49`, uploaded with `scripts/asc/upload.py` (App Store Connect build `fac71e51-6640-478c-ac1b-d4a9cc90f264`). In beta testing for the internal groups and for the external group **Testers** (`0e7ad5b5-799e-460f-91c5-80a577d51eaa`), whose public link is the one Get Runway 35 opens.
  - `scripts/asc/testflight.py` sends builds to Testers, and to the app's only external group if that one goes too (#177); this version sent build 89.

---

## 6. Verification status of `main` at `a95314d`

| Check | Result |
|---|---|
| `npx tsc --noEmit`, `npm run lint` | pass |
| `npm run test:app` | 558/558 |
| `npm run test:sim` | 437/437 |
| `npm run test:server` | 92/92 |
| Web and iOS bundles | export |
| Web preview (Chromium, 393×852): a landing's replay | play, pause, jump to touchdown, runway camera, zoom, reset, orbit, save on the device, watch again from Replays |

**Not verified anywhere yet:**
- The live interview on an iPhone: the voice and the microphone taking turns in one audio session, on the speaker and over Bluetooth; whether 5 s and 2 s (1.4 s after a finished sentence) feel right; how long the fleet manager takes to answer, before and after the spoken turns of 23 Dec 2026 (the Worker logs their times: `interview: spoken turn`), which need the API Worker deployed and an app update; the word at the answer's end ("Right.") coming as the microphone closes.
- The native replay controls and #181's native controls on an iPhone.
- On an iPhone: startup, Home carousel, flying and replay on **both** aircraft against build 82. Controls, frame rate, cockpit alignment.
- A350 deck performance and memory on device.

---

## 7. Open issues and risks found reviewing #168/#169

Judgement calls; none of them breaks the build.

1. **A user decision was reverted without a record.** #169 removed the native replay controls (the user's choice of 18 Dec 2026) as part of "restore build 82". The user had them restored on 21 Dec 2026 (#170). The library of #166 came back the same day.
2. ~~Production runs unmerged server code.~~ Closed on 22 Dec 2026: #170 merged, the Worker deployed from `main`.
3. **Bundle size.** New 3D data is inlined into JS: `outside/three/a320.data.ts` 4.3 MB, `cockpit/a350.data.json` 3.1 MB, `cockpit/a320.data.json` 1.2 MB and `a320Cabin.data.json` 0.8 MB, `a350.data.ts` 1.4 MB. On top of that, `a321.data.ts` (0.5 MB) is dead. This affects OTA update size, web load and DOM-component start-up.
4. **The A350 opens in 3D**, a web-view cockpit and the heaviest view in the app, in every kind of flight.
5. **CLAUDE.md conventions not followed in #169** (documented rules):
   - Hex colours inlined in `LandingCoach.tsx` and `AircraftSelector.tsx`. CLAUDE.md says to take values from `theme.ts`.
   - The dated decision comments heading `Onboarding.tsx` and parts of `FlightGameScreen.tsx` were deleted, not updated.
6. **Dead code to clean up**: `outside/three/a321.ts` + `a321.data.ts` + their test, `LIVERY` in `theme.ts` (A321 livery no longer drawn), and `scripts/aircraft/bake.mjs` (A321 bake).

---

## Where CLAUDE.md is now wrong

Update these the next time CLAUDE.md is touched, or ask the user first if a feature should come back instead:

| CLAUDE.md says | Actually on `main` |
|---|---|
| The replay's aircraft is the user's A321neo (`a321.ts`), in the app's livery | A320 (`a320.ts`: Lufthansa, Vueling) or A350 (`a350.ts`: Delta, Iberia), by the Home choice. The A321neo model is unused. |
| The aircraft choice is A321 or A350, a compact switch on Home's greeting, A321 by default | A320 or A350, each in two liveries, a rotating carousel above Home's sheet, Lufthansa's A320 by default. |
| The 3D cockpit draws `interior.ts`'s cabin | The A350's own deck (`a350.ts`), at stations, with live glass. It opens in 3D. The A320's is the user's model (`a320.ts`), behind the 3D button. |
| Onboarding: "Can you grease an A320?", Fly; "How to land" card before the first flight | "Your first landing", Start landing; the `LandingCoach` lesson (`lesson.ts`) on the first unranked training landing. |
| (nothing about) the replay library, crews' replay sharing (#166) | On `main` since #170: Save in the ••• menu, Profile → Replays (section 4). |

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
