---
topic: sop/climb
sources:
  - doc: fcom
    section: PRO-NOR-SOP-14
    pages: 508-513
    revision: "11 DEC 13 (page footer; DU idents 05 AUG 10 to 07 MAY 13; two TDU blocks 16 NOV 11; For A/C 18-CMHE, applicable to ALL)"
status: draft
---

Actor column: the FCOM prints PF and PNF only inside the two MCDU item names; every other line has no actor (`-`). PNF is printed here where the other sections say PM. p.513 is "Intentionally left blank".

Two blocks are marked TDU as printed: TDU 00013057 (16 NOV 11) re-prints "Climb - Initial Climb" (DU 00010245, 05 AUG 10) with one extra note under BARO REF; TDU 00013047 (16 NOV 11) re-prints RADAR (DU 00010259, 16 MAR 11) with added gain text and notes. The TDU versions are used below; the superseded originals are otherwise identical.

## Flow

Normal vertical mode is CLB or OP CLB with managed speed active (p.508).

### CLIMB - initial

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | PF | MCDU | PERF CLB. Should show PERF CLB (monitors when the aircraft will reach the FCU selected altitude); other pages such as F-PLN may be selected tactically. With the AP engaged the PF makes any required flight plan revisions | climb, CLB or OP CLB with managed speed | PRO-NOR-SOP-14 p.509 |
| 2 | PNF | MCDU | F-PLN. Should show F-PLN (to enter ATC long-term revisions to the lateral or vertical flight plan) | | PRO-NOR-SOP-14 p.509 |

### CLIMB SPEED MODIFICATIONS

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 3 | - | FCU SPD knob | select the new speed and pull: speed target is now "selected" | if ATC, turbulence or operational considerations lead to a speed change | PRO-NOR-SOP-14 p.510 |
| 4 | - | FCU SPD knob | push: back to managed speed mode, target now "managed" | to return to managed speed | PRO-NOR-SOP-14 p.510 |

### EXPEDITE CLIMB

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 5 | - | EXP pb (FCU) | push: target speed is now green dot speed; FMA: CLB/EXP CLB/ - - - | if ATC requires a rapid climb through a particular level | PRO-NOR-SOP-14 p.510 |
| 6 | - | ALT knob | push: back to ECON CLB speed; check FMA: CLB/CLB/--- | to return to ECON CLB speed after EXP | PRO-NOR-SOP-14 p.510 |

### BARO REF

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 7 | - | BARO REF | SET. Set STD on the EFIS control panel and on the standby altimeter; cross-check baro settings and altitude readings | at transition altitude (baro setting flashing on PFD) | PRO-NOR-SOP-14 p.510 |

### CRZ FL

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 8 | - | CRZ FL | SET AS RQRD. If ATC clears the aircraft to its intended CRZ FL or above: no change to the CRZ FL entered in INIT A; the FCU takes a higher CRZ FL selected with the FCU ALT knob into account automatically | ATC clears to intended CRZ FL or above | PRO-NOR-SOP-14 p.510 |
| 9 | - | CRZ FL (PROG page) | insert the lower CRZ FL on the PROG page | if ATC limits CRZ FL to a lower level than the one in INIT A (or on PROG) | PRO-NOR-SOP-14 p.510-511 |

### AFTER TAKEOFF/CLIMB CHECKLIST below the line

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 10 | - | AFTER TAKEOFF/CLIMB CHECKLIST below the line | COMPLETE (checklist call; items in docs/extracts/checklist/normal-checklist.md) | | PRO-NOR-SOP-14 p.511 |

### Anti ice and radar

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 11 | - | ANTI ICE ENG 1 pb and ANTI ICE ENG 2 pb | AS RQRD. ENG ANTI ICE should be ON when the aircraft encounters icing conditions, unless the SAT is below -40 °C | icing conditions encountered | PRO-NOR-SOP-14 p.511 |
| 12 | - | RADAR | AS APPROPRIATE. Gain must be manually set to +4 when the MULTISCAN selector is set to AUTO and when flying below FL 200 | below FL 200 with MULTISCAN AUTO (gain) | PRO-NOR-SOP-14 p.511 |

RADAR notes (p.511): 1. If the weather is good or not significant, to check the radar is operating correctly, down tilt until ground echoes display. 2. If the weather display is ambiguous or unexpected, use manual tilt according to standard technique. 3. In particular below FL 200, for low-level weather, weather with low reflectivity or in front of suspected active cells, switch to Manual mode and adjust tilt downward until weather is detected or ground clutter appears on the upper part of the display. 4. The crew may also increase the manual gain control (in AUTO and Manual modes) to display lower reflectivity targets; ground clutter may then also display with low tilt settings and/or increased gain.

