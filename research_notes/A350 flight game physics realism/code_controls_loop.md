# Flight game: pilot inputs, control laws, game loop and PFD displays (code research)

Scope: how sidestick and thrust-lever inputs are captured, scaled and filtered, how they reach `step()` in the physics, how the loop schedules physics, how the PFD derives what it shows, and what shapes the "feel". Primary sources are the repo files, cited as `path:line`, with short code quotes. All paths are relative to the repo root `/home/user/procedures-claude-add-flight-documentation-4qG0M`.

Behavioural traces come from a throwaway harness that runs the repo's physics files unchanged. Only the import specifiers were edited so Node 22 could run them. It steps at `dt = 1/60`, the same as `useGameLoop`. Script: `/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/phys/sim.ts` (and `sim2.ts`), cited below as **[SIM]**. To reproduce: `node --experimental-strip-types sim.ts`.

Design notes: none exist. `components/flightgame/flightcapacity/audio.md` is a pasted copy of OpenAI's "Audio and speech" API docs and has nothing to do with the game ([audio.md:1-3](components/flightgame/flightcapacity/audio.md#L1)). `WARP.md` and `README.md` never mention the flight game: a grep for flight|game|physics|sidestick|thrust|pfd returns no lines. Git history is a single commit, `be18dcf First`. The game is reached from the home screen through `router.push("/flightgame")` ([app/index.tsx:52](app/index.tsx#L52)). The route files are trivial: [app/flightgame/index.tsx:1-5](app/flightgame/index.tsx#L1) renders `<FlightGameScreen/>`, and [app/flightgame/_layout.tsx:5-9](app/flightgame/_layout.tsx#L5) sets `headerShown:false, gestureEnabled:false`.

