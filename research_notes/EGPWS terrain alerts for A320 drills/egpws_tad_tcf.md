# Honeywell EGPWS Enhanced Functions (TAD look-ahead, TCF/RFCF) on the A320 family, for approach CFIT drills

Main primary source: Honeywell *Mark V and Mark VII EGPWS Pilot's Guide*, 060-4241-000 Rev H (Aug 2011), hosted by SKYbrary ([3364.pdf](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf)). Another copy of a Honeywell EGPWS pilot guide (an older revision, same content family) is at [uni-lj EGPWS.pdf](https://antena.fe.uni-lj.si/literatura/Razno/Avionika/radar/EGPWS.pdf). The guide says the AFM takes precedence and that specifics vary by installation, software version (-210, -218, -226...) and audio menu. No Airbus FCOM DSC-34 text was directly retrievable. A320-specific items come from secondary sources (training flashcards, FlyByWire docs, AviationHunt) and are flagged as such.

## 1. TAD look-ahead caution and warning envelope (time, distance, floor, width, near-airport behaviour)

### Takeaway
Caution is about 60 s before projected terrain conflict and warning about 30 s before. The envelope is a ribbon ahead of the aircraft, 1/4 NM wide at the start and spreading ±3° (more in turns). Its look-down and floor scale with flight-path angle and with altitude above the nearest/destination runway, which makes it less sensitive close to the runway. Honeywell does not publish an exact floor/clearance table.

