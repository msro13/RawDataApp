---
topic: approach/rnp-apch
sources:
  - doc: fcom
    section: PRO-SPO-51
    pages: 768-775
    revision: "11 DEC 13 (page footer; DU idents 03 JAN 11 to 29 MAY 13; For A/C 18-CMHE, applicable to ALL)"
  - doc: fcom
    section: PRO-NOR-SOP-18-C
    pages: 544-551
    revision: "11 DEC 13 (page footer; DU idents 29 MAY 13, 19 SEP 13)"
  - doc: fcom
    section: PRO-NOR-SOP-18-A
    pages: 528-532
    revision: "11 DEC 13 (page footer; DU idents 29 MAY 13, 03 DEC 13)"
  - doc: fcom
    section: PRO-NOR-SOP-18-B
    pages: 534-539
    revision: "11 DEC 13 (page footer; DU idents 29 MAY 13, 24 JUN 13)"
  - doc: fcom
    section: LIM-22-10
    pages: 1042-1044
    revision: "11 DEC 13 (page footer; DU idents 10 DEC 09 to 16 NOV 11)"
  - doc: fcom
    section: PRO-SUP-22-30
    pages: 828
    revision: "11 DEC 13 (page footer; DU ident 26 NOV 13)"
  - doc: fcom
    section: PRO-SUP-34
    pages: 904-905
    revision: "11 DEC 13 (page footer; DU ident 14 OCT 13)"
  - doc: fcom
    section: PRO-NOR-SOP-02
    pages: 441
    revision: "11 DEC 13 (page footer; DU ident 29 MAY 13)"
  - doc: fcom
    section: PRO-NOR-SOP-90
    pages: 580-581, 586-587
    revision: "11 DEC 13 (page footer; DU idents 13 AUG 10 to 03 DEC 13)"
  - doc: fcom
    section: PRO-NOR-SOP-20
    pages: 568-569
    revision: "11 DEC 13 (page footer; DU idents 13 AUG 10 to 22 OCT 13)"
  - doc: fcom
    section: PRO-NOR-SRP-01-70
    pages: 674-677
    revision: "11 DEC 13 (page footer; DU idents 17 MAR 11)"
status: draft
---

# RNP APCH (RNAV(GNSS) LNAV/VNAV) in managed FINAL APP (FCOM)

Notes:
- Terminology (PRO-NOR-SOP-18-A p.528 note): "RNP APCH operations" are the FCOM's RNAV(GNSS) approaches; "RNP AR APCH operations" are its RNAV(RNP) approaches. The session approach (EGSS RNP Z Rwy 22, LNAV/VNAV, `charts/egss-rnp.md`) is therefore an RNAV(GNSS) approach with LNAV/VNAV minima flown with FINAL APP guidance (PRO-NOR-SOP-18-C p.544-547). The separate FCOM procedure "FINAL APP for RNAV(RNP)" is RNP AR (authorisation required, not the session): kept apart below.
- The assigned PRO-SPO-51 holds no RNP APCH procedure: it gives the RNP concept and accuracy (HIGH/LOW), BRNAV, RNP-4/10, P-RNAV/RNP-1 and RNP AR, and p.775 sends the approach to PRO-NOR-SOP-18-C. The procedure, limits, minima entry, GPS availability, callouts and go-around were therefore read from the other sections listed in the front matter.
- Actors: the FCOM SOP lines print no actor, only PNF (= PM in the session; the Captain is PM and the F/O is PF) on exceedance callouts and PF on a few lines; `-` means none printed. Where PF/PNF are given they come from the FCOM callout tables (PRO-NOR-SOP-90 p.580, p.586-587), from the FCOM line itself, or from the FCTM extracts (`approach/npa-rnp.md`, `approach/go-around.md`, marked FCTM). ORDER lines are the PF's order and SELECT lines the PNF's action on the lever (flaps and gear callouts, PRO-NOR-SOP-90 p.580-581).
- Approach selection on the ARRIVAL page, the F-PLN A page review and the rest of the PERF APPR entries are in `sop/descent-prep.md` (PRO-NOR-SOP-16 p.518-520). The whole PRO-NOR-SOP-18 text (all approach types, general configuration steps, the decelerated pattern figure p.540 rows D1-D10) is in `sop/approach.md`; this file repeats only what the RNP final needs. FCTM technique, FINAL APP engagement conditions and the FCTM exceedance rules are in `approach/npa-rnp.md`, `approach/approach-general.md`, `approach/go-around.md`. The standard callout set is in `callouts/standard-callouts.md`. FMGS mode and phase logic: `systems/fmgs-specificities.md` and `systems/fmgs-inflight.md`.

## Flow

### Preparation

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | - | GPS PRIMARY availability | RAIM and AIME are available worldwide if 24 GPS satellites or more are operative; with 23 or fewer, check RAIM/AIME with the approved Honeywell / Litton ground-based prediction software; RAIM may also be checked on the PREDICTIVE GPS MCDU page | flight preparation | PRO-NOR-SOP-02 p.441 |
| 2 | - | Navigation database | the approach stored in the database must come from an approved supplier compliant with ED76/DO200A, or be validated and approved by the Operator | to fly it in lateral, or lateral and vertical, managed mode | PRO-SUP-22-30 p.828 |
| 3 | - | WEATHER AND LANDING INFORMATION | OBTAIN; compare the OAT with the approach's minimum OAT (on the chart, or defined by the Operator); below it vertical managed guidance may not be used | descent preparation | PRO-NOR-SOP-18-C p.544 |
| 4 | - | F-PLN A page | CHECK; acceptable difference MCDU versus chart: 0.1 deg for the final vertical path, 1 deg for the final lateral track (3 deg for a conventional radio NAVAID approach) | descent preparation | PRO-NOR-SOP-18-C p.545 |
| 5 | - | PERF APPR page: minimum | insert the minimum in the BARO field as "DA or MDA" with QNH ("DH or MDH" with the QFE option); RADIO field "---"; the FMA then displays "BARO XXXX" (the LNAV/VNAV minimum is a DA, so the DA entry is inferred) | descent preparation | PRO-SUP-34 p.905 |
| 6 | - | PROG page | COMPLETE; insert the reference RWY threshold in the BRG/DIST field for position monitoring during the approach | descent preparation | PRO-NOR-SOP-18-C p.545 |
| 7 | - | GO AROUND STRATEGY | REVIEW; the briefing includes a review of the "Management of Degraded Navigation" chapter (rows under Limits) | briefing | PRO-NOR-SOP-18-C p.545 |
| 8 | - | NAV ACCURACY | CHECK; the FCOM says "If NAV accuracy is LOW, use TRK FPA mode for approach" (not authorised for LNAV/VNAV: see Open questions) | descent | PRO-NOR-SOP-18-C p.545 |
| 9 | - | GPS PRIMARY | CHECK; must be available on at least 1 FMS ("GPS PRIMARY" displayed on the MCDU PROG page) | descent | PRO-NOR-SOP-18-C p.545; PRO-SPO-51 p.773 |
| 10 | - | BARO REF | SET; vertical guidance needs a precise baro setting; maximum acceptable discrepancy between altimeters 100 ft | descent | PRO-NOR-SOP-18-C p.545 |

