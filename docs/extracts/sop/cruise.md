---
topic: sop/cruise
sources:
  - doc: fcom
    section: PRO-NOR-SOP-15
    pages: 514-517
    revision: "11 DEC 13 (page footer; DU idents 05 AUG 10 to 07 MAR 13; one TDU block 16 NOV 11; For A/C 18-CMHE, applicable to ALL)"
status: draft
---

Actor column: no PF/PM actor is printed anywhere in this section; `-` means none printed. p.517 is "Intentionally left blank". The section has no sub-headings and no triggers other than those shown in "When". TDU 00013068 (16 NOV 11) re-prints RADAR (DU 00010291, 07 MAR 13) with the gain text; the TDU version is used.

## Flow

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | - | ECAM MEMO | REVIEW | | PRO-NOR-SOP-15 p.514 |
| 2 | - | ECAM SYS PAGES | REVIEW. Periodically review the system display pages (list below) | periodically | PRO-NOR-SOP-15 p.514 |
| 3 | - | FLIGHT PROGRESS | CHECK. Monitor flight progress in the conventional way | | PRO-NOR-SOP-15 p.514 |
| 4 | - | Track and distance | check track and distance to the next waypoint | when overflying a waypoint | PRO-NOR-SOP-15 p.514 |
| 5 | - | FUEL | check FOB (ECAM) and fuel prediction (FMGC); compare with the computer flight plan or the in-cruise quick-check table (PER-CRZ-ICQ-40 IN CRUISE QUICK CHECK M.78). Check that FOB + fuel used is consistent with FOB at departure | when overflying the waypoint, or every 30 min | PRO-NOR-SOP-15 p.514 |
| 6 | - | STEP FLIGHT LEVEL | AS APPROPRIATE (refer to PER-CRZ-ECI-10 OPTIMUM MACH NUMBER) | | PRO-NOR-SOP-15 p.515 |
| 7 | - | NAVIGATION ACCURACY | CHECK. Not required with GPS PRIMARY available; otherwise perform (see Limits). Refer to DSC-22_20-20-20 Navigation Accuracy Check | especially when GPS PRIMARY LOST appears on the ND, IRS only navigation, PROG page shows LOW accuracy, or "NAV ACCUR DOWNGRAD" appears on the MCDU | PRO-NOR-SOP-15 p.515 |
| 8 | - | RADAR | AS APPROPRIATE. Gain must be manually set to +4 when the MULTISCAN selector is set to AUTO and when flying below FL 200 (printed "FL FL 200") | below FL 200 with MULTISCAN AUTO (gain) | PRO-NOR-SOP-15 p.515 |
| 9 | - | CABIN TEMP | MONITOR. Pay regular attention to the CRUISE SD page to monitor passenger cabin temperatures and adjust as necessary | regularly | PRO-NOR-SOP-15 p.516 |
| 10 | - | OXYGEN MASK | CHECK. Check the mask has been properly stowed (refer to DSC-35-20-10 General) | if the oxygen mask has been used | PRO-NOR-SOP-15 p.516 |

### ECAM SYS PAGES: points to review

| SD page | What to review | Ref |
|---|---|---|
| ENG | Oil pressure and temperature | PRO-NOR-SOP-15 p.514 |
| BLEED | BLEED parameters | PRO-NOR-SOP-15 p.514 |
| ELEC | Parameters, GEN loads | PRO-NOR-SOP-15 p.514 |
| HYD | A slight decrease in quantity is normal; fluid contraction during cold soak can be expected; Green system is lower than on ground following landing gear retraction | PRO-NOR-SOP-15 p.514 |
| FUEL | Fuel distribution | PRO-NOR-SOP-15 p.514 |
| COND | Duct temperature compared with zone temperature; avoid large differences for passenger comfort | PRO-NOR-SOP-15 p.514 |
| FLT CTL | Note any unusual control surface position | PRO-NOR-SOP-15 p.514 |

### RADAR notes

1. If the weather is good or not significant, to check the radar is operating correctly, down tilt until ground echoes display. 2. If the weather display is ambiguous or unexpected, use manual tilt according to standard technique. 3. In particular below FL 200, for low-level weather, weather with low reflectivity or in front of suspected active cells, switch to Manual mode and adjust tilt downward until weather is detected or ground clutter appears on the upper part of the display. 4. The crew may also increase the manual gain control (in AUTO and Manual modes) to display lower reflectivity targets; ground clutter may then also display with low tilt settings and/or increased gain. (PRO-NOR-SOP-15 p.516)

## Limits and criteria

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Fuel check interval | every 30 min, or when overflying the waypoint | cruise | PRO-NOR-SOP-15 p.514 |
| Fuel consistency | FOB + fuel used should match FOB at departure. Unusually greater: suspect a frozen fuel quantity indication (maintenance action due before the next flight). Unusually smaller or decreasing: suspect a fuel leak | cruise | PRO-NOR-SOP-15 p.514 |
| Fuel check also required | before applying the FUEL IMBALANCE procedure each time it is necessary; if a leak is confirmed apply the FUEL LEAK procedure | CAUTION | PRO-NOR-SOP-15 p.514 |
| Navigation accuracy check | not required while GPS PRIMARY is available | GPS PRIMARY equipped | PRO-NOR-SOP-15 p.515 |
| Navigation accuracy, positive | error at or below 3 N.m: FM position reliable; use ND (ARC or NAV) and managed lateral guidance | accuracy check | PRO-NOR-SOP-15 p.515 |
| Navigation accuracy, negative | error above 3 N.m: FM position not reliable; use raw data for navigation and monitor it. If significant mismatch between display and real position: disengage MANAGED NAV mode and use raw data navigation (possibly ROSE VOR so as not to be misled by FM data) | accuracy check | PRO-NOR-SOP-15 p.515 |
| Radar gain | manually +4 | MULTISCAN AUTO and below FL 200 | PRO-NOR-SOP-15 p.515 |
| HYD quantity | slight decrease normal | cold soak, after gear retraction | PRO-NOR-SOP-15 p.514 |

## System behaviour

- WHEN GPS PRIMARY is available THEN no navigation accuracy check is required. (PRO-NOR-SOP-15 p.515)
- WHEN GPS PRIMARY LOST appears on the ND, only IRS navigation is used, the PROG page displays LOW accuracy, or "NAV ACCUR DOWNGRAD" appears on the MCDU THEN a navigation accuracy check must be performed. (PRO-NOR-SOP-15 p.515)

## Callouts

None printed in this section.

## Open questions

- No actor printed (PF/PM split is not in this section; task sharing is in PRO-NOR-SOP-06 / PRO-NOR-SOP-90, not read here).
- Referenced procedures not read: PER-CRZ-ICQ-40, PER-CRZ-ECI-10, DSC-22_20-20-20, DSC-35-20-10, FUEL IMBALANCE and FUEL LEAK procedures.
- The step-climb and ECAM review have no stated frequency other than "periodically".
