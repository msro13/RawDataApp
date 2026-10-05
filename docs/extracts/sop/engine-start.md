---
topic: sop/engine-start
sources:
  - doc: fcom
    section: PRO-NOR-SOP-08
    pages: 482-485
    revision: "15 FEB 13 (page footer; item idents 16 MAR 11 to 28 MAR 11)"
status: draft
---

# Engine start (FCOM PRO-NOR-SOP-08)

Notes:
- The section holds one procedure, AUTOMATIC ENGINE START (p.482-483), and a heading GROUND RUN UP - DANGER AREAS (p.484-485) that is diagram only (no text). No manual start procedure is printed here.
- No actor is printed in this section: Actor is `-` on every row.
- The ECAM start sequence is a two-column table (ON ECAM UPPER DISPLAY / ON ECAM LOWER DISPLAY) on p.482. Row grouping checked on the page image: row "N2 increases" carries the three lower-display lines (start valve in line, bleed pressure green, oil pressure increases); row "At 16 % N2" carries the igniter indication; row "At 22 % N2" has FF increases, then "15 s (maximum) after fuel is on" with EGT and N1 increases, and nothing on the lower display; row "At 50 % N2" carries start valve closing and igniter off.
- Engine 2 is usually started first. The same procedure is used for engine 1.

## Flow

### AUTOMATIC ENGINE START: BEFORE START

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | - | Start procedure | use the automatic engine start procedure in most circumstances; the manual start procedure is recommended instead | if the start aborts due to insufficient starter inlet air pressure (e.g. high airfields, or low pressure from an external pneumatic power group) | PRO-NOR-SOP-08 p.482 |
| 2 | - | Fuel leak from the engine drain mast | run the engine at idle for 5 min; if the leak disappears during the 5 min the aircraft can be dispatched without maintenance action; if the leak is still present after 5 min maintenance action may be required before the flight | if the ground crew reports it during the engine start | PRO-NOR-SOP-08 p.482 |

### AUTOMATIC ENGINE START: ENGINE 2

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 3 | - | ENG MODE selector | IGN/START (the lower ECAM displays the ENG SD page) | | PRO-NOR-SOP-08 p.482 |
| 4 | - | START ENGINE 2 | ANNOUNCE (engine 2 is usually started first: it powers the yellow hydraulic system, which pressurizes the parking brake) | | PRO-NOR-SOP-08 p.482 |
| 5 | - | ENG 2 MASTER sw | ON | not before all amber crosses and messages have disappeared on the engine parameters (upper ECAM display) | PRO-NOR-SOP-08 p.482 |
| 6 | - | Parameter callouts | not mandatory | during the start | PRO-NOR-SOP-08 p.482 |
| 7 | - | Start abort | switch the ENG 2 MASTER sw OFF, then perform a 30 s dry crank | if the electrical power supply is interrupted during the start sequence (loss of ECAM DUs) | PRO-NOR-SOP-08 p.482 |

### AUTOMATIC ENGINE START: START SEQUENCE CHECKS (ECAM)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 8 | - | ECAM upper display: N2 | increases | after ENG 2 MASTER sw ON (table row "N2 increases") | PRO-NOR-SOP-08 p.482 |
| 9 | - | ECAM lower display: start valve | corresponding start valve in line | same table row as "N2 increases" | PRO-NOR-SOP-08 p.482 |
| 10 | - | ECAM lower display: bleed pressure indication | green | same table row | PRO-NOR-SOP-08 p.482 |
| 11 | - | ECAM lower display: oil pressure | increases | same table row | PRO-NOR-SOP-08 p.482 |
| 12 | - | ECAM lower display: igniter | indication of the active igniter (A or B) | at 16 % N2 | PRO-NOR-SOP-08 p.482 |
| 13 | - | ECAM upper display: FF | increases | at 22 % N2 | PRO-NOR-SOP-08 p.482 |
| 14 | - | ECAM upper display: EGT | increases | 15 s (maximum) after fuel is on | PRO-NOR-SOP-08 p.482 |
| 15 | - | ECAM upper display: N1 | increases | 15 s (maximum) after fuel is on | PRO-NOR-SOP-08 p.482 |
| 16 | - | ECAM lower display: start valve | starts closing (fully closed between 50 % and 56 % N2) | at 50 % N2 | PRO-NOR-SOP-08 p.482 |
| 17 | - | ECAM lower display: igniter indication | off | at 50 % N2 | PRO-NOR-SOP-08 p.482 |
| 18 | - | MAIN AND SECONDARY ENG. IDLE PARAMETERS | CHECK NORMAL (grey background on the N2 indication disappears; values under Limits) | when idle is reached (AVAIL indication is displayed) | PRO-NOR-SOP-08 p.483 |

