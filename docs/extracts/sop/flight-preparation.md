---
topic: sop/flight-preparation
sources:
  - doc: fcom
    section: PRO-NOR-SOP-02
    pages: 440-443
    revision: "11 DEC 13 (page footer; item idents 05 AUG 10, 18 MAR 11, 29 MAY 13)"
status: draft
---

# Flight preparation (FCOM PRO-NOR-SOP-02)

Pre-flight planning and briefing tasks. They are performed before the aircraft is entered; no panel actions. p.443 is intentionally blank. Actors are as printed ("The crew", "flight crew", "The Captain").

## Flow

### Technical condition of the aircraft

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | crew | Technical state of the aircraft | verify (deferred defect list): airworthiness, acceptability of malfunctions (MEL), influence on the flight plan | | PRO-NOR-SOP-02 p.440 |

### Weather briefing

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 2 | crew | Weather briefing | get a weather briefing | | PRO-NOR-SOP-02 p.440 |
| 3 | crew | Briefing content | actual and expected weather, including runway conditions for takeoff and climb-out | | PRO-NOR-SOP-02 p.440 |
| 4 | crew | Briefing content | significant weather enroute, including winds and temperatures | | PRO-NOR-SOP-02 p.440 |
| 5 | crew | Briefing content | terminal forecasts for destination and alternate airports | | PRO-NOR-SOP-02 p.440 |
| 6 | crew | Briefing content | actual weather for destination and alternates (short-range flights) and recent past weather, if available | | PRO-NOR-SOP-02 p.440 |
| 7 | crew | Briefing content | survey of the meteorological conditions at airports along the planned route | | PRO-NOR-SOP-02 p.440 |
| 8 | flight crew | Weather effects | consider: routing and flight level choice, possible contaminated runways at departure and destination, verify ISA deviations and enroute icing, consider holding due to weather at destination | | PRO-NOR-SOP-02 p.440 |

### NOTAMs

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 9 | flight crew | NOTAMs | examine for changes to routings, unserviceable navaids, availability of runways and approach aids etc. (may affect final fuel requirement) | | PRO-NOR-SOP-02 p.440 |
| 10 | flight crew | Takeoff runway condition | not recommended to take off from runways in bad condition (loose surface, under repair, covered with debris): risk of debris projected toward the trimmable horizontal stabilizer and the elevators | | PRO-NOR-SOP-02 p.440 |

### GPS primary availability (if installed)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 11 | flight crew | RNAV(GNSS) approaches: RAIM / AIME | available worldwide if 24 GPS satellites or more are operative; if 23 or fewer, check RAIM/AIME availability with the approved Honeywell / Litton ground-based prediction software | flight preparation | PRO-NOR-SOP-02 p.441 |
| 12 | flight crew | RAIM availability | may be checked on the PREDICTIVE GPS MCDU page | | PRO-NOR-SOP-02 p.441 |
| 13 | flight crew | RNAV(RNP) approaches: GPS PRIMARY | check predicted available for the ETA, taking the terrain environment into account | flight preparation | PRO-NOR-SOP-02 p.441 |

### Flight plan and operational requirements

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 14 | crew | Company flight plan | check routing, altitudes, flight time | | PRO-NOR-SOP-02 p.441 |
| 15 | Captain | ATC flight plan | check it is filled in and filed per the prescribed procedures, and agrees with the fuel flight plan routing | | PRO-NOR-SOP-02 p.441 |
| 16 | crew | Estimated load figures | check; calculate the maximum allowable takeoff and landing weights | | PRO-NOR-SOP-02 p.441 |

### Optimum flight level

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 17 | flight crew | Flight level | choose a level as close to the optimum as possible, using the chart in the QRH or FCOM (PER-FPL-FLP-ALT-10 DEFINITIONS) | | PRO-NOR-SOP-02 p.441 |

### Fuel requirements

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 18 | flight crew | Computerized flight plan fuel | check for gross errors, e.g. with the "Quick Determination of F-PLN" tables (PER-FPL-FLP-QFP-40 FLIGHT PLANNING M.78; M 0.78 table accurate enough for a gross-error check) | | PRO-NOR-SOP-02 p.442 |
| 19 | Captain and first officer | Fuel calculations and required fuel on board | both verify they are correct and comply with the applicable regulations | | PRO-NOR-SOP-02 p.442 |
| 20 | flight crew | Fuel transportation (tankering) | check the company policy on "tankering" where there is a favourable fuel price differential or operational requirement | | PRO-NOR-SOP-02 p.442 |

## Limits and criteria

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Flight level below optimum | -4 000 ft: significant penalty, about 5 % fuel | flight-level choice | PRO-NOR-SOP-02 p.441 |
| Flight level below optimum | -8 000 ft: penalty of more than 10 % against trip fuel (usual contingency allowance 5 %) | flight-level choice | PRO-NOR-SOP-02 p.441 |
| GPS satellites operative | 24 or more: RAIM and AIME available worldwide; 23 or fewer: check with prediction software | RNAV(GNSS) approaches | PRO-NOR-SOP-02 p.441 |
| Extra fuel carried | unnecessary extra fuel raises consumption (lower flex temperature, more tire and brake wear, more time in climb, lower optimum flight level) | fuel transportation | PRO-NOR-SOP-02 p.442 |

## Open questions

- The Captain's and first officer's fuel verification (row 19) has no stated trigger or form (no entry on a panel or MCDU); it is a flight-preparation task, not a sim action.
- The printed text of rows 11 to 13 gives no check point (briefing room, MCDU) beyond "flight preparation"; the PREDICTIVE GPS page icon beside "MCDU page" was not reproduced in the text layer.
