---
topic: sop/parking
sources:
  - doc: fcom
    section: PRO-NOR-SOP-22
    pages: 572-575
    revision: "11 DEC 13 (page footer; DU idents 13 AUG 10 to 21 OCT 13; For A/C 18-CMHE, applicable to ALL)"
status: draft
---

Actor column: the FCOM prints no actor on any line of this section (`-`). The IRS PERFORMANCE chart at the top of p.574 has no text layer; it was read from a page image (values in Limits and criteria). Item names are followed by inline icons that the text layer renders as a private-use glyph: after BRAKE FAN and "brake fans" it is a fan icon (seen on p.574), and ELAPSED TIME has another icon (not viewed).

## Flow

Before the items (p.572): consider "GROUND OPERATIONS IN HEAVY RAIN" (Refer to PRO-SUP-30 Ground Operations in Heavy Rain).

### PARKING

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | - | PARKING BRAKE ACCU PRESS | CHECK: ACCU PRESS indication in the green band. If accumulator pressure is low, chocks are required before engine 1 shutdown | | PRO-NOR-SOP-22 p.572 |
| 2 | - | PARK BRK handle | ON. Check the brake pressure on the Triple Indicator for the left and right brakes. When one brake temperature is above 500 °C (350 °C with brake fans ON) avoid applying the parking brake unless operationally necessary | | PRO-NOR-SOP-22 p.572 |
| 3 | - | ANTI-ICE | OFF | | PRO-NOR-SOP-22 p.572 |
| 4 | - | APU BLEED pb-sw | ON (prevents engine exhaust fumes entering the air conditioning) | just before engine shutdown | PRO-NOR-SOP-22 p.572 |
| 5 | - | EXT PWR | ON | if APU is not available | PRO-NOR-SOP-22 p.572 |
| 6 | - | ENG 1 MASTER sw and ENG 2 MASTER sw | OFF. CAUTION: with JP4 fuel at ambient temperature above 10 °C, dry motor the engines for 2 min after shutdown, starting approx. 90 s after the master lever is selected OFF. Check that engine parameters decrease; the DOOR/OXY SD page is displayed on the lower ECAM display | no less than 3 min after high thrust operations | PRO-NOR-SOP-22 p.572 |
| 7 | - | SLIDE DISARMED | CHECK on the DOOR/OXY SD page. Warn the cabin crew if any slide is not disarmed | | PRO-NOR-SOP-22 p.573 |
| 8 | - | SEAT BELTS | OFF | | PRO-NOR-SOP-22 p.573 |
| 9 | - | BEACON sw LT | OFF | when all engines are spooled down | PRO-NOR-SOP-22 p.573 |
| 10 | - | OTHER EXTERIOR LIGHTS | AS RQRD | | PRO-NOR-SOP-22 p.573 |
| 11 | - | GROUND CONTACT | ESTABLISH: establish ground communication; check chocks in place | | PRO-NOR-SOP-22 p.573 |
| 12 | - | ELAPSED TIME | STOP | | PRO-NOR-SOP-22 p.573 |
| 13 | - | FUEL PUMPS | OFF | | PRO-NOR-SOP-22 p.573 |
| 14 | - | ATC | SET on standby | | PRO-NOR-SOP-22 p.573 |
| 15 | - | IRS PERFORMANCE | CHECK: NAV TIME is the cumulated block time since the latest IRS alignment (fast or complete). On the MCDU POSITION MONITOR page read each IRS position deviation from the FMGC position and check it does not exceed the chart limits (Limits and criteria) | | PRO-NOR-SOP-22 p.573-574 |
| 16 | - | FUEL QUANTITY | CHECK: fuel on board plus fuel used consistent with fuel on board at departure; an unusual discrepancy means maintenance action is due | | PRO-NOR-SOP-22 p.574 |
| 17 | - | STS pb (ECAM Control panel) | PRESS: check the STATUS page; if maintenance status messages are displayed Refer to MMEL/MI-00-08 ECAM and MAINTENANCE STATUS | | PRO-NOR-SOP-22 p.574 |
| 18 | - | (BRAKE FAN) | OFF: switch off when not required | | PRO-NOR-SOP-22 p.574 |
| 19 | - | PARKING BRAKE | AS RQRD: release after chocks are in place if one brake temperature is above 300 °C (150 °C with brake fans ON); it may stay applied if operational conditions dictate (for example slippery tarmac); keep it ON when parking with a flat nose gear tire | after chocks in place | PRO-NOR-SOP-22 p.574-575 |
| 20 | - | DUs | DIM: dim EFIS, ECAM and MCDU display units | | PRO-NOR-SOP-22 p.575 |
| 21 | - | PARKING CHECKLIST | COMPLETE (checklist call; content in checklist/normal-checklist) | | PRO-NOR-SOP-22 p.575 |
| 22 | - | REPORT SEVERE ICING CONDITIONS | log book entry: severe icing conditions require inspection of the engine fan acoustic panels during the walkaround | if severe icing was encountered | PRO-NOR-SOP-22 p.575 |

