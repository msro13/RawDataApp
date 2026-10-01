# Real A350-900 Handling, Fly-By-Wire Laws and Protections: what is the SAME as the A320 and what is DIFFERENT (for a point-mass mobile sim)

> **Research method note (read first).**
> - **Baseline.** This note does not repeat the A320 work in `real_a320_handling_fbw.md` (called "the A320 note" below). It records only what is the same on the A350 and what differs, with A350-specific values.
> - **Primary source.** The in-repo A350 FCOM extract `assets/fcom/summary.txt` (1,658 lines). It covers chapter DSC-27 (flight controls: architecture, surfaces, sidestick, normal/alternate/direct/abnormal laws, speedbrakes). It does **not** contain DSC-22-27-20 (flight envelope protections: the α-prot/α-floor/high-speed/attitude/load-factor details), DSC-22-30 (autothrust) or the speed-tape characteristic speeds. It only cross-references them (e.g. L1136-1146, L600). A grep of the whole file for "floor", "VLS", "SPEED SPEED", "TOGA", "A/THR", "VMAX", "speed trend" and "stall" finds only the cross-references, the OVERSPEED/STALL warning lines and thrust-lever mentions for spoilers and trim. FCOM quotes are cited as `summary.txt Lxxx`.
> - **Network.** The egress proxy blocked every aviation and regulatory site tried: govinfo.gov, federalregister.gov, regulations.vlex.com, justia, safetyfirst/flightsafety.airbus.com, d10x.airbus.com, easa.europa.eu, smartcockpit, skybrary, web.archive.org. Findings from those sources are **search-engine snippets** and are flagged "(snippet)". The snippet wording is the search engine's summary, and attribution to a particular document in its result list is not always certain.
> - **Code checked directly.** Only raw.githubusercontent.com was reachable. From it I downloaded the FlyByWire **A380X** pitch and lateral normal-law code. The A380 belongs to the same PRIM/SEC control-law family as the A350, but this is FBW's reverse-engineered model of a *different* type. It is used only as corroboration where it matches the A350 FCOM.

---

## Q1. A350 pitch normal law: what the sidestick commands, neutral-stick behavior, auto-trim, pitch-attitude limits, load-factor limits

### Takeaway
In flight the A350 pitch law is the **same concept as the A320**:
- **Stick input:** a load-factor demand, independent of speed, with auto-trim.
- **Stick neutral, wings level:** the law holds **1 g corrected for pitch attitude**, so the flight path is held and no trimming is needed.
- **Turns:** turn compensation up to 33° bank.
- **Load-factor limits:** the same as the A320: **+2.5/−1 g clean** and **+2.0/0 g** with high-lift devices.
- **Pitch-attitude limits:** **+30°/−15°**.

The differences are at the edges of the flight phase. On the ground the A350 uses a **pitch-rate-demand rotation law with tail-strike protection**. After lift-off the flight law **phases in over 5 s, starting 5 s after lift-off**. Below **100 ft RA** it hands over to a flare law (Q5). The FCOM states explicitly that above 33° bank auto pitch trim is not available. The A350 also adds a **load-alleviation function** inside the normal pitch law.

### Cited Findings
- "The normal law in flight is a load factor demand law with auto trim and full flight envelope protection. In manual flight, the normal law provides elevator and pitch trim control from the sidesticks, to achieve a load factor which is a function of the sidestick deflection, independent of the aircraft speed. With the sidestick at neutral and the wings level, the flight control system maintains 1g in pitch, corrected for pitch attitude. There is no need for the pilot to trim with speed and configuration changes. In normal turns (up to 33° of bank), no pitch correction is required once the turn is established." — [A350 FCOM extract, summary.txt L1172-1178](assets/fcom/summary.txt)
- Phase-in: "The normal flight law is available in flight from 5 s after liftoff, to below 100 ft RA during the approach. (The normal flight law is gradually phased-in during 5 s, 5 s after liftoff). The transition to the flight law is reduced to 1 s, if the angle of attack protection, or the pitch attitude protection is active." — [summary.txt L1180-1183](assets/fcom/summary.txt)
- The normal law's characteristics "vary with the flight phase: On ground / In flight / During flare". The normal law provides load-factor, pitch-attitude, angle-of-attack, high-speed and bank-angle protections. — [summary.txt L1125-1146](assets/fcom/summary.txt)
- Above 33° bank: "Automatic pitch trim is not available (aft pressure on the sidestick is needed to maintain altitude)." Below 33° the law "Provides automatic pitch trim (turn compensation)". — [summary.txt L1296-1309](assets/fcom/summary.txt)
- Auto-trim authority:
  - "In flight, in normal and alternate law, the THS is controlled by the flight control computers."
  - "The maximum THS deflection is between 0.8 ° and 13.7 ° nose up."
  - Elevators: "20 ° down and 30 ° up".
  - The PITCH TRIM switch "is inhibited in flight, except in direct law"; it moves the THS at 0.3°/s clean and 0.8°/s with slats/flaps.

  — [summary.txt L331, L356-360, L933-945](assets/fcom/summary.txt)
