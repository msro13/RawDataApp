---
topic: sop/cockpit-prep
sources:
  - doc: fcom
    section: PRO-NOR-SOP-06
    pages: 460-477
    revision: "11 DEC 13 (page footer; item idents 13 AUG 10 to 22 OCT 13)"
status: draft
---

# Cockpit preparation (FCOM PRO-NOR-SOP-06)

Notes:
- Done by the PF and the PNF "according to the panel scan sequence" below and the task sharing defined in the QRH (QRH/Task Sharing for Abnormal/Emergency Procedures, not read). The text pages print no actor per item, so Actor is `-` on every row except the two lines that name the PNF. (PRO-NOR-SOP-06 p.460)
- "*" = items marked by asterisks are the only steps to be completed during a transit stop. Kept as printed: on item names, and on block headings (a few blocks, e.g. *ADIRS, *FUEL, carry the "*" on the heading only). (PRO-NOR-SOP-06 p.460)
- Panel scan sequence (p.461) is a drawing with no text. Legend: CM1, CM2 and PF "AREA OF RESPONSIBILITY". As drawn (read from the image, inferred): PF = overhead panel (three columns), centre instrument panel and pedestal (three columns); CM1 = left lateral console, CM1 instrument panels and left half of the glareshield; CM2 = right lateral console, CM2 instrument panels and right half of the glareshield. (PRO-NOR-SOP-06 p.461)
- Block order as printed: introduction, panel scan sequence, overhead panel, centre instrument panel, pedestal, RMP, airfield data, ATC clearance, ACARS, FMGS initialization, FMGS data insertion, glareshield, lateral consoles, CM 1/2 instrument panels, FMGS data confirmation, ATC, fuel, takeoff briefing, PC dedicated to maintenance. No checklist is called in this SOP (the BEFORE START checklist is called in SOP-07).
- Dropped: the small numbers in the left margin (revision change bars, seen on the p.462 image) and the letters in the page footers (page-position marks).

## Flow

### INTRODUCTION: DOCUMENTATION AND MAINTENANCE

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | - | Technical (maintenance) log | OBTAIN; verify the certificate of maintenance and daily inspection (or similar) are up to date and signed; check the deferred or carried-forward defects | on entering the aircraft | PRO-NOR-SOP-06 p.460 |
| 2 | - | Fuel uplift | CHECK | if refueling has already been completed | PRO-NOR-SOP-06 p.460 |

### OVERHEAD PANEL: WHITE LIGHTS ON THE OVERHEAD PANEL

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 3 | - | * ALL WHITE LIGHTS | EXTINGUISH | during the scan sequence of the overhead panel (general rule, not listed again below) | PRO-NOR-SOP-06 p.462 |

### OVERHEAD PANEL: RCDR

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 4 | - | * RCDR GND CTL | ON | PARK BRK must be on to perform the test | PRO-NOR-SOP-06 p.462 |
| 5 | - | LOUDSPEAKER VOLUME knob | OFF (BOTH SIDES) | | PRO-NOR-SOP-06 p.462 |
| 6 | - | ACP INT/RAD sw (CAPT or F/O) | SET to INT | | PRO-NOR-SOP-06 p.462 |
| 7 | - | INTERPHONE VOLUME RECEPTION KNOB | RELEASE (turn up the volume to the maximum) | | PRO-NOR-SOP-06 p.462 |
| 8 | - | CVR TEST | PRESS AND MAINTAIN: an audio test signal and a beep every 4 s should be heard through the loudspeakers; talk through the handmike, ensure your voice is heard on the loudspeakers, and only then release the CVR test push button | use the handmike, not the boomset (the signal must be heard on the loudspeakers) | PRO-NOR-SOP-06 p.462 |

### OVERHEAD PANEL: EVAC

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 9 | - | CAPT & PURS/CAPT sw | AS RQRD (usual position is CAPT) | | PRO-NOR-SOP-06 p.462 |

### OVERHEAD PANEL: *ADIRS

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 10 | - | All ADIRS selector | NAV (align or realign IRS as appropriate; PRO-SUP-34 IRS Alignment Conditions) | | PRO-NOR-SOP-06 p.462 |

### OVERHEAD PANEL: EXT LT

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 11 | - | STROBE sw | AUTO | | PRO-NOR-SOP-06 p.463 |
| 12 | - | BEACON sw | OFF | | PRO-NOR-SOP-06 p.463 |
| 13 | - | REMAINING EXTERIOR LIGHTS | AS RQRD | | PRO-NOR-SOP-06 p.463 |