### AUTOMATIC ENGINE START: ENGINE 1

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 19 | - | START ENGINE 1 | ANNOUNCE | | PRO-NOR-SOP-08 p.483 |
| 20 | - | ENG 1 MASTER sw | ON (same procedure as for engine 2) | | PRO-NOR-SOP-08 p.483 |
| 21 | - | Note: second engine start | a PTU FAULT is triggered if the second engine is started within 40 s following the end of the cargo doors operation | after cargo doors operation | PRO-NOR-SOP-08 p.483 |

## Callouts

| Trigger | Who | Callout | Reply | Ref |
|---|---|---|---|---|
| before ENG 2 MASTER sw ON | - | START ENGINE 2 (item name; the FCOM prints only "ANNOUNCE") | - | PRO-NOR-SOP-08 p.482 |
| before ENG 1 MASTER sw ON | - | START ENGINE 1 (item name; the FCOM prints only "ANNOUNCE") | - | PRO-NOR-SOP-08 p.483 |
| engine parameters during the start | - | parameter callouts are not mandatory | - | PRO-NOR-SOP-08 p.482 |

## Limits and criteria

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Idle N1 | about 19.5 % | ISA sea level, AVAIL displayed | PRO-NOR-SOP-08 p.483 |
| Idle N2 | about 58.5 % | ISA sea level, AVAIL displayed | PRO-NOR-SOP-08 p.483 |
| Idle EGT | about 390 °C | ISA sea level, AVAIL displayed | PRO-NOR-SOP-08 p.483 |
| Idle FF | about 275 kg/h (600 lb/h) | ISA sea level, AVAIL displayed | PRO-NOR-SOP-08 p.483 |
| Active igniter (A or B) shown | at 16 % N2; indication off at 50 % N2 | start sequence | PRO-NOR-SOP-08 p.482 |
| FF increases | at 22 % N2 | start sequence | PRO-NOR-SOP-08 p.482 |
| EGT and N1 increase | 15 s (maximum) after fuel is on | start sequence | PRO-NOR-SOP-08 p.482 |
| Start valve | starts closing at 50 % N2; fully closed between 50 % and 56 % N2 | start sequence | PRO-NOR-SOP-08 p.482 |
| Dry crank | 30 s | after aborting the start on electrical power interruption | PRO-NOR-SOP-08 p.482 |
| Idle run for engine drain mast fuel leak | 5 min | leak reported by ground crew during start | PRO-NOR-SOP-08 p.482 |
| Pack valves reopening | 30 s delay after the second engine N2 is above 50 % | second engine start | PRO-NOR-SOP-08 p.483 |
| PTU FAULT | triggered if the second engine is started within 40 s after the end of the cargo doors operation | second engine start | PRO-NOR-SOP-08 p.483 |

## System behaviour

- WHEN the ENG MODE selector is set to IGN/START THEN the lower ECAM displays the ENG SD page. (PRO-NOR-SOP-08 p.482)
- WHEN ENG 2 runs THEN it powers the yellow hydraulic system, which pressurizes the parking brake. (PRO-NOR-SOP-08 p.482)
- WHEN idle is reached THEN the AVAIL indication is displayed and the grey background on the N2 indication disappears. (PRO-NOR-SOP-08 p.483)
- WHEN the N2 of the second engine is above 50 % THEN both pack valves reopen after a 30 s delay. (PRO-NOR-SOP-08 p.483)
- WHEN the second engine is started within 40 s after the end of the cargo doors operation THEN a PTU FAULT is triggered. (PRO-NOR-SOP-08 p.483)

## Open questions

- Actor: not printed. Who announces and who moves the ENG MASTER switches is not stated in this section.
- GROUND RUN UP - DANGER AREAS (p.484-485): the pages carry only the heading and diagrams, with no text. Not captured and not viewed.
- The manual start procedure is only recommended (p.482); it is not part of this section and its location is not given.
- "START ENGINE 2/1 ... ANNOUNCE": the exact words of the announcement are not printed beyond the item name.
- Parking brake state during the start is not stated in this section (PRO-NOR-SOP-07 p.480 covers it before the start); the ENG MODE selector returns to NORM in PRO-NOR-SOP-09 p.486.
- Image viewed for this file: p.482 (to confirm the row grouping of the start sequence table).
