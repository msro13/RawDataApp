---
topic: sop/taxi
sources:
  - doc: fcom
    section: PRO-NOR-SOP-10
    pages: 490-497
    revision: "11 DEC 13 (page footer; item idents 18 AUG 10 to 15 MAY 13; TDU on p.492 dated 07 APR 11)"
status: draft
---

# Taxi (FCOM PRO-NOR-SOP-10)

Notes:
- No actor is printed in the taxi flow: Actor is `-` except in the 180 DEG TURN ON RUNWAY block, which names CM1 and CM2. p.497 is "Intentionally left blank".
- p.492 prints the AFS/FLIGHT INSTRUMENTS block twice: the standard block (ident 00011932, 29 MAR 12, marked "Impacted by TDU: 00013658") and the TDU block (ident 00013658, 07 APR 11, "Impacted DU: 00011932"), which continues on p.493. The rows are identical; the TDU adds the radar gain rule and notes 1 to 4 (marked "TDU" below). The TDU is presumably the text in force (inferred).
- "For additional training-related information" lines refer to FCTM/NO-040 (not read); kept as short references.
- Dropped: the small numbers in the left margin (revision change bars, as on the SOP-06 p.462 image).
- Heading VISUAL GROUND GEOMETRY (p.494) has no text (diagram only); see Open questions.

## Flow

### TAXI: TAXI CLEARANCE

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | - | TAXI clearance | OBTAIN | | PRO-NOR-SOP-10 p.490 |

### TAXI: EXT LT

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 2 | - | NOSE sw | TAXI | | PRO-NOR-SOP-10 p.490 |
| 3 | - | RWY TURN OFF sw | ON | | PRO-NOR-SOP-10 p.490 |
| 4 | - | RWY TURN OFF lights | may be temporarily switched OFF to avoid the blinding or dazzling effect | outside the runway | PRO-NOR-SOP-10 p.490 |
| 5 | - | STROBE light | ON | when entering or crossing any runway | PRO-NOR-SOP-10 p.490 |

### TAXI: PARK BRK

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 6 | - | PARK BRK handle | OFF | | PRO-NOR-SOP-10 p.490 |
| 7 | - | BRAKES PRESSURE | CHECK AT ZERO (slight residual pressure may be observed on the triple indicator for a short period of time) | | PRO-NOR-SOP-10 p.490 |

### TAXI: CLOCK

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 8 | - | ELAPSED TIME | START (records block time) | if ACARS is not installed | PRO-NOR-SOP-10 p.490 |

### TAXI: THRUST LEVER

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 9 | - | THRUST lever | AS RQRD (a little power above idle thrust, maximum 40 % N1, is needed to get the aircraft moving; training information: FCTM/NO-040 Taxi Roll and Steering) | | PRO-NOR-SOP-10 p.490-491 |

### TAXI: BRAKES

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 10 | - | CAUTION | if the aircraft has been parked in wet conditions for a long period, the efficiency of the first brake application at low speed is reduced | | PRO-NOR-SOP-10 p.491 |
| 11 | - | BRAKES | CHECK (training information: FCTM/NO-040 BRAKE CHECK) | | PRO-NOR-SOP-10 p.491 |
| 12 | - | Brake fans | set ON | if an arc is displayed on the ECAM WHEEL SD page, above the brake temperature | PRO-NOR-SOP-10 p.491 |

### TAXI: FLIGHT CONTROLS

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 13 | - | FLIGHT CONTROLS | CHECK (training information: FCTM/NO-040 FLIGHT CONTROL CHECK) | | PRO-NOR-SOP-10 p.491 |

### TAXI: ATC CLEARANCE

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 14 | - | ATC clearance | CONFIRM | | PRO-NOR-SOP-10 p.491 |

### TAXI: TAKEOFF DATA/CONDITIONS

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 15 | - | F-PLN (Runway) | REVISE | if takeoff data has changed, or in case of a runway change: prepare updated takeoff data, as appropriate | PRO-NOR-SOP-10 p.491 |
| 16 | - | FLAPS lever | AS APPROPRIATE (select takeoff position) | same condition | PRO-NOR-SOP-10 p.491 |
| 17 | - | V1, VR, V2 | REINSERT | same condition | PRO-NOR-SOP-10 p.491 |
| 18 | - | FLX TO temperature | REINSERT | same condition | PRO-NOR-SOP-10 p.491 |

