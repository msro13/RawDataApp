# Real-world A350-900 (Trent XWB-84) engine/thrust behaviour, aerodynamics and flight performance numbers for tuning a point-mass flight model

Scope: A350-900 with Rolls-Royce Trent XWB-84 engines. Generic physics, OpenAP/Bartel-Young method details and the A320 baseline are in `real_a320_engines_performance.md` and are not repeated. This file gives A350-specific values and compares them with the game's constants in `components/flightgame/physics/state.ts`, which were checked directly:
- S = 443 m², CLmax = 1.4 (clean), CD0 = 0.020, k = 0.043
- TmaxSL = 750,000 N, thrust lag tauThrust = 2.0 s
- vmoKt = 340, initMass = 220,000 kg

Reliability tags:
- **[OFFICIAL]**: type certificate, regulation or manufacturer figure. "(snippet)" means it was read only as a search-engine result snippet.
- **[FCOM-REPO]**: the repo's own A350 FCOM extract (`assets/fcom/summary.txt`, mostly DSC-27 flight controls). It was read in full.
- **[DATABANK]**: ICAO Aircraft Engine Emissions Databank values, as redistributed in OpenAP's `engines.csv`.
- **[ACADEMIC]**: OpenAP (TU Delft), with data files and code downloaded and read directly; or a textbook/DATCOM method.
- **[SECONDARY]**: pilot flashcards, aggregator sites, sim/game wikis, news.
- **[COMPUTED]**: my own calculation. It used OpenAP 2.6.2 (installed locally), its ISA atmosphere, and the A359 data files, with scripts run in this session.

Access caveat: the egress proxy blocked direct fetches of EASA, JCAB (asims.cab.mlit.go.jp), Airbus, Skybrary/EUROCONTROL, Wikipedia, PPRuNe, Brainscape, SimpleFlying, HAW Hamburg and ICAS. Those facts come from search snippets only and are marked "(snippet)". OpenAP files came from raw.githubusercontent.com and the installed package, and were read in full. No public BADA A359 coefficient file was found; BADA OPF files are licence-restricted.

## 1. Engine thrust: rating, idle, and lapse with altitude and Mach

### Takeaway
The Trent XWB-84 is certified at **374.5 kN (84,200 lbf) take-off thrust** and **317.6 kN (71,400 lbf) maximum continuous thrust** per engine. Two engines give ≈749 kN, so the game's 750 kN static total is correct. The ICAO databank lists 379 kN per engine (758 kN total).

The game's lapse law `T = lever·750 kN·σ` is far too strong away from the static, sea-level point:
- **TOGA** drops ≈23% by 150 kt and ≈34% by 250 kt at sea level, from Mach/ram lapse that the game ignores.
- **Max climb thrust** at FL350 / M0.85 is only ≈159 kN total, ≈21% of static. The game gives 232 kN there (+46%), and ≈2× too much at FL100 / 300 kt.

Recommended fits, total thrust, T0 = 750–758 kN:
- **TOGA:** `T_TOGA ≈ T0·(1 − 0.00182·V_kt + 1.8e-6·V_kt²)` at low altitude.
- **CL detent (max climb):** `T_CLB ≈ 0.445·T0·σ^0.66` on a 300 kt / M0.85 schedule.
- **Idle:** ≈0 net in flight; ≈5–7% of T0 static on the ground.