### OVERHEAD PANEL: *SIGNS

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 14 | - | * SIGNS sw | ON/AUTO | | PRO-NOR-SOP-06 p.463 |
| 15 | - | * EMER EXIT LT selector | ARM | | PRO-NOR-SOP-06 p.463 |
| 16 | - | Note | if the CIDS has been programmed (option) for a non-smoking flight, NO SMOKING or NO PORTABLE/ELEC DEVICE signs are permanently on, with the EXIT sw or NO SMOKING sw or NO PORTABLE/ELEC DEVICE sw at AUTO | | PRO-NOR-SOP-06 p.463 |

### OVERHEAD PANEL: CABIN PRESS

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 17 | - | LDG ELEV knob | AUTO | | PRO-NOR-SOP-06 p.463 |

### OVERHEAD PANEL: *AIR COND

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 18 | - | * PACK FLOW selector | AS RQRD: LO if the number of passengers is below 115; HI for abnormally hot and humid conditions; NORM for all other normal operating cases | | PRO-NOR-SOP-06 p.463 |

### OVERHEAD PANEL: ELEC

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 19 | - | ELEC pb (on the ECAM Control Panel) | PRESS | | PRO-NOR-SOP-06 p.463 |
| 20 | - | BAT 1 pb-sw and BAT 2 pb-sw | OFF then ON (initiates a charging cycle of the batteries) | | PRO-NOR-SOP-06 p.463 |
| 21 | - | ELEC SD page: current charge of the battery | CHECK below 60 A and decreasing | 10 s after setting all BAT pb-sw ON | PRO-NOR-SOP-06 p.463 |
| 22 | - | ELEC SD page: battery charge | wait until the end of the charging cycle of the batteries and perform the check again | if the charge of at least one battery is not below 60 A | PRO-NOR-SOP-06 p.464 |

### OVERHEAD PANEL: *FUEL

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 23 | - | FUEL MODE SEL pb-sw | MAN | if the center tank is less than 200 kg for the flight and the airline is affected by FUEL CTR TK PUMPS LO PR cautions on ground or in flight when the center tank is less than 200 kg | PRO-NOR-SOP-06 p.464 |
| 24 | - | CTR TK PUMP 1 pb-sw and CTR TK PUMP 2 pb-sw | OFF | same condition | PRO-NOR-SOP-06 p.464 |
| 25 | - | FUEL MODE SEL pb | CHECK AUTO | if the center tank is NOT less than 200 kg for the flight | PRO-NOR-SOP-06 p.464 |
| 26 | - | CAUTION | FUEL MODE SEL pb unduly left in MAN on ground, with CTR TK PUMP 1 pb and CTR TK PUMP 2 pb not in OFF: possibility of fuel spillage if there are any hidden failures | | PRO-NOR-SOP-06 p.464 |

### OVERHEAD PANEL: ENG 1 - ENG 2 FIRE

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 27 | - | ENG 1 FIRE pb-sw and ENG 2 FIRE pb-sw | CHECK IN and GUARDED | | PRO-NOR-SOP-06 p.464 |
| 28 | - | AGENT 1 light and AGENT 2 light | CHECK OFF | | PRO-NOR-SOP-06 p.464 |
| 29 | - | ENG 1 TEST pb and ENG 2 TEST pb | PRESS and MAINTAIN (ENG FIRE TEST description: DSC-26-20-20 Overhead Panel, not read) | | PRO-NOR-SOP-06 p.464 |

### OVERHEAD PANEL: AUDIO SWITCHING PANEL

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 30 | - | AUDIO SWITCHING selector | NORM | | PRO-NOR-SOP-06 p.464 |

### OVERHEAD PANEL: THIRD OCCUPANT AUDIO CONTROL PANEL

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 31 | - | PA knob | RECEPT (allows cabin attendant announcements to be recorded on the CVR; for proper recording set the volume at or above medium range) | | PRO-NOR-SOP-06 p.464 |

### OVERHEAD PANEL: MAINTENANCE PANEL

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 32 | - | ALL LIGHTS | CHECK OFF | | PRO-NOR-SOP-06 p.465 |

### CTR INSTRUMENT PANEL: ISIS

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 33 | - | * ISIS | CHECK: adjust brightness; check IAS, altimeter readings, altimeter settings and attitude display; check no flags (reset attitude if necessary); use of the ISIS bugs function is not recommended (DSC-34-25 Bugs Function) | | PRO-NOR-SOP-06 p.465 |

### CTR INSTRUMENT PANEL: *CLOCK

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 34 | - | CLOCK | CHECK and SET AS NECESSARY (DSC-31-55-10 GENERAL) | | PRO-NOR-SOP-06 p.465 |

### CTR INSTRUMENT PANEL: NOSEWHEEL STEERING

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 35 | - | * A/SKID & N/W STRG sw | ON | | PRO-NOR-SOP-06 p.465 |

