# Plan: A320 simulator training session, EGKK → EGSS (desktop web, "watch" mode)

Status: approved on 2026-10-02. This is a living document: when a decision changes, update it here.

## Context

**Why.** The aim is to turn Flight Train from a "fly the PFD" game into a faithful re-creation of an airline full-flight-simulator session that **runs by itself**. A virtual crew flies an A320ceo (CFM56-5B) from London Gatwick to London Stansted. The user follows it in a desktop browser, as if sitting in the jump seat.

The sector covers:
- pre-flight setup from cold & dark, with checklists;
- normal before-take-off items;
- SID, route and STAR;
- an RNP APCH LNAV/VNAV in managed FINAL APP;
- a go-around because the crew is not visual at the minimum;
- an ILS after the ILS is reported back in service;
- a manual landing, then taxi, parking and securing.

Every action, callout, limit and value comes from the documents the user will supply: FCOM, FCTM, QRH, checklist, charts, sample OM-A and OM-C, and cockpit posters.

**Today (reusable).** An Expo SDK 55 / RN 0.83 / TypeScript app. It is an Android preview build with OTA updates, and web output is already configured (`react-native-web`, metro, static output). It contains:
- The A350 **Task Sharing** module (`data/tasksharing.ts`).
- The A350 **Flight Game**:
  - point-mass flight model with Airbus normal law and protections, engines with ratings, spool and detents, ISA and compressible CAS, ground contact;
  - PFD components;
  - touch controls;
  - headless physics tests (`npm run test:physics`).
- `research_notes/…/real_a320_*.md`, which already holds A320 FBW law and CFM56 data, taken from the FlyByWire A32NX code.

**Missing.**
- A320 aircraft profile; flaps, gear, spoilers and reversers; wind; take-off and landing phases.
- Geography and navigation data.
- FMS, AP/FD, A/THR, FMA.
- ND, ECAM, MCDU, FCU.
- Systems model.
- Crew, procedures and ATC engine; audio.
- 3D outside view; cockpit panels.
- Session player.