### Cited Findings
- **[OFFICIAL] (snippet)** The JCAB Type Approval Data Sheet for the Trent XWB series (Japanese equivalent of EASA TCDS E.111) gives the Trent XWB-84 at "Take-Off Thrust (net): 374.5 kN (84,200 lbf)" and "Maximum Continuous Thrust (net): 317.6 kN (71,400 lbf)". The take-off rating is time-limited to 5 min. — [JCAB TADS Trent XWB Series R3](https://asims.cab.mlit.go.jp/fsdb/a_katashiki.nsf/8344a61f244404e6492574eb003898d6/8a43dc965d967c78492583c9002549f8/%24FILE/12685550.pdf/TADS_Trent%20XWB%20Series_R3.pdf)
- **[SECONDARY] (snippet)** Wikipedia gives the Trent XWB-84 as 84,000 lbf (370 kN) for the A350-900 and the XWB-97 as 97,000 lbf (430 kN) for the A350-1000. It quotes cruise TSFC of 0.478 lb/(lbf·h) = 13.5 g/(kN·s). — [Wikipedia: Rolls-Royce Trent XWB](https://en.wikipedia.org/wiki/Rolls-Royce_Trent_XWB)
- **[DATABANK]** OpenAP `engines.csv`, ICAO-databank-derived. Fuel flow is per engine, in kg/s, at the four ICAO LTO modes:

  | Engine | Rated output | BPR | OPR | TO (100%) | Climb-out (85%) | Approach (30%) | Idle (7%) |
  |---|---|---|---|---|---|---|---|
  | Trent XWB-84 | 379.0 kN | 9.01 | 41.1 | 2.819 | 2.306 | 0.801 | 0.291 |
  | Trent XWB-75 | 334.0 kN | | | | | | |
  | Trent XWB-79 | 355.2 kN | | | | | | |
  | Trent XWB-97 | 436.7 kN | 8.06 | 48.4 | 3.498 | | | 0.301 |

  The file has no cruise-thrust/cruise-SFC entries for any Trent XWB. — [OpenAP engines.csv](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/data/engine/engines.csv)
- **[OFFICIAL, standard definition]** The ICAO LTO cycle measures emissions and fuel flow at fixed fractions of rated thrust:

  | Mode | Thrust setting |
  |---|---|
  | Take-off | 100% |
  | Climb-out | 85% |
  | Approach | 30% |
  | Idle / taxi | 7% |

  The databank "idle" fuel flow is therefore measured at 7% of rated thrust (≈26.5 kN per XWB-84), not at the engine's actual flight-idle setting. — [EASA-hosted ICAO Aircraft Engine Emissions Databank](https://www.easa.europa.eu/en/domains/environment/icao-aircraft-engine-emissions-databank) (page not fetched; this is the long-standing ICAO Annex 16 Vol II definition)
- **[ACADEMIC]** In OpenAP, the A359 default engine is the Trent XWB-84. When an engine has no databank cruise thrust (as here), the climb/cruise model uses `cruise_thrust = 0.2·max_thrust + 890 N` = 76.7 kN per engine at the aircraft's reference cruise of M0.85 / 11,000 m. Its idle-descent thrust is `0.07 × takeoff thrust (lapsed)`. — [OpenAP thrust.py](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/thrust.py); [OpenAP a359.yml](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/data/aircraft/a359.yml)
- **[SECONDARY] (snippet)** In flight test, full TOGA was held for 10 minutes. — [Wikipedia: Trent XWB](https://en.wikipedia.org/wiki/Rolls-Royce_Trent_XWB) (via search summary)

### Inferences
- **[COMPUTED, OpenAP Bartel–Young, XWB-84 ×2, T0 = 758 kN]** TOGA at sea level vs TAS:

  | TAS (kt) | Total thrust (kN) | Fraction of static |
  |---|---|---|
  | 0 | 758 | 1.000 |
  | 50 | 692 | 0.913 |
  | 100 | 634 | 0.836 |
  | 150 | 582 | 0.767 |
  | 200 | 537 | 0.708 |
  | 250 | 499 | 0.658 |

  The quadratic `1 − 0.00182·V + 1.8e-6·V²` reproduces all of these within 0.5%. The game keeps 750 kN at every speed.
- **[COMPUTED]** Max climb thrust (OpenAP `climb`, total) along a 250 kt → 300 kt → M0.85 schedule, compared with the game at lever = 1:

  | Altitude / speed | TAS (kt) | OpenAP CLB (kN) | Fraction of T0 | σ | Game 750·σ (kN) | Game / real |
  |---|---|---|---|---|---|---|
  | SL / 250 kt | 250 | 384 | 0.51 | 1.000 | 750 | 1.95× |
  | FL100 / 250 kt | 289 | 302 | 0.40 | 0.738 | 554 | 1.83× |
  | FL100 / 300 kt | 345 | 276 | 0.36 | 0.738 | 554 | 2.0× |
  | FL200 / 300 kt | 400 | 223 | 0.29 | 0.533 | 400 | 1.79× |
  | FL300 / M0.85 | 501 | 174 | 0.23 | 0.374 | 281 | 1.61× |
  | FL350 / M0.85 | 490 | 159 | 0.21 | 0.310 | 232 | 1.46× |
  | FL390 / M0.85 | 488 | 139 | 0.18 | 0.258 | 194 | 1.39× |
  | FL410 / M0.85 | 488 | 129 | 0.17 | 0.235 | 176 | 1.36× |
  | FL430 / M0.85 | 488 | 120 | 0.16 | 0.213 | 160 | 1.34× |

  The 300 kt / M0.85 crossover is at about FL336.
- **[COMPUTED]** The fit `T_CLB ≈ 0.445·T0·σ^0.66` (≈337 kN·σ^0.66 total) matches the table within about 3% from FL100 to FL410. It underestimates sea level / 250 kt by about 12%; blend toward the TOGA law below about 5,000 ft if that matters. The A320 notes' `0.46·T0·σ^0.73` form gives about −9% at FL350 here, so use the A350 fit.
- **[COMPUTED]** MCT/TO = 317.6/374.5 = 0.85 at static sea level (from the TADS). A FLX/MCT detent can be modelled as 0.85 × the TOGA law.
- **[COMPUTED]** Idle:
  - OpenAP's idle (7% of lapsed TO thrust) gives about 35 kN total at 3,000 ft / 210 kt, about 27 kN at FL100 / 250 kt and about 8 kN at FL350 / M0.85.
  - For the CFM56/LEAP, sim engine decks show that real net flight idle at high Mach is about 0 or slightly negative from ram drag (see the A320 notes, FBW/JSBSim tables). No Trent XWB idle deck is public.
  - Recommendation: ground idle ≈0.05–0.07·T0 (≈35–50 kN total, enough to make taxi creep), fading linearly to 0 by about 200 kt. In-flight idle ≈0. Approach idle (slats out) ≈0.05–0.08·T0 at approach speeds. That figure is unsourced and only shapes the spool-up (see §2).
  - The game's idle = 0 is acceptable in clean flight but gives no ground creep and no approach-idle head start.
- **[COMPUTED, rough cross-check of cruise thrust required]**
  - Inputs: a Lufthansa-quoted A350-900 average of 2.9 L/pax/100 km (search snippet from [Lufthansa A350 facts & figures](https://www.lufthansagroup.com/media/newsroom/north-america/2019/q1/A350_Facts_and_figures_ENG_final.pdf)). I *assumed* 293 seats full, 0.8 kg/L, 488 kt TAS and TSFC 13.5 g/(kN·s).
  - Result: fuel ≈6.1 t/h and thrust ≈126 kN total. At an average 220 t, that is L/D ≈17. Installed TSFC is likely higher than the bare-engine 0.478 figure, which would push L/D up to about 18–19.
  - This is consistent with OpenAP CLB thrust at cruise (139–159 kN) leaving a modest 10–30% margin.

### Gaps
- The full EASA TCDS E.111 / JCAB TADS rating tables could not be read: flat-rating temperature, N1/N2/N3 redlines and max climb rating. Max climb thrust is not certified separately; it is an FADEC/airframer rating.
- No Rolls-Royce or Airbus thrust-vs-altitude/Mach deck is public. All lapse numbers are from the OpenAP / Bartel–Young generic model, which was fitted on older engines. For a BPR-9 engine at M0.85 it may be off by about ±10–15%.
- The databank (379.0 kN) and TADS (374.5 kN) ratings differ by 1.2%. The cause is unknown (possibly a different rating or engine standard in the databank entry).
- No sourced Trent XWB flight-idle or approach-idle thrust value was found.

## 2. Spool-up / spool-down dynamics

### Takeaway
The only hard number is certification:
- **CS/FAR 25.119:** the landing-climb gradient (≥3.2%) must be met with the thrust available **8 s after the levers start moving from minimum flight idle to go-around**. The A350/Trent XWB therefore reaches roughly 90–100% of go-around thrust within about 8 s from flight idle, and faster from approach idle.
- Nothing A350-specific (Trent XWB acceleration times or N1 rates) was found in public sources.

The game's single 2 s first-order lag reaches 95% in 6.0 s from zero, and gives 63% of the step in the first 2 s. Real spool-up is the opposite: sluggish for the first 3–4 s, then a surge. A rate-limited N1 state with a nonlinear N1→thrust map is recommended.

### Cited Findings
- **[OFFICIAL]** 14 CFR 25.119 (landing climb, all engines): the gradient must be at least 3.2% "with the engines at the power or thrust that is available 8 seconds after initiation of movement of the power or thrust controls from the minimum flight idle to the go-around power or thrust setting." — [eCFR 14 CFR 25.119](https://www.ecfr.gov/current/title-14/chapter-I/subchapter-C/part-25/subpart-B/subject-group-ECFR14f0e2fcc647a42/section-25.119)
- **[SECONDARY] (snippet)** Airbus FADEC idle logic. These descriptions are from Airbus A320/A330 training material, not A350-specific:
  - Modulated idle: on the ground and in flight with slats retracted.
  - Approach idle: "a higher idle setting which provides more rapid acceleration in the event of a go-around… used in flight when the slats are extended".
  - Reverse idle.

  One Airbus widebody description says approach idle "is selected in flight in CONF 3 or Full or when landing gear is down". — [Smartcockpit A320 powerplant](https://smartcockpit.com/?p=5977); [Smartcockpit A330 engines quiz](https://www.smartcockpit.com/wp_quiz/airbus-a330-engines/)
- **[SECONDARY] (snippet)** When a reverser is not stowed, the FADEC auto-idle function commands idle. During deployment, reverse thrust is limited to idle until the reversers are fully deployed. — same search result set (Airbus FADEC training material, not A350-specific)

### Inferences
- **[COMPUTED]** The game's τ = 2 s lag is symmetric and linear:
  - 95% in 5.98 s from 0, and 5.84 s from 7%.
  - 63% after 2 s, which is too quick in the first seconds.
  - Spool-down is exactly as fast as spool-up.
- **[COMPUTED] Proposed model.** Keep an N1-like state n ∈ [n_idle, 1], with flight idle n ≈ 0.22 and approach idle n ≈ 0.32 (illustrative values). Rate-limit it as follows:

  | n range | dn/dt |
  |---|---|
  | n < 0.5 | 0.07 /s |
  | 0.5 ≤ n < 0.7 | 0.12 /s |
  | n ≥ 0.7 | 0.18 /s |

  Map to thrust with `T/T_rating = ((n − 0.2)/0.8)^1.8`.

  Simulated thrust fraction after a step to go-around thrust:

  | Start | 2 s | 4 s | 6 s | 95% reached | 8 s |
  |---|---|---|---|---|---|
  | Flight idle | 6% | 17% | 52% | 7.2 s | 100% |
  | Approach idle | 13% | 39% | — | 5.8 s | — |

  This meets the 25.119 8 s bound with margin and reproduces the "nothing, then surge" feel.
- Spool-down: use a faster rate, e.g. 0.15–0.25 /s in n (about 3–4 s TOGA→idle). This is an unsourced placeholder, as in the A320 notes.
- Make the idle floor depend on configuration: approach idle when slats are out (CONF ≥ 1) or gear is down. This is the main lever for realistic go-around response.

### Gaps
- No public Trent XWB acceleration or deceleration time, N1/N2/N3 idle values or approach-idle schedule was found. The A350 FCOM DSC-70 (engines) is not in the repo extract.
- The A350-specific approach-idle selection logic (CONF 1 vs CONF 3 vs gear) is unverified; the found text is A320/A330 material.

## 3. Thrust lever detents and autothrust range

### Takeaway
The A350 uses the standard Airbus fixed-lever, non-backdriven philosophy:
- Detents: IDLE, CL, FLX/MCT, TOGA, plus REV IDLE / MAX REV.
- A/THR is active between IDLE and CL, with the lever acting as the thrust limit.

This matches the A320 mapping in `real_a320_engines_performance.md` §3, which can be reused. However, no A350-specific FCOM page was retrievable to confirm the detent angles.

### Cited Findings
- **[SECONDARY] (snippet)** Airbus detents: IDLE (flare, taxi, shutdown); CL (normal climb-thrust limit for climb, cruise, descent and approach with A/THR active); FLX/MCT; TOGA. — [FBW A380X throttle docs](https://docs.flybywiresim.com/pilots-corner/a380x/a380x-briefing/flight-deck/pedestal/throttle/); [FlyAway Simulation: Airbus throttle quadrant](https://flyawaysimulation.com/ask/answers/airbus-throttle-quadrant-flight-simulator/)
- **[OFFICIAL]** A320 A/THR uses six detents/stops that set the FADEC's maximum thrust: TOGA, FLEX/MCT, CLIMB, IDLE, REV IDLE, MAX REVERSE. In A/THR mode the thrust is limited by the lever position, except in alpha floor. — [FAA SAFO 07007](https://www.faa.gov/sites/faa.gov/files/other_visit/aviation_industry/airline_operators/airline_safety/SAFO07007.pdf)
- **[FCOM-REPO]** A350-specific items in the extract:
  - Ground spoilers fully extend on landing or RTO only when "all thrust levers are at idle".
  - Speedbrakes auto-retract if alpha protection activates or a go-around is initiated.
  - An alert triggers if speedbrakes stay out for 50 s in cruise "and at least one engine is not at idle".
  - The PRIMs host the A/THR function.

  — [repo FCOM extract](../../assets/fcom/summary.txt)

### Inferences
- Reuse the A320 detent mapping: IDLE 0°, CL ≈25°, FLX/MCT ≈35°, TOGA ≈45°, reverse to about −20°. Thrust limits by detent:
  - CL → `T_CLB` (§1).
  - FLX/MCT → 0.85 × TOGA (MCT) in flight, or FLEX on the ground.
  - TOGA → TOGA law.

  With A/THR on, the command is `clamp(A/THR demand, idle, limit(lever))`. Alpha floor overrides to TOGA.
- The game's continuous `lever × max thrust` is closest to "manual thrust between IDLE and TOGA". If kept, map lever 0–1 onto the detent limits above, rather than onto a single σ-lapsed T0.

### Gaps
- A350 TLA degrees, A/THR behaviour between CL and MCT, and the alpha-floor thresholds were not available from an A350 source.

## 4. Mass and geometry

### Takeaway
A350-900 reference values:

| Item | Value | Notes |
|---|---|---|
| Wing reference area | 442–443 m² | |
| Span | 64.75 m | |
| Aspect ratio | ≈9.46–9.49 | |
| Quarter-chord sweep | ≈31.9° | OpenAP; another source says 35° |
| OEW | ≈142.4 t | |
| MTOW | 268 t (original) → 275/280 t → 283 t (WV020) | |
| MLW | 205–207 t | |
| MZFW | 192–195.7 t | |
| Typical landing weight | ≈175–200 t | my estimate |

The game's 443 m² is fine. Its fixed 220 t is a mid-cruise / light-takeoff weight, about 15–35 t above a typical landing weight and about 60 t below MTOW.

### Cited Findings
- **[ACADEMIC]** OpenAP A350-900: MTOW 280,000 kg; MLW 205,000; OEW 142,400; mfc 140,795; VMO 340; MMO 0.89; ceiling 13,100 m; wing area 442 m², span 64.75 m, MAC null, sweep 31.9°; fuselage length 66.8 m; cruise 11,000 m at M0.85; pax 300–350 (max 440); engine Trent XWB-84. — [OpenAP a359.yml](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/data/aircraft/a359.yml)
- **[OFFICIAL] (snippet)** EASA TCDS A350, A350-941 with Trent XWB: weight variant WV020 has MTOW 283 t, MLW 207 t, MZFW 195.7 t. Multiple other WVs exist. — [EASA TCDS EASA.A.151 (download 17739)](https://www.easa.europa.eu/en/downloads/17739/en); [JCAB A350-941/-1041 TCDS rev6](https://asims.cab.mlit.go.jp/fsdb/a_katashikisyoumei.nsf/6b3e09b1290c32b7492574fd0029b17c/880c3763142a5ceb492583d7000c8523/%24FILE/94529700.pdf/JCAB_A350-941_-1041%20JCAB%20TCDS%20rev6.pdf); [Airbus A350 family weight variants (PDF, blocked)](https://aircraft.airbus.com/sites/g/files/jlcbta126/files/2024-06/a350_family_weight_variants.pdf)
- **[SECONDARY] (snippet)** Skybrary/EUROCONTROL lists the A359 MTOW as 268,000 kg (the original variant). — [SKYbrary A359](https://skybrary.aero/aircraft/a359)
- **[SECONDARY] (snippet, likely early design data)** "Wing reference area 4,740 ft²" (≈440 m²) for all A350 variants, span 210 ft, 25%-chord sweep 35°. — [GlobalSecurity A350 specs](https://www.globalsecurity.org/military/world/europe/a350-specs.htm)
- **[FCOM-REPO]** A350 FCOM extract:
  - Load alleviation DFS is active "for GW above MTOW − 30 t (66 klb)".
  - Takeoff CG green band: 20–42.4% MAC (pitch trim 1° to 9° NU) for one variant, and 21.5–41.1% (1°–7.4° NU) for another.
  - Max elevator: 20° down / 30° up. THS: 0.8°–13.7° NU.

  — [repo FCOM extract](../../assets/fcom/summary.txt)

### Inferences
- **[COMPUTED]** AR = 64.75²/443 = 9.46.
- **[COMPUTED]** The mean geometric chord S/b is 6.84 m. The MAC is not public in the sources reached. For a highly tapered wing it is typically 1.15–1.25 × the mean geometric chord, i.e. ≈8–8.5 m (estimate only).
- Typical landing weight, own estimate: OEW 142 t + payload 25–40 t + reserves/alternate fuel 8–12 t ≈ 175–195 t. The 283 t WV020 MLW of 207 t is the upper bound.
- Suggested game mass handling: take the initial mass from the scenario. Use ≈190 t for approach/landing scenarios, 220 t for mid-cruise, 260–283 t for heavy take-off. Optionally burn fuel at about 6 t/h in cruise.

### Gaps
- The MAC length and the full WV table (WV000–WV02x MTOW/MLW/MZFW) could not be retrieved; the Airbus PDF and the EASA/JCAB TCDS are blocked.
- No source confirms whether Airbus's performance reference area is 442 or 443 m².

## 5. Aerodynamics for a point-mass model

### Takeaway
OpenAP's A359 clean polar is **CD = 0.022 + 0.043·CL²** (e = 0.783), with gear ΔCD = 0.013. The game's k = 0.043 matches OpenAP exactly, and its CD0 is slightly lower (0.020).

Both polars give cruise L/D of only about 14–16 at M0.85. That looks pessimistic against the A350's efficiency: the fuel-burn cross-check suggests about 17–19, and with OpenAP climb thrust, OpenAP's own polar has essentially no climb margin at FL370 at 220 t (+24 fpm). A better-calibrated game polar is **CD ≈ 0.017 + 0.039·CL²** (e ≈ 0.86; (L/D)max ≈ 19.4 at CL ≈ 0.66; cruise L/D ≈ 17–19).

Lift and high-lift values:
- Lift slope: ≈4.5/rad (0.079/°) at low Mach, rising to ≈6/rad at M0.85 (DATCOM).
- 1g CLmax: clean ≈1.3–1.5 (the game's 1.4 is plausible); CONF FULL only ≈2.2–2.35, implied by the published 140 kt approach speed at MLW.

The game has no flap or gear model at all.

### Cited Findings
- **[ACADEMIC]** OpenAP A350-900 drag polar: clean `cd0 0.022, k 0.043, e 0.783`; gears 0.013. Flaps: `lambda_f 0.9, cf/c 0.15, Sf/S 0.15`, with "double-slotted" listed as the type in `a359.yml`. — [OpenAP dragpolar a359.yml](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/data/dragpolar/a359.yml); [OpenAP a359.yml](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/data/aircraft/a359.yml)
- **[ACADEMIC]** OpenAP's non-clean drag:
  - Flap ΔCD0 = λf·(cf/c)^1.38·(Sf/S)·sin²δ (McCormick). For the A359 data this is only ≈0.0032 at δ = 35°.
  - Gear ΔCD0 from Mair & Birdsall ≈0.013 for the A359.
  - Flap Oswald increase Δe = 0.0026·δ for wing-mounted engines.
  - Wave drag is optional (off by default) and uses a Korn-type critical Mach.

  — [OpenAP drag.py](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/drag.py)
- **[SECONDARY] (snippet)** A350 high-lift devices:
  - Inboard Droop Nose Device (max 25°) and outboard slats.
  - Two Adaptive Dropped Hinge Flaps per wing, with a droop panel and seven spoilers.
  - CONF 1 (slats only) is used in flight; 1+F, 2 and 3 are takeoff settings.

  — [Brainscape A350 flight-controls flashcards](https://brainscape.com/flashcards/systems-flight-controls-16368698/packs/22178234); [HAW Hamburg DLRK 2011 paper](https://www.fzt.haw-hamburg.de/pers/Scholz/dglr/dlrk2011/Papers/241431.pdf)
- **[SECONDARY] (snippet)** In cruise, the A350 uses Variable Camber (symmetric flap deflection) and Differential Flap Settings (inner vs outer flaps) to optimise L/D and wing loads. — [HAW Hamburg: Flügel A350 XWB (2017)](https://www.fzt.haw-hamburg.de/pers/Scholz/dglr/hh/text_2017_05_04_FluegelA350XWB.pdf); [Airbus A350 page](https://aircraft.airbus.com/en/aircraft/a350/a350-less-weight-less-fuel-more-sustainable)
- **[FCOM-REPO]** The A350 has 14 slats, 4 flaps and 14 spoilers.

  Speedbrake behaviour:
  - Max in-flight speedbrake deflection per spoiler 1–7: 15°, 12°, 20°, 40°, 40°, 40°, 30°.
  - "When the SPEED BRAKE lever is at the 1/2 position, the speed brakes are 3/4 extended".
  - Deflection is reduced in CONF 1+F, 2, 3 and FULL, and below 0.3 g or above 1.7 g.
  - Auto-extension at VMO/MMO exceedance (high-speed protection) or EMER DES. They retract to the lever position below VMO + 2 kt.
  - Auto-retraction on alpha protection or go-around.

  Ground spoilers:
  - Partial extension: spoilers 1–2 at 10°, 3–7 at 15°, extending at 5°/s.
  - Full extension: spoilers 1–2 at 35°, 3–7 at 50°, ailerons 30° up, extending at 17°/s.

  Aileron droop is used with flaps extended and "in cruise for performance optimization". — [repo FCOM extract](../../assets/fcom/summary.txt)

### Inferences
- **[COMPUTED]** Polar comparison:

  | Polar | S (m²) | (L/D)max | CL* | e | V_md (KEAS) at 160 / 190 / 220 / 250 / 280 t |
  |---|---|---|---|---|---|
  | Game: 0.020 + 0.043·CL² | 443 | 17.05 | 0.68 | 0.78 | 179 / 195 / 210 / 224 / 237 |
  | OpenAP: 0.022 + 0.043·CL² | 442 | 16.26 | 0.72 | 0.78 | 175 / 191 / 205 / 219 / 231 |
  | Recommended: 0.017 + 0.039·CL² | 443 | 19.42 | 0.66 | 0.86 | 182 / 198 / 213 / 227 / 241 |
- **[COMPUTED]** Cruise at M0.85, 220 t:

  | Polar | Altitude | CL | Drag (kN) | L/D |
  |---|---|---|---|---|
  | Game | FL350 | 0.40 | 144 | 15.0 |
  | Game | FL390 | 0.49 | 134 | 16.2 |
  | OpenAP | FL350 | | 155 | 13.9 |
  | OpenAP | FL390 | | 142 | 15.2 |
  | Recommended | FL350 | | 125 | 17.3 |
  | Recommended | FL390 | | 116 | 18.6 |

  The fuel-burn cross-check (§1) points to an L/D of about 17–19, so the recommended polar is the better calibration. It is still an estimate. e = 0.86 sits within the 0.85 cruise value that Scholz recommends (A320 notes).
- **[COMPUTED, DATCOM/Helmbold, AR 9.46, half-chord sweep 29–32°]** Wing lift slope:

  | Mach | CLα |
  |---|---|
  | 0.3 | 4.4–4.5 /rad (0.077–0.079 /°) |
  | 0.5 | 4.8 /rad |
  | 0.85 | 5.7–6.0 /rad (0.10–0.105 /°) |

  For a game: CLα ≈ 4.6/rad below M0.5, rising about linearly to 5.8/rad at M0.85. Clean CL at α = 0 (fuselage reference) is about 0.2–0.25 (estimate). Cruise α is therefore about 2–3°.
- **[COMPUTED]** 1g CLmax implied by the published approach speed (140 kt Vapp at MLW, §6), S = 443, 207 t:
  - Vapp = VLS + 5 → VLS = 135 kt → VS1g = 109.8 kt → **CLmax(FULL) ≈ 2.35**.
  - 140 kt = 1.23·VSR0 → VS1g = 113.8 kt → **CLmax(FULL) ≈ 2.18**.

  This is clearly lower than the A320's ≈2.8–2.9 (A320 notes). That is consistent with the A350's single-slotted dropped-hinge flaps, lower wing loading and larger sweep.
- **Estimated CLmax(1g) per configuration** (only the clean and FULL endpoints are anchored, loosely):

  | Config | CLmax |
  |---|---|
  | Clean | 1.35–1.45 |
  | CONF 1 | 1.75–1.85 |
  | 1+F | 1.9–2.0 |
  | CONF 2 | 2.0–2.1 |
  | CONF 3 | 2.1–2.2 |
  | FULL | 2.2–2.35 |

- **Drag increments, estimates:**
  - Gear ΔCD0 ≈ 0.013 (OpenAP); up to about 0.02 is plausible.
  - Full speedbrake ΔCD0 ≈ 0.02–0.03 in clean configuration (own estimate), with half lever ≈ 75% of that per the FCOM 3/4-extension rule.
  - Flap ΔCD0: OpenAP's 0.003 at 35° is implausibly small. For a game, target landing-configuration (CONF FULL + gear) L/D ≈ 8–10 at Vapp. That roughly means ΔCD0(FULL) ≈ 0.04–0.06 plus gear, with e ≈ 0.7 flaps-down.
  - Intermediate configurations: about ΔCD0 0.01 (CONF 1), 0.015 (1+F), 0.025 (2), 0.035 (3). These are unsourced interpolations.

### Gaps
- No Airbus-published A350 CLmax, CL-α, CD0, Oswald factor, flap/gear/speedbrake ΔCD, or L/D values were found. The often-quoted "A350 L/D ≈ 20–21" was not found in any retrievable source, so it is not used.
- No BADA 3/4 A359 coefficients were found in public literature.
- Slat/flap angles per CONF for the A350 were not found (only the DND max of 25°).
- No open-source A350 flight model was reachable. GitHub search was blocked for this session, and FlightGear/MSFS community files were not located.

## 6. Characteristic speeds

### Takeaway
Limits:
- **VMO 340 kt / MMO 0.89.** The game's VMO is right.
- **VFE: CONF 1 255 kt, 1+F 220 kt, 2 212 kt, 3 195 kt, FULL 186 kt.**
- **VLE/VLO 250 kt / M0.55.**
- Alternate and direct law limit speed to 310 kt (direct: 310 kt / M0.86).
- Max operating altitude ≈43,000 ft (OpenAP 13,100 m).

Reference speeds:
- **Vapp ≈ 140 kt at MLW** (touchdown ≈135 kt), so VLS(FULL) ≈ 130–135 kt at MLW and about 120–128 kt at typical landing weights.
- Green dot ≈ V_md ≈ 200–215 kt at 190–220 t, rising to about 240 kt at MTOW.
- V-speeds at heavy weight ≈ V1 140–150 / VR 145–165 / V2 155–170 kt (low confidence).

The game's single clean CLmax of 1.4 with no flaps forces approach speeds of about 175–180 kt at MLW, which is about 40 kt too fast.

### Cited Findings
- **[ACADEMIC/OFFICIAL via dataset]** VMO 340 kt, MMO 0.89, ceiling 13,100 m. — [OpenAP a359.yml](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/data/aircraft/a359.yml)
- **[SECONDARY] (snippet, pilot flashcards quoting the FCOM)** A350-900 VFE: CONF 1 255 kt (holding); CONF 1+F 220 kt (takeoff and approach); CONF 2 212 kt; CONF 3 195 kt; CONF FULL 186 kt. VLE and VLO both 250 kt / M0.55. — [Brainscape A350 Limitations (Townsend)](https://www.brainscape.com/flashcards/a350-limitations-5831721/packs/8886131); [Brainscape A359 Limitations (Dude)](https://www.brainscape.com/flashcards/a350-limitations-5826160/packs/8877868)
- **[FCOM-REPO]** Speed limits and protections from the extract:
  - Alternate law: "The speed is limited to 310 kt to maintain an adequate overspeed margin".
  - Direct law: 310 kt and "M .86, to maintain an adequate pitch stability".
  - Abnormal attitude law engages at:
    - pitch above 50° up or below 30° down (with ≥2 valid ADRs);
    - bank above 120°;
    - AoA above 37.5°;
    - speed above 420 kt or below 70 kt;
    - Mach above 0.98 or below 0.11.
  - Normal law: max bank 67° clean and 60° in high-lift configurations; spiral stability beyond 33°.
  - Max sideslip 2° at VMO, 15° in CONF 3/FULL at approach speed.

  — [repo FCOM extract](../../assets/fcom/summary.txt)
- **[SECONDARY] (snippet)** "As per Airbus' actual aircraft characteristics file, even at maximum landing weight (MLW), the A350-900 should be at 140 knots approach speed, while touching down at 135 knots." The A350-900 typically lands at about 142 kt and the A350-1000 at about 147 kt. — [SimpleFlying: A350 approach speed](https://simpleflying.com/true-airbus-a350-slower-approach-landing-speed-other-widebodies/); [PPRuNe A350 manual landing technique](https://www.pprune.org/tech-log/616822-a350-manual-landing-technique.html)
- **[MANUFACTURER, from the A320 notes]** Airbus definitions:
  - VLS = 1.23·VS1g on approach.
  - Vapp = VLS + max(5 kt, ⅓ headwind), with the correction capped at 15 kt.
  - S/F speeds are VS1g multiples.

  — [Airbus Getting to Grips with Aircraft Performance / Control your speed (Skybrary copy)](https://skybrary.aero/sites/default/files/bookshelf/4071.pdf)
- **[SECONDARY] (snippet)** EUROCONTROL/Skybrary A359 performance data gives "Approach IAS 155 kt". This is likely the approach-phase speed, not Vat. — [SKYbrary A359](https://skybrary.aero/aircraft/a359)
- **[SECONDARY, low reliability] (snippet)** A350-900 V-speeds V1 138 kt, VR 145 kt, V2 164 kt (GeoFS game wiki; the weight is unspecified). Another aggregator: "At MTOW of 280,000 kg, the takeoff field length at sea level, standard day is 2,800 metres". — [GeoFS wiki A350-900](https://geofs.fandom.com/wiki/Airbus_A350-900_(Official)); [aircraftinvestigation.info A350-900](https://aircraftinvestigation.info/airplanes/Airbus_A350-900.html)
- **[SECONDARY] (snippet)** The "green dot = 2 × weight(t) + 85" rule is an A320-family rule of thumb (it gives nonsense for a 200 t aircraft). Green dot is the clean best-L/D / engine-out speed. — [PPRuNe green dot thread](https://www.pprune.org/tech-log/629825-green-dot-vls-speed-airbus.html)

### Inferences
- **[COMPUTED]** VS1g (KEAS) vs mass and CLmax, S = 443:

  | Mass | CL 1.4 (clean) | CL 1.8 (≈CONF 1) | CL 2.0 | CL 2.2 (≈FULL low) | CL 2.35 (≈FULL high) | VLS FULL = 1.23 × (2.2 → 2.35) | Vapp (+5) |
  |---|---|---|---|---|---|---|---|
  | 160 t | 125 | 110 | 105 | 100 | 97 | 123 → 119 | ≈125–128 |
  | 190 t | 136 | 120 | 114 | 109 | 105 | 134 → 130 | ≈135–139 |
  | 207 t (MLW) | 142 | 125 | 119 | 113 | 110 | 139 → 135 | ≈140–144 |
  | 220 t | 146 | 129 | 123 | 117 | 113 | 144 → 139 | — |
  | 250 t | 156 | 138 | 131 | 125 | 121 | — | — |
  | 283 t | 166 | 147 | 139 | 133 | 129 | — | — |
- **The game's clean-only model.** CLmax 1.4 at 207 t gives VS1g 142 kt, so an implied VLS would be about 175 kt. Real VLS FULL at MLW is about 135 kt. A flap model (per-CONF CLmax and ΔCD0) is required for realistic approach speeds.
- **[COMPUTED]** Clean VLS ≈ 1.23 × VS1g(clean) ≈ 167 / 180 / 192 kt at 190 / 220 / 250 t. Green dot ≈ V_md (recommended polar) ≈ 198 / 213 / 227 kt. So VLS clean sits about 30 kt below green dot.
- Suggested game protection speeds (estimates by analogy with Airbus practice; no A350 source):
  - Vα-prot ≈ 1.13·VS1g
  - Vα-max ≈ 1.04·VS1g
- V1/VR/V2: V2 ≥ 1.13 VSR in the takeoff configuration. With 1+F CLmax ≈ 1.95 at 268 t, VS1g ≈ 137 kt, giving V2 ≈ 155 kt and VR ≈ 148–152 kt. This is consistent with the low-confidence 145/164 kt figures above. Treat V-speeds as ±10 kt estimates.

### Gaps
- No A350 FCOM/QRH VLS or VS1g table (weight × CONF) was accessible. The green-dot formula for the A350 is unknown.
- VFE values come from pilot flashcards (snippets), not from an Airbus document.
- No real A350 V1/VR/V2 set for a known weight, temperature and runway was found.

## 7. Performance: climb, cruise, descent, deceleration, takeoff

### Takeaway
EUROCONTROL/Skybrary indicative A359 climb data:

| Climb segment | Speed | Rate |
|---|---|---|
| Initial (to 5,000 ft) | 220 kt | 3,000 fpm |
| To FL150 | 300 kt | 2,300 fpm |
| To FL240 | 300 kt | 1,600 fpm |
| Mach climb | M0.82 | 1,400 fpm |

Other targets:
- Cruise M0.85 at FL310–FL410.
- Idle descent about 3–3.5° (the "3:1 rule"), about 1,600 fpm at 250 kt / FL100 and about 2,800–3,000 fpm at M0.85 / FL350.
- Idle level deceleration about 1.0–1.2 kt/s clean, about 1.9–2.5 kt/s with speedbrakes, about 1.4–1.6 kt/s with gear at 210 kt.
- 3° approach about 690–800 fpm.
- TOGA ground roll about 1.7 km at 268 t.

With `750·σ` thrust, the game climbs at about 4,000–6,800 fpm below FL200 and about 2,000 fpm at FL350 (220 t). That is roughly 2× too much below FL250 and 3–4× too much near cruise altitude.

### Cited Findings
- **[SECONDARY/EUROCONTROL] (snippet)** SKYbrary A359 (EUROCONTROL Aircraft Performance Database): initial climb to 5,000 ft 220 kt / 3,000 fpm; climb to FL150 300 kt / 2,300 fpm; climb to FL240 300 kt / 1,600 fpm; Mach climb M0.82 / 1,400 fpm; approach 155 kt; MTOW 268 t; range 7,750 NM. — [SKYbrary A359](https://skybrary.aero/aircraft/a359)
- **[SECONDARY, aggregator] (snippet)** Initial ROC about 3,100 fpm, "cruise climb" about 1,500 fpm, time to FL350 about 18 min. — [AeroCorner A350-900](https://aerocorner.com/aircraft/airbus-a350-900/); [planefyi ROC glossary](https://planefyi.com/glossary/rate-of-climb/)
- **[ACADEMIC]** OpenAP cruise reference: 11,000 m (FL361) at M0.85, ceiling 13,100 m. — [OpenAP a359.yml](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/data/aircraft/a359.yml)
- **[OFFICIAL]** The landing-configuration go-around gradient must be ≥3.2% with the 8 s thrust (see §2). — [eCFR 25.119](https://www.ecfr.gov/current/title-14/chapter-I/subchapter-C/part-25/subpart-B/subject-group-ECFR14f0e2fcc647a42/section-25.119)
- **[FCOM-REPO]** Speedbrake alert: "In cruise, the speed brakes have been extended for 50 s and at least one engine is not at idle", or below 800 ft with speedbrakes out for more than 5 s. — [repo FCOM extract](../../assets/fcom/summary.txt)
- Note: OpenAP has no WRAP (ADS-B statistics) file for the A359 (`wrap/a359.txt` returns 404), unlike the A320. — [OpenAP repo data/wrap](https://github.com/TUDelft-CNS-ATM/openap/tree/master/openap/data/wrap)

### Inferences
- **[COMPUTED]** Steady climb rate ROC = (T − D)·V/(m·g) with OpenAP CLB thrust, at 220 t (250 t in brackets):

  | Point | Recommended polar | Game polar | OpenAP polar | Game thrust + game polar | EUROCONTROL |
  |---|---|---|---|---|---|
  | 3,000 ft / 220 kt | 2,900 (2,400) | 2,730 | 2,650 | **6,030** | 3,000 |
  | 8,000 ft / 300 kt | 2,480 (2,070) | 2,130 | 1,940 | **6,790** | — |
  | 15,000 ft / 300 kt | 2,040 (1,660) | 1,660 | 1,445 | **5,490** | 2,300 |
  | 24,000 ft / 300 kt | 1,460 (1,130) | 1,035 | 800 | **3,880** | 1,600 |
  | FL300 / M0.85 | 790 (530) | 250 | −60 | **2,730** | 1,400 (M0.82) |
  | FL350 / M0.85 | 780 (485) | 330 | 90 | **2,025** | — |

  Energy-share effects are not included: constant-CAS climb is about 10–20% lower, and constant-Mach climb in the troposphere is about 10% higher. The recommended polar with OpenAP climb thrust is closest to EUROCONTROL. The OpenAP polar is too draggy for an A350; at 220 t it has about zero climb margin at FL370 (+24 fpm) and −70 fpm at FL390.
- **[COMPUTED]** Maximum altitude (300 fpm residual climb) with the recommended polar + OpenAP CLB at M0.85:

  | Mass | Max altitude |
  |---|---|
  | 268 t | FL355 |
  | 250 t | FL375 |
  | 220 t | FL415 |
  | 200 t | FL440, i.e. capped by the ≈43,000 ft certified ceiling |

  This is plausible against typical A350 step-climb profiles (mid-FL300s initial at heavy weight, FL390–FL410 late in the flight), but those profiles are not sourced here. The recommended polar has no wave drag or buffet limit at high CL, so its top-end altitudes are optimistic by perhaps 1,000–2,000 ft.
- **[COMPUTED]** Idle descent at 200 t, idle net thrust = 0:

  | Condition | Recommended polar | Game polar | OpenAP polar |
  |---|---|---|---|
  | FL350 / M0.85 | 3.5°, 3,000 fpm, level decel 1.16 kt/s | 4.0°, 3,500 fpm | 4.3° |
  | FL250 / 300 kt | 3.7°, 2,830 fpm | 4.3° | 4.7° |
  | FL100 / 250 kt | 3.2°, 1,630 fpm, level decel 1.06 kt/s | 3.7°, 1,875 fpm, 1.22 kt/s | 3.9° |
  | 3,000 ft / 210 kt | 3.0°, 1,145 fpm, 0.98 kt/s | 3.4°, 1,310 fpm, 1.12 kt/s | 3.6° |

  With OpenAP's non-zero idle thrust (0.07·TO lapsed), the angles become 0.25–1.0° shallower. The recommended polar with idle ≈ 0 reproduces the pilot "3 NM per 1,000 ft" (≈3.1°) rule best.
- **[COMPUTED]** Level-flight idle deceleration at 200 t, in kt/s (recommended → game polar):

  | Condition | Clean | Gear (ΔCD 0.013) | ΔCD 0.02 (½ speedbrake) | ΔCD 0.03 (full speedbrake) | ΔCD 0.045 (gear + speedbrake) |
  |---|---|---|---|---|---|
  | FL100 / 250 KIAS | 1.06 → 1.22 | 1.62 → 1.78 | 1.92 → 2.08 | 2.35 → 2.51 | 3.0 → 3.2 |
  | 3,000 ft / 210 KIAS | 0.98 → 1.12 | 1.38 → 1.52 | 1.6 → 1.74 | 1.9 → 2.04 | — |
  | 3,000 ft / 180 KIAS | 1.01 → 1.14 | 1.31 → 1.44 | — | — | — |

  These rest on the estimated ΔCDs in §5.
- **[COMPUTED]** 3° glidepath rate of descent:

  | Groundspeed (kt) | ROD (fpm) |
  |---|---|
  | 120 | 640 |
  | 130 | 690 |
  | 140 | 745 |
  | 150 | 795 |
  | 160 | 850 |

- **[COMPUTED]** Approach thrust needed on a 3° path at 190 t, Vapp 140 kt, for an assumed landing-configuration L/D:

  | Landing L/D | Total thrust (kN) | % of static | Idle deceleration on the path |
  |---|---|---|---|
  | 10 | 89 | ≈12% | ≈0.9 kt/s |
  | 9 | 110 | ≈14.5% | ≈1.1 kt/s |
  | 8 | 136 | ≈18% | ≈1.4 kt/s |

  ICAO's nominal "approach" LTO mode is 30% thrust, an upper bound.
- **[COMPUTED]** Takeoff ground roll to VR, TOGA (Bartel–Young lapse), ISA sea level, μ = 0.02, ground CL 0.9 / CD 0.06:

  | Mass | VR | Ground roll | Time | Initial acceleration |
  |---|---|---|---|---|
  | 283 t | 165 kt | 1,970 m | 43 s | 2.48 m/s² |
  | 268 t | 160 kt | 1,720 m | 39 s | 2.63 m/s² |
  | 250 t | 155 kt | 1,480 m | 35 s | 2.84 m/s² |
  | 220 t | 145 kt | 1,100 m | 28 s | 3.25 m/s² |

  This is consistent with the about 2,800 m certified TOFL at MTOW quoted by an aggregator: TOFL adds the airborne segment to 35 ft and the OEI/1.15 factors. FLEX takeoffs lengthen it.
- **[COMPUTED]** Cruise: OpenAP CLB/cruise thrust exceeds the recommended-polar drag at 220 t by 34 kN at FL350 (sustainable γ ≈ 0.9°, about 780 fpm) and by 23 kN at FL390 (about 0.6°). The game (232 kN thrust vs 144 kN drag) has 88 kN excess at FL350, which allows a 2.3° / 2,000 fpm climb at cruise.

### Gaps
- No A350 FCOM/FCTM figures were found for deceleration rates, idle descent rates, or speedbrake effectiveness; all are computed above.
- The EUROCONTROL descent and approach rows (ROD, initial descent Mach) and the landing distance were not in the snippet.
- No ADS-B-derived A350 statistics (an OpenAP WRAP equivalent) were found.

## 8. Energy: speed loss per degree of climb, and pitching up 10° without adding thrust

### Takeaway
From trimmed flight (T = D), each degree of flight-path angle costs g·sin1° = **0.33 kt/s of TAS**, regardless of type. Idle adds D/m on top: about 1.0–1.2 kt/s at an A350 cruise or descent L/D of 16–19.

At altitude the indicated-speed decay is slower by EAS/TAS: at FL350 / M0.85 (≈291 KCAS, 490 KTAS) it is about 0.19 kt/s of indicated speed per degree.

Starting from 250 KIAS at 220 t and holding a 10° flight path with thrust frozen at the level-flight setting, the A350 reaches:
- green dot after about 11 s;
- VLS(clean) after about 22 s;
- an estimated α-prot speed after about 27 s;
- VS1g after about 34 s, having gained about 1,700–2,300 ft.

At idle, each of these comes about 25% sooner (VLS about 17 s, α-prot about 20 s). The result barely depends on the polar (game vs recommended within about 1 s) because gravity dominates. In the real aircraft, A/THR SPEED mode and then alpha floor (TOGA) would intervene.

### Cited Findings
- **[ACADEMIC]** Point-mass along-path equation `m·dV/dt = T − D − m·g·sin γ`, as used with the OpenAP thrust and drag models. — [OpenAP thrust.py](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/thrust.py); [OpenAP drag.py](https://github.com/TUDelft-CNS-ATM/openap/blob/master/openap/drag.py)
- **[FCOM-REPO]** In normal law the A350 provides AoA protection, high-speed protection, load-factor protection and pitch-attitude protection. Speedbrakes auto-retract when alpha protection activates. The PRIMs compute the characteristic speeds. — [repo FCOM extract](../../assets/fcom/summary.txt)
- **[OFFICIAL]** In A/THR, thrust is limited by lever position except in alpha floor, which commands TOGA. — [FAA SAFO 07007](https://www.faa.gov/sites/faa.gov/files/other_visit/aviation_industry/airline_operators/airline_safety/SAFO07007.pdf)

### Inferences
- **[COMPUTED]** g·sin γ per flight-path angle: 1° → 0.33 kt/s; 2° → 0.67; 3° → 1.00; 5° → 1.66; 10° → 3.31 kt/s (TAS).
- **[COMPUTED, point-mass integration]** Pitch-up scenario:
  - Setup: 220 t, start at 250 KIAS level, then hold γ constant. Lift = W·cos γ. Altitude and density are integrated. Thrust is frozen at the level-flight trim value (≈116 kN with the recommended polar, ≈134 kN with the game polar) or set to idle.
  - Thresholds, KEAS:
    - GD = V_md ≈ 213 (recommended polar) / 210 (game polar)
    - VLS clean = 1.23·VS1g = 180
    - Vα-prot ≈ 1.13·VS1g = 166 (estimate)
    - Vα-max ≈ 1.04·VS1g = 152 (estimate)
    - VS1g = 146 (CLmax 1.4)

  Results are time in s (altitude gained in ft) to reach each threshold:

  | Start | γ | Thrust | → GD | → VLS | → α-prot | → α-max | → VS1g |
  |---|---|---|---|---|---|---|---|
  | FL100, recommended polar | 10° | trim | 11.4 (900) | 22.5 (1,660) | 27.5 (1,960) | 31.9 (2,210) | 33.9 (2,310) |
  | FL100, recommended polar | 10° | idle | 8.8 (700) | 17.5 (1,280) | 21.3 (1,510) | 24.7 (1,700) | 26.2 (1,780) |
  | FL100, recommended polar | 5° | trim | 22.7 (900) | 45.1 (1,670) | 54.8 (1,970) | 63.3 (2,210) | 66.9 (2,300) |
  | FL100, recommended polar | 5° | idle | 14.4 (570) | 28.5 (1,050) | 34.6 (1,240) | 40.0 (1,390) | 42.3 (1,450) |
  | 3,000 ft, recommended polar | 10° | trim | 10.8 (770) | 21.0 (1,390) | 25.5 (1,640) | 29.5 (1,840) | 31.3 (1,920) |
  | 3,000 ft, recommended polar | 10° | idle | 8.3 (590) | 16.2 (1,070) | 19.7 (1,260) | 22.8 (1,410) | 24.1 (1,480) |
  | FL100, game polar | 10° | trim | 12.5 | 22.6 | 27.6 | 32.1 | 34.0 |
  | FL100, game polar | 10° | idle | 9.4 | 16.9 | 20.7 | 24.0 | 25.4 |

  Average decay is about 3.1–3.3 KIAS/s at trim thrust and about 4.0–4.2 KIAS/s at idle.
- **[COMPUTED]** Even with full CL-detent thrust (≈302 kN at FL100 / 250 kt), the sustainable flight-path angle is only (302 − 116)/2,157 ≈ 0.086 → about 4.9° at 250 kt. A 10° path still decays at about 1.7 kt/s with A/THR at CLB.

  In the game, `750·σ` = 554 kN at FL100 gives a sustainable angle of about 11° ((554 − 134)/2,157). The game aircraft can therefore hold a 10° climb at 250 kt for thousands of feet, until σ-lapse catches up. This is the most visible realism error the energy check exposes.
- **[COMPUTED]** Energy-trade rule (h = V·ΔV/g, independent of type, so the same as for the A320): 10 kt of speed is worth about:
  - 125 ft at 140 KTAS;
  - 255 ft at 290 KTAS (250 KIAS at FL100);
  - 435 ft at 490 KTAS.
- **[COMPUTED]** At FL350 / M0.85 / 220 t with the recommended polar: thrust margin about 34 kN gives γ_max ≈ 0.9°. Each additional degree costs 0.33 KTAS/s (≈0.19 KIAS/s). Pitching up 3° at cruise thrust therefore loses about 0.7 KTAS/s.

### Gaps
- The Vα-prot / Vα-max ratios to VS1g for the A350, and the alpha-floor trigger AoA, were not found; the 1.13/1.04 factors are placeholders.
- No flight-test or FCTM speed-decay data for the A350 was found to validate the integration. The physics itself is standard.