### TAXI: AFS/FLIGHT INSTRUMENTS

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 19 | - | F-PLN (SID,TRANS) | REVISE or CHECK (carefully confirm that the ATC clearance agrees with the FMGS, if NAV mode is to be used) | | PRO-NOR-SOP-10 p.492 |
| 20 | - | INITIAL CLIMB SPEED AND SPEED LIMIT | MODIFY or CHECK (use VERT REV at departure, or at a CLB waypoint) | | PRO-NOR-SOP-10 p.492 |
| 21 | - | CLEARED ALTITUDE ON FCU | SET | | PRO-NOR-SOP-10 p.492 |
| 22 | - | HDG ON FCU | IF REQUIRED, PRESET (NAV mode will be disarmed; RWY TRK mode keeps the aircraft on the runway track) | if ATC requires a heading after takeoff, in case of a radar vector departure | PRO-NOR-SOP-10 p.492 |
| 23 | - | FD | CHECK BOTH SELECTED ON | | PRO-NOR-SOP-10 p.492 |
| 24 | - | FMA | CHECK | | PRO-NOR-SOP-10 p.492 |
| 25 | - | FLIGHT INSTRUMENTS | CHECK | | PRO-NOR-SOP-10 p.492 |
| 26 | - | RADAR | ON (to check the radar and the departure path set the MULTISCAN sw to MAN; the crew can then set the radar to AUTO) | if required | PRO-NOR-SOP-10 p.492 |
| 27 | - | RADAR gain (TDU only) | gain must be set manually to +4 | when the MULTISCAN selector is AUTO and flying below FL 200 | PRO-NOR-SOP-10 p.493 |
| 28 | - | RADAR notes (TDU only) | (1) good or no significant weather: down tilt until ground echoes are displayed to check the radar operates correctly; (2) ambiguous or unexpected weather display: use manual tilt, standard technique; (3) below FL 200 with low-level weather, low reflectivity or in front of suspected active cells: switch to Manual and adjust the tilt downward until weather is detected or ground clutter appears on the upper part of the display; (4) manual gain may be increased in AUTO or Manual mode to display lower reflectivity targets (ground clutter may also appear) | | PRO-NOR-SOP-10 p.493 |
| 29 | - | PREDICTIVE WINDSHEAR SYSTEM | AUTO | | PRO-NOR-SOP-10 p.492-493 |

### TAXI: ATC

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 30 | - | ATC code | CONFIRM/SET | | PRO-NOR-SOP-10 p.493 |

### TAXI: TERR ON ND

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 31 | - | TERR ON ND | AS RQRD: in mountainous areas consider displaying terrain on the ND; if the radar is required, consider the radar display on the PF side and TERR ON ND on the PNF side only | | PRO-NOR-SOP-10 p.493 |
| 32 | - | TAWS TERR | ON both sides (if required, one flight crew may select the weather radar for weather avoidance) | RNP AR operations (in mountainous terrain) | PRO-NOR-SOP-10 p.493 |

### TAXI: AUTO BRK

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 33 | - | AUTO BRK MAX pb-sw | ON | | PRO-NOR-SOP-10 p.493 |

### TAXI: TAKEOFF BRIEFING

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 34 | - | TAKEOFF BRIEFING | CONFIRM (training information: FCTM/NO-040 Takeoff Briefing Confirmation) | | PRO-NOR-SOP-10 p.494 |

### TAXI: FINAL CHECK

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 35 | - | CABIN REPORT | RECEIVE (obtain the cabin report from the purser, as a minimum "CABIN SECURED FOR TAKEOFF") | | PRO-NOR-SOP-10 p.494 |
| 36 | - | TO CONFIG pb | PRESS (check that the ECAM upper display shows "TO CONFIG NORMAL") | | PRO-NOR-SOP-10 p.494 |
| 37 | - | TO MEMO | CHECK NO BLUE LINE | | PRO-NOR-SOP-10 p.494 |

### TAXI: BEFORE TAKEOFF CHECKLIST

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 38 | - | BEFORE TAKEOFF CHECKLIST down to the line | COMPLETE (checklist call; the part below the line is called in PRO-NOR-SOP-11 p.499) | | PRO-NOR-SOP-10 p.494 |

### 180 DEG TURN ON RUNWAY