### Initial and intermediate approach

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 11 | - | F-PLN SEQUENCING | ADJUST; NAV mode will be available after GO AROUND if the F-PLN is properly sequenced; the TO waypoint (ND upper right) must stay meaningful; NAV sequences the F-PLN automatically, HDG/TRK only if the aircraft flies close to the F-PLN route | initial approach | PRO-NOR-SOP-18-B p.534 |
| 12 | PF / PNF | APPROACH PHASE | CHECK/ACTIVATE; automatic when the aircraft overflies the DECEL pseudo waypoint in NAV mode; in HDG/TRK activate and confirm on the MCDU PERF DES page about 15 nm from touchdown; PF "ACTIVATE APPROACH PHASE", PNF "APPROACH PHASE ACTIVATED" | initial approach | PRO-NOR-SOP-18-B p.534; PRO-NOR-SOP-90 p.586 |
| 13 | - | MANAGED SPEED | CHECK; if ATC requires a speed use selected speed and return to managed when the constraint no longer applies | initial approach | PRO-NOR-SOP-18-B p.534 |
| 14 | - | POSITIONING | MONITOR; in NAV mode use VDEV on the PFD and the PROG page | initial approach | PRO-NOR-SOP-18-B p.535 |
| 15 | - | NAV ACCURACY | MONITOR; with GPS PRIMARY available no NAV ACCURACY monitoring is required; if GPS PRIMARY is lost (or no GPS) check on the PROG page that the required accuracy suits the phase; if NAV ACCURACY is LOW at least one ND must be in ROSE LS/VOR depending on the approach | initial approach | PRO-NOR-SOP-18-B p.536 |
| 16 | PF / PNF | APPROACH CHECKLIST | PERFORMED; PF "APPROACH C/L", PNF "APPROACH C/L COMPLETE" | initial approach | PRO-NOR-SOP-18-B p.536; PRO-NOR-SOP-90 p.586 |
| 17 | - | POSITION | MONITOR; check that ATC clearances allow the aircraft to fly through the capture area of the vertical profile; after radar vectoring consider DIR TO RDL IN to sequence the F-PLN | intermediate/final approach | PRO-NOR-SOP-18-C p.545 |
| 18 | PF (FCTM) | APPR pb on FCU | PRESS | intermediate/final approach (FCTM: cleared for final course interception) | PRO-NOR-SOP-18-C p.545; FCTM NO-130 p.178 |
| 19 | - | APP NAV | CHECK ARMED or ENGAGED | after APPR pb | PRO-NOR-SOP-18-C p.545 |
| 20 | - | FINAL | CHECK ARMED; check the V/DEV scale is displayed on the PFD | after APPR pb | PRO-NOR-SOP-18-C p.546 |
| 21 | PF / PNF | FLAPS 1 | order and select FLAPS 1 (callout "FLAPS ONE"); select it more than 3 nm before the Final Descent Point; check deceleration towards S speed; decelerated approach: the aircraft must reach or be established on the final descent with FLAPS 1 and S speed at or above 2 000 ft AGL; if it does not decelerate, extend the landing gear (speed brakes possible, VLS increases) | at green dot speed | PRO-NOR-SOP-18-B p.536-537; PRO-NOR-SOP-90 p.580 |

### Final approach in FINAL APP

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 22 | - | Blue arrow on ND | a blue arrow at the Final Descent Point shows FINAL APP engagement conditions are met | approaching the Final Descent Point | PRO-NOR-SOP-18-C p.546 |
| 23 | - | FINAL APP | CHECK ENGAGED | at the Final Descent Point | PRO-NOR-SOP-18-C p.546 |
| 24 | PF / PNF | GO AROUND ALTITUDE | SET; PF "SET GA ALTITUDE __FT", PNF "GA ALTITUDE - SET" | at the Final Descent Point (callout table: "At GS* or below GO altitude for NPA") | PRO-NOR-SOP-18-C p.546; PRO-NOR-SOP-90 p.586 |
| 25 | PNF / PF | FLIGHT PARAMETERS | MONITOR: XTK error on the ND, V/DEV on the PFD, distances versus altitudes as published on the chart; PNF calls out XTK > 0.1 nm and V/DEV > 1/2 dot (1 dot = 100 ft, so 1/2 dot = 50 ft); PF acknowledges, corrects at once, assesses whether stabilised conditions will be recovered early enough, otherwise goes around | final approach | PRO-NOR-SOP-18-C p.546; PRO-NOR-SOP-18-B p.539 |
| 26 | PF | FMA | announces any FMA modification | final approach | PRO-NOR-SOP-18-B p.539 |
| 27 | PF / PNF | FLAPS 2 | order and select FLAPS 2; check deceleration towards F speed; if speed is significantly higher than F speed or not decelerating extend the gear (speed brakes not recommended) | at 2 000 ft AGL minimum | PRO-NOR-SOP-18-B p.537 |
| 28 | PF / PNF | LDG GEAR DOWN | order; lever SELECT DOWN; then AUTO BRK CONFIRM, GROUND SPOILERS ARM, EXTERIOR LIGHTS SET (NOSE sw TAXI, RWY TURN OFF sw ON) | when flaps are at 2 | PRO-NOR-SOP-18-B p.537-538 |
| 29 | PF / PNF | FLAPS 3, FLAPS FULL | FLAPS 3 order/select below VFE NEXT; ECAM WHEEL SD page check (three green indications; if residual brake pressure shows, RESIDUAL BRAKING PROC APPLY); FLAPS FULL order/select below VFE NEXT (retract speed brakes first); check deceleration towards VAPP and the correct TO waypoint on the ND; A/THR check in SPEED mode or OFF; WING ANTI-ICE pb-sw OFF (ON only in severe icing); SLIDING TABLE stow | when the landing gear is down | PRO-NOR-SOP-18-B p.538 |
| 30 | PF / PNF | LANDING CHECKLIST | LDG MEMO check no blue line; CABIN REPORT obtain; CABIN CREW advise; PF "LANDING C/L", PNF "LANDING C/L COMPLETE" | after flaps FULL | PRO-NOR-SOP-18-B p.539; PRO-NOR-SOP-90 p.586 |
| 31 | crew | Stabilisation gate | all of: correct lateral and vertical flight path, desired landing configuration, thrust stabilised (usually above idle) to hold the target approach speed on the path, no excessive flight parameter deviation; if not, go around unless only small corrections are needed | 1 000 ft above airfield elevation (instrument conditions) | PRO-NOR-SOP-18-A p.529-530 |

