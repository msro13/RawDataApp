---
topic: abnormal/memory-items
sources:
  - doc: fcom
    section: PRO-ABN-80 (G EMER DESCENT, M WINDSHEAR, N WINDSHEAR AHEAD)
    pages: 398-399, 407-409
    revision: "11 DEC 13"
  - doc: fcom
    section: PRO-ABN-34 (B EGPWS ALERTS, AE STALL WARNING, AF TCAS WARNINGS, AG/AH UNRELIABLE SPEED INDICATION/ADR CHECK PROC; p.301 also OVERSPEED limits)
    pages: 278-279, 301-307
    revision: "11 DEC 13"
  - doc: fcom
    section: PRO-ABN-32 (O LOSS OF BRAKING)
    pages: 255
    revision: "15 FEB 13"
  - doc: fcom
    section: PRO-ABN-10 (I STALL RECOVERY, J STALL WARNING AT LIFT-OFF)
    pages: 54-55
    revision: "11 DEC 13"
  - doc: fcom
    section: PRO-ABN-80 D (CREW INCAPACITATION)
    pages: 392
    revision: "11 DEC 13"
  - doc: fcom
    section: PRO-ABN-01 (memory-item list, task sharing, initiation of procedures)
    pages: 37-38
    revision: "11 DEC 13"
  - doc: fcom
    section: PRO-NOR-SOP-90 (standard callouts, memory items)
    pages: 583
    revision: "11 DEC 13"
  - doc: qrh
    section: ABN 32.01A, 34.01A-C, 34.05A, 34.07A, 80.05A, 80.08A, 80.11A, 80.12A-B (the split files are mislabelled ABN-29-SUM3, ABN-34-A, ABN-34-D, ABN-70-B; TOC on p.24-25)
    pages: 65, 71-73, 78, 80, 106, 109, 112-114
    revision: "11 DEC 13 (32.01A: 15 FEB 13)"
  - doc: fctm
    section: AO-034 (unreliable airspeed technique)
    pages: 273, 275-280
    revision: "06 MAR 14"
  - doc: fctm
    section: AO-090 (EMERGENCY DESCENT)
    pages: 284-285
    revision: "06 MAR 14"
  - doc: fctm
    section: AO-032 (LOSS OF BRAKING)
    pages: 270-271
    revision: "15 FEB 13"
  - doc: fctm
    section: AO-020 (STALL RECOVERY, STALL WARNING AT LIFT-OFF; outside the assigned list)
    pages: 242, 246-247
    revision: "06 MAR 14"
  - doc: fctm
    section: SI-060 (TCAS; outside the assigned list)
    pages: 331-333
    revision: "06 MAR 14"
  - doc: fctm
    section: SI-010 (WINDSHEAR; outside the assigned list)
    pages: 310-312
    revision: "06 MAR 14"
  - doc: fctm
    section: OP-020 (GPWS/SHEAR escape), OP-040 (memory-item list); outside the assigned list
    pages: 44, 72
    revision: "06 MAR 14"
status: draft
---

# Memory items (abnormal), A320ceo CFM56-5B

Study guide for the LPC: user = F/O = PF, Captain = PNF (the FCTM and FCOM say PF / PNF; PNF = PM in the session). FCOM and QRH are the A318/A319/A320/A321 editions dated 11 DEC 13 (QRH MSN 9761, 18-CMHE). The FCTM is the 06 MAR 14 edition. The company OM was not consulted.

Conventions used in the tables:

- `[M]` in Item = memory item (done without referring to paper). Scope per item as stated in its header: PRO-ABN-01 p.37 lists whole procedures, or only the "immediate actions" for EMER DESCENT and UNRELIABLE SPEED.
- Actor: as the document names it; `PF†` = not named on the procedure line but a PF duty by the PRO-ABN-01 p.37 split (thrust levers, flight path and airspeed, configuration requests, navigation, communications); `-` = not stated.
- Ref: FCOM page first, then the QRH page when the QRH prints the same lines. A QRH difference is flagged in the item's "Differences" line.
- Printed-order step numbers continue across the sub-headings of one procedure.

## General

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Memory-item procedures (FCOM) | CREW INCAPACITATION; EGPWS; immediate actions of EMER DESCENT; immediate actions of UNRELIABLE SPEED INDICATION/ADR CHECK PROC; LOSS OF BRAKING; STALL RECOVERY; STALL WARNING AT LIFT-OFF; TCAS; WINDSHEAR; WINDSHEAR AHEAD | "to be applied without referring to paper" | PRO-ABN-01 p.37 |
| Memory items (FCTM list) | immediate actions of EMER DESCENT; immediate actions for an unreliable speed indication; loss of braking; windshear (reactive and predictive); EGPWS and GPWS; TCAS; stall recovery and stall warning at lift-off | "very few memory items" (CREW INCAPACITATION is not in this list) | FCTM OP-040 p.72 |
| PF duties | thrust levers; control of flight path and airspeed; aircraft configuration (requests changes); navigation; communications | the PF remains PF throughout the procedure | PRO-ABN-01 p.37 |
| PNF duties | monitor and read aloud ECAM and checklists; perform required actions or those requested by the PF; use engine master switches, cockpit C/Bs, IR and guarded switches with the PF's confirmation (except on the ground) | | PRO-ABN-01 p.37 |
| Initiation of procedures | on the PF's command; no action (apart from cancelling audio warnings with MASTER WARN) until the flight path is established and, for a failure during takeoff, approach or go-around, the aircraft is at least 400 ft above the runway; in some emergency cases, with the flight path established, the PF may start before 400 ft | general rule of the abnormal chapter; see Open questions on memory items | PRO-ABN-01 p.38 |
| Purpose of the memory-item callouts | call out the procedure title (in most cases) so the crew is aware and prepared (crew coordination, task sharing, communication) | | PRO-NOR-SOP-90 p.583 |

## EMER DESCENT

FCOM PRO-ABN-80 G p.398-399 (ident 03 DEC 13); QRH 80.05A p.106 (ident 03 DEC 13). Memory scope: only the immediate actions (rows 1-6); the QRH heading is "IMMEDIATE ACTION", the FCOM's "IMMEDIATE ACTIONS". Rows 7-15 follow once the descent is established.

