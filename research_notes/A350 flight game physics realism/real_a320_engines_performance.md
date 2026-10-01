# Real-world A320 family engine/thrust behaviour and flight performance numbers for tuning a point-mass flight model

Reliability tags used throughout:
- **[OFFICIAL]**: regulation, type certificate or manufacturer figure.
- **[DATABANK]**: ICAO Engine Emissions Databank values, as redistributed in OpenAP.
- **[ACADEMIC]**: academic or open research model (OpenAP / TU Delft, HAW Hamburg, Bartel & Young).
- **[SIM]**: open-source simulator model (FlyByWire A32NX for MSFS, JSBSim). Sim coefficients are tuned for each sim's own physics engine. Use them as reference values, not as ground truth.
- **[SECONDARY]**: pilot-study sites, forums, flashcards.
- **[COMPUTED]**: my own calculation from the cited inputs. The scripts used OpenAP 2.x (`pip install openap`) with the ISA atmosphere.

Access caveat: the network egress proxy blocked direct fetches of EASA, Airbus/Skybrary, eCFR, FAA, CFM, HAW Hamburg and Smartcockpit pages in this session. Facts from those sources come from search-engine result snippets and were not read in full. Data files from GitHub (OpenAP, FlyByWire, JSBSim) were downloaded and read directly.

## 1. Engine thrust: ratings, idle thrust, and lapse with altitude and Mach

### Takeaway
The A320ceo's CFM56-5B4 is rated at about 27,000 lbf (≈117.9 to 120.1 kN) static sea-level takeoff thrust per engine. The neo engines (LEAP-1A26, PW1127G) are about 120.5 kN. Thrust lapses much faster than a pure density law suggests:
- TOGA thrust drops about 25% by 200 kt at sea level.
- Max climb/cruise thrust at FL350 / M0.78 is only about 20% of the static rating: about 22 to 23 kN per engine, about 46 kN total.

A model of the form `T = T0·σ^0.7` applied to the static rating overestimates cruise thrust by more than 2×. A good simple fit is `T_CLB ≈ 0.46·T0_total·σ^0.73` along a 250 kt → M0.78 climb schedule.