### At the minimum

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 32 | PNF | ONE HUNDRED ABOVE | monitor or announce; PF "CHECKED" | at entered minimum +100 ft | PRO-NOR-SOP-18-C p.546; PRO-NOR-SOP-90 p.586 |
| 33 | PNF | MINIMUM | monitor (auto callout) or announce; below the minimum the visual references must be the primary reference until landing | at entered minimum | PRO-NOR-SOP-18-C p.546; PRO-NOR-SOP-90 p.586 |
| 34 | PF | Visual references sufficient | announce "CONTINUE"; AP OFF; FD OFF (PF orders the PNF to set the FDs off); TRK FPA select; RUNWAY TRACK check/set (PF orders the PNF if needed) | at minimum | PRO-NOR-SOP-18-C p.546-547 |
| 35 | PF | Visual references not sufficient | announce "GO AROUND" (callout "GO AROUND-FLAPS") and initiate a go-around | at minimum | PRO-NOR-SOP-18-C p.547; PRO-NOR-SOP-90 p.587 |

### Go-around (FCOM PRO-NOR-SOP-20, no FINAL APP specific step)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 36 | PF (FCTM) | Three simultaneous actions | THRUST levers TOGA (if TOGA thrust is not required set the TOGA detent then retard as required: this engages the GO-AROUND phase with its AP/FD modes); ROTATION towards 15 deg of pitch (about 12.5 deg one engine out), then follow the SRS FD bars, avoiding an excessive rotation rate near the ground; GO AROUND announce | go-around | PRO-NOR-SOP-20 p.568; FCTM NO-180 p.211-212 |
| 37 | PNF | FLAPS | retract one step ("FLAPS-" per callout table) | go-around | PRO-NOR-SOP-20 p.568; PRO-NOR-SOP-90 p.587 |
| 38 | PF | FMA | CHECK AND ANNOUNCE: MAN TOGA / SRS / GA TRK or NAV / A/THR (blue); NAV is armed or engaged automatically depending on the guidance modes used in the approach | go-around | PRO-NOR-SOP-20 p.568 |
| 39 | PNF / PF | POSITIVE CLIMB, gear up | PNF "POSITIVE CLIMB"; PF orders LDG GEAR UP ("GEAR UP"), PNF selects the lever and replies "GEAR UP" | positive climb | PRO-NOR-SOP-20 p.568; PRO-NOR-SOP-90 p.587 |
| 40 | PF (FCTM) | NAV or HDG mode; AP | reselect NAV or HDG as required (minimum height 100 ft); AP as required (both AP may be engaged, AP 2 disengages whenever any other mode engages) | after gear up | PRO-NOR-SOP-20 p.568; FCTM NO-180 p.213 |
| 41 | - | THRUST levers | CL; LVR CLB flashing on the FMA | at go-around thrust reduction altitude | PRO-NOR-SOP-20 p.569 |
| 42 | - | Acceleration | monitor the target speed rising to green dot (if not: ALT knob CHECK and PULL); at F speed FLAPS 1; at S speed FLAPS ZERO; GRND SPLRS DISARM; EXTERIOR LIGHTS set (NOSE sw and RWY TURN OFF sw OFF; LAND sw may stay ON per airline policy or regulation) | at go-around acceleration altitude | PRO-NOR-SOP-20 p.569 |
| 43 | - | Next step | engage NAV to follow the published missed approach, or prepare a second approach: ACTIVATE APP PHASE and CONFIRM on the PERF page | after acceleration | PRO-NOR-SOP-20 p.569 |
| 44 | PF / PNF | AFTER TAKEOFF/CLIMB C/L | PF "AFTER TAKEOFF/CLIMB C/L", PNF "DOWN TO THE LINE"; at transition altitude PF "BELOW THE LINE", PNF "AFTER TAKEOFF/CLIMB C/L COMPLETE" | after acceleration | PRO-NOR-SOP-20 p.569; PRO-NOR-SOP-90 p.587 |

### Discontinued approach (alternative to a go-around)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 45 | PF | CANCEL APPROACH | announce "CANCEL APPROACH"; press the APPR pb (or LOC pb) to disarm any AP/FD approach mode (valid for ILS/MLS/GLS/FLS or FINAL APP guidance); select the lateral mode as required (NAV or HDG), the vertical mode as required (level off or adjust V/S), and adjust SPEED | only when at or above the FCU altitude; below the FCU altitude the GO AROUND procedure must be applied | PRO-NOR-SOP-18-A p.531; PRO-NOR-SOP-90 p.587 |
| 46 | - | No destination in the F-PLN | LAT REV at the last waypoint and redefine the destination in the NEW DEST field (the FMS does not string the flown approach back into the F-PLN; without TOGA the FMS stays in approach phase) | after overflying the last waypoint | PRO-NOR-SOP-18-A p.532 |