### Procedure

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | - | [M] CREW OXY MASKS | ON | emergency descent required: only on positive confirmation that cabin altitude and rate of climb are excessive and uncontrollable; the CAB PR EXCESS CAB ALT warning counts as that confirmation even if the CAB PRESS SD page does not show it | PRO-ABN-80 p.398; QRH p.106; FCTM AO-090 p.284 |
| 2 | PF† | [M] EMER DESCENT | ANNOUNCE (PA) | inform the cabin of the emergency descent on the PA system (the wording is not printed) | PRO-ABN-80 p.398; QRH p.106 |
| 3 | - | [M] SIGNS | ON | | PRO-ABN-80 p.398; QRH p.106 |
| 4 | PF† | [M] EMER DESCENT | INITIATE | descend with the AP engaged: turn the ALT selector knob and pull; turn the HDG selector knob and pull; adjust the target SPD/MACH; the AP may also be used in EXPEDITE mode | PRO-ABN-80 p.398; QRH p.106 |
| 5 | PF† | [M] THR LEVERS | IDLE | if A/THR not engaged; if A/THR is engaged check "THR IDLE" on the FMA, if not engaged retard the thrust levers | PRO-ABN-80 p.398; QRH p.106 |
| 6 | PF† | [M] SPD BRK | FULL | extension significantly increases VLS; let the speed increase before using the speedbrakes, to avoid AP disconnection and automatic speedbrake retraction (angle-of-attack protection) | PRO-ABN-80 p.398; QRH p.106 |
| 7 | - | Target level | EMER DESCENT FL 100 or minimum allowable altitude | WHEN DESCENT ESTABLISHED | PRO-ABN-80 p.398; QRH p.106 |
| 8 | PF† | SPEED | MAX/APPROPRIATE | CAUTION: descend at the maximum appropriate speed; if structural damage is suspected use the flight controls with care and reduce speed as appropriate | PRO-ABN-80 p.398; QRH p.106 |
| 9 | - | Landing gear | may be extended below 25 000 ft; speed must then be reduced to VLO/VLE | optional | PRO-ABN-80 p.398; QRH p.106 |
| 10 | - | ENG MODE SEL | IGN | | PRO-ABN-80 p.398; QRH p.106 |
| 11 | PF† | ATC | NOTIFY | nature of the emergency and intentions; if not in contact with ATC, distress message on VHF 121.5 MHz, or HF 2 182 kHz or 8 364 kHz | PRO-ABN-80 p.398-399; QRH p.106 |
| 12 | PF† | ATC XPDR 7700 | CONSIDER | squawk 7700 unless otherwise specified by ATC | PRO-ABN-80 p.399; QRH p.106 |
| 13 | - | Oxygen diluter selector | N (note, no action line printed) | to save oxygen; left at 100 % the quantity may not cover the whole descent profile; FCOM only: keep crew communication working with the masks on and avoid continuous interphone use (mask breathing noise) | PRO-ABN-80 p.399; QRH p.106 |
| 14 | - | MAX FL | 100/MEA | | PRO-ABN-80 p.399; QRH p.106 |
| 15 | - | PAX OXY MASKS | MAN ON | IF CAB ALT > 14000 feet; confirms the masks are released; notify the cabin crew when a safe level is reached and cabin oxygen is no longer needed | PRO-ABN-80 p.399; QRH p.106 |

Differences FCOM / QRH: the QRH moves the sentence "Use of the autopilot is also permitted in EXPEDITE mode" into a note under WHEN DESCENT ESTABLISHED and words the INITIATE note "The recommendation is to descend with the AP engaged"; the FCOM has the extra oxygen-mask interphone remark (row 13). Action lines and values are the same. (QRH p.106)

### FCTM technique

- The immediate actions are done from memory; AP and A/THR use is "strongly recommended"; the FCU selections go right to left: ALT, HDG, SPD. (FCTM AO-090 p.285)
- At high levels extend the speedbrakes slowly while monitoring VLS, to avoid the angle-of-attack protection retracting them and possibly disconnecting the AP; with suspected structural damage use the speedbrakes with caution. (FCTM AO-090 p.285)
- Once established in the descent the PF requests the ECAM actions, if any, or the QRH. (FCTM AO-090 p.285)
- Press PAX OXY MASK MAN ON only when cabin altitude clearly will exceed 14 000 ft. (FCTM AO-090 p.285)
- After removing the mask: close the mask box and reset the control slide to deactivate the mask microphone. (FCTM AO-090 p.285)

### Callouts

| Trigger | Who | Callout | Reply | Ref |
|---|---|---|---|---|
| Emergency descent required | PF (task sharing; who is not printed) | "EMERGENCY DESCENT" | - | PRO-NOR-SOP-90 p.583 |

### Limits

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Target level | FL 100 or minimum allowable altitude; MAX FL 100/MEA | once descent established | PRO-ABN-80 p.398-399 |
| Gear extension | below 25 000 ft, at or below VLO/VLE | optional | PRO-ABN-80 p.398 |
| VMO/MMO; VLE | 350/.82 (235/0.60 in case of dispatch with landing gear down); 280/.67 | speed limits; the VLO value is not printed on these pages | PRO-ABN-34 p.301 |
| PAX OXY MASKS | MAN ON if CAB ALT > 14000 ft | | PRO-ABN-80 p.399 |
| Distress frequencies | VHF 121.5 MHz; HF 2 182 kHz or 8 364 kHz | not in contact with ATC | PRO-ABN-80 p.399 |
| Squawk | 7700 | unless ATC specifies otherwise | PRO-ABN-80 p.399 |
| Descent rate and time (FCTM) | about 7 000 ft/min at idle thrust, high speed, speedbrakes out; FL 390 to FL 100 takes about 4 min and 40 nm | | FCTM AO-090 p.285 |
| MORA on the ND | highest MORA within an 80 nm circle round the aircraft | when displayed | FCTM AO-090 p.285 |

## UNRELIABLE SPEED

FCOM PRO-ABN-34 AG p.303 (general, ident 17 MAR 11) and AH p.304-307 (procedure, ident 04 MAY 12 / 17 MAR 11); QRH 34.01A-C p.71-73 (ident 08 FEB 13). Memory scope: only the "MEMORY ITEMS" block (rows 1-10). The QRH p.71 image shows it in a frame that ends right after "Level off for troubleshooting"; "GPS ALTITUDE" is outside the frame. The FCOM text prints the same lines under "MEMORY ITEMS:" (its frame was not viewed). The QRH heading is "UNRELIABLE SPEED INDICATION / ADR CHECK PROC".