### AT 10.000FT

The items on p.512 have no heading of their own and sit in the same DU (Ident 00010260, 07 MAY 13), so they are treated as part of this block.

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 13 | - | LAND lights | RETRACT | at 10.000FT | PRO-NOR-SOP-14 p.511 |
| 14 | - | SEAT BELTS | AS RQRD | | PRO-NOR-SOP-14 p.511 |
| 15 | - | EFIS option | AS RQRD. Select CSTR on one side, for grid MORA (if available), and ARPT on the other side | | PRO-NOR-SOP-14 p.511 |
| 16 | - | ECAM MEMO | REVIEW | | PRO-NOR-SOP-14 p.512 |
| 17 | - | RAD NAV page | CHECK. Clear manually tuned VORs from the MCDU RAD NAV page | | PRO-NOR-SOP-14 p.512 |
| 18 | - | SEC F-PLN page | AS RQRD. Recopy the active flight plan in the secondary if an immediate return flight plan has been constructed previously | | PRO-NOR-SOP-14 p.512 |
| 19 | - | OPT/MAX ALT | CHECK | | PRO-NOR-SOP-14 p.512 |

## Limits and criteria

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Baro setting change | STD at transition altitude (baro setting flashing on PFD) | climb | PRO-NOR-SOP-14 p.510 |
| MAX REC FL buffet margin | at least 0.3 g; a higher cruise FL can be entered and is accepted by the FMGS if it does not exceed the level where the margin reduces to 0.2 g | MCDU PROG page (OPT FL and MAX REC FL; OPT FL depends on the cost index) | PRO-NOR-SOP-14 p.509 |
| Best long-term climb speed | between green dot speed and ECON speed | speed modification | PRO-NOR-SOP-14 p.510 |
| EXP use | short-term tactical situations only; for best economy fly ECON IAS | expedite climb | PRO-NOR-SOP-14 p.510 |
| ENG ANTI ICE | ON in icing conditions unless SAT below -40 °C | climb | PRO-NOR-SOP-14 p.511 |
| Radar gain | manually +4 | MULTISCAN AUTO and below FL 200 | PRO-NOR-SOP-14 p.511 |
| LAND lights | retract | 10.000FT | PRO-NOR-SOP-14 p.511 |

## System behaviour

- WHEN the FCU SPD knob is pulled THEN the speed target is "selected"; WHEN it is pushed THEN the target is "managed". (PRO-NOR-SOP-14 p.510)
- WHEN the EXP pb is pushed THEN the target speed is green dot speed and FMA shows CLB/EXP CLB/ - - -. (PRO-NOR-SOP-14 p.510)
- WHEN the ALT knob is pushed after EXP THEN the aircraft returns to ECON CLB speed and the FMA shows CLB/CLB/---. (PRO-NOR-SOP-14 p.510)
- WHEN STD is set on the EFIS control panel THEN the transponder transmits the last QNH or QFE baro setting to ATC; only the FCU selected altitude, if used by ATC on the ground, may be misinterpreted. (PRO-NOR-SOP-14 p.510)
- WHEN a higher CRZ FL is selected with the FCU ALT knob THEN the FCU takes it into account automatically; the INIT A CRZ FL need not change. (PRO-NOR-SOP-14 p.510)
- WHEN ATC limits CRZ FL below the INIT A level and the lower CRZ FL is not inserted on the PROG page THEN there is no transition into the CRZ phase: managed speed targets and Mach are not modified, SOFT ALT mode is not available, and the FMA shows MACH/ALT/- - - instead of MACH/- - -/- - -. (PRO-NOR-SOP-14 p.511)

## Callouts

None printed in this section.

## Open questions

- Actors: only "PF MCDU" and "PNF MCDU" carry an actor; all other rows are unassigned in this section (task sharing and callouts are in PRO-NOR-SOP-06 / PRO-NOR-SOP-90, not read here).
- p.512 items (ECAM MEMO to OPT/MAX ALT) are listed without a trigger; they are assigned to the AT 10.000FT block on the evidence of a single DU ident, not of a heading (page layout not checked in an image).
- No altitude or time is printed for RADAR, ANTI ICE or CRZ FL items; they are conditional ("AS RQRD").
- The "TDU" label is not explained in the text pages read.