### RNAV(RNP) / RNP AR (not the session approach)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 47 | - | Applicability | airline operational approval and qualified crew required (AFM and ACD give the approved RNP values); the FCOM steps are generic guidelines the airline may tailor | RNP AR | PRO-SPO-51 p.773-774; PRO-NOR-SOP-18-C p.548 |
| 48 | - | Required equipment | 2 FMGC, 2 MCDU, 2 FD, 2 AP, 2 FAC, 2 ELAC, 2 SFCC, 2 RA, 2 PFD with L/DEV and V/DEV displays, 2 ND, 2 GPS (MMR), 3 ADIRS in NAV mode, TAWS with display of terrain, FCU with both channels | dispatch | PRO-SPO-51 p.774 |
| 49 | - | Flight preparation | verify GPS PRIMARY availability for the estimated time of operation with a GPS prediction tool (taking the terrain environment into account) before dispatch | before dispatch | PRO-SPO-51 p.774; PRO-NOR-SOP-18-C p.548; PRO-NOR-SOP-02 p.441 |
| 50 | - | Before starting the procedure | OAT and wind within limits; all NAVAIDS deselected (DATA/POSITION MONITOR/SEL NAVAIDS) so no VOR/DME update follows a GPS PRIMARY loss; FMS lateral and vertical F-PLN agree with the chart; two GPS in NAV on the GPS MONITOR page; correct RNP value with HIGH accuracy (check/insert in the PROG page 6L field); GPS PRIMARY available; no QNH from a remote station; reference waypoint or RWY threshold in the BRG/DIST field; EGPWS TERRAIN display on both NDs if obstacles unless weather radar monitoring is needed on one side | descent preparation | PRO-SPO-51 p.774; PRO-NOR-SOP-18-C p.548 |
| 51 | - | Descent | "GPS PRIMARY ON BOTH FMS" CHECK (not displayed on both NDs); both GPS in NAV; both GPS and both FMS must be available before the IAF, otherwise RNAV(RNP) is not allowed; TERR on ND as required | descent | PRO-NOR-SOP-18-C p.549 |
| 52 | - | Approach | BARO REF maximum discrepancy 75 ft; use FD or AP/FD (gives the required accuracy); one AP engaged if RNP < 0.3 nm; L/DEV scale displayed on the PFD; APPR pb pressed prior to the Vertical Interception Point (VIP) and on the vertical flight plan; APP NAV armed or engaged; FINAL armed (V/DEV scale shown, blue arrow at the VIP); at the VIP FINAL APP CHECK ENGAGED; GO AROUND ALTITUDE SET; monitor L/DEV and V/DEV on the PFD, XTK on the ND, distances versus altitudes | initial to final approach | PRO-NOR-SOP-18-C p.549-550 |
| 53 | PNF | Callouts | "LAT-DEV" when L/DEV is at half of RNP or 1 dot; "VDEV" at 1/2 dot above or below the path; "SINK RATE" when V/S is greater than -1 200 ft/min; "BANK" when bank exceeds 30 deg | final approach | PRO-NOR-SOP-90 p.581 |
| 54 | PF | Go-around triggers | go around if L/DEV reaches 2 dots or XTK reaches 1 RNP; or V/DEV reaches 3/4 dot (75 ft) | final approach | PRO-NOR-SOP-18-C p.550 |
| 55 | - | Degraded navigation | continue after a single failure of GPS (MMR), FMGS, EFIS DU, MCDU or AP; discontinue if: FINAL APP does not engage, GPS PRIMARY LOST on both NDs, dual NAV ACCUR DOWNGRAD, FM/GPS POSITION DISAGREE, FMS1/FMS2 POS DIFF, dual loss of FMGC or of FINAL APP mode, dual AP failure if RNP < 0.3 nm, loss of GPWS TERRAIN if obstacles or TERRAIN inconsistencies, NAV ALT DISCREPANCY | RNP AR approach | PRO-NOR-SOP-18-C p.551 |
| 56 | - | Departure | before takeoff check NAV armed; when NAV is active on the FMA and at 100 ft select AP ON; monitor L/DEV; callout when L/DEV reaches 1/2 RNP or 1 dot (whichever is lower); if L/DEV increases towards 1 RNP or 2 dots (whichever is lower) take over manually with the FD and L/DEV and re-engage the AP as applicable | RNP AR departure | PRO-SPO-51 p.775 |
| 57 | - | Engine failure, abnormal | with an engine failure in departure or missed approach consider the bank angle limitation below manoeuvring speed (turns may need more than 15 deg) and disconnect the AP if the aircraft deviates from the track; contingency procedures come from the ACD; crew trained for departure or missed approach with system failures | RNP AR | PRO-SPO-51 p.775 |

### RNAV 1 SID (P-RNAV / RNP-1) and RNAV 5 STAR (BRNAV)

The session SID (WIZAD 1X) is charted RNAV 1 and the STARs RNAV 5 (`charts/egkk-sid.md`, `charts/egss-star.md`), so these PRO-SPO-51 rules apply to the departure and arrival.

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 58 | - | BRNAV (RNP-5) airspace | radio navaid coverage is assumed to support RNP-5; minimum equipment: one FMGC, one MCDU, one VOR and one DME for FM update, one IRS; PF side PFD and ND operative; PNF side at least one of the two EFIS operative | entering BRNAV airspace | PRO-SPO-51 p.769-770 |
| 59 | - | BRNAV procedure | when GPS PRIMARY is not available periodically crosscheck the FM position with navaid raw data; entering a required accuracy is optional (5 nm, or radial equivalent 6.1 nm); on leaving RNP-5 airspace or entering the terminal area revert to the default or enter the appropriate value; in inertial navigation BRNAV capability is maintained for 2 h whatever accuracy the MCDU shows | en route | PRO-SPO-51 p.770 |
| 60 | - | BRNAV messages | on NAV ACCUR DOWNGRAD, FMS1/FMS2 POS DIFF, CHECK IRS 1(2)(3)/FM POSITION or ECAM FM/GPS POS DISAGREE (if GPS installed): check accuracy with raw data or the GPS MONITOR page; if RNP-5 capability is lost or both FMGCs failed inform ATC and revert to conventional navigation; if only one FMGC position is incorrect resume navigation with the other FMGC | en route | PRO-SPO-51 p.770 |
| 61 | - | P-RNAV / RNP-1 equipment | navaid coverage assumed to support RNP-1 (otherwise the chart may require GPS); one FMGC, one MCDU, one GPS receiver or one VOR and one DME for FM update, two IRS, one FD in NAV mode; PF side PFD and ND; PNF side at least one EFIS; two RNAV systems may be mandated for legs below the MSA or without radar coverage | terminal procedures | PRO-SPO-51 p.772 |
| 62 | - | P-RNAV / RNP-1 procedure | load the procedure from the FM navigation database and check reasonableness (waypoints, tracks, distances, altitude constraints on the F-PLN page versus the chart); do not modify it unless ATC instructs (DIR TO, radar vectoring, insertion of waypoints loaded from the database) | terminal procedures | PRO-SPO-51 p.772 |
| 63 | - | GPS required by the procedure | before starting check "GPS PRIMARY" on the MCDU PROG page; if not available inform ATC and request a procedure that does not require GPS; if GPS PRIMARY is lost in the procedure inform ATC and follow ATC instructions | before starting | PRO-SPO-51 p.773 |
| 64 | - | GPS not required | check GPS PRIMARY; if not available crosscheck the FM position with raw data before starting, check or enter RNP-1 in the REQUIRED field of the PROG page and check HIGH accuracy, and revert to the default at the end; on "NAV ACCUR DOWNGRAD" (MCDU and ND) on both sides, "FMS1/FMS2 POS DIFF", "CHECK IRS 1(2)(3)/FM POSITION" or "NAV FM/GPS POS DISAGREE" (ECAM) inform ATC of the loss of P-RNAV/RNP-1 capability and follow ATC instructions; NAV ACCUR DOWNGRAD on one side only: continue with the other FMGC | in the procedure | PRO-SPO-51 p.773 |
| 65 | - | RNP-4 / RNP-10 (oceanic, not used) | two long-range navigation systems (2 FMGC or 1 FMGC + 1 BACK UP NAV, 2 MCDU, 2 IRS, 2 ND; one GPS for RNP-4; for RNP-10 GPS if the time outside navaid coverage requires it); without GPS time outside coverage limited to 6.2 h since IRS alignment or 5.7 h since the last FM radio update; optional required accuracy 10 nm (radial 12.2 nm) or 4 nm (radial 4.9 nm); use the AP with the navigation checked; on FMS1/FMS2 POS DIFF, CHECK IRS 1(2)(3)/FM POSITION or ECAM FM/GPS POS DISAGREE check the POSITION MONITOR page, ISDU or IRS pages and GPS MONITOR page, and if unable to tell which system is correct inform ATC and seek raw data confirmation; RNP-10 maintained 5.7 h since the last radio update in inertial; RNP-4 with GPS PRIMARY LOST maintained until NAV ACCUR DOWNGRAD appears | oceanic or remote | PRO-SPO-51 p.771-772 |