### Procedure

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | PF† | [M] AP/FD | OFF | If the safe conduct of the flight is impacted; FCTM: apply the memory items if in doubt about flying the aircraft safely in the short term (situation awareness lost, or current pitch and thrust not appropriate, or unexpected flight path) | PRO-ABN-34 p.304; QRH p.71; FCTM AO-034 p.278 |
| 2 | PF† | [M] A/THR | OFF | | PRO-ABN-34 p.304; QRH p.71 |
| 3 | PF† | [M] PITCH/THRUST | 15°/TOGA | Below THRUST RED ALT | PRO-ABN-34 p.304; QRH p.71 |
| 4 | PF† | [M] PITCH/THRUST | 10°/CLB | Above THRUST RED ALT and Below FL 100 | PRO-ABN-34 p.304; QRH p.71 |
| 5 | PF† | [M] PITCH/THRUST | 5°/CLB | Above THRUST RED ALT and Above FL 100 | PRO-ABN-34 p.304; QRH p.71 |
| 6 | PF† | [M] FLAPS | MAINTAIN CURRENT CONF | if CONF 0(1)(2)(3) (printed exactly so, brackets included) | PRO-ABN-34 p.304; QRH p.71 |
| 7 | PF† | [M] FLAPS | SELECT CONF 3 AND MAINTAIN | if CONF FULL | PRO-ABN-34 p.304; QRH p.71 |
| 8 | - | [M] SPEEDBRAKES | CHECK RETRACTED | | PRO-ABN-34 p.304; QRH p.71 |
| 9 | PF† | [M] L/G | UP | | PRO-ABN-34 p.304; QRH p.71 |
| 10 | PF† | [M] Level off for troubleshooting | level off | When at, or above MSA or Circuit Altitude | PRO-ABN-34 p.304; QRH p.71 |
| 11 | - | GPS ALTITUDE | Display on MCDU | outside the memory-item frame | PRO-ABN-34 p.304; QRH p.71 |
| 12 | PF† | AP/FD | OFF | To level off for troubleshooting | PRO-ABN-34 p.305; QRH p.71 |
| 13 | PF† | A/THR | OFF | note: check the actual slat/flap configuration on ECAM, flap auto-retraction may occur | PRO-ABN-34 p.305; QRH p.71 |
| 14 | PF† | Pitch/thrust for initial level off | per the table under Limits | | PRO-ABN-34 p.305; QRH p.71 |
| 15 | PF† | FLYING TECHNIQUE TO STABILIZE SPEED | adjust pitch to fly the required flight path; when the target pitch is reached on the intended path, adjust thrust to target: pitch tends to increase = aircraft slow, increase thrust; pitch tends to decrease = aircraft fast, decrease thrust | | PRO-ABN-34 p.305; QRH p.71 |
| 16 | - | PROBE/WINDOW HEAT | ON | WHEN FLIGHT PATH IS STABILIZED | PRO-ABN-34 p.306; QRH p.72 |
| 17 | - | TECHNICAL RECOMMENDATIONS | Respect Stall Warning; monitor speed through IRS or GPS ground speed variations | CAUTION: if the failure is due to radome destruction, drag increases, so N1 must be increased by 5 % and fuel flow rises by about 27 % | PRO-ABN-34 p.306; QRH p.72 |
| 18 | - | AFFECTED ADR IDENTIFICATION | crosscheck all speed indications; use the QRH Operating Speeds table (FPE In Flight Performance; F and S speeds) or the Severe Turbulence table (QRH Operational Data; clean speed) | | PRO-ABN-34 p.306; QRH p.72 |
| 19 | - | Faulty ADR(s) | OFF | If at least one ADR is reliable | PRO-ABN-34 p.306; QRH p.72 |
| 20 | - | REMAINING AIR DATA | CONFIRM | alternate sources: GPS altitude; GPS and IRS ground speeds, taking altitude and wind into account | PRO-ABN-34 p.306; QRH p.72 |
| 21 | - | ONE ADR | KEEP ON | If affected ADR(s) cannot be identified, or all ADRs are affected: When above FL 250 | PRO-ABN-34 p.306; QRH p.72 |
| 22 | - | TWO ADRs | OFF | same; prevents the flight control laws using two coherent but unreliable ADR data; continue with the Climb, Cruise and Descent tables | PRO-ABN-34 p.306; QRH p.72 |
| 23 | - | ALL ADRs P/B | OFF | When below FL 250, if speed still unreliable; replaces the PFD speed scale and altitude by the Back Up Speed Scale and GPS altitude | PRO-ABN-34 p.306; QRH p.72 |
| 24 | - | SPD | FLY THE GREEN | same; ECAM "NAV ADR 1+2+3 FAULT" is printed under this line | PRO-ABN-34 p.306; QRH p.72 |

Differences FCOM / QRH: identical lines and values. The FCOM adds the general page (p.303: causes, symptoms, BUSS rule) that the QRH does not print; the cruise table refers to "PRO-SUP-91-10 General (SEVERE TURBULENCE)" in the FCOM and to "Operational Data (OPS SEVERE TURBULENCE)" in the QRH; the QRH p.72 shows a revision mark on "WHEN FLIGHT PATH IS STABILIZED" (wording of a "Refer to"). (PRO-ABN-34 p.307; QRH p.73)

### FCTM technique

- Three steps: memory items (if necessary), troubleshooting and isolation, flight using pitch/thrust references. (FCTM AO-034 p.276)
- Apply the procedure when the ECAM line "ADR CHECK PROC...CONSIDER" appears (for example with NAV ADR DISAGREE), or when an erroneous indication is suspected without an ECAM alert. (FCTM AO-034 p.276; the FCOM NAV ADR DISAGREE page prints "ADR CHECK PROC ... APPLY" under "IF SPD DISAGREE", PRO-ABN-34 p.279)
- Suspect it on: speed discrepancy between ADR 1, 2, 3 and standby; fluctuating or unexpected speed or altitude; abnormal pitch / thrust / speed / altitude / V/S correlation; abnormal AP/FD/A/THR behaviour; STALL or OVERSPEED warning or FLAP RELIEF message contradicting the indicated speeds; baro altitude inconsistent with radio height; aerodynamic noise inconsistent with the speed; normal gear extension impossible on approach. (FCTM AO-034 p.276; PRO-ABN-34 p.303)
- Rely on the STALL warning (angle-of-attack based, unaffected by erroneous speed). An OVERSPEED warning may be false or real; buffet with an OVERSPEED VFE warning shows real overspeed. (FCTM AO-034 p.276; PRO-ABN-34 p.303)
- Task sharing: the PNF confirms any discrepancy between the standby speed indications and his/her PFD, and between his/her PFD and the PF's PFD. Barometric altitude may be wrong, so level flight may be inaccurate and the transponder may send a wrong altitude: advise ATC without delay. (FCTM AO-034 p.277)
- Apply the QRH level-off and troubleshooting without delay once the PF has stabilised the memory pitch and thrust; flying the memory values for long can exceed the speed limits. Respect the STALL warning. (FCTM AO-034 p.278)
- Level off with the "PITCH/THRUST TABLE FOR INITIAL LEVEL OFF". If altitude data is unreliable the FPV and V/S are affected too: GPS altitude is the only way to confirm level flight; with reliable altitude use the FPV. (FCTM AO-034 p.278)
- With FPV or GPS altitude available: hold level flight (FPV on the horizon or constant GPS altitude), set thrust from the table and compare the resulting pitch with the table pitch: above it = slow, increase thrust; below it = fast, decrease thrust; when the pitch gets close to the table pitch, re-set the table thrust. With neither: set table pitch and thrust and wait; expect a long stabilisation time and large altitude variations. (FCTM AO-034 p.279)
- Do not instinctively reject an outlier ADR: two or all three ADRs can give identical wrong data. Switch an ADR off and follow the resulting ECAM drills. If at least one ADR is judged reliable, use it and stop the procedure; if none can be identified, switch two ADRs off and keep one on. (FCTM AO-034 p.279)
- Switch an ADR off with its ADR pushbutton, not the rotary selector (the selector also cuts the IR supply). (FCTM AO-034 p.273)
- Pitch/thrust tables can be used directly when no speed is reliable (for example dual pitot-heat failure plus an ADR failure) or when levelling off is not convenient (for example descending close to destination). (FCTM AO-034 p.279-280)
- Change only one parameter at a time (speed, altitude or configuration); fly a wide pattern and a stabilised approach; for the final approach prefer a standard ILS with a -3° G/S: starting the final descent at VAPP, on -3°, with the table thrust, the pitch should be close to the table pitch; adjust by varying thrust. (FCTM AO-034 p.280)
- Above FL 250 unreliable speed is mostly temporary (pitot contamination that clears after a few minutes); at low altitude it is mostly permanent (pitot obstructed by rain, severe icing or foreign objects). (FCTM AO-034 p.275)

### Callouts

| Trigger | Who | Callout | Reply | Ref |
|---|---|---|---|---|
| Unreliable speed indication (trigger not printed beyond the title) | PF (task sharing; who is not printed) | "UNRELIABLE SPEED" | - | PRO-NOR-SOP-90 p.583 |