- **Load-factor limits (FAA special conditions for the A350-900, normal load-factor (g) limiting).** In the EFCS normal state:
  - the positive limiting load factor must be **not less than 2.5 g** with flaps retracted, and **not less than 2.0 g** with high-lift devices extended;
  - the negative limit must be **−1.0 g or more negative** with flaps retracted, and **0.0 g** with high-lift devices extended.

  — [FAA Special Conditions, A350-900 Flight-Envelope Protection, Normal Load-Factor (G) Limiting (snippet, via vlex)](https://regulations.vlex.com/vid/airbus-airplane-envelope-normal-limiting-523012910). These are the same numbers as the A320 note (Q1).
- **Pitch-attitude limits:** "The Airbus Model A350–900 airplane's electronic flight-control system (EFCS), when operating in its normal mode, will prevent airplane pitch attitudes greater than +30 degrees and less than –15 degrees." — [FAA Federal Register A350-900 special condition (snippet; likely the pitch/roll-limiting special condition; full text blocked)](https://www.govinfo.gov/content/pkg/FR-2014-08-07/pdf/2014-18660.pdf). A generic Airbus document gives "30 degrees nose up (reducing to 25 degrees nose up at low speed) and 15 degrees nose down". It is not A350-specific. — [Scribd "airbus" document (snippet)](https://www.scribd.com/doc/282159355/airbus)
- **Load Alleviation Function (A350-specific):**
  - The LAF "is part of the normal pitch law" and includes Maneuver Load Alleviation (MLA), Gust Load Alleviation (GLA) and Differential Flaps Setting.
  - MLA is active clean above 200 kt: for nz > 1.7 g the ailerons deflect up to a maximum of 20°; for nz < −0.5 g the ailerons deflect down and the spoilers up.
  - MLA is inhibited in CONF FULL.
  - GLA is active clean above 210 kt, using aileron up to 12°; "The induced pitch effect is compensated with the elevators."

  — [summary.txt L1353-1398](assets/fcom/summary.txt)
- **Same-family code corroboration (A380, not A350):** the FBW A380X pitch normal law keeps the A32NX structure:
  - attitude limit `30° (25° in FULL) − min(5, max(0, 5 − (V_IAS − (VLS+5))·0.25))`;
  - auto-trim frozen when nz ≥ 1.25 g, nz ≤ 0.5 g or |φ| > 30°.

  — [FBW A380PitchNormalLaw.cpp (lines ~1251-1257, 1408-1417)](https://github.com/flybywiresim/aircraft/blob/master/fbw-a380x/src/wasm/fbw_a380/src/model/A380PitchNormalLaw.cpp). This is FBW's port of its A320 law, so it is **not independent evidence** of A350 values.

### Inferences
- **For the game, the A350 pitch law in flight can be implemented exactly as recommended in the A320 note (Q1/Q9):**
  - Stick to load factor: `[−1, 0, +1] → Δn = [−2.0, 0, +1.5]` clean (total −1…+2.5 g) and `[−1, 0, +1]` with flaps (0…+2 g).
  - Neutral reference: `n_ref = cosγ / cosφ` (or `cosθ/cosφ` as FBW does) for |φ| ≤ 33°, and `cosγ` above 33°.

  The A350 FCOM wording "1 g corrected for pitch attitude" is word-for-word the A320 wording.
- **Game mismatch #1:** the game commands `nz = 1/cosφ` at neutral and has no `cosγ`/`cosθ` term ([code_controls_loop.md §1](code_controls_loop.md)). As a result the path drifts upward when γ ≠ 0. The A350 FCOM explicitly requires the pitch-attitude correction. The fix is to multiply by `cosγ`.
- **Game mismatch #2:** the game's +30°/−15° pitch limits clamp only the displayed θ, and the flight path can reach ±60° ([code_controls_loop.md §1](code_controls_loop.md)). On the A350 these are real protections. Implement them as a soft fade of the Δn authority, as in the A320 note (Q1): `Δn_up_allowed ∝ clamp(0.2·(θmax−θ), 0, 1)`, with θmax reduced by up to 5° near VLS.
- The "load factor independent of speed" wording means full aft stick asks for +2.5 g at any speed. At low speed the high-AoA protection (Q3) caps what is actually achieved. At high speed the full 2.5 g is available. With `q = gΔn/V`, the pitch rate per unit stick is therefore much larger at low speed. This is the same C\*-like behavior as the A320.
- LAF (MLA/GLA) changes wing loads, not the point-mass trajectory, so a point-mass game can ignore it.

### Gaps
- The A350 C\* blend (pitch-rate versus nz crossover), gains and stick-to-Δn shaping are not published. The FCOM says only "load factor demand". It is unknown whether the A350 uses the same [−2, 0, +1.5] table as the A320 FBW model.
- I found no accessible source for the **A350 CONF FULL pitch-attitude limit**. On the A320 it is 25°, reducing to 20° at low speed. The A350 value is unknown, and the "reduced to 25° at low speed" figure above is generic Airbus.
- The FAA special-condition texts (pitch/roll limiting and normal load factor) could not be opened. Only search snippets were available.

---

## Q2. A350 roll and lateral normal law: roll rate, spiral stability, bank limits per protection, turn coordination and yaw

### Takeaway
The core is **the same as the A320**:
- Sidestick commands a roll rate up to **15°/s**.
- Neutral stick holds bank up to **33°**; above 33° the aircraft returns to 33°.
- The bank limit is **67°** clean.

The A350 **differs** in the details of its envelope:
- **60°** bank limit in high-lift configurations.
- **45°** with high-speed protection, returning to **0°** at neutral. The A320 FBW value is 40°.
- **45°** when the **nose-down pitch-attitude protection** is active. This is a new case.
- In AoA protection the bank limit is **not a fixed 45°**: it is "limited by the maximum achievable load factor" and is always above 45°.
- The roll rate is **halved to 7.5°/s in AoA protection**.

The rudder pedals command **sideslip** rather than rudder deflection. The law provides turn coordination and dutch-roll damping. Below 100 ft it holds the wings level whatever sideslip is demanded.

### Cited Findings
- "The normal lateral law in flight: Is a roll rate demand law, by using the sidesticks / Is a sideslip demand law, by using the rudder pedals." It provides "Full flight envelope protection (maximum bank and sideslip angles)" and "Turn coordination, and dutch roll damping". It is "gradually phased-in during 2 s after liftoff". — [summary.txt L1267-1279](assets/fcom/summary.txt)
- "...to achieve a roll rate which is proportional to the sidestick deflection, independent of the aircraft speed. With a full sidestick deflection, the maximum achievable roll rate is 15 °/s. The maximum roll rate can be limited: To 7.5 °/s, if angle of attack protection is active / Between 7.5 °/s and 15 °/s, in case of an engine failure, depending on the thrust asymmetry." — [summary.txt L1283-1292](assets/fcom/summary.txt)
- Bank-angle protection: "When the bank angle is less than 33 °, the normal law: Maintains a constant bank angle when the sidestick is at neutral (neutral spiral stability) / Provides automatic pitch trim (turn compensation). When the bank angle is above 33 °, The bank angle returns to 33 ° if the sidestick is at neutral (positive spiral stability is restored) / Automatic pitch trim is not available..." — [summary.txt L1296-1309](assets/fcom/summary.txt)
- Maximum achievable bank angle:
  - "67 ° in clean configuration"
  - "60 ° in high lift configurations"
  - "45 ° when the nose down pitch attitude protection is active"
  - "45 ° when the high speed protection is active (in this case, the bank angle returns to 0 when the sidestick is at neutral)"
  - "Limited by the maximum achievable load factor, when angle of attack protection is active (the maximum achievable bank angle is above 45 °)."

  — [summary.txt L1309-1323](assets/fcom/summary.txt)
- Sideslip demand:
  - The pedals command "a sideslip which is proportional to the pedal deflection, independent of the aircraft speed. For a given sideslip angle, the aircraft will stabilize at a given roll angle."
  - "Below 100 ft, the aircraft will try to maintain wings level, independently of sideslip demand", to help the decrab.
  - "The maximum sideslip is between: 2 ° at VMO / 15 ° in CONF 3 and CONF FULL, at approach speed."

  — [summary.txt L1327-1339](assets/fcom/summary.txt)
- Engine failure: "the lateral law provides sideslip and bank angle with a slowly diverging heading, as with a conventional aircraft." — [summary.txt L1343-1344](assets/fcom/summary.txt)
- Surfaces:
  - "On each wing, the 2 ailerons and the spoilers 3 to 7 control the aircraft in roll."
  - Ailerons deflect "20 ° down and 30 ° up".
  - "The outer ailerons are not deflected up or down above 250 kt."
  - Spoilers deflect up to 45° for roll.
  - Rudder deflection is limited as speed increases.

  — [summary.txt L461-470, L492, L526-532](assets/fcom/summary.txt)
- **A320 comparison (from the A320 note, Q2):**
  - A320 bank limits are 67° (normal), 45° (α-prot) and **40°** (HSP, FBW docs). Some training material says 45° for HSP.
  - No roll-rate reduction in α-prot is documented for the A320.
  - The A320 rudder is pedal-to-rudder with yaw damping and turn coordination; a sideslip-demand law is not described.

  — [real_a320_handling_fbw.md Q2](real_a320_handling_fbw.md)
- **Same-family code corroboration (A380, not A350):** in the FBW A380X lateral law:
  - roll-rate gain is 15°/s and the bank-command integrator is limited to ±67°;
  - the counter-roll tables are the same as the A32NX: normal 0 to ±33° → ∓15°/s at ±66° → ∓20°/s at ±71°; α-prot ∓15°/s at ±45°; HSP ∓15°/s at ±40°, ∓20°/s at ±50°;
  - a pedal-command limit table versus IAS runs from **15° at ≤140 kt to 2° at ≥340 kt** (params `{15, 15, 2, 2}` over `{100, 140, 340, 400}` kt). Its magnitude matches the A350 FCOM sideslip limits, though the variable's meaning is my reading of generated code.

  — [FBW A380LateralNormalLaw.cpp (parameter block lines ~26-81, law ~356-391)](https://github.com/flybywiresim/aircraft/blob/master/fbw-a380x/src/wasm/fbw_a380/src/model/A380LateralNormalLaw.cpp)

### Inferences
- **What the game already matches:**
  - 15°/s roll rate.
  - 7.5°/s in α-prot. The game takes this value from this A350 FCOM: `rollRateProt` ([code_controls_loop.md §1](code_controls_loop.md)).
  - Bank hold ≤33°, return to 33°, 67° limit.
  - 45° under HSP.
- **What the game gets wrong against the A350 FCOM:**
  - (a) Under α-prot it clamps bank to 45°. The A350 limit is set by available load factor and is always above 45°. A simple model: `φ_max,αprot = clamp(acos(1/n_avail), 45°, 67°)`, with `n_avail = q·S·CL(α_max)/W`.
  - (b) Under HSP it does not roll back to 0° at neutral stick.
  - (c) It has no 60° limit in high-lift configurations.
  - (d) It has no 45° limit when the nose-down pitch-attitude protection is active, because the game has no attitude protection.
  - (e) It **snaps** bank from 67° to 45° in one frame. The real law (in the FBW model) uses a counter-roll-rate of 15–20°/s, not a clamp.
  - (f) The 33° roll-back approaches 33° asymptotically from above, so it never re-enters the "≤33°: neutral spiral stability + turn compensation" regime ([code_physics_core.md §6](code_physics_core.md)). The A350 FCOM implies that once bank is back at 33°, the normal ≤33° behavior applies again. The roll-back must therefore actually reach 33°, for example with a constant-rate return such as the FBW table's linear ramp from 0°/s at 33° to −15°/s at 66°, plus a small overshoot or tolerance.
- The sideslip-demand rudder law and the wings-level-below-100-ft feature only matter if the game adds rudder or crosswind. Without pedals, coordinated turns (`ψ̇ = g·tanφ/V`) are an accurate model of the normal-law result, because "turn coordination" is built in.
- Engine-out handling (roll rate 7.5–15°/s and a slowly diverging heading) is only relevant if the game adds engine failure.

### Gaps
- No A350 roll-mode time constant, roll acceleration, or roll-in/roll-out timing was found. The game's instantaneous rate step has no real-data counterpart. The A320 note's τ ≈ 0.3–0.5 s suggestion remains an assumption.
- The exact A350 bank-limit function under α-prot ("limited by the maximum achievable load factor") is not quantified in the extract.
- The rate at which the A350 rolls back to 33° (or to 0° in HSP) is not given in the extract. FBW's A320/A380 tables (−15°/s at the limit) are the only numbers available.

---

## Q3. High-AoA protection on the A350: α-prot, α-max, α-floor, low-energy warning, and differences from the A320

### Takeaway
The structure is **the same as the A320**:
- Above **α-prot** the pitch law switches from load-factor demand to **AoA demand**. Stick neutral holds α-prot and full aft holds **α-max**, which cannot be exceeded.
- **α-floor** commands **TOGA** regardless of thrust-lever position and A/THR state, then latches as "TOGA LK".
- A **"SPEED SPEED SPEED" low-energy alert** comes first.

A350-specific features documented in the FCOM:
- **Speedbrakes automatically retract** when α-prot activates, and stay retracted until the lever is cycled to RET for 5 s.
- The **roll rate is limited to 7.5°/s**.
- The bank limit is **load-factor-limited** rather than 45°.
- The flight law phases in after take-off in 1 s instead of 5 s if α-prot is active.

One snippet (unverified) suggests that on the A350 the low-energy alert is also **available with the AP engaged, at any altitude and slat/flap setting**. A350 α thresholds and α-floor inhibition conditions were not found.

### Cited Findings
- FAA Special Conditions No. 25-517-SC (A350-900): flight envelope protection in icing and non-icing conditions "that use low speed incidence protection and an alpha-floor function that automatically advances throttles whenever the airplane angle of attack reaches a predetermined value". Definitions given there:
  - The high-incidence protection system "operates directly and automatically on the airplane's flying controls to limit the maximum angle of attack that can be attained to a value below that at which an aerodynamic stall would occur."
  - The alpha-floor system "automatically increases thrust on the operating engines when angle of attack increases through a particular value."
  - "Alpha-limit is the maximum angle of attack at which the airplane stabilises with the high incidence protection system operating and the longitudinal control held on its aft stop."
  - Another snippet says alpha-floor triggers "where the airplane pitches to a predetermined high angle of attack or bank angle".

  — [FAA SC 25-517-SC (snippet via vlex)](https://regulations.vlex.com/vid/special-conditions-airbus-model-542345890); [Federal Register 77 FR 75068, proposed SC (snippet)](https://www.govinfo.gov/link/fr/77/75068)
- Generic Airbus (not A350-specific) α-prot behavior:
  - When α > α-prot "the system switches elevator control from normal mode to a protection mode, in which the angle of attack is proportional to sidestick deflection".
  - "The angle of attack will not exceed alpha max, even if the pilot gently pulls the sidestick all the way back."
  - "If the pilot releases the sidestick, the angle of attack returns to alpha prot and stays there."
  - Vα-prot is the top of the black/amber strip on the speed scale.

  — [code7700, Airbus control laws (snippet)](https://code7700.com/airbus_control_laws.htm)
- Alpha floor (generic Airbus): "When the angle of attack exceeds the alpha-floor threshold (between alpha-prot and alpha-max), TOGA thrust is applied, regardless of the thrust lever position and the A/THR engagement status." TOGA LK "prevents disengagement of the autothrottle and maintains maximum thrust application". — [Wikipedia, Flight control modes (snippet)](https://en.wikipedia.org/wiki/Flight_control_modes); [Airbus "Safety innovation #7" (snippet, cited in the A320 note)](https://www.airbus.com/en/newsroom/stories/2023-02-safety-innovation-7-flight-envelope-protection)
- **A350 FCOM consequences of α-prot:**
  - Roll rate is limited "To 7.5 °/s, if angle of attack protection is active".
  - The bank angle is "Limited by the maximum achievable load factor, when angle of attack protection is active (the maximum achievable bank angle is above 45 °)".

  — [summary.txt L1290, L1321-1323](assets/fcom/summary.txt)
- **A350 FCOM speedbrake retraction:** "If extended, the speed brakes automatically retract if: Alpha protection is activated, or A go-around is initiated. Once retracted, the speed brakes remain retracted, even if the conditions have disappeared. To extend the speed brakes again, the SPEED BRAKE lever must first be set to the retracted position for at least 5 s." — [summary.txt L613-623](assets/fcom/summary.txt)
- **A350 FCOM speedbrake in maneuvers:** "Maximum deflection is reduced below 0.3 g, and above 1.7 g." It is also reduced in CONF 1+F, 2, 3 and FULL. — [summary.txt L605-611](assets/fcom/summary.txt)
- **Low-energy alert (A350, snippet; attribution uncertain).** The search summary drew on an A350 "flight envelope" quiz page and FAA/ICAO low-speed-alerting documents. It says:
  - The A350 "is fitted with a 'Speed, Speed, Speed' aural alert based on the energy of the aircraft".
  - The alert "is triggered when the speed is close to V alpha-prot, but it can be triggered closer to VLS ... in the case of certain conditions".
  - "When the AP (autopilot) is engaged, the low energy alert is available whatever the aircraft altitude and the position of the slats-flaps."
  - It repeats every 5 s until energy is increased.
  - The QRH action is to increase thrust until the warning stops and adjust pitch if required: "Decreasing pitch alone is not enough to recover a positive flight path angle."

  — [smartcockpit "Airbus A350 flight envelope" quiz (snippet)](https://www.smartcockpit.com/wp_quiz/airbus-a350-flight-envelope/); [FAA ASHWG LAA report, Appendix 1 (snippet)](https://www.faa.gov/sites/faa.gov/files/2022-11/ASHWG%20LAA%20Report_15%20March%20Final%20Version_Appendix%201.pdf)
- **A320 comparison (A320 note, Q3):**
  - The A320 low-energy alert is available only in CONF 2/3/FULL, between 100 ft and 2,000 ft RA, in manual flight logic, and inhibited in alternate/direct law.
  - A320 α-floor is inhibited above M 0.6 and below 100 ft RA.
  - The A320 AoA law is `α_cmd = α_prot + stick·(α_max − α_prot)`, with the bank limit fixed at 45°.

  — [real_a320_handling_fbw.md Q3](real_a320_handling_fbw.md)

### Inferences
- **For the game:** implement the A350 high-AoA protection exactly as the A320 note's step 4 (latched AoA law, `α_cmd = α_prot + max(stick,0)·(α_max − α_prot) − Kv·dV/dt`, exit on forward stick), plus four A350-specific side effects:
  1. Roll rate 7.5°/s (the game already does this).
  2. Bank limit `clamp(acos(1/n_avail), 45°, 67°)` instead of 45°.
  3. Auto-retract speedbrakes with a latch, if the game adds speedbrakes.
  4. Hold α-prot at neutral stick (the game currently only caps α at α_max, which equals CL_max).
- The game's α ceiling equals CL_max, the stall CL. The real design keeps **α_max below the stall α** (special-condition definition), so the game should set `CL(α_max) ≈ 0.9–0.95·CL_stall` and `α_prot` lower still. The A320 note's FBW tables give `CL_prot ≈ 0.79–0.88·CL_αmax`. No A350 values exist, so use those ratios.
- **α-floor:** treat it as the A320 version. When α > α_floor (between α_prot and α_max, roughly `CL_floor ≈ 0.90–0.94·CL_αmax`), force thrust to TOGA and latch it ("A.FLOOR", then "TOGA LK") until the player disconnects. This must work **even though the game has no autothrust**: it overrides the lever. The A320 inhibitions (M > 0.6; below 100 ft RA on approach) are a reasonable placeholder.
- **Low energy:** a cheap and authentic addition is a "SPEED SPEED SPEED" callout (repeating every 5 s) when speed is low, decreasing and thrust is low. For example, trigger when `V < Vα_prot + margin` and `dV/dt < 0` and thrust near idle, in approach configurations, or always if the game's "AP" is on. The exact A350 algorithm is unknown.

### Gaps
- **No A350 α-prot / α-floor / α-max values** (degrees or CL fractions) were found. DSC-22-27-20 is not in the extract, and the special-condition texts were blocked.
- A350 α-floor activation and inhibition conditions (Mach limit, altitude, engine-out, the "bank angle" trigger mentioned in one snippet) are not verified.
- It is not verified whether the A350 AoA law includes a deceleration-rate phase advance or a pitch-attitude/bank washout as in the FBW A320 model.
- The low-energy alert snippet is not tied to a verifiable A350 primary document.

---

## Q4. High-speed protection on the A350: VMO/MMO, nose-up authority, bank behavior, automatic speedbrakes and A/THR

### Takeaway
The A350 high-speed protection is **stronger and more automated than the A320's**:
- An **automatic nose-up demand** activates around **VMO+10 kt / MMO+0.02**. It activates earlier ("phase advance") with high acceleration. The A320 (FBW) value is VMO+6 / MMO+0.01.
- With full forward stick the speed stabilizes at **VD−10 kt / MD−0.02**. Released, the aircraft returns below VMO/MMO.
- Bank is limited to **45°** and returns to **0°** at neutral stick.
- **New on the A350:** the **speedbrakes extend fully automatically** at about **VMO+5 kt** with positive acceleration, or VMO+10 kt, regardless of lever position. They retract back to the lever position below **VMO+2 kt**. Extension is inhibited if the stick is pushed half-forward or more.
- **New on the A350:** **A/THR automatically engages**, targeting the lower of the speed bug and VMO/MMO.

VMO 340 kt / MMO 0.89 for the A350-900 is commonly quoted (and used by the game), but I could not verify it from an accessible primary source.

### Cited Findings
- **A350 FCOM:** "The speed brakes will automatically extend: In the case of VMO/MMO exceedance (For more information, Refer to DSC-22-27-20 High Speed Protection) / If EMER DES mode automatically engages." — [summary.txt L596-604](assets/fcom/summary.txt)
- **A350 FCOM:** "If automatically extended by the High Speed Protection, the speed brakes then automatically retract, down to the SPEED BRAKE lever position, when the speed goes below VMO +2 kt." The memo "SPD BRK AUTO EXT" appears on the PFD and on the warning display (WD). — [summary.txt L623-624, L1111-1117](assets/fcom/summary.txt)
- **A350 FCOM:** with high-speed protection active the bank limit is 45°, and "the bank angle returns to 0 when the sidestick is at neutral". — [summary.txt L1317-1319](assets/fcom/summary.txt)
- **A350 FCOM (rudder):** the maximum sideslip is 2° at VMO. — [summary.txt L1332-1334](assets/fcom/summary.txt)
- **FAA special condition, A350-900 high-speed limiting (snippet):**
  - "At VMO + 10 knots or MMO + 0.02 ..., an automatic nose-up pitch is applied with phase advance in the event of high acceleration. The speed stabilizes at VD-10kts/MD-0.02 if the stick is full forward, or the speed will return below VMO/MMO if the stick is released."
  - The system "does not interfere with flight at VMO/MMO even in turbulent air, still provides load-factor limitation through the 'pitch limiting' function, and restores positive static stability beyond VMO/MMO".
  - It "limits nose-down pilot authority at speeds above VC/MC" and prevents the pilot from "exceeding a speed approximately equivalent to VFC or attaining VDF".

  The snippet's "MMO + 0.02 knots" is a summarizer typo for Mach 0.02. — [FAA SC A350-900 High-Speed Limiting (snippet via vlex)](https://regulations.vlex.com/vid/conditions-airbus-envelope-limiting-524864922); [Federal Register 2014-19824 (snippet)](https://govinfo.gov/content/pkg/FR-2014-08-21/pdf/2014-19824.pdf)
- **Airbus, "Tuning of high speed protections" (snippet):**
  - "The high speed protection activates at a threshold that depends on the acceleration of the aircraft. The higher the acceleration, the earlier the threshold."
  - "For the A350 ... the speed brakes fully extend at VMO+5 kt automatically, regardless of the position of the SPEED BRAKES lever."
  - The protections are tuned so that VD/MD are not exceeded in the "FAA dive" and "JAA dive" sizing maneuvers, and "nothing adverse will happen if VMO/MMO is inadvertently exceeded".

  — [Airbus Safety First, Tuning of high speed protections, 2022 (snippet)](https://flightsafety.airbus.com/2022/03/14/tuning-of-high-speed-protections/)
- **Airbus Safety First page (snippet; article title not visible):** "When the speed reaches VMO + 5 kt with a positive acceleration, or when the speed reaches VMO + 10 kt, the A/THR automatically engages and targets the airspeed bug indicated on the PFD or VMO/MMO, whichever is lower and the speedbrakes fully extend automatically." "The speedbrakes automatic extension is inhibited if the flight crew sets the sidestick half forward or beyond." — [safetyfirst.airbus.com iframe p=68720 (snippet)](https://safetyfirst.airbus.com/app/themes/mh_newsdesk/iframe.php?p=68720)
- **MLA at overspeed (A350 FCOM):** for positive nz above 1.6 g "The spoilers can be deflected upwards to a maximum of 20 ° only in the case of overspeed." — [summary.txt L1420-1424](assets/fcom/summary.txt)
- **Degraded-law speed limits (A350 FCOM):** in alternate law "The speed is limited to 310 kt to maintain an adequate overspeed margin". In direct law the limits are 310 kt and "M .86, to maintain an adequate pitch stability". — [summary.txt L1550-1551, L1567-1571](assets/fcom/summary.txt)
- **VMO/MMO numbers:**
  - Airbus/aerospaceweb early-program data gives the A350 "maximum level speed ... at 40,000 ft, Mach 0.89" and design cruise M 0.85. — [aerospaceweb A350 (snippet)](https://aerospaceweb.org/aircraft/jetliner/a350/)
  - The EASA TCDS A.151 contains the A350 limitations, but its text was not retrievable. — [EASA TCDS A.151 (link only)](https://www.easa.europa.eu/downloads/17736/en)
  - The game uses VMO = 340 kt ([code_controls_loop.md §1](code_controls_loop.md)).
- **A320 comparison (A320 note, Q3/Q6):**
  - The A320 has HSP from VMO+6 / MMO+0.01, full forward to VMO+16 / MMO+0.04, a bank limit of 40° with return to 0°, and pitch trim frozen.
  - The A320 note documents no automatic speedbrake extension and no A/THR auto-engagement. The FBW docs list speedbrakes as a *pilot* recovery action.

  — [real_a320_handling_fbw.md Q3, Q6](real_a320_handling_fbw.md)

### Inferences
- **Game HSP model (A350 flavor), per frame:**
  ```
  V_hsp_on = VMO + 10 kt − k_pa·max(0, dV/dt)      # phase advance: earlier when accelerating (k_pa ≈ 2–4 s, assumption)
  M_hsp_on = MMO + 0.02 − k_pa_M·max(0, dM/dt)
  if (V > V_hsp_on or M > M_hsp_on):
      Δn_hsp = clamp(K_hsp·(V − VMO), 0, ~0.75 g)    # nose-up demand; 0.75 g cap borrowed from FBW A320
      Δn_stick_down limited so that full forward converges to VD − 10 kt / MD − 0.02
      bank: φ_limit = 45°, neutral-stick target φ = 0 (roll back at ~5–15°/s)
  if (V > VMO + 5 and dV/dt > 0) or V > VMO + 10, and stick_y > −0.5:
      speedbrakes → FULL (CD += ΔCD_sb), annunciate "SPD BRK AUTO EXT"
      A/THR engage, target = min(bug, VMO/MMO)
  if speedbrakes were auto-extended and V < VMO + 2: retract to lever position
  ```
- **The game's present HSP is much weaker:** a +0.3 g ramp from 340 to 360 kt, no Mach limit, no speedbrakes, no A/THR, no bank return to 0° ([code_controls_loop.md §1](code_controls_loop.md); [code_physics_core.md §5](code_physics_core.md)). The game's own test reached **573 KIAS / M 0.95** with full forward stick at idle. The real A350 cannot exceed VD−10 / MD−0.02, and the automatic speedbrakes plus A/THR pulling thrust back further limit the overshoot. Adding even one of these (speedbrakes) would change the overspeed feel markedly.
- **Speedbrake drag magnitude:** no A350 drag figure was found. The A320 note's JSBSim value (ΔCD ≈ 0.04 at full extension) is a reasonable placeholder. The FCOM table gives per-spoiler speedbrake deflections of 12–40° (L594-596), and half lever gives 3/4 extension (L609).

### Gaps
- **A350 VD/MD** were not found. The game needs a number to implement "stabilizes at VD−10/MD−0.02". A typical transport-category VD−VMO margin is 30–50 kt, but this is an assumption, not an A350 figure.
- **VMO 340 kt / MMO 0.89** are not confirmed from an accessible primary document (EASA TCDS A.151 and FCOM limitations were blocked). M 0.89 is supported only as "max level speed" in a secondary source.
- The A350 HSP nose-up authority (g), the phase-advance gain and the pitch-trim behavior in HSP (frozen nose-down trim on the A320) are not documented in accessible sources.
- Whether the A350 A/THR auto-engagement also applies when A/THR was deliberately disconnected is not verified beyond the snippet.

---

## Q5. Flare/landing law, rotation law and ground law on the A350

### Takeaway
This is a **major difference from the A320**:
- **A320:** the flare mode is still an attitude-type law. It memorizes θ at 50 ft and ramps the reference to −2° from 30 ft, so the nose lowers and the pilot must pull.
- **A350:** below **100 ft RA** the normal flight law is replaced by a **flare law that is a direct law: elevator proportional to stick, no auto-trim, some pitch-rate damping, full elevator authority**. It then blends into a **derotation law** for a smooth nose-wheel touchdown.

On the ground the A350 has a **pitch-rate-demand rotation law with tail-strike protection**, which the pilot can override, and a **lateral ground law** that keeps the wings level. The flight laws phase in after lift-off: pitch over 5 s starting 5 s after lift-off, lateral over 2 s.

### Cited Findings
- "The objective of the flare law is to: Provide a conventional aircraft behavior during the flare / Enable a precise control of the vertical speed and touchdown point / Provide a smooth derotation and avoid hard nose wheel touchdown. The flare law is a direct law without autotrim, with some damping provided by a pitch rate feedback. The flare law provides full elevator authority. The flare law is active below 100 ft RA. Note: If RA are detected lost, the flare law is active when the gear is down." — [summary.txt L1185-1197](assets/fcom/summary.txt)
- The normal flight law runs "to below 100 ft RA during the approach". — [summary.txt L1180](assets/fcom/summary.txt)
- Rotation law: "The objective of the rotation law is to provide an homogeneous rotation for all possible weight, CG and configurations, while minimizing the risk of a tail strike. The rotation law is a pitch rate demand control law, providing tail strike protection. The flight crew can override the tail strike protection. The rotation law depends on: The pitch rate / The tail clearance / The sidestick position. The rotation law is active on ground." — [summary.txt L1157-1168](assets/fcom/summary.txt)
- Lateral ground law: "a full authority control law in roll and yaw, with some yaw damping. However, for small sidestick deflections, the lateral ground law helps the pilot to keep a small bank angle (less than 2 °), using only the ailerons. In particular, when the sidestick is at neutral, the law will aim to keep the wings level." It is "phased in during 2 s after touchdown and phased out 2 s after lift off". — [summary.txt L1203-1209](assets/fcom/summary.txt)
- Below 100 ft the lateral law "will try to maintain wings level, independently of sideslip demand", to help the crosswind decrab. — [summary.txt L1329-1331](assets/fcom/summary.txt)
- Ground spoilers:
  - Partial extension with thrust levers at idle and spoilers armed, once one gear is on the ground: spoilers 1–2 at 10°, spoilers 3–7 at 15°, extending at 5°/s.
  - Full extension once two gears are on the ground: 35°/50° plus ailerons 30° up, extending at 17°/s.
  - On a rejected take-off, full extension above 72 kt.

  — [summary.txt L638-680](assets/fcom/summary.txt)
- Automatic pitch trim:
  - Set for take-off from the CG "When the first engine is started, or When the flight crew arms the ground spoilers".
  - Re-trims automatically on a touch-and-go.
  - Moves to 0.8° after landing below 30 kt.

  — [summary.txt L362-397](assets/fcom/summary.txt)
- **Same-family code corroboration (A380, not A350):** the FBW A380X pitch-law state machine moves from "Flight" to "Flare_Active_Reduce" when `H_radio_ft <= 100.0`, and back to Flight when `H_radio_ft > 100.0`. The FBW A32NX switches at 50 ft. This agrees with the PRIM-family 100 ft figure in the A350 FCOM. — [FBW A380PitchNormalLaw.cpp (lines ~1212-1229)](https://github.com/flybywiresim/aircraft/blob/master/fbw-a380x/src/wasm/fbw_a380/src/model/A380PitchNormalLaw.cpp)
- **Conflicting secondary claim:** a search summary for an A350 query described the flare as "memorizes the pitch attitude at 50 ft ... at 30 ft reduces pitch attitude ... 2° down in 8 seconds". That is the A320 logic (A320 note, Q1) and contradicts the A350 FCOM above. The FCOM is preferred. — [search summary citing Airbus Safety First "A focus on the landing flare" and others (snippet)](https://safetyfirst.airbus.com/a-focus-on-the-landing-flare/amp)
- **Resolution of an A320-note conflict:** the A320 note quoted code7700, "on reaching 100 ft on the approach the pitch law is modified to be a full authority direct law with no auto-trim", as conflicting with the A320's 50/30 ft logic. That wording matches the **A350 (PRIM-family) FCOM** almost exactly (L1195-1196). The code7700 sentence most likely describes the A350/A380-type flare law, not the A320. — [real_a320_handling_fbw.md Q1](real_a320_handling_fbw.md); [summary.txt L1195-1196](assets/fcom/summary.txt)
- An A350-1000 floated in the flare at London Heathrow (2 Jan 2022). During the go-around the tail struck as the main gear contacted the runway. This illustrates that the flare is flown "conventionally" and needs active pitch management. — [SKYbrary, A35K London Heathrow 2022 (snippet)](https://skybrary.aero/accidents-and-incidents/a35k-london-heathrow-uk-2022)

### Inferences
- **Game implementation (A350 flare law):** at RA ≤ 100 ft (or gear down if there is no RA), switch pitch from nz-demand to a "direct + pitch-rate-damped" law:
  ```
  on entry: α_trim := α (or CL_trim := CL) at 100 ft   # trim frozen
  α_cmd = α_trim + K_e·stick_y − K_q·q                # stick ∝ elevator; pitch-rate damping
  ```
  Integrate the point-mass with `α → α_cmd` through the existing 0.5 s lag. Because trim is frozen, a neutral stick keeps CL roughly constant. As the player retards thrust and speed bleeds, lift falls, the path steepens slightly and the nose tends to drop. The player must **pull to flare**: conventional speed stability returns near the ground. This matches the FCOM intent ("conventional aircraft behavior").
- **Alternative, simpler A320-style option:** below 30 ft bias θ toward −2° over 8 s. That is the A320, not the A350. Since the game is explicitly an A350, the 100 ft direct-law version is the authentic one.
- The game currently has **no flare or ground law**. Ground contact zeroes γ and leaves speed untouched, even at −14,000 fpm ([code_physics_core.md §5](code_physics_core.md)). A minimal A350-faithful ground model would add:
  - on touchdown with idle thrust, ground spoilers (lift dump plus drag);
  - wings level on the ground;
  - a derotation (nose lowered smoothly at a limited pitch rate).
- The rotation law (pitch-rate demand, tail-strike protection) matters only if the game adds take-offs. Then: on the ground, stick → `q_cmd`, with θ limited by a tail-strike attitude. Flight law then phases in over 5 s starting 5 s after lift-off.

### Gaps
- The extract gives no numbers for the flare law's gains, its damping, or the derotation law's nose-down rate. Neither does it give the A350 tail-strike attitude used by the rotation law.
- No source quantified how the A350 flare *feels* (e.g. pitch attitude per stick deflection). One search snippet ("full back stick commands +18° pitch, full forward −22°") had no clear aircraft attribution and is not used.

---

## Q6. Engine/thrust handling: autothrust, thrust levers, α-floor/TOGA LK, and what happens when thrust changes with the stick neutral

### Takeaway
On the A350, as on the A320:
- The PRIMs host the A/THR.
- The thrust levers have IDLE, CL, FLX/MCT and TOGA detents, and A/THR is active from IDLE up to CL (MCT with an engine out).
- **α-floor** commands TOGA regardless of lever position and A/THR state, then latches as **TOGA LK**.
- With the stick neutral in normal law the **flight path is held**, so a thrust change mainly changes **speed** (the thrust pitching moment is cancelled by auto-trim).

The A350 adds A/THR **auto-engagement on overspeed** (VMO+5/+10, Q4) and automatic speedbrake actions. The exact A350 A/THR mode logic and α-floor conditions are not in the extract.

### Cited Findings
- The PRIMs "Host the autopilot, flight director and autothrust functions", "Host the flight envelope protection functions" and "Compute the characteristic speeds". — [summary.txt L81-92](assets/fcom/summary.txt)
- "There is no need for the pilot to trim with speed and configuration changes." The THS is computer-controlled in normal law. — [summary.txt L1176-1177, L359-360](assets/fcom/summary.txt)
- Thrust-lever detents (Airbus FBW family, described in FBW's A380X/A32NX docs):
  - Detents are IDLE, CL, FLX/MCT and TOGA.
  - "The CL (Climb) detent sets the normal climb thrust limit and gives autothrust its normal operating range"; with an engine out, autothrust is available between idle and MCT/FLX.
  - "Thrust is limited by the thrust lever position except when in alpha-floor mode."
  - "If the thrust lever is between two detents, the FADEC will select the rating limit of the higher detent."

  — [FBW A380X docs, throttle (snippet)](https://docs.flybywiresim.com/pilots-corner/a380x/a380x-briefing/flight-deck/pedestal/throttle/); [FBW A32NX docs, thrust/pitch trim (snippet)](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-briefing/flight-deck/pedestal/thrust-pitch-trim/)
- α-floor sets TOGA regardless of the thrust lever and A/THR engagement; TOGA LK keeps max thrust. — [Wikipedia, Flight control modes (snippet)](https://en.wikipedia.org/wiki/Flight_control_modes); [Airbus Safety innovation #7 (snippet)](https://www.airbus.com/en/newsroom/stories/2023-02-safety-innovation-7-flight-envelope-protection)
- A350 overspeed: A/THR "automatically engages and targets the airspeed bug ... or VMO/MMO, whichever is lower" at VMO+5 kt (accelerating) or VMO+10 kt. — [safetyfirst.airbus.com (snippet)](https://safetyfirst.airbus.com/app/themes/mh_newsdesk/iframe.php?p=68720)
- The A350 low-energy QRH action is to increase thrust until the warning stops; "Decreasing pitch alone is not enough to recover a positive flight path angle." — [smartcockpit A350 flight envelope (snippet)](https://www.smartcockpit.com/wp_quiz/airbus-a350-flight-envelope/)
- On the ground, thrust-lever position drives ground spoilers (idle → extension) and touch-and-go re-trim ("At least one thrust levers is not at idle"). — [summary.txt L388-394, L640-643, L668](assets/fcom/summary.txt)
- In normal law with the stick neutral, thrust-induced pitch changes are compensated by the THS: "Pitch changes due to changes in speed, thrust and/or configuration ... are compensated for by the computers repositioning the THS." The A320 note cites this Airbus FCOM/FCTM wording, and the A350 FCOM line above says the same in shorter form. — [real_a320_handling_fbw.md Q5](real_a320_handling_fbw.md); [summary.txt L1176-1177](assets/fcom/summary.txt)
- **Game state:** the lever runs 0–1 with no detents (tick marks are decorative), 0 means zero thrust rather than idle, there is a symmetric 2 s lag, and there is no A/THR or α-floor. The FMA shows hard-coded "A/THR" and "SPEED" strings ([code_controls_loop.md §2](code_controls_loop.md)).

### Inferences
- **Neutral-stick thrust change on the A350:** γ held, so `dV/dt = (T − D)/m − g·sinγ` with γ fixed. Adding thrust accelerates along the same path, and reducing it decelerates along the same path until α-prot. The game already behaves this way, apart from the cosγ drift in Q1. Pitch-thrust coupling should **not** be modeled in normal law, because auto-trim cancels it. Model it only in direct law or the flare law, where auto-trim is absent.
- **Minimal authentic A350 thrust model for the game:**
  - (1) Lever detents at IDLE / CL / FLX-MCT / TOGA, with 0 = **idle thrust**: a few percent of max, not zero.
  - (2) Optional A/THR in SPEED mode, active only when the lever is between IDLE and CL. It commands thrust to hold a target speed and is limited by the lever detent.
  - (3) α-floor → TOGA latch, independent of the lever.
  - (4) The A350 overspeed A/THR auto-engagement from Q4.
  - (5) An asymmetric spool lag: real high-bypass engines accelerate slower from idle than they decelerate. No A350/Trent XWB numbers were found; this is a qualitative remark.
- Remove or bind the hard-coded "A/THR"/"SPEED" FMA strings, so the display does not imply automation that doesn't exist. Show "A.FLOOR" / "TOGA LK" when the α-floor latch is active.

### Gaps
- The A350 A/THR mode list, lever angles, the α-floor inhibition and arming conditions, and the TOGA LK disconnect procedure are not in the extract (DSC-22-30 is missing). The A320 equivalents are the only available proxies.
- No Trent XWB spool-up time, idle thrust or thrust-lapse data were collected; that belongs to the engines/performance research.

---

## Q7. Pilot pitches up and holds it without adding power: real A350 vs the game

### Takeaway
**Real A350, normal law** (same physics and sequence as the A320, with A350 extras):
1. The pilot pulls (nz demand) and releases. The **flight path is held** and speed decays at about `g·sinγ − (T−D)/m`, about 0.33 kt/s per degree of climb with no excess thrust.
2. The speed trend and VLS/Vα-prot bands show it coming. The **"SPEED SPEED SPEED" low-energy alert** comes first.
3. At **α-prot** the law becomes **AoA demand**. Neutral stick holds α-prot, so the path is no longer held and the nose lowers by itself. **Speedbrakes auto-retract**, roll rate drops to **7.5°/s**, and the bank limit becomes **load-factor-limited**.
4. At **α-floor** the engines go to **TOGA** (TOGA LK) whatever the lever position.
5. **α-max** cannot be exceeded with full aft stick, so the aircraft cannot be stalled.

If the pilot keeps **full aft** stick, the **+30° pitch-attitude protection** (reduced near VLS) stops the pitch rate first, then the AoA law takes over.

**The game:** the path drifts upward at neutral (no cosγ). Nothing happens at α-prot except roll/bank limits. α is capped at α_max (= CL_max), so the aircraft "mushes" with a STALL banner. There is no α-floor. Full aft stick reaches γ ≈ 58° and ~40 KIAS because the attitude limit is cosmetic.

### Cited Findings
- **A350 FCOM:**
  - Neutral stick holds "1g in pitch, corrected for pitch attitude"; no trim is needed.
  - The flight law phases in after take-off in 1 s instead of 5 s if "the angle of attack protection, or the pitch attitude protection is active".
  - Roll rate is 7.5°/s and bank is load-factor-limited in AoA protection.
  - Speedbrakes retract on α-prot.

  — [summary.txt L1175-1176, L1182-1183, L1290, L1321-1323, L615-617](assets/fcom/summary.txt)
- A350 special condition: high-incidence protection limits AoA "to a value below that at which an aerodynamic stall would occur". α-limit is where the aircraft "stabilises ... with the longitudinal control held on its aft stop". α-floor "automatically advances throttles". — [FAA SC 25-517-SC (snippet)](https://regulations.vlex.com/vid/special-conditions-airbus-model-542345890)
- A350 pitch-attitude protection, +30°/−15°. — [FAA A350-900 SC (snippet)](https://www.govinfo.gov/content/pkg/FR-2014-08-07/pdf/2014-18660.pdf)
- Low-energy alert on the A350; "Decreasing pitch alone is not enough to recover a positive flight path angle"; increase thrust. — [smartcockpit A350 flight envelope (snippet)](https://www.smartcockpit.com/wp_quiz/airbus-a350-flight-envelope/)
- Generic Airbus α-prot behavior (neutral → α-prot, full aft → α-max). — [code7700 (snippet)](https://code7700.com/airbus_control_laws.htm)
- **Game simulations** (from the code notes, not re-run here):
  - **S3b:** pull to θ 10° then release, idle. 245.6 kt (3 s) → 193.8 kt (30 s) → 146.2 kt with STALL at 60 s. α reaches the 14.58° cap at 75 s with −1,987 fpm, then recovers as γ goes negative.
  - **S3f:** full aft stick held. γ peaks at 58.46° at 12.9 s; θ display pinned at 30°; IAS falls to 39.8 kt minimum; γ then reaches −55.8°.
  - α-prot only changes the bank limit and roll rate.

  — [code_physics_core.md §5](code_physics_core.md)
- **A320 computed timelines** (the same physics applies to the A350 with its own aero numbers): with the path held at γ = 6°, dV/dt ≈ −1.9 kt/s with level-flight thrust and ≈ −3.1 kt/s at idle. Reaching α-prot takes about 30–50 s from 250 kt. — [real_a320_handling_fbw.md Q4](real_a320_handling_fbw.md)

### Inferences
- **Expected A350 timeline** (qualitative; magnitudes scale with the A350's L/D and thrust-to-weight, which this note did not source). The deceleration rule of thumb is type-independent: about 0.33 kt/s per degree of γ with T = D, and more at idle (about `g/(L/D)`, i.e. 1 kt/s for L/D ≈ 19). A sketch for a 4–6° climb at constant thrust:
  - `t = 0`: pull, γ rises to the target; release, γ held.
  - `0 → ~30–60 s`: IAS falls 1.5–3 kt/s; AoA and θ creep up as CL rises; the speed-trend arrow points down into the amber band.
  - Approaching Vα-prot (in approach configuration or with AP on): "SPEED SPEED SPEED".
  - At α-prot: AoA law; speedbrakes auto-retract; θ and γ fall back; the path can no longer be held; the aircraft stabilizes on a descending or level path at about Vα-prot (idle: descent at about −(1/(L/D)) rad).
  - If α reaches α-floor (gust, pull, or a decelerating overshoot): TOGA latches, speed recovers, and the climb resumes.
- **Game changes to get this behavior** (all already outlined in the A320 note's Q9 controller; the A350-specific additions are in bold):
  1. Neutral `n_ref = cosγ/cosφ`.
  2. Soft attitude limit +30°/−15° (−5° near VLS).
  3. A latched α-prot AoA law with speed-rate damping, plus **roll 7.5°/s, bank `clamp(acos(1/n_avail), 45°, 67°)` and speedbrake retraction**.
  4. α-floor TOGA latch.
  5. A low-energy aural alert.
  6. Separate α_max (< stall) from CL_max.
- **Full-aft-hold check after the changes:**
  - nz goes to 2.5 g until θ approaches 30°, where the Δn authority fades to 0.
  - γ settles near 30° − α (≈ 20–25°) and speed bleeds at about g·sin(22°) ≈ 7 kt/s, less with TOGA.
  - θmax drops by 5° as V nears VLS.
  - α reaches α-prot, then α-max (full aft); α-floor fires TOGA; the path flattens.
  - Expected minimum speed ≈ Vα-max·sqrt(n). There should be no 40-kt states and no 58° flight paths.

### Gaps
- No A350 flight-test or FCTM time history of this maneuver is accessible. All timing above is derived, not measured.
- A350 L/D, CL_max per configuration and thrust lapse were not part of this scope. The game's own aero constants (CL_max 14.58° etc.) are not validated against A350 data.

---

## Q8. A350-specific handling numbers available publicly (modes, response times, surfaces, trim rates)

### Takeaway
The accessible sources give **no A350 short-period, phugoid, pitch-rate-response or roll-mode time-constant data**. They do give hard numbers that a game can use:
- **Roll:** 15°/s maximum (7.5°/s in α-prot).
- **Bank limits:** 33/67/60/45°.
- **Load-factor limits:** +2.5/−1 g clean, +2/0 g with high lift.
- **Pitch attitude:** +30/−15°.
- **High-speed protection:** VMO+10/MMO+0.02 nose-up; speedbrakes at VMO+5/+10, retracting below VMO+2.
- **Sideslip limits:** 2° at VMO to 15° at approach speed.
- **Surfaces and trim:** elevator −20/+30°, THS 0.8–13.7° NU, manual trim 0.3/0.8°/s.
- **Flight-law phasing:** pitch flight law 5 s starting 5 s after lift-off (1 s if a protection is active); lateral 2 s.
- **Flare law:** below 100 ft RA.
- **Sidestick:** AP disconnect force 5 daN pitch / 3.5 daN roll.
- **Degraded-law speed limits:** 310 kt / M 0.86.

For dynamic modes the A320 note's generic Lanchester and transport-aircraft values remain the best available.

### Cited Findings
- Roll-rate, bank, sideslip and flare/rotation/ground-law figures. — [summary.txt L1283-1339, L1157-1209](assets/fcom/summary.txt)
- Surfaces:
  - "The maximum elevator deflection is 20 ° down and 30 ° up."
  - "The maximum THS deflection is between 0.8 ° and 13.7 ° nose up."
  - Ailerons 20° down / 30° up, with outer ailerons not deflected above 250 kt.
  - Roll spoilers up to 45°.
  - Rudder up to 35° (the full deflection quoted in the engine-failure section).

  — [summary.txt L331, L356, L468-470, L492, L1226](assets/fcom/summary.txt)
- PITCH TRIM switch rates: "In clean configuration : 0.3 °/s / With slats/flaps extended : 0.8 °/s / In the case of emergency : 0.1 °/s". The switch is usable in flight only in direct law. — [summary.txt L933-945](assets/fcom/summary.txt)
- Sidesticks:
  - "springloaded to neutral ... not mechanically linked, and do not receive feedback from the flight control surfaces".
  - "The autopilot disengages when a pilot applies a force of more than 5 daN in pitch, or 3.5 daN in roll."
  - Dual inputs "are algebraically added. The flight control laws limit the combined order to the equivalent of the full deflection of one sidestick."

  — [summary.txt L973-984, L995-998](assets/fcom/summary.txt)
- Load-alleviation thresholds: MLA > 1.7 g clean above 200 kt (> 1.6 g in other configurations or variants), GLA clean above 210 kt. — [summary.txt L1363-1398, L1418-1450](assets/fcom/summary.txt)
- A350 max level speed M 0.89 at 40,000 ft; design cruise M 0.85. These are early program data. — [aerospaceweb A350 (snippet)](https://aerospaceweb.org/aircraft/jetliner/a350/)
- Generic transport phugoid and short-period values (Lanchester `T ≈ 0.233·V_kt` s; short period ω ≈ 0.9–2 rad/s, ζ ≈ 0.4–0.7) are in the A320 note. — [real_a320_handling_fbw.md Q8](real_a320_handling_fbw.md)

### Inferences
- For the game's "feel" layer:
  - Keep the 0.5 s α lag as the short-period surrogate.
  - Add a small roll-rate lag (τ ≈ 0.3–0.5 s, an assumption).
  - Phugoid behavior is suppressed in A350 normal law (path hold). It only appears in α-prot (add speed-rate damping) and in the flare/direct law near the ground (too short-lived to matter).
- A lower roll rate (7.5°/s) in α-prot and an overspeed roll-back to 0° are A350 behaviors the player will feel directly. These matter more for realism than mode frequencies.

### Gaps
- No public A350 short-period frequency/damping, phugoid period, pitch-rate overshoot, roll-mode time constant or "time to bank 30°" data was found.
- The touch-sidestick throw-to-g mapping in the game has no A350 counterpart. Real sidestick travel (about ±16–20°) and its force gradient were not found in the extract.

---

## Q9. Alternate, direct and abnormal-attitude laws on the A350 (brief), and how they differ from the A320

### Takeaway
**A350 alternate law differs significantly from the A320's.** On the A350, pitch, roll and yaw "are similar to normal law". Protections are shown as lost but "are still available" in degraded form, and speed is limited to 310 kt. On the A320, alternate law has **direct roll** and replaces protections with speed stability.

**A350 direct law** is close to the A320's:
- Stick goes directly to elevator, with no auto-trim ("USE MAN PITCH TRIM") and manual trim by switch.
- Speed is limited to 310 kt / M 0.86.
- Roll is direct, with a roll rate potentially *higher* than in normal law.
- Yaw is direct, with "limited dutch roll damping and turn coordination".

**The abnormal-attitude law** has slightly different triggers from the A320's. After recovery the aircraft goes to alternate law, keeping normal-like pitch/roll/yaw laws.

### Cited Findings
- "A single failure cannot lead to the loss of the normal flight control law." Reconfiguration levels are alternate and direct law. — [summary.txt L1454-1461](assets/fcom/summary.txt)
- **Alternate law:** "In alternate law the pitch, roll and yaw controls are similar to controls in normal law. All protections are indicated as lost. However, protections are still available but, depending on the failure, may not be as efficient as in normal laws ... The OVERSPEED and STALL warnings remain available. The speed is limited to 310 kt to maintain an adequate overspeed margin." — [summary.txt L1541-1551](assets/fcom/summary.txt)
- **Direct law (pitch):** "there is a direct relationship between the sidestick position and the elevator position. There is no autotrim. Pitch trim is adjusted via the PITCH TRIM sw. The speed is limited to: 310 kt ... M .86, to maintain an adequate pitch stability." — [summary.txt L1563-1571](assets/fcom/summary.txt)
- **Direct law (lateral):** "There is a direct relationship between the sidestick position and the aileron and spoiler position. If all the roll surfaces are available (i.e. no hydraulic failure), the maximum achievable roll rate is higher than in normal law." Yaw direct law "provides limited dutch roll damping and turn coordination." "All protections are lost. The OVERSPEED and STALL warnings remain available." — [summary.txt L1575-1587](assets/fcom/summary.txt)
- **Failures leading to direct law** include the loss of all three PRIMs, and also NAV AOA DISAGREE, loss of the three IRs, and ZFW/ZFWCG not inserted. The FMA shows "F/CTL DIRECT LAW (PROT LOST)". — [summary.txt L1498-1527, L836-843](assets/fcom/summary.txt). The reconfiguration table (L1463-1527) is garbled in the text extraction, so which failure goes with which law level is my reading of it. The ALTERNATE LAW block (L1465-1496) lists, among others, ADR 1+2+3 fault, HYD G+Y low pressure, all-engine failure and ELEC EMER CONFIG.
- **Abnormal-attitude law triggers:**
  - pitch > 50° nose up or < 30° nose down when at least two air-data computers are valid and consistent; otherwise > 40° / < 20°;
  - bank > 120°;
  - AoA > 37.5°;
  - speed > 420 kt or < 70 kt;
  - Mach > 0.98 or < 0.11.

  Engagement gives pitch direct law "with increased authority", roll direct and yaw direct. After recovery, "the alternate law engages with pitch normal law, roll normal law, and yaw normal law for the remainder of the flight." — [summary.txt L1589-1622](assets/fcom/summary.txt)
- **Backup control:** if all PRIMs and SECs are lost, the BCM controls the inner ailerons, rudder and elevators. Stabilizer control is lost, and the pitch-trim switch drives the elevators. — [summary.txt L1624-1656](assets/fcom/summary.txt)
- **A320 comparison:**
  - A320 alternate law has a load-factor pitch law with speed stability (nose-down push near V_SW, nose-up near overspeed) and **direct roll** with no bank protection or turn coordination.
  - A320 abnormal-attitude triggers: bank > 125°; pitch > 50°/−30°; speed < 60–90 kt or > 440 kt / M 0.91; AoA > 30–40° or < −10°.

  — [real_a320_handling_fbw.md Q10](real_a320_handling_fbw.md)

### Inferences
- **A "degraded law" game mode for the A350 should be:**
  - **ALT:** the same as normal law, but with protections "soft". For example, keep the α-prot/HSP logic with reduced authority and turn on the STALL/OVERSPEED warnings; cap speed at 310 kt.
  - **DIRECT:** stick → α (elevator) with trim frozen, so speed stability and the phugoid emerge; roll-rate gain above normal law (e.g. 20°/s, an assumption since the FCOM gives no number); no bank hold; no protections; the 310 kt / M 0.86 limit as a warning.

  This differs from an A320-style ALT, which would make roll direct.

### Gaps
- No A350 alternate-law speed-stability gains or protection-degradation details; no numeric direct-law roll rate; no stall-warning thresholds (the extract mentions only that STALL/OVERSPEED warnings remain available).

---

## Q10. Summary: same vs different (A320 → A350), and the game's gaps against the A350

### Takeaway
The table below summarizes how each feature compares between the A320, the A350 and the game.

| Feature | A320 (from the A320 note) | A350 (this note) | Game today (code notes) |
|---|---|---|---|
| Pitch law in flight | nz demand, C\*-type, auto-trim | **Same** ("load factor demand ... independent of speed") | nz demand + 0.5 s α lag ✔ |
| Neutral stick | 1 g corrected for pitch attitude and bank (≤33°) | **Same** wording | 1/cosφ only, **no cosγ** ✘ |
| Load-factor limits | +2.5/−1 clean, +2/0 flaps | **Same** (FAA SC) | −1…+2.5 always (no flaps) ~ |
| Pitch-attitude limits | +30° (25° FULL), −5° near VLS; −15° | **+30/−15** (FULL value unknown) | display-only clamp ✘ |
| Ground / rotation | direct-type ground law | **Pitch-rate rotation law with tail-strike protection** | none |
| Flight-law phase-in | blended after lift-off | **5 s, starting 5 s after lift-off (1 s if prot)**; lateral 2 s | n/a |
| Flare | θ memorized at 50 ft, −2° over 8 s from 30 ft | **Direct law below 100 ft RA, no auto-trim, q-damping, full authority**, then derotation | none ✘ |
| Roll rate | 15°/s | 15°/s; **7.5°/s in α-prot**; 7.5–15 engine-out | 15 / 7.5 ✔ |
| Bank hold / return | ≤33° hold, >33° → 33° | **Same** | same, but asymptote bug ✘ |
| Bank limits | 67 / 45 (α-prot) / 40 (HSP, FBW) | **67 clean / 60 high-lift / 45 HSP (→0°) / 45 nose-down attitude prot / α-prot: nz-limited (>45°)** | 67 / 45 (α-prot or >340 kt), snap ✘ |
| Yaw | pedals→rudder, yaw damper, turn coordination | **Sideslip-demand law**, max β 2° at VMO … 15° approach; wings-level below 100 ft | coordinated kinematics only ~ |
| α-prot | AoA law, neutral α-prot, full aft α-max | **Same** + **speedbrake auto-retract (latched)** + roll 7.5°/s + nz-limited bank | α cap = CL_max only ✘ |
| α-floor | TOGA, TOGA LK; inhibited M > 0.6, < 100 ft | TOGA regardless of lever/A/THR (conditions unverified) | none ✘ |
| Low energy | SPEED×3, CONF 2/3/FULL, 100–2,000 ft | SPEED×3; **reportedly also with AP on at any altitude/config** (snippet) | none ✘ |
| HSP trigger | VMO+6 / MMO+0.01 | **VMO+10 / MMO+0.02, earlier with acceleration** | 340 kt, +0.3 g over 20 kt ✘ |
| HSP full forward | ≈ VMO+16 / MMO+0.04 | **VD−10 / MD−0.02** | reaches 573 kt / M 0.95 ✘ |
| HSP extras | none (pilot uses speedbrake) | **Auto full speedbrakes at VMO+5 (accel)/+10, retract < VMO+2; A/THR auto-engage → min(bug, VMO/MMO)** | none ✘ |
| VMO / MMO | 350 / 0.82 | 340 / 0.89 (commonly cited; **unverified**) | 340 / none |
| Alternate law | direct roll, speed stability | **normal-like pitch/roll/yaw, degraded protections, 310 kt** | none |
| Direct law | stick→surface, man trim | same; **310 kt / M 0.86**, roll rate > normal law | none |
| Load alleviation | — | **MLA/GLA/DFS in normal law** | not needed (point mass) |

### Cited Findings
- All A350 entries come from the cited findings in Q1–Q9: [summary.txt](assets/fcom/summary.txt); [FAA SC snippets](https://regulations.vlex.com/vid/conditions-airbus-envelope-limiting-524864922); [Airbus Safety First snippets](https://flightsafety.airbus.com/2022/03/14/tuning-of-high-speed-protections/).
- All A320 entries come from [real_a320_handling_fbw.md](real_a320_handling_fbw.md).
- All game entries come from [code_controls_loop.md](code_controls_loop.md) and [code_physics_core.md](code_physics_core.md).

### Inferences
**Priority list of changes to make the game behave like an A350-900 in normal law** (cheapest and most visible first):
1. `n_ref = cosγ/cosφ` at neutral stick (≤33°), `cosγ` above 33°. Make the >33° roll-back actually reach 33°, e.g. a constant −15°/s·ramp rather than an exponential approach.
2. Real pitch-attitude protection: soft fade of nose-up Δn toward θ = +30° (−5° near VLS) and of nose-down Δn toward −15°. When the nose-down limit is active, cap bank at 45°.
3. α-prot as an AoA-demand law with dV/dt damping, with α_max below stall CL. Side effects: roll 7.5°/s, bank `clamp(acos(1/n_avail), 45°, 67°)`, and speedbrake auto-retract latched until the lever has been at RET for 5 s.
4. α-floor TOGA latch that overrides the lever, with "A.FLOOR"/"TOGA LK" FMA text and a "SPEED SPEED SPEED" low-energy callout.
5. A350 HSP:
   - nose-up demand from VMO+10 / MMO+0.02, with phase advance;
   - nose-down authority limited so that full forward converges to VD−10 / MD−0.02;
   - bank 45° with roll-back to 0°;
   - **auto speedbrakes** at VMO+5 (accelerating) or +10, retracting below VMO+2, inhibited at ≥ half-forward stick;
   - optional A/THR auto-engagement.
6. Replace bank-limit snapping with a counter-roll rate (−15°/s at the limit, as in the FBW tables).
7. Flare law: at RA ≤ 100 ft freeze trim (CL_trim) and switch to stick → Δα with pitch-rate damping (no auto-trim). Add ground spoilers and derotation at touchdown.
8. Thrust lever: IDLE (non-zero idle thrust) / CL / FLX-MCT / TOGA detents. Optional SPEED-mode A/THR active from IDLE up to CL.

### Gaps
- The quantities most needed for tuning are not publicly accessible here:
  - A350 α_prot / α_floor / α_max per configuration;
  - VD / MD;
  - the CONF FULL attitude limit;
  - α-floor inhibitions;
  - HSP nose-up authority;
  - roll and pitch response time constants.

  The A320 note's FBW values are the best placeholders and should be labeled as such in the game.