## Decisions (from the Q&A)
| Topic | Decision |
|---|---|
| Aircraft | **A320ceo, CFM56-5B** |
| User role | **Watch only.** The AI crew does everything. No prompts, no hand-flying, no scoring. |
| Before-take-off items | Normal items only: briefing/review, T.O CONFIG test, cabin report, line-up checklist. No failures. |
| Platform | **Desktop web browser**, built from the **same Expo app** (web export). |
| Hosting | **Private, login-protected site.** Default: Cloudflare Pages + Cloudflare Access, free for small teams. |
| Repo | **`msro13/Flight-Train` made private** before any proprietary content is committed. Raw PDFs are never committed. |
| Language | English |
| Cockpit | **Full:** 2×PFD/ND, E/WD, SD, FCU + EFIS CPs, 2×MCDU, ISIS. Overhead, glareshield, main panel and pedestal **built from the user's cockpit posters, with live overlays**. |
| Outside view | Synthetic 3D (three.js): runway, markings, approach and runway lights, cloud base, visibility, simple terrain. |
| Viewer aids | **Live SOP tracker** (current flow or checklist, CM1/CM2 and PF/PM badges, FCOM/OM refs) and **subtitles + R/T log**. |
| Length | **Condensed, about 45–60 min.** Busy phases run in real time, quiet ones compressed. Chapters, pause. |
| Start | **Cold & dark** at the EGKK stand. |
| Taxi | **Time-jump.** Taxi flows and checklists play while the aircraft cuts from stand to holding point, and from runway exit to stand. |
| Weather | **One fixed script:** METAR, TAF, ATIS and NOTAMs. |
| NPA | **RNP APCH LNAV/VNAV, managed FINAL APP.** The NOTAM says ILS U/S. After the go-around, ATC reports the ILS restored. |
| Go-around | **Not visual at DA.** Cloud base sits between the ILS DA and the LNAV/VNAV DA, with RVR above both approach-ban values. |
| End | Manual landing (CAT I, AP off near the minimum), roll-out, vacate, time-jump taxi, PARKING and SECURING checklists. **The session then simply ends.** |
| Crew | **F/O is PF** and the Captain is PM. The Captain taxis and keeps CM1-only duties; transfers of control follow OM-A and FCOM. |
| Charts | **EFB pane with the user's real chart pages**, following the phase. Private site only, and only if the chart licence allows. |
| Voices | **AI-generated**: one TTS pass, with distinct voices for CAPT, F/O and each ATC unit. Aircraft aural alerts are synthesised. |
| Flight data | **Generated, plausible** OFP, loadsheet and T/O performance (FLEX, V-speeds). Marked "training only". |
| Company manuals | **Airbus policy for now.** The OM-A and OM-C are not provided yet, so the FCOM and FCTM stand in for them. Every OM-dependent item (stabilisation gates, callouts, minima and approach-ban policy, transfer of control) is flagged in the extracts to revisit when they arrive. |
| A350 modules | **Task Sharing unchanged.** The A320 session is a new home-screen card, shown on web only. |
| Flight game | **Flies the A320** (decided 5 Oct 2026): the session's profile, so it has slats/flaps, gear, speedbrakes, reversers and autobrake. Pedestal-style speedbrake, thrust (with reverse) and flaps levers, a gear lever with the LDG GEAR lights, autobrake LO at the start. The ground spoilers are armed with the speedbrake lever (decided 26 Oct 2026): a firm click at the RET detent, and pulled up past it a step into ARM, towards the poster's GND SPLRS ARMED placard, with a firmer click and the GND SPLRS ARMED memo; pushed back down it steps out of ARM and disarms them (a little hysteresis, so a resting thumb does not flick it). The A350 profile stays in the code, bit-for-bit unchanged. Headless twin: scenario `a320-game-approach` (its pilot arms the ground spoilers with the gear). |
| Flight game autoflight | **The game runs the session's autoflight** (decided 26 Oct 2026), set up for a raw-data approach flown by hand (FCTM NO-120): AP, FDs and A/THR off, the FPV on (TRK-FPA) with the runway track selected on the FCU, the go-around altitude 3,000 ft, go-around thrust reduction at 1,500 ft and no go-around acceleration altitude, so a go-around always starts in SRS and holds it until the go-around altitude is captured (decided 26 Oct 2026, the user: always SRS) (`gameAutoflight` in `sim/headless/scenarios.ts`). The selected track shows as the blue index on the heading scale (its value at the scale's end when out of view) and as a blue line up from the horizon at that track, after the user's cockpit photo: with the bird's tail on it the aircraft flies the runway track. Thrust levers to TOGA with the flaps out start the go-around: the FDs come on in HDG-V/S, so their two green bars replace the FPV (estimate from Airbus practice; check against the FCOM when the FMGS go-around section is extracted), in SRS and GA TRK, with the A/THR armed (MAN TOGA). The FMA shows the autoflight's modes: MAN thrust white in a white box with LVR CLB flashing under it, active modes green, armed blue, a new mode boxed white for 10 s, AP / FD / A/THR in the last column (A/THR blue while armed, white when active). The game's reset, close and sound buttons move to the approach capability column, blank in the game. Levers back in the CL range then make the A/THR active, as on the aircraft; to idle disconnects it. The speed trend the SRS and speed laws read is the CAS rate smoothed over 1.5 s, as the PFD's trend arrow (decided 6 Nov 2026, the user saw the go-around FD pitch bar jump): raw, each gust's step in airspeed moved the bar by up to 6° (light turbulence) or 12° (moderate) in a frame; now at most 0.16° and 0.32°. |
| Flight game layout | **The user's layout, with controls cut from the Airbus A350 cockpit poster** (decided 6 Oct 2026). Phone portrait, redesigned in Figma (decided 8 Oct 2026): the PFD on the top 51.5% of the screen, laid out as for 59% (scales full length; the heading scale and DME distance move up into view), then the ECAM strip across the full width down to 59% (slats/flaps display, the LDG GEAR lights, the memos, the N1 dials); below it, the thrust quadrant on the left, stretched to the full height for a longer travel; on the right, the speedbrake, flaps and gear levers in a row over a wide sidestick panel. The iPad portrait keeps the earlier arrangement: on the left, the ECAM strip over the speedbrake and the thrust quadrant; on the right, the flaps and gear levers over the sidestick. The plates and moving parts are in `assets/pedestal`, rebuilt from the poster PDF with `scripts/poster/build.py`. Landscape: a square PFD between the two groups. Controls (decided 26 Oct 2026): the sidestick reaches full deflection 64 dp of thumb travel from where the thumb lands, on each axis (less on a small panel, at most 85 % of the half panel); past the stop the neutral point follows the thumb, so coming back leaves the stop at once. A travel scaled to the panel (170 dp, then half the panel) left a thumb landing off-centre short of the stop at the panel's or the screen's edge. The stick moves on the UI thread like the thrust levers, so the knob no longer stutters while the JS thread runs the simulation. Fine control near neutral is the flight model's stick shaping. The thrust levers move on the UI thread (Reanimated, a dependency since the first commit, so no native change), so they follow the finger while the JS thread draws the displays; from IDLE to TLA 18° (approach thrust is about 9–14°) the travel is 30 % longer than the TLA scale and above it shorter in proportion, the plate stretched to match so the CL and TOGA marks stay with the grips. Decluttered (decided 6 Nov 2026), after the user found the web version cluttered: in portrait a slim black bar above the PFD holds the runway, the tower wind and the game buttons (sound, reset, close), so the instruments show only the aircraft; in landscape, where height is short, the buttons stay in the FMA's blank approach capability column. The speedbrake, flaps and gear levers carry a caption with their position in words, part of their touch area (RET, ARMED in green, SPD BRK in amber; FLAPS 0 to FULL; GEAR UP, GEAR DN in green, red with the L/G GEAR NOT DOWN warning); the sidestick panel marks neutral with a crosshair and a ring; the build's code moved from the pedestal to the setup screen. Sensitivity (decided 6 Nov 2026, the user found the stick very sensitive): the setup screen's STICK SENSITIVITY scales the thumb travel to the stop, Low (the default) 1.5 times the 64 dp, Normal 1, High 0.75; the stick stays linear and the flight law shapes it. The attitude sphere draws no line where the pitch scale ends (removed 6 Nov 2026, the user: not on the aircraft; they stayed level in a turn). |
| Flight game start | **Chosen on a setup screen before the game** (decided 6 Oct 2026): the distance on final where the aircraft joins the localizer (2–20 NM) and the intercept angle (0°, established, to 90°) on the platform's native pickers (`@react-native-picker/picker`; app version 1.3.0, as it adds native code), the side to join from (left or right), and a map drawn in the app that shows the result: **the A350 navigation display in ARC mode**, after the user's cockpit photo (decided 11 Oct 2026; it replaces the earlier approach chart). Heading up, with the compass arc, range rings, the route the aircraft will fly in green (on its heading to INTCPT, a fly-by turn onto the localizer, FF where the glideslope meets 3,000 ft, RW at the threshold), the localizer course outside the joining point in magenta, the top lines (GS and TAS, the wind at the aircraft with its arrow, ILS09 and LDG 09 \| DRY-6, the TO waypoint's bearing, distance and ETA on the ground speed) and the vertical display with the same route in profile. The range (10, 20 or 40 NM) is the smallest that shows the runway; where the area is too short for both the vertical display and a legible compass (an iPhone, under the wheel pickers), the map takes it all. Plain views and B612 Mono, like the PFD: `components/flightgame/setup/NavDisplay.tsx`. Joining at an angle, the aircraft starts 3 NM before the intercept point. Height is 3,000 ft or the glideslope's at the intercept point, whichever is lower; configuration and speed follow the distance and the SOP's decelerated approach (PRO-NOR-SOP-18-B p.536-538): clean from 11 NM, CONF 1 at S, CONF 2 at F with the gear down (it goes down once the flaps are at 2; decided 26 Oct 2026), CONF 3 with the gear at F, CONF FULL at VAPP inside 4 NM; the ground spoilers are armed with the gear down (SOP: when the flaps are at 2), the speedbrake lever then starting in ARM. `gameStartPlan` in `sim/headless/scenarios.ts`; without a choice the start is as before. |
| Flight game quick setup | **A few quick questions the first time, then the setup screen with the last choices** (decided 6 Nov 2026, the user: a form of questions answered with a tap, nothing to type, interactive and fast). Until a first approach has been set up, the game opens on the quick setup: one question per screen, answered with a tap that moves on to the next (where the aircraft joins the localizer, 3 to 20 NM, each with the configuration it starts in; the intercept angle, 0°, established, to 90°; the side, left or right, not asked when established; the tower wind, each preset with its head or tail and cross components on runway 09; the turbulence), with Back, Skip, progress dots and the navigation display redrawn with each answer. Then a Ready card in words (where, heading, altitude, configuration and speed, the weather) with Start approach, and Fine-tune, which opens the setup screen with those answers. The stick sensitivity is not asked (Low, the default, until changed on the setup screen). On a phone held sideways the question card is tighter, and its answers scroll where a window is too short for them. The choices are kept when the quick setup ends and on every change on the setup screen: on the web in the browser's `localStorage` (per site and browser), in the app as a small JSON file in the document directory through `expo-file-system` (already part of Expo, so no new build); the wind is kept as its tower text, so a change to the presets keeps what still matches. From then on the setup screen opens with the last choices, and its Quick setup link asks the questions again. Its navigation display is larger (decided 6 Nov 2026, the user asked for 25 %): drawn 1.25 times its legible size where the width allows (`zoom` on `NavDisplay`, at least 860 design units across), with a tighter panel below whose summary drops its first line, which repeated the pickers; on a phone the map is about 30 % taller and its drawing about 30 % larger. Shared by both twins, in `components/flightgame/setup/`: `QuickSetup.tsx`, `SetupFlow.tsx`, `choices.ts`, `describe.ts`, `store.ts` (app) and `store.web.ts`. |
| Task Sharing: the user's procedures and history | **Editable by the user, kept on the device, with a saved history** (decided 11 Nov 2026; the user: every airline adapts the Airbus task sharing, so testers must be able to change who does an action, add and delete actions, and delete a checklist such as the after-takeoff/climb one, and keep their practice and quiz results; the user chose roles and add/delete over a full editor with renaming and reordering, the device plus cloud sync for storage, to keep the current FCOM-derived content as the editable default in the App Store build, and a progress screen with every run). The default stays in `data/tasksharing.ts`; the user's changes are `Overrides` (`components/tasksharing/procedures.ts`: a role per item ID where it differs, deleted item IDs, deleted phase IDs, added items with the section and the default item they follow), applied on top, so the default is restorable item by item, phase by phase or entirely, and a new version of the default keeps the changes by ID. Browse has Edit: a three-way role choice under each action (CM1 / Both / CM2, or PF / Both / PM), delete and restore (deleted actions stay struck through while editing), Add action at the end of a section (action, response, condition, role), Reset this phase and Delete this phase; the phase list shows "edited", the deleted phases with Restore, and Reset all. Practice and Quiz run over the user's procedures and can be opened for one phase from Browse. Every practice session (saved when all items are graded, or with what was graded when the phase is left or reset) and every finished quiz (all phases or one) is a `Run` (`history.ts`); Progress (`app/tasksharing/progress`) shows the quizzes over every phase as bars, and per phase the best and last practice and quiz results, the phases not yet practised, and Clear history. Storage: one JSON text each (`stores.ts`, `components/storage/textStore.ts`: a file in the document directory in the app, localStorage on the web), read as an external store so the web's static page and its first render agree. Both twins (the iOS screens in Liquid Glass; the iPad's split view hands a deleted phase back to the list). The cloud sync of the same data (per device, in the beta database) follows once the Cloudflare token is on Expo. App version 1.6.0 (no native change: the new version marks the feature for TestFlight; the beta-data work, which adds native modules, takes the next one). The iOS glass (`components/ios/Glass.tsx`) follows Expo's guidance for `expo-glass-effect`: both availability checks, a solid surface with Reduce Transparency, no clipping of a glass view from outside. First seen on a device as an internal TestFlight build (the user: no Mac, and Expo's cloud simulator is not enabled on the account). |
| Flight game setup look | **Paper: ivory and ink, clay for the one action, always light** (decided 11 Nov 2026; the user asked for a neat, clean, modern look in the style of Anthropic's interface and chose, from three mocked-up concepts, "Ivory" over a warm charcoal and a card-less briefing sheet, for the setup screen, the quick setup and the menu, the same whatever the phone's appearance setting). `PAPER` in `components/flightgame/theme.ts`: background `#F4F3EE`, white cards with hairline edges `#E3E0D6`, ink `#1F1E1D` for text and the selected option of a segmented control or answer tile, `#6E6A62` for labels, clay `#B2552F` for the Start button (ivory text, 4.7:1) and `#A64D28` for clay text and icons (5.1:1); titles in the platform's serif (Georgia on iOS and the web, the system serif on Android); values in B612 Mono. The navigation display stays a black instrument, in a 3 pt dark bezel on the paper. The game and its displays keep the dark `UI` palette; on iOS the Liquid Glass panels sit on an ivory backdrop with a warm glow, and the Start button is clay-tinted glass. On the web the browser's theme colour follows the screen in front (`setup/useThemeColor.ts`: paper on these screens, black in the game) and the pickers' dropdowns are forced light. The menu's title became the app's name, Raw Data Flight, with monochrome icons in place of the emoji. |
| Flight game ND | **A navigation display in the game, swapped with the PFD** (decided 6 Nov 2026, the user: the final approach, or the knob to ILS for the classic needles; the phone has no free room, so the user chose a swap). A swipe across the display, either way, puts the ND in the PFD's place and back, sliding in from the side the finger left (decided 7 Nov 2026, the user: a swipe, no button; it replaced a PFD/ND button); two page dots in the top bar (in landscape under the game's buttons) show which is up, and a tap on one turns the page too (for VoiceOver). In a landscape window wide enough for both as squares of 360 pt or more beside the controls (an iPad, a desktop browser) the two show side by side, with nothing to swipe. Under the ND, the EFIS panel's mode knob (LS, NAV, ARC: the user chose these three, not VOR and PLAN) and range knob (2.5, 5, 10, 20, 40 NM: the A320's 10 to 40, and below them 5 and 2.5, decided 7 Nov 2026, the user wanting the final approach much bigger on the map; it starts at 10): a tap on a knob turns it on, a tap on a legend turns it there. After the A320's ND, heading up: ARC (a 100° compass arc, the range to the arc, rings at its quarters), ROSE NAV (the full rose, the range across it), both with the map inside the compass circle and the route from the start in green (INTCPT, FF with its altitude constraint, RW, the fly-by turn onto the localizer), the localizer course outside the joining point in magenta, the runway, the TO waypoint (the first not yet abeam) with its bearing, distance and ETA; ROSE LS (the magenta course pointer with the deviation bar between its dots, 2 dots = 2.5° as on the PFD, the glideslope scale and diamond on the right, ILS1 frequency, CRS and ident top right, the DME distance bottom left). The game's runway is fictitious, so its ILS frequency (109.50) and ident (IFT) are made up. Ground speed, true airspeed and the wind (smoothed over 3 s, estimate) top left, the selected track as a blue triangle, the track diamond. The compass, the map and the course pointer are drawn once and turned and slid with the aircraft on the UI thread, like the PFD's moving parts (60 fps in Chromium at 6x CPU throttle in each mode). `components/flightgame/nd/` (`GameNavDisplay.tsx`, `EfisPanel.tsx`, `route.ts`, and `draw.tsx`, the drawing shared with the setup screen's map). **A first-time hint** (decided 11 Nov 2026, the user: it should be clear that a swipe brings the ND): 1.5 s into each of the first three approaches, until the first page turn, a pill at the foot of the PFD says "Swipe left for the navigation display" with cyan chevrons drifting that way, for 9 s; on the ND the first time, "Swipe right for the PFD" for 5 s. It takes no touches (`SwipeHint.tsx`; what was seen is kept on the device by `hints.ts`). |
| Flight game outside view | **A windshield strip over the PFD, always on** (decided 7 Nov 2026, the user: a small window to see the fog, or the runway approaching the threshold, without great detail; the user chose it always on, the PFD a fifth shorter, over a third swipe page). Portrait: the strip between the top of the screen and the PFD, the top bar's text and buttons drawn over its sky; landscape: above the PFD in the centre (a quarter of the height); side by side, the room above the two displays (at most a third of their width). Drawn on a 2D canvas (`components/flightgame/outside/scene.ts`) from the aircraft's position and attitude: the sky and the grass cut by the horizon as it pitches and banks; the runway (45 × 3,000 m) with its threshold stripes, touchdown zone, aiming point and centreline; the approach lights (a 900 m centreline with a crossbar at 300 m), the green threshold lights, the white edge lights every 60 m; the PAPI left of the aiming point (transitions 2°30′, 2°50′, 3°10′, 3°30′: two white, two red on the path). The view looks 5° below the nose, 50° across (estimates, so the runway on a 3° path sits mid-strip). Fog (Koschmieder: 5 % contrast left at the visibility; the lights carry half as far again, the RVR being read from them, and glow when the visibility is under 3 km); under a cloud base the sky is overcast and over its ragged last 60 ft the view goes grey. **Weather chosen in the setup** (decided 7 Nov 2026, the user): a new quick-setup question and a VISIBILITY row on the setup screen (both twins), saved with the choices: Clear (10 km), Haze (cloud 1,000 ft, 3 km), Minima (cloud 200 ft, RVR 550 m: the CAT I decision height) and Fog (cloud 100 ft, RVR 300 m: most likely a go-around); heights above the runway. On the web the canvas is drawn every animation frame from the live values, at 1.5 pixels a point, every other frame for 4 s where frames come late; in the app it is an Expo DOM component (a web view; `react-native-webview` is a dependency) sent the pose 30 times a second (untested on a device). Chromium at 6x CPU throttle, which draws canvases in software: 49–51 fps (58 at 4x); Safari draws them on the GPU. **Portrait: the windshield to the top of the screen** (decided 11 Nov 2026, from the user's sketch on a screenshot: the black round the top of the PFD and the black bars at the top and the bottom of the screen should be outside view, cut at angles like an aircraft's windshield). The view runs from the top edge of the screen, under the status bar's place and the game's bar, down to the glareshield's edge over the displays (`PFD_SILL` in `pfd/PFD.tsx`, geometry in `outside/sill.ts`): level above the FMA, falling away at 0.82 to both sides round the tops of the speed and altitude scales, with a grey edge and a soft shade. It is one canvas lying over the top of the displays' box, clear below the edge, so the PFD and the ND slide under it; the ND starts below the edge. The FMA is compact in portrait (27-unit text instead of 35, its five columns drawn closer under the edge). The status bar is hidden in the game by the route's options (`app/flightgame/_layout.tsx`, with `UIViewControllerBasedStatusBarAppearance` true: React Native's StatusBar did not hide it on iOS 26), the other screens set their style the same way. The instruments and the controls sit lower by the home indicator's inset, less 14 pt that stays pedestal plate (a thumb there would start the swipe home). The web has no safe area insets, so `inset=59,34` (top, bottom) on the game's address lays it out as on such a phone, for pictures. |
| Flight game speeds: VLS and GS mini | **VLS and the ground speed mini as the FCOM and FCTM give them** (decided 7 Nov 2026, the user: read thoroughly and implement them; extract `docs/extracts/systems/speeds.md`). VLS (FAC, `sim/aircraft/speeds.ts`): 1.13 VS1g at take-off and after a touch and go until one step of flaps is retracted (extending a step keeps it), then 1.23 VS1g, 1.28 VS1g clean (FCOM PRO-SUP-10 p.799); higher with the speedbrakes out; at take-off at least the lower of V2/1.05 and 1.05 VMCA max certified (112 kt, the LIM-13 table's highest, p.1017), V2 from the PERF data. Not modelled, both documented in the code: the Mach correction above 20,000 ft (a 0.2 g buffet margin; the model has no buffet boundary) and the VMCL floor (no figure in the FCOM; VLS stays far above it at the game's weight). Ground speed mini (FMGS, `vappTargetKt` in `sim/autoflight/laws.ts`): in the approach phase with managed speed and the flaps lever in the landing configuration (FULL), the target is VAPP TARGET = GS mini + the headwind the ADIRS measures now, GS mini = VAPP − the PERF APPR (tower) headwind along the runway; at least VAPP (a tailwind, or less wind than the tower's; a tower tailwind counts as none) and at most VFE − 5 (FCOM PRO-SUP-10 p.802; FCTM NO-110 p.166-167). The measured headwind is along the heading, smoothed over 1 s (estimate: the FCTM's "instantaneous wind", filtering not stated), so the target follows the gusts and the stronger wind aloft and comes down to VAPP near the ground. Below 700 ft RA VAPP and the wind are memorised: new entries no longer count (FCOM DSC-22_30). In CONF 0–3 the target stays green dot, S or F; a selected speed has no GS mini. The game enters the tower wind of the setup (without the gusts, FCOM PRO-NOR-SOP-16 p.519) as the PERF APPR wind and starts in CONF FULL at the VAPP TARGET. The go-around SRS target is the speed at engagement or VAPP, whichever is higher, at most VLS + 25 kt with both engines (FCOM DSC-22_30; it was VLS + 15). The PFD shows the speed target as an open triangle on the speed scale's edge, magenta when managed (SRS too) and cyan when selected, sliding with the tape; off the scale its value shows above or below it. Tests: `sim/autoflight/__tests__/gs-mini.test.ts` (the FCTM example, gusts, the A/THR in a 40 kt headwind holding GS mini, the 700 ft memo, the go-around speed, the VLS rules). |
| Flight game wind | **Wind, gusts and turbulence** (decided 26 Oct 2026), so the game trains raw-data handling: in still air an aircraft established on the ILS flew it hands-off to the runway, which no longer happens. The setup screen offers tower winds for runway 09 (calm; 090/10; 060/12, the default; 130/15G25; 180/15; 360/20G30; 150/25G35; 270/10, the tailwind limit; 230/12) and the turbulence (none, light, the default, or moderate); on iOS as menus, elsewhere as pickers. `sim/world/wind.ts`: the surface wind at 10 m, stronger with height by a power law (1/7, about 1.6 times at 1,000 ft) and veered 20° by 2,000 ft (the gradient near the ground, FCTM NO-170 p.209); gusts along it, 2.4 standard deviations to the reported peak; Dryden low-altitude turbulence (MIL-F-8785C: σw = 0.1 × W20, 15 kt light and 30 kt moderate) in u, v, w and roll, the gusts finer than the wing averaged out; seeded, a new seed for each approach and reset. The state carries the wind (`windN`, `windE`, `windU`); the integrator moves the aircraft over the ground, turns a change of wind into a change of airspeed, path and heading (inertia), keeps the attitude through a vertical gust (α takes it), holds the path over the ground in the pitch law, lets the lateral law take out half a rolling gust (estimate), rolls out at the ground speed, and, with no rudder modelled, touches down lined up with the track. Still air is bit-for-bit as before, for both aircraft. `sim/aircraft/kinematics.ts` gives the motion over the ground: the FPV sits by the drift (its tail over the ILS course when tracking the localizer, FCTM NO-120 p.173) and turns with the bank, the track diamond, the inertial vertical speed, the ND's ground speed, wind and drift-turned route. The start heads into the wind so the track is the planned one, on the glideslope over the ground, at VAPP = VLS + a third of the tower headwind, 5 to 15 kt (FCTM NO-110 p.167; FCOM PRO-SUP-10 p.801), in CONF FULL raised by the ground speed mini (see Flight game speeds). The speed trend arrow shows the rate smoothed over 1.5 s (estimate). Headless twin in wind: `a320-game-crosswind` (130/15G25, light, seed 7); its pilot flares firmer in gusts. No app version change: no native code. |
| Flight game sound | **Sound that follows the game** (decided 6 Oct 2026), through `react-native-audio-api` (the Web Audio API on the phone; the browser's own on the web; app version 1.4.0, as it adds native code). Loops whose gain and pitch follow the flight state: the engines (N1), airflow (airspeed), buffet (gear, speedbrakes, ground spoilers), runway rumble, reverse, hydraulics while the flaps or gear move; one-shots for the touchdown (louder with the sink rate) and the gear locks. The warning computers' aural alerts in `sim/aircraft/aural.ts`, tested headless: radio height callouts 2,500, 1,000, 500, 100, 50, 40, 30, 20, 10; RETARD at 20 ft with the levers above IDLE, repeated until IDLE (it replaces the callouts it coincides with); the L/G GEAR NOT DOWN repetitive chime; OVER SPEED as the FWC triggers it (decided 26 Oct 2026; it was VMO + 5 kt only): above VMO + 4 kt or MMO + .006, with the gear not up and locked above VLE + 4 kt (280/.67), with the slats or flaps out above the configuration's VFE + 4 kt, off 1 kt lower (estimate, against chatter in gusts); thresholds from general A320 knowledge, to check against the FCOM when its FWC and PRO-ABN-34 pages are extracted. The ECAM shows OVER SPEED in red with the limit exceeded in blue (-VFE....200), and it sounds the same synthesised continuous repetitive chime as the gear warning (decided 8 Oct 2026, confirmed 26 Oct 2026; a recording was tried and dropped, its licence unconfirmed); EGPWS SINK RATE and PULL UP (mode 1), TOO LOW GEAR (mode 4) and GLIDESLOPE (mode 5, soft and hard); SPEED SPEED SPEED. The repeating ones (the EGPWS alerts, SPEED SPEED SPEED, RETARD) sound at once, then at their interval while the condition holds; the countdown runs on after it clears, so a condition that flickers in gusts is not said more often than its interval (decided 26 Oct 2026). One phrase at a time, the most urgent first. Voices generated offline with Piper and a LibriTTS voice (CC BY 4.0, credited in `assets/sound/CREDITS.md`; `scripts/sound/voices.py`); the engines are the user's A320 cabin recording at approach thrust (decided 26 Oct 2026, the user: the synthesised whine was too high-pitched and too loud), looped by `scripts/sound/engine.py`, quieter (about 9 dB below the old whine and roar on the approach), its pitch only ±5 % from idle to TOGA and its level about 7 dB, following the simulated N1 so they spool up and down with the engines' lag (approach idle to 95 % in about 5.5 s); the other sounds are synthesised (`scripts/sound/synth.py`) until the user's recordings supply real airflow, reverse and touchdown sounds. A button under reset and close mutes it. |
| Flight game pitch | **A C*-like pitch law on the A320** (decided 8 Oct 2026), after the user found pitch extremely sensitive and saw the nose fall back by itself after a pull (15° → 12° → 15°). The stick asks for a load-factor increment, linear as in the FCOM limits, flown as the pitch rate g·Δn/V of a pull-up plus a load-factor term weighted by the classic 240 kt crossover. Pitch rate and attitude are states and α is the attitude minus the path, so a release leaves the attitude where the pilot put it while the path catches up; neutral stick then holds the path (no speed stability: the nose rises as the speed decays, until α-prot). Autopilot and flare-law load factors, α-prot, the high-speed and attitude protections become pitch-rate orders. One stick curve, in the law (`pitchRateLaw` in the A320 profile: a 3 dp dead band, then 0.2 x + 0.8 x³, softer near neutral than the real stick for a thumb without force cue; the flare law's stick authority raised to 38° with it), so the touch sidestick is linear on both axes; α-prot ends at once on a push beyond half the stick's travel (FCOM: 8°). The A350 keeps its load-factor law, bit-for-bit. |
| iOS version | **Branch `ios`: the same app with an iOS-native look** (decided 6 Oct 2026). Shared code, iOS-only parts: the iOS look lives in platform files (`*.ios.tsx`) that only the iOS build loads, so Android and the web keep their code; the only shared change is the game buttons, moved unchanged into `components/flightgame/GameButtons.tsx`. Liquid Glass (iOS 26; a blur before) through `expo-glass-effect`, SwiftUI controls through `@expo/ui`, SF Symbols, haptics; the toolkit is `components/ios/Glass.tsx`. Home: native large title, glass cards. Approach setup: SwiftUI wheel pickers and a segmented side control, glass panels and a glass Start button. Game: reset, close and sound as glass circles. Task Sharing: transparent headers, glass lists and cards, a floating glass toolbar in Practice, glass answer buttons in the quiz. Both libraries were already dependencies of Expo Router, so Android's native modules are unchanged. Tested on the user's Mac with an EAS simulator build (profile `simulator`, no Apple account). |
| iPad version | **On the `ios` branch** (decided 6 Oct 2026). Game: the phone's arrangement re-proportioned for an iOS window at least 600 pt both ways (`tablet` in `FlightGameScreen.tsx`; iPhones, narrow Split View windows and Android keep the phone layout): the PFD at most a square on 52 % of the height in portrait and 48 % of the width in landscape, a taller ECAM strip with its memos, a larger sidestick and buttons, and in landscape the levers sized to their width and centred. Task Sharing: from 760 pt wide the phases are a sidebar with the chosen phase's duties beside them; Practice and Quiz keep a readable width. Approach setup: from 900 pt the navigation display and the controls side by side. Home: two columns from 700 pt. Pointer hover (trackpad, mouse, Pencil): glass buttons lift, list rows highlight. |
| Web version | **The web build on EAS Hosting, to fly on an iPhone without Apple signing credentials** (decided 1 Nov 2026; EAS has none, and builds started from GitHub cannot create them): `.eas/workflows/deploy-web.yml` (manual) exports the site and promotes it to https://raw-data.expo.app. `app/+html.tsx` (decided 6 Nov 2026, the user saw a white band at the top): the page is black, so the status bar area is black in Safari and as a Home Screen app, which opens full screen under an opaque black status bar (`apple-mobile-web-app-status-bar-style` black; translucent with `viewport-fit=cover` would put the screens under the clock, as Expo Router's web safe-area insets are always zero), with its icon and a web manifest in `public/`; no pull-to-refresh, rubber-band or double-tap zoom, and no browser gestures or text selection over the cockpit. On the web each PFD part and control that moves every frame has `will-change: transform`, so Safari moves it as a layer instead of repainting the strips' text. Measured in Chromium at 6x CPU throttle with the stick in use, together with the 60 fps PFD: 34 to 56 fps, long tasks from 53 to 1 in 10 s. |
| App Store release | **The App Store is the main target, built and submitted without a Mac** (decided 10 Nov 2026, the user: joined the Apple Developer Program as an individual). **The product is "Raw Data Flight"** (decided 10 Nov 2026, the user: the App Store name, used everywhere, in full under the icon too): `app.json` `name`, the web manifest and Home Screen title, the privacy and support pages; the bundle ID `com.msro13.flighttrain`, the `flighttrain` scheme, the Expo project `@msro13/raw-data` and the repo keep their names. App Store Connect app: Apple ID 6832934485 (`eas.json` `submit.production.ios.ascAppId`, with the API key's ID, issuer and path `./.asc/`, git-ignored). Build 1.5.0 (4) was refused at processing with ITMS-90683 (no microphone purpose string): react-native-audio-api's `AudioSessionManager.mm` references the record-permission API, so the app declares `NSMicrophoneUsageDescription` through that plugin's `iosMicrophonePermission` option, saying the microphone is not used (it is never requested). Build 1.5.0 (5) installed but crashed as the game screen opened, on an iPhone 15 Pro and an iPhone 13: the heading scales' animated styles called `unwrapDeg` (`components/flightgame/pfd/live.ts`), which was not a worklet, on the UI thread; it became one, and `npm run test:app` (`components/__tests__/worklets.test.ts`) now checks that every worklet in the app calls only worklets (the web runs them on the JS thread, so only a device showed it). Expo builds on its own Macs and uploads to App Store Connect; the iOS signing credentials (Apple Distribution certificate, App Store provisioning profile) are created once by EAS CLI in a cloud session, signed in to Apple with an App Store Connect API key (Admin) that the user stores on Expo as a Sensitive file variable (`ASC_API_KEY_P8`), so the key never goes through the chat; the credentials were created on 10 Nov 2026 (valid to Nov 2027; bundle ID registered by EAS CLI). Assigning the key to the app for EAS Submit needs an Apple ID login in EAS CLI, so it is not stored there: a submission pulls `ASC_API_KEY_P8` into the session's scratchpad (`eas env:pull`), passes it to `eas submit` as `EXPO_ASC_API_KEY_PATH` with `EXPO_ASC_KEY_ID` 855QSDAN34 and `EXPO_ASC_ISSUER_ID` 0a60297f-b58a-4010-8f6b-676b7817fbf2 (team P9325MZT5S, individual), and deletes it after. `ios.infoPlist.ITSAppUsesNonExemptEncryption: false` (standard HTTPS only). TestFlight first (internal testing has no App Review); before the App Store submission, the Airbus-derived content goes: the Task Sharing module (transcribed from an airline's A350 FCOM), the pedestal levers cut from the A350 cockpit poster (redrawn as original art) and the FCOM summary text, with "not affiliated with Airbus" in the app and the listing. The listing's privacy policy and support pages are on the web build, `raw-data.expo.app/privacy` and `/support` (`app/privacy.tsx`, `app/support.tsx`, `components/InfoPage.tsx`): no personal data collected, the setup saved on the device, expo-updates' random installation ID; contact the user's Gmail, the developer not named (decided 10 Nov 2026, the user). |
| Document processing | **In the cloud.** Raw files sit in a second private repo (`flight-train-sources`). Scripts split them with no model tokens, and `doc-intake` agents on cheaper models (Sonnet, Haiku) read only the needed sections. See `docs/intake/README.md`. |

**Defaults assumed (override at review if wrong):**
- Daytime.
- Full UK R/T with real frequencies from the charts and AIP.
- Textbook crew with no errors.
- Where company OM and FCOM differ, the **OM wins** and the difference is logged.
- Session controls: play/pause, speed Auto/1×/2×/4×/8×, chapter jump, back 30 s.
- The camera follows the action: overhead, pedestal or MCDU pop up when the crew works there, and the view can be locked.
- The TTS provider is chosen after a short voice comparison (OpenAI vs ElevenLabs).

## Session storyboard (chapters)
| # | Chapter | Time handling |
|---|---|---|
| 1 | Cold & dark → safety exterior inspection → preliminary cockpit preparation (BAT, EXT PWR, APU, ADIRS) | Flows in real time; ADIRS alignment and the walkaround compressed |
| 2 | Cockpit preparation: overhead scan, MCDU (INIT, F-PLN with SID, RAD NAV, PERF T/O), FCU and EFIS, take-off briefing, ATC clearance, COCKPIT PREP C/L | Real time |
| 3 | Final loadsheet, before-start flow and C/L, pushback, engine start (CFM56 sequence), after-start flow and C/L | Real time; pushback compressed |
| 4 | Time-jump taxi to the 26L holding point (runway from the fixed weather), TAXI C/L, before-take-off items, LINE-UP C/L | Real time over the jump |
| 5 | Take-off (F/O PF; Captain's hand on the thrust levers per OM), SRS/RWY, AP1, thrust reduction, acceleration, flap retraction, AFTER T/O-CLIMB C/L, TA 6000 → STD | Real time |
| 6 | Climb, short cruise, descent preparation: EGSS ATIS with ILS U/S, RNP 22 brief, MCDU arrival, APPROACH C/L | ×4–×8 auto; flows real time |
| 7 | Descent, STAR (hold if charted or cleared), approach phase, RNP final in FINAL APP flown as a decelerated approach (CONF 1 and S at the FAF, landing configuration at VAPP by 1,000 ft: FCTM NO-110 p.160, NO-130 p.176), unless the OM-A requires early stabilisation | ×2 → real time |
| 8 | FINAL APP to DA: "MINIMUM", not visual, "GO AROUND – FLAPS", missed approach | Real time |
| 9 | ATC reports the ILS restored: activate APPR phase, ARR → ILS 22, re-brief, vectors, checklist per SOP | ×2 and real time |
| 10 | ILS 22: AP off near the minimum, manual landing, RETARD, spoilers, reverse, autobrake, 70 kt, vacate, transfer of control to the Captain | Real time |
| 11 | After-landing flow, time-jump taxi to the stand, PARKING and SECURING C/L, end | Real time over the jump |

Chapter start states are **snapshots generated at build time by the headless runner**, so a jump loads instantly and is identical on every run.

## Architecture
```
┌──────────── Presentation: Expo web (RN-web), desktop layout ───────────────────────┐
│ Views: Main (3D outside view + glareshield + main panel with live displays) ·       │
│        Overhead · Pedestal · MCDU close-up · EFB charts   (auto-follow or locked)   │
│ Displays: PFD · ND · E/WD · SD · MCDU · FCU/EFIS · ISIS · RMP/ATC panel overlays     │
│ Poster panels + state overlays · SOP tracker · Subtitles/R-T log · Transport bar     │
└────────── subscribes to SimStore (per-display rate) ▲ ──────────────────────────────┘
┌──────────── Simulation core `sim/` (pure TypeScript, no React, headless) ───────────┐
│ core/       clock (fixed 60 Hz, sub-stepping ×1–×8, pause), store, snapshots, events│
│ crew/       Director (chapter/phase state machine) · Procedure runner (flows, C/L,  │
│             callouts, transfers of control) · CM1/CM2 agents · pilot model (manual  │
│             rotation and landing) · ATC agent · audio cue queue                     │
│ autoflight/ FMS (flight plan, leg sequencing, path, VNAV, speeds, PERF phases, GA,  │
│             ACTIVATE APPR) · MCDU page model · FG (AP/FD) · A/THR · FMA · FCU/EFIS  │
│ aircraft/   profiles (A350-900 from today's `C`, new A320ceo-CFM56) · flight model ·│
│             FBW laws (normal + ground + flare) · systems (ELEC, APU, ADIRS, ENG     │
│             start, FUEL, HYD, lights/signs, XPDR, RMP) · ECAM (memos, SD pages,     │
│             T.O CONFIG) · aural alerts (RA callouts, MINIMUM, RETARD, chimes)       │
│ world/      WGS-84 → local ENU · airports and runways · navaids/ILS · procedures   │
│             (ARINC-424 leg subset) · weather (wind, QNH, OAT, cloud, RVR) · terrain │
└──────────────────────────────────────────────────────────────────────────────────────┘
content/a320/   procedures · atc · nav · scenario · panels (poster hotspot maps) · charts · voice manifest
```
**Principles**
1. **Headless and deterministic.**
   - `sim/` runs in Node for tests: the whole 60-min session in seconds. This extends `sim/aircraft/__tests__/sim.ts`.
   - The same code builds the chapter snapshots.
2. **One command API.** The crew agents act only through commands: switch, knob, lever, MCDU key, FCU, flaps/gear, callout. A future "user takes over" mode therefore costs little.
3. **Data, not code, for content.**
   - Every step has an `actor`, a `trigger`, an `effect`, an expected state, an optional `say` line and a mandatory `ref`.
   - A coverage report compares document steps with implemented ones.
4. **AP and A/THR drive the FBW law.**
   - FG outputs nz and roll demands into the normal law, and A/THR commands thrust within the lever detent.
   - For manual phases, the pilot model moves the virtual sidestick and levers, following the FD.
5. **No whole-tree re-renders.**
   - Each display subscribes to the store at its own rate: PFD/ND/3D view 60 Hz, ECAM 10 Hz, MCDU on change.
   - Static and moving layers are memoised.
   - Flight game (decided 26 Oct 2026): the PFD's moving parts (attitude, scales, FPV, FD bars, V/S needle) move every frame on the UI thread from a Reanimated shared value, shown between the last two 60 Hz simulation steps so they move evenly at any refresh rate; each scale is a strip drawn around its last value and slid to the live one. The rest of the PFD and the ECAM strip refresh at 10 Hz and redraw only what changed (`components/flightgame/pfd/live.ts`).

**Rendering.**
- Instruments and overlays: `react-native-svg`, which renders as DOM SVG on web. If profiling shows SVG can't hold 60 fps, the PFD/ND fall back to Skia.
- Outside view: three.js / @react-three/fiber in an **Expo DOM component** (`'use dom'`). It runs natively on web and could run in a WebView on mobile later.

**Poster panels.** Each cockpit poster is a background image. `content/a320/panels/<panel>.json` maps every control: id, type (pb-sw, guarded, toggle, rotary, selector, lever, display), position, legend rectangles and states. Overlays draw lit or dark legends, switch positions and knob angles, and the live displays fill the poster's screen areas.

A dev-only **calibration page** (`/dev/panels`) is used to place hotspots by clicking on the poster: Claude does the first pass from the images, then refines it there.

**Audio.** A small engine with priority and ducking: aural alerts above ATC above crew lines. A "Start session" click unlocks browser audio.
- Voices: pre-generated clips plus a manifest.
- Chimes: synthesised with WebAudio.

## Content and document pipeline
1. **Confidentiality first.**
   - The user makes the repo private. Until that is confirmed, nothing proprietary is pushed.
2. **Intake** (details: `docs/intake/README.md`).
   - Raw files live in a second private repo (`flight-train-sources`) that a cloud session attaches. They are never committed to this repo.
   - Scripts (`npm run intake:*`, no model tokens) split PDFs into indexed sections, render chart pages and tile posters into `.intake/` (gitignored).
   - `doc-intake` agents (`.claude/agents/doc-intake.md`) on cheaper models read only the sections each task needs and write `docs/extracts/<family>/<topic>.md` in the format of `docs/intake/extract-format.md`. The main session reviews and commits.
3. **Build content** from the extracts:
   - `content/a320/procedures/` (flows, checklist, callouts, transfers of control);
   - `content/a320/nav/`: EGKK/EGSS runways, SID, route, STAR, hold, RNP 22, missed approach, ILS 22, navaids, VAR, cross-checked against the public UK AIP;
   - `content/a320/scenario/egkk-egss.ts`: weather, NOTAMs, generated OFP, loadsheet and T/O performance, chapters;
   - `content/a320/atc/` (UK R/T script);
   - `content/a320/limits/` (OM-A stabilisation gates, OM-C minima, FCOM limitations);
   - `content/a320/charts/`: page images and phase index for the EFB.
4. **Voices.** `scripts/gen-voices.ts` collects every `say` line, hashes text and voice, calls the chosen TTS, and writes to `assets/audio/voice/` with a manifest.
   - The API key comes from an environment variable and is never committed.
5. **Validators.**
   - `scripts/validate-nav.ts`: leg bearings and distances against the charts; constraints consistent.
   - `npm run content:coverage`: document steps vs implemented steps.

**Extraction status** (`docs/extracts/`):
- Reviewed: the normal checklist card, the FCTM normal-operations chapters (take-off, climb and descent, approach general, ILS, NPA, landing, go-around), and the EGKK/EGSS Jeppesen charts.
- What the charts fix for the scenario:
  - EGKK SIDs: WIZAD 4M (26L), WIZAD 4V (26R), WIZAD 1X RNAV 1 (26L); elevation 203 ft.
  - EGSS STARs: DET 2A and LOGAN 2A, both ending in the ABBOT hold, then the runway 22 initial approach (30-2Q). Elevation 348 ft.
  - EGSS runway 22 ILS: DA 548 ft (200 ft); FAF D6.6 ISX at 2,500 ft; RVR 550 m.
  - EGSS RNP Z runway 22: LNAV/VNAV DA 710 ft (362 ft), LNAV MDA 770 ft (422 ft); IF TOTVO, FAF SS22F at 2,500 ft; RVR 1,000 m with approach lights.
  - Weather that forces the go-around: cloud base between 200 and 362 ft above the runway (for example BKN003), with RVR above 1,000 m (for example 1,500 m), so the RNP is flown legally and the ILS succeeds.
  - The charts print no fix or threshold coordinates (only the two airport reference points), so the navigation database takes them from the public UK AIP. Leg types are inferred.
- Sources received in `msro13/flight-train-sources`: the FCOM procedures and limitations volume (PRO, LIM, OEB), FCTM, QRH, the normal checklist card, Jeppesen charts for EGKK, EGSS and EGGW, and the MEL (not needed).
- FCOM drafts (`status: draft`, spot-checked while writing the F/O guide, full review pending): every SOP from flight preparation to securing, the standard callouts (reviewed), LIM, RNP APCH in FINAL APP, FMGS use per phase and FMGS specificities.
- F/O study guide for the session (user request, 2026-10-03): `docs/guide/a320-fo-session/` (Markdown chapters, PDF built with `docs/guide/build.mjs`). Written from the F/O's seat (PF); built only from the extracts, with page refs, OM points flagged. Update it when an extract or decision changes.
- LPC / LST guide (user request, 2026-10-03, from the user's `LPC-A320.pdf`): `docs/guide/a320-lpc/`, same format, F/O as PF. Item order chosen by Claude (the brief gives none). Examiner items covered: the FCOM memory items plus engine fire and engine failure (user's choice). Extracts: `lpc/lpc-brief.md`, `lpc/lpc-charts.md` (LPC chart editions against `CHARTS.pdf`), `charts/eggw.md`, and the `abnormal/` family. Not part of the simulator scenario, which keeps its own weather and NOTAMs.
- Still to come: the FCOM systems description volume (DSC, the user uploads it next), the cockpit posters, and later perhaps the OM-A and OM-C (Airbus policy stands in meanwhile).
- Open questions from the FCTM, to settle once the FCOM and OM-A are in:
  - take-off FMA strings, AP engagement height, thrust reduction and acceleration altitudes;
  - the go-around flow and callouts;
  - where the AP is disconnected for the manual landing;
  - the company's stabilisation gates.

## Tools and dependencies
- **New in the app:**
  - `react-native-svg`;
  - `three`, `@react-three/fiber` and `@react-three/drei` (DOM component);
  - `expo-audio`, with a Web Audio adapter in `.web.ts` if needed;
  - `expo-keep-awake`.
  - Already installed and reused: `react-native-reanimated`, `react-native-webview` (DOM components on native later).
- **Dev and offline:**
  - tsx + node:test (existing);
  - `npm run sim:run` (headless trace CSV and event log) and `npm run sim:snapshots`;
  - the intake kit: `npm run intake:inventory|split|render|tile` (poppler and ImageMagick, no npm dependencies) and the `doc-intake` agent;
  - the nav validator, the voice generator and the panel calibration page.
- **Services:**
  - Cloudflare Pages + Access, with the build `npx expo export -p web` → `dist/`, deployed on push to `main`;
  - one TTS account (OpenAI or ElevenLabs).
  - The EAS Android OTA workflow (`.eas/workflows/publish-update.yml`) is manual-only since 5 Oct 2026 (user decision): nothing runs on EAS when main changes, and builds or update publishes happen only when the user asks. The session card is hidden on native.

## Milestones (vertical slices, each watchable on the private site)
- **M0 Foundations.**
  - Repo private; Cloudflare Pages + Access skeleton; `app/session` route; web-only home card.
  - Physics moved to `sim/aircraft`, with `C` refactored into profiles. The A350 game and `test:physics` stay green.
  - Clock, store and snapshots; geo ENU; headless runner; content schemas; first document intake.
- **M1 Slice "Take-off & SID".**
  - A320ceo profile: aero by CONF, CFM56-5B4 thrust and spool, gear, spoilers, flare and ground laws (from `research_notes/real_a320_*`).
    - **Done** (`sim/aircraft/profiles/a320ceo-cfm56.ts`):
      - slat/flap ladder 0 → 1 → 1+F → 2 → 3 → FULL, with the 1+F rules and auto-retraction at 210 kt;
      - gear, speedbrakes, ground spoilers, reversers, autobrake LO/MED/MAX and pedals;
      - FLEX, approach idle, flare law and airfield elevation;
      - manual thrust: the levers command N1 linearly between the detents, as the FADEC does (`leverLaw: "n1"`), so level flight and the stabilised final sit about half-way between IDLE and CL;
      - characteristic speeds: VLS (1.13 VS1g at take-off until a flap step is retracted, 1.23 after, 1.28 clean, the take-off VMCA floor), Vα-prot, Vα-max, green dot, S, F, VFE, VLE, VMAX.
    - Calibrated in `sim/aircraft/__tests__/a320.test.ts`: thrust lapse, climb rates, green dot, VAPP, approach N1, go-around spool-up, FLEX take-off roll and initial climb, RTO, landing rolls.
    - The A350 output is bit-for-bit unchanged.
    - Values marked "estimate" in the profile get replaced from the FCOM/QRH extracts once they exist: transit times, VLS/F/S by weight, autobrake, N1 targets.
  - EGKK data and SID; FMS lateral, SRS/CLB/ALT, A/THR; A320 PFD and FMA, ND, FCU, E/WD (engines and memo).
    - **Autoflight core done** (`sim/autoflight`), with the crew acting only through FCU and pushbutton commands:
      - vertical: SRS (take-off and go-around), CLB, OP CLB, OP DES, ALT*, ALT, V/S, FPA, G/S*, G/S;
      - lateral: RWY, RWY TRK, HDG, TRK, LOC*, LOC, GA TRK;
      - A/THR: MAN TOGA/FLX/MCT, THR CLB, THR IDLE, SPEED, MACH, LVR CLB, A.FLOOR and TOGA LK;
      - AP/FD/A/THR engagement and disconnection, flight phases and managed speed (in approach the ground speed mini), FMA text.
    - The autopilot sends load-factor and roll-rate orders into the normal law, so the protections stay active; the A/THR sends a thrust demand that the lever limits.
    - `sim/autoflight/__tests__` flies the scenarios headless: FLEX take-off to level-off, HDG turns, V/S and OP DES with captures and the ALT* reversion, speed changes, ILS LOC/G/S capture and tracking, go-around at 200 ft.
    - Still to come with the FMS: NAV, managed descent (DES), FINAL APP / APP NAV, altitude constraints; the MCDU's ACTIVATE APPR is a function call until then.
  - First 3D outside view; take-off callouts with subtitles.
- **M2 Slice "Arrival, NPA, go-around, ILS, landing".**
  - Route, STAR and hold; VNAV and FINAL APP LNAV/VNAV with V/DEV; DA and aural callouts; GA mode logic.
  - ILS LOC/G/S, manual-landing pilot model, roll-out with reversers and autobrake; ATC agent; weather script.
  - **Headless full-flight test.**
- **M3 Slice "Cold & dark → line-up".**
  - Systems model; poster panels and calibration page; MCDU pages; SD pages; flows, checklist and SOP tracker.
  - Briefings; generated OFP, loadsheet and performance; engine start; time-jump taxi.
- **M4 Slice "After landing → securing" + whole session.**
  - Parking and securing; chapters and snapshots; tuning of the speed-up; EFB charts; AI voices.
  - Cross-browser QA (Chrome, Edge, Safari, Firefox); performance pass; 45–60 min target.

## Reuse map
- **Physics:**
  - `sim/aircraft/integrator.ts` (moved from `components/flightgame/physics` in M0): `step`, `airStep`/`groundStep`, `trimState`, `groundState`, which take an `AircraftProfile` (`sim/aircraft/profile.ts`; `profiles/a350-900.ts`, `profiles/a320ceo-cfm56.ts`) and an `Env` with the ground elevation.
  - Around it: `aero.ts` (configuration ladder, drag, AoA thresholds), `engines.ts` (ratings, detents, FLEX, approach idle, reverse, spool), `systems.ts` (flaps, gear, speedbrakes, ground spoilers, reversers, autobrake) and `speeds.ts` (speed tape, `characteristicSpeeds`).
  - `sim/world/atmosphere.ts`: `isa`, `casToTas`, `tasToCas`.
  - `sim/world/ils.ts`: `runwayFrame`, `locErrorDeg`, `gsErrorDeg`, generalised per runway and approach.
- **Displays and controls:**
  - `components/flightgame/pfd/*`: SpeedTape (bands), AltitudeTape, VSI, HeadingTape and AttitudeIndicator (FPV, LS) move into a shared `components/instruments/` used by both the game and the session; the A320 FMA and extras live in the session.
  - `ThrustLever` detent logic and `Sidestick` shaping become the virtual-pilot input path.
- **Tests and data:**
  - `sim/aircraft/__tests__/sim.ts` (`fly`, `at`, `window`, `maxOf`…) is the base of the scenario test harness.
  - `data/tasksharing.ts` is the template for the A320 task-sharing data structure (A350 data untouched).

## Verification
- `npm run test:physics` stays green: the A350 tests are unchanged, and `a320.test.ts` holds the A320 calibration.
- New `npm run test:sim` covers:
  - A320 performance checks: take-off roll, climb rates, VAPP, landing roll (done in M1);
  - FMS and FG unit tests;
  - a **full-session headless test** that asserts:
    - chapter and checklist order;
    - every executed step has a `ref`;
    - SID/STAR XTK within limits, and RNP final XTK ≤ 0.1 NM;
    - V/DEV within the OM-A limit;
    - stabilised by the OM-A gate;
    - GA at DA when not visual;
    - ILS within ±½ dot;
    - touchdown in the TDZ, below 600 fpm;
    - stop, vacate, securing complete.
- `npm run content:coverage` and `scripts/validate-nav.ts` are clean.
- **Browser:** `npx expo start --web` locally, then the deployed private preview. Watch each slice with an FPS overlay (target 60 fps for PFD/ND and the 3D view) and check audio and chapter jumps.

## What I need from you
1. Switch `msro13/Flight-Train` to **private** (GitHub → Settings → General → Danger Zone).
2. Documents for the **A320ceo CFM56-5B**, uploaded to the private `flight-train-sources` repo (layout and upload steps in `docs/intake/README.md`):
   - FCOM PRO-NOR (SOPs from safety exterior inspection to securing, task sharing, standard callouts);
   - FCOM procedures for RNP APCH / LNAV-VNAV;
   - FCOM DSC for AFS/FMGS, ECAM, ELEC, APU, ADIRS, ENG start;
   - FCOM LIM;
   - FCTM normal-operations chapters (take-off, NPA/RNP, go-around, ILS, manual landing);
   - QRH and the normal checklist card;
   - charts: EGKK aerodrome/stands/SID; route; EGSS STAR, RNP 22, ILS 22, aerodrome/stands;
   - OM-A (callouts, stabilised approach, minima and approach ban, transfer of control, noise abatement, fuel policy) and OM-C (EGKK, EGSS);
   - **cockpit posters** (overhead, glareshield, main panel, pedestal), ideally ≥ 4000 px wide.
3. Later: a Cloudflare account (or another host with login protection) and a TTS API key at the voice step.

## Risks and mitigations
- **Proprietary content exposure.** Private repo, a login-protected site, no raw PDFs in git.
- **Chart and poster licences.** Private use only; the user confirms licence terms.
- **A320 data accuracy.** Aero and engine data are public approximations, which is good enough to watch. Generated performance data carries a "training only" label.
- **Browser performance with many displays.** Per-display subscriptions, profiling from M1, and Skia as a fallback.
- **Browser audio autoplay rules.** A start button unlocks audio.
- **Scope (cold & dark → securing).** Vertical slices give something watchable early, starting with the take-off.