### Limits

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Memory pitch/thrust | 15°/TOGA | below THRUST RED ALT | PRO-ABN-34 p.304; QRH p.71 |
| Memory pitch/thrust | 10°/CLB | above THRUST RED ALT and below FL 100 | PRO-ABN-34 p.304; QRH p.71 |
| Memory pitch/thrust | 5°/CLB | above THRUST RED ALT and above FL 100 | PRO-ABN-34 p.304; QRH p.71 |
| Flaps | keep CONF 0(1)(2)(3); from CONF FULL select CONF 3 | memory items | PRO-ABN-34 p.304; QRH p.71 |
| Level-off point | at or above MSA or Circuit Altitude | after the memory items | PRO-ABN-34 p.304; QRH p.71 |
| ADR strategy threshold | below FL 250: all 3 ADRs OFF, Back Up Speed Scale, fly the green; above FL 250: keep one ADR ON (no BUSS), fly pitch/thrust tables | all ADRs unreliable or faulty ADR not identified | PRO-ABN-34 p.303, p.306 |
| Radome destruction | N1 +5 %; fuel flow +about 27 % | drag increase | PRO-ABN-34 p.306; QRH p.72 |

Pitch (°) / thrust (% N1) for initial level off, printed with three weight columns. Session weights 56-64 t fall in the "67 t - 57 t" column (57 to 64 t) and the "Below 57 t" column (inferred). The tables are small, so every row is kept as printed. The session cruise is FL 110 (LPC brief), so the "slats/flaps extended" rows and "Clean, Below FL 200" apply; the climb/cruise/descent tables below start at FL 250 (inferred).

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Level-off, CONF 3, speed F | above 67 t: 7.0 / 62.4; 67 t - 57 t: 7.0 / 58.4; below 57 t: 7.0 / 53.0 | slats/flaps extended | PRO-ABN-34 p.305; QRH p.71 |
| Level-off, CONF 2, speed F | above 67 t: 8.5 / 62.3; 67 t - 57 t: 8.5 / 58.3; below 57 t: 8.5 / 53.0 | slats/flaps extended | PRO-ABN-34 p.305; QRH p.71 |
| Level-off, CONF 1+F, speed S | above 67 t: 4.5 / 61.3; 67 t - 57 t: 4.5 / 57.2; below 57 t: 4.5 / 52.3 | slats/flaps extended | PRO-ABN-34 p.305; QRH p.71 |
| Level-off, CONF 1, speed S | above 67 t: 7.5 / 60.2; 67 t - 57 t: 7.5 / 55.8; below 57 t: 7.5 / 51.0 | slats/flaps extended | PRO-ABN-34 p.305; QRH p.71 |
| Level-off, Below FL 200, 250 kt | above 67 t: 3.5 / 64.7; 67 t - 57 t: 3.0 / 62.3; below 57 t: 2.0 / 60.3 | clean | PRO-ABN-34 p.305; QRH p.71 |
| Level-off, FL 200 - FL 320, 275 kt | above 67 t: 2.5 / 78.7; 67 t - 57 t: 2.0 / 76.8; below 57 t: 1.0 / 75.3 | clean | PRO-ABN-34 p.305; QRH p.71 |
| Level-off, Above FL 320, M 0.76 | above 67 t: 3.0 / 84.6; 67 t - 57 t: 2.5 / 83.3; below 57 t: 2.0 / 80.8 | clean | PRO-ABN-34 p.305; QRH p.71 |
| Climb, FL 250 - FL 320, 275 kt | 3.5 / CLB in all three weight columns | clean; set the thrust to CL | PRO-ABN-34 p.307; QRH p.72-73 |
| Climb, Above FL 320, M 0.76 | 3.5 / CLB in all three weight columns | clean; set the thrust to CL | PRO-ABN-34 p.307; QRH p.73 |
| Cruise, FL 250 - FL 320, 275 kt | above 67 t: 2.5 / 78.7; 67 t - 57 t: 2.0 / 76.8; below 57 t: 1.0 / 75.3 | clean; adjust N1 for approximately level flight with pitch held; when time permits adjust pitch for level flight (severe-turbulence reference) | PRO-ABN-34 p.307; QRH p.73 |
| Cruise, Above FL 320, M 0.76 | above 67 t: 3.0 / 84.6; 67 t - 57 t: 2.5 / 83.3; below 57 t: 2.0 / 80.8 | clean; same | PRO-ABN-34 p.307; QRH p.73 |
| Descent, Above FL 320, M 0.76 | above 67 t: -0.5 / IDLE; 67 t - 57 t: -1.0 / IDLE; below 57 t: -2.0 / IDLE | clean; set the thrust to IDLE | PRO-ABN-34 p.307; QRH p.73 |
| Descent, FL 320 - FL 250, 275 kt | above 67 t: -0.5 / IDLE; 67 t - 57 t: -1.0 / IDLE; below 57 t: -2.0 / IDLE | clean; set the thrust to IDLE | PRO-ABN-34 p.307; QRH p.73 |

### System behaviour

- WHEN an airspeed or altitude output is wrong but not detected by the ADRs THEN no ECAM alert is triggered and the cockpit indications may look normal; the crew must know the typical symptoms. (FCTM AO-034 p.273)
- WHEN two ADRs drift away synchronously and similarly THEN the systems consider the one correct source faulty and reject it, so the flight control and guidance computers use the two wrong ADRs; hence the faulty ADR(s) must be identified and switched OFF. (PRO-ABN-34 p.303)
- WHEN all ADRs are switched OFF below FL 250 THEN the PFD shows the Back Up Speed Scale and GPS altitude; keeping one ADR ON above FL 250 prevents the BUSS display. (PRO-ABN-34 p.303, p.306)
- WHEN the stall warning triggers in alternate or direct law THEN it can be relied on: it is based on angle of attack, not speed. (PRO-ABN-34 p.303)

## WINDSHEAR (reactive)

FCOM PRO-ABN-80 M p.407 (ident 10 JUN 13); QRH 80.11A p.112 (ident 10 JUN 13). Memory scope: the whole procedure (PRO-ABN-01 p.37). Alert: a red flag "WINDSHEAR" on each PFD with the aural "WINDSHEAR" repeated three times. Trigger: the FCOM says "detected either by the system or by pilot observation"; the QRH says "by pilot observation". The page layout (QRH image p.112): "At takeoff" with "If before V1" / "If after V1", then "Airborne, initial climb or landing", then three capitalised lines that sit at the indentation of the airborne block.

### Procedure

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | CAPT | [M] Rejected takeoff | The takeoff should be rejected only if significant airspeed variations occur below indicated V1 and the pilot decides that there is sufficient runway remaining to stop the airplane | At takeoff, If before V1 (FCTM: the Captain decides and initiates the rejected takeoff) | PRO-ABN-80 p.407; QRH p.112; FCTM SI-010 p.311 |
| 2 | PF† | [M] THR LEVERS | TOGA | At takeoff, If after V1 | PRO-ABN-80 p.407; QRH p.112 |
| 3 | PF† | [M] REACHING VR | ROTATE | | PRO-ABN-80 p.407; QRH p.112 |
| 4 | PF† | [M] SRS ORDERS | FOLLOW | if necessary the sidestick may be pulled fully back; note: if the FD bars are not displayed, move toward an initial pitch attitude of 17.5°, then, if necessary to prevent a loss in altitude, increase the pitch attitude | PRO-ABN-80 p.407; QRH p.112 |
| 5 | PF† | [M] THR LEVERS AT TOGA | SET OR CONFIRM | Airborne, initial climb or landing | PRO-ABN-80 p.407; QRH p.112 |
| 6 | PF† | [M] AP | KEEP ON | (if engaged); note 1: the AP disengages if the angle of attack goes above α prot | PRO-ABN-80 p.407; QRH p.112 |
| 7 | PF† | [M] SRS ORDERS | FOLLOW | if necessary the sidestick may be pulled fully back; note 2: FD bars not displayed, 17.5° initial pitch as in row 4 | PRO-ABN-80 p.407; QRH p.112 |
| 8 | PF† | [M] Configuration (SLATS/FLAPS, GEAR) | DO NOT CHANGE UNTIL OUT OF WINDSHEAR | printed as a capitalised line after the airborne block; the FCTM applies the same rule after V1 (landing gear doors add drag) | PRO-ABN-80 p.407; QRH p.112; FCTM SI-010 p.311 |
| 9 | PF† | [M] Flight path and speed | CLOSELY MONITOR FLIGHT PATH AND SPEED | | PRO-ABN-80 p.407; QRH p.112 |
| 10 | PF† | [M] Climb | RECOVER SMOOTHLY TO NORMAL CLIMB OUT OF WINDSHEAR | | PRO-ABN-80 p.407; QRH p.112 |