## Callouts

| Trigger | Who | Callout | Reply | Ref |
|---|---|---|---|---|
| armed FMA mode (for example FINAL armed) | PF | "[mode] [colour]" (examples "G/S blue", "LOC blue") | PNF "CHECKED" | PRO-NOR-SOP-90 p.580 |
| active FMA mode (for example FINAL APP engaged) | PF | "[mode]" without colour (examples "NAV", "ALT") | PNF "CHECKED" | PRO-NOR-SOP-90 p.580 |
| flaps selection | PF | "FLAPS ONE" (flaps 1 and 1+F), "FLAPS ZERO" | "SPEED CHECKED" (speed below VFE next and decelerating in approach), then the PNF selects the lever and repeats "FLAPS ONE" after checking the ECAM flaps indicator | PRO-NOR-SOP-90 p.580 |
| activation of approach phase | PF | "ACTIVATE APPROACH PHASE" | PNF "APPROACH PHASE ACTIVATED" | PRO-NOR-SOP-90 p.586 |
| approach checklist | PF | "APPROACH C/L" | PNF "APPROACH C/L COMPLETE" | PRO-NOR-SOP-90 p.586 |
| at "GS*" or below GO altitude for NPA | PF | "SET GA ALTITUDE __FT" | PNF "GA ALTITUDE - SET" | PRO-NOR-SOP-90 p.586 |
| FAF | PNF | "PASSING__(Fix Name),__FT" | PF "CHECKED" | PRO-NOR-SOP-90 p.586 |
| landing checklist | PF | "LANDING C/L" | PNF "LANDING C/L COMPLETE" | PRO-NOR-SOP-90 p.586 |
| 1 000 ft RA | PNF (auto callout or announces) | "ONE THOUSAND" | PF "CHECKED" | PRO-NOR-SOP-90 p.586 |
| XTK greater than 0.1 nm | PNF | "CROSS TRACK" | PF acknowledges, corrects, assesses | PRO-NOR-SOP-18-C p.546; PRO-NOR-SOP-90 p.581; PRO-NOR-SOP-18-B p.539 |
| V/DEV greater than 1/2 dot (50 ft) | PNF | "V/DEV" | PF acknowledges, corrects, assesses | PRO-NOR-SOP-18-C p.546; PRO-NOR-SOP-90 p.581 |
| speed below target -5 kt or above target +10 kt | PNF | "SPEED" | same | PRO-NOR-SOP-90 p.581; PRO-NOR-SOP-18-B p.539 |
| V/S greater than -1 000 ft/min | PNF | "SINK RATE" | same | PRO-NOR-SOP-90 p.581; PRO-NOR-SOP-18-B p.539 |
| bank greater than 7 deg | PNF | "BANK" | same | PRO-NOR-SOP-90 p.581; PRO-NOR-SOP-18-B p.539 |
| pitch below -2.5 deg or above +10 deg | PNF | "PITCH" | same | PRO-NOR-SOP-90 p.581; PRO-NOR-SOP-18-B p.539 |
| altitude check points | PNF | "__ FT HIGH (LOW)" | same | PRO-NOR-SOP-90 p.581 |
| 100 ft above the entered minimum | PNF (monitors or announces) | "ONE HUNDRED ABOVE" | PF "CHECKED" | PRO-NOR-SOP-18-C p.546; PRO-NOR-SOP-90 p.586 |
| entered minimum, visual references | PNF (auto callout or announces) | "MINIMUM" | PF "CONTINUE" | PRO-NOR-SOP-18-C p.546; PRO-NOR-SOP-90 p.586 |
| entered minimum, no visual reference | PNF (auto callout or announces) | "MINIMUM" | PF "GO AROUND-FLAPS" | PRO-NOR-SOP-18-C p.547; PRO-NOR-SOP-90 p.587 |
| discontinued approach decision | PF | "CANCEL APPROACH" | | PRO-NOR-SOP-18-A p.531; PRO-NOR-SOP-90 p.587 |
| go-around | PF | "GO AROUND - FLAPS" | PNF "FLAPS-", then "POSITIVE CLIMB"; PF "GEAR UP", PNF "GEAR UP" | PRO-NOR-SOP-90 p.587 |

## Limits and criteria

