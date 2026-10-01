# Real A320 Handling, Fly-By-Wire Laws, Protections and Energy Behavior (for a point-mass mobile sim)

> **Research method note (read first).** The network egress policy blocked WebFetch to most aviation sites (docs.flybywiresim.com, code7700.com, theairlinepilots.com, airbus.com, mathworks.com, ocw.mit.edu, wikipedia.org, aviation.stackexchange.com). Two kinds of evidence were used:
> 1. **Primary and verified:** the FlyByWire A32NX source code and the FBW documentation source, downloaded directly from public GitHub (`raw.githubusercontent.com`). These include the Simulink-generated C++ control laws and their parameter tables, plus the markdown source of docs.flybywiresim.com. All numbers attributed to "FBW code" were read directly from these files. The JSBSim A320 model was read the same way.
> 2. **Search-result snippets** (secondary) for FCOM/FCTM-derived statements, phugoid theory, turn rules of thumb and A320 specs. These are flagged where reliability matters.
>
> Numbers labeled "computed" come from a small point-mass simulation I wrote (Python, Euler 0.05 s) with stated, plausible A320 parameters: m = 64 t, S = 122.4 m², CLα = 5.5/rad, α0 = −2°, CD = 0.022 + 0.042·CL², 10,000 ft ISA, 250 KIAS start. They are illustrative, not Airbus data.

---

## Q1. Pitch Normal Law: what does sidestick deflection command, what happens on release, attitude limits, flare?

### Takeaway
In Normal Law the sidestick commands a **load-factor demand blended with pitch rate (a C\* law)**. Full aft gives +2.5 g and full forward −1 g when clean (+2.0/0 g with slats/flaps out). With the stick released the law holds **1 g corrected for pitch attitude and bank**, so the **flight path is held** and auto-trim moves the THS. The aircraft is therefore neutrally stable in speed. Pitch attitude is soft-limited to +30° (25° in CONF FULL), reducing by 5° at low speed, and to −15° nose down. Below 50 ft a flare mode slowly lowers the reference attitude to −2°, so the pilot has to pull to flare like a conventional aircraft.