**Important framing fact:** the physics constants are explicitly an **A350-900**, not an A320. Examples: `// Aero (A350-900 public-data ballparks)` with `S: 443` m² ([state.ts:20-21](components/flightgame/physics/state.ts#L20)), `// Engines (2× Trent XWB-84...)` with `TmaxSL: 750_000` N ([state.ts:28-29](components/flightgame/physics/state.ts#L28)), `// Control law (A350 Normal Law, FCOM-derived)` ([state.ts:40](components/flightgame/physics/state.ts#L40)), `vmoKt: 340` ([state.ts:60](components/flightgame/physics/state.ts#L60)) and `initMass: 220_000` kg ([state.ts:68](components/flightgame/physics/state.ts#L68)).

---

## 1. Sidestick: input range, dead zone, centring, and what deflection commands (pitch law, roll law, limits, neutral-stick behaviour)

### Takeaway
The sidestick is a *relative* (floating-origin) touch joystick. It outputs linear values in a box from −1 to +1 on each axis, with no expo curve and no dead zone in the UI. On release it snaps back to (0,0) instantly. In the physics:
- **Pitch:** stick Y commands a **load factor (nz)**, Airbus-style. Neutral gives about 1 g plus bank compensation. The range runs from −1 g to +2.5 g, and the response is smoothed only by a 0.5 s first-order lag on α.
- **Roll:** stick X commands a **roll rate** of 15°/s × deflection. The rate changes instantly (no roll inertia). There is a 0.05 dead band. Neutral stick holds bank up to 33°; above 33° the aircraft rolls back towards 33°. Bank is hard-clamped at 67°, or 45° while a protection is active.
- **Pitch limits** of +30°/−15° exist only as a clamp on the *displayed* θ. They are not a protection: the flight path can reach ±60°.

### Cited Findings
**Capture and scaling (UI)**
- The value type is `{ x: number; y: number }` ([Sidestick.tsx:4-7](components/flightgame/controls/Sidestick.tsx#L4)). Scaling is linear with each axis clamped separately: `const half = Math.max(halfRef.current, 1); const x = Math.max(-1, Math.min(1, dx / half)); const y = Math.max(-1, Math.min(1, dy / half));` ([Sidestick.tsx:31-33](components/flightgame/controls/Sidestick.tsx#L31)). `halfRef = size/2` ([Sidestick.tsx:19-20](components/flightgame/controls/Sidestick.tsx#L19)). Because each axis is clamped on its own, the reachable range is a square: the corners give (±1, ±1), magnitude √2. The ring drawn on screen is a circle ([Sidestick.tsx:89-96](components/flightgame/controls/Sidestick.tsx#L89), `width: "80%"`).
- The input is relative to where the finger first lands. It is driven by PanResponder's `g.dx/g.dy`, the distance accumulated since the touch started, and grant uses the same `update(g.dx, g.dy, false)` ([Sidestick.tsx:48-49](components/flightgame/controls/Sidestick.tsx#L48)). Touching off-centre therefore produces no deflection; the touch point becomes the centre.
- Centring: `const CENTERING_RETURN = true;` ([Sidestick.tsx:14](components/flightgame/controls/Sidestick.tsx#L14)). On release or terminate, `if (released && CENTERING_RETURN) { const next = { x: 0, y: 0 }; ... onChangeRef.current(next); return; }` ([Sidestick.tsx:25-30](components/flightgame/controls/Sidestick.tsx#L25), [:50-51](components/flightgame/controls/Sidestick.tsx#L50)). The return to zero is an instant step with no spring animation.
- The UI has no dead zone and no expo curve. `update()` is the only transform ([Sidestick.tsx:24-37](components/flightgame/controls/Sidestick.tsx#L24)).
- The knob moves less than the finger. Knob travel is `size * 0.4` per unit of deflection ([Sidestick.tsx:56-58](components/flightgame/controls/Sidestick.tsx#L56)), while full deflection needs `size/2` of finger travel. The knob shows about 80% of the finger's motion.
- Full-deflection distance depends on layout:
  - Portrait: `<Sidestick size={portraitControlsHeight} .../>` with `portraitControlsHeight = layout.h / 6` ([FlightGameScreen.tsx:118](components/flightgame/FlightGameScreen.tsx#L118), [:167](components/flightgame/FlightGameScreen.tsx#L167)). Full deflection needs h/12 of finger travel, about 70 px on an 844 px-tall phone.
  - Landscape: `size={Math.min(landscapeSideWidth, layout.h * 0.8)}` with `landscapeSideWidth = Math.max(layout.w * 0.15, 100)` ([FlightGameScreen.tsx:120](components/flightgame/FlightGameScreen.tsx#L120), [:145-148](components/flightgame/FlightGameScreen.tsx#L145)).
- Signs: dragging down gives +y and dragging right gives +x. The physics contract is `stickX: number; // -1..1, right = +roll` and `stickY: number; // -1..1, pull-back (+) = nose up (more nz)` ([integrator.ts:4-8](components/flightgame/physics/integrator.ts#L4)). Screen-down = pull-back = nose-up, so the signs are consistent.
- How the value reaches the physics: `onStickChange` only writes a ref, `stickRef.current = v` ([FlightGameScreen.tsx:74-76](components/flightgame/FlightGameScreen.tsx#L74)). Each physics tick reads the latest value: `step(stateRef.current, { stickX: stickRef.current.x, stickY: stickRef.current.y, thrust: thrustRef.current }, dt)` ([FlightGameScreen.tsx:84-92](components/flightgame/FlightGameScreen.tsx#L84)). The stick is sampled and held. It is not filtered or interpolated between touch events.

**Roll law (integrator)**
- `const STICK_DEADBAND = 0.05;` applies **only to stickX** ([integrator.ts:17](components/flightgame/physics/integrator.ts#L17), [:47](components/flightgame/physics/integrator.ts#L47)). The band is not rescaled: outside it, `rollRateCmd = stickX * rollRateMax` ([integrator.ts:61](components/flightgame/physics/integrator.ts#L61)). So stickX = 0.051 gives 0.76°/s **[SIM c4]**, a small step at the edge of the band.
- Roll-rate demand: `rollRateMax: (15 * Math.PI) / 180, // rad/s, full sidestick` and `rollRateProt: (7.5 ...) // under α-prot` ([state.ts:47-48](components/flightgame/physics/state.ts#L47)). It is selected by `const rollRateMax = alphaProtActive ? C.rollRateProt : C.rollRateMax;` ([integrator.ts:42](components/flightgame/physics/integrator.ts#L42)).
- The rate is integrated with no roll-mode lag: `let phi = s.phi + rollRateCmd * dt; phi = clamp(phi, -phiLimit, phiLimit);` ([integrator.ts:63-64](components/flightgame/physics/integrator.ts#L63)). Full right stick gives exactly 7.5° at 0.5 s, 30° at 2.0 s and 67° at 4.5 s, then holds at the clamp **[SIM c3]**.
- Neutral-stick spiral logic ([integrator.ts:47-59](components/flightgame/physics/integrator.ts#L47)):
  ```ts
  if (Math.abs(s.phi) <= C.phiHold) { rollRateCmd = 0; }           // hold bank ≤33°
  else { const target = Math.sign(s.phi) * C.phiHold;
         rollRateCmd = clamp((target - s.phi) / C.rollBackTau, -rollRateMax, rollRateMax); }
  ```
  The constants are `phiHold` = 33° and `rollBackTau: 4` s ([state.ts:44](components/flightgame/physics/state.ts#L44), [:49](components/flightgame/physics/state.ts#L49)).
- Bank limits: `phiMaxClean` = 67° and `phiMaxProt` = 45° ([state.ts:45-46](components/flightgame/physics/state.ts#L45)). The choice is `const phiLimit = alphaProtActive || overspeed ? C.phiMaxProt : C.phiMaxClean;` ([integrator.ts:40-41](components/flightgame/physics/integrator.ts#L40)). The limit is applied as a hard clamp on φ every step ([integrator.ts:64](components/flightgame/physics/integrator.ts#L64)). If α-prot or overspeed becomes active while bank is above 45°, bank jumps to 45° in a single 16.7 ms step.
- Heading comes from a coordinated-turn kinematic: `const psiDot = (C.g * Math.tan(phi)) / v;` ([integrator.ts:67-68](components/flightgame/physics/integrator.ts#L67)). The model has no sideslip, no yaw state and no rudder input.

**Pitch law (integrator)**
- Load-factor demand with turn compensation ([integrator.ts:71-78](components/flightgame/physics/integrator.ts#L71)):
  ```ts
  const turnComp = Math.abs(phi) <= C.phiHold ? 1 / Math.cos(phi) : 1;
  const nzSpan = stickY >= 0 ? C.nzMax - turnComp : turnComp - C.nzMin;
  let nzCmd = turnComp + stickY * nzSpan;
  ```
  `nzMin: -1.0`, `nzMax: 2.5` ([state.ts:54-55](components/flightgame/physics/state.ts#L54)); `const nz = clamp(nzCmd, C.nzMin, C.nzMax);` ([integrator.ts:89](components/flightgame/physics/integrator.ts#L89)). The mapping is piecewise-linear: full aft gives 2.5 g, neutral gives 1/cos φ, full forward gives −1 g. Pitch has **no dead band**.
- nz is converted to α through the lift curve at the current dynamic pressure, with CL capped at CLmax ([integrator.ts:92-97](components/flightgame/physics/integrator.ts#L92)): `let targetCL = liftNeeded / Math.max(qS, 1); if (targetCL > C.CLmax) targetCL = C.CLmax; const targetAlpha = C.alpha0 + targetCL / C.CLalpha;`.
- The only pitch "dynamics" is a first-order lag on α: `const tauPitch = 0.5; ... const alpha = s.alpha + (targetAlpha - s.alpha) * alphaLagAlpha;` ([integrator.ts:99-102](components/flightgame/physics/integrator.ts#L99)). The model has no pitch-rate state (q), no pitch moment and no C* pitch-rate term.
- θ is derived and output-only: `let theta = gamma + alpha; theta = clamp(theta, C.thetaMin, C.thetaMax);` ([integrator.ts:130-131](components/flightgame/physics/integrator.ts#L130)). `step()` never reads `s.theta`; grep finds `s.theta` only in [FlightGameScreen.tsx:52](components/flightgame/FlightGameScreen.tsx#L52). The comments `thetaMax ... // FCOM: +30° pitch attitude limit` and `thetaMin ... -15°` ([state.ts:52-53](components/flightgame/physics/state.ts#L52)) describe a clamp on the displayed value only. The actual flight path is limited by `GAMMA_LIMIT = 60 * D2R` ([integrator.ts:16](components/flightgame/physics/integrator.ts#L16), [:119-120](components/flightgame/physics/integrator.ts#L119)).
- α-protection works only as a ceiling: α cannot exceed `CLmax/CLalpha` = 14.58°, and `alphaProt = 0.9·αmax` = 13.13° **[SIM]** ([integrator.ts:36-38](components/flightgame/physics/integrator.ts#L36), `alphaProtFrac: 0.9` [state.ts:58](components/flightgame/physics/state.ts#L58)). Being in α-prot only reduces the roll rate and the bank limit. The stick does not switch to commanding α. The α ceiling equals CLmax, the "stall" α, so there is no gap between α-max and stall.
- High-speed protection: when vCAS > 340 kt, `nzCmd = Math.max(nzCmd, turnComp + 0.3 * ramp)`, with the ramp reaching full strength 20 kt above VMO ([integrator.ts:81-88](components/flightgame/physics/integrator.ts#L81); `vmoBiasRangeKt: 20` [state.ts:61](components/flightgame/physics/state.ts#L61)).
- Neutral-stick behaviour: with stickY = 0, nz = 1/cos φ. The flight-path equation is `gammaDot = (L*cos(phi) - m*g*cos(s.gamma)) / (m*v)` ([integrator.ts:115-116](components/flightgame/physics/integrator.ts#L115)). Commanding nz = 1 rather than cos γ leaves a small positive γ̇ of g(1−cos γ)/v, so the path is held only approximately and drifts slowly upward (toward γ = 0 when descending). Hands-off from the initial state (thrust 25%): γ goes −3.00° → −4.63° (t=10 s), → −3.54° (t=50 s), and IAS rises 250 → 344.5 kt by t=60 s. VMO is then exceeded, the overspeed bias pitches the aircraft up, and by t=80 s γ = +2.76° with VS = +1683 fpm **[SIM 0]**.

### Inferences
- In feel, the pitch axis is a "g-command with a 0.5 s smoothing". With a neutral stick the aircraft roughly holds its flight path and its speed floats with thrust, which is an Airbus-like neutral speed stability. But there is no explicit pitch-rate response, no pitch inertia beyond the α lag, and no pitch-attitude protection. The +30°/−15° figures the brief cites as Airbus limits are only cosmetic here.
- The roll axis is the closest to the Airbus behaviour quoted in the brief: rate command at 15°/s max, bank held to 33°, roll-back above 33°, 67° limit. But the response is an instantaneous rate step with no roll acceleration.
- The relative-origin, square-gated stick with a short throw makes control very sensitive. On a portrait phone, about 70 px of thumb travel spans the full −1..+2.5 g range. Diagonal inputs can give full roll and full pitch together.

### Gaps
- I did not verify, with an external source in this note, how real A320 normal law shapes C* (pitch rate plus nz blending), its roll-mode time constant, or its sidestick deflection and gating. The real-A320 researcher should supply those figures.

---

## 2. Thrust lever: range, detents, mapping to thrust, autothrust

### Takeaway
The thrust lever is a relative-drag slider from 0 to 1 with no detents or snapping. The tick marks at 25/50/75% are decoration only. There is no reverse, no CL/FLX/MCT/TOGA logic and no autothrust. The lever value is clamped and fed into a 2 s first-order lag. Thrust is linear in that lagged value and scales with density: 0 means **zero thrust, not idle thrust**. Actual thrust is never displayed: the `thrustPct` field is passed to the PFD but never rendered.

### Cited Findings
- Range and drag mapping ([ThrustLever.tsx:38-44](components/flightgame/controls/ThrustLever.tsx#L38)): `const delta = -g.dy / Math.max(heightRef.current, 1); const next = Math.max(0, Math.min(1, startRef.current + delta));`. The drag is relative to the lever value when the touch started (`onPanResponderGrant: () => { startRef.current = thrustRef.current; }`, [ThrustLever.tsx:35-37](components/flightgame/controls/ThrustLever.tsx#L35)). The lever has no release handler, so it stays where it is left.
- Full range needs a drag the length of the component's whole height. Portrait height is `portraitControlsHeight` = h/6 ([FlightGameScreen.tsx:158-163](components/flightgame/FlightGameScreen.tsx#L158)) and landscape height is `layout.h * 0.8` ([FlightGameScreen.tsx:134-139](components/flightgame/FlightGameScreen.tsx#L134)). On an 844×390 phone that is about 141 px in portrait and about 312 px in landscape, so lever sensitivity differs by about 2.2× between orientations. The drawn lever travels only `(height - 56)` px ([ThrustLever.tsx:49](components/flightgame/controls/ThrustLever.tsx#L49)).
- The detents are visual only: `{[0.25, 0.5, 0.75].map((p) => (<View ... style={[styles.detent, { top: (1 - p) * (height - 56) + 24 }]} />))}` ([ThrustLever.tsx:57-62](components/flightgame/controls/ThrustLever.tsx#L57)). No code snaps the lever or labels these positions.
- Physics mapping ([integrator.ts:29-33](components/flightgame/physics/integrator.ts#L29)):
  ```ts
  const thrustCmd = clamp(i.thrust, 0, 1);
  const lagAlpha = 1 - Math.exp(-dt / C.tauThrust);
  const thrustPct = s.thrustPct + (thrustCmd - s.thrustPct) * lagAlpha;
  const T = thrustPct * C.TmaxSL * (rho / C.rho0);
  ```
  `tauThrust: 2.0, // s, first-order thrust lag` ([state.ts:41](components/flightgame/physics/state.ts#L41)); `TmaxSL: 750_000` N ([state.ts:29](components/flightgame/physics/state.ts#L29)). The lag is symmetric: spool-up and spool-down use the same τ, and nothing models N1 or engine nonlinearity.
- Step response from 0.25 to 1.0: lagged thrust is 0.545 at 1 s, 0.724 at 2 s, 0.833 at 3 s, 0.938 at 5 s and 0.986 at 8 s **[SIM b2]**.
- Initial and reset thrust is `initThrust: 0.25` ([state.ts:67](components/flightgame/physics/state.ts#L67); [FlightGameScreen.tsx:66](components/flightgame/FlightGameScreen.tsx#L66), [:107](components/flightgame/FlightGameScreen.tsx#L107), [:138](components/flightgame/FlightGameScreen.tsx#L138), [:162](components/flightgame/FlightGameScreen.tsx#L162)).
- No autothrust exists in the code, yet the FMA shows hard-coded strings: `SPEED`, `G/S`, `LOC`, `CAT3 / DUAL`, `BARO 528`, `AP1+2`, `1FD2`, `A/THR` ([PFD.tsx:48-78](components/flightgame/pfd/PFD.tsx#L48)). These are static `<Text>` literals with no data binding.
- `thrustPct: s.thrustPct * 100` is computed ([FlightGameScreen.tsx:54](components/flightgame/FlightGameScreen.tsx#L54)) and typed in `PFDData` ([PFD.tsx:17](components/flightgame/pfd/PFD.tsx#L17)), but no PFD component reads it. A grep for `thrustPct` finds only these sites and the integrator.

### Inferences
- Because the lever starts at 25% and the starting descent is not trimmed, the player must actively pull the lever back to stop the speed rising (see §6). Even at lever 0 the aircraft keeps accelerating on a −4.4° path (250 → 266.8 kt in 30 s, **[SIM b]**), because lever 0 means zero thrust and the polar has low drag.
- The game gives no thrust feedback beyond the lever graphic, which shows the *command* rather than the lagged value. The FMA strings suggest an autopilot and autothrust that do not exist.

### Gaps
- Real A320 lever detents and the A/THR "active range" behaviour are not encoded in the code and are not verified here. The real-A320 researcher should supply them.

---

## 3. Game loop: scheduling, dt, clamping, sub-stepping, backgrounding, state storage and performance

### Takeaway
The loop is driven by `requestAnimationFrame` with a **fixed 1/60 s physics step** and an accumulator, so it runs as many sub-steps per frame as needed. Wall-clock time per frame is clamped to 0.25 s, so the most catch-up per frame is 15 steps. There is no render interpolation. All simulation state lives in **React refs**. The PFD re-renders through `setState` **every 6 physics ticks (~10 Hz)**. Reanimated and Gesture Handler are installed but the game does not use them. Nothing handles AppState, pausing or orientation.

### Cited Findings
- `const FIXED_DT = 1 / 60; const MAX_ACCUM_S = 0.25;` ([useGameLoop.ts:3-4](components/flightgame/useGameLoop.ts#L3)).
- Loop body ([useGameLoop.ts:20-32](components/flightgame/useGameLoop.ts#L20)):
  ```ts
  let elapsed = (now - last) / 1000;
  if (elapsed > MAX_ACCUM_S) elapsed = MAX_ACCUM_S;
  accumulator += elapsed;
  while (accumulator >= FIXED_DT) { tickRef.current(FIXED_DT); accumulator -= FIXED_DT; }
  ...
  rafId = requestAnimationFrame(loop);
  ```
  The first frame only records `last`; no step runs ([useGameLoop.ts:21](components/flightgame/useGameLoop.ts#L21)). Cleanup cancels the rAF ([useGameLoop.ts:35-37](components/flightgame/useGameLoop.ts#L35)). Effect deps are `[enabled]` ([useGameLoop.ts:38](components/flightgame/useGameLoop.ts#L38)). The latest tick is stored in `tickRef` ([useGameLoop.ts:10-11](components/flightgame/useGameLoop.ts#L10)).
- `enabled` defaults to `true` ([useGameLoop.ts:8](components/flightgame/useGameLoop.ts#L8)). The screen never passes it ([FlightGameScreen.tsx:82-98](components/flightgame/FlightGameScreen.tsx#L82)), so there is no pause.
- No `AppState` usage exists anywhere in `components/`, `app/` or `hooks/` (grep returned nothing).
- State storage: `stickRef`, `thrustRef`, `stateRef` and `frameCountRef` are all `useRef` ([FlightGameScreen.tsx:65-68](components/flightgame/FlightGameScreen.tsx#L65)). The physics `step()` is pure: it returns a new object each call ([integrator.ts:139-152](components/flightgame/physics/integrator.ts#L139)).
- UI throttling: `const HUD_EVERY_N_FRAMES = 6; // ~10 Hz UI refresh on a 60 Hz physics loop` ([FlightGameScreen.tsx:36](components/flightgame/FlightGameScreen.tsx#L36)), and `if (frameCountRef.current === 0) { setPfdData(toPFDData(stateRef.current)); }` ([FlightGameScreen.tsx:93-96](components/flightgame/FlightGameScreen.tsx#L93)). The counter counts *ticks*, not rendered frames. Each `setPfdData` re-renders the whole `FlightGameScreen` tree: PFD, the five instruments, the not-memoised Sidestick and ThrustLever, and the debug nav map.
- The debug nav map reads `stateRef.current` during render ([FlightGameScreen.tsx:125](components/flightgame/FlightGameScreen.tsx#L125), [:191-221](components/flightgame/FlightGameScreen.tsx#L191)), so it also updates only at about 10 Hz.
- Both controls also call `setState` on every touch move to redraw the knob or lever ([Sidestick.tsx:35](components/flightgame/controls/Sidestick.tsx#L35), [ThrustLever.tsx:42](components/flightgame/controls/ThrustLever.tsx#L42)). The physics, the touch handling and the React rendering all share the JS thread.
- Dependencies are `react-native-reanimated` 4.2.1 and `react-native-gesture-handler` ~2.30.0 on `react-native` 0.83.10 / `expo` ~55 (package.json:16, 33-35). No flight-game file imports either library: all files in `components/flightgame` import only `react` and `react-native`.
- **Multi-touch limitation.** Both controls use RN's PanResponder and refuse to hand over the responder (`onPanResponderTerminationRequest: () => false`, [Sidestick.tsx:46](components/flightgame/controls/Sidestick.tsx#L46), [ThrustLever.tsx:33](components/flightgame/controls/ThrustLever.tsx#L33)). RN keeps a single global responder. When a responder already exists, the "should set" negotiation for a new touch starts only from the *lowest common ancestor* of the current responder and the new target: `const bubbleShouldSetFrom = !responderInst ? targetInst : getLowestCommonAncestor(responderInst, targetInst);` ([React ResponderEventPlugin.js L551-559](https://github.com/facebook/react/blob/main/packages/react-native-renderer/src/legacy-events/ResponderEventPlugin.js#L551-L559)). The sibling control is never asked. PanResponder's dx/dy add up centroid changes of *all recently moved touches*: `const nextDX = gestureState.dx + (x - prevX);` where x and prevX are centroids of "touches changed after" ([RN v0.83.0 PanResponder.js L306-367](https://github.com/facebook/react-native/blob/v0.83.0/packages/react-native/Libraries/Interaction/PanResponder.js#L330-L367)).

### Inferences
- Timing fidelity is good: the physics advances in deterministic 1/60 s steps whatever the display refresh rate (60/90/120 Hz). On a 120 Hz display, about every other frame runs one step.
- If the JS thread stalls for more than 250 ms, for example on GC or a heavy re-render, or when the app comes back from the background, simulated time falls behind real time. Each such frame advances at most 0.25 s of simulation (15 steps). The sim slows down rather than jumping ahead.
- I believe RN pauses rAF callbacks while the app is backgrounded, so the sim freezes and then resumes with one ≤0.25 s catch-up. I did not verify this against RN docs (see Gaps). There is no explicit pause, and the simulation keeps running while the user is not touching anything, for example after rotating the device.
- The **displays update at only ~10 Hz** (every 100 ms) even though the physics runs at 60 Hz. The horizon, tapes and VSI will look steppy. During a 15°/s roll the horizon jumps 1.5° per update, and during the full-aft pull in §6, more than 1° of pitch per update. This is probably the single biggest "feel" limiter on the display side. Each update also re-renders the whole tree, including both controls.
- **Inference from the RN source cited above:** the player probably cannot work the thrust lever and the sidestick at the same time. While one thumb holds the sidestick, a second thumb on the thrust lever becomes an extra touch of the *sidestick's* responder. Moving that thumb would then shift the stick's dx/dy, a spurious stick input, and the lever would not move. The reverse case behaves the same way. I did not reproduce this on a device. `react-native-gesture-handler`, which supports simultaneous gestures, is already installed but unused.

### Gaps
- I did not test behaviour on device: actual rAF cadence under load, the background/foreground cycle, and the two-thumb case. I also did not fetch RN docs confirming that rAF is suspended in the background.

---

## 4. PFD: what is displayed, units and conversions, characteristic speeds, VSI source, FMA

### Takeaway
All PFD values are derived from the physics state in one function, `toPFDData()`, about every 100 ms:
- IAS is really EAS: TAS·√(ρ/ρ0) with no compressibility correction.
- Altitude is geometric altitude in feet, equal to ISA pressure altitude, with no baro setting.
- VS is TAS·sin γ in ft/min, taken from the physics state rather than from differentiated altitude.

The speed tape has **no** VLS, VMAX, α-prot, α-max or stall bands, no speed trend arrow and no target speed. The VSI needle **saturates at ±2000 fpm** because of a typo. The pitch display, FPV, LOC/GS deviations and FMA all have problems, detailed below.

### Cited Findings
- `toPFDData` ([FlightGameScreen.tsx:38-59](components/flightgame/FlightGameScreen.tsx#L38)):
  ```ts
  const altM = -s.z; const { rho } = isa(altM);
  const vCAS = tasToCas(s.vTAS, rho);
  const vsMs = s.vTAS * Math.sin(s.gamma);
  iasKt: vCAS * MS_TO_KT, altFt: altM * M_TO_FT, vsFpm: vsMs * MS_TO_FPM,
  headingDeg: s.psi * R2D, pitchDeg: s.theta * R2D, bankDeg: s.phi * R2D,
  thrustPct: s.thrustPct * 100, stalled: isStalled(s), onGround: altM <= 0.5, ...ilsData
  ```
- `tasToCas` is labelled `// Low-speed (incompressible) approximation` and computes `vTAS * Math.sqrt(rho / C.rho0)` ([atmosphere.ts:31-34](components/flightgame/physics/atmosphere.ts#L31)). That is EAS, not CAS. The conversion constants are `MS_TO_KT = 1.94384`, `M_TO_FT = 3.28084` and `MS_TO_FPM = 196.85` (= 3.28084 × 60) ([state.ts:73-77](components/flightgame/physics/state.ts#L73)); all are correct.
- The VS display matches the physics. The integrator moves altitude by `z = s.z - vTAS * Math.sin(gamma) * dt` ([integrator.ts:123](components/flightgame/physics/integrator.ts#L123)), the same expression the VSI uses (`vsMs`).
- **Speed tape** ([SpeedTape.tsx](components/flightgame/pfd/SpeedTape.tsx)):
  - Its only inputs are `iasKt, width, height` ([:4-8](components/flightgame/pfd/SpeedTape.tsx#L4)).
  - Scale constants: `PX_PER_KT = 4`, ticks every 10 kt, labels every 20 kt, `VISIBLE_KT = 60` ([:10-13](components/flightgame/pfd/SpeedTape.tsx#L10)).
  - IAS is clamped at 0 ([:16](components/flightgame/pfd/SpeedTape.tsx#L16)). A 3-digit green readout sits in a yellow box ([:56](components/flightgame/pfd/SpeedTape.tsx#L56)).
  - It has no characteristic-speed markers of any kind, and `PFDData` carries no field for them ([PFD.tsx:10-27](components/flightgame/pfd/PFD.tsx#L10)).
- **Stall indication** is `isStalled`. It returns true when the 1 g CL required at the current q exceeds CLmax, `const CL = (s.mass * C.g) / Math.max(qS, 1); return CL > C.CLmax;` ([integrator.ts:176-182](components/flightgame/physics/integrator.ts#L176)). That is a speed criterion, independent of the actual α or nz. At 220 t it trips below 146.5 KEAS **[SIM]**. The flag drives a red `STALL` banner ([PFD.tsx:101-105](components/flightgame/pfd/PFD.tsx#L101)).
- **Altitude tape:** `PX_PER_100FT = 14`, ticks every 100 ft, labels every 500 ft (full number, e.g. "3000"), `VISIBLE_FT = 1200`. The readout is `Math.round(altFt)` ([AltitudeTape.tsx:10-13](components/flightgame/pfd/AltitudeTape.tsx#L10), [:53](components/flightgame/pfd/AltitudeTape.tsx#L53)). There is no baro reference and no target altitude. The FMA string `BARO 528` is hard-coded ([PFD.tsx:68-69](components/flightgame/pfd/PFD.tsx#L68)).
- **VSI bug** ([VSI.tsx:12-20](components/flightgame/pfd/VSI.tsx#L12)):
  ```ts
  // Non-linear scale: compressed beyond 2000 fpm so the needle is precise
  // around cruise but still has range up/down to ±6000.
  if (a <= 2000) return s * (a / 2000) * 0.6;
  const extra = Math.min(1, (a - 2000) / (MAX_FPM - 2000));
  return s * (0.6 + extra * 0.);   // `0.` === 0
  ```
  The needle stops at ±0.6 of the half-height for any |VS| ≥ 2000 fpm. The ±6000 ticks ([VSI.tsx:36-44](components/flightgame/pfd/VSI.tsx#L36)) are drawn at the same place as the ±2000 ticks. The digital readout still shows the true value rounded to 50 fpm (`Math.round(vsFpm / 50) * 50`, shown when |VS| ≥ 100) ([VSI.tsx:50-59](components/flightgame/pfd/VSI.tsx#L50)). The needle sign is correct: up means climb ([VSI.tsx:25](components/flightgame/pfd/VSI.tsx#L25)).
- **Heading tape:** `PX_PER_DEG = 4`, ticks every 5°, labels every 10° shown as heading/10 (e.g. "09"), cardinal letters in yellow ([HeadingTape.tsx:10-20](components/flightgame/pfd/HeadingTape.tsx#L10), [:60](components/flightgame/pfd/HeadingTape.tsx#L60)). The tape wraps correctly through `wrap360` ([:22-24](components/flightgame/pfd/HeadingTape.tsx#L22)).
- **Attitude indicator:**
  - Pitch scale is `PX_PER_DEG = 8`, independent of instrument size; the ladder runs ±5/10/20/30 ([AttitudeIndicator.tsx:18-19](components/flightgame/pfd/AttitudeIndicator.tsx#L18)).
  - The horizon transform is `{ rotate: \`${-bankDeg}deg\` }, { translateY: pitchOffset }` ([:64-67](components/flightgame/pfd/AttitudeIndicator.tsx#L64)). Its signs are correct: right bank turns the horizon counter-clockwise, and nose-up moves the horizon down.
  - Bank marks are at ±10/20/30/45/60 ([:20](components/flightgame/pfd/AttitudeIndicator.tsx#L20)). There is no mark at the 67° limit.
  - A fixed yellow index triangle is drawn ([:106-108](components/flightgame/pfd/AttitudeIndicator.tsx#L106)), plus a yellow pointer and "beta target" that rotate by `+bankDeg` ([:127-144](components/flightgame/pfd/AttitudeIndicator.tsx#L127)). The beta target never moves sideways because the physics has no sideslip.
- **FPV ("bird"):** `const birdY = height / 2 + (pitchDeg - (fpaDeg || 0)) * PX_PER_DEG;` with `driftDeg = 0` ([AttitudeIndicator.tsx:48-53](components/flightgame/pfd/AttitudeIndicator.tsx#L48)). `fpaDeg` comes from `atan2(vTAS sinγ, vTAS cosγ)`, which equals γ for |γ| < 90° ([ils.ts:63-70](components/flightgame/physics/ils.ts#L63)). `pitchDeg` is the *clamped* θ while `fpaDeg` is the unclamped γ. The bird is shifted only vertically on screen, not along the banked pitch axis.
- **ILS deviations:**
  - Scaling is `normLoc = locDeg / 2.5` and `normGs = gsDeg / 0.7`, each clipped to ±1.1 ([ils.ts:42-44](components/flightgame/physics/ils.ts#L42), [:59-61](components/flightgame/physics/ils.ts#L59)). Value 1.0 is drawn at the outer (second) dot ([AttitudeIndicator.tsx:38-45](components/flightgame/pfd/AttitudeIndicator.tsx#L38), [:161-177](components/flightgame/pfd/AttitudeIndicator.tsx#L161)).
  - `gsValid` holds from 926 m to 22 224 m along-track ([ils.ts:111](components/flightgame/physics/ils.ts#L111)), but the diamonds are drawn whenever the norm is defined, whatever the validity flag ([AttitudeIndicator.tsx:165-166](components/flightgame/pfd/AttitudeIndicator.tsx#L165), [:176-177](components/flightgame/pfd/AttitudeIndicator.tsx#L176)).
  - The ILS DME readout is the slant range to the threshold ([ils.ts:93-98](components/flightgame/physics/ils.ts#L93)).
- `GROUND` banner: shown when `altM <= 0.5` ([FlightGameScreen.tsx:56](components/flightgame/FlightGameScreen.tsx#L56), [PFD.tsx:106-110](components/flightgame/pfd/PFD.tsx#L106)).

### Inferences
- With no VLS/α-prot/α-max/VMAX bands and no speed trend, the player cannot see how close the protections are. The only warning is the 1 g-based STALL banner. It can fire while protected α is being held, and it can stay off in a high-g pull at α-max.
- The pitch scale has a fixed size in pixels, so on large tablets the ADI shows a wide pitch range, and on small phones the ±30° rungs fall off the instrument.

### Gaps
- I did not verify real A320 PFD conventions against external sources: whether the roll scale or the index rotates, LOC/GS dot scaling, the VSI digital format in hundreds, and the absence of a digital IAS counter on the Airbus PFD. The code moves the bank pointer over a fixed scale. That reads the same in relative terms as a fixed index over a rotating scale, but it looks different.

---

## 5. Bugs, unit mismatches and sign errors between controls, loop, physics and displays

### Takeaway
The control → physics → ADI sign chain is consistent. The real defects are listed in the findings below:
- an **axis-convention mismatch** that breaks the ILS and the nav map;
- a **radians-as-degrees** argument;
- the **VSI saturation** typo;
- a **display-only pitch clamp** that makes the PFD contradict the flight path;
- an **untrimmed initial state** (α = 0);
- a lever/physics **desync on reset and on rotation**;
- an instant bank snap when a protection engages;
- no crash detection.

### Cited Findings
1. **NED axis mismatch between the integrator and the ILS/nav map (high impact).** The integrator treats x as North and y as East: `const vN = vTAS*cos(gamma)*cos(psi); const vE = vTAS*cos(gamma)*sin(psi); const x = s.x + vN*dt; const y = s.y + vE*dt;` ([integrator.ts:134-137](components/flightgame/physics/integrator.ts#L134); state comment "NED frame" [state.ts:2](components/flightgame/physics/state.ts#L2)). `runwayFrame` treats x as East and y as North for a course measured from north: `const dirX = Math.sin(ils.runwayCourseRad); const dirY = Math.cos(ils.runwayCourseRad);` ([ils.ts:25-29](components/flightgame/physics/ils.ts#L25)). The threshold is placed at `thresholdX_m: 18520, thresholdY_m: 0` with course π/2 ([ils.ts:12-19](components/flightgame/physics/ils.ts#L12)). The initial heading is 090 ([state.ts:66](components/flightgame/physics/state.ts#L66)), and the intent comment reads "aligned at y=0, starting around x=0, heading 90 degrees" ([integrator.ts:159](components/flightgame/physics/integrator.ts#L159)).
   - Result: the aircraft flies toward +y while the ILS is laid out along +x. Hands-off from the start, x stays 0 and y grows. `along` stays fixed at 18 520 m and `cross` equals y. LOC pegs at +1.1 within 10 s, and DME *increases* from 10.01 to 14.68 NM over 120 s **[SIM 0]**.
   - To actually approach the threshold the player must fly heading **000**, and the LOC then shows **reverse sensing**. From 500 m east of the centreline, heading 000, steering toward the diamond drives the cross-track error 500 → 3171 m in 40 s **[SIM2]**.
   - The nav map uses the same x-right, y-up layout: `left: (s.x / 25000) * 200, top: 75 - (s.y / 25000) * 150` ([FlightGameScreen.tsx:200-205](components/flightgame/FlightGameScreen.tsx#L200)). Its heading tick rotates by ψ ([:207-215](components/flightgame/FlightGameScreen.tsx#L207)), so at heading 090 the dot moves *up* while the tick points *right*.
2. **Radians passed as degrees.** `computeILSAndBird(s, defaultILS, defaultILS.runwayCourseRad)` ([FlightGameScreen.tsx:44-45](components/flightgame/FlightGameScreen.tsx#L44)) feeds `selectedTrackDeg` ([ils.ts:79](components/flightgame/physics/ils.ts#L79)), which is then used as `normalize180(trackDeg - selectedTrackDeg)` ([ils.ts:90](components/flightgame/physics/ils.ts#L90)). `birdTrackDeg` = 88.43 at heading 090, where 0 was intended **[SIM]**. The impact today is nil: `birdTrackDeg` only gates `showBird` ([AttitudeIndicator.tsx:54](components/flightgame/pfd/AttitudeIndicator.tsx#L54)), and the bird's lateral offset is hard-coded `driftDeg = 0`.
3. **VSI saturation typo.** `0.6 + extra * 0.` ([VSI.tsx:19](components/flightgame/pfd/VSI.tsx#L19)); see §4.
4. **The pitch clamp is display-only, so the PFD contradicts the flight path.** θ is clamped to [−15°, +30°] ([integrator.ts:130-131](components/flightgame/physics/integrator.ts#L130)), but γ can reach ±60° ([integrator.ts:16](components/flightgame/physics/integrator.ts#L16)). In a held full-aft pull, the display shows pitch = 30.00° while γ = 51.44° (t=10 s) and later 60° **[SIM a]**. The FPV is drawn at `(pitchDeg - fpaDeg)` ([AttitudeIndicator.tsx:53](components/flightgame/pfd/AttitudeIndicator.tsx#L53)), so it sits about 21–30° *above* the aircraft symbol, which implies a large negative α while the true α is +14.58°.
5. **The initial state is not trimmed.** `alpha: 0, theta: 1 * D2R, gamma: -3 * D2R` ([integrator.ts:165-168](components/flightgame/physics/integrator.ts#L165)). With α = 0, CL = 0 and there is no lift on the first step. γ drops −3° → −4.74° within 1 s and pitch dips 1° → −0.47° **[SIM b2]**. Every start and every reset begins with a visible nose dip and a steepening dive. The starting θ of 1° also disagrees with γ + α = −3°.
   - The claim "Puts aircraft exactly on 3.0deg glideslope" ([state.ts:64](components/flightgame/physics/state.ts#L64)) ignores the 15 m TCH in `gsErrorDeg` ([ils.ts:53](components/flightgame/physics/ils.ts#L53)). The initial gsNorm is 0.07 rather than 0 **[SIM]**.
6. **Lever/physics desync on reset.** `onReset` sets `thrustRef.current = C.initThrust` ([FlightGameScreen.tsx:105-109](components/flightgame/FlightGameScreen.tsx#L105)) but cannot reach the ThrustLever's internal `thrustRef` or state ([ThrustLever.tsx:17-20](components/flightgame/controls/ThrustLever.tsx#L17)). After a reset the lever graphic still shows the old position while physics uses 0.25. The next drag starts from the *old* lever value (`startRef.current = thrustRef.current`, [ThrustLever.tsx:36](components/flightgame/controls/ThrustLever.tsx#L36)), so thrust jumps.
7. **Lever/physics desync on rotation.** Portrait and landscape mount the controls in different subtrees ([FlightGameScreen.tsx:131-171](components/flightgame/FlightGameScreen.tsx#L131)). Rotating remounts ThrustLever with `initial={C.initThrust}` (0.25), but the screen's `thrustRef` keeps the old command. Again the graphic and the physics disagree until the next touch, which then jumps.
8. **Instant bank snap when a protection engages.** `phi = clamp(phi, -phiLimit, phiLimit)` with `phiLimit` switching from 67° to 45° the moment α-prot or overspeed becomes true ([integrator.ts:39-41](components/flightgame/physics/integrator.ts#L39), [:64](components/flightgame/physics/integrator.ts#L64)). The flags use the previous step's α ([integrator.ts:35-38](components/flightgame/physics/integrator.ts#L35)).
9. **No crash or touchdown logic.** `if (z >= 0) { z = 0; if (gamma < 0) gamma = 0; }` ([integrator.ts:123-127](components/flightgame/physics/integrator.ts#L123)). Reaching the ground at −12 287 fpm and 367 kt just zeroes γ, and the aircraft climbs away (+136 → +2665 fpm) **[SIM c2]**. Only the `GROUND` banner appears.
10. **"IAS" is EAS:** the incompressible `tasToCas` ([atmosphere.ts:31-34](components/flightgame/physics/atmosphere.ts#L31)). The error is small at the starting altitude and grows with altitude and Mach. VMO and overspeed logic use the same value ([integrator.ts:27](components/flightgame/physics/integrator.ts#L27), [:39](components/flightgame/physics/integrator.ts#L39)).
11. **Sign checks that pass:**
    - stick +x → +φ → ψ̇ > 0 (right turn) → horizon rotates −φ (counter-clockwise);
    - stick +y (drag down) → +nz → nose up → horizon translates down;
    - VSI up means climb;
    - LOC diamond goes right when `cross_m > 0` ("runway is to the right", [ils.ts:32](components/flightgame/physics/ils.ts#L32)), and GS diamond goes up when the glideslope is above. These conventions are correct *within the ILS module's own frame*; item 1 is what breaks them.

### Inferences
- Items 1 and 4 most damage any attempt to fly the scripted approach. Item 5 makes every start feel "unstable". Item 3 hides large vertical speeds on the needle.

### Gaps
- I did not test items 6, 7 and the multi-touch issue (§3) on a device. They are inferred from component structure and the RN source.

---

## 6. End-to-end traces: (a) pull back and hold without touching thrust, (b) thrust idle → max, (c) release the stick in a bank

### Takeaway
(a) A held full-aft pull is a 2.5 g command. It drives γ up to the 60° clamp while the PFD freezes pitch at 30°. Speed bleeds to about 38 kt, then the nose "falls through" to −15° displayed (γ ≈ −56°), and this repeats as a roughly 40 s zoom-climb cycle with α pinned at 14.58°. Nothing departs, and the STALL banner flickers on and off.
(b) With a neutral stick, thrust changes speed, not flight path: γ stays within about ±0.4°. Speed then runs through VMO (393 kt peak) until the overspeed nose-up bias turns the excess into a climb of up to about 16 000 fpm.
(c) Released at ≤ 33° bank, the aircraft holds the bank exactly with turn compensation. Released at 67°, bank decays toward 33° with τ = 4 s while the uncompensated lift lets γ fall to about −20°, which reaches the ground from 3184 ft in about 23 s.

### Cited Findings
**(a) Full aft stick held (stickY = +1, lever 25%) [SIM a]**
- Chain: Sidestick y = +1 ([Sidestick.tsx:33](components/flightgame/controls/Sidestick.tsx#L33)) → `stickY` ([FlightGameScreen.tsx:88](components/flightgame/FlightGameScreen.tsx#L88)) → `nzCmd = turnComp + 1·(2.5 − turnComp) = 2.5` ([integrator.ts:76-78](components/flightgame/physics/integrator.ts#L76)) → targetCL, capped at CLmax ([:92-95](components/flightgame/physics/integrator.ts#L92)) → α with a 0.5 s lag ([:100-102](components/flightgame/physics/integrator.ts#L100)) → γ̇ ([:115-116](components/flightgame/physics/integrator.ts#L115)) → θ = γ + α clamped ([:130-131](components/flightgame/physics/integrator.ts#L130)) → `pitchDeg` ([FlightGameScreen.tsx:52](components/flightgame/FlightGameScreen.tsx#L52)).

| t (s) | IAS (kt) | Displayed pitch | γ | α | VS (fpm) | STALL | Event |
|---|---|---|---|---|---|---|---|
| 2 | 248.8 | 16.77° | 4.45° | 12.31° | +2050 | off | |
| 4 | 238.2 | **30° (clamped)** | 16.96° | 13.43° | +7392 | off | |
| 10 | 165.1 | 30° | 51.44° | 14.58° (pinned) | +13 994 | off | |
| 12 | 134.9 | 30° | 57.89° | 14.58° | +12 466 | **on** | |
| 14 | 104.6 | 30° | **60° (clamp)** | 14.58° | +9940 | on | |
| 20 | **38.0** | 18.07° | 3.49° | 14.58° | +256 | on | altitude 5914 ft |
| 22 | 51.1 | **−15° (clamped)** | −36.78° | 14.58° | −3385 | on | |
| 30 | 167.9 | −15° | −47.67° | 14.58° | −13 458 | off | |
| 38 | 224.8 | 11.45° | −3.13° | 14.58° | −1308 | off | |
| 44 | 188 | 30° | 30° | 14.58° | +10 079 | off | cycle repeats |

- Half aft stick (stickY = 0.5, about 1.75 g) gives the same pattern, slower: pitch reaches the 30° clamp at t=10 s and γ peaks at about 50° by t=18 s **[SIM a2]**.
- Full forward (−1 g): pitch display clamps at −15° by t=2 s, but γ reaches −57° by t=8 s. IAS passes the 340 kt VMO and reaches 372 kt at 97 ft by t=10 s. The overspeed bias cannot override a −1 g push in time **[SIM a3]**.

**(b) Thrust idle → max, stick neutral [SIM b]**
- Chain: lever → `thrustRef` ([FlightGameScreen.tsx:78-80](components/flightgame/FlightGameScreen.tsx#L78)) → `thrustCmd`, then the 2 s lag ([integrator.ts:30-32](components/flightgame/physics/integrator.ts#L30)) → `T = thrustPct·TmaxSL·ρ/ρ0` ([:33](components/flightgame/physics/integrator.ts#L33)) → `vDot` ([:113-114](components/flightgame/physics/integrator.ts#L113)). Thrust enters only the speed equation. γ̇ has no thrust term apart from the indirect effect of speed on q, and through q on α.
- Lever at 0 from t=0: IAS still rises 250 → 266.8 kt by t=30 s, on a −4.4° path.
- Lever at max from t=30: thrustPct reaches 0.918 by t=35 s. IAS reaches 346.4 kt at t=45 s while γ only goes from −4.4° to −3.31°.
- Past VMO the nose-up bias acts: γ is +0.29° at t=50 s and +8.93° at t=60 s with IAS 393.6 kt (the peak), then +25.89° at t=80 s with VS +16 222 fpm. Pitch reaches the 30° display clamp by t=85 s.

**(c) Releasing the stick in a bank [SIM c1, c2]**
- Full right stick for 2 s → φ = 30°, then released. φ stays at **30.00°** for the remaining 28 s ([integrator.ts:48-50](components/flightgame/physics/integrator.ts#L48)). Heading goes 92.3° → 153.2° (about 2.2°/s), and γ moves only −5.1° → −4.21° because `turnComp = 1/cos φ` adds 1.155 g ([integrator.ts:73-74](components/flightgame/physics/integrator.ts#L73)).
- Full right stick for 4.6 s → φ = 67° (the clamp, reached at 4.5 s), then released. φ = 56.94° at 6 s, 47.51° at 8 s, 41.79° at 10 s, 36.23° at 14 s, 33.43° at 22 s and 33.00° at 40 s ([integrator.ts:52-58](components/flightgame/physics/integrator.ts#L52)).
- Above 33° the code sets `turnComp = 1` ([integrator.ts:73-74](components/flightgame/physics/integrator.ts#L73)), so the vertical lift is m·g·cos φ. γ falls to −19.87° and VS to −12 274 fpm at t=20 s, IAS reaches 353 kt (over VMO), and the aircraft hits the ground at about t=23 s. There it is clamped and climbs away (item 9 in §5).

### Inferences
- What the player feels: pitch is "point and pull g" with no attitude protection, and long pulls produce near-vertical zooms that the PFD under-reports. Thrust acts as a pure speed knob, which is Airbus-ish, but there is no autothrust or speed protection that holds VMO. Roll is crisp and rate-commanded with an exact bank hold. Steep banks above 33° bleed altitude fast unless the player pulls.

### Gaps
- I did not test touch-level behaviour (two-thumb input) or the effect of the 10 Hz display on perceived handling on a device.

---

## 7. Summary: everything that sets the "feel", and departures from A320 behaviour noted in the code

### Takeaway
The feel comes from a small set of constants plus the input geometry and the display rate. The most significant departures from a real A320, beyond the A350 aircraft data, are:
- a display-only pitch limit with γ allowed to ±60°;
- no α-floor, autothrust or speed bands;
- α-prot that does not switch the stick to α command;
- an instantaneous roll-rate response;
- a 10 Hz PFD;
- an untrimmed starting state;
- broken ILS geometry.

### Cited Findings
| Knob | Value | Location |
|---|---|---|
| Stick scaling | dx/(size/2), clamped per axis to ±1, linear, relative origin, instant re-centre | [Sidestick.tsx:14](components/flightgame/controls/Sidestick.tsx#L14), [:24-37](components/flightgame/controls/Sidestick.tsx#L24), [:48-51](components/flightgame/controls/Sidestick.tsx#L48) |
| Stick size | portrait h/6; landscape min(max(0.15w,100), 0.8h) | [FlightGameScreen.tsx:118-124](components/flightgame/FlightGameScreen.tsx#L118), [:145-148](components/flightgame/FlightGameScreen.tsx#L145), [:167](components/flightgame/FlightGameScreen.tsx#L167) |
| Roll dead band | 0.05 (roll only, not rescaled) | [integrator.ts:17](components/flightgame/physics/integrator.ts#L17), [:47](components/flightgame/physics/integrator.ts#L47) |
| Max roll rate | 15°/s, or 7.5°/s in α-prot, applied instantly | [state.ts:47-48](components/flightgame/physics/state.ts#L47); [integrator.ts:61-63](components/flightgame/physics/integrator.ts#L61) |
| Bank hold / roll-back | hold to 33°; τ = 4 s back to 33° | [state.ts:44](components/flightgame/physics/state.ts#L44), [:49](components/flightgame/physics/state.ts#L49) |
| Bank limit | 67°, or 45° in α-prot/overspeed (hard clamp) | [state.ts:45-46](components/flightgame/physics/state.ts#L45); [integrator.ts:64](components/flightgame/physics/integrator.ts#L64) |
| nz range | −1 to +2.5 g, linear in stick, 1/cos φ compensation up to 33° | [state.ts:54-55](components/flightgame/physics/state.ts#L54); [integrator.ts:73-78](components/flightgame/physics/integrator.ts#L73) |
| Pitch response | α first-order lag, τ = 0.5 s (hard-coded locally) | [integrator.ts:100-102](components/flightgame/physics/integrator.ts#L100) |
| α ceiling / α-prot | αmax = CLmax/CLα = 14.58°; α-prot 13.13° (affects roll only) | [integrator.ts:36-42](components/flightgame/physics/integrator.ts#L36), [:95](components/flightgame/physics/integrator.ts#L95) |
| Overspeed bias | nz ≥ turnComp + 0.3·ramp above 340 kt, full at +20 kt | [integrator.ts:81-88](components/flightgame/physics/integrator.ts#L81); [state.ts:60-61](components/flightgame/physics/state.ts#L60) |
| Pitch "limit" | θ clamped to [−15°, +30°] for display only; γ limited to ±60° | [integrator.ts:16](components/flightgame/physics/integrator.ts#L16), [:119-120](components/flightgame/physics/integrator.ts#L119), [:130-131](components/flightgame/physics/integrator.ts#L130) |
| Thrust | lever 0–1 linear → τ = 2 s lag → 750 kN × ρ/ρ0; no idle, no detents, no A/THR | [ThrustLever.tsx:38-44](components/flightgame/controls/ThrustLever.tsx#L38); [integrator.ts:29-33](components/flightgame/physics/integrator.ts#L29) |
| Physics rate | fixed 60 Hz, accumulator, ≤ 0.25 s catch-up | [useGameLoop.ts:3-4](components/flightgame/useGameLoop.ts#L3), [:20-32](components/flightgame/useGameLoop.ts#L20) |
| Display rate | about 10 Hz (every 6 ticks), whole-tree React re-render | [FlightGameScreen.tsx:36](components/flightgame/FlightGameScreen.tsx#L36), [:93-96](components/flightgame/FlightGameScreen.tsx#L93) |
| Initial state | 3184 ft, 250 KCAS, γ −3°, α 0 (untrimmed), lever 25%, 220 t | [state.ts:64-68](components/flightgame/physics/state.ts#L64); [integrator.ts:155-174](components/flightgame/physics/integrator.ts#L155) |

- The code's own comments say it targets **A350** Normal Law and airframe data ([state.ts:20](components/flightgame/physics/state.ts#L20), [:28](components/flightgame/physics/state.ts#L28), [:40](components/flightgame/physics/state.ts#L40)). The FMA also shows `BTV` ([PFD.tsx:51](components/flightgame/pfd/PFD.tsx#L51)).
- Compared with the Airbus behaviours listed in the task brief (≈15°/s roll rate, neutral spiral stability to 33°, +30°/−15° pitch, 67° bank):
  - The code matches the 15°/s roll rate, the 33° hold, the roll-back above 33° and the 67° clamp.
  - It does **not** implement the +30°/−15° pitch limits as protections; they are display clamps only.
  - The flight-path hold at neutral stick is approximate: there is no cos γ (pitch-attitude) compensation in the nz demand ([integrator.ts:73-78](components/flightgame/physics/integrator.ts#L73)).

### Inferences
- If the goal is "A320 feel", the cheapest high-value fixes are:
  - make the θ limits real, by reducing nz authority near +30°/−15° and bounding γ consistently;
  - trim the initial α to give 1 g;
  - fix the VSI typo;
  - fix the x/y axis convention between `integrator.ts` and `ils.ts` and the nav map;
  - add VLS/α-prot/α-max/VMAX bands;
  - raise the PFD update rate, or move the instruments to Reanimated shared values;
  - switch the controls to react-native-gesture-handler so both thumbs work at once.
  These are suggestions inferred from the findings above, not tested changes.

### Gaps
- Real A320 numbers that would replace the A350 data (wing area, mass, thrust, VMO/MMO, protection speeds, C* shaping, roll time constant, sidestick travel) are outside this code-focused note and were not verified here. The physics and real-A320 researchers should supply them.
