---
topic: sop/go-around
sources:
  - doc: fcom
    section: PRO-NOR-SOP-20
    pages: 568-569
    revision: "11 DEC 13 (page footer; DU idents 13 AUG 10 to 22 OCT 13; For A/C 18-CMHE, applicable to ALL)"
status: draft
---

Actor column: the FCOM prints no actor on any item line of this section (`-`). Only one procedure is given, "GO AROUND WITH FD"; the page title is the only variant label. Page text was read without a page image.

## Flow

### GO AROUND WITH FD

"Apply the following three actions simultaneously" (p.568): the first three rows below, in the order printed (grouping inferred from the order, see Open questions).

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | - | THRUST levers | TOGA. If TOGA thrust is not required, set the levers to the TOGA detent, then retard them as required: this engages the GO-AROUND phase with its AP/FD modes | simultaneously with 2 and 3 | PRO-NOR-SOP-20 p.568 |
| 2 | - | ROTATION | PERFORM: rotate towards 15 ° of pitch with all engines operative (approx. 12.5 ° if one engine is out) to get a positive rate of climb, then follow the SRS FD pitch bars. Near the ground avoid an excessive rotation rate (tail strike) | simultaneously with 1 and 3 | PRO-NOR-SOP-20 p.568 |
| 3 | - | GO AROUND | ANNOUNCE | simultaneously with 1 and 2 | PRO-NOR-SOP-20 p.568 |
| 4 | - | FLAPS lever | SELECT AS RQRD: retract one step of flaps | | PRO-NOR-SOP-20 p.568 |
| 5 | - | FMA | CHECK AND ANNOUNCE: MAN TOGA / SRS / GA TRK or NAV / A/THR (in blue). Depending on the approach guidance modes, NAV is either automatically armed or automatically engaged | | PRO-NOR-SOP-20 p.568 |
| 6 | - | POSITIVE CLIMB | ANNOUNCE | positive climb | PRO-NOR-SOP-20 p.568 |
| 7 | - | LDG GEAR UP | ORDER | | PRO-NOR-SOP-20 p.568 |
| 8 | - | L/G lever | SELECT UP | | PRO-NOR-SOP-20 p.568 |
| 9 | - | NAV or HDG mode | AS RQRD: reselect NAV or HDG as required | minimum height 100 ft | PRO-NOR-SOP-20 p.568 |
| 10 | - | AP | AS RQRD. A go-around may be flown with both APs engaged; whenever any other mode engages, AP 2 disengages | | PRO-NOR-SOP-20 p.568 |

### AT GO-AROUND THRUST REDUCTION ALTITUDE

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 11 | - | THRUST levers | CL (LVR CLB flashing on FMA) | at go-around thrust reduction altitude | PRO-NOR-SOP-20 p.569 |

### AT GO-AROUND ACCELERATION ALTITUDE

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 12 | - | target speed | monitor that it increases to green dot | at go-around acceleration altitude | PRO-NOR-SOP-20 p.569 |
| 13 | - | ALT knob | CHECK and PULL | if the target speed does not increase to green dot | PRO-NOR-SOP-20 p.569 |
| 14 | - | FLAPS 1 | ORDER | at F speed | PRO-NOR-SOP-20 p.569 |
| 15 | - | FLAPS 1 | SELECT | at F speed | PRO-NOR-SOP-20 p.569 |
| 16 | - | FLAPS ZERO | ORDER | at S speed | PRO-NOR-SOP-20 p.569 |
| 17 | - | FLAPS ZERO | SELECT | at S speed | PRO-NOR-SOP-20 p.569 |
| 18 | - | GRND SPLRS | DISARM | printed under "At S speed" (indentation, see Open questions) | PRO-NOR-SOP-20 p.569 |
| 19 | - | EXTERIOR LIGHTS | SET: set NOSE sw and RWY TURN OFF sw to OFF; the LAND sw may stay ON according to airline policy or regulatory recommendations | printed under "At S speed" (indentation) | PRO-NOR-SOP-20 p.569 |
| 20 | - | AFTER TAKEOFF/CLIMB CHECKLIST DOWN TO THE LINE | COMPLETE (checklist call; content in checklist/normal-checklist) | | PRO-NOR-SOP-20 p.569 |

Note (p.569): consider the next step: engage NAV mode to follow the published missed approach procedure, or prepare a second approach by selecting ACTIVATE APP PHASE and CONFIRM on the PERF page.

## Callouts

| Trigger | Who | Callout | Reply | Ref |
|---|---|---|---|---|
| go-around initiated | - | "GO AROUND" (ANNOUNCE) | | PRO-NOR-SOP-20 p.568 |
| after TOGA, FMA checked | - | FMA CHECK AND ANNOUNCE (wording not printed) | | PRO-NOR-SOP-20 p.568 |
| positive climb | - | "POSITIVE CLIMB" | | PRO-NOR-SOP-20 p.568 |
| gear up | - | LDG GEAR UP (ORDER, wording not printed) | | PRO-NOR-SOP-20 p.568 |
| at F speed | - | FLAPS 1 (ORDER, wording not printed) | | PRO-NOR-SOP-20 p.569 |
| at S speed | - | FLAPS ZERO (ORDER, wording not printed) | | PRO-NOR-SOP-20 p.569 |

## Limits and criteria

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Go-around rotation target | 15 ° of pitch | all engines operative | PRO-NOR-SOP-20 p.568 |
| Go-around rotation target | approx. 12.5 ° of pitch | one engine out | PRO-NOR-SOP-20 p.568 |
| Expected FMA | MAN TOGA / SRS / GA TRK or NAV / A/THR (blue) | after TOGA | PRO-NOR-SOP-20 p.568 |
| NAV or HDG reselection | minimum height 100 ft | go-around | PRO-NOR-SOP-20 p.568 |
| Flaps retraction | one step at go-around; FLAPS 1 at F speed; FLAPS ZERO at S speed | go-around | PRO-NOR-SOP-20 p.568-569 |

## System behaviour

- WHEN the thrust levers are not set briefly to the TOGA detent THEN the FMS does not engage the GO-AROUND phase, and flying over or close to the airport sequences the destination waypoint in the F-PLN. (PRO-NOR-SOP-20 p.568)
- WHEN a go-around is flown with both APs engaged and any other mode engages THEN AP 2 disengages. (PRO-NOR-SOP-20 p.568)
- WHEN the go-around thrust reduction altitude is reached THEN LVR CLB flashes on the FMA and the levers are set to CL. (PRO-NOR-SOP-20 p.569)

## Open questions

- No actor is printed; PF/PM roles (including who selects the flaps and gear on the order) are not in this section.
- The "three actions simultaneously" are taken as THRUST levers, ROTATION and GO AROUND (the first three items in print order); the page was not viewed to confirm the grouping.
- GRND SPLRS and EXTERIOR LIGHTS are indented like the FLAPS ZERO rows under "At S speed:" in the text layer; whether they are conditional on S speed was not confirmed on the page image.
- The thrust reduction altitude and acceleration altitude values are not given here (FMS / PERF page data, not in this section).
- FMA wording for the announcement and the exact callout words for gear and flaps orders are not printed (standard callouts, PRO-NOR-SOP-90).
- Small marker digits ("1", "2") and a blank gap beside the title on p.568 are in the text layer; they were not interpreted.