### PEDESTAL: ACP

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 36 | - | INT knob | PRESS OUT / VOLUME CHECK (make sure INT volume is turned up to permit contact with the ground crew) | | PRO-NOR-SOP-06 p.465 |
| 37 | - | VHF | CHECK (transmission and reception) | | PRO-NOR-SOP-06 p.465 |
| 38 | - | HF | CHECK (transmission and reception); do not transmit on HF during refueling | if required for flight | PRO-NOR-SOP-06 p.466 |

### PEDESTAL: *WEATHER RADAR

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 39 | - | * Power supply sw | CHECK OFF | | PRO-NOR-SOP-06 p.466 |
| 40 | - | * WINDSHEAR sw | CHECK OFF | | PRO-NOR-SOP-06 p.466 |
| 41 | - | * GAIN knob | AUTO/CAL | | PRO-NOR-SOP-06 p.466 |
| 42 | - | * MODE selector | AS RQRD | | PRO-NOR-SOP-06 p.466 |

### PEDESTAL: SWITCHING PANEL

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 43 | - | All selectors | CHECK NORM | | PRO-NOR-SOP-06 p.466 |

### PEDESTAL: *ECAM CONTROL PANEL

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 44 | - | * STS pb | PRESS (check that the INOP SYS display is compatible with MEL; if a message is displayed in MAINTENANCE STATUS, see the PARKING procedure, PRO-NOR-SOP-22 Parking - General) | | PRO-NOR-SOP-06 p.466 |
| 45 | - | * PRESS pb | PRESS (check that the CAB PRESS page displays LDG ELEV AUTO, to confirm the correct position of the LDG ELEV knob) | | PRO-NOR-SOP-06 p.466 |

### PEDESTAL: COCKPIT DOOR

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 46 | - | ANN LT selector | TEST; check that the OPEN and FAULT lights (pedestal) and the three LED lights (overhead panel) come on | if required by local Airworthiness Authorities | PRO-NOR-SOP-06 p.466 |
| 47 | - | ANN LT selector | BRT; check that all lights go off | same condition | PRO-NOR-SOP-06 p.466 |
| 48 | - | CKPIT DOOR | CHECK CORRECT OPERATION: set the COCKPIT DOOR sw to UNLOCK, check that the door opens and the OPEN light comes on; with the door fully open release the sw (check it returns to NORM); close the door; check it is locked and the OPEN indication goes off | no condition printed on this row (see Open questions) | PRO-NOR-SOP-06 p.467 |
| 49 | - | CKPIT DOOR MECHANICAL OVERRIDE | CHECK (the door opens normally and closes when the mechanical override is used) | | PRO-NOR-SOP-06 p.467 |

### PEDESTAL: *ENG

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 50 | - | * THRUST lever | IDLE | | PRO-NOR-SOP-06 p.467 |
| 51 | - | * ENG MASTER sw | OFF | | PRO-NOR-SOP-06 p.467 |
| 52 | - | * ENG MODE selector | NORM | | PRO-NOR-SOP-06 p.467 |

### PEDESTAL: *PARKING BRK

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 53 | - | * PARK BRK handle | ON | | PRO-NOR-SOP-06 p.467 |
| 54 | - | * BRAKES PRESSURE | CHECK (normal indication on the ACCU and BRAKES PRESS indicator) | | PRO-NOR-SOP-06 p.467 |
| 55 | - | PARK BRK handle | OFF (increases the brake cooling) | if brakes are hot and chocks are in place | PRO-NOR-SOP-06 p.467 |

### PEDESTAL: GRAVITY GEAR EXTN

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 56 | - | GRAVITY GEAR EXTN | CHECK STOWED | | PRO-NOR-SOP-06 p.467 |

### PEDESTAL: ATC

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 57 | - | * ATC | SET FOR OPERATION (ATC selection so the transponder operates in mode S, DSC-34-50-10; TCAS is on standby; do not select TCAS before the holding point/lining up, to prevent interference to radar surveillance systems) | | PRO-NOR-SOP-06 p.467 |
| 58 | - | ALT RPTG | ON | | PRO-NOR-SOP-06 p.467 |
| 59 | - | ATC SYS 1 | SELECT (only system 1 is available in emergency electrical configuration) | for RVSM operations (PRO-SPO-50): SYS 1 if AP 1 is used, SYS 2 if AP 2 is used | PRO-NOR-SOP-06 p.468 |