### Cited Findings
- Terrain caution is typically given about **60 seconds** before projected terrain conflict. It **repeats every 7 seconds** while the conflict remains in the caution area. — [Honeywell MK V/VII Pilot's Guide (SKYbrary 3364)](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf)
- Terrain warning is typically given about **30 seconds** before projected conflict. — [Honeywell Pilot's Guide](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf); same 60 s / 30 s in [A320 EGPWS flashcards](https://brainscape.com/flashcards/a320-egpws-17488930/packs/21295983)
- Obstacle caution is about 60 s and obstacle warning about 30 s from the obstacle. Obstacles 100 ft or shorter are not in the obstacle database. — [A320 EGPWS flashcards (secondary)](https://brainscape.com/flashcards/a320-egpws-17488930/packs/21295983)
- Ribbon (envelope) width starts at **1/4 NM** and extends laterally at **±3°**, more when turning. Look-down and look-up angles are a function of flight-path angle; no fixed numbers are given. — [Honeywell Pilot's Guide (uni-lj copy)](https://antena.fe.uni-lj.si/literatura/Razno/Avionika/radar/EGPWS.pdf); [3364](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf)
- Look-ahead distance is a function of groundspeed. From -210 the look-ahead was improved to give a 60 s warning up to **8 NM** at about 300 kt or more (previously 30 s or up to **4 NM**). In -218 and later, look-ahead distance increased by **12.5%**. — [Honeywell Pilot's Guide](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf)
- The look-down distance and floor depend on the aircraft's altitude relative to the nearest or destination runway. This reduces the envelope near the runway to avoid nuisance alerts. No numeric table is given. — [Honeywell Pilot's Guide (uni-lj copy)](https://antena.fe.uni-lj.si/literatura/Razno/Avionika/radar/EGPWS.pdf)
- TAD/TCF should be inhibited (TERR pb OFF) within 15 NM of an approach to an airport that is not in the database. — [Honeywell Pilot's Guide (uni-lj copy)](https://antena.fe.uni-lj.si/literatura/Razno/Avionika/radar/EGPWS.pdf)
- Terrain database resolution: en route 3.0 NM; within 22 NM of airports 0.5 NM; within 6 NM of airports 0.25 NM. This is a simulator re-implementation that follows Honeywell, not an OEM source. — [FlyByWire SimBridge terrain guide](https://docs.flybywiresim.com/simbridge/simbridge-feature-guides/terrain/)

### Inferences
- For a simulator, a practical model is: caution when terrain or obstacle cells within the ribbon intersect the projected path, less a clearance floor, within T = 60 s × GS. Warning uses T = 30 s × GS. On approach at about 140–160 kt GS, that is roughly 2.3–2.7 NM for caution and 1.2–1.3 NM for warning. These are **estimates** from time × groundspeed; Honeywell adds minimum and maximum distances.
- The clearance floor below the aircraft is not published. Honeywell patents and training material describe it as varying with altitude above the runway, roughly a few hundred feet en route and decreasing toward the runway. **Estimate:** use about 700 ft en route, about 400 ft in the terminal area, and reduce linearly to about 100 ft within a few NM of the runway. This is a design assumption, not sourced.
- Near the destination runway, TAD is desensitised and TCF becomes the main premature-descent protection. A drill showing "TERRAIN AHEAD" on short final should involve a genuine terrain or obstacle conflict, such as a hill under an offset or early-descent path, not flat terrain short of the runway.

### Gaps
- No public numeric look-down angle, look-up angle, or terrain floor / required clearance (the vertical buffer below the flight path) for TAD.
- The exact minimum and maximum look-ahead distances, and the turn-widening law, are not published.

## 2. Aural messages, repetition, and A320 cockpit indications

### Takeaway
Honeywell offers two aural sets for look-ahead alerts: "CAUTION TERRAIN / TERRAIN TERRAIN PULL UP" and "TERRAIN AHEAD / TERRAIN AHEAD PULL UP". A320-family training material uses "TERRAIN AHEAD" and "TERRAIN AHEAD, PULL UP", and the obstacle equivalents. Caution repeats every 7 s. "PULL UP" is continuous while in the warning area. The terrain display pops up on both NDs automatically.

### Cited Findings
- Honeywell message options:
  - Caution: "CAUTION TERRAIN, CAUTION TERRAIN" or "TERRAIN AHEAD, TERRAIN AHEAD"; "CAUTION OBSTACLE, CAUTION OBSTACLE" or "OBSTACLE AHEAD, OBSTACLE AHEAD".
  - Warning: "TERRAIN, TERRAIN, PULL UP" or "TERRAIN AHEAD, PULL UP"; "OBSTACLE, OBSTACLE, PULL UP" (or the "OBSTACLE AHEAD, PULL UP" variant).
  - "PULL UP" may be preceded by "WHOOP WHOOP" depending on the audio menu.
  — [Honeywell Pilot's Guide](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf); [uni-lj copy](https://antena.fe.uni-lj.si/literatura/Razno/Avionika/radar/EGPWS.pdf)
- "PULL UP" repeats continuously while the aircraft is in the warning area. Caution repeats every 7 s. — [Honeywell Pilot's Guide (uni-lj copy)](https://antena.fe.uni-lj.si/literatura/Razno/Avionika/radar/EGPWS.pdf)
- A320: predictive terrain caution is "TERRAIN AHEAD"; predictive warning is "TERRAIN AHEAD, PULL UP". Aural volume is always maximum, regardless of the volume knob. — [A320 EGPWS flashcards (secondary, FCOM-derived)](https://brainscape.com/flashcards/a320-egpws-17488930/packs/21295983)
- A320 glareshield lights for basic Mode 2: the first envelope ("TERRAIN TERRAIN") lights the amber **GPWS** lights; the second envelope ("PULL UP") lights the red **PULL UP** lights. — [A320 EGPWS flashcards](https://brainscape.com/flashcards/a320-egpws-17488930/packs/21295983)
- A320 ND terrain alert texts: "TERR REDUCE RANGE" appears if the ND range is 160 or 320 NM during a terrain alert; "TERR CHANGE MODE" appears in PLAN mode during an alert. Both are red for a warning and amber for a caution. — [A320 EGPWS flashcards](https://brainscape.com/flashcards/a320-egpws-17488930/packs/21295983)
- Auto pop-up: if a predictive caution or warning occurs while TERR ON ND is off, terrain displays on both NDs automatically and the ON light comes on. If terrain was shown automatically, pressing the pb removes it. — [AviationHunt A320 TERR ON ND](https://www.aviationhunt.com/?p=5875); [FlyByWire ND docs](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-briefing/flight-deck/front/nd/)
- Honeywell generic: the display can pop up automatically on caution or warning, with auto-range typically 10 NM. — [Honeywell Pilot's Guide (uni-lj copy)](https://antena.fe.uni-lj.si/literatura/Razno/Avionika/radar/EGPWS.pdf)
- Pilot response to a warning: aggressively apply maximum thrust (TOGA), disconnect the AP, and pitch up toward stick shaker or PLI. On the A320, that means full back stick under alpha protection. Climb until the warning stops; turn only in visual conditions. In night or IMC, respond immediately with no diagnosis. For a caution, take immediate corrective action to restore terrain clearance. — [IATA guidance on pilot response to EGPWS](https://www.iata.org/contentassets/06377898f60c46028a4dd38f13f979ad/iata_guidance_performance_assessment_of_pilot_response_to_egpws.pdf)
- In 65% of analysed terrain alerts, no terrain display had been selected. IATA measured response as pitch increase > 1.4°. — [IATA guidance](https://www.iata.org/contentassets/06377898f60c46028a4dd38f13f979ad/iata_guidance_performance_assessment_of_pilot_response_to_egpws.pdf)

### Inferences
- By analogy with Mode 2, TAD caution most likely lights the amber GPWS lights and TAD warning lights the red PULL UP lights. This is consistent with Airbus logic, but no source page above states it for TAD explicitly. **Treat as likely, unverified.**
- For a drill: give caution aural "TERRAIN AHEAD, TERRAIN AHEAD" with solid amber cells and repeat every 7 s. Escalate to "TERRAIN AHEAD, PULL UP" repeated continuously, with solid red cells and red PULL UP lights, until the path clears the envelope. For obstacles, use "OBSTACLE AHEAD" / "OBSTACLE AHEAD, PULL UP".

### Gaps
- Exact A320 FCOM DSC-34-SURV wording for the ND message, i.e. whether the ND displays "TERRAIN AHEAD" text, was not retrieved. I found no reliable source that the A320 ND shows a literal "TERRAIN AHEAD" text. Sources only confirm "TERR REDUCE RANGE" and "TERR CHANGE MODE".
- The aural pause or repeat interval for "TERRAIN AHEAD, PULL UP" (beyond "continuous") is not published.

## 3. TCF / RFCF envelope, "TOO LOW TERRAIN", and the A320 TERR pb

### Takeaway
TCF is a premature-descent floor built around every runway of 3500 ft or more in the database. It is about 245 ft AGL minimum near the runway and rises with distance through breakpoints at 4, 12 and 15 NM. Honeywell's figure labels are 400 ft and 700 ft; the exact pairing with the breakpoints is not stated in text. Penetration triggers "TOO LOW TERRAIN" once, then again for each further 20% loss of RA. RFCF adds a geometric-altitude floor up to 300 ft above field elevation for elevated runways. On the A320, the overhead GPWS **TERR** pb OFF inhibits TAD and TCF, but not basic modes 1–5.

### Cited Findings
- TCF uses the terrain database runway (hard surface, ≥ **3500 ft**). The envelope extends to infinity or until it meets another runway's envelope. — [Honeywell Pilot's Guide](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf)
- The Honeywell TCF figure shows distance breakpoints **4 NM, 12 NM, 15 NM** and heights **700 ft, 400 ft, 30 ft**. The text does not explicitly map them. — [Honeywell Pilot's Guide](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf); [uni-lj copy](https://antena.fe.uni-lj.si/literatura/Razno/Avionika/radar/EGPWS.pdf)
- From -210 there is a minimum alert height of **245 ft AGL** adjacent to the runway. — [Honeywell Pilot's Guide](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf)
- The envelope bias (inner exclusion) factor was originally 1/2–2 NM. It is typically 1/3–1 NM in -210 and later, and 1/4 NM in -218 and later with high-integrity (GPS) position. — [Honeywell Pilot's Guide](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf)
- Honeywell patent US 6,707,394 (TCF envelope about a selected runway):
  - Inner boundary K = aircraft position uncertainty + runway position uncertainty + VFOM/330. K is limited to 0.5–1.0 NM.
  - The envelope is built from the runway centre: side regions at K+L/2; end regions at K.
  - Intermediate breakpoints are at **(4+K)**, **(12+K)** and outer **(15+K)** NM from the runway end.
  - The side minimum altitude is typically **245 ft** (range 200–300 ft).
  - The alert triggers after penetration below the envelope for about **0.8–1.0 s**.
  - Position uncertainty values: GPS-FMS 0.13 NM; DME/DME 0.3 NM; VOR/DME 0.5 NM; IRS-only 6.0 NM. Runway WGS-84 0.3 NM.
  — [US 6707394](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/6707394)
- "TOO LOW TERRAIN" is used for TCF and RFCF. It sounds once on initial penetration and again for each additional 20% decrease in radio altitude. — [Honeywell Pilot's Guide](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf)
- RFCF (-210+) uses geometric altitude, not radio altitude, to protect runways on elevated terrain. The envelope extends (1.5 + Krf) NM; Krf is reduced from 1 NM to 1/2 NM in -218+ with high-integrity data. Ceiling is **300 ft above field elevation**, out to **5.0 NM** beyond the runway end. — [Honeywell Pilot's Guide](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf)
- Airbus Safety First, near-CFIT on a non-precision approach: an Airbus aircraft descended below MDA in fog and struck 25 ft power lines about 1100 m from the threshold (minimum 5 ft RA).
  - TCF could have given "TOO LOW TERRAIN", but the old software had a 1 NM desensitisation radius, so no alert came. P/N 965-1676-002 reduces it to 0.25 NM (free upgrade for Airbus types).
  - Airbus SOP for a TCF alert: in daylight with terrain in sight, adjust the flight path; at night or in IMC, go around.
  — [Airbus Safety First, "Near CFIT event during non-precision approach"](https://safetyfirst.airbus.com/app/themes/mh_newsdesk/documents/archives/near-cfit-event-during-non-precision-approach.pdf)
- A320 overhead GPWS panel:
  - **TERR** pb OFF inhibits TAD and TCF only. Basic modes 1–5 stay active. ECAM shows "NAV GPWS TERR DET FAULT". The amber FAULT light plus an ECAM caution appear if TAD/TCF fails.
  - **SYS** OFF inhibits modes 1–5. **G/S MODE** inhibits mode 5. **FLAP MODE** inhibits mode 4. **LDG FLAP 3** inhibits the flap part of mode 4 in CONF 3.
  - TERR OFF is used to avoid spurious alerts when navigation accuracy is low.
  — [FlyByWire A32NX GPWS panel](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-briefing/flight-deck/ovhd/gpws/); [A320 EGPWS flashcards](https://brainscape.com/flashcards/a320-egpws-17488930/packs/21295983)
- Related basic-mode numbers useful for the same approach drill:
  - Mode 4A threshold is 500 ft (below 190 kt) rising to 1000 ft at 250 kt.
  - Mode 4B threshold is 245 ft (below 159 kt) rising to 1000 ft at 250 kt.
  - Mode 4C minimum clearance is 75% of a 15 s-averaged RA, capped 500–1000 ft.
  - Mode 2 maximum is 950 ft AGL (789 ft within 10 NM of a runway in IATA's analysis).
  — [Honeywell Pilot's Guide (uni-lj copy)](https://antena.fe.uni-lj.si/literatura/Razno/Avionika/radar/EGPWS.pdf); [IATA guidance](https://www.iata.org/contentassets/06377898f60c46028a4dd38f13f979ad/iata_guidance_performance_assessment_of_pilot_response_to_egpws.pdf)

### Inferences
- **Estimated TCF profile for simulation** (unconfirmed mapping of Honeywell's figure labels; widely quoted in training material):
  - 0 ft (no alert) inside K (about 0.25–1 NM, version-dependent);
  - floor about 245 ft AGL near the runway (-210+);
  - ramping to **400 ft AGL at about 4 NM**;
  - then to **700 ft AGL at about 12 NM**;
  - constant 700 ft out to 15 NM and beyond, where it merges with other runways.
  - The "30 ft" label is likely the original floor value at the inner edge, before the 245 ft minimum was introduced.
- A rough linear approximation between K and 4 NM: floor ≈ 245 ft + (d − K) × (155 / (4 − K)) ft/NM. **Estimate.**
- TCF uses radio altitude (versus the envelope height above terrain), so terrain rising under the approach path can trigger it. RFCF uses geometric/baro altitude above field elevation, which catches descents short of elevated runways where RA reads high.

### Gaps
- The exact mapping of the 400/700 ft labels to the 4/12/15 NM breakpoints is not stated in any text retrieved. The US 6445310 RFCF patent PDF was image-only. Manualslib pages were blocked.
- No A320-specific TCF parameter differences were found.

## 4. ND terrain display: colours, densities, solid alert cells, peaks mode

### Takeaway
Standard Honeywell display colours are relative to aircraft altitude:
- red above +2000 ft;
- yellow/amber between +1000 and +2000 ft, and from −500 (−250 gear down) to +1000 ft;
- green between −500 (−250 GD) and −2000 ft;
- nothing beyond −2000 ft or within 400 ft of runway elevation.

Solid red and solid yellow/amber paint the warning and caution areas. Peaks mode adds absolute-elevation green bands and max/min elevation numbers.

### Cited Findings
- Densities and thresholds — [Honeywell Pilot's Guide (uni-lj copy)](https://antena.fe.uni-lj.si/literatura/Razno/Avionika/radar/EGPWS.pdf); [3364](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf):
  - **Solid red** (100%): warning area, about 30 s from impact.
  - **Solid yellow** (100%): caution area, about 60 s.
  - **50% red** (high density): terrain more than 2000 ft above the aircraft.
  - **50% yellow**: 1000–2000 ft above.
  - **25% yellow** (low density): 500 ft below (250 ft gear down) to 1000 ft above.
  - **50% green**: 500 ft (250 ft GD) below to 1000 ft below.
  - **16% green**: 1000–2000 ft below.
  - **Black**: no significant terrain, terrain more than 2000 ft below, or terrain within 400 ft of nearest runway elevation.
  - **Magenta**: unknown terrain (no data).
  - **16% cyan**: water at 0 ft MSL (Peaks).
- With descent rate above 1000 fpm, the reference altitude is projected down and colour transitions are biased upward, giving about 30 s of advance display. — [Honeywell Pilot's Guide](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf); also [FlyByWire SimBridge terrain](https://docs.flybywiresim.com/simbridge/simbridge-feature-guides/terrain/)
- Peaks mode:
  - Terrain is shown by absolute elevation even when more than 2000 ft below the aircraft, in green gradient bands (solid green for the highest terrain, top 5%).
  - Highest and lowest elevations appear as digits in hundreds of ft (e.g. "125" = 12,500 ft MSL) in the lower right of the ND, with colours matching the terrain they represent.
  - The standard colour scheme takes over when within 500 ft (250 ft GD) of terrain.
  — [Honeywell Pilot's Guide](https://skybrary.aero/sites/default/files/bookshelf/3364.pdf); [FlyByWire SimBridge](https://docs.flybywiresim.com/simbridge/simbridge-feature-guides/terrain/)
- A320 TERR ON ND:
  - There are two pbs, one per ND, beside the ECAM.
  - Terrain is displayed only if the pb is ON, the TERR FAULT light is off, there is no "TERR STBY" ECAM memo, and FMGS nav accuracy is HIGH.
  - "TERR" replaces "TILT" in the ND lower right.
  - Terrain is drawn as a sweep from the centre outward to both sides, to distinguish it from weather.
  - Solid amber marks caution areas and solid red marks warning areas.
  — [AviationHunt](https://www.aviationhunt.com/?p=5875); [FlyByWire ND](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-briefing/flight-deck/front/nd/); [A320 EGPWS flashcards](https://brainscape.com/flashcards/a320-egpws-17488930/packs/21295983)
- Airbus displays "yellow" as amber. Airbus Safety First on TAWS based on GPS data is a relevant Airbus source: [Safety First TAWS/GPS](https://safetyfirst.airbus.com/app/themes/mh_newsdesk/documents/archives/terrain-awareness-and-warning-systems-operations-based-on-gps-data.pdf). It was not fetched.

### Inferences
- Simulation recipe:
  - Compute each terrain cell's elevation minus the reference altitude, where reference altitude = current altitude, or the projected 30 s altitude if V/S < −1000 fpm.
  - Bin the result by the thresholds above.
  - Override with solid amber or solid red for cells inside the active caution or warning envelope.
  - Hide cells within 400 ft of runway elevation near the destination, so the runway area appears black on final.
  - Add a sweep animation and the "TERR" label.

### Gaps
- The exact A320 ND terrain update or sweep rate, and whether the A320 ND shows peaks digits on all installations, were not confirmed. Peaks is a customer option.

## 5. Typical CFIT simulator scenarios for approach drills

### Takeaway
Documented triggers on Airbus approaches include:
- descent below MDA on step-down non-precision approaches (TCF case);
- wrong altimeter setting, e.g. QFE/QNH confusion;
- early or continued descent on an incorrect FMS/vertical path;
- poor navigation accuracy, where the TERR pb should be set OFF.

IATA and Airbus prescribe an immediate TOGA and full pitch-up escape for any warning in IMC.

### Cited Findings
- Airbus Safety First near-CFIT: on a VOR-DME step-down NPA in fog, the crew set an altitude 300 ft below MDA and descended at −700 fpm to 5 ft RA, then hit power lines. TCF did not alert because of the 1 NM desensitisation. Airbus recommends CANPA (constant angle non-precision approach) over step-down approaches, and a go-around on any TCF alert at night or in IMC. — [Airbus Safety First](https://safetyfirst.airbus.com/app/themes/mh_newsdesk/documents/archives/near-cfit-event-during-non-precision-approach.pdf)
- Incorrect altimeter setting is a recognised CFIT precursor. BEA's 9H-EMU investigation is an Airbus case linked to the baro setting, and EASA has a topic on incorrect barometric settings. — [BEA 9H-EMU summary](https://bea.aero/fileadmin/uploads/9HEMU/9H-EMU_Final_report_summary_EN.pdf); [EASA topic](https://www.easa.europa.eu/community/topics/incorrect-barometric-altimeter-setting); [ISASI 2023 "Use the correct baro setting"](https://isasi.org/Documents/library/technical-papers/2023/Labro_ISASI%202023%20-%20Use%20the%20correct%20baro%20setting_Original_fix1.pdf). These were found in search but not fetched; details unverified.
- IATA: include CFIT avoidance manoeuvres in recurrent training. Warning response is maximum thrust, AP off, and pitch to stick shaker/PLI, climbing until the alert stops. — [IATA guidance](https://www.iata.org/contentassets/06377898f60c46028a4dd38f13f979ad/iata_guidance_performance_assessment_of_pilot_response_to_egpws.pdf)

### Inferences (drill design suggestions, not sourced as operator syllabi)
- **Wrong QNH** (e.g. QNH set 30 hPa high, about 900 ft): the aircraft flies low on the baro profile. TAD caution or warning triggers on terrain ahead on an NPA. TCF "TOO LOW TERRAIN" triggers if the floor is penetrated. The ILS glideslope would still be correct, so this scenario suits NPA/RNAV with baro-VNAV.
- **Early descent**, e.g. a premature descent to MDA before the FAF, or wrong DME: this triggers TCF, then TAD as terrain approaches.
- **False glideslope capture** (above, at a 9° lobe) mainly gives Mode 1 "SINK RATE / PULL UP" rather than TAD. Use it for basic-mode variety.
- **Map shift / low nav accuracy**: TERR STBY or nav accuracy LOW means the crew should consider TERR OFF. A spurious "TERRAIN AHEAD" tests decision-making (in IMC, still pull up).
- Expected pass criteria: pitch-up started within about 1–2 s (IATA measured response at > 1.4° pitch increase). Other criteria: TOGA, AP off, full back stick, speedbrakes retracted, no configuration change until clear, then "CLEAR OF TERRAIN" and a reassessment. Timing values are **estimates**.

### Gaps
- No public airline or EASA syllabus listing specific EGPWS approach scenarios was retrieved. ETSO-C151 / TSO-C151 text was not fetched; the SKYbrary TAWS article was inaccessible (JS check).
