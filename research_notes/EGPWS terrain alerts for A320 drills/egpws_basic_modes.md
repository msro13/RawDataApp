# EGPWS basic GPWS Modes 1-5 (Honeywell MK V / MK VII, A320 family) - simulation-grade envelopes

Source key:
- **[HPG]** Honeywell, *Mark V and Mark VII EGPWS Pilot's Guide*, P/N 060-4241-000 Rev H (Aug 2011) — https://skybrary.aero/sites/default/files/bookshelf/3364.pdf (envelope graphs are images; only the text values could be extracted)
- **[FG]** FlightGear `mk_viii.cxx` "Honeywell MK VIII EGPWS emulation" (J.-Y. Lefort, 2005-06), which codes the envelopes as straight-line equations and cites the Honeywell pilot guide [PILOT], product spec [SPEC] and install manual [INSTALL] — https://raw.githubusercontent.com/FlightGear/flightgear/next/src/Instrumentation/mk_viii.cxx. The MK VIII is the business/regional sibling of the MK V/VII and uses the same basic-mode envelope logic. The "air transport" configuration (aircraft mode types 254/255) matches every number the Honeywell guide gives in text (4A 190 kt/500 ft, 4B 159 kt/245 ft, 1000 ft cap at 250 kt, 2450 ft Mode 1 ceiling), so it is the best publicly available numeric model. It is an **open-source re-implementation, not Honeywell data**. Treat line equations as close approximations of the Honeywell graphs.
- **[TSO]** FAA TSO-C151c — https://skybrary.aero/sites/default/files/bookshelf/4189.pdf
- **[FBW]** FlyByWire A32NX docs (simulator community, based on FCOM). GPWS panel: https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-briefing/flight-deck/ovhd/gpws/. Glareshield/ILCP: https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-briefing/flight-deck/front/ilcp/
- **[TAP]** A320 lights/switches summary (forum archive) — https://www.theairlinepilots.com/forumarchive/a320/a320-lights-switches.pdf

Sign conventions below: descent rate (SR) and closure rate (CR) are positive numbers in fpm. RA is radio altitude in ft. "Dots" are glideslope deviation, positive meaning below the beam.

## Mode 1 - Excessive descent rate (SINK RATE / PULL UP)

### Takeaway
The outer (caution) boundary is a straight line from about **10 ft RA / 964 fpm** to **2,450 ft RA / ~5,000 fpm**. The inner PULL UP (warning) boundary has two segments: **10 ft / ~1,464 fpm → 284 ft / ~1,710 fpm → 2,450 ft / 7,125 fpm** ([FG] air-transport equations). Your suggested "~10 ft / ~1,560 fpm" outer point was **not** confirmed. In [FG], 964 fpm at 10 ft is the outer point, and roughly 1,460-1,560 fpm at low RA is the inner PULL UP boundary.