### RMP

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 60 | - | RMP | ON | | PRO-NOR-SOP-06 p.468 |
| 61 | - | Green NAV light | CHECK OFF | | PRO-NOR-SOP-06 p.468 |
| 62 | - | SEL light | CHECK OFF | | PRO-NOR-SOP-06 p.468 |
| 63 | - | COM FREQUENCIES | TUNE (VHF 1 for ATC, the only VHF available in emergency electrical configuration; VHF 2 for ATIS and company frequencies; VHF 3 is normally devoted to ACARS) | | PRO-NOR-SOP-06 p.468 |

### AIRFIELD DATA

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 64 | - | * AIR FIELD DATA | OBTAIN (data needed to initialize the system and prepare the cockpit: RUNWAY IN USE, ALTIMETER SETTING, WEATHER DATA) | | PRO-NOR-SOP-06 p.468 |

### ATC CLEARANCE

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 65 | - | * ATC clearance | Obtain ATC clearance or use the probable clearance | | PRO-NOR-SOP-06 p.468 |

### ACARS

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 66 | - | * ACARS | Initialize ACARS at that point or after FMGS INITIALIZATION, as per company policy | | PRO-NOR-SOP-06 p.468 |

### FMGS INITIALIZATION

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 67 | - | FMGSs and FCU power-up tests | allow enough time (3 min) for completion; do not press pushbuttons until the tests are over; if the "PLEASE WAIT" message appears, do not press any MCDU key until the message clears | at electrical power-up | PRO-NOR-SOP-06 p.469 |
| 68 | - | * ENGINE & AIRCRAFT TYPE | CHECK | | PRO-NOR-SOP-06 p.469 |
| 69 | - | * FM database validity | CHECK: press the DATA key and display the STATUS page (if not displayed); check DATA BASE validity and stored WPT/NAVAIDS/RWY/ROUTES, if any; if applicable review the stored data for the deletion decision | | PRO-NOR-SOP-06 p.469 |
| 70 | - | CHECK DATA CYCLE message | the active database is no longer valid: on Day 28 of AIRAC Cycle #1 select AIRAC Cycle #2 | if the message triggers; prior to the first flight of the day (Honeywell FMS: the double AIRAC cycle of the NDB has one day in common, AIRAC#1 day 28 / AIRAC#2 day 1; DSC-22_20-50-10-25) | PRO-NOR-SOP-06 p.469 |
| 71 | - | * NAVAID DESELECTION | AS RQRD: display DATA, then POSITION MONITOR; on the SELECTED NAVAIDS page deselect the related NAVAID | if NOTAMs warn of any unreliable DME or VOR/DME | PRO-NOR-SOP-06 p.469 |
| 72 | - | * NAVAID DESELECTION | on the SELECTED NAVAIDS page deselect all NAVAID(s) through the RADIONAV SELECTED/DESELECTED prompt | for an RNP AR departure | PRO-NOR-SOP-06 p.469 |
| 73 | - | * FLIGHT PLAN INITIALIZATION | COMPLETE (sub-steps below) | | PRO-NOR-SOP-06 p.469 |
| 74 | - | INIT key | PRESS | | PRO-NOR-SOP-06 p.469 |
| 75 | - | INIT page: CO RTE or city pair | INSERT; check FROM/TO | | PRO-NOR-SOP-06 p.469 |
| 76 | - | INIT page: ALTN/CO RTE | CHECK/MODIFY | | PRO-NOR-SOP-06 p.470 |
| 77 | - | INIT page: flight number | ENTER the entire flight number exactly as on the ICAO flight plan, without inserting any space (for ATC needs) | | PRO-NOR-SOP-06 p.470 |
| 78 | - | INIT page: cost index | ENTER (and/or CHECK) | | PRO-NOR-SOP-06 p.470 |
| 79 | - | INIT page: initial CRZ FL | ENTER the intended initial CRZ FL, or CHECK if already supplied by the database; modify if necessary, taking into account ATC constraints or expected gross weight | | PRO-NOR-SOP-06 p.470 |
| 80 | - | INIT page: CRZ FL TEMP and tropopause level | CHECK and MODIFY to agree with forecast | | PRO-NOR-SOP-06 p.470 |
| 81 | - | INIT page: GND TEMP | ENTER (and/or CHECK) the expected ground temperature for take off | | PRO-NOR-SOP-06 p.470 |
| 82 | - | INIT page: IRS INIT prompt | PRESS | | PRO-NOR-SOP-06 p.470 |
| 83 | - | INIT page: alignment latitude/longitude | CHECK | | PRO-NOR-SOP-06 p.470 |
| 84 | - | * ADIRS POSITION INITIALIZATION | AS APPROPRIATE: confirm or insert the position coordinates for the IRS alignment (PRO-SUP-34 IRS Alignment Procedure) | | PRO-NOR-SOP-06 p.470 |
| 85 | - | * F-PLN A page | COMPLETE AND CHECK. With CO RTE inserted the F-PLN should include automatically the preferential or probable takeoff runway approach and landing runway, associated SIDs, STARs, transition and en-route waypoints (some databases include only departure and arrival airport IDENTs and en-route waypoints). Check, modify or insert the F-PLN in the order of the next three rows, according to ATIS, ATC or MET data | | PRO-NOR-SOP-06 p.470 |
| 86 | - | F-PLN A page: lateral revision at departure airport | select RWY, then SID, then TRANS using the scroll keys | | PRO-NOR-SOP-06 p.470 |
| 87 | - | F-PLN A page: lateral revision at WPT | for ROUTE modification, if needed (DSC-22_20-30-10-05 Lateral Revisions) | | PRO-NOR-SOP-06 p.470 |
| 88 | - | F-PLN A page: vertical revision | check or enter the climb speed limit and constraints according to ATC clearance; enter step altitude as appropriate | | PRO-NOR-SOP-06 p.470 |
| 89 | - | * WINDS | AS APPROPRIATE (choose between trip wind and forecast wind for CLB, CRZ and DES phases; DSC-22_20-30-20-05 Flight Phases) | | PRO-NOR-SOP-06 p.470 |
| 90 | - | * F-PLN | CHECK: F-PLN page and ND PLAN mode versus the computer (paper) flight plan or navigation chart; check DIST TO DEST along the F-PLN and compare it with the total distance computed for the flight on the computer (paper) flight plan | | PRO-NOR-SOP-06 p.471 |
| 91 | - | * SECONDARY FLIGHT PLAN | AS APPROPRIATE: routinely a copy of the active flight plan; options: (a) copy it but modify at a suitable WPT for an immediate return to the departure airfield (e.g. engine failure); (b) if weather is below landing minima at the departure airfield, make it the plan required for a diversion immediately after takeoff; (c) if a runway or SID change is possible during taxi, prepare it by copying the active flight plan and making the modifications | | PRO-NOR-SOP-06 p.471 |
| 92 | - | * RADIO NAV | CHECK: the VOR, ILS and ADF tuned by the FMGC; modify them if required and check the correct identifier is displayed on the ND and PFD (ILS); if unsatisfactory go through the audio check | | PRO-NOR-SOP-06 p.471 |