Differences FCOM / QRH: only the detection wording (system or pilot observation in the FCOM, pilot observation in the QRH); the action lines are identical. (PRO-ABN-80 p.407; QRH p.112)

### FCTM technique

- "In case of GPWS/SHEAR": set the thrust levers to TOGA; pull the sidestick full aft (for shear, fly the SRS until full aft sidestick); initially keep the wings level. This gives maximum lift, maximum thrust and minimum drag. (FCTM OP-020 p.44)
- Windshear before V1 with significant speed and speed-trend variations and enough runway to stop: the Captain initiates a rejected takeoff. After V1: set TOGA and apply the QRH actions from memory. (FCTM SI-010 p.311)
- The PF flies the SRS pitch orders rapidly and smoothly but not aggressively and considers full backstick if needed to minimise height loss; the PNF calls the wind variation from the ND and the V/S and, once clear of the shear, reports the encounter to ATC. (FCTM SI-010 p.311)
- Approach, reactive warning: the PF sets TOGA for the go-around; no change to slats/flaps or gear until out of the shear; closely monitor flight path and speed. (FCTM SI-010 p.312)
- Aids in a shear or CFIT escape: A/THR adds thrust to keep the speed above VLS; "SPEED, SPEED, SPEED" low-energy warning; ALPHA FLOOR gives TOGA (FMA "A FLOOR", then "TOGA LK" once the angle of attack has decreased; TOGA LK is cancelled only by turning A/THR off); high angle-of-attack protection lets the PF pull full aft and retracts the speedbrakes automatically. (FCTM OP-020 p.43; SI-010 p.310-311)

### Callouts

| Trigger | Who | Callout | Reply | Ref |
|---|---|---|---|---|
| Reactive windshear encountered | PF (task sharing; who is not printed) | "WINDSHEAR TOGA" | - | PRO-NOR-SOP-90 p.583 |
| Windshear during the escape | PNF | calls the wind variation from the ND and the V/S (no fixed words printed); reports the encounter to ATC when clear | - | FCTM SI-010 p.311 |

### Limits

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Takeoff reject limit | only for significant airspeed variations below indicated V1, with enough runway left | windshear before V1 | PRO-ABN-80 p.407; QRH p.112 |
| Initial pitch attitude | 17.5° | FD bars not displayed; then increase if needed to prevent altitude loss | PRO-ABN-80 p.407; QRH p.112 |
| Thrust | TOGA | after V1, airborne, landing | PRO-ABN-80 p.407; QRH p.112 |
| AP disengagement | angle of attack above α prot | AP kept on until then | PRO-ABN-80 p.407; QRH p.112 |
| Configuration | no change of slats/flaps or gear until out of the shear | after V1, airborne, landing | PRO-ABN-80 p.407; QRH p.112 |

### System behaviour

- WHEN the reactive windshear system detects windshear THEN a red flag "WINDSHEAR" appears on each PFD with the synthetic voice "WINDSHEAR" repeated three times. (PRO-ABN-80 p.407)
- WHEN the angle of attack goes above α prot THEN the AP disengages. (PRO-ABN-80 p.407)

## WINDSHEAR AHEAD (predictive)

FCOM PRO-ABN-80 N p.408-409 (ident 10 JUN 13); QRH 80.12A-B p.113-114 (ident 10 JUN 13). PRO-ABN-01 p.37 lists the whole procedure as memory. Rows 2-8 (W/S AHEAD RED) are the time-critical actions and are marked [M]; for W/S AHEAD AMBER the FCOM sends the crew to the paper reference PRO-SUP-91-20, so the AMBER rows are not marked [M] (inferred). Alert: a "W/S AHEAD" message on each PFD whose colour depends on the severity and location of the windshear.

### Procedure

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | - | Alert validity | the alert may be disregarded if the crew makes a positive verification that no hazard exists, with no other sign of windshear and the reactive windshear system operational; spurious predictive alerts are known at some airports (obstacle environment); always rely on a reactive "WINDSHEAR" | on "WINDSHEAR AHEAD" or "GO AROUND WINDSHEAR AHEAD" | PRO-ABN-80 p.408; QRH p.113 |
| 2 | - | [M] Takeoff | Delay takeoff, or select the most favorable runway | W/S AHEAD RED, before takeoff; aural "WINDSHEAR AHEAD, WINDSHEAR AHEAD" | PRO-ABN-80 p.408; QRH p.113; FCTM SI-010 p.311 |
| 3 | CAPT | [M] Takeoff | Reject takeoff | W/S AHEAD RED, during the takeoff run; note: predictive alerts are inhibited above 100 kt until 50 ft | PRO-ABN-80 p.408; QRH p.113; FCTM SI-010 p.311 |
| 4 | PF† | [M] THR LEVERS | TOGA | W/S AHEAD RED, when airborne; the slat/flap configuration can be changed as usual provided the windshear is not entered | PRO-ABN-80 p.408; QRH p.113 |
| 5 | PF† | [M] AP | KEEP ON | (if engaged) | PRO-ABN-80 p.408; QRH p.113 |
| 6 | PF† | [M] SRS ORDERS | FOLLOW | if necessary the sidestick may be pulled fully back; note 1: the AP disengages above α prot; note 2: FD bars not displayed, move toward an initial pitch attitude of 17.5°, then increase if needed to prevent a loss in altitude | PRO-ABN-80 p.408-409; QRH p.113 |
| 7 | PF† | [M] GO-AROUND | PERFORM | W/S AHEAD RED, landing; aural "GO AROUND, WINDSHEAR AHEAD" | PRO-ABN-80 p.409; QRH p.113 |
| 8 | PF† | [M] AP | KEEP ON | (if engaged); if necessary the sidestick may be pulled fully back; same notes 1 and 2 as row 6 | PRO-ABN-80 p.409; QRH p.113 |
| 9 | - | W/S AHEAD AMBER | apply precautionary measures: the FCOM refers to PRO-SUP-91-20 "Precautions for Suspected Windshear - Before Takeoff" (not read); the QRH prints them in rows 10-19 | W/S AHEAD AMBER | PRO-ABN-80 p.409; QRH p.113 |
| 10 | - | Before takeoff | delay takeoff until conditions improve; evaluate takeoff conditions from observations, experience and weather | AMBER, QRH | QRH p.113-114 |
| 11 | - | Runway | select the most favorable runway (location of the likely windshear) | AMBER, before takeoff | QRH p.114 |
| 12 | - | Weather radar or predictive windshear system | use before commencing takeoff to ensure the flight path clears any potential problem area | AMBER, before takeoff | QRH p.114 |
| 13 | PF† | Thrust | select TOGA thrust | AMBER, before takeoff | QRH p.114 |
| 14 | - | Airspeed and trend | monitor closely during the takeoff run for early signs of windshear | AMBER, takeoff run | QRH p.114 |
| 15 | - | During approach | delay landing or divert until conditions are more favorable; evaluate the conditions for a safe landing (observations, experience, weather); use the weather radar | AMBER, approach | QRH p.114 |
| 16 | - | Runway | select the most favorable runway, also considering the most appropriate approach aid | AMBER, approach | QRH p.114 |
| 17 | PF† | FLAPS | 3 (select) | AMBER, approach | QRH p.114 |
| 18 | - | Speed | use managed speed in the approach phase; note: the GS mini function with managed speed carries extra speed in strong wind; for strong or gusty crosswind above 20 kt see FPE-IFL-VAP (VAPP determination) | AMBER, approach | QRH p.114 |
| 19 | - | FDs and AP | check both FDs engaged in ILS, FPA or V/S; engage the autopilot for a more accurate approach and earlier recognition of deviation from the beam, when ILS is available | AMBER, approach | QRH p.114 |