### Approach type, guidance and equipment

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Guidance for RNAV(GNSS) with LNAV/VNAV minima | FINAL APP only ("Refer to APPR using FINAL APP"); NAV FPA "Not Authorized"; TRK FPA "Not Authorized"; LOC G/S and LOC FPA N/A | session approach | PRO-NOR-SOP-18-A p.528 (checked on the page image) |
| Guidance for RNAV(GNSS) with LNAV minima (reference) | FINAL APP recommended; NAV FPA allowed ("Refer to APPR using FPA Guidance"); TRK FPA "Not Authorized" | LNAV minimum | PRO-NOR-SOP-18-A p.529 |
| RNAV(GNSS) with LPV minima | FINAL APP, NAV FPA, TRK FPA all "Not Authorized" | reference | PRO-NOR-SOP-18-A p.529 |
| NAV or NAV and FINAL APP | may be used for VOR, VOR/DME, NDB, NDB/DME or RNAV (including GPS) approaches; not for ILS, LOC, LOC-BC, LDA, SDF or MLS final approach | all | LIM-22-10 p.1043 |
| FMGS certification | after takeoff, en route, terminal area, instrument approach procedures (except ILS, LOC, LOC-BC, LDA, SDF, MLS) and missed approach procedures | all | LIM-22-10 p.1042 |
| GPS PRIMARY | 1 FMS must be operative in GPS PRIMARY (RNAV(GNSS)); GPS PRIMARY available on at least 1 FMS at the descent check; for a GPS approach GPS PRIMARY must be available | RNAV(GNSS) | PRO-NOR-SOP-18-C p.544-545; LIM-22-10 p.1044 |
| RNAV approach without GPS PRIMARY | only if radio NAVAID coverage supports the RNP value, HIGH accuracy is displayed with the specified RNP, and operational approval is obtained | exception | LIM-22-10 p.1044 |
| Recommended equipment | 1 MCDU, 1 FD, 1 PFD and 1 ND on the PF side, both FCU channels | RNAV(GNSS) | PRO-NOR-SOP-18-C p.544 |
| WGS 84 | RNAV (GPS) and RNP RNAV approaches require WGS 84 coordinates and GPS; a procedure not coded in WGS 84 needs GPS deselected unless the shift is acceptable | all | LIM-22-10 p.1044 |
| Navigation database | FMGS approval assumes the database is validated for the intended use; RNAV(GNSS): approved supplier (ED76/DO200A) or Operator validation; RNAV(RNP): both | all | LIM-22-10 p.1043; PRO-SUP-22-30 p.828 |
| Use of AP or FD | AP or FD must be used (the demonstrated approach accuracy is not authorised with AP and FD off); AP minimum use height in a straight-in non precision approach: applicable minimum; AP/FD in OPEN DES or DES in approach not permitted unless the FCU altitude is at or above MDA (MDH) or 500 ft, whichever is highest; go-around AP/FD engagement 100 ft AGL | RNAV approach | LIM-22-10 p.1042 |
| FINAL APP demonstrated minimum | down to MDH/DH (barometric) 250 ft with GPS PRIMARY | FINAL APP | LIM-22-10 p.1044 |
| Minimum OAT | on the approach chart or defined by the Operator (chart value for RNP Z Rwy 22 is -10 C: `charts/egss-rnp.md`); the FMS ignores the effect of low OAT on the vertical profile, so below it vertical managed guidance may not be used; no maximum temperature printed | all | PRO-NOR-SOP-18-C p.544 |
| Altimeter cross-check | maximum discrepancy 100 ft (RNAV(GNSS)); 75 ft (RNAV(RNP)) | before the final | PRO-NOR-SOP-18-C p.545, p.549 |
| Minimum entry | MCDU PERF APPR BARO field: FINAL APP "DA or MDA" (QNH), "DH or MDH" (QFE option); RADIO field "---"; FMA "BARO XXXX" | FINAL APP | PRO-SUP-34 p.905 |

### RNP value and position accuracy

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| RNP-X | X is the navigation accuracy in nm to be met with 95 % probability; a value may be tied to an airspace, route, SID, STAR, RNAV approach or RNAV missed approach | definition | PRO-SPO-51 p.768 |
| Capability test | FMS-estimated position accuracy (also called Estimated Position Error, EPE) must be better than the RNP value; depends on the update mode (GPS/DME/DME, VORDME or IRS) | all | PRO-SPO-51 p.768 |
| Required accuracy | default value (function of flight phase), navigation database procedure value, or value entered by the crew in the REQUIRED ACCUR field of the PROG page; PROG page shows required and estimated accuracy and the HIGH/LOW indication | all | PRO-SPO-51 p.768-769 |
| HIGH | the RNP requirement is estimated to be fulfilled | PROG page | PRO-SPO-51 p.769 |
| LOW | requirement estimated not fulfilled: crosscheck navigation with raw data if available; if the crosscheck is negative or no raw data, inform ATC | PROG page | PRO-SPO-51 p.769 |
| Manual entry | clear the manually entered required accuracy when leaving the RNP environment | all | PRO-SPO-51 p.769 |
| RNP in approach with GPS PRIMARY | RNP-0.3 met provided GPS PRIMARY is available and the AP or FD in NAV mode is used | approach | PRO-SPO-51 p.769 |
| RNP in approach without GPS PRIMARY | RNP-0.3 met provided radio navaid coverage supports it and a required accuracy of 0.3 nm is checked or manually entered; the radial equivalent of the XTK accuracy is the RNP multiplied by 1.2 | approach | PRO-SPO-51 p.769 |
| Demonstrated accuracy with GPS PRIMARY or radio updating | approach 0.3 nm with AP ON in NAV, 0.3 nm with AP OFF and FD ON in NAV, "Not authorized" with AP OFF and FD OFF (en route 1 / 1 / 1.1 nm; terminal 0.5 / 0.51 / 0.51 nm) | approach | LIM-22-10 p.1042 |
| Without GPS PRIMARY (or GPS deselected or inoperative) | accuracy demonstrated if the appropriate RNP is checked or entered and HIGH accuracy is displayed; it depends on radio NAVAID infrastructure or time since the last radio update | all | LIM-22-10 p.1042-1043 |
| RNP AR with GPS PRIMARY (reference) | 0.1 nm with AP ON, 0.3 nm with AP OFF and FD ON (departure in NAV, approach in FINAL APP or APP NAV, missed approach in NAV); worst-case failure may degrade to RNP 0.2 with AP ON | RNP AR only | LIM-22-10 p.1043 |