### Cited Findings
- Normal law is "a load-factor-demand mode with automatic trim and protection throughout the flight envelope". Sidestick deflection sets a load factor proportional to deflection and independent of speed. Limits are **+2.5 g to −1.0 g clean and +2.0 g to 0 g with flaps deployed**. — [Pilots of America (FCOM-quoting thread)](https://pilotsofamerica.com/community/threads/a320-flight-controls.80471/unread?new=1); same limits in [FBW docs, Load Factor Protection](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-advanced-guides/protections/overview/)
- **FBW A32NX implementation (verified in source):** stick position [−1, 0, +1] is mapped through a table to a Δnz demand of **[−2.0, 0, +1.5] g**, i.e. total −1 g to +2.5 g (`Loaddemand_tableData`/`Loaddemand_bp01Data`). The stick input is rate-limited at ±4 units/s (`RateLimiterVariableTs_up_n5 = 4`). — [FBW PitchNormalLaw.cpp](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/wasm/fbw_a320/src/model/PitchNormalLaw.cpp)
- **FBW C\* law structure (verified in source):** the controlled variable is `C* = (Vco/g)·q + (nz − cosθ/cosφ)` with **Vco = 100 m/s** (`Vm_currentms_Value = 100`, `Gain_Gain = 1/9.81`). The demand is scaled by `(1 + Vco/V_TAS)` so that in a steady pull-up (q = gΔn/V) the achieved Δnz equals the demanded Δnz. The C\* error goes through a proportional gain of **13.5** (`PLUT`) and a derivative gain of **0.5** (`DLUT`). The result is then **integrated into the elevator command**, which is limited to **−30°/+17°** (`DiscreteTimeIntegratorVariableTs` limits). — [FBW PitchNormalLaw.cpp](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/wasm/fbw_a320/src/model/PitchNormalLaw.cpp)
- C\* is "a blend of pitch rate and normal acceleration" (body Nz plus a blending gain Kq times pitch rate q). It was developed in the 1960s as a handling-qualities criterion and has been used as the tracked variable in transport fly-by-wire control laws. — [US Patent 6,325,333 (pitch-axis SCAS)](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/6325333); [Cranfield report: "The application of a C\* flight control law to large civil transport aircraft"](https://dspace.lib.cranfield.ac.uk/handle/1826/186)
- **Stick released:** "Due to its neutral static stability, the aircraft maintains the selected flight path." "With the sidestick at neutral, wings level, the system maintains 1 g in pitch (corrected for pitch attitude), and there is no need for the pilot to trim." Pitch changes from speed, thrust or configuration are compensated by the computers repositioning the THS. — [code7700, Airbus control laws (FCOM/FCTM quotes, via search snippet)](https://code7700.com/airbus_control_laws.htm)
- "In normal turns up to 33° of bank, the pilot does not have to make any pitch corrections once the turn is established." — [Pilots of America (FCOM-quoting)](https://pilotsofamerica.com/community/threads/a320-flight-controls.80471/unread?new=1). The FBW code implements this as an nz reference of `cosθ / cosφ`. — [FBW PitchNormalLaw.cpp](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/wasm/fbw_a320/src/model/PitchNormalLaw.cpp)
- **Auto-trim (FBW code):** the THS trim rate is `elevator_deg × (1/13)` deg/s (`Gain_Gain_c = 0.0769`), so the stabilizer continuously offloads the elevator. Trim **freezes** when nz ≥ 1.25 g, nz ≤ 0.5 g, |φ| > 30°, or in flare. Nose-up trim is frozen while high-AoA protection is active, and nose-down trim is frozen while high-speed protection is active. — [FBW PitchNormalLaw.cpp](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/wasm/fbw_a320/src/model/PitchNormalLaw.cpp)
- **Pitch attitude limits:** 30° nose up in CONF 0–3, progressively reduced to 25° at low speed. 25° nose up in CONF FULL, reduced to 20° at low speed. 15° nose down. "If these limits are approached, the aircraft's pitch rate decreases and will stop at the limit." — [FBW docs, Pitch Attitude Protection](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-advanced-guides/protections/overview/); same values in [Pilots of America (FCOM-quoting)](https://pilotsofamerica.com/community/threads/a320-flight-controls.80471/unread?new=1)
- **FBW code for the attitude limit:** `θmax = 30° (25° if flap handle = FULL) − min(5, max(0, 5 − (V_IAS − (VLS + 5))·0.25))`. The reduction is zero at or above VLS + 25 kt and the full 5° at or below VLS + 5 kt. The limit is soft. The allowed Δnz is scheduled from `0.2·(θmax − θ)`, saturated to [−0.25, 1], so the permitted pull fades to zero as θ approaches θmax. The nose-down limit uses `Theta_max3 = −15°`. — [FBW PitchNormalLaw.cpp](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/wasm/fbw_a320/src/model/PitchNormalLaw.cpp)
- **Flare mode (FBW code):** below 50 ft RA the current attitude is memorized. At or below 30 ft RA the reference attitude ramps toward **−2°** at a rate of `(θ + 2)/8` deg/s, i.e. over about 8 s. Releasing the stick therefore lowers the nose, and the pilot must pull aft to flare. — [FBW PitchNormalLaw.cpp](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/wasm/fbw_a320/src/model/PitchNormalLaw.cpp)
- A secondary source says: "to perform the flare and landing … on reaching **100 ft** on the approach the pitch law is modified to be a full authority direct law with no auto-trim." — [code7700 (search snippet)](https://code7700.com/airbus_control_laws.htm). This **conflicts** with the 50 ft/30 ft logic in the FBW code. The 100 ft figure may come from a different Airbus type or document version; unverified.
- The FBW docs flag the G LOAD ECAM indication: amber when nz > 1.4 g or < 0.7 g for more than 2 s. — [FBW docs](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-advanced-guides/protections/overview/)

### Inferences
- **For a game:** model pitch input as a **flight-path-rate / load-factor command**, not an elevator deflection: `n_cmd = cosγ·cosθ_ref/cosφ_eff + Δn(stick)`, with Δn from the [−2, 0, +1.5] table (clean) or [−1, 0, +1] (flaps out), then `γ̇ = g·(n_cmd·cosφ − cosγ)/V`. Stick neutral then automatically gives "flight path held / no trim needed". This one choice reproduces most of the "Airbus feel".
- Because the C\* term is weighted by Vco/V, pitch-rate dominates below about 100 m/s (≈195 kt TAS) and load factor dominates above. At approach speeds the stick therefore feels like a pitch-rate command, which matches the "blends with pitch rate at low speed" description. A simple game can use pitch-rate command `q_cmd = Kq·stick` below ~200 kt TAS and n-command above, blended linearly. Alternatively, convert Δn to q via `q = gΔn/V`, which already behaves this way.
- Implement the attitude limit as a soft limiter: `Δn_allowed_up = clamp(0.2·(θmax − θ), −0.25, 1)·1.5`, with θmax reduced near VLS. This reproduces the "pitch rate decreases and stops at the limit" behavior without hard clamps.
- For flare: below 30 ft, bias the commanded path/attitude toward −2° over ~8 s, so a neutral stick lands flat-ish and nose-low and the player must pull.

### Gaps
- Real Airbus C\* crossover speed, gains and filter values are proprietary. FBW's Vco = 100 m/s and its gains are a reverse-engineered approximation. I could not verify the commonly quoted 1960s C\* crossover value (often cited as ~400 ft/s) because the primary paper was not reachable.
- I could not fetch an actual Airbus FCOM page. FCOM wording comes from forum and secondary quotes, plus the FBW docs/code, which are themselves derived from FCOM.

---

## Q2. Roll Normal Law: roll-rate command, bank hold, spiral stability, limits, turn coordination

### Takeaway
Lateral stick commands **roll rate, up to 15°/s at full deflection**. With the stick neutral, **bank is held up to 33°**. Beyond 33° a built-in spiral stability **rolls the aircraft back to 33°**, and the bank limit is **67°**. In high-AoA protection the limit drops to 45°. In high-speed protection it is 40° (some sources say 45°), and the aircraft rolls back to **0°**. Turn coordination is automatic (no rudder needed) and pitch is auto-compensated up to 33° bank.

### Cited Findings
- "Bank is limited to 67° but if the sidestick is released it will return to 33°. In normal turns up to 33° of bank, the pilot does not have to make any pitch corrections." — [Pilots of America (FCOM-quoting)](https://pilotsofamerica.com/community/threads/a320-flight-controls.80471/unread?new=1)
- FBW docs: if the stick is neutral and bank ≤ 33°, the system holds that bank. Above 33° it reduces bank to 33° and holds it. With high-AoA protection active the bank limit is 45°. With high-speed protection active the limit is 40° and the aircraft rolls back to 0° when the stick is released. AP disconnects above 45° bank. — [FBW docs, Bank Angle Protection](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-advanced-guides/protections/overview/)
- **FBW code (LateralNormalLaw):** roll-rate demand = **15°/s × lateral stick** (`Gain1_Gain = 15`), saturated ±15°/s. A bank-angle-dependent counter-roll-rate term is added (`BankAngleProtection1`, normal):
  - φ = 0…±33° → 0°/s
  - ±66° → ∓15°/s
  - ±71° → ∓20°/s

  In high-AoA protection (`BankAngleProtection`) the term is −15°/s at 45° and −20°/s at 66°. In high-speed protection (`BankAngleProtection2`) it is −15°/s at 40° and −20°/s at 50°, centered on 0°, so the aircraft rolls back to wings level. The integrated bank command is limited to **±67°** (integrator limits). The resulting bank command is tracked by an inner loop whose gain is scheduled with dynamic pressure. — [FBW LateralNormalLaw.cpp](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/wasm/fbw_a320/src/model/LateralNormalLaw.cpp)
- Flight mode engages in the FBW lateral law when airborne and θ > 8°, or when RA > 400 ft. Otherwise ground mode applies (direct stick-to-aileron). — [FBW LateralNormalLaw.cpp](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/wasm/fbw_a320/src/model/LateralNormalLaw.cpp)
- Turn coordination is a normal-law feature. In alternate and direct law "roll control is in direct mode, bank angle protection and turn coordination are lost" while "yaw control is provided with yaw dampening available". — [FBW docs, Abnormal Laws](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-advanced-guides/protections/abnormallaw/). A search summary also claimed that dutch-roll damping is lost in direct law. — [SKYbrary, Flight Control Laws (snippet)](https://skybrary.aero/articles/flight-control-laws). This **conflicts** with the FBW docs on yaw damping; I could not resolve it.

### Inferences
- **Game implementation:**
  - `φ̇ = 15°/s·stick_x + P(φ)`, where P(φ) = 0 for |φ| ≤ 33°, ramps linearly to −15°/s·sign(φ) at 66°, and to −20°/s at ≥71°.
  - Clamp φ to ±67°. Use a 45° limit in α-prot and a 40° limit with the 0° return in high-speed protection.
  - Add a first-order lag (τ ≈ 0.3–0.5 s) on the achieved roll rate for feel.
  - Heading change comes from the point-mass equation `ψ̇ = g·tanφ/V` (coordinated). No rudder or sideslip state is needed.
- Because pitch is auto-compensated up to 33°, a game in "normal law" should add the `1/cosφ` load-factor term automatically when |φ| ≤ 33°. Above 33° the player must pull to hold altitude: the real FCOM behavior is that compensation is not provided beyond 33°, and the FBW code freezes auto-trim at |φ| > 30°. Note that the FBW pitch code applies `cosθ/cosφ` without an explicit 33° clamp in the line I inspected, but a `Saturation 33°` parameter exists in the law.

### Gaps
- The exact FCOM value for the HSP bank limit (40° in FBW docs vs. 45° in some training material) could not be verified from a primary Airbus document.
- Actual roll-mode time constant and roll acceleration limits of the A320 were not found in accessible sources.

---

## Q3. Protections: alpha-prot, alpha-floor, alpha-max, high-speed, load factor, and speed-tape presentation

### Takeaway
High-AoA protection switches pitch control from load factor to **AoA command**. Above α_prot, stick neutral holds **α_prot**, full aft holds **α_max**, and AoA can never exceed α_max. Auto-trim stops, giving a nose-down tendency. **Alpha floor** (between α_prot and α_max) commands **TOGA thrust** regardless of thrust lever position or A/THR state, inhibited above M 0.6 and below 100 ft. High-speed protection activates at VMO+6 kt / MMO+0.01. It adds nose-up demand so that full forward stick only reaches about VMO+16 / MMO+0.04, and the aircraft returns toward VMO/MMO on release. The speed tape shows VLS (amber line), Vα_prot (top of black/amber strip), Vα_max (red strip), and the overspeed red/black strip.

### Cited Findings
- **High-AoA protection** engages when α > α_prot above 100 ft RA, or at α_max below 100 ft during landing. "If α becomes greater than α_prot then the angle of attack will become proportional to stick deflection. Autotrim will stop, which results in a nose-down tendency." "α_max cannot be exceeded even with the pilot pulling the stick full backward." The bank limit becomes 45°. On the tape, the α_prot speed "is maintained when side stick is neutral" and the α_max speed "is maintained when side stick is deflected fully aft." — [FBW docs, High AoA Protection](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-advanced-guides/protections/overview/)
- **FBW code (AoA law):** `α_cmd = α_prot + stick_aft·(α_max − α_prot)`. The command is reduced via a washout by `max(θ − 22.5°, (|φ| − 3°)/6)`. The law output = −1.0·(filtered precontrol) − 1.2·(α error) − 0.8·(filtered dV/dt) + 1.0·q + 1.0·q̇. It blends in place of the C\* law through a rate-limited switch. — [FBW PitchNormalLaw.cpp](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/wasm/fbw_a320/src/model/PitchNormalLaw.cpp)
- **FBW code (protection logic, ELAC):** high-AoA protection latches when α > α_prot (with AP off and in normal law). It exits when the pitch stick is pushed forward (stick < −0.5), or after 0.5 s with the stick not pulled (≥ −0.03125) and α below α_max. — [FBW ElacComputer.cpp](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/wasm/fbw_a320/src/model/ElacComputer.cpp)
- **FBW AoA threshold tables** (deg; by flap handle position and Mach; Mach dependence only in clean). Source: [FBW ElacComputer_data.cpp](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/wasm/fbw_a320/src/model/ElacComputer_data.cpp); [FBW FacComputer_data.cpp](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/wasm/fbw_a320/src/model/FacComputer_data.cpp)

  | Config (handle) | α0 (zero lift) | α_prot | α_floor | α_max |
  |---|---|---|---|---|
  | Clean, M ≤ 0.5 | −1.84 | 6.5 | 7.6 | 8.7 |
  | Clean, M ≥ 0.9 | −1.84 | 4.6 | 6.03 | 6.4 |
  | CONF 1 | −1.84 | 11.7 | 12.5 | 13.6 |
  | CONF 1+F | −2.18 | 11.7 | 12.7 | 13.6 |
  | CONF 2 | −4.72 | 11.9 | 13.1 | 14.2 |
  | CONF 3 | −4.27 | 11.0 | 12.1 | 13.1 |
  | FULL | −6.94 | 10.6 | 11.8 | 13.0 |

- **Conflicting α_floor values:** the FBW docs quote the (real-aircraft, FCOM-style) α_floor as **9.5° CONF 0, 15° CONF 1 and 2, 14° CONF 3, 13° FULL**. The docs explicitly warn that "the above values for α_floor and sidestick deflection are not modelled realistically in Microsoft Flight Simulator". The FBW code tables above are lower, presumably tuned to MSFS's AoA reference. — [FBW docs, Alpha Floor](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-advanced-guides/protections/overview/)
- **Alpha floor** engages from lift-off until 100 ft RA before landing when α > α_floor, or when sidestick deflection is > 14° nose-up with high-AoA or pitch-attitude protection active. It is inhibited above **M 0.6** (and with the TCAS mode engaged). It sets TOGA ("A.FLOOR" on the FMA; "TOGA LK" once α decreases). — [FBW docs](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-advanced-guides/protections/overview/)
- Airbus: "When the angle of attack exceeds the alpha-floor threshold (between alpha-prot and alpha-max), TOGA thrust is applied, regardless of the thrust lever position and the A/THR engagement status." The low-energy alert is the first level of protection and requires crew action. — [Airbus "Safety innovation #7: flight envelope protection" (search snippet)](https://www.airbus.com/en/newsroom/stories/2023-02-safety-innovation-7-flight-envelope-protection)
- **Low-energy alert "SPEED SPEED SPEED":** available in CONF 2, 3, FULL. It is computed from configuration, horizontal deceleration rate and flight path angle. It is inhibited below 100 ft, above 2000 ft RA, with TOGA, with alpha floor, and in alternate/direct law. During a deceleration it triggers before alpha floor. — [FBW docs, Low-Energy Protection](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-advanced-guides/protections/overview/)
- **High-speed protection:**
  - It activates at VMO/MMO "depending on flight conditions", at the latest at VMO+6 / MMO+0.01 (the docs also mention MMO+0.015).
  - A positive load-factor demand is automatically applied.
  - With full nose-down stick, speed is limited to about **VMO+16 kt / MMO+0.04**.
  - On release the aircraft "will slightly overshoot VMO/MMO and fly back towards the envelope".
  - Bank returns to 0° and is limited to 40°. Pitch trim is frozen. AP disconnects at VMO+15 / MMO+0.04.

  Source: [FBW docs, High-Speed Protection](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-advanced-guides/protections/overview/)
- **FBW code (HSP):** VMO = 350 kt and MMO = 0.82 (`Constant5_Value_k`, `Constant6_Value_b`). The activation threshold is 350 → 356 kt and M 0.82 → 0.83, depending on a speed-trend term. The upper "high" reference is 380 kt / M 0.88. In HSP the law adds a nose-up Δn of up to ±0.75 g (`Saturation4`), and the pilot's Δn demand is limited to 0…+1.5. — [FBW ElacComputer_data.cpp](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/wasm/fbw_a320/src/model/ElacComputer_data.cpp); [FBW PitchNormalLaw.cpp](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/wasm/fbw_a320/src/model/PitchNormalLaw.cpp)
- **Speed tape (FAC):** speeds are computed from current AoA with the linear-lift relation `V_target = V_IAS·sqrt((α − α0)/(α_target − α0))`. This is used for Vα_prot and Vα_max. VLS = **1.28·VS1g clean**, **1.13·VS1g in takeoff config**, and **1.23·VS1g otherwise**. — [FBW FacComputer.cpp](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/wasm/fbw_a320/src/model/FacComputer.cpp)
- The tape items are Green Dot (best L/D clean), VLS, α_prot speed (bottom of amber/black band) and α_max speed (red band). The overspeed red/black strip starts at VMAX (lowest of VMO, MMO, VLE, VFE), with green "=" marks at VMO+6. — [FBW docs](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-advanced-guides/protections/overview/)
- **Load-factor protection:** −1 to +2.5 g clean, 0 to +2.0 g other configs. It "enables immediate PF reaction, by pulling the sidestick to full aft without any risk of over stressing." — [FBW docs](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-advanced-guides/protections/overview/)

### Inferences
- In a lift-coefficient-based game it is easier to define the thresholds as CL fractions of the allowed CL_max, using the FBW tables relative to α0:
  - **Clean (low Mach):** CL_prot ≈ 0.79·CL_αmax and CL_floor ≈ 0.90·CL_αmax. This gives Vα_prot ≈ 1.12·Vα_max and Vα_floor ≈ 1.06·Vα_max.
  - **CONF FULL:** CL_prot ≈ 0.88 and CL_floor ≈ 0.94. This gives Vα_prot ≈ 1.07·Vα_max and Vα_floor ≈ 1.03·Vα_max.
  - The tape bands can then be drawn with `V = V_1g·sqrt(CL_1g/CL_threshold)` (equivalent to the FAC formula). Multiply by sqrt(n) in a turn.
- Alpha floor should be implemented as a thrust override (thrust → TOGA, "A.FLOOR" then "TOGA LK" annunciation) that is **independent of the player's thrust lever**. It stays latched until the player disconnects A/THR. FCOM TOGA LK behavior is latching; this was not verified in detail.
- In α-prot, stop auto-trim nose-up, so a neutral stick gives a slight nose-down tendency (α_cmd = α_prot rather than α_floor). Full aft gives α_max.

### Gaps
- Real Airbus α thresholds are not published in an accessible primary source. Only the FCOM-style α_floor values (via FBW docs) and FBW's MSFS-tuned tables were available.
- The real high-speed-protection activation logic (speed-trend dependence) and exact Δn authority were not verified beyond the FBW code.

---

## Q4. Key scenario: pilot pitches up and holds it without adding thrust. Speed, climb rate and AoA over time; FBW vs. conventional

### Takeaway
Physics is the same for both aircraft. Climbing at γ without excess thrust bleeds speed at about **g·sinγ** (≈1.7 kt/s per 5° of climb) plus or minus excess thrust/weight, as kinetic energy turns into height.
- **A320 in normal law:** after the pull, stick neutral **holds the flight path**. AoA rises as speed decays until **α_prot**, when the law switches to AoA hold. The aircraft can then no longer hold the path, so the climb stops and the nose drops. It stabilizes near Vα_prot in a descent or level flight depending on thrust. With stick pulled to beyond α_floor, or as the AoA crosses α_floor, **TOGA** comes on.
- **Conventional aircraft:** holding attitude, it slows until the AoA reaches stall unless thrust is enough. Stick-fixed, it enters a long, lightly damped **phugoid**: speed and climb oscillate with a period of about 1 minute.

### Cited Findings
- In high-AoA protection, stick neutral holds α_prot speed and full aft holds α_max speed. Auto-trim stops, giving a nose-down tendency. The aircraft "cannot be stalled in Normal Law by the pilot's pitch up stick input". — [FBW docs](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-advanced-guides/protections/overview/)
- Low-energy alert then alpha floor: the low-energy alert triggers first during a deceleration, and alpha floor applies TOGA. Its stated objective is to "protect the flight path angle by providing means to achieve a proper level of energy." — [FBW docs](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-advanced-guides/protections/overview/); [Airbus safety story (snippet)](https://www.airbus.com/en/newsroom/stories/2023-02-safety-innovation-7-flight-envelope-protection)
- Neutral speed stability in normal law: "the aircraft maintains the selected flight path" with the stick released. — [code7700 (snippet)](https://code7700.com/airbus_control_laws.htm)
- By contrast, Alternate Law adds **speed stability**: it "pushes the nose down when the airspeed gets too low (about 5 kts before reaching V_SW) and pulls the nose up when speed is getting too high", and stall is possible. — [FBW docs, Abnormal Laws](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-advanced-guides/protections/abnormallaw/)
- The phugoid is a lightly damped speed and height oscillation at roughly constant AoA. Its frequency is inversely proportional to speed, and its damping is proportional to D/L (Lanchester approximation). — [Wikipedia, Phugoid (search snippet)](https://en.wikipedia.org/wiki/Phugoid)

### Inferences
**Computed scenarios** (point-mass sim; m = 64 t, 10,000 ft, start 250 KIAS level, CL_prot set to give Vα_prot ≈ 179 KIAS at 1 g):

**A. A320 normal law, pull to γ = 6° in ~4 s, then stick neutral (path held); thrust left at the level-flight setting:**

| t (s) | IAS (kt) | VS (fpm) | α (°) | θ (°) | Notes |
|---|---|---|---|---|---|
| 0 | 250 | 0 | 3.3 | 3.3 | |
| 10 | 238 | +2900 | 3.8 | 9.8 | |
| 30 | 205 | +2500 | 5.8 | 11.8 | |
| 45 | 180 | +2200 | 8.1 | 14.1 | |

- dV/dt is about −1.9 kt/s throughout the climb.
- At about 50 s α reaches α_prot. The law switches to AoA hold, the climb stops and the nose drops (θ ~ 14° → 5°).
- Because constant α is exactly the phugoid condition, the simple model then oscillates (±4° γ, ~60 s period) around a mean near level flight at ~180 KIAS. In this case the level-flight thrust roughly equals drag at Vα_prot.

**B. Same, but thrust at IDLE:**
- dV/dt is about −3.1 kt/s.
- α_prot is reached after about 30 s at ~173 KIAS.
- The mean end state is a descent at γ ≈ −CD/CL ≈ −3.6° (~−1150 fpm at 180 kt). In real life alpha floor/TOGA or the "SPEED SPEED SPEED" alert would intervene.

**C. Conventional aircraft, pilot holds θ = trim + 12° with level thrust:**
- Speed decays at 3.5 → 1.6 kt/s.
- α rises steadily and reaches stall α (~12°+) at about 50 s and ~149 KIAS.
- Without FBW, the stall happens unless the pilot lowers the nose.

**D. Conventional aircraft, pilot holds a moderate θ = trim + 6°:**
- Speed decays and settles where the attitude/thrust balance is (~171 KIAS, γ ≈ 0, α ≈ θ).
- An attitude hold with adequate thrust ends in level slow flight.

**E. Conventional, stick-fixed (trimmed α) after a 3 s pull:**
- A phugoid follows: period ≈ 60–70 s at ~290 kt TAS, with ±8–10 kt and ±1,700 fpm swings.
- Damping is very slow (amplitude about halves in ~2 cycles, consistent with ζ ≈ 1/(√2·L/D) ≈ 0.05).

**Rules of thumb for the game:**
- `dV/dt ≈ g·[(T − D)/W − sinγ]`. Each 1° of climb without excess thrust costs about 0.33 kt/s (g·sin1° = 0.171 m/s²).
- At level-flight thrust, a 5° climb decelerates about 1.7 kt/s. At idle, add D/m ≈ g/(L/D) ≈ 0.6 m/s² ≈ 1.2 kt/s.
- The A320 "feel" in this scenario is: path held → speed decays → AoA climbs → protection takes over → nose lowers by itself → TOGA if α_floor is reached. The pilot never sees a stall. In alternate law the nose is pushed down by speed stability, but a stall is possible.
- A game should **add damping in α-prot mode** to avoid the undamped phugoid seen in the bare model. The FBW law includes a −0.8·dV/dt term. A simple approach is `α_cmd = α_prot − Kv·(dV/dt)` with Kv ≈ 0.5–1 deg per kt/s, or blend toward holding γ.

### Gaps
- No accessible Airbus data gives real time histories of this maneuver. All timelines above are computed with assumed aerodynamics.
- The real α_prot activation includes phase advance on deceleration rate ("α_prot reached earlier at high deceleration"). This is mentioned in FCOM-derived training material, but I could not verify it from an accessible source.

---

## Q5. Thrust changes: what happens with constant attitude (conventional) vs. A320 normal law with stick neutral; pitch-thrust coupling

### Takeaway
On a conventional, speed-stable jet with under-wing engines, adding thrust gives a nose-up pitching moment (pitch-thrust coupling) plus a speed increase. Speed stability then converts the excess into a climb, so long-term the airplane climbs at roughly its trimmed speed. In A320 normal law, the C\* law with auto-trim cancels the thrust pitching moment and **holds the flight path**. Adding thrust with the stick neutral therefore **accelerates the aircraft along the same path**, and reducing thrust decelerates it. Speed is controlled by thrust, path by stick.

### Cited Findings
- "Pitch changes due to changes in speed, thrust and/or configuration, which in a conventional aircraft would require the pilot to re-trim the aircraft, are compensated for by the computers repositioning the THS." — [code7700 (FCOM/FCTM quote via snippet)](https://code7700.com/airbus_control_laws.htm)
- On conventional aircraft with under-wing engines, a go-around thrust increase gives "an additional nose-up pitch effect". The pilot must progressively apply forward pressure and re-trim nose-down to hold the target attitude. — [Flight Safety Foundation (search snippet; context is go-arounds on conventional aircraft)](https://flightsafety.org/?p=9647)
- The C\* law regulates nz toward `cosθ/cosφ` plus the stick demand. Thrust-induced pitching moments are rejected by the integrating elevator command and auto-trim. — [FBW PitchNormalLaw.cpp](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/wasm/fbw_a320/src/model/PitchNormalLaw.cpp)
- A320 engines are 2 × CFM56-5B or IAE V2500, about **27,000 lbf (≈120 kN) each**. — [Aircraft Commerce A320 specs (snippet)](https://aircraft-commerce.com/wp-content/uploads/aircraft-commerce-docs/Aircraft%20guides/A320%20FAMILY/ISSUE%2044-A320%20SPECS.pdf); [AeroCorner A320](https://aerocorner.com/aircraft/a320)

### Inferences
- **A320 normal law in the game:** stick neutral → γ fixed, so ΔT changes only V: `dV/dt = ΔT/m`. Example: at 64 t, going from level-flight thrust (~40 kN at 250 kt, 10,000 ft) to TOGA (~150–180 kN available at that altitude/speed, an assumed lapse) gives roughly +2 m/s² ≈ +4 kt/s. The aircraft accelerates level until the player pulls or reaches VMO and HSP.
- **Conventional model:** add a pitching-moment term `ΔM = z_T·ΔT` with the thrust line below the CG, giving a nose-up response to thrust increase. Speed stability (trimmed α) gives a phugoid-like transition: initial speed rise, then a climb at about the original speed.
- **Game simplification:** pitch-thrust coupling can be omitted in normal-law mode, since Airbus cancels it. Include it only in a "direct law" or "conventional" mode, e.g. `θ̇_extra = k·(T − T_trim)/m` with a small k.

### Gaps
- No accessible source gave the real A320 thrust-line offset or the magnitude of the pitching moment from thrust.
- TOGA thrust lapse with altitude/Mach for the CFM56-5B or LEAP-1A was not found. The value above is an assumption.

---

## Q6. Pitching down at idle: speed build-up rates and overspeed-protection behavior

### Takeaway
At idle the A320 glides at about 3–4° (L/D ≈ 15–17). Steeper than that it accelerates by about **g·sin(|γ|) − g/(L/D)**: roughly +0.4 kt/s at −5°, +2 kt/s at −10°, +3.7 kt/s at −15° (the normal-law −15° pitch limit). Near VMO/MMO high-speed protection adds nose-up demand, so the speed can only overshoot to about VMO+16/MMO+0.04 with full forward stick. With the stick released the aircraft pitches up and returns toward VMO.

### Cited Findings
- HSP is active from VMO+6 / MMO+0.01. Full forward stick limits speed to about VMO+16 / MMO+0.04. On release the aircraft overshoots slightly and returns. Bank rolls back to 0°, max 40°, and pitch trim is frozen. Recommended recovery: speed brake, increase pitch, reduce thrust. — [FBW docs](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-advanced-guides/protections/overview/)
- Nose-down pitch is limited to −15°. — [FBW docs](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-advanced-guides/protections/overview/)
- A320 glide ratio is reported as about 15:1 in a forum source. Modern airliners' best L/D is about 20 (cruise), lower during takeoff (~13). — [Condor Soaring forum (snippet, low reliability)](https://www.condorsoaring.com/forums/viewtopic.php?p=99229); [Leeham News, Bjorn's Corner (snippet)](https://leehamnews.com/2018/03/09/bjorns-corner-aircraft-drag-reduction-part-20/)
- FBW code VMO/MMO = 350 kt / M 0.82. — [FBW ElacComputer_data.cpp](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/wasm/fbw_a320/src/model/ElacComputer_data.cpp)

### Inferences
- **Computed (64 t, clean, idle, 250 KIAS at 10,000 ft):** level idle deceleration is about **1.2 kt/s**, and the idle glide angle is about **−3.6°**.

  | γ at idle | dV/dt | VS |
  |---|---|---|
  | −3° | −0.2 kt/s (still decelerating slightly) | −1,550 fpm |
  | −5° | +0.4 kt/s | −2,550 fpm |
  | −10° | +2.1 kt/s | −5,100 fpm |
  | −15° | +3.7 kt/s | −7,600 fpm |

  From 250 to 350 KIAS at −10° therefore takes about 45–50 s, or about 25 s at −15°.
- **Game HSP model:**
  - Above VMO+6, add `Δn_HSP = +K·(V − VMO)` (FBW limits this term to ≤ 0.75 g) and limit the nose-down stick authority so that full forward stalls out at VMO+16.
  - When the stick is released, Δn_HSP pulls the path up until V < VMO.
  - Set the bank spiral-stability target to 0° and the bank limit to 40°.
- **Speed brakes** (CD increment): JSBSim uses CD_speedbrake = 0.04 at full deployment. — [JSBSim A320.xml](https://github.com/JSBSim-Team/jsbsim/blob/master/aircraft/A320/A320.xml)

### Gaps
- No primary Airbus figures for idle descent gradients or deceleration rates were accessible. The values above are computed with assumed drag polars (CD0 0.022, k 0.042, L/Dmax ≈ 16.4).

---

## Q7. Turns: load factor, extra AoA/drag, speed loss, turn rate, standard-rate bank

### Takeaway
In a level coordinated turn, `n = 1/cosφ`, the required CL (and roughly α − α0) scales with n, induced drag scales with n², turn rate is `ω = g·tanφ/V`, and radius is `R = V²/(g·tanφ)`. At A320 speeds a standard-rate turn (3°/s) needs more bank than the 25–30° airliners normally use (e.g. ~34° at 250 KTAS). Without added thrust, the extra induced drag bleeds speed (or path, in FBW, since normal law holds the path and lets speed decay).

### Cited Findings
- Rate-one turn = 3°/s (360° in 2 min). Rule of thumb: bank ≈ TAS/10 + 7. The exact form is `bank = atan(TAS/364)` (TAS in kt) for rate one. Above ~200 KTAS rate one needs impractical bank, and 25–30° is typically used. — [flighttrainers.ca, Rate One Turn](https://flighttrainers.ca/glossary/rate-one-turn/); [SKYbrary, Rate of Turn](https://skybrary.aero/articles/rate-turn)
- A320 normal law compensates pitch in turns up to 33° bank (no pitch correction needed once established). Bank is held to 33° with the stick neutral. — [Pilots of America (FCOM-quoting)](https://pilotsofamerica.com/community/threads/a320-flight-controls.80471/unread?new=1)
- The FBW lateral law uses g = 9.81 and V_TAS (with a speed floor of 100 kt) in its turn-coordination/yaw computation, i.e. it coordinates via the kinematic relation. — [FBW LateralNormalLaw.cpp](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/wasm/fbw_a320/src/model/LateralNormalLaw.cpp)

### Inferences
**Computed table:**

| Bank | n | Induced drag × | Stall speed × | Turn rate at 140 / 250 / 450 KTAS |
|---|---|---|---|---|
| 15° | 1.035 | 1.07 | 1.02 | 2.1 / 1.2 / 0.65 °/s |
| 25° | 1.103 | 1.22 | 1.05 | 3.6 / 2.0 / 1.1 °/s |
| 30° | 1.155 | 1.33 | 1.075 | 4.5 / 2.5 / 1.4 °/s |
| 33° | 1.192 | 1.42 | 1.09 | 5.1 / 2.8 / 1.6 °/s |
| 45° | 1.414 | 2.0 | 1.19 | 7.8 / 4.4 / 2.4 °/s |
| 67° | 2.56 | 6.55 | 1.60 | 18.4 / 10.3 / 5.7 °/s |

**Standard-rate bank:** 21° at 140 KTAS, 26° at 180, 34.5° at 250, 51° at 450 KTAS.

**Speed loss:**
- At L/Dmax, induced drag is half the total. A 30° bank therefore adds about 17% total drag, i.e. an extra deceleration of about 0.17·g/(L/D) ≈ 0.1 m/s² ≈ 0.2 kt/s if thrust is unchanged.
- At 45° bank the extra is about 50% of total drag (≈ +0.6 kt/s).
- At low speed (behind the drag curve) the effect is larger.

**Game:**
- Required lift = n·W. Compute CL = nW/(qS) and α from CL.
- If CL exceeds CL_prot the FBW law will not give more AoA, so the turn can't be held at that speed and the aircraft descends or slows. This shows players why Vα_prot moves up by sqrt(n) in a turn.
- Alpha floor and protections should use the actual α, which already includes this effect.

### Gaps
- No A320-specific turn performance data was found. All values are from kinematics plus assumed aerodynamics.

---

## Q8. Phugoid and short-period modes: periods and damping for a jet transport, and whether a game should model them

### Takeaway
The phugoid (Lanchester) has ω ≈ √2·g/V, so **T ≈ π√2·V/g ≈ 0.45·V (V in m/s) ≈ 0.23·V (V in kt TAS)** seconds, giving ~35 s at 150 kt, ~58 s at 250 kt and ~105 s at 450 kt TAS. The damping ratio ζ ≈ (D/L)/√2 ≈ 0.04–0.05 for L/D ≈ 15–17, i.e. very lightly damped. The short-period mode for large transports is about 0.9–2 rad/s with ζ ≈ 0.4–0.7 (a few seconds). In A320 normal law the C\* law suppresses both. A game should model the **phugoid only for a "conventional/direct law" mode or during α-prot (with some damping)**, and should approximate the short period as a first-order lag on load factor or path rate.

### Cited Findings
- Lanchester approximation: phugoid natural frequency ∝ √2·g/V (the snippet rendered it as "ωn = √(2g/veq)", which looks like a typographic error; dimensionally it must be √2·g/V). Damping ζ = (d/l)/√2. "With a small drag/lift ratio, the phugoid exhibits lightly damped oscillations." — [Wikipedia, Phugoid (search snippet)](https://en.wikipedia.org/wiki/Phugoid)
- The **"phugoid period ≈ 0.45·V (kt)"** formula in the assignment is not correct as stated. π√2/g = 0.453 s per m/s, which equals **0.233 s per knot**. A search snippet also quoted "0.85 × speed in knots" (attributed to Wikipedia), which is inconsistent with Lanchester and probably a garbled snippet. — [Wikipedia, Phugoid (snippet)](https://en.wikipedia.org/wiki/Phugoid); my own arithmetic.
- Boeing 747 textbook/course examples (search snippets aggregated from course PDFs):
  - Short period ω_n ≈ 0.88 rad/s with ζ ≈ 0.63, or ω_n ≈ 0.96 rad/s with ζ ≈ 0.39.
  - Phugoid ω_n ≈ 0.134 rad/s (T ≈ 47 s) with ζ ≈ 0.013, or T ≈ 118 s at 260 m/s with ζ ≈ 0.19.
  - "The phugoid mode period is typically … between 30 and 120 seconds."

  Sources: [TIU example: dynamic stability (snippet)](https://lecture-notes.tiu.edu.iq/wp-content/uploads/2025/05/Example-dynamic-stability.pdf); [Cornell MAE5070 exercise (snippet)](https://courses.cit.cornell.edu/mae5070/mae5070Exer05.pdf). (These numbers came through a summarized snippet; which number belongs to which source/flight condition is not verified.)

### Inferences
- **Lanchester check against my sim:** at 291 kt TAS, T = 68 s predicted. The constant-α sim showed ~65–70 s cycles. That matches.
- **Model it?**
  - (a) **Normal law:** No visible phugoid. Holding γ with the stick neutral removes it entirely, and this is the authentic Airbus feel.
  - (b) **α-prot:** constant-α control re-creates an undamped phugoid in a point-mass model. Add speed-rate damping (as FBW does).
  - (c) **"Conventional" or Direct-law mode:** the phugoid emerges naturally if you integrate the point-mass equations with α held by trim (CL ≈ const). Its long period (~1 min) makes it noticeable but benign, and it teaches energy exchange. Light extra damping (ζ ~0.1) may help playability.
- **Short period:** do not simulate rotational dynamics. Use a first-order lag on achieved n (or γ̇) relative to commanded, τ ≈ 0.5–1.0 s (consistent with ω_n ≈ 1–2 rad/s, ζ ≈ 0.6), plus a small pitch-attitude lead so the nose moves before the path. Pitch attitude θ = γ + α, with α from the lift equation.

### Gaps
- No A320-specific phugoid or short-period frequency/damping data was accessible.
- The 747 numbers come from summarized snippets, not verified documents.

---

## Q9. Implementation approaches: point-mass vs 6-DOF, standard equations, how sims model FBW laws (A32NX, JSBSim, X-Plane, FlightGear), and game resources

### Takeaway
A point-mass (3-DOF in the vertical plane, or 4–5 DOF with bank/heading) model driven by **commanded load factor/flight-path rate and roll rate** captures the A320 normal-law feel well. FBW A32NX implements the real-style laws as Simulink-generated C++ on top of the MSFS aerodynamics:
- a C\* PD + integrator into elevator, with auto-trim
- a roll-rate-command integrator with bank-angle protection tables
- an AoA law in α-prot
- FAC-computed α thresholds and speed-tape speeds

The JSBSim A320 model is a conventional (direct stick-to-surface) aero model with no FBW. Its tables are useful for CL/CD numbers.

### Cited Findings
- **FBW A32NX architecture (verified):** separate models `PitchNormalLaw`, `PitchAlternateLaw`, `PitchDirectLaw` and `LateralNormalLaw` run inside an `ElacComputer` model. `FacComputer` computes α0/α_prot/α_floor/α_max, VLS and Vα speeds. Parameters are in `*_data.cpp` files. Key law gains and tables are given in Q1–Q3 above. — [FBW src/model directory (PitchNormalLaw.cpp)](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/wasm/fbw_a320/src/model/PitchNormalLaw.cpp); [ElacComputer.cpp](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/wasm/fbw_a320/src/model/ElacComputer.cpp); [FacComputer.cpp](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/wasm/fbw_a320/src/model/FacComputer.cpp)
- **FBW A32NX MSFS flight model (flight_model.cfg):** wing area 1317.47 ft² (122.4 m²), span 117.45 ft, MTOW 174,165 lb (79 t), empty weight 93,697 lb, Oswald e = 0.70, `lift_coef_aoa_table` (α rad: CL) = 0: 0.138, 0.139: 1.32, 0.2: 1.48, 0.26: 1.76, 0.29: 1.75 …, lift_coef_flaps = 1.867, cruise speed 455 KTAS. — [FBW flight_model.cfg](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/base/flybywire-aircraft-a320-neo/SimObjects/AirPlanes/FlyByWire_A320_NEO/flight_model.cfg)
- **JSBSim A320 (BETA):** wing area 1317 ft², span 111.3 ft, chord 14.1 ft, two CFM56_5 engines.
  - CD0 = 0.016, plus a CDα table (≈0.005 at α = 0, ≈0.044 at α = 5° clean).
  - Clean CL: −0.22 at α = −0.09 rad, 0.25 at 0, 0.73 at 0.09 rad, 1.08 at 0.16 rad, 1.25 at 0.21, 1.50 max at 0.30 rad (~17°), dropping after. Full flaps adds ~+0.5 CL.
  - CD_gear 0.04, CD_speedbrake 0.04.
  - The pitch channel is a direct elevator-cmd + trim summer (no FBW law).

  Source: [JSBSim A320.xml](https://github.com/JSBSim-Team/jsbsim/blob/master/aircraft/A320/A320.xml)
- MATLAB/Simulink Aerospace Blockset provides a "Fixed-Wing Point Mass" block (3DOF/4DOF) for this exact class of model. Its documentation could not be fetched (egress block), so its equations are not quoted here. — [MathWorks Fixed-Wing Point Mass (title only)](https://www.mathworks.com/help/aeroblks/fixedwingpointmass.html)

### Inferences
**Recommended game model.** These are standard point-mass equations, derived from Newton's 2nd law along and normal to the velocity vector (wind axes). This derivation is mine, not quoted from a fetched source.
```
State: V (TAS), γ (path angle), ψ (heading), φ (bank), h, x, y, thrust T
L = n·W   (n commanded by FBW law, limited by CL_max/α-prot: L ≤ q·S·CL_lim)
D = q·S·(CD0 + k·CL²),  CL = L/(q·S),  q = ½ρV²
dV/dt = (T − D)/m − g·sinγ
dγ/dt = (L·cosφ − W·cosγ)/(m·V)
dψ/dt = L·sinφ/(m·V·cosγ)          (coordinated turn; = g·tanφ/V when level)
dh/dt = V·sinγ ; dx/dt = V·cosγ·cosψ ; dy/dt = V·cosγ·sinψ
α = CL/CLα + α0 ;  θ = γ + α (wings level; display only)
```

**Normal-law controller (per frame):**
```
1. Δn_stick = table(stick_y: −1→−2.0 (flaps: −1.0), 0→0, +1→+1.5 (flaps: +1.0))
2. n_ref = cosγ / cosφ (only if |φ| ≤ 33°, else cosγ)   # path hold + turn compensation
3. Pitch-attitude soft limit: scale Δn_stick up by clamp(0.2·(θmax−θ),0,1); down by clamp(0.2·(θ+15),0,1)
4. α-prot: if α ≥ α_prot (latched; exits when stick pushed forward):
      α_cmd = α_prot + max(stick_y,0)·(α_max − α_prot) − Kv·dV/dt
      n_cmd = q·S·CLα·(α_cmd − α0)/W
   else n_cmd = n_ref + Δn_stick
5. HSP: if V > VMO+6: n_cmd += min(0.75, K·(V−VMO)); limit nose-down Δn so V ≤ VMO+16
6. Clamp n_cmd to [−1, 2.5] clean / [0, 2] flaps
7. n_actual += (n_cmd − n_actual)·dt/τ, with τ ≈ 0.5–0.8 s  (short-period surrogate)
8. Lateral: p_cmd = 15°/s·stick_x + P(φ) (spiral return beyond 33°), φ clamp ±67° (45° α-prot, 40° HSP)
9. A/THR alpha floor: if α ≥ α_floor (or stick > ~14° aft in prot) and M < 0.6 and RA > 100 ft → T = TOGA (latch)
10. Flare: below 30 ft RA, bias γ/θ reference toward θ = −2° over 8 s
```
For "Direct law", replace steps 1–6 with an elevator-like command (Δα or pitch-rate ∝ stick) and keep speed stability (trimmed CL constant). The phugoid and stall then emerge naturally.

**Suggested baseline parameters (A320-200, mid weight):**

| Parameter | Value |
|---|---|
| Mass | 55–78 t (64 t typical) |
| Wing area S | 122.4 m² |
| CLα | ≈ 5.3–5.5 /rad (JSBSim slope ≈ 5.3) |
| α0 clean | −2 to −2.7° (JSBSim) |
| CL_max clean | ≈ 1.35–1.5 (JSBSim 1.50 at 17°) |
| CL_max full flaps | ≈ +0.5 to +0.75 above clean |
| Drag polar | CD0 ≈ 0.020–0.024 clean, k ≈ 0.04 (→ L/Dmax ≈ 16–17) |
| Gear drag | +0.015–0.04 |
| Speed brake drag | +0.02–0.04 |
| Max static thrust | 2 × 120 kN; idle ≈ 0–5% |
| VMO / MMO | 350 kt / 0.82 |

A real 6-DOF model (FBW/JSBSim/X-Plane) is unnecessary for a mobile game. The handling character comes from the control-law layer, and the point-mass model gives correct energy behavior.

### Gaps
- The X-Plane default A320 and FlightGear A320-family FBW implementations were not inspected. The FlightGear repo paths I tried returned 404, and the X-Plane docs were not reachable.
- The Beard & McLain "Small Unmanned Aircraft" point-mass chapter, Stengel and Etkin could not be accessed (no reachable copies). The equations above are standard but are not quoted from those texts.
- No game-oriented "flight simulation for games" tutorial was retrieved.

---

## Q10. Alternate and Direct Law differences (brief)

### Takeaway
**Alternate Law** keeps the load-factor demand in pitch with auto-trim and load-factor limits, but **loses the AoA/attitude/high-speed protections**. It adds **speed stability** (nose-down push near stall warning, nose-up near overspeed) that the pilot can override, so stall and overspeed are possible. Roll becomes **direct** (no bank hold, no turn coordination). **Direct Law** maps stick directly to elevator/ailerons with **no auto-trim** ("USE MAN PITCH TRIM") and no protections. Alternate law reverts to direct law when the gear is extended, to give flare feel.

### Cited Findings
- Alternate law with reduced protection:
  - Pitch is still a load-demand law.
  - Load factor protection and autotrim are available.
  - Stall/α-floor and VMO protections are unavailable.
  - Speed stability pushes the nose down about 5 kt before V_SW and pulls up at high speed; it is overridable.
  - Stall and overspeed are possible.
  - Roll is direct with no bank protection or turn coordination.
  - Gear down in alternate law (AP off) → direct law.

  Source: [FBW docs, Abnormal Laws](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-advanced-guides/protections/abnormallaw/)
- Direct law: stick inputs are "directly translated" to surfaces, and autotrim and speed stability are lost ("USE MAN PITCH TRIM" on the PFD). — [FBW docs, Abnormal Laws](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-advanced-guides/protections/abnormallaw/); [SKYbrary, Flight Control Laws (snippet)](https://skybrary.aero/articles/flight-control-laws)
- Abnormal attitude law triggers at:
  - bank > 125°
  - pitch > 50° up or 30° down
  - speed < 60–90 kt, or > 440 kt / M 0.91
  - AoA > 30–40° or < −10°

  Source: [FBW docs, Abnormal Laws](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-advanced-guides/protections/abnormallaw/)
- The FBW pitch direct law model (`PitchDirectLaw.cpp`) is a small file (~1.6 kB), consistent with a simple stick-to-elevator gain. — [FBW PitchDirectLaw.cpp](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/wasm/fbw_a320/src/model/PitchDirectLaw.cpp)

### Inferences
- A "degraded law" game mode is a cheap and instructive add-on. Keep the n-command but remove α-prot and add speed stability (`Δn += Ks·(V_ref − V)` near V_SW / VMO). For direct law, switch to a stick → α/pitch-rate command with no auto path hold, so players see the phugoid, speed instability and stall.

### Gaps
- The exact speed-stability gains and the alternate-law load-factor schedule were not extracted from the FBW `PitchAlternateLaw` source (downloaded but not analyzed in depth).