Differences FCOM / QRH: the RED procedure is identical. The QRH prints the AMBER precautions (rows 10-19); the FCOM only refers to PRO-SUP-91-20. (PRO-ABN-80 p.409; QRH p.113-114)

### FCTM technique

- Predictive alert before takeoff: delay takeoff. During the takeoff roll: the Captain must reject (the alert is inhibited above 100 kt). During initial climb: set TOGA, monitor speed and trend closely, make sure the flight path avoids the suspected shear, change configuration only if the aircraft does not enter windshear. (FCTM SI-010 p.311)
- Approach with "MONITOR RADAR DISPLAY" or the advisory icon: delay the approach or divert. If continuing: assess severity on the radar display, consider a more appropriate runway and a CONF 3 landing, raise VAPP on the MCDU PERF APP page up to a maximum of VLS +15 kt, consider TRK/FPA or ILS for earlier detection of path deviation; in very difficult conditions the A/THR response may be too slow for an instantaneous speed loss (see NO-110 final approach). (FCTM SI-010 p.312)
- "GO AROUND WINDSHEAR AHEAD": the PF sets TOGA for the go-around; configuration can be changed provided the shear is not entered; full back stick if required to follow the SRS or limit height loss. (FCTM SI-010 p.312)

### Callouts

| Trigger | Who | Callout | Reply | Ref |
|---|---|---|---|---|
| Predictive windshear alert | - | none printed ("WINDSHEAR TOGA" in PRO-NOR-SOP-90 is listed for reactive windshear only) | - | PRO-NOR-SOP-90 p.583 |

### Limits

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Predictive alert inhibition | above 100 kt until 50 ft | takeoff | PRO-ABN-80 p.408; QRH p.113 |
| Initial pitch attitude | 17.5° | FD bars not displayed | PRO-ABN-80 p.408-409; QRH p.113 |
| Landing flaps | FLAPS 3 | AMBER, approach | QRH p.114 |
| VAPP increase | up to VLS +15 kt | predictive alert on approach, if continuing | FCTM SI-010 p.312 |
| Crosswind | above 20 kt strong or gusty: see FPE-IFL-VAP | AMBER, approach | QRH p.114 |

### System behaviour

- WHEN a predictive windshear alert is triggered THEN "W/S AHEAD" shows on each PFD, coloured RED or AMBER by severity and location. (PRO-ABN-80 p.408)
- WHEN W/S AHEAD RED occurs at takeoff THEN the aural is "WINDSHEAR AHEAD, WINDSHEAR AHEAD"; on landing it is "GO AROUND, WINDSHEAR AHEAD". (PRO-ABN-80 p.408-409)

## EGPWS ALERTS

FCOM PRO-ABN-34 B p.278-279 (ident 18 DEC 12); QRH 34.05A p.78 (ident 08 FEB 13). Memory scope: the whole procedure (PRO-ABN-01 p.37). CAUTION (both): at night or in IMC apply the procedure immediately and do not delay the reaction for diagnosis; in daylight VMC with terrain and obstacles clearly in sight the alert may be treated as cautionary, but take positive corrective action until the alert stops or a safe trajectory is ensured.

### Procedure

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | PF† | [M] Alert | "PULL UP" - "TERRAIN AHEAD PULL UP" - "OBSTACLE AHEAD PULL UP": do rows 2-6 simultaneously | night or IMC: at once, no diagnosis | PRO-ABN-34 p.278; QRH p.78 |
| 2 | PF† | [M] AP | OFF | Simultaneously | PRO-ABN-34 p.278; QRH p.78 |
| 3 | PF† | [M] PITCH | PULL UP | Simultaneously; pull to full backstick and maintain it | PRO-ABN-34 p.278; QRH p.78 |
| 4 | PF† | [M] THRUST LEVERS | TOGA | Simultaneously | PRO-ABN-34 p.278; QRH p.78 |
| 5 | PF† | [M] SPEED BRAKES lever | CHECK RETRACTED | Simultaneously | PRO-ABN-34 p.278; QRH p.78 |
| 6 | PF† | [M] BANK | WINGS LEVEL or ADJUST | Simultaneously; FCOM only: best climb is near wings level; for "TERRAIN AHEAD PULL UP" or "OBSTACLE AHEAD PULL UP" a turn may be started if the crew concludes it is the safest action | PRO-ABN-34 p.278; QRH p.78 |
| 7 | PF† | [M] Pitch attitude | Decrease pitch attitude and accelerate | When flight path is safe and the warning stops | PRO-ABN-34 p.278; QRH p.78 |
| 8 | PF† | [M] Aircraft | Clean up aircraft, as required | When speed is above VLS, and vertical speed is positive | PRO-ABN-34 p.278; QRH p.78 |
| 9 | PF† | [M] "TERRAIN TERRAIN" - "TOO LOW TERRAIN" | Adjust the flight path, or initiate a go-around | | PRO-ABN-34 p.278; QRH p.78 |
| 10 | PF† | [M] "TERRAIN AHEAD" - "OBSTACLE AHEAD" | Adjust the flight path. Stop descent. Climb and/or turn, as necessary, based on analysis of all available instruments and information | | PRO-ABN-34 p.278; QRH p.78 |
| 11 | PF† | [M] "SINK RATE" - "DON'T SINK" | Adjust pitch attitude and thrust to silence the alert | | PRO-ABN-34 p.278; QRH p.78 |
| 12 | PF† | [M] "TOO LOW GEAR" - "TOO LOW FLAPS" | Perform a go-around | | PRO-ABN-34 p.278; QRH p.78 |
| 13 | PF† | [M] "GLIDE SLOPE" | Establish the aircraft on the glideslope, or switch OFF the G/S mode pb-sw (QRH: set the G/S MODE pb to OFF) | if flight below the glideslope is intentional (non precision approach (NPA)) | PRO-ABN-34 p.279; QRH p.78 |

Differences FCOM / QRH: the QRH omits the FCOM remark in row 6 (best climb near wings level, turning allowed for "TERRAIN AHEAD" / "OBSTACLE AHEAD") and words row 13 as "set the G/S MODE pb to OFF"; steps and values are otherwise identical. (PRO-ABN-34 p.278-279; QRH p.78)

### FCTM technique