### Stabilisation and configuration

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Stabilisation height | 1 000 ft above airfield elevation in instrument conditions (500 ft in visual conditions), in the landing configuration at VAPP, on the final descent path | all | PRO-NOR-SOP-18-A p.529 |
| Not stabilised | go-around unless the crew estimates only small corrections are needed for minor deviations (for example external perturbations) | at the stabilisation height or as Operator policy requires | PRO-NOR-SOP-18-A p.530 |
| Decelerated approach | standard flying technique for ILS/MLS/GLS and for approaches using FLS or FINAL APP guidance | FINAL APP | PRO-NOR-SOP-18-A p.530 |
| Early stabilised approach | may be chosen in certain circumstances (selected guidance, high glide path angle, low altitude intermediate approach); enter VAPP as a speed constraint at the Final Descent Point to get a valid deceleration pseudo waypoint | alternative | PRO-NOR-SOP-18-A p.530 |
| Tailwind at landing | predicted greater than 10 kt: decelerated approach not permitted; stabilise at about VREF + 5 kt in final | landing | PRO-NOR-SOP-18-A p.530 |
| Flaps 1 | more than 3 nm before the Final Descent Point; FLAPS 1 and S speed at or above 2 000 ft AGL on the final descent (decelerated) | final approach | PRO-NOR-SOP-18-B p.537 |
| Flaps 2 | at 2 000 ft AGL minimum | final approach | PRO-NOR-SOP-18-B p.537 |
| Flying reference | vertical managed modes: HDG-V/S reference with FD crossbars; vertical selected modes: TRK-FPA reference with FPD | all | PRO-NOR-SOP-18-A p.529 |

### Monitoring, deviation and degraded navigation (RNAV(GNSS), LNAV and LNAV/VNAV)

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| PNF exceedance callouts | XTK > 0.1 nm "CROSS TRACK"; V/DEV > 1/2 dot "V/DEV" (1 dot = 100 ft on the vertical scale) | FINAL APP | PRO-NOR-SOP-18-C p.546 |
| Discontinue the approach if external visual references are not sufficient to proceed visually | XTK > 0.3 nm; GPS PRIMARY LOST on both NDs; NAV FM/GPS POS DISAGREE on ECAM; NAV ACCUR DOWNGRAD on both FMGS | RNAV(GNSS) LNAV and LNAV/VNAV | PRO-NOR-SOP-18-C p.547 |
| Discontinue the approach (printed without the visual-reference qualifier) | deviation of 75 ft below the vertical path (V/DEV > 3/4 dot) | RNAV(GNSS) LNAV/VNAV minima only | PRO-NOR-SOP-18-C p.547 |
| Continue with the remaining AP/FD | GPS PRIMARY LOST on one ND; NAV ACCUR DOWNGRAD on one FMGS | RNAV(GNSS) LNAV and LNAV/VNAV | PRO-NOR-SOP-18-C p.547 |
| Visual segment | below the minimum the visual references are the primary reference until landing; AP disengages automatically at the MAP; at minimum -50 ft with AP still engaged "DISCONNECT AP FOR LDG" pulses on the FMA (automatic landing not available) | FINAL APP | PRO-NOR-SOP-18-C p.546 |
| Discontinued approach vs go-around | at or above the FCU altitude: GO AROUND procedure or discontinued approach technique; below the FCU altitude: GO AROUND procedure | any approach | PRO-NOR-SOP-18-A p.531 |
| RNAV(RNP) only (reference) | callouts at L/DEV 1/2 RNP or 1 dot and V/DEV 1/2 dot; go-around at L/DEV 2 dots or XTK 1 RNP, or V/DEV 3/4 dot | RNP AR | PRO-NOR-SOP-18-C p.550 |

## System behaviour

- WHEN the APPR pb is pressed for an RNAV(GNSS) approach with FINAL APP guidance THEN the FMA shows "APP NAV" armed or engaged and "FINAL" armed, and the V/DEV scale is displayed on the PFD. (PRO-NOR-SOP-18-C p.545-546)
- WHEN the aircraft reaches the Final Descent Point with the engagement conditions met THEN a blue arrow shows on the ND and "FINAL APP" must be engaged. (PRO-NOR-SOP-18-C p.546)
- WHEN the aircraft overflies the DECEL pseudo waypoint in NAV mode THEN the approach phase activates automatically; WHEN in HDG or TRK mode, flying a go-around or needing an early deceleration THEN it is activated and confirmed manually on the MCDU PERF page. (PRO-NOR-SOP-18-B p.534; PRO-NOR-SRP-01-70 p.674)
- WHEN the OAT is below the approach's minimum OAT THEN vertical managed guidance may not be used, because the FMS does not account for the effect of low OAT on the vertical profile. (PRO-NOR-SOP-18-C p.544)
- WHEN GPS PRIMARY is available THEN no NAV ACCURACY monitoring is required; WHEN it is lost THEN the crew checks on the PROG page that the required accuracy suits the phase, and with LOW accuracy at least one ND is set to ROSE LS/VOR. (PRO-NOR-SOP-18-B p.536)
- WHEN there is no installed GPS and no DME is available for the accuracy check THEN use HIGH/LOW on the PROG page and consider HIGH equivalent to a positive crosscheck. (PRO-NOR-SRP-01-70 p.676)
- WHEN GPS PRIMARY is lost on one ND, or NAV ACCUR DOWNGRAD appears on one FMGS, during an RNAV(GNSS) approach THEN continue with the remaining AP/FD; WHEN on both THEN discontinue if visual references are not sufficient. (PRO-NOR-SOP-18-C p.547)
- WHEN the vertical deviation reaches 75 ft below the path (V/DEV > 3/4 dot) on an LNAV/VNAV approach THEN discontinue the approach (the FCOM prints no visual-reference exception for this case). (PRO-NOR-SOP-18-C p.547)
- WHEN the AP is still engaged at the entered minimum -50 ft THEN "DISCONNECT AP FOR LDG" pulses on the FMA; the AP disengages automatically at the MAP. (PRO-NOR-SOP-18-C p.546)
- WHEN a non precision approach is selected in the active F-PLN and an ILS is tuned manually on RAD NAV THEN the MCDU and PFD display "CHECK APPR SELECTION": the available guidance modes are APP NAV-FINAL once the APPR pb is pressed. (PRO-NOR-SRP-01-70 p.677)
- WHEN a go-around is flown THEN TOGA (even briefly) is needed to engage the GO-AROUND phase; without it the FMS does not engage it and flying over or close to the airport sequences the destination waypoint. (PRO-NOR-SOP-20 p.568)
- WHEN TOGA is selected THEN the FMA shows MAN TOGA / SRS / GA TRK or NAV / A/THR in blue, NAV being armed or engaged automatically depending on the approach guidance modes. (PRO-NOR-SOP-20 p.568)
- WHEN the required accuracy shown on the PROG page is HIGH THEN the RNP requirement is estimated fulfilled; WHEN LOW THEN crosscheck with raw data and inform ATC if the crosscheck is negative or raw data is unavailable. (PRO-SPO-51 p.769)
- WHEN the FMS position is lost after an IRS loss THEN the ND shows the message printed as "MAP NOT AVAIL GPS, PRIMARY LOST" and DIR TO is unavailable on both MCDUs (detail and CB procedure in `systems/fmgs-specificities.md`). (PRO-SUP-22-20-15 p.819)

