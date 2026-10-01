# Flight-dynamics physics core of the flight game (code map + simulated behaviour)

Scope: `components/flightgame/physics/{state,integrator,atmosphere,ils}.ts`, plus every file that feeds or consumes them (`useGameLoop.ts`, `FlightGameScreen.tsx`, `controls/Sidestick.tsx`, `controls/ThrustLever.tsx`, `pfd/*`), and the in-repo design notes (`WARP.md`, `README.md`, `components/flightgame/flightcapacity/audio.md`, `assets/fcom/summary.txt`). All paths are repo-relative to `/home/user/procedures-claude-add-flight-documentation-4qG0M`. Line numbers refer to the single commit `be18dcf First`.

Simulation method (used as a source below, labelled "Sim Sx"). The four physics files were copied byte-for-byte to the scratchpad. Only the import specifiers were changed (`"./state"` became `"./state.ts"`); a diff confirms the files are otherwise identical. They were run with `node --experimental-strip-types` (Node 22.22) at the game's fixed `dt = 1/60 s`, with scripted pilot inputs. Harness: `/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/sim.ts`, `extra.ts` and `extra2.ts`. Raw outputs are `out_static.txt`, `out_s1.txt` … `out_s5.txt` in the same folder. "Trimmed level" start states were built from the code's own equations: γ=0, CL = W/(qS), α = CL/CLα, thrust = D/cos α / (Tmax·σ). The S1b run confirms such a state stays perfectly steady for 300 s.

---

## 1. What is the aircraft state vector and its initial values?

### Takeaway
The model is a 3-DOF point-mass state with **no rotational dynamics**: position (NED, m), TAS, flight-path angle γ, heading ψ, bank φ, pitch θ (derived), AoA α (lagged), constant mass, and thrust command/actual. Every aero, engine and mass constant is an **A350-900 ballpark** (S=443 m², 750 kN, 220 t), not an A320. The initial state is internally inconsistent (θ=1°, α=0, γ=−3°), which produces a visible transient on the first frames.