- "In case of GPWS/SHEAR": set the thrust levers to TOGA; pull the sidestick to full aft; initially keep the wings level. This gives maximum lift, maximum thrust and minimum drag, so the CFIT escape is much more efficient. (FCTM OP-020 p.44)
- The high angle-of-attack protection lets the PF fly at constant angle of attack close to the maximum; the FCTM figure credits protected aircraft with a 50 % lower duck-under, a 50 % shorter bucket distance, a safety margin that more than doubles (quicker reaction) and about 250 ft more altitude gain. (FCTM OP-020 p.44)

### Callouts

| Trigger | Who | Callout | Reply | Ref |
|---|---|---|---|---|
| GPWS warning, as soon as an avoidance maneuver is envisaged | PF (task sharing; who is not printed) | "PULL UP TOGA" | - | PRO-NOR-SOP-90 p.583 |

### Limits

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Pitch | full backstick, held | "PULL UP" / "TERRAIN AHEAD PULL UP" / "OBSTACLE AHEAD PULL UP" | PRO-ABN-34 p.278; QRH p.78 |
| Thrust | TOGA | same | PRO-ABN-34 p.278; QRH p.78 |
| Clean-up | speed above VLS and vertical speed positive | after the warning stops | PRO-ABN-34 p.278; QRH p.78 |

### System behaviour

- WHEN night or IMC conditions apply THEN the procedure is applied at once without diagnosis. (PRO-ABN-34 p.278)
- WHEN the alert is "TERRAIN TERRAIN" or "TOO LOW TERRAIN" THEN adjust the flight path or go around; WHEN "SINK RATE" or "DON'T SINK" THEN adjust pitch and thrust to silence it; WHEN "TOO LOW GEAR" or "TOO LOW FLAPS" THEN go around. (PRO-ABN-34 p.278)

## TCAS WARNINGS

FCOM PRO-ABN-34 AF p.302 (ident 17 MAR 11); QRH 34.07A p.80 (ident 08 FEB 13). Memory scope: the whole procedure (PRO-ABN-01 p.37). The FCOM and QRH name no actor; the FCTM (SI-060 p.332-333) assigns them (used below, flagged in the Ref).

### Procedure

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | PF | [M] Traffic advisory | Do not perform a maneuver based on a TA alone; the PF announces "TCAS, I have controls" (FCTM wording) | Traffic advisory: "TRAFFIC" messages | PRO-ABN-34 p.302; QRH p.80; FCTM SI-060 p.332 |
| 2 | PF | [M] AP (if engaged) | OFF | Resolution advisory: all "CLIMB" and "DESCEND" or "MAINTAIN VERTICAL SPEED MAINTAIN" or "ADJUST VERTICAL SPEED ADJUST" or "MONITOR VERTICAL SPEED" type messages | PRO-ABN-34 p.302; QRH p.80; FCTM SI-060 p.333 |
| 3 | PNF | [M] BOTH FDs | OFF | the PF requests it, the PNF disconnects both FDs (and does not try to see the intruder) | PRO-ABN-34 p.302; QRH p.80; FCTM SI-060 p.333 |
| 4 | PF | [M] Pitch | respond promptly and smoothly to the RA by adjusting or maintaining the pitch, as required, to reach the green area and/or avoid the red area of the vertical speed scale (FCTM: smoothly and firmly follow the VSI green sector within 5 s) | RA | PRO-ABN-34 p.302; QRH p.80; FCTM SI-060 p.333 |
| 5 | PF | [M] Manoeuvre limits | avoid excessive maneuvers: keep the vertical speed just outside the red area of the VSI and within the green area; if necessary use the full speed range between Vαmax and VMAX | RA | PRO-ABN-34 p.302; QRH p.80; FCTM SI-060 p.333 |
| 6 | PF | [M] Warnings | Respect stall, GPWS, or windshear warning | RA | PRO-ABN-34 p.302; QRH p.80 |
| 7 | PNF | [M] ATC | Notify ATC | RA | PRO-ABN-34 p.302; QRH p.80; FCTM SI-060 p.333 |
| 8 | PF | [M] GO AROUND | procedure must be performed | when an RA "CLIMB" or "INCREASE CLIMB" is triggered on final approach (FCTM lists "CLIMB", "CLIMB NOW", "INCREASE CLIMB"); note: RAs are inhibited below 900 ft | PRO-ABN-34 p.302; QRH p.80; FCTM SI-060 p.333 |
| 9 | - | [M] Normal navigation | Resume normal navigation in accordance with ATC clearance; AP/FD can be re-engaged as desired (FCTM: using the AP as required) | When "CLEAR OF CONFLICT" is announced | PRO-ABN-34 p.302; QRH p.80; FCTM SI-060 p.333 |

Differences FCOM / QRH: identical. The FCTM adds the actors, the 5 s and 2.5 s timings, and the rules below. (PRO-ABN-34 p.302; QRH p.80)

### FCTM technique

- Always follow the RA in the right direction, even against an ATC instruction, at the maximum ceiling with CLIMB / INCREASE CLIMB, and when it means crossing the intruder's altitude. Never maneuver against the RA: TCAS maneuvers are coordinated and an intruder may be reacting to a coordinated RA. (FCTM SI-060 p.333)
- Both FDs must be disconnected once the APs are: this keeps the autothrust in speed mode and avoids confusion between FD bar orders and the TCAS aural / VSI orders. (FCTM SI-060 p.333)
- RA classes: preventive (e.g. "MONITOR V/S"): do not alter the flight path, keep V/S out of the red sector. Corrective (e.g. "CLIMB"): smoothly and firmly (0.25 g) follow the VSI green sector within 5 s. Corrective "CLIMB NOW" or "INCREASE CLIMB": smoothly and firmly (0.35 g) within 2.5 s. TA: "TRAFFIC TRAFFIC", no evasive maneuver. (FCTM SI-060 p.332)
- When clear of conflict: resume normal navigation per ATC clearance, using the AP as required. (FCTM SI-060 p.333)

### Callouts

| Trigger | Who | Callout | Reply | Ref |
|---|---|---|---|---|
| TCAS: as soon as the "TRAFFIC" warning is triggered | PF (FCTM: the PF announces) | "TCAS, I have control" (FCTM prints "TCAS, I have controls") | - | PRO-NOR-SOP-90 p.583; FCTM SI-060 p.332 |
| RA: ATC notification | PNF | notify ATC (no fixed words printed) | - | FCTM SI-060 p.333 |

### Limits

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| RA inhibition | below 900 ft (as printed) | note in the TCAS procedure | PRO-ABN-34 p.302; QRH p.80 |
| RA response (preventive) | keep V/S out of the red sector | e.g. "MONITOR V/S" | FCTM SI-060 p.332 |
| RA response (corrective) | 0.25 g, within 5 s | e.g. "CLIMB" | FCTM SI-060 p.332 |
| RA response (strengthened) | 0.35 g, within 2.5 s | "CLIMB NOW", "INCREASE CLIMB" | FCTM SI-060 p.332 |
| AP and FDs | AP OFF, both FDs OFF | any RA | PRO-ABN-34 p.302; QRH p.80 |
| Speed range available | between Vαmax and VMAX | if necessary | PRO-ABN-34 p.302; QRH p.80 |
| Vertical speed in the last 2 000 ft of a climb or descent | limit 1 500 ft/min | especially with traffic converging in altitude (to avoid an unwanted RA) | FCTM SI-060 p.332 |
| TCAS mode | TA (only) in case of engine failure, flight with landing gear down, and at airports or procedures with a known potential for unwanted RAs; ABV in climb, ALL in cruise, BELOW in descent or if cruising within 2 000 ft of FL 410, THRT in heavy-traffic terminal areas | selection recommendation | FCTM SI-060 p.332 |