### Cited Findings
- **[OFFICIAL / MANUFACTURER]** CFM says the CFM56-5B4 "is rated at 27,000 pounds thrust". The -5B family comes in five ratings from 22,000 to 32,000 lbf across the A319, A320 and A321. — [CFM International](https://www.cfmaeroengines.com/?p=1838)
- **[OFFICIAL]** EASA TCDS E.003 covers the CFM56-5B and -5C series (Issue 06, 9 Jan 2023). Its full rating tables could not be retrieved because the proxy blocked them. — [EASA TCDS E.003](https://www.easa.europa.eu/en/downloads/7797/en)
- **[DATABANK]** Rated thrust per engine, with bypass ratio and fuel flow per engine at the four ICAO LTO modes in kg/s (TO / climb-out / approach / idle):

  | Engine | Rated thrust | BPR | TO | Climb-out | Approach | Idle |
  |---|---|---|---|---|---|---|
  | CFM56-5B4 | 117.9 kN (≈26,500 lbf) | 5.9 | 1.166 | 0.961 | 0.326 | 0.107 |
  | CFM56-5B4/P | 120.11 kN (≈27,000 lbf) | 5.9 | 1.132 | 0.935 | 0.312 | 0.104 |
  | CFM56-5B4/3 | 120.1 kN | 5.7 | | | | |
  | CFM56-5B6 (A320/A319 derate) | 104.5 kN (≈23,500 lbf) | 5.7–6.0 | | | | |
  | CFM56-5B3 (A321) | 142.3 kN (≈32,000 lbf) | 5.4–5.6 | | | | |
  | LEAP-1A24 | 106.8 kN (≈24,000 lbf) | 11.3 | | | | 0.087 |
  | LEAP-1A26 | 120.6 kN (≈27,100 lbf) | 11.1 | 0.861 | | | 0.091 |
  | LEAP-1A29 | 130.3 kN (≈29,300 lbf) | 10.7 | | | | |
  | PW1124G-JM | 107.82 kN | 12.7 | | | | |
  | PW1127G-JM | 120.43 kN (≈27,070 lbf) | 12.3 | 0.80 | | | 0.08 |

  Source: [OpenAP engines.csv (ICAO databank-derived)](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/data/engine/engines.csv)
- **[DATABANK / ACADEMIC]** The same file gives a CFM56-5B4 reference cruise thrust of 22,241 N (≈5,000 lbf) per engine at M0.8 / 35,000 ft, with cruise TSFC 0.0154 (as tabulated). This is about 19% of the static rating. — [OpenAP engines.csv](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/data/engine/engines.csv)
- **[SECONDARY]** LEAP-1A26 is described as a 26,000 lbf A320neo engine, and LEAP-1A32/33 as up to about 33,000 lbf for the A321neo. These differ slightly from the databank's 120.6 kN for the -1A26. — [planefyi LEAP-1A](https://planefyi.com/engines/cfm-leap-1a/)
- **[ACADEMIC]** OpenAP's thrust model is the Bartel & Young (2008) "Simplified Thrust and Fuel Consumption Models for Modern Two-Shaft Turbofan Engines". Takeoff thrust ratio vs Mach and pressure ratio:
  - `T/T0 = A − 0.377(1+BPR)/sqrt((1+0.82BPR)G0)·Z·M + (0.23+0.19·sqrt(BPR))·X·M²`
  - `G0 = 0.0606·BPR + 0.6337`
  - At sea level, A = Z = X = 1.

  It also has a separate climb/cruise model scaled to the reference cruise thrust. — [OpenAP thrust.py](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/thrust.py)
- **[COMPUTED from OpenAP / Bartel-Young, CFM56-5B4, both engines]**
  - TOGA at sea level vs TAS:

    | TAS (kt) | Total thrust (kN) | Fraction of static |
    |---|---|---|
    | 0 | 235.8 | 1.000 |
    | 50 | 217.3 | 0.922 |
    | 100 | 200.7 | 0.851 |
    | 150 | 186.0 | 0.789 |
    | 200 | 173.1 | 0.734 |

  - Max climb thrust (at ROC 1,500 fpm) along a typical schedule:

    | Altitude / speed | TAS (kt) | Total thrust (kN) | Fraction of static | σ | σ^0.7 |
    |---|---|---|---|---|---|
    | SL / 250 kt | 250 | 108 | 0.46 | | |
    | FL100 / 250 kt | 289 | 85 | 0.36 | 0.738 | 0.81 |
    | FL100 / 300 kt | 345 | 77 | 0.33 | | |
    | FL200 / 300 kt | 400 | 63 | 0.27 | 0.533 | |
    | FL280 / M0.78 | | 53 | 0.22 | 0.402 | |
    | FL350 / M0.78 | 450 | 46 | 0.196 | 0.310 | 0.44 |
    | FL390 / M0.78 | | 40 | 0.17 | 0.258 | |

    Source: [OpenAP thrust.py](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/thrust.py), [OpenAP aircraft a320.yml](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/data/aircraft/a320.yml)
- **[SIM]** FlyByWire A32NX (models the neo with LEAP-1A26):
  - `static_thrust = 27120` lbf, `low_idle_n1 = 19.6`, `low_idle_n2 = 68.2`, `high_n1 = 101`, `idle_fuel_flow = 706` lb/h (≈320 kg/h per engine), `rated_N2_rpm = 19391`.
  - Its `n1_and_mach_on_thrust_table` gives thrust as a fraction of static thrust vs corrected N1 and Mach:

    | Corrected N1 | M0 | M0.2 | M0.4 | M0.5 | M0.6 | M0.7 | M0.8 |
    |---|---|---|---|---|---|---|---|
    | 20% | 0.092 | 0.052 | −0.017 | | | | −0.315 |
    | 85% | 1.025 | 0.777 | 0.608 | | 0.469 | | 0.371 |
    | 100% | 1.358 | 1.024 | 0.800 | | 0.694 | | 0.618 |

    Idle net thrust becomes negative (ram drag) above about M0.35–0.4. — [FBW engines.cfg](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/base/flybywire-aircraft-a320-neo/SimObjects/AirPlanes/FlyByWire_A320_NEO/engines.cfg)
- **[SIM]** JSBSim's CFM56 file is a generic Aero-Matic engine with `milthrust` 20,000 lbf, BPR 5.9, idle N1 30%, idle N2 60%. It is under-rated compared with the real 27,000 lbf.
  - MilThrust lapse factors (row = Mach, column = density altitude):

    | Mach | 0 ft | 10k ft | 20k ft | 30k ft | 40k ft |
    |---|---|---|---|---|---|
    | 0 | 1.00 | 0.74 | 0.534 | 0.372 | 0.241 |
    | 0.8 | 1.02 | 0.782 | 0.582 | 0.417 | 0.275 |

  - The table has no Mach lapse at low altitude, which is unrealistic for a high-BPR fan.
  - IdleThrust is 0.042–0.05 of max at sea level for M0–0.2, about 0 at M≥0.6 below 20k ft, and 0.017–0.047 at M0.8 / 30–40k ft.

  Source: [JSBSim engine/CFM56.xml](https://github.com/JSBSim-Team/jsbsim/blob/master/engine/CFM56.xml)

### Inferences
- **[COMPUTED]** Recommended lapse model for a simple game:
  - TOGA/FLX at low altitude: `T_TOGA(V) ≈ T0_total·(1 − 0.0013·V_kt)`, with T0_total ≈ 240 kN for the ceo. This is within about 2% of Bartel-Young up to 200 kt.
  - Max climb (CL detent), which is also the max thrust A/THR can use: `T_CLB(h) ≈ 0.46·T0_total·σ^0.73`. This fits OpenAP within about 8% from sea level to FL390 on a 250 kt / 300 kt / M0.78 schedule. It gives about 46 kN total at FL350.
  - Alternatively, use `T = T0·σ^0.75·(1 − 0.4·M)`-style forms, but check them against the table above.
- The common `T0·σ^0.7` with T0 = static TOGA yields about 104 kN at FL350, about 2.3× the real value. With cruise drag of about 35 kN (see §5), that produces climb rates of roughly 5,000–6,000 fpm at cruise altitude instead of the real 500–1,000 fpm. This is a likely source of "too much power at altitude" in a game.
- Idle thrust: model it as about 4–9% of static at M0 (ground idle), falling to about 0 by 150–200 kt, and slightly negative (ram drag) at higher Mach. This agrees with both the FBW and JSBSim tables. For a simple model, idle net thrust can be treated as about 0 in flight.
- Cruise thrust required (≈35 kN total at 65 t, FL350) is about 75% of max climb thrust available (≈46 kN). Real A320s therefore have modest excess thrust at cruise altitude.

### Gaps
- Full EASA TCDS rating tables (flat-rating temperature, MCT and climb ratings as fractions of takeoff, N1 redline in %/rpm) could not be accessed. The CFM56-5B flat-rating corner temperature (commonly cited around ISA+15 °C / 30 °C) was not confirmed by any source here.
- No official CFM or Airbus thrust-vs-altitude/Mach deck is public. All lapse numbers above are academic/sim models.
- No source was found for the ratio of MCT or CLB rating to TOGA at sea level for the CFM56-5B.

## 2. Engine spool-up/spool-down dynamics

### Takeaway
The only hard certification figure is in FAR/CS 25.119. The landing-climb gradient (≥3.2%) must be achieved with the thrust available 8 seconds after the thrust levers start moving from minimum flight idle to go-around thrust. Engines are therefore designed to reach (nearly) go-around thrust within about 8 s from flight idle. Spool-up is strongly nonlinear: slow at low N1 and fast above about 60–70% N1. FADEC "approach idle" (higher idle with slats extended) exists specifically to shorten go-around spool-up.

### Cited Findings
- **[OFFICIAL]** 14 CFR 25.119 (landing climb, all engines): "the steady gradient of climb may not be less than 3.2 percent, with the engines at the power or thrust that is available 8 seconds after initiation of movement of the power or thrust controls from the minimum flight idle to the go-around power or thrust setting." — [eCFR 14 CFR 25.119](https://www.ecfr.gov/current/title-14/chapter-I/subchapter-C/part-25/subpart-B/subject-group-ECFR14f0e2fcc647a42/section-25.119) (also [FAA AC 25-7](https://www.faa.gov/documentLibrary/media/Advisory_Circular/25-7_CHG1.pdf))
- **[SECONDARY]** CFM56-5 FADEC idle modes:
  - **Modulated (minimum) idle:** used on the ground and in flight with slats retracted.
  - **Approach idle:** "a higher idle setting which provides more rapid acceleration in the event of a go-around… used in flight when the slats are extended".
  - **Reverse idle.**

  The idle N1 limit is computed from flight/ground status and configuration and acts as a lower limit on the lever-demanded N1. — [Smartcockpit A320 powerplant](https://smartcockpit.com/?p=5977); [Brainscape powerplant flashcards](https://brainscape.com/flashcards/powerplant-7413154/packs/12120541)
- **[SECONDARY, low confidence]** One forum (the Kerbal "Advanced Jet Engine" mod thread) quotes CFM56-5 spool times of about 4 s from 29% to 67% N1 and about 1 s from 67% to 83% N1. — [KSP forum](https://forum.kerbalspaceprogram.com/topic/63547-105-advanced-jet-engine-v261-feb-1/page/64)
- **[SIM]** FBW A32NX N1/N2 values:
  - Low idle N1 19.6% / N2 68.2%, max N1 101%.
  - The commanded-N2 tables put idle at 68.2% N2 (M0) and 63.3% N2 at M0.9.
  - The `n2_to_n1_table` maps N2 68.2% → N1 ≈ 19.6%.
  - The MSFS spool tuning parameter `n1_normal_tc = 0.5` is a dimensionless factor, not seconds.

  Source: [FBW engines.cfg](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/base/flybywire-aircraft-a320-neo/SimObjects/AirPlanes/FlyByWire_A320_NEO/engines.cfg)
- **[SIM]** Per the FBW thrust table, static thrust rises steeply with N1. At M0: 50% N1 ≈ 0.45, 70% ≈ 0.73, 85% ≈ 1.03, 100% ≈ 1.36 of rated static thrust (MSFS corrected-N1 scale). — [FBW engines.cfg](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/base/flybywire-aircraft-a320-neo/SimObjects/AirPlanes/FlyByWire_A320_NEO/engines.cfg)

### Inferences
- Suggested game model:
  - Simulate an "N1" or normalized thrust state `x ∈ [x_idle, 1]`.
  - Drive it with a first-order lag whose time constant depends on N1: τ ≈ 2.5–3 s below about 50% N1, about 1–1.5 s above about 70% N1.
  - Alternatively use a rate limit, e.g. dN1/dt ≈ 8–10 %/s at low N1 rising to about 15–20 %/s at high N1. This is consistent with the forum's 29→67% in 4 s (≈9.5 %/s) and 67→83% in 1 s (≈16 %/s).
  - Tuning target: flight idle → ≥90–95% of go-around thrust in ≤8 s (the 25.119 bound). From approach idle (slats out), aim for about 5–6 s.
- Map N1 to thrust nonlinearly (thrust ∝ roughly N1² to N1³ in the upper range, per the FBW table) rather than linearly. Most of the thrust arrives in the last third of the spool-up. That creates the realistic "nothing happens, then it surges" feel.
- Spool-down is generally faster than spool-up for turbofans. A τ of about 1.5–2.5 s is a plausible placeholder, but it is unsourced.
- Treat N1 values for a game as estimates only: idle about 19–22% (FBW LEAP 19.6%; JSBSim generic 30%). No sourced CFM56-5B values were found for CLB or TOGA N1.

### Gaps
- No primary CFM or Airbus document giving actual measured CFM56-5B or LEAP-1A acceleration times (idle→TOGA, approach idle→TOGA) or deceleration times was accessible.
- No sourced N1 values were found for the CFM56-5B at approach idle, CLB, MCT or TOGA. These depend on temperature and altitude; FADEC computes N1 targets per rating.

## 3. Thrust lever detents and what they command (A/THR on vs off)

### Takeaway
The A320 quadrant has stops at IDLE, TOGA and MAX REV, and detents at CL, FLX/MCT, and REV IDLE. Thrust lever angles (TLA) are about 0° IDLE, 25° CL, 35° FLX/MCT and 45° TOGA, with max reverse at about −20°. With A/THR active, the levers sit in the CL detent and A/THR modulates thrust between idle and the CLB limit. The FADEC never lets thrust exceed the rating corresponding to the lever position.

### Cited Findings
- **[SECONDARY]** CL, MCT and TOGA detents sit at about 25°, 35° and 45° from idle. The quadrant has 2 detents and 3 stops: TOGA stop, MCT/FLX detent, CL detent, IDLE stop, and max reverse stop. Full reverse is at about −20 (TLA). — [MSFS forum: realistic A320 detents](https://forums.flightsimulator.com/t/mod-realistic-a320-detents-for-the-thrustmaster-tca-quadrant/377566); [Brainscape powerplant](https://brainscape.com/flashcards/powerplant-7706335/packs/12703196); [FBW A380X throttle docs (same Airbus philosophy)](https://docs.flybywiresim.com/pilots-corner/a380x/a380x-briefing/flight-deck/pedestal/throttle/)
- **[SECONDARY]** A/THR is active when the levers are between the IDLE stop and the CL detent. With the levers in CL, the system can command anything from idle up to the climb limit. The FADEC prevents thrust from exceeding the limit for the lever position in both manual and automatic modes. Lever positions TOGA, FLEX/MCT, CLIMB, IDLE, REV IDLE and MAX REVERSE set the FADEC's maximum thrust limits. — [Smartcockpit A320 A/THR](https://smartcockpit.com/?p=5805); [FAA SAFO 07007](https://www.faa.gov/sites/faa.gov/files/other_visit/aviation_industry/airline_operators/airline_safety/SAFO07007.pdf)

### Inferences
- The following game mapping matches the sourced facts plus standard A320 practice. The items not confirmed in fetched text are marked.
  - **IDLE (TLA 0°):** idle thrust (modulated or approach idle per slats).
  - **IDLE→CL (0–25°), A/THR OFF:** manual thrust proportional to TLA, up to the CLB rating.
  - **IDLE→CL, A/THR ON (two engines):** A/THR is active and the lever position is the upper limit of A/THR authority. Normal operation is levers in CL.
  - **CL (25°):** max climb thrust in manual; A/THR full authority (idle…CLB).
  - **CL→MCT (25–35°):** manual thrust. Not confirmed in fetched text: A/THR armed but not active ("MAN THR").
  - **FLX/MCT (35°):** FLEX takeoff thrust if a FLEX temperature is entered (on the ground), otherwise MCT.
  - **TOGA (45°):** max takeoff/go-around thrust. Also engages go-around/takeoff modes.
  - **Reverse (below 0°, to about −20°):** reverse idle → max reverse, ground only.
  - Not confirmed in fetched text: alpha-floor commands TOGA regardless of lever position.
- For a game, a simple and realistic scheme is `thrust_cmd = A/THR ? clamp(athr_demand, idle, rating(TLA)) : rating_interp(TLA)`, feeding the spool model of §2.

### Gaps
- Not verified from an Airbus FCOM page: exact A/THR behaviour between CL and MCT (armed vs active), THR LK and alpha-floor logic, and the single-engine case (A/THR active up to MCT).

## 4. Mass and geometry

### Takeoff
Use: MTOW 78,000 kg (ceo; neo 79,000), wing reference area 122.6 m², span 34.10 m without wingtip devices (35.80 m with sharklets), MAC 4.29 m, aspect ratio ≈9.4 (≈10.3 with sharklets on OpenAP's 124 m² basis), and 25° sweep. Typical operating masses run from about 55–65 t at landing to about 65–77 t at takeoff.

### Cited Findings
- **[ACADEMIC / textbook data]** A320: wing area 122.6 m², span 34.10 m, MAC 4.29 m, aspect ratio 9.39. — [Jenkinson et al., *Civil Jet Aircraft Design*, Data A (Elsevier)](https://booksite.elsevier.com/9780340741528/appendices/data%2Da/table-1/table.htm)
- **[ACADEMIC]** OpenAP figures:

  | Item | A320 | A320neo |
  |---|---|---|
  | MTOW | 78,000 kg | 79,000 kg |
  | MLW | 66,000 kg | 66,000 kg |
  | OEW | 42,600 kg | 44,300 kg |
  | mfc | 24,210 | 29,700 |
  | Wing area | 124 m² | |
  | Span | 35.8 m | |
  | MAC | 4.1935 m | 4.29 m |
  | Sweep | 25° | |
  | Fuselage length | 37.57 m | |
  | Cruise | 11,000 m, M0.78 | |
  | Ceiling | 12,500 m | |
  | Default engine | CFM56-5B4 (A320-214) | PW1127G default; LEAP-1A26 on -251N |

  Source: [OpenAP a320.yml](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/data/aircraft/a320.yml); [OpenAP a20n.yml](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/data/aircraft/a20n.yml)
- **[SIM]** FBW A32NX (neo):
  - max gross weight 174,165 lb (79.0 t), empty 93,697 lb (42.5 t)
  - wing area 1,317.47 ft² (122.4 m²), span 117.454 ft (35.80 m), sweep 25°
  - Inertias (slug·ft², empty): Ixx (pitch, in MSFS naming) 2,453,714; roll 989,005; yaw 3,166,138

  Source: [FBW flight_model.cfg](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/base/flybywire-aircraft-a320-neo/SimObjects/AirPlanes/FlyByWire_A320_NEO/flight_model.cfg)
- **[SIM]** JSBSim A320: wing area 1,317 ft², span 111.3 ft (33.9 m), chord 14.1 ft (4.30 m), horizontal tail 333.6 ft², empty weight 111,000 lb. — [JSBSim A320.xml](https://github.com/JSBSim-Team/jsbsim/blob/master/aircraft/A320/A320.xml)

### Inferences
- OpenAP's "mfc 24,210" is most likely the A320's standard fuel capacity in litres (≈19,000 kg of Jet A at 0.785 kg/L) rather than kg. Treat it with caution.
- If a game uses S = 122.6 m² with OpenAP's drag polar (fitted on S = 124 m²), multiply CD0 and k by 124/122.6 ≈ 1.011. The difference is negligible.
- JSBSim's 111,000 lb (50.3 t) empty weight is well above the real OEW of about 42–43 t. Don't use it.

### Gaps
- No official Airbus ACAP or TCDS weight-variant table was accessible. MLW and MZFW vary by weight variant: OpenAP says 66 t, but some variants use 64.5 t. This was not confirmed here.
- No sourced "typical" airline landing or takeoff weights. The 55–65 t landing and 65–77 t takeoff ranges are my estimates.

## 5. Aerodynamics for a point-mass model

### Takeaway
A sound clean drag polar is CD = 0.018 + 0.039·CL² (OpenAP, S = 124 m², e ≈ 0.80). This gives (L/D)max ≈ 18.9 at CL ≈ 0.68, and L/D ≈ 18 in cruise at M0.78 (CL ≈ 0.5). Other model values:
- Lift slope: about 5.3/rad (≈0.093/°), with CL0 ≈ 0.25 clean.
- 1g CLmax: about 1.3–1.4 clean, about 2.8–3.0 in CONF FULL.
- Gear: ΔCD ≈ 0.017 (OpenAP) to 0.04 (JSBSim).
- Speedbrakes: ΔCD ≈ 0.04–0.06 at full deflection (sim values).

### Cited Findings
- **[ACADEMIC]** OpenAP A320 drag polar: clean `cd0 = 0.018, k = 0.039, e = 0.799`; gear ΔCD = 0.017; flaps single-slotted, cf/c = 0.176, Sf/S = 0.170, λf = 0.9. A320neo: `cd0 = 0.017, k = 0.038, e = 0.807`. — [OpenAP dragpolar a320.yml](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/data/dragpolar/a320.yml); [a20n.yml](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/data/dragpolar/a20n.yml)
- **[ACADEMIC]** Nita & Scholz (HAW Hamburg) give a method for estimating the Oswald factor (deviation <4%) with corrections for fuselage, zero-lift drag and Mach. Scholz's course material recommends e = 0.7 for takeoff/landing and e = 0.85 for cruise as standard values. — [Nita & Scholz, DLRK 2012](https://www.fzt.haw-hamburg.de/pers/Scholz/OPerA/OPerA_PRE_DLRK_12-09-10_MethodOnly.pdf); [HAW repository](https://reposit.haw-hamburg.de/handle/20.500.12738/1750); [HAW exam/course material](https://www.fzt.haw-hamburg.de/pers/Scholz/klausurFE/klausurFPRWS11-12.pdf)
- **[SIM]** FBW A32NX (MSFS-scaled):
  - Coefficients: `oswald_efficiency_factor = 0.70`, `drag_coef_zero_lift = 0.01865`, `drag_coef_flaps = 0.1316`, `drag_coef_gear = 0.0372`, `drag_coef_spoilers = 0.05775`, `lift_coef_flaps = 1.867`, `induced_drag_scalar = 1.715`.
  - Mach drag rise ΔCD0: +0.0008 at M0.75, +0.0015 at M0.80, +0.010 at M0.85, +0.15 at M0.90.
  - Clean `lift_coef_aoa_table` (α rad : CL): 0 : 0.138, 0.139 : 1.32, 0.20 : 1.48, 0.26 : 1.76, 0.29 : 1.75, 0.32 : 1.60. The CL peak is near 15–17°.
  - `full_flaps_stall_speed = 115 KTAS`, `flaps_up_stall_speed = 171 KTAS`.

  Source: [FBW flight_model.cfg](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/base/flybywire-aircraft-a320-neo/SimObjects/AirPlanes/FlyByWire_A320_NEO/flight_model.cfg)
- **[SIM]** FBW slat/flap angles per configuration (slats/flaps °): CONF 1 = 18/0, 1+F = 18/10, 2 = 22/15, 3 = 22/20, FULL = 27/40. VFE by position: CONF 1 230 kt, 1+F 215 kt, 2 200 kt, 3 185 kt, FULL 177 kt. — [FBW flight_model.cfg](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/base/flybywire-aircraft-a320-neo/SimObjects/AirPlanes/FlyByWire_A320_NEO/flight_model.cfg)
- **[SIM]** JSBSim A320 coefficients:
  - CDo = 0.016, CDgear = 0.04 (× gear position), CDspeedbrake = 0.04 (× speedbrake position).
  - CL(α) clean: 0.25 at α = 0, 0.73 at 5.2°, 1.02 at 8.0°, 1.25 at 12.0°, 1.35 at 13.75°.
  - With 40° flaps: 0.75 at α = 0, about 1.93 at 13.75°.
  - Induced/alpha drag table: 0.0052 at α = 0 clean, 0.0399 at α = 0 with flaps 40.

  Source: [JSBSim A320.xml](https://github.com/JSBSim-Team/jsbsim/blob/master/aircraft/A320/A320.xml)
- **[SECONDARY, unreliable]** A homework-help site states an A320 "CLmax of 1.8". This conflicts with the about 2.8–3.0 implied by real approach speeds and by FBW's stall speeds (see Inferences). — [study.com problem](https://homework.study.com/explanation/an-airbus-a320-200-is-flying-at-cruise-speed-in-steady-level-flight-its-maximum-cruise-speed-is-828-km-h-and-its-mass-is-78-000-kg-the-lift-is-produced-by-both-wing-and-tail-as-shown-in-the-figure-below-consider-any-other-force-on-the-airplane-to-be-a.html)

### Inferences
- **[COMPUTED]** From the OpenAP polar:
  - (L/D)max = 1/(2·sqrt(CD0·k)) = 18.9 at CL* = sqrt(CD0/k) = 0.68.
  - Minimum-drag speed V_md ≈ 189 / 208 / 224 / 237 KEAS at 50 / 60 / 70 / 78 t. This closely matches the A320's "green dot" (best L/D) speed range.
  - Cruise at M0.78 FL350 and 65 t: CL ≈ 0.51, drag ≈ 35 kN total, L/D ≈ 18.1.
- **[COMPUTED]** k = 1/(π·e·AR): with AR 9.39 (no sharklets) and e = 0.80, k ≈ 0.042. With AR ≈ 10.3 on OpenAP's basis, k ≈ 0.0385 (matches OpenAP's 0.039). For flaps-down configurations, use e ≈ 0.7 (Scholz/FBW).
- **[COMPUTED]** CLmax(1g) implied by speeds:
  - FBW's 115 KTAS (FULL) and 171 KTAS (clean) stall speeds, assuming they refer to about 79 t, give CL ≈ 2.95 and 1.33.
  - A typical real VS1g (CONF FULL) of about 104–107 kt at 62–66 t gives CL ≈ 2.8–2.9.
  - Suggested 1g CLmax for the game: clean 1.35–1.45; CONF 1 ≈ 1.9–2.0; 1+F ≈ 2.1–2.2; CONF 2 ≈ 2.3; CONF 3 ≈ 2.5–2.6; FULL ≈ 2.9–3.0. Only the clean and FULL endpoints are anchored by data; the intermediate values are interpolated estimates.
- **[COMPUTED, OpenAP non-clean model at 65 t, 2,000 ft]**

  | Speed | Configuration | Drag | L/D |
  |---|---|---|---|
  | 220 kt | clean | 33.8 kN | 18.9 |
  | 180 kt | flap 15° | 35.5 kN | 17.9 |
  | 160 kt | flap 20° | 39.0 kN | 16.3 |
  | 150 kt | flap 20° + gear | 49.6 kN | 12.9 |
  | 140 kt | flap 40° + gear | 51.7 kN | 12.3 |

  The gear adds about 10–11 kN at 150 kt. OpenAP's landing-configuration L/D (~12) may be optimistic; see Gaps.
- **[COMPUTED]** Speedbrake estimate: ΔCD = 0.02–0.04 at 250 KIAS / FL100 (q·S ≈ 1.24 MN per unit CD) adds about 25–50 kN of drag. That is +0.75–1.5 kt/s of deceleration at 65 t.
- Lift slope: about 5.3/rad (JSBSim) is physically reasonable for AR ≈ 9.4 and 25° sweep. FBW's MSFS table implies about 8.5/rad, but that value is coupled to MSFS's internal scalars and should not be copied directly.

### Gaps
- No primary Airbus data on CLmax per configuration, CL-alpha slope, or drag increments for flaps, gear or speedbrakes was available. BADA 3 coefficient files (CD0/CD2 per configuration for the A320) are licence-restricted, and EUROCONTROL pages were blocked.
- Landing-configuration L/D varies widely across sources: OpenAP about 12, while MSFS raw coefficients would imply much lower. No real approach N1/thrust figure was found to calibrate it. Calibrate in-game so that CONF FULL + gear at Vapp needs moderate thrust (well above idle) to hold a 3° path; see §7.
- The FBW FULL flap angle of 40° could not be cross-checked against an Airbus source (some references give 35° for the A320).

## 6. Characteristic speeds

### Takeaway
- **Limits:** VMO 350 kt, MMO 0.82. VFE: 230 / 215 / 200 / 185 / 177 kt for CONF 1 / 1+F / 2 / 3 / FULL.
- **Reference speeds** derive from 1g stall speed: VLS = 1.23·VS1g (A320 family: k between 1.23 and 1.28), S = 1.21–1.23·VS1g clean, and Vapp = VLS + wind correction (5–15 kt).
- **Typical values:** green dot ≈ 190–235 kt depending on weight, VLS FULL ≈ 125–135 kt and Vapp ≈ 130–140 kt at normal landing weights, V1/VR/V2 ≈ 125–150 / 130–155 / 135–160 kt.

### Cited Findings
- **[OFFICIAL via academic dataset]** VMO 350 kt, MMO 0.82 (A320 and A320neo). — [OpenAP a320.yml](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/data/aircraft/a320.yml); FBW `max_mach = 0.82` — [FBW flight_model.cfg](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/base/flybywire-aircraft-a320-neo/SimObjects/AirPlanes/FlyByWire_A320_NEO/flight_model.cfg)
- **[SIM, matching published placards]** VFE: CONF 1 230 kt, 1+F 215 kt, 2 200 kt, 3 185 kt, FULL 177 kt. — [FBW flight_model.cfg](https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/base/flybywire-aircraft-a320-neo/SimObjects/AirPlanes/FlyByWire_A320_NEO/flight_model.cfg)
- **[MANUFACTURER, via search snippet]** These come from Airbus "Getting to Grips with Aircraft Performance":
  - All operating speeds are referenced to VS1g, which is demonstrated in flight test. A320-family alpha protection cannot be overridden.
  - S/F speeds are VS1g of the relevant configuration multiplied by type-specific factors, e.g. S = k·VS1g clean with 1.21 ≤ k ≤ 1.23.
  - VLS = 1.23·VS1g; for the A320 family, 1.23 ≤ k ≤ 1.28.
  - Vapp = VLS + max(5 kt, min(15 kt, ⅓ headwind component)).

  Source: [Airbus *Getting to Grips with Aircraft Performance* (Skybrary copy)](https://skybrary.aero/sites/default/files/bookshelf/4071.pdf); [Airbus Safety First: control your speed in cruise](https://safetyfirst.airbus.com/control-your-speed-in-cruise/amp)
- **[SECONDARY]** Typical A320 V1 125–150 kt, VR 130–155 kt, V2 135–160 kt; CONF 1+F is a common takeoff configuration. — [FlyAway Simulation](https://flyawaysimulation.com/ask/answers/airbus-a320-take-off-speeds-v1-vr-v2/)
- **[SECONDARY]** Two claims from FlyAway Simulation:
  - "For an aircraft on CONF FULL with a GW of 70 tonnes, the VLS speed is 140 kts (QRH example)."
  - "135–140 KIAS is common" at normal landing weights.

  Source: [FlyAway Simulation landing speed](https://flyawaysimulation.com/ask/answers/airbus-a320-landing-speed-simulator/)
- **[ACADEMIC, ADS-B-derived]** OpenAP WRAP A320 statistics (mean, with range):

  | Quantity | Mean | Range |
  |---|---|---|
  | Liftoff speed | 85.3 m/s (≈166 kt) | 74.5–96 m/s |
  | Final-approach mean airspeed | 72 m/s (≈140 kt) | 67–77 m/s |
  | Touchdown speed | 69.4 m/s (≈135 kt) | 62.7–76 m/s |

  Source: [OpenAP WRAP a320.txt](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/data/wrap/a320.txt)

### Inferences
- **[COMPUTED]** Stall speeds (VS1g, KEAS) from CLmax clean 1.40 / 1+F 2.1 / CONF 2 2.3 / CONF 3 2.55 / FULL 2.95, with S = 122.6 m²:

  | Mass | Clean | 1+F | CONF 2 | CONF 3 | FULL | VLS FULL (1.23×) |
  |---|---|---|---|---|---|---|
  | 50 t | 133 | 108 | 104 | 98 | 91 | 112 |
  | 60 t | 145 | 119 | 113 | 108 | 100 | 123 |
  | 64.5 t | 151 | 123 | 118 | 112 | 104 | 128 |
  | 70 t | 157 | 128 | 123 | 116 | 108 | 133 |
  | 78 t | 166 | 135 | 129 | 123 | 114 | 140 |

  Scaling: speeds ∝ sqrt(mass).
- The secondary "VLS 140 kt at 70 t" figure would imply CLmax(FULL) ≈ 2.67 rather than 2.95. The true value probably lies between, so a game CLmax(FULL) of about 2.8 is a reasonable compromise that reproduces Vapp ≈ 135–140 kt at 62–66 t.
- Green dot ≈ V_md from the polar (§5): about 190 / 208 / 224 / 237 kt at 50 / 60 / 70 / 78 t. The widely quoted pilot rule "green dot ≈ 2 × weight (t) + 85 kt" gives 205 kt at 60 t, consistent with this.
- Clean VLS ≈ 1.23 × 145 ≈ 178 kt at 60 t, which sits below green dot as expected.

### Gaps
- No FCOM/QRH VS1g or VLS tables (weight × configuration) were accessible.
- The "2W+85" green-dot rule was not found in a primary source.
- No sourced F-speed factor for CONF 2/3, and no exact V1/VR/V2 for a specific weight and runway.

## 7. Performance: climb, cruise, descent, deceleration, acceleration

### Takeaway
Real ADS-B statistics for the A320 (OpenAP WRAP) are below, together with physics checks from the OpenAP polar and thrust model.

| Phase | Typical value |
|---|---|
| Takeoff acceleration | ≈1.9 m/s² (3.7 kt/s) |
| Initial climb | ≈2,500 fpm (at ≈160 kt TAS) |
| Climb below CAS phase | ≈2,000 fpm |
| Constant-CAS climb (≈295 kt) | ≈1,650 fpm |
| Constant-Mach climb (M0.78) | ≈1,050 fpm |
| Initial / mean cruise | FL355 / FL358 at M0.78 |
| Descent at M0.77 | ≈1,130 fpm |
| Descent at constant CAS (≈280 kt) | ≈2,000 fpm |
| Final approach | ≈700 fpm on a 3.06° path |
| Idle deceleration, level, clean | ≈1.0–1.2 kt/s |
| Idle deceleration, level, gear/flaps | ≈1.5 kt/s |
| Idle glide | ≈3.0–3.6° (which is the "3:1 rule") |

### Cited Findings
- **[ACADEMIC, ADS-B-derived]** OpenAP WRAP A320 means (units: m/s, km, m/s²); conversions added:

  | Phase | Quantity | Value |
  |---|---|---|
  | Takeoff | Mean acceleration | 1.93 m/s² (1.5–2.37) |
  | Takeoff | Distance | 1.65 km |
  | Initial climb | Mean vertical rate | 12.59 m/s (≈2,480 fpm) at 83 m/s (≈161 kt) |
  | Climb | Pre-constant-CAS rate | 10.25 m/s (≈2,020 fpm) |
  | Climb | Constant CAS | 151 m/s (≈294 kt), from 3.7 km |
  | Climb | Constant-CAS rate | 8.43 m/s (≈1,660 fpm) |
  | Climb | Constant-Mach crossover | M0.78 at 8.8 km (≈28,900 ft) |
  | Climb | Constant-Mach rate | 5.28 m/s (≈1,040 fpm) |
  | Climb | Climb range | 257 km |
  | Cruise | Mean Mach (max) | 0.78 (0.80) |
  | Cruise | Initial altitude | 10.82 km (≈35,500 ft) |
  | Cruise | Mean altitude | 10.92 km (≈35,800 ft) |
  | Cruise | Max altitude | 11.06 km (≈36,300 ft) |
  | Descent | Mach / CAS | M0.77 / 144 m/s (≈280 kt) |
  | Descent | Mach→CAS crossover | 9.6 km |
  | Descent | Rate, constant Mach | 5.76 m/s (≈1,130 fpm) |
  | Descent | Rate, constant CAS | 10.03 m/s (≈1,975 fpm; range 5.35–14.68 m/s = 1,050–2,890 fpm) |
  | Descent | Rate, after CAS segment | 6.08 m/s (≈1,200 fpm) |
  | Descent | Range | 234 km |
  | Final approach | Airspeed | 72 m/s (≈140 kt) |
  | Final approach | Vertical rate | −3.55 m/s (≈700 fpm) |
  | Final approach | Path angle | 3.06° |
  | Landing | Mean braking deceleration | −1.22 m/s² |

  Source: [OpenAP WRAP a320.txt](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/data/wrap/a320.txt)
- **[SECONDARY]** At idle in level flight, decelerating from 250 kt to Vapp (≈135 kt) with successive configuration changes takes about 6 NM. A related rule: level off about 3 NM before a fix to slow from 250 kt to green dot. — [MSFS forum: A32NX descent rules of thumb](https://forums.flightsimulator.com/t/plan-your-descent-with-a32nx-rules-of-thumbs/367090) (snippet; origin claimed to be an A320 training document)
- **[OFFICIAL]** In landing configuration with go-around thrust, the all-engine climb gradient must be ≥3.2%. — [eCFR 25.119](https://www.ecfr.gov/current/title-14/chapter-I/subchapter-C/part-25/subpart-B/subject-group-ECFR14f0e2fcc647a42/section-25.119)

### Inferences
- **[COMPUTED, OpenAP polar, idle net thrust ≈ 0, 65 t]**

  | Condition | Idle glide angle | Rate of descent | Level-flight deceleration |
  |---|---|---|---|
  | FL350 / M0.78 | 3.2° | ≈2,500 fpm | ≈1.05 kt/s |
  | FL200 / 300 KIAS | 3.6° | ≈2,550 fpm | ≈1.2 kt/s |
  | FL100 / 250 KIAS | 3.15° | ≈1,600 fpm | ≈1.05 kt/s |
  | 3,000 ft / 210 KIAS | 3.0° | ≈1,180 fpm | ≈1.0 kt/s |

  The "3:1 rule" (3 NM per 1,000 ft) is a 3.1° path, which corresponds to L/D ≈ 18.
- **[COMPUTED]** Check of the secondary "6 NM" claim: slowing 250 → 135 kt over 6 NM at about 190 kt average groundspeed takes about 115 s, i.e. about 1.0 kt/s. This is consistent with the computed clean-idle deceleration.
- **[COMPUTED]** Speedbrakes add an estimated 0.75–1.5 kt/s, for about 1.8–2.5 kt/s total in level flight at 250 kt. Gear plus CONF 3/FULL gives about 1.5–1.6 kt/s at idle.
- **[COMPUTED]** Max climb thrust (§1) minus drag gives steady climb rates at 65 t:
  - About 2,900 fpm at sea level / 250 kt (WRAP initial-climb mean is 2,480 fpm).
  - About 1,200 fpm at FL280 / M0.78 (WRAP constant-Mach mean is 1,040 fpm).
  - About 800 fpm at FL350 / M0.78.

  A game tuned correctly should reproduce this declining profile.
- **[COMPUTED]** 3° glideslope rate of descent = GS·tan3°: 120 kt → 640 fpm; 130 → 690; 140 → 745; 150 → 795. The pilot rule "5 × groundspeed" gives slightly lower values (600 / 650 / 700 / 750 fpm). WRAP's measured mean is 700 fpm.
- **[COMPUTED]** Holding a 3° path at idle:
  - Clean, the aircraft is nearly in equilibrium (glide angle ≈3°), so it cannot slow down and go down at the same time.
  - In CONF FULL + gear (OpenAP L/D ≈ 12), it still decelerates only about 0.55 kt/s at idle on a 3° path.
  - Holding speed needs about 18–20 kN total thrust (OpenAP), i.e. well above idle.
- Acceleration on the runway: about 1.9 m/s² (0.2 g) on average (WRAP). The OpenAP check is about 236 kN static TOGA falling to 173 kN at 200 kt, at 70 t with about 10% lost to drag/friction, giving 2.2–3.2 m/s² before drag. This is consistent once rolling friction, drag and FLEX/derated thrust are included.

### Gaps
- No primary Airbus FCOM/FCTM figures were found for: deceleration rate (kt/s) in level flight with and without speedbrakes; idle descent rate at 250/300 kt; or speedbrake ΔCD in flight. The values above are computed or secondary.
- WRAP values are statistical means from ADS-B (Europe). They mix managed descents (not always idle), ATC constraints and wind-derived airspeed estimates.
- The CS/FAR 25.121 approach-climb gradient (one engine inoperative) was not retrieved.

## 8. Energy behaviour: pitching up without adding thrust

### Takeaway
Along the flight path, `dV/dt = (T − D)/m − g·sin γ`. Starting from trimmed level flight (T = D), each degree of climb angle costs g·sin(1°) = 0.171 m/s² ≈ **0.33 kt/s**, and 3° costs about 1 kt/s. Equivalently, every 10 kt of airspeed traded buys about 120 ft at 140 kt TAS, about 220 ft at 250 kt TAS, and about 400 ft at 450 kt TAS. Speed decay also accelerates when pitching up at low speed, because induced drag rises as CL increases.

### Cited Findings
- **[ACADEMIC / textbook relation, as implemented in OpenAP's point-mass usage]** The along-path equation of motion behind the OpenAP Bartel–Young thrust and drag-polar usage is `m·dV/dt = T − D − m·g·sin γ`. For climb, OpenAP's thrust model takes rate of climb as an explicit input. — [OpenAP thrust.py](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/thrust.py); [OpenAP dragpolar a320.yml](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/data/dragpolar/a320.yml)
- **[OFFICIAL, indirect]** The 25.119 requirement shows that even at go-around thrust in the dirtiest configuration the certified margin is only a 3.2% gradient (≈1.8°). Excess thrust in landing configuration is small. — [eCFR 25.119](https://www.ecfr.gov/current/title-14/chapter-I/subchapter-C/part-25/subpart-B/subject-group-ECFR14f0e2fcc647a42/section-25.119)

### Inferences
- **[COMPUTED]** g·sin γ per flight-path angle:

  | γ | g·sin γ | kt/s |
  |---|---|---|
  | 1° | 0.171 m/s² | 0.33 |
  | 2° | 0.342 m/s² | 0.67 |
  | 3° | 0.513 m/s² | 1.00 |
  | 5° | 0.855 m/s² | 1.66 |
  | 10° | 1.703 m/s² | 3.31 |

- Worked example 1 (cruise trade): an A320 trimmed at 250 KIAS / FL100 (TAS ≈ 289 kt) pitches up into a 1,000 fpm climb with no thrust change. γ = asin(5.08 m/s / 148.7 m/s) ≈ 1.96°, so speed decays at about 0.65 kt/s, plus a little more from the higher induced drag. After 30 s, about 20 kt is lost and about 500 ft gained. Energy check: 20 kt at about 289 kt TAS is worth about 510 ft.
- Worked example 2 (cruise altitude): at FL350 / M0.78 / 65 t, max climb thrust exceeds drag by only about 11 kN, i.e. (T − D)/(m·g) ≈ 0.017, worth about 1.0° of sustainable climb angle (≈800 fpm at 450 kt TAS). Any steeper climb bleeds speed at about 0.33 kt/s per extra degree, which is why airliners cannot zoom-climb at altitude.
- Worked example 3 (approach): at idle in CONF FULL + gear on a 3° path, (D/m − g·sin3°) gives about +0.55 kt/s of deceleration (OpenAP numbers). Shallowing to level flight raises it to about 1.5 kt/s. Flying 1° above path at idle costs about an extra 0.33 kt/s.
- Specific excess power, `Ps = (T − D)·V/(m·g)`, is the quantity to validate in-game. Target values at 65 t: about 15 m/s (≈2,900 fpm) at sea level / 250 kt at CLB; about 6 m/s at FL280; about 4 m/s (≈800 fpm) at FL350.

### Gaps
- No primary flight-test data (e.g., Airbus energy-management FCTM pages) was retrieved to validate these textbook numbers against measured A320 speed decay. The relations themselves are standard point-mass physics and need no A320-specific source.