### Cited Findings
- Outer boundary: caution light and "SINK RATE, SINK RATE". It repeats for each additional 20% degradation (in altitude). Inner boundary: warning lights and a continuous "PULL UP". Above the glideslope beam the outer boundary is desensitized. — [HPG](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf)
- Steep Approach (A318/319/320/321, software -226/-003 or later): Mode 1 is disabled below 130 ft. — [HPG](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf)
- SINK RATE condition in [FG]: `RA > min_agl (10 ft)` AND `RA < 2450` AND `RA < -572 + 0.6035 × (SR − bias)`. Equivalently, SR_trigger = (RA + 572) / 0.6035 + bias. — [FG](https://raw.githubusercontent.com/FlightGear/flightgear/next/src/Instrumentation/mk_viii.cxx)
  - Computed points (bias 0): 10 ft → 964 fpm; 100 ft → 1,113; 500 ft → 1,776; 1,000 ft → 2,605; 2,450 ft → 5,007 fpm.
- PULL UP condition in [FG], air-transport type: below 284 ft, `RA < -1620 + 1.1133 × SR`; from 284 to 2,450 ft, `RA < -400 + 0.4 × SR`; lower limit 10 ft. — [FG](https://raw.githubusercontent.com/FlightGear/flightgear/next/src/Instrumentation/mk_viii.cxx)
  - Computed points: 10 ft → 1,464 fpm; 100 ft → 1,545; 284 ft → 1,710; 1,000 ft → 3,500; 2,450 ft → 7,125 fpm.
- [FG] alternative (MK VIII regional/turboprop types 0-4): lower limit 50 ft. PULL UP from 50 ft/1,500 fpm to 346 ft/~1,765 fpm (`RA < -1625.47 + 1.1167 SR`), then `RA < 0.1958 SR` up to 1,958 ft (≈10,000 fpm). Not the A320 set. Listed so the writer can see how the envelope varies by type. — [FG](https://raw.githubusercontent.com/FlightGear/flightgear/next/src/Instrumentation/mk_viii.cxx)
- Glideslope bias on the SINK RATE boundary in [FG]: when above the beam (dots < 0), add 150 fpm per dot, capped at +300 fpm at 2 or more dots above. The bias scales linearly to 0 between 100 ft and 0 ft RA. Steep-approach bias is +500 fpm (sink rate) and +200 fpm (pull up). Flap-override bias is +300 fpm (regional types only). — [FG](https://raw.githubusercontent.com/FlightGear/flightgear/next/src/Instrumentation/mk_viii.cxx)
- Timing in [FG]: SINK RATE sets after 0.8 s inside the envelope. It repeats when time-to-impact (RA/SR) drops to ≤80% of the value at the last call. Citing [SPEC] 6.2.1, at least one "SINK RATE" must play before PULL UP. If none has played, PULL UP comes after a 0.2 s delay. PULL UP then loops continuously. — [FG](https://raw.githubusercontent.com/FlightGear/flightgear/next/src/Instrumentation/mk_viii.cxx)
- Descent rate is barometric altitude rate in both [FG] (`barometric_altitude_rate`) and the HPG description. — [FG](https://raw.githubusercontent.com/FlightGear/flightgear/next/src/Instrumentation/mk_viii.cxx)
- Lamps: Mode 1 SINK RATE is a caution and Mode 1 PULL UP is a warning. — [FG](https://raw.githubusercontent.com/FlightGear/flightgear/next/src/Instrumentation/mk_viii.cxx); [HPG](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf)

### Inferences
- For a 3° ILS at ~140 kt GS (~750 fpm), SINK RATE needs >~1,100 fpm at 100 ft and >~1,780 fpm at 500 ft. Normal approaches never trigger it. A drill could set ~1,800-2,000 fpm at 500-700 ft to get SINK RATE, and >~2,500 fpm at 500 ft to get PULL UP (500 ft needs SR > 2,250 fpm on the upper PULL UP line).
- On the A320 all Mode 1-4 alerts light the same red GPWS light (see the Mode 5 section), so the caution/warning split is aural only (SINK RATE vs PULL UP).

### Gaps
- The exact Honeywell MK V/VII graph points (the guide's Mode 1 figure) could not be extracted, because the figures are images. The "1,560 fpm" and "5,000 fpm" figure labels were not verified in text.
- The RTCA DO-161A envelope (which TSO-C151 references) is paywalled and was not accessed. TSO-C151c itself contains no Mode 1-5 numbers. — [TSO](https://skybrary.aero/sites/default/files/bookshelf/4189.pdf)

## Mode 2 - Excessive terrain closure rate (TERRAIN TERRAIN / PULL UP)

### Takeaway
Mode 2A (flaps not in landing configuration) uses closure rate vs RA. The boundary runs from about **30 ft / ~2,040 fpm to 1,220 ft / ~3,550 fpm**, then a shallower line to **~1,650 ft / 5,730 fpm**. The upper limit rises with airspeed to 2,450 ft / ~9,800 fpm. With TAD enabled the upper limit is cut to **1,250 ft (950 ft on -218 and later)**. Mode 2B (landing flaps, ILS within 2 dots, or first 60 s after takeoff) uses the same lower line, capped at **789 ft (~3,000 fpm)**. With landing flaps, its lower limit is 200-600 ft depending on descent rate.

### Cited Findings
- 2A is used in climbout, cruise and initial approach (flaps not in landing, not on the glideslope centerline). It gives the caution "TERRAIN, TERRAIN", then the warning "PULL UP". The upper envelope expands with airspeed from 220 to 310 kt. With TAD (-210 and later) the upper limit is 1,250 ft, or 950 ft in -218 and later. — [HPG](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf)
- 2B is selected by landing flaps, by an ILS with G/S and LOC deviation under 2 dots, or during the first 60 s after takeoff. With TAD (-210+) it is also selected within 5 NM (10 NM in -218+) and 3,500 ft of the destination airport. With gear AND flaps in landing configuration, "PULL UP" is suppressed and "TERRAIN" repeats until the aircraft exits the envelope. Otherwise it gives "TERRAIN, TERRAIN" then "PULL UP". — [HPG](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf)
- After exiting 2A, the visual alert stays on (with "TERRAIN") until 300 ft of barometric altitude gain, 45 s, or landing flaps/flap override. — [HPG](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf); same values in [FG](https://raw.githubusercontent.com/FlightGear/flightgear/next/src/Instrumentation/mk_viii.cxx)
- [FG] 2A equations: below 1,220 ft, `RA < -1579 + 0.7895 × CR`. Above 1,220 ft, `RA < 522 + 0.1968 × CR`, up to an airspeed-dependent ceiling. That ceiling is 1,650 ft at ≤ airspeed1, 2,450 ft at ≥ airspeed2, and linear between them (+8.9 ft/kt). Air-transport types: 190/280 kt. Regional types: 220/310 kt. HPG says 220→310 kt. — [FG](https://raw.githubusercontent.com/FlightGear/flightgear/next/src/Instrumentation/mk_viii.cxx)
  - Computed points: 30 ft → 2,038 fpm; 500 ft → 2,633; 1,220 ft → 3,546; 1,650 ft → 5,732; 2,450 ft → 9,797 fpm.
- [FG] 2B: the same `RA < -1579 + 0.7895 × CR` line, with an upper limit of RA < 789 ft (≈2,999 fpm). Lower limit: 30 ft if flaps are not down. With flaps down it is 200 ft when baro descent < 400 fpm, 600 ft when > 1,000 fpm, and linear between them (`-66.777 + 0.667 × SR`). — [FG](https://raw.githubusercontent.com/FlightGear/flightgear/next/src/Instrumentation/mk_viii.cxx)
- [FG] closure-rate computation: CR = (low-pass-filtered RA rate) + (high-pass-filtered baro rate). The RA rate is clamped by configuration:
  - ILS within ±2 dots, gear and flaps down: −1,000..3,000 fpm.
  - ILS within ±2 dots, gear or flaps down: 0..4,000 fpm.
  - ILS within ±2 dots, clean: 1,000..5,000 fpm.
  - No ILS, gear and flaps down: 0..4,000 fpm.
  - No ILS, gear or flaps down: 1,000..5,000 fpm.
  - No ILS, clean: unclamped.
  — [FG](https://raw.githubusercontent.com/FlightGear/flightgear/next/src/Instrumentation/mk_viii.cxx)
- [FG] timing: "TERRAIN, TERRAIN" preface plays at once, and PULL UP follows after the preface has finished and 1 s more in the envelope. PULL UP loops. In landing configuration only "TERRAIN" loops. Lamps: the preface/TERRAIN is a caution and PULL UP is a warning. — [FG](https://raw.githubusercontent.com/FlightGear/flightgear/next/src/Instrumentation/mk_viii.cxx)
- A320 summary: the outer envelope gives "terrain, terrain" and the inner gives "pull up". 2B covers approach and the 60 s after takeoff (user-made flashcards, not authoritative). — [Brainscape](https://brainscape.com/flashcards/a320-egpws-17488930/packs/21295983)

### Inferences
- On a stabilized ILS in landing configuration (CONF FULL, gear down, within 2 dots), Mode 2 is effectively 2B with PULL UP suppressed. The RA-rate clamp of 3,000 fpm means only rising terrain under the approach path (or a high descent rate below ~789 ft) will trigger "TERRAIN". For a training game, 2B "TERRAIN" fits a scenario like terrain rising under the final approach with descent rate above ~1,000 fpm at 600-780 ft.
- Because A320s normally have TAD, using the 1,250 ft (or 950 ft for newer software) 2A ceiling is more realistic than 2,450 ft. Which software standard to model is a design choice.

### Gaps
- Exact Honeywell 2A/2B graph points were not textually confirmed. The [FG] line values (2,038/3,546/5,732/9,797 fpm; 789 ft) are an emulation.

## Mode 3 - Altitude loss after takeoff / go-around (DON'T SINK)

### Takeoff
"DON'T SINK, DON'T SINK" (caution) is given when barometric altitude is lost after takeoff or go-around with gear or flaps not in landing configuration. It repeats with each further 20% degradation and clears on a positive climb. In [FG] the air-transport envelope runs from 30 ft to 1,500 ft RA, with allowed loss ≈ **5.4 + 0.092 × RA** ft (≈8 ft at 30 ft, ≈97 ft at 1,000 ft, ≈143 ft at 1,500 ft).

### Cited Findings
- Caution lights and "DON'T SINK, DON'T SINK", repeated with each 20% altitude degradation. The alert clears when a positive rate of climb is established. The fetched summary of the guide also reported "active below 245 ft AGL (150 ft on some types)", but that is likely a mis-extraction mixed with Mode 4B (see Gaps). — [HPG](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf)
- Mode 3 applies after takeoff or go-around with gear or flaps not in landing configuration. — [Brainscape](https://brainscape.com/flashcards/a320-egpws-17488930/packs/21295983); [FG](https://raw.githubusercontent.com/FlightGear/flightgear/next/src/Instrumentation/mk_viii.cxx)
- [FG] air-transport: min 30 ft, max 1,500 ft RA, allowed loss = 5.4 + 0.092 × RA. Regional: min 50 ft, max 925 ft (815 with flap override), allowed loss 5.4 + 0.092 × RA (+5 ft above 700 ft), or 9 + 0.184 × RA with flap override. Altitude loss is measured from the barometric altitude where descent started. The alert repeats when the loss exceeds the limit plus a further 20% × RA step. — [FG](https://raw.githubusercontent.com/FlightGear/flightgear/next/src/Instrumentation/mk_viii.cxx)
- TSO-C151c names the Mode 3 caution aural "Don't Sink". — [TSO](https://skybrary.aero/sites/default/files/bookshelf/4189.pdf)

### Inferences
- Mode 3 does not fire on an ILS approach, but it is relevant to a go-around drill: if the aircraft sinks after TOGA before the landing configuration is cleaned up.

### Gaps
- The Mode 3 upper limit stated by Honeywell for MK V/VII air transport is unconfirmed (the extraction said 245/150 ft, while [FG] says 1,500 ft). Treat 1,500 ft as an estimate.

## Mode 4 - Unsafe terrain clearance (TOO LOW GEAR / TOO LOW FLAPS / TOO LOW TERRAIN)

### Takeaway
- **4A** (gear up): "TOO LOW GEAR" below **500 ft RA at < 190 kt**. Above 190 kt it becomes "TOO LOW TERRAIN", with the floor rising linearly from 500 ft at 190 kt to **1,000 ft at 250 kt**.
- **4B** (gear down, flaps not landing): "TOO LOW FLAPS" below **245 ft at < 159 kt**. Above 159 kt it becomes "TOO LOW TERRAIN", rising from 245 ft at 159 kt to 1,000 ft at 250 kt.
- All Mode 4 alerts are cautions.
- On the A320, **FLAP MODE OFF** inhibits the flap part of Mode 4 (flap override). **LDG FLAP 3 ON** makes CONF 3 count as landing flaps, so no TOO LOW FLAPS occurs in CONF 3.

### Cited Findings
- 4A (gear and flaps up): above 190 kt and below 1,000 ft AGL, "TOO LOW TERRAIN", with the threshold ramping from 500 ft at 190 kt to 1,000 ft at 250 kt. Below 500 ft AGL and < 190 kt, "TOO LOW GEAR". The upper limit can drop from 1,000 to 800 ft above 250 kt after a sudden radio altitude change (overflying another aircraft). — [HPG](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf)
- 4B (gear down, flaps not landing): above 159 kt (185 kt for the 747-8), "TOO LOW TERRAIN", ramping from 245 ft at 159 kt to 1,000 ft at 250 kt. Below 245 ft and < 159 kt, "TOO LOW FLAPS". Turboprops and some turbofans use 150 ft / < 148 kt. Flap Override silences the alert. — [HPG](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf)
- 4C (takeoff/go-around, gear or flaps not landing): a Minimum Terrain Clearance (MTC) floor builds from 0 to 75% of RA (15 s average) and never decreases. It is capped at 500 ft below 190 kt, rising linearly to 1,000 ft at 250 kt. "TOO LOW TERRAIN" sounds when RA falls below MTC. — [HPG](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf)
- [FG] air-transport config: 4A {190 kt, 250 kt, 500 ft, floor = −1083 + 8.333 × IAS, cap 1,000 ft}; 4B {159 kt, 250 kt, 245 ft, same line, cap 1,000 ft}. 4B is used if gear OR flaps are down; otherwise 4A. Mode 4 is active above 30 ft and not in the takeoff phase. Repeats come at each further 20% loss of the floor height, and there are no repeats below 30 ft. — [FG](https://raw.githubusercontent.com/FlightGear/flightgear/next/src/Instrumentation/mk_viii.cxx)
- Lamps: all Mode 4 alerts are caution. — [FG](https://raw.githubusercontent.com/FlightGear/flightgear/next/src/Instrumentation/mk_viii.cxx)
- A320 FLAP MODE pb (OFF) inhibits Mode 4 "too low flaps". LDG FLAP 3 pb (ON) inhibits the Mode 4 warning in flaps 3, used for landings with flaps 3 (single-engine, windshear, direct law). — [TAP](https://www.theairlinepilots.com/forumarchive/a320/a320-lights-switches.pdf); [FBW](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-briefing/flight-deck/ovhd/gpws/) (FBW: "LDG FLAP 3: inhibits mode 4 when in FLAPS CONFIG 3", and "FLAPS...3" appears in the ECAM LDG MEMO)
- A320 aural sequence for 4A: "too low terrain", then "too low gear" (flashcards, not authoritative). — [Brainscape](https://brainscape.com/flashcards/a320-egpws-17488930/packs/21295983)

### Inferences
- On the A320, "landing flaps" for EGPWS is normally CONF FULL. CONF 3 counts only when LDG FLAP 3 is selected ON. A drill that lands in CONF 3 without pressing LDG FLAP 3 should get "TOO LOW FLAPS" below 245 ft RA when IAS is < 159 kt.
- FLAP MODE OFF (flap override) also makes the system treat flaps as landing for Mode 2 (selects 2B), per the [FG] logic (flap override counts as flaps down). This is an emulation detail.

### Gaps
- No primary Airbus FCOM text was retrieved. The A320 pushbutton behaviour comes from secondary summaries (FBW, forum archive).

## Mode 5 - Below glideslope (GLIDE SLOPE)

### Takeaway
- **Soft** "GLIDESLOPE" at about half volume: ≥ **1.3 dots** low, below **1,000 ft RA**, down to 30 ft. The repeat rate rises with each 20% increase in deviation.
- **Hard** "GLIDESLOPE GLIDESLOPE" at full volume: ≥ **2 dots** low, below **300 ft**, repeated every ~3 s.
- Both are desensitized below 150 ft.
- On the A320, Mode 5 lights the **amber G/S** light, not the red GPWS light. It is cancelled by pressing the GPWS/G/S pb, or inhibited by the overhead G/S MODE pb. It is a caution only.

### Cited Findings
- Soft alert: below 1,000 ft RA and ≥ 1.3 dots below the beam. "GLIDESLOPE" at half volume, with the repetition rate increasing as deviation grows (per 20%). Hard alert: below 300 ft RA and ≥ 2 dots. A louder "GLIDESLOPE, GLIDESLOPE" every 3 s. Caution lights stay on until deviation is < 1.3 dots. Both are desensitized below 150 ft AGL. Upper limit: 1,000 ft when descending > 500 fpm, reduced to a minimum of 500 ft when descending < 500 fpm. Localizer: alerts only within 2 dots LOC (between 500 and 1,000 ft), with gear and flaps selected. Glideslope Cancel works below 2,000 ft and auto-resets below 50 ft or above 2,000 ft (1,000 ft on current Boeing). — [HPG](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf)
- [FG] soft equations: dots > 1.3. Above 150 ft, upper limit = 1,000 ft if baro descent > 500 fpm, 500 ft if level or climbing, else 500 + SR. Below 150 ft, an alert only if RA > 243 − 71.43 × dots (needs ≈2.98 dots at 30 ft). Repeat: thresholds step by +20% of 1.3 dots (1.56, 1.82, 2.08...). — [FG](https://raw.githubusercontent.com/FlightGear/flightgear/next/src/Instrumentation/mk_viii.cxx)
- [FG] hard equations: 30 < RA < 300 and dots > 2. Below 150 ft, it also needs RA > 293 − 71.43 × dots (≈3.68 dots at 30 ft). Hard and soft each need 0.8 s in the envelope before sounding. Hard loops. Enable conditions: gear down, not backcourse, LOC within 2 dots (or RA < 500), not in takeoff unless flaps down, and not cancelled. — [FG](https://raw.githubusercontent.com/FlightGear/flightgear/next/src/Instrumentation/mk_viii.cxx)
- Lamp format 1 sends Mode 5 to amber and all other alerts to red. Format 2 sends PULL UP alerts to red and all cautions to amber. — [HPG](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf)
- A320 glareshield GPWS / G/S pb:
  - Red **GPWS** light: GPWS Modes 1-4 and TAD/TCF alerts.
  - Amber **G/S** light: Mode 5, with the "GLIDE SLOPE" aural.
  - Pressing the pb cancels the G/S light and the soft or loud aural.
  - On the ground, a short press tests some alerts and a long press tests all of them.
  — [FBW ILCP](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-briefing/flight-deck/front/ilcp/)
- A320 overhead G/S MODE pb OFF inhibits Mode 5. — [FBW](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-briefing/flight-deck/ovhd/gpws/); [TAP](https://www.theairlinepilots.com/forumarchive/a320/a320-lights-switches.pdf)
- Pilot report: an A320 still gave "GLIDESLOPE" during a sidestep with a valid ILS tuned. The poster recommends G/S MODE OFF or retuning the ILS. — [PPRuNe](https://www.pprune.org/questions/558978-gs-mode-inhibit-a320.html)

### Inferences
- Lamp format on the A320 corresponds to "format 1" (Mode 5 amber, everything else red), based on the FBW description.
- Volume: the soft alert is about −6 dB ("half volume") relative to the hard alert, per HPG. The exact dB value is an estimate.

### Gaps
- No Airbus FCOM primary text confirming the amber/red split was retrieved. That split comes from FBW (secondary).

## Mode 6 callouts and alert priority (windshear, EGPWS, TCAS)

### Takeaway
Honeywell's aural priority runs: windshear, then Mode 1/2 PULL UP, then TERRAIN, then the look-ahead terrain alerts, then MINIMUMS, then TOO LOW TERRAIN, then altitude callouts, then TOO LOW GEAR, then TOO LOW FLAPS, then SINK RATE, then DON'T SINK, then GLIDESLOPE, then BANK ANGLE. TCAS is lower than both, but that last point is industry convention and was not sourced here.

### Cited Findings
- Aural priority (highest first):
  1. Windshear (Mode 7)
  2. "PULL UP" (Modes 1, 2)
  3. "TERRAIN TERRAIN" (2)
  4. V1 / engine-fail callouts (where fitted)
  5. Terrain/obstacle look-ahead messages
  6. "MINIMUMS" (6)
  7. "TOO LOW TERRAIN" (4, TCF)
  8. Altitude callouts (6)
  9. "TOO LOW GEAR" (4A)
  10. "TOO LOW FLAPS" (4B)
  11. "SINK RATE" (1)
  12. "DON'T SINK" (3)
  13. "GLIDESLOPE" (5)
  14. "BANK ANGLE" (6)
  15. Monitor messages, then RAAS

  — [HPG](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf)
- RAAS advisories rank lower than any EGPWS terrain-related alert, including RA callouts. — [HPG](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf)
- [FG] implements the same order (citing [SPEC] 6.9.2). It also has a special rule: while a SINK RATE voice is inhibited but its lamp is on, Mode 5 GLIDESLOPE may sound (citing [SPEC] 6.2.1). — [FG](https://raw.githubusercontent.com/FlightGear/flightgear/next/src/Instrumentation/mk_viii.cxx)
- Mode 6 altitude callouts: 2,500 to 5 ft AGL, plus DH-related callouts (e.g. "MINIMUMS"; DH+80/+100/+50 options depending on type). Volume can be reduced 3 or 6 dB. Air-transport BANK ANGLE: basic 40° above 150 ft, with options for 35/40/45°. — [HPG](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf)
- Basic modes on the A320 work from 30 to 2,450 ft RA. — [FBW](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-briefing/flight-deck/ovhd/gpws/)
- TSO-C151c Table 4-1 wording: Mode 1 caution "Sink Rate", warning "Pull-Up"; Mode 3 caution "Don't Sink". — [TSO](https://skybrary.aero/sites/default/files/bookshelf/4189.pdf)

### Inferences
- For an ILS drill, the realistic stack is:
  - If Mode 5 and SINK RATE overlap, "SINK RATE" sounds first and GLIDESLOPE fills the gaps.
  - "MINIMUMS" and altitude callouts outrank TOO LOW GEAR/FLAPS, SINK RATE and GLIDESLOPE.
  - PULL UP and TERRAIN preempt everything except windshear.
- **Unverified / estimate:** on the A320, RA auto-callouts ("ONE HUNDRED", "FIFTY"..., "RETARD") are generated by the FWC rather than the EGPWS Mode 6. TCAS aural alerts are inhibited or ranked below windshear and GPWS/TAWS alerts. No source for either point was found in this session.

### Gaps
- No primary source for the A320 windshear > TAWS > TCAS priority or for TCAS RA inhibition during GPWS alerts. The Airbus Safety First TCAS article does not cover it ([Airbus](https://safetyfirst.airbus.com/safe-handling-of-tcas-alerts/amp)).
- Exact repeat interval (in seconds) for the soft GLIDESLOPE was not published in text. Only "faster as deviation increases (per 20%)" is given.