## LOSS OF BRAKING

FCOM PRO-ABN-32 O p.255 (ident 17 MAR 11); QRH 32.01A p.65 (ident 08 FEB 13). Memory scope: the whole procedure (PRO-ABN-01 p.37). FCTM: applied from memory "if the flight crew does not perceive deceleration when required".

### Procedure

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | PF† | [M] REV | MAX | IF NO BRAKING AVAILABLE | PRO-ABN-32 p.255; QRH p.65 |
| 2 | PF† | [M] BRAKE PEDALS | RELEASE (before the switch goes OFF: the same pedal force gives more braking in alternate mode) | | PRO-ABN-32 p.255; QRH p.65 |
| 3 | PNF | [M] A/SKID & N/W STRG | OFF (alternate braking); FCTM: the PF calls "LOSS OF BRAKING" and the PNF selects it; in urgency the PF may select it himself without a call | | PRO-ABN-32 p.255; QRH p.65; FCTM AO-032 p.271 |
| 4 | PF† | [M] BRAKE PEDALS | PRESS, with care | | PRO-ABN-32 p.255; QRH p.65 |
| 5 | PF† | [M] MAX BRK PR | 1000 PSI: monitor the BRAKES PRESS indicator; at low ground speed adjust as required | | PRO-ABN-32 p.255; QRH p.65 |
| 6 | PF† | [M] PARKING BRAKE | SHORT AND SUCCESSIVE APPLICATIONS; asymmetry may be felt at each one; if possible delay until low speed (tire burst, lateral control) | If STILL NO BRAKING | PRO-ABN-32 p.255; QRH p.65 |

Differences FCOM / QRH: the QRH prints the action lines only. (QRH p.65)

### FCTM technique

- Reverse efficiency decreases with speed. Full reverse may be used to a complete stop, but high reverse at low speed can cause re-ingestion, engine stalls and excessive EGT, and reverse increases the FOD risk. (FCTM AO-032 p.271)
- Break the switch action into three steps: release the pedals; A/SKID & N/W STRG OFF; modulate pedal pressure to 1 000 PSI maximum. (FCTM AO-032 p.271)

### Callouts

| Trigger | Who | Callout | Reply | Ref |
|---|---|---|---|---|
| Braking system loss | PF | "LOSS OF BRAKING" | - | PRO-NOR-SOP-90 p.583; FCTM AO-032 p.271 |

### Limits

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Alternate brake pressure | about 1 000 PSI maximum | | PRO-ABN-32 p.255 |

## STALL RECOVERY

FCOM PRO-ABN-10 I p.54 (ident 18 MAR 11); QRH 80.08A p.109 (ident 21 MAR 11). Memory scope: the whole procedure. Trigger: any stall indication (aural warning, buffet).

### Procedure

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | PF† | [M] NOSE DOWN PITCH CONTROL | APPLY (reduces the angle of attack); if pitch-down authority is lacking, reducing thrust may be necessary | immediately | PRO-ABN-10 p.54; QRH p.109 |
| 2 | PF† | [M] BANK | WINGS LEVEL | | PRO-ABN-10 p.54; QRH p.109 |
| 3 | PF† | [M] THRUST | INCREASE SMOOTHLY AS NEEDED; one engine inoperative: compensate the asymmetry progressively with rudder | when out of stall (no more stall indications) | PRO-ABN-10 p.54; QRH p.109 |
| 4 | - | [M] SPEEDBRAKES | CHECK RETRACTED | | PRO-ABN-10 p.54; QRH p.109 |
| 5 | PF† | [M] FLIGHT PATH | RECOVER SMOOTHLY; with a risk of ground contact, once clearly out of stall establish a positive climb gradient smoothly | | PRO-ABN-10 p.54; QRH p.109 |
| 6 | PF† | [M] FLAP 1 | SELECT | clean configuration and below 20 000 ft | PRO-ABN-10 p.54; QRH p.109 |

Differences FCOM / QRH: identical. (QRH p.109)

### FCTM technique

- Stall indications: the aural stall warning (set close to the angle of attack where buffet starts, with margin even on contaminated wings) and stall buffet; apply the procedure as soon as either is recognised. (FCTM AO-020 p.246)
- First priority is reducing the angle of attack with nose-down sidestick; minimising height loss is secondary. Do not apply maximum thrust immediately: spool-up is slow and the under-wing engines pitch the nose up. (FCTM AO-020 p.246)
- FCTM wording: FLAPS 1 "if in clean configuration and below FL 200". (FCTM AO-020 p.246)

### Callouts

| Trigger | Who | Callout | Reply | Ref |
|---|---|---|---|---|
| Any stall indication recognised | PF | "STALL, I have control" | - | PRO-NOR-SOP-90 p.583 |

## STALL WARNING AT LIFT-OFF

FCOM PRO-ABN-10 J p.55 (ident 18 MAR 11); QRH 80.08A p.109 (ident 08 FEB 13). Memory scope: the whole procedure. Cause: a spurious warning in NORMAL law from a damaged angle-of-attack probe.

### Procedure

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | PF† | [M] THRUST | TOGA | stall warning at lift-off | PRO-ABN-10 p.55; QRH p.109 |
| 2 | PF† | [M] PITCH ATTITUDE | 15° | at the same time | PRO-ABN-10 p.55; QRH p.109 |
| 3 | PF† | [M] BANK | WINGS LEVEL | | PRO-ABN-10 p.55; QRH p.109 |
| 4 | - | Warning still on | consider it spurious once a safe flight path and speed are achieved and maintained | | PRO-ABN-10 p.55; FCTM AO-020 p.247 |

Differences FCOM / QRH: identical.

### Callouts

| Trigger | Who | Callout | Reply | Ref |
|---|---|---|---|---|
| Stall warning at lift-off | PF | "STALL, TOGA 15°" | - | PRO-NOR-SOP-90 p.583 |

## CREW INCAPACITATION

FCOM PRO-ABN-80 D p.392 (ident 13 JAN 11). Listed as a memory item in PRO-ABN-01 p.37 (not in the FCTM OP-040 list). No QRH page found.

### Procedure

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | remaining pilot | Cabin attendant | call as soon as practicable, best by PA: "ATTENTION, PURSER TO COCKPIT PLEASE" | crew member incapacitated | PRO-ABN-80 p.392 |
| 2 | CABIN | Incapacitated pilot | tighten and manually lock the shoulder harness; push the seat fully aft; recline the seat back | | PRO-ABN-80 p.392 |
| 3 | CABIN | Removal | takes 2 people; if not possible, one cabin attendant stays in the cockpit to watch the incapacitated pilot | | PRO-ABN-80 p.392 |
| 4 | remaining pilot (with the purser) | Assistance | request a medically qualified passenger; check for a type-qualified company pilot on board | | PRO-ABN-80 p.392 |

## Open questions

- PRO-ABN-01 p.38 says no action before 400 ft except cancelling warnings, but the memory items (windshear, EGPWS, stall at lift-off) are by nature immediate; the documents do not state the exception explicitly.
- Crew incapacitation: who takes control and how the remaining pilot uses the AP are not printed on p.392 (company OM).
- The PF / PNF actor for most memory items is inferred from the PF duties (`PF†`).