Recommended procedure (p.495). The aircraft needs a runway width of 30 m (99 ft) for the turn.

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 39 | CM1 | Taxi | on the right of the runway, then turn left, maintaining 25 ° of divergence from the runway axis | | PRO-NOR-SOP-10 p.495 |
| 40 | CM1 | Nosewheel | turn fully right | when physically over the runway edge | PRO-NOR-SOP-10 p.495 |
| 41 | CM1 | ENG 1 | set N1 between 30 % and 35 % (CFM engines), or EPR between 1.02 and 1.03 (IAE engines) | when physically over the runway edge | PRO-NOR-SOP-10 p.495 |
| 42 | CM1 | ENG 2 | set to idle | when physically over the runway edge | PRO-NOR-SOP-10 p.495 |
| 43 | - | Ground speed | keep between 5 kt and 8 kt for the entire maneuver (prevents the width of the turn from increasing) | during the turn | PRO-NOR-SOP-10 p.495 |
| 44 | CM2 | Whole procedure | symmetrical (taxi on the left-hand side of the runway) | | PRO-NOR-SOP-10 p.495 |
| 45 | - | Nosewheel skidding on a wet runway | the turn can be performed at a very low speed using asymmetric thrust and differential braking, as necessary | wet runway | PRO-NOR-SOP-10 p.496 |

## Callouts

| Trigger | Who | Callout | Reply | Ref |
|---|---|---|---|---|
| FINAL CHECK, before TO CONFIG pb | CABIN (purser) | CABIN SECURED FOR TAKEOFF (as a minimum) | - | PRO-NOR-SOP-10 p.494 |

## Limits and criteria

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Thrust to get the aircraft moving | a little above idle, maximum 40 % N1 | taxi | PRO-NOR-SOP-10 p.490 |
| BRAKES PRESSURE | zero (slight residual pressure may be seen for a short time) | after PARK BRK handle OFF | PRO-NOR-SOP-10 p.490 |
| Brake fans | ON if an arc is displayed above the brake temperature on the ECAM WHEEL SD page | brakes check | PRO-NOR-SOP-10 p.491 |
| TO CONFIG pb result | ECAM upper display "TO CONFIG NORMAL" | FINAL CHECK | PRO-NOR-SOP-10 p.494 |
| TO MEMO | no blue line | FINAL CHECK | PRO-NOR-SOP-10 p.494 |
| Cabin report | at minimum "CABIN SECURED FOR TAKEOFF" | FINAL CHECK | PRO-NOR-SOP-10 p.494 |
| Weather radar gain (TDU only) | +4, set manually | MULTISCAN AUTO, below FL 200 | PRO-NOR-SOP-10 p.493 |
| Runway width | standard 45 m; the aircraft needs 30 m (99 ft) for a 180 ° turn | 180 DEG TURN ON RUNWAY | PRO-NOR-SOP-10 p.495 |
| 180 ° turn: divergence from the runway axis | 25 ° | CM1 taxi on the right of the runway | PRO-NOR-SOP-10 p.495 |
| 180 ° turn: ENG 1 | N1 30 % to 35 % (CFM engines); EPR 1.02 to 1.03 (IAE engines) | when over the runway edge, ENG 2 at idle | PRO-NOR-SOP-10 p.495 |
| 180 ° turn: ground speed | 5 kt to 8 kt | whole maneuver | PRO-NOR-SOP-10 p.495 |

## System behaviour

- WHEN a heading is preset on the FCU for a radar vector departure THEN NAV mode is disarmed; RWY TRK mode keeps the aircraft on the runway track. (PRO-NOR-SOP-10 p.492)
- WHEN the aircraft has been parked in wet conditions for a long period THEN the first brake application at low speed is less efficient. (PRO-NOR-SOP-10 p.491)

## Open questions

- Actor: not printed in the taxi flow (only CM1 / CM2 in the 180 deg turn); the FCOM text does not say which pilot performs each check.
- AFS/FLIGHT INSTRUMENTS (p.492-493): standard block and TDU block both printed; which one the airline applies is not stated (the TDU is assumed in force, marked inferred above).
- BEFORE TAKEOFF CHECKLIST: only called here (down to the line). The challenges and responses are in the checklist section (not read).
- VISUAL GROUND GEOMETRY (p.494): heading with an Ident and no text; any figure it holds (probably a drawing of the pilot's visual cut-off) was not viewed and is not captured.
- Inline symbols after "PREDICTIVE WINDSHEAR SYSTEM" and "brake fans" are not visible in the extracted text; not viewed.
- Referenced but not read: FCTM/NO-040 (Taxi Roll and Steering, BRAKE CHECK, FLIGHT CONTROL CHECK, Takeoff Briefing Confirmation).
- No images viewed for this file.