### Cited Findings
- `AircraftState` has these fields:
  - `x, y, z`: position in the "NED frame, metres. z is positive down, so altitude = -z".
  - `vTAS`: true airspeed, m/s.
  - `gamma`: flight-path angle, rad.
  - `psi`: heading, rad, "0 = north, π/2 = east".
  - `phi`: bank, rad.
  - `theta`: pitch, rad.
  - `alpha`: AoA, rad.
  - `mass`: kg.
  - `thrustCmd` (0..1, commanded) and `thrustPct` (0..1, "actual (lagged)").

  — [state.ts:1-17](components/flightgame/physics/state.ts#L1-L17)
- The state does **not** contain pitch rate q, roll rate p, yaw rate r, sideslip β, load factor, IAS/CAS, Mach, ground speed, wind, N1, fuel, CG, flap/gear/spoiler state or a trim position. IAS, VS and similar values are derived for display in `toPFDData` — [state.ts:1-17](components/flightgame/physics/state.ts#L1-L17); [FlightGameScreen.tsx:38-59](components/flightgame/FlightGameScreen.tsx#L38-L59)
- The constants block `C` is commented "Aero (A350-900 public-data ballparks)": `S: 443` m², `CLalpha: 5.5` /rad, `CLmax: 1.4` (clean), `CD0: 0.020`, `k: 0.043` ("L/D_max ≈ 17"), `alpha0: 0` — [state.ts:20-26](components/flightgame/physics/state.ts#L20-L26)
- Engines: "2× Trent XWB-84, SL static total" `TmaxSL: 750_000` N — [state.ts:28-29](components/flightgame/physics/state.ts#L28-L29)
- Physics and atmosphere constants: `g 9.80665`, `rho0 1.225`, `p0 101325`, `T0 288.15`, `lapse 0.0065` K/m, `R 287.05`, `gammaAir 1.4` — [state.ts:31-38](components/flightgame/physics/state.ts#L31-L38)
- Control-law constants are commented "A350 Normal Law, FCOM-derived":
  - `tauThrust 2.0` s.
  - `phiHold 33°`, `phiMaxClean 67°`, `phiMaxProt 45°`.
  - `rollRateMax 15°/s`, `rollRateProt 7.5°/s`, `rollBackTau 4` s.
  - `thetaMax +30°`, `thetaMin −15°`.
  - `nzMin −1.0`, `nzMax 2.5`.
  - `alphaProtFrac 0.9`, `vmoKt 340`, `vmoBiasRangeKt 20`.

  — [state.ts:40-61](components/flightgame/physics/state.ts#L40-L61)
- Initial-condition constants: `initAltFt 3184` ("Puts aircraft exactly on 3.0deg glideslope at 10 NM"), `initCasKt 250`, `initHeadingDeg 90`, `initThrust 0.25`, `initMass 220_000` kg — [state.ts:63-68](components/flightgame/physics/state.ts#L63-L68)
- Unit constants: `MS_TO_KT 1.94384`, `M_TO_FT 3.28084`, `MS_TO_FPM 196.85`, plus D2R/R2D. All are numerically correct — [state.ts:71-77](components/flightgame/physics/state.ts#L71-L77)
- `initialState()` returns:
  - x=0, y=0, z=−970.48 m.
  - vTAS = `casToTas(250/1.94384, rho)` = 134.81 m/s (262.1 kt TAS, M 0.401).
  - γ = −3°, ψ = 90°, φ = 0, **θ = 1°, α = 0**.
  - mass 220,000 kg, thrustCmd = thrustPct = 0.25.

  — [integrator.ts:155-174](components/flightgame/physics/integrator.ts#L155-L174); numbers from [Sim static](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_static.txt)
- Because α=0 at t=0, lift is zero on the first step. γ̇(t0) = −4.16 °/s, and the displayed pitch jumps from +1.00° to −2.90° after one 1/60 s frame. γ then sags to −4.94° (VS −2,322 fpm) by t=2 s before the α lag (τ=0.5 s) catches up — [Sim S1](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_s1.txt)
- At the initial point the forces are: σ = 0.9101, qS = 4.488 MN, 1-g CL = 0.481, drag 134.4 kN, thrust at 25% = 170.6 kN, W·sinγ = −112.9 kN. That gives an initial along-path acceleration of +0.678 m/s² (≈ +1.3 kt/s). Only **3.14 %** lever would hold 250 kt on a −3° path — [Sim static](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_static.txt)
- Reset (`onReset`) re-calls `initialState()` and sets the screen's thrust ref back to 0.25 — [FlightGameScreen.tsx:105-109](components/flightgame/FlightGameScreen.tsx#L105-L109). However, `ThrustLever` keeps its own internal `thrust`/`thrustRef`/`startRef`, which are seeded from `initial` only at mount — [ThrustLever.tsx:17-20](components/flightgame/controls/ThrustLever.tsx#L17-L20). After a reset the lever graphic therefore shows the old position, and the next drag jumps the command back to it.

### Inferences
- Mass is constant: `mass: s.mass` is passed through unchanged ([integrator.ts:149](components/flightgame/physics/integrator.ts#L149)). There is no fuel burn, no weight/CG effect beyond the fixed 220 t, and no configuration-dependent state.
- For an A320 port, every number in `C` (S, CLα, CLmax, CD0, k, TmaxSL, initMass) needs replacing. The control-law constants (33°/67°/45°, 15°/s, +2.5/−1 g, +30°/−15°) are Airbus-family normal-law values; the in-repo FCOM text confirms the lateral ones (see §6).
- The initial state is not trimmed. With neutral stick and 25 % lever the aircraft immediately sinks below the glideslope, then accelerates to VMO within about 55 s (§5). It never "flies the ILS" as the comment at [integrator.ts:159](components/flightgame/physics/integrator.ts#L159) intends.

### Gaps
- There is no git history (a single "First" commit) and no design doc for the physics, so the intended A320 vs A350 target cannot be confirmed beyond the code comments.

---

## 2. What integration method and timestep are used, and what clamps and limits apply?

### Takeaway
The game uses a **fixed 1/60 s step** driven by a requestAnimationFrame accumulator, capped at 0.25 s of catch-up per frame. Each step is a mixed scheme:
- **Exact exponential discretisation** for the two first-order lags (thrust and α).
- **Explicit (forward) Euler** for V and γ, using the old γ and V.
- **Semi-implicit (symplectic-style) Euler** for φ→ψ and for position, which use the freshly updated φ, V, γ and ψ.

Many hard clamps exist. Some are physical (CL ≤ CLmax, nz ∈ [−1, 2.5]); one is purely cosmetic (θ).

### Cited Findings
- `FIXED_DT = 1/60`, `MAX_ACCUM_S = 0.25`. The rAF loop adds the elapsed time (capped at 0.25 s) to an accumulator and calls `tick(FIXED_DT)` while `accumulator >= FIXED_DT` — [useGameLoop.ts:3-31](components/flightgame/useGameLoop.ts#L3-L31)
- Each tick calls `step(state, {stickX, stickY, thrust}, dt)`. The PFD React state is refreshed every 6 ticks (`HUD_EVERY_N_FRAMES = 6`, ~10 Hz) — [FlightGameScreen.tsx:36](components/flightgame/FlightGameScreen.tsx#L36), [FlightGameScreen.tsx:82-98](components/flightgame/FlightGameScreen.tsx#L82-L98)
- Thrust lag: `lagAlpha = 1 - exp(-dt/τ)`, then `thrustPct += (cmd - thrustPct)·lagAlpha` (exact discretisation) — [integrator.ts:31-32](components/flightgame/physics/integrator.ts#L31-L32)
- AoA lag: `tauPitch = 0.5` s, with the same exponential form toward `targetAlpha` — [integrator.ts:99-102](components/flightgame/physics/integrator.ts#L99-L102)
- Bank: `phi = s.phi + rollRateCmd·dt`, clamped to ±phiLimit. The **new** φ is then used for ψ̇ and for `L·cos(phi)` — [integrator.ts:63-67](components/flightgame/physics/integrator.ts#L63-L67), [integrator.ts:115-116](components/flightgame/physics/integrator.ts#L115-L116)
- Speed and path: `vDot` and `gammaDot` use the **old** `s.gamma` and `v = max(s.vTAS, 1)`. Then `vTAS = max(0, s.vTAS + vDot·dt)` and `gamma = clamp(s.gamma + gammaDot·dt, ±60°)` — [integrator.ts:113-120](components/flightgame/physics/integrator.ts#L113-L120)
- Position uses the **new** vTAS, γ and ψ:
  - `z = s.z - vTAS·sin(gamma)·dt`
  - `vN = vTAS·cosγ·cosψ` integrates into x
  - `vE = vTAS·cosγ·sinψ` integrates into y

  — [integrator.ts:123](components/flightgame/physics/integrator.ts#L123), [integrator.ts:134-137](components/flightgame/physics/integrator.ts#L134-L137)
- Full list of clamps and limits:
  - Inputs: thrust ∈ [0, 1] ([L30](components/flightgame/physics/integrator.ts#L30)); stickX and stickY ∈ [−1, 1] ([L45](components/flightgame/physics/integrator.ts#L45), [L71](components/flightgame/physics/integrator.ts#L71)).
  - Roll deadband 0.05, applied to roll only ([L17](components/flightgame/physics/integrator.ts#L17), [L47](components/flightgame/physics/integrator.ts#L47)).
  - φ ∈ ±67° (±45° under protection) ([L40-41](components/flightgame/physics/integrator.ts#L40-L41), [L64](components/flightgame/physics/integrator.ts#L64)).
  - nz ∈ [−1, 2.5] ([L89](components/flightgame/physics/integrator.ts#L89)).
  - targetCL ≤ CLmax, with no lower bound ([L95](components/flightgame/physics/integrator.ts#L95)).
  - `GAMMA_LIMIT` ±60° ([L16](components/flightgame/physics/integrator.ts#L16), [L120](components/flightgame/physics/integrator.ts#L120)).
  - vTAS ≥ 0, with divisions using v ≥ 1 m/s ([L26](components/flightgame/physics/integrator.ts#L26), [L118](components/flightgame/physics/integrator.ts#L118)).
  - Ground: z ≤ 0, and γ is forced to ≥ 0 at z = 0 ([L124-127](components/flightgame/physics/integrator.ts#L124-L127)).
  - θ ∈ [−15°, +30°] ([L130-131](components/flightgame/physics/integrator.ts#L130-L131)).
  - ψ wrapped to [0, 2π) ([L14](components/flightgame/physics/integrator.ts#L14), [L68](components/flightgame/physics/integrator.ts#L68)).
- The θ clamp is **output-only**. `theta = clamp(gamma + alpha)` is never fed back into any derivative, so γ can reach ±60° while θ reads +30°/−15°. Measured examples:
  - Full aft stick: γ peaks at **58.46°** (t = 12.9 s) while θ shows 30.00° — [Sim S3f / extra.ts](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_s3.txt)
  - Full forward stick: γ reaches −39.6° while θ shows −15.00° — [Sim S4d](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_s4.txt)
- A trimmed level state (3184 ft / 250 KCAS / lever 19.76 %) stays exactly constant for 300 s, so the discretisation is numerically stable and self-consistent at this dt — [Sim S1b](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_s1.txt)

### Inferences
- If a frame takes more than 0.25 s, simulated time runs slower than real time. Rendering does not interpolate between physics steps.
- With dt = 1/60 and the slowest dynamics (τα = 0.5 s, phugoid tens of seconds), forward Euler is adequate. Moving to RK4 would not change the qualitative behaviour. The realism problems come from the model, not the integrator.

### Gaps
- None for the code. Device-side frame timing (JS-thread hitches on React Native) was not measured.

---

## 3. How are forces computed: a real force model or an arcade model?

### Takeaway
It is a **genuine point-mass force model** in wind axes:
- Lift = ½ρV²S·CL.
- Drag polar CD = CD0 + k·CL².
- Thrust along the body axis.
- Weight resolved along and normal to the flight path.

These forces are integrated as V̇ and γ̇. Pitch, however, is **not** a moment model. The pilot's stick sets a **load-factor demand** (Airbus-style normal law). That demand is inverted into a target CL and α, and α follows the target through a 0.5 s first-order lag. There is no pitching moment, no elevator, no trim, no CG, no short-period dynamics and no aerodynamic stall.

### Cited Findings
- nz demand law:
  - `turnComp = |φ| ≤ 33° ? 1/cos φ : 1`
  - `nzSpan = stickY ≥ 0 ? nzMax − turnComp : turnComp − nzMin`
  - `nzCmd = turnComp + stickY·nzSpan`

  Full aft = +2.5 g, neutral = 1/cos φ, full forward = −1 g, linear in between — [integrator.ts:70-78](components/flightgame/physics/integrator.ts#L70-L78)
- High-speed protection: when `vCASKt > 340`, `nzCmd = max(nzCmd, turnComp + 0.3·ramp)`, with `ramp = clamp((vCAS−340)/20, 0, 1)`. This adds up to +0.3 g nose-up and overrides forward stick — [integrator.ts:80-88](components/flightgame/physics/integrator.ts#L80-L88)
- Inversion of the demand to α:
  - `qS = 0.5·rho·v²·S`
  - `liftNeeded = nz·m·g`
  - `targetCL = liftNeeded / max(qS, 1)`, capped at `CLmax`
  - `targetAlpha = alpha0 + targetCL/CLalpha`

  — [integrator.ts:91-97](components/flightgame/physics/integrator.ts#L91-L97)
- Lift and drag: `CL = (alpha − alpha0)·CLalpha`; `L = CL·qS`; `CD = CD0 + k·CL²`; `D = CD·qS` — [integrator.ts:104-110](components/flightgame/physics/integrator.ts#L104-L110)
- Equations of motion (quoted):
  ```ts
  const vDot = (T * Math.cos(alpha) - D - s.mass * C.g * Math.sin(s.gamma)) / s.mass;
  const gammaDot = (L * Math.cos(phi) - s.mass * C.g * Math.cos(s.gamma)) / (s.mass * v);
  ```
  — [integrator.ts:113-116](components/flightgame/physics/integrator.ts#L113-L116)
- Attitude is derived: `theta = gamma + alpha` (then clamped) — [integrator.ts:130-131](components/flightgame/physics/integrator.ts#L130-L131)
- Derived aero numbers (Sim static):
  - α_max = CLmax/CLα = **14.58°**; α_prot = 0.9·α_max = **13.13°**.
  - (L/D)max = 1/(2√(CD0·k)) = **17.05** at CL = 0.682.
  - At 220 t: 1-g stall speed (CLmax) = **146.5 KCAS**; 1-g speed at α_prot = **154.4 KCAS**; minimum-drag speed = **209.9 KCAS**.
  - Level trim at 3184 ft / 250 KCAS: α 5.01°, CL 0.481, D 134.4 kN, lever 19.8 %.
  - Level trim at 160 KCAS: α 12.23°, lever 21.8 %.

  — [Sim static](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_static.txt)
- Max thrust-to-weight is 750 kN / (220 t·g) = 0.348. Computed from [state.ts:29](components/flightgame/physics/state.ts#L29) and [state.ts:68](components/flightgame/physics/state.ts#L68).
- The in-repo FCOM text (an **A350** FCOM; "On the A350, to reduce the aircraft weight…" at [summary.txt:271](assets/fcom/summary.txt)) describes normal law as "a load factor demand law with auto trim and full flight envelope protection… With the sidestick at neutral and the wings level, the flight control system maintains 1g in pitch, **corrected for pitch attitude**" — [summary.txt:1172-1178](assets/fcom/summary.txt)
- The code's neutral demand is `1/cos φ`, with no pitch-attitude (cos θ or cos γ) correction — [integrator.ts:73-78](components/flightgame/physics/integrator.ts#L73-L78). With wings level and α settled, L = m·g, so γ̇ = g(1 − cos γ)/V ≥ 0 for any γ ≠ 0. The neutral-stick flight path therefore **always drifts upward**:
  - Starting at γ = +10° with max thrust and neutral stick, γ goes 10.00° → 10.68° (10 s) → 11.52° (20 s) → 15.45° (60 s) → 20.58° (90 s, θ display clamped at 30°). Speed then collapses to 164 kt and the aircraft pitches over to γ −5.7° at 120 s — [Sim S3g](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_s3.txt)

### Inferences

**What IS and IS NOT modeled (from the code above):**

| Modeled | Not modeled |
|---|---|
| Point-mass V̇ and γ̇ with lift, drag polar, thrust·cos α, weight | Pitching moment, elevator, THS/auto-trim, CG, pitch inertia, short period (only a 0.5 s α lag) |
| Linear CL(α) with a hard cap at CLmax | CL break, stall, buffet, post-stall, wing drop |
| Parabolic drag polar with constant CD0 and k | Mach/wave drag, flaps/slats, gear drag, speedbrakes, spoilers, ground effect |
| Load-factor demand law (+2.5/−1 g) with turn compensation ≤ 33° | Pitch-attitude correction of the 1-g demand, pitch-rate (C*) blending, flare law, ground law, alternate/direct laws |
| α_prot flag (bank and roll-rate limits only) | α-prot pitch law (stick commanding α), α-floor / auto-TOGA, VLS |
| HSP: +0.3 g nose-up bias above 340 kt, bank limit 45° | MMO, return of bank to 0 under HSP, speedbrake auto-extension, an effective VMO cap |
| Coordinated-turn heading rate | Sideslip, rudder, yaw damper, adverse yaw, roll inertia, Dutch roll, spiral mode (beyond the 33° logic) |
| First-order thrust lag, density-ratio lapse | N1/EGT/FF, spool non-linearity, idle thrust > 0, Mach lapse, detents, reversers, autothrust, engine failure |
| Constant mass | Fuel burn, weight change |
| Ground plane clamp (z = 0) | Landing gear, friction, brakes, rotation, crash/hard-landing detection, wind, turbulence |

- The force model is physically sound (energy-consistent), so speed–attitude trades behave qualitatively like a real aircraft. The protections are thin approximations, and the "attitude" is only a derived output.

### Gaps
- The DSC-22-27-20 protection chapters (pitch-attitude, α and load-factor protection details) are only cross-referenced in `assets/fcom/summary.txt` ([summary.txt:1138-1144](assets/fcom/summary.txt)), not included. The code's "FCOM-derived" +30°/−15° pitch limits and +2.5/−1 g limits therefore cannot be verified from in-repo text.

---

## 4. How does the thrust lever map to thrust (spool lag, idle/CLB/TOGA, lapse)?

### Takeaway
Lever position (0..1) maps **linearly** to commanded thrust fraction. Actual thrust follows through a **single first-order lag, τ = 2.0 s** (63 % in 2 s, 95 % in 6 s, the same speed up and down). Thrust is `thrustPct·750 kN·(ρ/ρ0)`. Idle gives exactly 0 N. There are no detents, no N1, no Mach/speed lapse, no autothrust, and thrust is not shown anywhere on the PFD.

### Cited Findings
- `thrustCmd = clamp(i.thrust, 0, 1)`; `lagAlpha = 1 − exp(−dt/C.tauThrust)`; `thrustPct += (thrustCmd − thrustPct)·lagAlpha`; `T = thrustPct·C.TmaxSL·(rho/C.rho0)` — [integrator.ts:29-33](components/flightgame/physics/integrator.ts#L29-L33)
- `tauThrust: 2.0` s, "first-order thrust lag" — [state.ts:41](components/flightgame/physics/state.ts#L41)
- Lever UI behaviour:
  - Drag-relative: `delta = −g.dy/height`; `next = clamp(start + delta, 0, 1)` — [ThrustLever.tsx:38-44](components/flightgame/controls/ThrustLever.tsx#L38-L44)
  - Detent marks at 25/50/75 % are **visual only** and do not snap — [ThrustLever.tsx:57-62](components/flightgame/controls/ThrustLever.tsx#L57-L62)
- Thrust is applied along the body axis (`T·cos(alpha)` in V̇). There is no `T·sin α` term in the γ̇ equation — [integrator.ts:113-116](components/flightgame/physics/integrator.ts#L113-L116)
- Lag measured from 0 % with lever set to 1: 39.3 % at 1 s, 63.2 % at 2 s, 86.5 % at 4 s, 95.0 % at 6 s, 99.3 % at 10 s. From level trim (19.8 %): 51.3 % at 1 s, 70.5 % at 2 s, 89.1 % at 4 s, 96.0 % at 6 s. Idle cut from 19.8 %: 12.0 % at 1 s, 4.4 % at 3 s, 1.0 % at 6 s — [Sim S2](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_s2.txt)
- Max thrust vs altitude (lever = 1, T ∝ σ): 750 kN at SL; 683 kN at 3184 ft; 554 kN at 10,000 ft; 400 kN at FL200; 281 kN at FL300; 223 kN at 36,089 ft; 176 kN at FL410 — [Sim static](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_static.txt)
- Lever settings needed for level flight at 220 t: 19.8 % (3184 ft / 250 KCAS), 24.4 % (10,000 ft / 250), 40.2 % (FL200 / 300), 63.9 % (FL350 / 280 "KCAS", M 0.873) — [Sim static](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_static.txt)
- Speed response to a full-thrust step from level trim with neutral stick: +1.0 kt after 1 s, +3.4 kt after 2 s, +10.3 kt after 4 s, +35.5 kt after 10 s, +76.2 kt after 20 s. VMO (340) is crossed at 23.65 s (measured in `extra3.ts`). Then HSP plus the neutral-stick γ drift produce a large phugoid: γ +21.6° and VS +12,800 fpm at 60 s; 160 kt and θ (clamped) 30° at 90 s; γ −16° at 120 s — [Sim S2a](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_s2.txt)
- `PFDData.thrustPct` is populated ([FlightGameScreen.tsx:54](components/flightgame/FlightGameScreen.tsx#L54)) but never rendered. `PFD.tsx` only declares it in the type ([PFD.tsx:17](components/flightgame/pfd/PFD.tsx#L17)), and no other PFD component reads it.
- No autothrust or autopilot logic exists anywhere. The FMA shows **static** text "SPEED", "G/S", "LOC", "CAT3 DUAL", "AP1+2", "1FD2", "A/THR" — [PFD.tsx:48-77](components/flightgame/pfd/PFD.tsx#L48-L77)

### Inferences
- A real high-bypass engine accelerates slowly from idle and faster near the top. A single symmetric τ = 2 s lag is much faster and more linear than a real idle-to-TOGA spool (real value to be sourced by the A320 researcher).
- σ-only lapse with no Mach term and 0 N at idle makes idle descents too steep, and gives too much thrust at cruise Mach.
- The static "A/THR SPEED" FMA is misleading, because nothing holds speed.

### Gaps
- Real A320 (CFM56-5B / LEAP-1A) spool times, idle thrust and lapse are outside the codebase and not covered here.

---

## 5. Pitch-up without thrust, stall and minimum speed, pitch-down with idle and overspeed: what happens?

### Takeaway
Energy is traded correctly: V̇ contains −g·sin γ, so pitching up without thrust bleeds speed (~1 kt/s at γ ≈ 3°), and pitching down accelerates the aircraft. There is **no aerodynamic stall**. α is hard-capped at α_max = 14.58°, so a slow aircraft "mushes" (lift < weight, γ falls, nose drops, speed recovers) with a STALL banner but no CL loss. There is also no α-prot pitch law and no α-floor.

Protections are weak:
- Holding full aft stick reaches **γ 58°** and **40 KIAS**.
- Holding full forward stick at idle reaches **573 KIAS / M 0.95**.
- With neutral stick and constant lever, the long-term attractor is the back side of the drag curve near α_max.

### Cited Findings
- **S1 (game start, no input, lever 25 %).** IAS rises 250 → 269.5 (10 s) → 303.9 (30 s) → 344.5 kt (60 s, altitude 987 ft), so overspeed occurs on the glideslope. The aircraft never captures 3°: γ ≈ −4.9° → −3.0°. HSP (nz 1.063) then pulls it into a climb: +1,602 fpm at 90 s. Long-term, still with no input, it slows down the back side: 217 kt at 300 s, 162 kt at 600 s (α 11.9°), 148.4 kt at 750 s (α 14.2°, near α_max), 152 kt at 900 s and 6,961 ft — [Sim S1](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_s1.txt)
- **S2b (idle, neutral stick, from level trim).** The FBW roughly holds the path while speed bleeds: 241.2 kt (10 s), 221.8 kt (30 s), 197.7 kt (60 s), 161.3 kt (120 s). Altitude falls only 3184 → 2470 ft, γ −2.1° and α 12.0° at 120 s — [Sim S2b](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_s2.txt)
- **S3a/S3b (pull to θ 10°, then release; neutral stick holds ≈1 g):**

| t (s) | S3a IAS (kt), lever 19.8 % | S3a VS (fpm) | S3b IAS (kt), idle | S3b VS (fpm) | S3b α (°) |
|---|---|---|---|---|---|
| 3 | 247.2 | +1384 | 245.6 | +1365 | 5.2 |
| 10 | 240.1 | +1321 | 231.4 | +1208 | 5.8 |
| 30 | 221.4 | +1124 | 193.8 | +743 | 8.3 |
| 60 | 197.3 | +855 | 146.2 (STALL) | +115 | 14.48 |
| 75 | 186.6 | +728 | 143.2 (STALL) | −1987 | 14.58 (cap) |
| 90 | 176.6 | +606 | 159.0 | −1929 | 12.5 |
| 120 | 158.5 | +371 | 179.7 | −1609 | 9.7 |

  Source: [Sim S3](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_s3.txt). After release, θ settles at about 8.2° with γ ≈ 3.0°.
- **S3c/S3d/S3e (pilot actively holds θ = 10°):**
  - Trim lever: speed decays to 190 kt at 60 s, then settles in level flight at about 177 kt (α ≈ 10°, VS +19 fpm at 120 s).
  - Idle: 159 kt at 60 s, settling into a ~1,000–1,085 fpm descent at about 150 kt with α 13.95° (just under α_max).
  - Max lever: climbs at 4,000–5,300 fpm and reaches 343 kt at 60 s, where HSP engages.

  — [Sim S3](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_s3.txt)
- **S3f (full aft stick held, trim lever).**
  - nz reaches 2.43 g.
  - γ climbs at about 6.5°/s: 15.8° (3 s), 28.9° (5 s), 45.7° (8 s), peak **58.46°** at 12.9 s.
  - θ shows 30.00° from about 4 s; α is pinned at 14.58° from about 6 s.
  - IAS drops to 76 kt (15 s, STALL) and a minimum of **39.8 kt**.
  - It then dives to γ −43° (θ display −15°) and oscillates. γ_min is −55.8°.

  — [Sim S3f / extra.ts](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_s3.txt)
- Stall logic in code:
  - `targetCL` is capped at `CLmax`, which is also the comment's "α-max clamp (= stall protection)" — [integrator.ts:91-95](components/flightgame/physics/integrator.ts#L91-L95)
  - `alphaProtActive = s.alpha > 0.9·alphaMax` only changes `phiLimit` (45°) and `rollRateMax` (7.5°/s) — [integrator.ts:35-42](components/flightgame/physics/integrator.ts#L35-L42)
  - `isStalled()` returns true when the **1-g** CL needed at the current q exceeds CLmax, i.e. V < Vs1g. It ignores actual α and load factor — [integrator.ts:176-182](components/flightgame/physics/integrator.ts#L176-L182). It drives a red "STALL" banner — [PFD.tsx:101-105](components/flightgame/pfd/PFD.tsx#L101-L105)
- **S4 (pitch down, idle):**
  - **S4a**, 3184 ft / 250 kt, push to θ −5° then release: γ ≈ −7°, VS ≈ −3,300 fpm, speed 256 (5 s) → 283 (30 s) → 303.5 kt (60 s). Ground contact at about 63 s at about −2,800 fpm. Nothing happens on contact.
  - **S4b**, FL200 / 300 kt, same input: 339.6 kt at 60 s. HSP (nz 1.05) then shallows the path to −2.8° and caps speed near 343.5 kt.
  - **S4c**, holding θ −10° at idle: pilot and HSP fight. IAS oscillates between 340 and **365 kt**, and γ swings −12° ↔ +2°.
  - **S4d**, full forward stick: nz −1 g for about 8 s, θ display pinned at −15° while γ reaches −39.6°. HSP then overrides the stick to +1.3 g, but speed still builds to 411 kt (15 s), 457 kt (20 s, M 0.87), 530 kt (30 s, M 0.93) and **572.8 kt / M 0.951** at 40 s.

  — [Sim S4](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_s4.txt)
- Ground test (initial state, idle, slight push held):
  - First contact at t = 22.47 s at **−14,150 fpm and 354 kt**. The step sets z = 0 and γ = 0 and leaves speed untouched.
  - The aircraft bounces back to 113 ft (30 s), then slides at z = 0, decelerating only by aero drag (~1 kt/s): 325.9 kt at 40 s → 144.9 kt at 230 s.
  - The STALL banner appears while on the ground.

  — [Sim extra.ts](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/extra.ts); code at [integrator.ts:122-127](components/flightgame/physics/integrator.ts#L122-L127)

### Inferences
- The speed-decay-on-pitch-up behaviour is qualitatively realistic for an Airbus in normal law, which has no speed stability and holds the path while speed bleeds. The departures from real Airbus behaviour are:
  - (a) Neutral stick at γ ≠ 0 drifts the path upward (nz = 1 instead of 1·cos θ).
  - (b) There is no α-prot law, so neutral stick would not hold α_prot; the code simply caps α at α_max and lets the aircraft sink.
  - (c) There is no α-floor auto-TOGA.
  - (d) The STALL banner logic does not match normal-law behaviour.
  - (e) Pitch-attitude limits are cosmetic.
  - (f) HSP is far too weak: +0.3 g bias only, no MMO, no speedbrakes.
- Because CL never drops beyond CLmax, the "stall" recovery is automatic and benign. Speed recovers as soon as γ goes negative.
- The very large phugoid excursions (S2a, S3g) come from combining the nz = 1 neutral demand (upward γ drift) with the HSP nose-up bias.

### Gaps
- Real A320 behaviour at α_prot / α_max / α-floor, the real VMO/MMO and the HSP limits are not in the codebase. They are left to the A320 researcher.

---

## 6. How are bank and turn modeled?

### Takeaway
Roll is a **pure rate command**: φ̇ = stickX·15°/s, with no roll inertia. The neutral-stick logic follows the Airbus pattern (hold bank ≤ 33°; roll back toward 33° with τ = 4 s; limit 67°, or 45° under protection). Heading uses the coordinated-turn formula ψ̇ = g·tan φ / V(TAS), which matched the simulation exactly (2.41°/s at 30° and 250 KCAS).

Turn compensation (nz = 1/cos φ) applies only for |φ| ≤ 33°. Two defects follow:
- The exponential roll-back approaches 33° **from above and never re-enters** the ≤ 33° envelope. After any bank beyond 33°, releasing the stick leaves the aircraft in a 33° bank with 1 g demanded, which becomes a **spiral dive**.
- The bank limit **snaps** from 67° to 45° in one frame when the overspeed flag sets.

### Cited Findings
- Lateral law: within the 0.05 deadband, `rollRateCmd = 0` if |φ| ≤ 33°; otherwise `rollRateCmd = clamp((sign(φ)·33° − φ)/4, ±rollRateMax)`. Outside the deadband, `rollRateCmd = stickX·rollRateMax`. Then `phi = clamp(s.phi + rollRateCmd·dt, ±phiLimit)` — [integrator.ts:44-64](components/flightgame/physics/integrator.ts#L44-L64)
- `phiLimit` = 45° if α-prot is active or `vCASKt > 340`, else 67°. `rollRateMax` = 7.5°/s under α-prot, else 15°/s — [integrator.ts:39-42](components/flightgame/physics/integrator.ts#L39-L42)
- Heading: `psiDot = g·tan(phi)/v` and `psi = wrap2pi(psi + psiDot·dt)` — [integrator.ts:66-68](components/flightgame/physics/integrator.ts#L66-L68)
- Vertical: `gammaDot = (L·cos(phi) − m·g·cos γ)/(m·v)`, with neutral-stick `nzCmd = 1/cos φ` only while |φ| ≤ 33° — [integrator.ts:72-78](components/flightgame/physics/integrator.ts#L72-L78), [integrator.ts:115-116](components/flightgame/physics/integrator.ts#L115-L116)
- The in-repo FCOM (A350) states:
  - Roll-rate demand law, "maximum achievable roll rate is 15 °/s", "7.5 °/s, if angle of attack protection is active".
  - Below 33° the law "maintains a constant bank angle when the sidestick is at neutral".
  - Above 33° "the bank angle returns to 33 ° if the sidestick is at neutral".
  - Bank limits "67 ° in clean configuration" and "45 ° when the high speed protection is active (in this case, the bank angle returns to 0 when the sidestick is at neutral)".
  - "In normal turns (up to 33° of bank), no pitch correction is required".

  — [summary.txt:1269-1323](assets/fcom/summary.txt), [summary.txt:1177-1178](assets/fcom/summary.txt)
- **S5a**, 30° bank at 250 KCAS with trim lever:
  - Roll-in takes 2 s (15°/s).
  - Turn rate is 2.41–2.43°/s, equal to g·tan φ/V.
  - nz settles at 1.155 (= 1/cos 30°).
  - The roll-in transient leaves γ at −0.3°, which is never recovered: steady sink of about −135 to −142 fpm (3184 → 2911 ft in 120 s).
  - Speed falls only 250 → 248.1 kt.

  — [Sim S5a](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_s5.txt)
- **S5d**, 30° bank at 160 KCAS:
  - Turn rate is 3.8°/s.
  - α hits the 14.58° cap at about 20 s, so lift is limited and the sink grows to about −360 to −383 fpm.
  - Roll-in is slowed (28.6° at 2 s) because the α_prot flag drops the roll rate to 7.5°/s.

  — [Sim S5d](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_s5.txt)
- **S5b**, roll to 45° then release:
  - φ decays 45 → 40.5 (5 s) → 35.1 (10 s) → 33.2 (20 s) → 33.0 (30 s).
  - φ − 33° = 12.0° (3 s), 2.13° (10 s), 0.174° (20 s), 0.0142° (30 s), 0.00116° (40 s). `|phi| <= phiHold` is false throughout.
  - Turn compensation therefore stays off: γ −7.0° (10 s), −12.5° (20 s), −16.4° (30 s), with VS −9,943 fpm and 344.8 kt at 30 s, and 734 ft altitude.

  — [Sim S5b](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_s5.txt), [Sim extra2.ts](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/extra2.ts)
- The neutral-stick nz demand jumps from 1.1924 g at φ = 33.0° to 1.0000 g at φ = 33.1°, a 0.19 g step discontinuity — [Sim extra.ts](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/extra.ts)
- **S5c**, full right stick held:
  - φ reaches 67° at 4.47 s (measured in `extra3.ts`); turn rate is about 9.6°/s.
  - With 1 g demanded, the result is a spiral dive: γ −26°, VS −14,200 fpm at 15 s.
  - At about 20 s (> 340 kt) φ is clamped to 45° immediately. A separate test shows **63.0° → 45.0° in one 1/60 s step**, an implied 1,080°/s roll.
  - Ground contact at about 21 s at about −19,000 fpm; the aircraft then keeps turning at 45° bank on the ground.

  — [Sim S5c](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_s5.txt), [Sim extra2.ts](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/extra2.ts)

### Inferences
- The turn kinematics (rate and load factor) are correct for a coordinated turn. Missing:
  - Sideslip, rudder, yaw damper, adverse yaw and roll inertia: roll rate jumps to 15°/s instantly.
  - The HSP "bank returns to 0" behaviour.
- The 33° asymptote bug could be fixed in two ways: snap or overshoot slightly into ≤ 33°, or keep turn compensation on whenever |φ| is close to 33° during roll-back. In a real Airbus, pitch compensation above 33° is the pilot's job, but neutral stick returns the aircraft to 33° and normal compensation then applies.

### Gaps
- None for the code. Real A320 roll-mode time constants are not in the repo.

---

## 7. How does atmosphere.ts model density, temperature, pressure and speed of sound, and are IAS/TAS/Mach conversions correct?

### Takeaway
`isa()` is a correct ISA implementation: a troposphere with lapse rate 0.0065 K/m to 11 km, then an isothermal layer at 216.65 K with exponential pressure, extended to any altitude. ρ = p/(RT) and a = √(γRT).

However, the "CAS" used for the speed tape, VMO and initial speed is actually **EAS**: `TAS·√σ`, the comment's "incompressible approximation". It under-reads true CAS by about 0.5 kt at 3,000 ft, 6 kt at FL200 and 14–16 kt at FL300–FL370. Mach is never computed or used; the speed of sound is returned but unused.

### Cited Findings
- Tropopause constants: `TROPOPAUSE_M = 11_000`, `T_TROPO = T0 − lapse·11000`, `P_TROPO = p0·(T_TROPO/T0)^(g/(lapse·R))` — [atmosphere.ts:10-13](components/flightgame/physics/atmosphere.ts#L10-L13)
- `isa(h)` clamps h to ≥ 0. In the troposphere it uses `T = T0 − lapse·h` and `p = p0·(T/T0)^(g/(lapse·R))`; above, `T = T_TROPO` and `p = P_TROPO·exp(−g(h−11000)/(R·T_TROPO))`. It returns `rho = p/(R·T)` and `a = sqrt(1.4·R·T)` — [atmosphere.ts:15-29](components/flightgame/physics/atmosphere.ts#L15-L29)
- Computed values: SL 288.15 K / 101,325 Pa / 1.2250 kg/m³; 3184 ft 281.84 K / 90,197 Pa / σ 0.9101; 36,089 ft 216.65 K / 22,632 Pa / ρ 0.3639; a = 661.5 kt at SL and 573.6 kt above the tropopause — [Sim static](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_static.txt)
- Airspeed conversions, quoted:
  ```ts
  // Low-speed (incompressible) approximation. Good enough for phase 1.
  export function tasToCas(vTAS, rho) { return vTAS * Math.sqrt(rho / C.rho0); }
  export function casToTas(vCAS, rho) { return vCAS / Math.sqrt(rho / C.rho0); }
  ```
  — [atmosphere.ts:31-38](components/flightgame/physics/atmosphere.ts#L31-L38)
- These conversions feed:
  - The PFD speed tape: `iasKt = tasToCas(...)·MS_TO_KT` — [FlightGameScreen.tsx:41](components/flightgame/FlightGameScreen.tsx#L41), [FlightGameScreen.tsx:48](components/flightgame/FlightGameScreen.tsx#L48)
  - The overspeed check — [integrator.ts:27](components/flightgame/physics/integrator.ts#L27), [integrator.ts:39](components/flightgame/physics/integrator.ts#L39)
  - The initial TAS — [integrator.ts:158](components/flightgame/physics/integrator.ts#L158)
- The `a` returned by `isa()` is not read anywhere in the code (grep of components/ and app/); no Mach number is computed — [atmosphere.ts:27-28](components/flightgame/physics/atmosphere.ts#L27-L28)
- Code "CAS" (EAS) vs compressible ISA CAS, computed in the harness with CAS = a0·√(5[(qc/p0 + 1)^(2/7) − 1]) and qc = p[(1 + 0.2M²)^3.5 − 1]:

| Alt / Mach | TAS (kt) | code "CAS" (kt) | compressible CAS (kt) | error (kt) |
|---|---|---|---|---|
| 3184 ft / 0.38 | 248.6 | 237.2 | 237.6 | −0.5 |
| 10,000 ft / 0.45 | 287.2 | 246.8 | 248.7 | −1.9 |
| FL200 / 0.60 | 368.6 | 269.0 | 275.3 | −6.3 |
| FL300 / 0.78 | 459.7 | 281.2 | 295.6 | −14.4 |
| FL350 / 0.78 | 449.6 | 250.3 | 264.4 | −14.1 |
| FL370 / 0.82 | 470.3 | 250.8 | 266.9 | −16.1 |

  — [Sim static](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_static.txt)

### Inferences
- The ISA constants match the standard ISA values (288.15 K, 101,325 Pa, 1.225 kg/m³, 6.5 K/km, R = 287.05, g = 9.80665, exponent g/(LR) ≈ 5.256), and the 11 km values (216.65 K, ~22,632 Pa) match the standard tropopause. I could not fetch an external reference to cite (see Gaps).
- There is no ISA deviation, no QNH/QFE and no altimeter setting. True altitude equals pressure altitude, and there is no layer above 20 km, which is irrelevant for an A320.
- Because the code's CAS reads low at altitude, the 340 kt overspeed check fires late (high in true CAS) at cruise. With no Mach computation at all there can be no MMO and no compressibility drag rise.

### Gaps
- The external ISA and CAS reference pages (Wikipedia, NASA GRC, aerotoolbox) were **blocked by the network egress proxy**. The ISA constants and the subsonic CAS formula above are standard textbook relations, but they are unverified against a fetched source in these notes.

---

## 8. What does ils.ts do, and does it affect the flight dynamics?

### Takeaway
`ils.ts` is **display-only**. It computes localizer and glideslope angular deviations, normalised dots, the FPV ("bird") and a DME readout for the PFD, and never feeds back into `step()`. It contains a **coordinate-frame mismatch** with the integrator: the ILS treats x as East and y as North, while the integrator treats x as North and y as East. Flying the initial heading of 090° therefore moves the aircraft perpendicular to the runway axis, and the localizer pegs within about 10 s.

### Cited Findings
- `defaultILS`: threshold at x = 18,520 m ("Exactly 10 NM"), y = 0; `runwayCourseRad = π/2` (090°); elevation 0; glide path 3.0°; TCH 15 m — [ils.ts:12-19](components/flightgame/physics/ils.ts#L12-L19)
- `runwayFrame`: `dirX = sin(course)`, `dirY = cos(course)`, `rightX = cos(course)`, `rightY = −sin(course)`; `along = dx·dirX + dy·dirY`; `cross = dx·rightX + dy·rightY`. This assumes x = East and y = North — [ils.ts:21-35](components/flightgame/physics/ils.ts#L21-L35)
- The integrator integrates `vN = V·cosγ·cosψ` into **x** and `vE = V·cosγ·sinψ` into **y** (NED, "0 = north, π/2 = east") — [integrator.ts:133-137](components/flightgame/physics/integrator.ts#L133-L137), [state.ts:2](components/flightgame/physics/state.ts#L2), [state.ts:9](components/flightgame/physics/state.ts#L9)
- Deviation functions:
  - `locErrorDeg = atan2(cross, max(along, 1))`; `normLoc = clamp(loc/2.5°, ±1.1)` — [ils.ts:37-44](components/flightgame/physics/ils.ts#L37-L44)
  - `gsErrorDeg = atan2(desiredAlt − altAGL, along)`, with `desiredAlt = tan(3°)·along + TCH`; `normGs = clamp(gs/0.7°, ±1.1)` — [ils.ts:46-61](components/flightgame/physics/ils.ts#L46-L61)
  - `flightPathAngleDeg` reproduces γ via atan2(V sinγ, V cosγ) — [ils.ts:63-70](components/flightgame/physics/ils.ts#L63-L70)
  - Track is taken as heading ("game without wind") — [ils.ts:88-90](components/flightgame/physics/ils.ts#L88-L90)
  - DME is the slant range to the threshold — [ils.ts:92-98](components/flightgame/physics/ils.ts#L92-L98)
  - Validity: `locValid = along > 0`; `gsValid = 926 < along < 22,224` m — [ils.ts:110-111](components/flightgame/physics/ils.ts#L110-L111)
- The only call site is `toPFDData`, for display — [FlightGameScreen.tsx:44-45](components/flightgame/FlightGameScreen.tsx#L44-L45). The FPV is drawn at `(pitchDeg − fpaDeg)` relative to the horizon — [AttitudeIndicator.tsx:52-53](components/flightgame/pfd/AttitudeIndicator.tsx#L52-L53)
- Simulated with no input from `initialState()`:
  - x stays 0 while y grows; `along_m` stays 18,520 m throughout.
  - Cross-track and localizer deviation: 1,393 m / 4.30° at 10 s (already beyond the 2.5° full scale), 4,447 m / 13.5° at 30 s, 9,569 m / 27.3° at 60 s, 47.1° at 120 s.
  - DME *increases* 10.01 → 14.68 NM.

  — [Sim S1-ILS](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_s1.txt)
- The init altitude (3184 ft = 970.5 m = tan 3°·18,520 m) ignores the 15 m TCH, so the aircraft starts 15 m below the beam (gsDeg = +0.047° at t0) — [state.ts:64](components/flightgame/physics/state.ts#L64), [Sim S1-ILS](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_s1.txt)
- The debug nav map shares the ILS convention: x is plotted horizontally and y vertically, and the heading tick is rotated by ψ from "up". At ψ = 90° the aircraft dot moves **up** while its heading tick points **right** — [FlightGameScreen.tsx:190-221](components/flightgame/FlightGameScreen.tsx#L190-L221)

### Inferences
- Fixing the frame needs one convention for all three consumers (integrator, ILS, nav map). For example, swap `vN`/`vE` into y/x in the integrator, or put the threshold at (x = 18,520 north) with `dirX = cos`, `dirY = sin`.
- The GS geometry is simplified: the beam originates at the threshold plus TCH rather than at a GS antenna, the deviation is an atan of height error over along-track distance, and DME is measured to the threshold. That is acceptable for a game. Full-scale values of 2.5° (LOC) and 0.7° (GS) are plausible but not sourced here.

### Gaps
- Real ILS full-scale sensitivities and antenna geometry are not sourced in these notes.

---

## 9. Are there obvious bugs, unit mismatches or unrealistic magic numbers?

### Takeaway
Units are consistent: SI internally, with correct kt/ft/fpm constants. The significant defects are logic and frame bugs plus A350 parameters. In priority order:
1. ILS/nav-map frame swap.
2. Neutral-stick nz = 1 not "corrected for pitch attitude", which causes upward γ drift and a long-term drift to α_max.
3. The 33° roll-back asymptote that disables turn compensation, giving spiral dives.
4. Cosmetic θ limits, so γ reaches ±60°.
5. A weak HSP with no MMO, reaching 573 kt / M 0.95.
6. The inconsistent, untrimmed initial state.
7. EAS labelled as CAS.
8. A bank-limit snap of 67° → 45° in one frame.
9. No ground model or crash detection.
10. Thrust not displayed and the lever not reset.
11. Static "A/THR / AP1+2" FMA text.

### Cited Findings
- **Frame mismatch** between ILS/nav map (x = E) and the integrator (x = N): [ils.ts:25-32](components/flightgame/physics/ils.ts#L25-L32) vs [integrator.ts:134-137](components/flightgame/physics/integrator.ts#L134-L137); demonstrated by `along` staying constant at 18,520 m in [Sim S1-ILS](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_s1.txt)
- **Neutral nz = 1/cos φ, not corrected for pitch attitude:** [integrator.ts:73-78](components/flightgame/physics/integrator.ts#L73-L78) vs FCOM text "maintains 1g in pitch, corrected for pitch attitude" ([summary.txt:1175-1176](assets/fcom/summary.txt)). Result: γ 10° → 20.6° in 90 s with neutral stick ([Sim S3g](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_s3.txt)), and slow-down to 148 kt / α 14.2° after 750 s with no input ([Sim S1-long](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/out_s1.txt)).
- **33° asymptote:** `(target − φ)/rollBackTau` never crosses 33°, so `|phi| <= phiHold` stays false — [integrator.ts:51-58](components/flightgame/physics/integrator.ts#L51-L58), [integrator.ts:73-74](components/flightgame/physics/integrator.ts#L73-L74); [Sim extra2.ts](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/extra2.ts)
- **Cosmetic θ clamp:** [integrator.ts:129-131](components/flightgame/physics/integrator.ts#L129-L131). `GAMMA_LIMIT = 60°` is an arbitrary magic number — [integrator.ts:16](components/flightgame/physics/integrator.ts#L16)
- **HSP:** a "+0.3 g" bias and a 20 kt ramp are magic numbers ([integrator.ts:80-88](components/flightgame/physics/integrator.ts#L80-L88), [state.ts:59-61](components/flightgame/physics/state.ts#L59-L61)). There is no MMO and no bank-return-to-0 (contrast the FCOM text at [summary.txt:1317](assets/fcom/summary.txt)).
- **Bank-limit snap:** `phi = clamp(phi, ±phiLimit)` with `phiLimit` toggling 67° ↔ 45° on the overspeed and α-prot flags — [integrator.ts:40-41](components/flightgame/physics/integrator.ts#L40-L41), [integrator.ts:64](components/flightgame/physics/integrator.ts#L64)
- **α lag magic number:** `tauPitch = 0.5` is a local constant, not in `C` — [integrator.ts:100](components/flightgame/physics/integrator.ts#L100)
- **No pitch deadband:** the 0.05 deadband is applied only to roll — [integrator.ts:47](components/flightgame/physics/integrator.ts#L47), [integrator.ts:71-78](components/flightgame/physics/integrator.ts#L71-L78). A 5 % accidental pull commands +0.075 g, which works out to about 0.3°/s of γ at 135 m/s (computed from nzSpan = 1.5).
- **Stick sign:** screen-down drag = +y = "pull-back = nose up", linear, spring-return to 0 on release. This is correct relative to the integrator's convention — [Sidestick.tsx:24-37](components/flightgame/controls/Sidestick.tsx#L24-L37), [integrator.ts:6](components/flightgame/physics/integrator.ts#L6)
- **Initial-state inconsistency** (θ = 1° with α = 0 and γ = −3°), and the TCH-ignoring altitude: [integrator.ts:165-169](components/flightgame/physics/integrator.ts#L165-L169), [state.ts:64](components/flightgame/physics/state.ts#L64)
- **Hardcoded `1.94384`** instead of `MS_TO_KT`/`KT_TO_MS` (same value, so style only): [integrator.ts:158](components/flightgame/physics/integrator.ts#L158). The comment "CAS, m/s converted at use site" for `vmoKt` is stale; the comparison is done in knots — [state.ts:60](components/flightgame/physics/state.ts#L60), [integrator.ts:27](components/flightgame/physics/integrator.ts#L27), [integrator.ts:39](components/flightgame/physics/integrator.ts#L39)
- **`isStalled` ignores actual α and nz** and fires on the ground: [integrator.ts:176-182](components/flightgame/physics/integrator.ts#L176-L182); `onGround` is `altM <= 0.5` — [FlightGameScreen.tsx:56](components/flightgame/FlightGameScreen.tsx#L56)
- **No ground model:** a −14,150 fpm / 354 kt impact is absorbed silently, with a bounce and a frictionless slide — [integrator.ts:122-127](components/flightgame/physics/integrator.ts#L122-L127); [Sim extra.ts](/tmp/claude-0/-home-user-procedures-claude-add-flight-documentation-4qG0M/bccf8195-78d6-5299-bcbe-c7997002df44/scratchpad/extra.ts)
- **Thrust %** is never rendered, and the `ThrustLever` internal state is not reset: [PFD.tsx:17](components/flightgame/pfd/PFD.tsx#L17), [ThrustLever.tsx:17-20](components/flightgame/controls/ThrustLever.tsx#L17-L20), [FlightGameScreen.tsx:105-109](components/flightgame/FlightGameScreen.tsx#L105-L109)
- **Static FMA text** implies AP/A/THR/LOC/G/S are engaged, but no such logic exists — [PFD.tsx:48-77](components/flightgame/pfd/PFD.tsx#L48-L77)
- **Design notes:** `WARP.md` and `README.md` describe a generic "Expo UI Playground" and contain nothing about the flight game or its physics ([WARP.md:1-145](WARP.md), [README.md:1-167](README.md)). `components/flightgame/flightcapacity/audio.md` is a pasted copy of OpenAI's "Audio and speech" API docs with no physics content ([audio.md:1-104](components/flightgame/flightcapacity/audio.md)). `assets/fcom/summary.txt` is an A350 flight-controls FCOM extract ([summary.txt:271](assets/fcom/summary.txt), [summary.txt:1172-1323](assets/fcom/summary.txt)).

### Inferences
- **Aircraft parameters are A350-900, not A320.** S, mass, thrust, CLmax and the polar all need A320 values; values to be supplied by the A320 research. Most behaviour numbers above, such as Vs1g 146.5 kt and the trim lever settings, will shift once they are replaced.
- **Highest-leverage realism fixes**, inferred from the findings:
  - (1) Neutral demand nz = cos θ (or cos γ)/cos φ, with an α-prot law that commands α in [α_prot, α_max] from the stick, plus α-floor.
  - (2) Real pitch-attitude protection acting on the γ/θ dynamics rather than the display.
  - (3) Mach computation, MMO, proper compressible CAS, and a stronger HSP.
  - (4) An engine model with idle thrust > 0, non-linear spool, Mach lapse and lever detents (IDLE/CL/FLX-MCT/TOGA), optionally autothrust.
  - (5) Configuration (flaps/slats/gear/speedbrake) drag and CLmax increments.
  - (6) Fixes for the frame, 33° and bank-snap bugs.
  - (7) A trimmed initial state on the glideslope at an approach speed with appropriate thrust.

### Gaps
- No unit tests or physics docs exist in the repo, so intended behaviour can only be inferred from code comments.
- The harness reproduces `step()` exactly but not on-device timing or rendering.
- A320 numerical targets (S = ?, MTOW/MLW, CLmax per config, engine thrust/lapse/spool, VMO/MMO, VLS) are outside this codebase-focused note and must come from the parallel A320 research.