## Open questions

- The assigned PRO-SPO-51 contains no RNP APCH / LNAV-VNAV procedure; the procedure comes from PRO-NOR-SOP-18-A/B/C and the other pages in the front matter. The mapping "RNP APCH = FCOM RNAV(GNSS)" rests on the note on PRO-NOR-SOP-18-A p.528; the chart strip says "RNAV, RNP Apch" (`charts/egss-rnp.md`). If the OM-A treats the EGSS approach as RNP AR, the RNAV(RNP) rows (47-57) would apply instead (not expected: no authorisation printed).
- No actor is printed on the SOP lines (see Notes). Actors in rows 12, 16, 21, 24, 27-30, 32-35, 37, 39, 44 come from the FCOM callout tables (PRO-NOR-SOP-90 p.580, p.586-587); the PF presses the APPR pb (row 18) and handles TOGA, rotation and the NAV or HDG reselection (rows 36, 40) per the FCTM only.
- Page used to activate the approach phase differs: "PERF DES page" (PRO-NOR-SOP-18-B p.534), "PERF page" (PRO-NOR-SRP-01-70 p.674, PRO-NOR-SOP-20 p.569), "PERF GO-AROUND page" for a second approach (FCTM NO-180 p.214, `approach/go-around.md` #13). The MCDU model should settle which page offers the prompt.
- The FCOM uses EPE / "estimated position accuracy" and HIGH/LOW; "ANP" is not used in these pages. The default required accuracy by flight phase is in DSC-22_20-20-20 (not in this volume) and the EGSS chart prints no RNP value, so the value to expect or enter in REQUIRED ACCUR for the session approach is unknown (the FCOM capability statement is RNP-0.3 in approach).
- Radial-equivalent factor: PRO-SPO-51 p.769 says "RNP multiplied by 1.2" (0.36 nm for RNP 0.3, computed) but the printed examples 6.1 / 12.2 / 4.9 nm (p.770-771) imply about 1.22.
- No upper temperature limit for baro-VNAV is printed in these pages; only a minimum OAT from the chart or the Operator (chart: -10 C). The FCTM cold weather paragraph (SI-010) is not in the FCOM extract.
- "If NAV accuracy is LOW, use TRK FPA mode" (PRO-NOR-SOP-18-C p.545) conflicts with TRK FPA "Not Authorized" for LNAV/VNAV (PRO-NOR-SOP-18-A p.528): no authorised guidance remains (inferred: do not fly the LNAV/VNAV approach with LOW accuracy).
- The RNAV(GNSS) section does not list "FINAL APP does not engage" as a discontinue case (the RNAV(RNP) list does, PRO-NOR-SOP-18-C p.551; the FCTM says consider interrupting the approach, `approach/npa-rnp.md` #14). Treated as a discontinue case here only by analogy.
- FCOM vs FCTM: the FCOM adds discontinue limits (V/DEV > 3/4 dot, XTK > 0.3 nm, and one versus both GPS PRIMARY LOST / NAV ACCUR DOWNGRAD) that `approach/npa-rnp.md` does not hold; the FCTM table there only says to interrupt on GPS PRIMARY LOST if visual references are insufficient. No contradiction found. The FCOM calls the decelerated approach the standard technique for FINAL APP (PRO-NOR-SOP-18-A p.530), consistent with the plan's decelerated final; early stabilised is allowed in listed circumstances. OM-A governs where it differs (not read).
- "Final Descent Point" is the FCOM term; the chart calls SS22F the FAF (2500 ft). That the FDP coincides with SS22F is inferred, not stated. The FCOM does not say when exactly to press the APPR pb for RNAV(GNSS) beyond "intermediate/final approach" and the position/clearance checks.
- The FINAL APP engagement conditions (what makes the arrow blue) are in the FCTM extract (`approach/npa-rnp.md` #10), not in these FCOM pages.
- Message names differ across pages: "FM/GPS POS DISAGREE" (PRO-SPO-51 p.770, p.772), "NAV FM/GPS POS DISAGREE" (PRO-SPO-51 p.773, PRO-NOR-SOP-18-C p.547), "FM/GPS POSITION DISAGREE" (PRO-NOR-SOP-18-C p.551). Recorded as printed; same ECAM message assumed.
- The V/DEV > 3/4 dot (75 ft below the path) discontinue rule is printed as its own bullet without the "if external visual references are not sufficient" qualifier of the other cases, and only for the side below the path; `sop/approach.md` (F26) reads it the same way.
- Page images viewed: PRO-NOR-SOP-18-A p.528 (guidance table row for LNAV/VNAV minima confirmed) and PRO-SUP-34 p.905 (minima tables). The p.529 table rows (LNAV minima, LPV minima, VOR/NDB, RNAV(RNP)) were read from text positions only.
- Not read or not transcribed: the decelerated pattern figure (PRO-NOR-SOP-18-B p.540, see `sop/approach.md` D1-D10); DSC pages cited by the FCOM; PRO-NOR-SOP-18-C ILS, FPA, circling and visual pages; OM-A stabilised approach, minima and approach ban values (company manual).
- Go-around rows 36-44 duplicate the FCOM go-around procedure (PRO-NOR-SOP-20); no FINAL APP specific go-around step is printed in the FCOM pages read. The AP "automatically disengages at the MAP" (MAPt is RW22 on the chart), so a go-around at the DA happens before that point.
- The session's required AP use: LIM-22-10 forbids AP off and FD off for the demonstrated 0.3 nm accuracy; the FCOM does not say whether AP1 or AP2 is used (one AP is stated only for RNP < 0.3 nm in RNP AR).