### FMGS DATA INSERTION: GROSS WEIGHT INSERTION (INIT B PAGE)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 93 | - | * ZFW/ZFWCG | INSERT | after completing all other insertions (avoids prediction recomputation at each flight plan or constraint change) | PRO-NOR-SOP-06 p.471 |
| 94 | - | * BLOCK FUEL | INSERT | after completing all other insertions | PRO-NOR-SOP-06 p.471 |
| 95 | - | CAUTION | the characteristic speeds on the MCDU (green dot, F, S, VLS) are computed from the ZFW and ZFWCG entered by the crew: this data must be carefully checked (Captain's responsibility) | | PRO-NOR-SOP-06 p.471 |
| 96 | - | ZFW/ZFWCG and fuel | acceptable to enter expected ZFW/ZFWCG to obtain predictions; likewise the expected fuel on board | if ZFW and ZFWCG are unavailable; if refueling has not been completed | PRO-NOR-SOP-06 p.472 |

### FMGS DATA INSERTION: TAKEOFF DATA INSERTION (PERF TAKEOFF PAGE)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 97 | - | * V1, VR, V2 | INSERT | | PRO-NOR-SOP-06 p.472 |
| 98 | - | * FLX TO TEMP | INSERT | | PRO-NOR-SOP-06 p.472 |
| 99 | - | * THR RED/ACC altitude | SET or CHECK | noise abatement procedure: set the acceleration altitude at or above 3 000 ft AGL and adjust the values to local noise abatement regulations | PRO-NOR-SOP-06 p.472 |
| 100 | - | * ENG OUT ACC altitude | SET or CHECK | | PRO-NOR-SOP-06 p.472 |
| 101 | - | * FLAPS/THS reminder | INSERT | | PRO-NOR-SOP-06 p.472 |
| 102 | - | * TO SHIFT | AS RQRD (enter the takeoff SHIFT distance; essential for position updating at takeoff and consequently for navigation accuracy) | if takeoff is from an intersection | PRO-NOR-SOP-06 p.472 |

### FMGS DATA INSERTION: CLIMB, CRUISE, DESCENT, SPEED PRESELECTION

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 103 | - | * PRESET SPEEDS | AS RQRD: on the PERF CLB page preselect green dot speed (shown in the FCU speed window and as a blue symbol on the PFD once CLB is active); on the PERF CRZ page select a CRZ MACH number (shown in the FCU speed window and on the PFD once CRZ is active) | close-in turn or close-in altitude constraint; constant CRZ Mach segment | PRO-NOR-SOP-06 p.472 |
| 104 | - | FCU SPD selector | PRESS to resume the managed speed profile (CLB) or ECON MACH (CRZ) | after the turn is completed or the altitude cleared; when ECON MACH may be resumed | PRO-NOR-SOP-06 p.472 |
| 105 | - | PERF CLB or PERF CRZ page | select ECON to cancel the preselected SPD/MACH | before activating the related phase | PRO-NOR-SOP-06 p.472 |
| 106 | - | SPD LIM | defaulted to 250 kt below 10 000 ft in the managed speed profile; may be cleared or modified on the VERT REV page at the origin (or a climb waypoint) | | PRO-NOR-SOP-06 p.472 |

### GLARESHIELD: LIGHTING

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 107 | - | GLARESHIELD INTEGRAL LIGHT selector and FLOOD LIGHT | AS RQRD | | PRO-NOR-SOP-06 p.473 |

### GLARESHIELD: *EFIS CONTROL PANEL

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 108 | - | * BARO REF | SET and CHECK: set QNH (or QFE) on the EFIS control panel and on the standby altimeter; check barometer settings and altitude indications on the PFD and standby altimeter (tolerance limits: PRO-SUP-34 Flight Instrument Tolerances - General) | | PRO-NOR-SOP-06 p.473 |
| 109 | - | * FD | CHECK ON | | PRO-NOR-SOP-06 p.473 |
| 110 | - | * LS | AS RQRD | | PRO-NOR-SOP-06 p.473 |
| 111 | - | Note (printed after LS) | do not engage the autothrust on ground, as it may generate the AUTO FLT A/THR OFF warning at engine start | | PRO-NOR-SOP-06 p.473 |
| 112 | - | * ND MODE and RANGE | AS RQRD: MODE ARC if the takeoff direction is approximately the departure direction, ROSE NAV if the direction change after takeoff is to be more than 70 ° (to display the area behind the aircraft); RANGE: minimum range that displays the first waypoint after departure, or as required for weather radar | | PRO-NOR-SOP-06 p.473 |
| 113 | - | * ADF/VOR sw | AS RQRD (display VOR and ADF needles as needed) | | PRO-NOR-SOP-06 p.473 |

### GLARESHIELD: *FCU

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 114 | - | * SPD MACH window | DASHED | | PRO-NOR-SOP-06 p.473 |
| 115 | - | * HDG V/S -TRK FPA pb | HDG V/S | | PRO-NOR-SOP-06 p.473 |
| 116 | - | * ALT window | INITIAL EXPECTED CLEARANCE ALT | | PRO-NOR-SOP-06 p.473 |

### LATERAL CONSOLES: OXYGEN MASK TEST

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 117 | - | WARNING | inform ground mechanics connected to the intercom system that a loud noise may be heard in the headset (prevents hearing damage) | before the test | PRO-NOR-SOP-06 p.474 |
| 118 | - | OXYGEN panel: CREW SUPPLY pb | CHECK ON | | PRO-NOR-SOP-06 p.474 |
| 119 | - | Glareshield: LOUDSPEAKERS | ON | | PRO-NOR-SOP-06 p.474 |
| 120 | - | Audio control panel: INT reception knob | PRESS OUT-ADJUST | | PRO-NOR-SOP-06 p.474 |
| 121 | - | Audio control panel: INT/RAD sw | INT | | PRO-NOR-SOP-06 p.474 |
| 122 | - | Mask stowage box: reset/test button | PRESS and HOLD in the direction of the arrow; check the blinker turns yellow for a short time, then goes black | | PRO-NOR-SOP-06 p.475 |
| 123 | - | Mask stowage box: emergency pressure selector | PRESS while holding the reset/test button down; check the blinker turns yellow and stays yellow as long as the selector is pressed; listen for oxygen flow through the loudspeakers (warn any engineer whose headset may be connected to the nose intercom of the loud noise) | | PRO-NOR-SOP-06 p.475 |
| 124 | - | Mask stowage box: reset/test button and N 100 % selector | CHECK the reset/test button returns to the up position and the N 100 % selector is in the 100 % position | | PRO-NOR-SOP-06 p.475 |
| 125 | - | Mask stowage box: emergency pressure selector | PRESS again; check the blinker does not turn yellow (the mask is not supplied) | | PRO-NOR-SOP-06 p.475 |
| 126 | - | ECAM DOOR/OXY page: REGUL LO PR message | CHECK OFF (ensures the LP valve is open; an LP valve failed closed may not be detected during the mask test because of residual pressure) | after having checked all masks | PRO-NOR-SOP-06 p.475 |

### CM 1/2 INSTRUMENT PANELS

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 127 | - | PFD and ND brightness knob | AS RQRD (check the ND outer ring to maximum range, radar display) | | PRO-NOR-SOP-06 p.475 |
| 128 | - | LOUDSPEAKER VOLUME knob | SET (around the 1 o'clock position) | | PRO-NOR-SOP-06 p.475 |
| 129 | - | * PFD | CHECK: PFD/ND not transferred; correct display when ATT and HDG are available; IAS, FMA, initial target ALT, altimeter readings, VSI, altimeter settings, heading and attitude display | | PRO-NOR-SOP-06 p.475 |
| 130 | - | * ND | CHECK: correct display; crosscheck the compass indication on the ND and DDRMI; ground speed less than 5 kt, heading, initial waypoint, VOR ADF indications | | PRO-NOR-SOP-06 p.475 |

### FMGS DATA CONFIRMATION

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 131 | - | * AIRFIELD DATA | CONFIRM | | PRO-NOR-SOP-06 p.476 |
| 132 | - | * ATC CLEARANCE | OBTAIN | | PRO-NOR-SOP-06 p.476 |
| 133 | - | * IRS ALIGN | CHECK: on the POSITION MONITOR page the IRS are in NAV mode and the distance between each IRS and the FMS position is lower than 5 nm; select ND in ROSE-NAV or ARC mode and confirm the aircraft position is consistent with the airport position, the SID and the surrounding NAVAIDs | | PRO-NOR-SOP-06 p.476 |
| 134 | PNF | * GROSS WEIGHT INSERTION | CHECK (the PNF checks FMGS data) | | PRO-NOR-SOP-06 p.476 |
| 135 | PNF | * TO DATA | CALCULATE/CHECK (the PNF calculates and checks takeoff data) | | PRO-NOR-SOP-06 p.476 |
| 136 | - | * F-PLN A page | CHECK: select the EFIS CSTR pushbutton switch on; ensure the inserted F-PLN agrees with planned routes (PRO-NOR-SRP-01-10 FMGS Initialization); use the scroll key to check the whole F-PLN thoroughly, using ND in PLAN mode as necessary (tracks and distances between waypoints are on the second line from the top of the MCDU; SID and EOSID tracks and distances must be checked from the appropriate navigation charts); check speed and altitude constraints; add new speed or altitude constraints if required | | PRO-NOR-SOP-06 p.476 |

### ATC

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 137 | - | * ATC CODE | SET | | PRO-NOR-SOP-06 p.476 |

### FUEL

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 138 | - | * FUEL QTY | CHECK: ECAM fuel on board corresponds to the F-PLN; fuel imbalance is within limits; crosscheck that the Fuel On Board (FOB) recorded at the end of the last flight plus the fuel uplift (if any) is consistent with the current FOB (an abnormal discrepancy means a maintenance action is due) | | PRO-NOR-SOP-06 p.477 |

### TAKEOFF BRIEFING

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 139 | - | * TAKEOFF BRIEFING | PERFORM | | PRO-NOR-SOP-06 p.477 |

### PC DEDICATED TO MAINTENANCE

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 140 | - | PC dedicated to maintenance (in front of the lower stowage at the RH rear corner) | CHECK stowed; check the light of its manual switch is off (if not, switch it off) | | PRO-NOR-SOP-06 p.477 |
| 141 | - | Associated printer (in front of RH rear of the cockpit) | CHECK stowed | | PRO-NOR-SOP-06 p.477 |

## Limits and criteria

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| FMGS and FCU power-up tests | allow 3 min; no pushbutton presses until over | electrical power-up | PRO-NOR-SOP-06 p.469 |
| Battery charge (ELEC SD page) | below 60 A and decreasing | 10 s after setting all BAT pb-sw ON | PRO-NOR-SOP-06 p.463 |
| Center tank fuel | less than 200 kg for the flight: FUEL MODE SEL MAN and CTR TK PUMP 1 and 2 OFF (airlines affected by FUEL CTR TK PUMPS LO PR cautions); otherwise FUEL MODE SEL AUTO | overhead FUEL | PRO-NOR-SOP-06 p.464 |
| PACK FLOW selector | LO below 115 passengers; HI abnormally hot and humid; NORM otherwise; HI is automatic when the APU supplies | overhead AIR COND | PRO-NOR-SOP-06 p.463 |
| CVR test beep | every 4 s, heard on the loudspeakers | RCDR | PRO-NOR-SOP-06 p.462 |
| Acceleration altitude (noise abatement) | at or above 3 000 ft AGL | PERF TAKEOFF | PRO-NOR-SOP-06 p.472 |
| SPD LIM default | 250 kt below 10 000 ft | managed speed profile | PRO-NOR-SOP-06 p.472 |
| ND mode choice | ARC if takeoff direction is about the departure direction; ROSE NAV if direction change after takeoff is more than 70 ° | EFIS control panel | PRO-NOR-SOP-06 p.473 |
| LOUDSPEAKER VOLUME knob | around the 1 o'clock position | CM 1/2 instrument panels | PRO-NOR-SOP-06 p.475 |
| Ground speed shown on ND | less than 5 kt | ND check | PRO-NOR-SOP-06 p.475 |
| IRS to FMS position distance | lower than 5 nm; IRS in NAV mode | POSITION MONITOR page, IRS ALIGN check | PRO-NOR-SOP-06 p.476 |

## System behaviour

- WHEN the APU is supplying THEN the pack controllers select HI flow automatically, whatever the PACK FLOW selector position. (PRO-NOR-SOP-06 p.463)
- WHEN the CIDS is programmed (option) for a non-smoking flight THEN NO SMOKING or NO PORTABLE/ELEC DEVICE signs stay on permanently with the switch at AUTO. (PRO-NOR-SOP-06 p.463)
- WHEN the FMGSs and FCU are powered up THEN they run internal tests (about 3 min); while "PLEASE WAIT" is displayed, MCDU keys must not be pressed. (PRO-NOR-SOP-06 p.469)
- WHEN the CHECK DATA CYCLE message triggers THEN the active navigation database is no longer valid. (PRO-NOR-SOP-06 p.469)
- WHEN ZFW, ZFWCG and BLOCK FUEL are inserted THEN the FM gives all predictions and the EXTRA fuel, if any. (PRO-NOR-SOP-06 p.472)
- WHEN a CLB speed is preselected on the PERF CLB page THEN it shows in the FCU speed window and on the PFD (blue symbol) once the CLB phase is active; same for a CRZ MACH preselected on the PERF CRZ page. (PRO-NOR-SOP-06 p.472)
- WHEN the autothrust is engaged on the ground THEN the AUTO FLT A/THR OFF warning may be generated at engine start. (PRO-NOR-SOP-06 p.473)
- WHEN the ATC is set for operation THEN the transponder works in mode S and TCAS is on standby. (PRO-NOR-SOP-06 p.467)

## Open questions

- Actor: the 18 text pages print no actor per item (only "The PNF checks / calculates ..." on p.476). The area of responsibility per panel is available only from the p.461 drawing (legend CM1 / CM2 / PF), read here from the image, and from the QRH task sharing, which is not read. Which pilot does each block in the session is therefore not stated by the FCOM text.
- "*" (transit stop): the mark is printed on item names and, for some blocks (*ADIRS, *FUEL, *CLOCK, *ENG, *PARKING BRK, *WEATHER RADAR, *ECAM CONTROL PANEL, *EFIS CONTROL PANEL, *FCU, *SIGNS, *AIR COND), also on the heading; the sub-lines without a "*" under a starred heading (e.g. All ADIRS selector, the FUEL sub-steps) are not individually marked. Not relevant to a cold-and-dark start.
- COCKPIT DOOR (p.466-467): "If required by local Airworthiness Authorities:" is printed once before the ANN LT TEST/BRT lines; the extracted text does not show whether it also covers the CKPIT DOOR operation and mechanical override checks on p.467. The rows keep the condition on the two ANN LT rows only. Page images of p.466-467 not viewed.
- FM database validity (p.469): the "CHECK DATA CYCLE" paragraph is printed after the Honeywell FMS bullet (with a gap, probably a figure); whether it applies to Honeywell FMS only is not stated. The figure was not viewed.
- ND outer ring (p.475): "Check the ND outer ring to maximum range (radar display)" is copied as printed; the control meant is not named.
- The mask stowage box drawings (p.474-475) and the p.461 arrow directions were not interpreted beyond what is stated above.
- Referenced but not read: PRO-SUP-34 (IRS Alignment Conditions / Procedure, Flight Instrument Tolerances), DSC-26-20-20 (ENG FIRE TEST), PRO-NOR-SOP-22 (Parking), DSC-34-25 (ISIS bugs), DSC-31-55-10 (clock), DSC-34-50-10 (ATC/transponder), PRO-SPO-50 (RVSM), DSC-22_20-50-10-25, DSC-22_20-30-10-05, DSC-22_20-30-20-05, PRO-NOR-SRP-01-10 (FMGS initialization), QRH Task Sharing.
- Images viewed for this file: p.461 (panel scan sequence), p.462 (to identify the margin numbers).