## Limits and criteria

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Parking brake application | avoid if one brake temperature above 500 °C (350 °C with brake fans ON), unless operationally necessary | arrival at the stand | PRO-NOR-SOP-22 p.572 |
| Parking brake release | release after chocks are in place if one brake temperature above 300 °C (150 °C with brake fans ON) | parked | PRO-NOR-SOP-22 p.574 |
| Parking brake accumulator | ACCU PRESS in the green band; if low, chocks before engine 1 shutdown | arrival at the stand | PRO-NOR-SOP-22 p.572 |
| Engine shutdown | no less than 3 min after high thrust operations | ENG MASTER OFF | PRO-NOR-SOP-22 p.572 |
| JP4 dry motor | 2 min after shutdown, starting approx. 90 s after master OFF | JP4 fuel and ambient temperature above 10 °C | PRO-NOR-SOP-22 p.572 |
| IRS deviation, NAV TIME 0 to 1.5 h | acceptable below 5 nm; grey band 5 to 7.5 nm; above 7.5 nm not acceptable | IRS PERFORMANCE chart (read from graph) | PRO-NOR-SOP-22 p.574 (image) |
| IRS deviation, NAV TIME 1.5 to 10 h | acceptable limit rises linearly from 5 nm to 22 nm (about 2 nm/h); upper edge of the grey band rises from 7.5 nm to about 33 nm (about 3 nm/h) | IRS PERFORMANCE chart (read from graph) | PRO-NOR-SOP-22 p.574 (image) |
| IRS deviation, NAV TIME 10 to 18 h | acceptable limit constant at 22 nm; upper edge of the grey band constant at about 33 nm | IRS PERFORMANCE chart (read from graph) | PRO-NOR-SOP-22 p.574 (image) |
| IRS chart: grey band | "IF AFTER A SUBSEQUENT FLIGHT, THE DEVIATION OF THE IRS POSITION IS IN THIS AREA OR ABOVE, CONSIDER THE IR PART OF THE ADIRU AS FAILED" | deviation inside the band | PRO-NOR-SOP-22 p.574 (image) |
| IRS chart: above the band | "NOT ACCEPTABLE - CONSIDER THE IR PART OF THE ADIRU AS FAILED" | deviation above the band | PRO-NOR-SOP-22 p.574 (image) |
| IRS chart: below the band | "ACCEPTABLE FOR USE" | deviation below the band | PRO-NOR-SOP-22 p.574 (image) |

## System behaviour

- WHEN brake accumulator pressure is low THEN chocks are required before engine 1 shutdown. (PRO-NOR-SOP-22 p.572)
- WHEN the engine masters are set OFF THEN engine parameters decrease and the DOOR/OXY SD page is displayed on the lower ECAM display. (PRO-NOR-SOP-22 p.572)
- WHEN the parking brake is released after chocks THEN critical brake structures are not exposed to high temperature for an extended time. (PRO-NOR-SOP-22 p.575)
- WHEN the nose gear tire is flat THEN the parking brake stays on, to avoid yawing at brake release. (PRO-NOR-SOP-22 p.575)

## Callouts

None printed in this section.

## Open questions

- No actor is printed; PF/PM or CM1/CM2 assignment for the parking flow is not in this section.
- The IRS chart values are graph readings from the page image (axes: deviation 0 to 35 nm, NAV TIME 0 to 18 h); the upper plateau (about 33 nm) is read between 32.5 and 33 nm.
- The BRAKE FAN item is printed in parentheses with a fan icon (seen on p.574), which suggests it applies only if brake fans are installed (inferred, not stated).
- "REPORT SEVERE ICING CONDITIONS" has no trigger or action word; the condition "if severe icing was encountered" is taken from its text.
- Items 4 to 6: the FCOM shows "If APU is not available" and "No less than 3 min after high thrust operations" as conditions in the printed list, and the CAUTION and ECAM notes under the ENG MASTER item are placed there by their indentation.
