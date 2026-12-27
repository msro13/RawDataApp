# Runway 35

**Can you grease an A320?** A landing game for airline pilots and trainees: fly the last 340 ft by hand, land as softly as you can, and see where you stand against your colleagues. Then stay for the training underneath it.

![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)
![React Native 0.88](https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Platforms](https://img.shields.io/badge/platforms-iOS%20%7C%20iPadOS%20%7C%20Android%20%7C%20Web-lightgrey)
![License: MIT](https://img.shields.io/badge/license-MIT-green)

> **Training aid and game only.** Runway 35 is an independent project. It is not affiliated with, approved or endorsed by Airbus, any airline or any aviation authority, and it never replaces approved documentation, training devices or instruction. "A320" is used only to describe the type of aircraft the game models.

---

## Contents

- [Why we are building it this way](#why-we-are-building-it-this-way)
- [Who it is for](#who-it-is-for)
- [The first minute](#the-first-minute)
- [Screens](#screens)
  - [Onboarding](#onboarding)
  - [Home](#home)
  - [The cockpit](#the-cockpit)
  - [The Challenge and its report](#the-challenge-and-its-report)
  - [Landing replay](#landing-replay)
  - [Career](#career)
  - [Daily Challenge](#daily-challenge)
  - [Customised approach: Setup and debrief](#customised-approach-setup-and-debrief)
  - [Train tab](#train-tab)
  - [Memory items: flashcards and drills](#memory-items-flashcards-and-drills)
  - [Tasksharing, Quiz and Progress](#tasksharing-quiz-and-progress)
  - [Command upgrade interview](#command-upgrade-interview)
  - [Ranking tab](#ranking-tab)
  - [Profile tab](#profile-tab)
  - [Logbook](#logbook)
  - [Settings](#settings)
  - [Sign in](#sign-in)
  - [Feedback](#feedback)
  - [Privacy, Support and Terms](#privacy-support-and-terms)
- [Progression: XP, ranks, currency, badges, stars](#progression-xp-ranks-currency-badges-stars)
- [Simulation fidelity](#simulation-fidelity)
- [Look and feel](#look-and-feel)
- [Platforms and layouts](#platforms-and-layouts)
- [Privacy by design](#privacy-by-design)
- [Roadmap (planned)](#roadmap-planned)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Testing and headless runs](#testing-and-headless-runs)
- [Builds and releases](#builds-and-releases)
- [Project structure](#project-structure)
- [Credits](#credits)
- [License](#license)

---

## Why we are building it this way

Pilots already have plenty of serious training material. What they don't have is something they *want* to open on a layover, in the crew room or on the train home. So Runway 35 is built as a funnel:

1. **The hook: a short, fun landing game.** One tap from Home puts you on short final at 340 ft, fully configured, cleared to land. About 30 seconds later you know your touchdown in *g*, with a word for it (Greaser, Soft, Positive, Firm, Hard landing), a score and stars. Try again is one tap. Pilots love arguing about who lands softest, so the number that matters is the one everyone in the crew room understands: the load factor.
2. **The pull: competing with colleagues.** Every signed-in pilot's best Challenge touchdown goes on a shared ranking, softest first. A Daily Challenge gives everyone the same wind and cloud each day, with its own board. Your place on the ranking sits on Home, so there is always someone just above you to beat.
3. **The habit: reasons to come back.** A Career of 18 levels, XP and ranks from Cadet to Training Captain, a currency streak, badges. Everything is earned by flying well; nothing is bought.
4. **The depth: a tool that keeps you sharp.** Once pilots are hooked, the app reveals what is underneath: full customised ILS approaches with a stabilisation debrief, memory-item drills flown in the cockpit with the items scored in order, flashcards, crew task sharing by flight phase with a quiz, and an AI command upgrade interview. The same cockpit that makes the game feel real is what makes the training credible.

The order matters. The game comes first because it earns the attention; the depth comes second because it earns the trust. Both depend on the cockpit being authentic: the displays, the sounds and the flight model are built to behave the way a pilot expects, and the game is built *around* them rather than simplifying them away.

Product guardrails that follow from this:

- No loot boxes, no paid currency, no fake timers. Every reward comes from flying well.
- The training is never locked behind the game, and the game never nags.
- The ranking only counts honest landings (see [the Challenge](#the-challenge-and-its-report)).
- Nothing personal leaves the device without the pilot's say-so (see [Privacy by design](#privacy-by-design)).

## Who it is for

- **Line pilots on fly-by-wire airliners of the A320 family**, first officers and captains, who want a quick, satisfying hand-flying challenge and a light way to stay current on memory items and procedures.
- **Trainees and cadets** heading for a type rating, who want to learn the flows, callouts and memory items before the simulator.
- **First officers preparing for command**, who can rehearse the upgrade interview.
- **Aviation enthusiasts** are welcome, but every design choice is judged by whether a professional pilot would take it seriously.

---

## The first minute

1. **Splash.** The app icon (a glass attitude sphere: the aircraft symbol and the green flight path "bird") comes alive: the wings slide in, the bird comes down banked and rolls wings level, with haptics. A tap skips it; Reduce Motion only fades.
2. **Onboarding.** "Can you grease an A320?" over a cockpit at sunset, a line of thanks, and one button: **Fly**. No forms, no questions. Skip goes straight to Home.
3. **First landing.** Home slides up with the Career's first level over it. A one-time *How to land* card explains the stick, the flare and the retard, then you are at 340 ft.
4. **The report.** Your touchdown in *g*, a word for it, stars, one headline and one tip.
5. **Join the ranking (optional).** On iPhone and iPad, a sheet offers Sign in with Apple or Google to put that landing on the board. *Not now* is always fine.

---

## Screens

The app has four tabs: **Home · Train · Ranking · Profile** (`components/tabs/tabs.ts`). On iOS 26 they are the system's Liquid Glass tab bar; on the web and iPad, a floating frosted pill. Everything else opens as a modal sheet over the tabs, and every flight opens full screen.

### Onboarding

`app/onboarding.tsx`, `components/tester/Onboarding.tsx`

- One screen, one question ("Can you grease an A320?"), one button. The pilot is flying within seconds.
- The username comes from the account if the pilot signs in, otherwise "Pilot". Name, aircraft and seat are changed later in Settings.
- After the first landing, the optional sign-in sheet appears once ("Join the ranking", with the landing's *g* as its line).

### Home

`app/(tabs)/home.tsx`, `components/home`

A sheet of black glass over a night approach photo, dragged between three heights (full, middle, low). It opens in the middle, with the runway and its approach lights showing above it.

- **Greeting and progress line.** "Hi, *name*", your rank and your run of days ("5 days · fly today"). The avatar (your photo or initials) opens Profile.
- **Challenge card** (first, always). "ILS Z RWY 35", *Landing checklist complete*, *Cleared to land*, **Fly Now!** and **Ranking**, then your best *g* (with your place on the ranking) beside the ranking's top 3.
- **Daily Challenge card.** The day's wind and cloud, where you stand today, the time to the next one, and **Fly**.
- **Career card.** The next level, its conditions and its stars, flown in one tap with **Continue**; the chapter's levels as steps below; **Levels** opens the whole Career.
- **Customised approach card.** Your last setup drawn from the side over 8 NM (the glide path, the threshold to 4 NM), how it went last time, and **Setup**.
- **Tiles.** Quiz, Logbook, Tasksharing, Memory items and Command interview, plus Procedures' Progress.
- **Low position.** Pulled down, the sheet shows only the Challenge in one line with its Fly button.
- **iPad.** The Challenge and Career cards side by side, content up to 960 pt wide.

### The cockpit

`app/flightgame`, `components/flightgame`

Home selects the aircraft for each flight. Use **Panel** or **2D** for the full instrument panel and **3D** to return. In 3D, tap the camera name to change stations, drag to look around, pinch to zoom and double-tap to look ahead.

- **Windshield.** On short final you pass a village, freight yards, a motorway interchange and a pond. Two airliners taxi toward the runway while an arrival heads to its stand. The airport has a terminal with jet bridges, parked aircraft in fictional liveries, a rescue apron with helipads, approach and runway lights, PAPI, ILS aerials and a windsock showing the actual wind. Beyond the airport are towns, roads, woods, a lake, a river and hills kept clear of every approach. The setup controls cloud base, fog and turbulence. Every touchdown jolts the eye height, harder the firmer the landing. The iOS windshield uses Unity on Metal. Other platforms use Three.js with WebGPU or WebGL 2.
- **PFD.** Speed, altitude and heading scales, attitude, flight path vector ("bird") and flight path director, vertical speed, localizer and glideslope deviation from simulated receivers, radio altitude, the minimum, and an FMA driven by the autoflight (thrust, vertical and lateral modes, landing capability, AP/FD/A/THR).
- **ND.** ARC, ROSE NAV and ROSE LS, from 2.5 NM, a swipe away from the PFD (side by side on wider screens), with its EFIS knobs. Traffic and windshear show here during the drills.
- **FCU on the glareshield.** Laid out like the real panel: SPD/MACH, HDG/TRK, ALT, V/S-FPA knobs that turn, push and pull with a swipe, tap or drag; AP1, AP2, A/THR, LOC, APPR, HDG-V/S/TRK-FPA. Tapping its empty space brings it up close. At its ends: MASTER WARN, MASTER CAUT, FD and LS.
- **ECAM strip.** N1, slats and flaps, landing gear lights, memos and working AUTO BRK pushbuttons (LO, MED, MAX).
- **Pedestal.** Thrust levers with detents and reverse, speedbrake with ground-spoiler ARM, flaps and gear levers, a sidestick panel and a rudder slider. Levers and stick track the finger on the UI thread.
- **Tilt control.** In landscape the phone itself can be the control wheel: turn to roll, tip to pitch. TILT/STICK switches, and the choice is remembered.
- **Sound and haptics.** Engine hum from a real CFM recording, airflow, buffet, runway rumble and reverse; the PM's and the aircraft's callouts (radio heights, RETARD, MINIMUM), EGPWS and TCAS aurals, the cavalry charge, single and repetitive chimes, triple click; haptic taps for detents, buffet and touchdown.
- **Top bar.** Page dots (PFD / ND), sound, reset and close. Reset and close ask for a second tap while airborne, so a slip of the thumb never ends an approach.

### The Challenge and its report

`sim/game/landing.ts`, `sim/game/challengeFlow.ts`, `components/flightgame/landing`

- **The setup.** 340 ft above the runway on the ILS, calm and clear, flaps FULL, gear down, autothrust holding the approach speed. You fly the stick, pull the levers to idle at RETARD and land.
- **The flow.** One state machine: *How to land* the first time, the flight (it starts at once, no countdown), the touchdown, the report.
- **The touchdown moment.** The word and the *g* are stamped over the windshield as the wheels settle: **Greaser** (to 1.10 g), **Soft** (1.30), **Positive** (1.60), **Firm** (2.0), **Hard landing**, or Bounced / Crash.
- **The report** (8 s after touchdown, once the rollout has begun). Led by the *g* figure, with up to five stars, one headline and *one* tip for the figure that cost the most points (`landing/coach.ts`). Under **Details**: sink rate, load factor, touchdown point, distance from centreline, speed against VAPP, pitch, bank, flare time and more, each with its verdict. Confetti for a new best; the cabin reacts to the load: cheering for a Greaser, cheers for a Soft touchdown, boos for a Firm one or a bounce, a groan for a hard landing, screams for a crash.
- **What counts for the ranking** (`rankingCheck`). Only a clean, hand-flown landing on the runway: no crash, no autoland, no bounce, no tail strike, not short or off the side, and not abandoned before its report.
- **Try again** is one tap. **Replay** sits at the foot of the report; a round glass cross closes it.

### Landing replay

`components/flightgame/replay`, `sim/game/replay.ts`

- After any touchdown (Challenge, approaches, drills), **Replay** plays the landing from the threshold to the report as a film: the camera starts low behind the aircraft, comes abeam for the flare and touchdown, then moves ahead for the nose coming down, the spoilers and the reversers.
- Drag to orbit the aircraft, pinch to zoom (the mouse wheel on desktop) and double-tap to reset the view. **Technical** shows height, speed and vertical speed. **Cinematic** hides the figures.
- Pause, restart or scrub to inspect a frame. The clock reads seconds from touchdown. The landing icon pauses at contact, marked on the slider. Playback slows to 40% for the second before and after contact.
- Open **Replay options** (•••) for the **Runway camera**: fixed to the right, 50 m beyond the first touchdown, panning to keep the aircraft in view; it zooms but does not orbit. The same menu saves the replay, resets the camera, compares a saved personal best, makes and shares a clip on supported devices, or invites a pilot when available.
- Select **A320** or **A350** by swiping the model on Home or tapping the arrows to choose the flight deck and replay exterior. The choice is saved on the device. Both use the same A320 flight dynamics.
- The Lufthansa A320 has moving fans, flaps, slats, spoilers, reversers and gear. Rebuild the exterior with `blender -b -P scripts/aircraft/bake-a320.py -- /path/to/a320_new.glb`. The Delta A350-900 has moving landing gear and fixed wing surfaces. Rebuild its packed geometry and textures with `blender -b -P scripts/aircraft/bake-a350-exterior.py -- /path/to/Delta_Airlines_Airbus_A350-900.usdz`. Vueling's A320 and Iberia's A350 are the same models painted again by `python3 scripts/aircraft/liveries.py`; their pictures on Home come from `scripts/aircraft/stills.mjs`.

### Career

`app/career.tsx`, `data/career.ts`, `components/progress/career.ts`

A type rating's ladder: **18 levels in five chapters**, each opening with a star on the level before and enough stars in the chapter before.

| Chapter | What it teaches | Levels |
|---|---|---|
| **Base training** | Calm air, the flare cued for you (FLARE and RETARD over the windshield) | First touchdown · On the centreline · A light breeze · Solo |
| **Crosswind** | Crab on final, decrab in the flare | 10 knots across · 15 from the right · 20 knots, light chop · 25 knots across · Gusting 25 |
| **Low visibility** | Raw data in cloud, down to the minimum | Ragged cloud (500 ft) · Into the murk (300 ft) · At the minimum (250 ft, DA 205 ft) |
| **Non-normals** | Memory items when it goes wrong | Loss of braking · Sink rate · Windshear |
| **Line check** | Everything at once | Gusts and cloud · Rough day · Command upgrade (25G35 across, cloud at 250 ft) |

Each level has a brief in a training captain's words and its own star thresholds. A tap on an open level shows its brief with **Fly**; the report offers **Next level**. Career landings never go on the ranking.

### Daily Challenge

`sim/game/daily.ts`, `server/ranking/daily.ts`

- One setup per day with unlimited attempts and a daily best, the same conditions for every pilot worldwide. The flight starts at 340 ft in wind up to 25 kt, sometimes gusting. Wind and cloud base come from the UTC date.
- Its own board for the day, shown on Home's Today row and in the Ranking tab.

### Customised approach: Setup and debrief

`app/setup.tsx`, `components/flightgame/setup`, `sim/game/approach.ts`, `components/flightgame/debrief`

For pilots who want a full approach rather than the last 340 ft.

- **Setup**, three steps on one sheet, the preview pinned above the controls:
  1. **The approach.** Distance on final (2–15 NM), intercept angle (straight in to 90°) and the side. The navigation display draws the route as the sliders move.
  2. **The wind.** Direction, speed and gusts, with the headwind and crosswind components and the aircraft's limits spelled out under the sliders.
  3. **Conditions.** Pick dawn, morning, day, dusk or night and choose off, light, steady or heavy rain. The live preview shows the view below the selected ceiling. Rain reduces visibility, wets the runway and runs the wipers automatically. The cockpit sound button controls the rain and wiper audio along with the other sounds. Turbulence and **Surprise failure** remain separate choices.
  
  A one-line recap sits over **Start**. Every choice is kept for next time.
- **The flight.** Raw-data ILS by hand, or with the autopilot and autothrust from the FCU. The autoflight can fly a full autoland (LAND, FLARE, RETARD, ROLL OUT); an autoland is debriefed but never ranked.
- **The debrief** over the cockpit after the approach: the stabilisation gate at 1,000 ft, the PM's callouts on final, the minimum, the touchdown, a go-around or a crash, with **Fly it again** and **Replay**. Each approach is kept in the Logbook.

### Train tab

`app/(tabs)/train.tsx`

Every way to study, in three groups:

- **Procedures**: Tasksharing (the flight phases, with how many changes you made for your airline) and Memory items (flashcards and drills, with how many drills flown).
- **Test yourself**: the Quiz (10 questions, the ones you missed first, your best %) and the Command interview (count and last verdict).
- **Your record**: Progress (practice runs and quizzes).

### Memory items: flashcards and drills

`app/memoryitems.tsx`, `app/flashcards.tsx`, `data/memoryitems.ts`, `sim/failures`

**Flashcards.** A deck of every memory item: the front is what you hear and see and the callout, the back is the items in order. Swipe through the stack. **Learn** shows the actions; **Test** hides each until tapped. A card with a drill offers **Practice**.

Cards: EGPWS warning, EGPWS cautions, Windshear (reactive), Windshear ahead (predictive), TCAS warnings, Unreliable speed, Stall recovery, Stall warning at lift-off, Emergency descent, Loss of braking, Crew incapacitation.

**Drills**, flown in the cockpit, the items scored in order, then the outcome:

| Drill | What happens | What is scored |
|---|---|---|
| **Windshear** | A microburst on final (red WINDSHEAR) | TOGA, escape manoeuvre, configuration, then the recovery |
| **Windshear ahead** | Amber W/S AHEAD caution; it turns red over a severe microburst in 60% of runs, the ND showing the windshear | The precautions (CONF 3, A/THR, FDs, AP) by 500 ft, then the escape if needed |
| **TCAS** | Coupled on the ILS, a light aircraft crosses final: TA, then CLIMB RA, with the VSI's red and green sectors and the ND's traffic | AP off by the takeover pushbutton, FDs off, fly the green, ATC call, go-around |
| **EGPWS** | On vectors in cloud, AP in V/S toward a wrong altitude: TERRAIN AHEAD, PULL UP | The escape items, then the margin over the terrain |
| **GPWS cautions** | SINK RATE, GLIDE SLOPE or TOO LOW GEAR on final, one at random | Correcting the flight path, or going around |
| **Stall recovery** | Alternate law, levers at idle in a turn, speedbrakes out: STALL, cricket, buffet | The items, then the height lost |
| **Unreliable speed** | Pitot probes ice one by one at 7,000 ft; the AP and A/THR drop out, alternate law, a false overspeed; a standby instrument appears | The items, then the level-off at or above the safe altitude |
| **Loss of braking** | Normal braking lost at touchdown; a brake panel and toe brakes appear | Reverse, release, A/SKID off, brake pressure, parking brake, in order; then tyres and runway |

Each drill ends on a **debrief deck**: the summary, a card per item, the procedure. Drills are kept in the Logbook. A surprise failure can also be armed from Setup.

### Tasksharing, Quiz and Progress

`app/tasksharing`, `components/tasksharing`, `data/tasksharing.ts`

Crew task sharing for **20 flight phases**, from the exterior inspection to securing the aircraft: who does what, labelled CM1/CM2 or PF/PM.

- **Browse** the duties of each phase.
- **Practice** a phase step by step: reveal who does each item and grade yourself.
- **Quiz**: 10 questions across the phases (or one phase), the ones you missed first, then ones not yet asked.
- **Your airline's way.** Every phase can be edited to match your own SOPs (a different role, an added or deleted item). During a quiz, a question can be flagged as *done otherwise in my airline* (it updates your procedures) or *possibly incorrect* (kept for your next feedback email). A flagged question leaves that quiz's score.
- **Progress**: your practice runs and quiz results over time.

### Command upgrade interview

`app/interview`, `components/interview`, `server/interview`

A first officer's interview for command, with an AI fleet manager (Capt. Alex Morgan) for a generic EASA airline, in English.

- **Choose a focus**: Full panel, Leadership and HR, Technical, or Scenarios. **Choose a length**: Quick (5 questions, about 10 minutes) or Full (10, about 20).
- **A chat.** The fleet manager asks; you type or dictate your answer (on-device speech recognition). After every answer, a coach's feedback: what was good, what to work on, and a better answer to compare.
- **A verdict at the end**: *Recommended for command*, *Borderline* or *Not yet*, with strengths and what to work on.
- **Listen** under each of the fleet manager's messages reads it aloud in a natural voice.
- A generic question bank of about 150 questions (scenarios, operations, technical, regulations, leadership, personal, performance); each interview draws its own plan.
- Interviews are kept on the device to read back, carry on later or delete.
- **Consent first.** Nothing is sent to the AI or the voice service until the pilot agrees on a consent screen; both permissions can be withdrawn in Settings. Signed-in pilots only, with daily limits.

### Ranking tab

`app/(tabs)/leaderboard.tsx`, `components/ranking`, `server/ranking`

- **The Challenge** (all time): every signed-in pilot's best ranked touchdown, softest *g* first, your own place pinned on top.
- **Today**: the Daily Challenge's board.
- Anyone can look; signing in puts you on it. The same boards open as a sheet from Home's Challenge card and from the report.
- If a landing fails to send, the reason is shown with a retry.

### Your controls and Community

- The share icon on a qualifying Challenge or Daily report opens a scorecard. Send a playable link, export a PNG or pass the controls to the next pilot. Eligible customised approaches offer the same actions in the debrief. Surprise failures and Career flights are excluded.
- The link opens a guest match on the web. The sender’s weather seed and setup stay fixed through retries. Highest overall landing score wins, ties stand and neither the logbook nor the public g rankings change. Reply by sharing the new result. Links are informal and valid through the displayed UTC date.
- Ranking offers **Around you** for ranked pilots and **Community** for weekly events and private crews. Weekly scores are submitted explicitly. Crew owners share or replace invitation codes. Any member may set one additional challenge per crew each week.
- Replays slow around touchdown. Switch between technical and cinematic views, compare a local best Challenge ghost, or make a vertical clip on supported devices. Use Invite to share the playable link alongside it.
- **Save** in the replay's ••• menu keeps the landing in **Profile → Replays**: on the device without an account (up to 12), or on the account when signed in (up to 100), private at first. Choose **Friends** (everyone in your crews) or **Public** (anyone with the link), watch again with the aircraft it was flown in, or fly a saved challenge as a rematch.
- Profile shows the last ten calm Challenge scores and a touchdown map. Recurring point losses lead to suggested practice in Train. Settings offers a single opt-in Daily reminder at 18:00 local time on native devices.

See [community release and trial notes](docs/community.md) for rollout and testing.

### Profile tab

`app/(tabs)/profile.tsx`

- **You.** Your photo (take one or choose one; synced to your account if signed in), name, aircraft and seat. Sign in if you haven't.
- **Rank and currency.** Your rank with a bar to the next, your run of days and whether you are current.
- **Statistics.** Landings, softest touchdown, approaches flown, percentage stable at the gate, drills flown, best quiz.
- **Your flights.** Approaches, Landings and Memory item drills, each with its count and best, opening the Logbook on that list.
- **Badges.** All 13, earned ones lit, new ones marked until seen.
- **Help us improve.** Feedback.
- **About.** Privacy policy, Support, Terms of use, version.
- The gear opens Settings.

### Logbook

`app/logbook.tsx`, `components/flightgame/logbook`

One logbook with three lists: **Approaches** (each with its setup, how it ended and its landing score, opening its debrief with Fly it again), **Landings** (Challenge, Career and Daily, each opening its report) and **Memory item drills** (each opening its debrief deck). Each list shows its best first. **+** sets up a new approach.

### Settings

`app/settings.tsx`

Username (saved as you type), aircraft and seat, sidestick sensitivity (Low, Normal, High), account (sign in or out, delete account), the command interview's permissions (share answers with the AI, use the voice), and a reset back to the onboarding.

### Sign in

`app/account.tsx`, `components/account`

Optional, never required: Sign in with Apple or Google (via Clerk) on iPhone and iPad. Signing in puts your landings on the ranking, keeps your photo and name on your account, and unlocks the command interview. Accounts can be deleted from Settings.

### Feedback

`app/feedback.tsx`, `components/feedback`

What testers like, what to improve (handling, instruments, controls, setup, visuals, sound, procedures, speed and bugs), what they would like next and why they use the app, plus any quiz questions they flagged. It is sent by email from the device.

### Privacy, Support and Terms

`app/privacy.tsx`, `app/support.tsx`, `app/terms.tsx`, also served on the web at `runway35.com/privacy`, `/support` and `/terms`.

---

## Progression: XP, ranks, currency, badges, stars

All of it is worked out from the flights and training already kept on the device (`components/progress`, numbers in `data/progression.ts` and `data/badges.ts`). Nothing is stored separately and nothing can be bought.

- **XP.** Every landing (a base, plus points for the score and each star), a Career level's first star, every memory-item drill (by its score), every correct Tasksharing answer, every interview carried to its verdict.
- **Ranks.** Cadet → Second Officer (300 XP) → First Officer (1,000) → Senior First Officer (2,500) → Captain (5,000) → Training Captain (10,000).
- **Currency.** Your run of days with a landing or a drill, with one missed day a week forgiven (the standby day). "Recent" means three landings in 90 days, like the rule for carrying passengers.
- **Stars.** One to five per landing, from the score (40, 60, 75, 85 and 95 on the Challenge; each Career level has its own thresholds).
- **Badges (13).** Landing: First landing, Greaser (≤ 1.05 g), Kiss (≤ 60 fpm), On the line (within 0.5 m), Crosswind 25, CAT I. Training: Windshear escape, Brakes recovered, Ten out of ten, Command ready. Habit: Current (seven days in a row), Hundred landings, Type rated (a star on every Career level).

---

## Simulation fidelity

The game is fun *because* the aircraft behaves like one. Under the screens is a deterministic simulation core (`sim/`) that runs the same in the app, in tests and headless in Node.

- **Flight model.** A twin-engine narrow-body airliner profile (CFM56-class engines) with fly-by-wire normal law and its protections, alternate law for the drills, engine spool, slats and flaps, gear, ground effect, speedbrakes, ground spoilers, reversers, autobrake and nose-wheel steering. Rudder and sideslip: you can land in a crab and the report tells you how much.
- **Wind and weather.** Surface wind with a height gradient and veer, gusts, Dryden turbulence, microbursts, cloud base and visibility.
- **Autoflight.** AP/FD and A/THR with their modes on the FMA, LOC and G/S capture, autoland, go-around in SRS, landing capability (CAT 1 to CAT 3 DUAL), the flight path director in TRK-FPA.
- **Warnings.** A flight warning computer lights MASTER WARN and CAUT and sounds the chimes and the cavalry charge; GPWS modes, TCAS and windshear are modelled.
- **The runway.** A real runway's geometry and ILS (Malé Velana's, flown as runway 35), with the surrounding airport made up for the game.

---

## Look and feel

- **The app is black and white**, in the style of modern iOS: pure black pages, dark cards, white pill buttons, bold headlines. Colour appears only where it means something: a verdict, a caution. There are just two touches of the brand: the sky blue of the icon on what is selected or leads on, and a sunset gradient reserved for the Challenge and your place on its ranking.
- **Glass only over a picture**: the tab bar, Home's sheet and the game's controls use Liquid Glass on iOS 26 (a blur before it).
- **The cockpit keeps the aircraft's colours**: a light blue-grey panel, black displays with green, cyan, amber and magenta symbology, in the B612 cockpit font.
- **Always dark.**

## Platforms and layouts

- **iPhone**, portrait and landscape. Portrait: the windshield on top, the FCU on the coaming, the PFD in a bezel, the pedestal in three modules (thrust, levers, stick). Landscape: the PFD and ND side by side as large as they can be, the thrust quadrant under the left thumb and the stick under the right, or tilt to fly.
- **iPad**, portrait and landscape, with layouts of their own: in landscape the windshield fills the screen behind the cockpit, the PFD and ND at the foot, the FCU on the coaming, consoles either side.
- **Android and the web** share the same app. The web version runs in the browser (`npm run web`) and is deployed on Cloudflare and EAS Hosting.
- iOS-only screens are `*.ios.tsx` twins using Liquid Glass and SwiftUI controls (`@expo/ui`); the iOS windshield is a Unity framework.

## Privacy by design

- Flights, scores, procedures, interviews and photos are kept **on the device**.
- **Signing in is optional.** It enables the rankings and crew membership. You choose when to post weekly entries or share results.
- **The command interview asks first** before any answer goes to the AI model or any text to the voice service; both can be withdrawn at any time.
- Feedback is sent by the tester's own email app.

---

## Roadmap (planned)

These are **planned, not built yet**. Items move from here into the sections above as they ship.

- 🔜 **Liveries** unlocked by rank (never sold).
- 🔜 **More drills.** Flashcards already cover Stall warning at lift-off, Emergency descent and Crew incapacitation; flyable drills for them are to come.
- 🔜 **A full simulator session (in development, web).** A complete, watchable training session from cold and dark at the gate to securing after landing at another airport, flown by an AI crew with ATC, flows and checklists, a non-precision approach, a go-around at the minimum and a manual landing. The plan and every decision are in [`docs/plans/a320-sim-session.md`](docs/plans/a320-sim-session.md).
- 🔜 **Production accounts** for the public launch (the TestFlight builds use a development sign-in instance).
- 💡 **Ideas under consideration**, asked about in Feedback: full flights from take-off, two-crew practice with a colleague, non-precision approaches, real airports and charts, other aircraft types, preparing for sim checks.

---

## Architecture

```
┌──────────── App: Expo Router, React Native, react-native-web ────────────┐
│ app/(tabs)     Home · Train · Ranking · Profile                          │
│ app/           flightgame · setup · career · memoryitems · flashcards    │
│                tasksharing · interview · logbook · settings · account    │
│ components/    cockpit (PFD, ND, FCU, ECAM, pedestal, windshield, sound) │
│                progress · ranking · interview · home · splash · ui · ios │
└──────────────────────── subscribes to the sim ───────────────────────────┘
┌──────────── sim/: pure TypeScript, no React, runs headless in Node ──────┐
│ aircraft/    profiles, aero, engines, systems, gear, integrator, FWC     │
│ autoflight/  AP/FD, A/THR, laws, FMA, landing capability                 │
│ world/       atmosphere, ILS, runways, terrain, wind, microburst, traffic│
│ failures/    drill catalogue, run engine, checks, debriefs               │
│ game/        landing challenge, approach debrief, daily, replay, tick    │
│ headless/    scenarios and CLI                                           │
└──────────────────────────────────────────────────────────────────────────┘
┌──────────── server/: Cloudflare Worker + D1 ─────────────────────────────┐
│ auth/        Clerk session tokens, delete account                        │
│ ranking/     Challenge and Daily boards                                  │
│ interview/   question bank, prompt, Claude call, ElevenLabs voice        │
└──────────────────────────────────────────────────────────────────────────┘
┌──────────── unity/Windshield: Unity 6 (URP, Metal), iOS windshield ──────┐
└──────────────────────────────────────────────────────────────────────────┘
```

**Principles**

- **Deterministic and headless.** The same simulation code runs in the app, the tests and the CLI; seeded turbulence and failures make every run reproducible. The game's step (`gameTick`) is the same for the screen and the tests.
- **One command API.** The crew, the autoflight and the player act only through commands (levers, FCU, pushbuttons).
- **Orders through the flight law.** The autopilot sends its orders through the fly-by-wire law, so the protections stay active.
- **Tuning in data.** Game feel, scores, XP, ranks, badges, Career levels and coach tips live in `data/`, not in the screens.
- **Worklets only call worklets.** Anything running on the UI thread (Reanimated) is checked by `npm run test:app`.

## Getting started

### Prerequisites

- Node.js LTS and npm
- For native runs: Xcode (iOS) or Android Studio (Android)
- An [Expo](https://expo.dev) account for EAS builds

### Install and run

```bash
npm install
npm run web       # the web version
npm run ios       # iOS development client
npm run android   # Android development client
```

`npm run ios` and `npm run android` build the **development client** (`APP_VARIANT=development`). It installs with its own bundle ID (`….dev`), so it sits next to the store build. Expo Go is not supported because the app uses native modules.

Useful web preview parameters on the game's or Home's address: `ipad=1` (iPad layouts), `inset=top,bottom,left,right` (a phone's safe-area insets), `gl=webgl` (force WebGL 2), `splash=1` (play the splash), `demo=1` (a scripted command interview, development builds).

## Testing and headless runs

| Command | What it runs |
|---|---|
| `npm run test:sim` | Every simulation test (aircraft, autoflight, world, failures, game, headless) |
| `npm run test:physics` | Flight models only |
| `npm run test:app` | The app's code, including the worklet check |
| `npm run test:server` | The server (accounts, ranking, daily, interview) on in-memory SQLite |
| `npm run test:intake` | Document intake scripts (needs poppler and ImageMagick) |
| `npm run lint` | ESLint |

GitHub Actions runs the types, lint, `test:sim`, `test:app`, `test:server` and `expo install --check` on every pull request.

Fly a scenario headless and write a trace to `.sim-out/<scenario>/`:

```bash
npm run sim:run -- a320-game-approach
```

Scenarios include `a320-game-approach`, `a320-game-crosswind`, `a320-game-autoland` and `a320-game-autoland-crosswind`.

## Builds and releases

Builds run on [EAS](https://docs.expo.dev/build/introduction/), profiles in [`eas.json`](eas.json): `development` (dev client), `preview` (JS embedded), `simulator` and `production` (App Store). An iOS build first needs `npm run unity:fetch`, which downloads the Unity windshield framework built by the *Unity windshield* GitHub workflow. Over-the-air updates use EAS Update on the `production` channel. The server deploys with Wrangler from `server/worker`. Builds, updates and deploys are started by hand only. Release steps are in the plan's "App Store release" row.

## Project structure

```
app/                    Expo Router screens
├── (tabs)/             Home, Train, Ranking (leaderboard), Profile
├── flightgame/         the game (full-screen modal)
├── interview/          command upgrade interview: index, consent, chat, review
├── tasksharing/        Browse, Practice, Quiz, Progress
├── session/            the simulator session (in development)
└── *.tsx               setup, career, memoryitems, flashcards, logbook, debrief,
                        ranking, settings, account, feedback, onboarding, privacy…
components/
├── flightgame/         cockpit: pfd, nd, fcu, controls, outside (windshield),
│                       landing, replay, failures, debrief, logbook, setup, sound
├── home/ progress/ ranking/ interview/ tasksharing/ flashcards/ feedback/
├── account/ tester/ splash/ tabs/ ui/ ios/
data/                   career, badges, progression, feel, coach tips,
                        memory items, task sharing
sim/                    simulation core (see Architecture)
server/                 Cloudflare Worker: auth, ranking, interview
unity/Windshield/       Unity project for the iOS windshield
assets/                 fonts, images, sounds, terrain, aircraft model, icon
scripts/                icon, splash, sound, terrain, aircraft, Unity, App Store tools
docs/plans/             the plan and its decision log
```

## Credits

- [A320 Cockpit 2](https://sketchfab.com/3d-models/a320-cockpit-2-5fb0c671a91042c1a9d8f2cf3e2df021) by [davidmarton1987](https://sketchfab.com/davidmarton1987), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Adapted the cockpit for flight, extracted and rescaled the exterior, compressed geometry and textures, and animated the moving parts for replay.
- [Delta Airlines Airbus A350-900](https://sketchfab.com/3d-models/delta-airlines-airbus-a350-900-b108d460122f4113960e000fc6f2ad44) by [Dave Love SketchFab](https://sketchfab.com/Tyler_Dave), model by Outpiston, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Converted from USDZ, rescaled, separated the gear and reduced the gear texture for replay.
- [A320 Part Cockpit](https://sketchfab.com/3d-models/a320-part-cockpit-a31a149df8f344ca9a688dbc07b9f4df) by CloudHub, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Rescaled, repainted and compressed; the stand, wiring and back faces removed, the engine panel set in place, and every opening fitted with its instrument, display or control for the 3D cockpit.
- [ps5 controller](https://sketchfab.com/3d-models/ps5-controller-f75caead1dc1474195eb32a7f4c71117) by Fred Drabble, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Its buttons made separate and marked, and a plain home button added, for the Game controller page.

- Scanned asphalt, concrete, grass and an evening sky from [Poly Haven](https://polyhaven.com), [CC0](https://creativecommons.org/publicdomain/zero/1.0/), in the iPhone's airport.
- **[B612 Mono](https://github.com/polarsys/b612)**, an open cockpit display font, under the SIL Open Font License.
- **Voices** generated with [ElevenLabs](https://elevenlabs.io). Full sound credits in [`assets/sound/CREDITS.md`](assets/sound/CREDITS.md).
- **Command interview** powered by Claude (Anthropic).
- Fly-by-wire and engine reference behaviour informed by the open-source [FlyByWire A32NX](https://github.com/flybywiresim/aircraft) project.

Airbus, A320, A321 and A350 are trademarks of Airbus. Runway 35 is not affiliated with or endorsed by Airbus; these names are used only to describe aircraft types.

## License

[MIT](LICENSE) © 2026 msro13
