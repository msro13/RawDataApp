---
topic: abnormal/one-engine-inop
sources:
  - doc: fcom
    section: PRO-ABN-10 (STRAIGHT-IN APPROACH WITH ONE ENGINE INOPERATIVE; CIRCLING APPROACH WITH ONE ENGINE INOPERATIVE; IMMEDIATE VMC LDG FOLLOWING ENG FAILURE ON TO)
    pages: 44-46, 55
    revision: "11 DEC 13 (idents 13 AUG 10, 18 DEC 12, 18 MAR 11)"
  - doc: fcom
    section: PRO-ABN-70 AF (ENG 1(2) SHUT DOWN, status and notes)
    pages: 346-349
    revision: "11 DEC 13"
  - doc: fctm
    section: AO-020 (ENGINE-OUT LANDING; CIRCLING ONE ENGINE INOPERATIVE; ONE ENGINE INOPERATIVE GO-AROUND; ENGINE FAILURE DURING CRUISE)
    pages: 237-241
    revision: "06 MAR 14"
status: draft
---

# One engine inoperative: approach, go-around, landing

Extracted in the main session from the split text. The IMMEDIATE VMC LDG pages (PRO-ABN-10 p.44-46) are figures with no text layer and were not read. For the shutdown ECAM procedure see `abnormal/engine-fire-failure.md`.

## Approach

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Landing flaps | do not extend FULL until established on the final descent to landing; if a level-off is expected on final, approach and land in CONF 3 | straight-in, one engine inoperative | PRO-ABN-10 p.55 |
| Automation | autoland available with one engine inoperative; make maximum use of the AP; a manual approach and landing is conventional | | FCTM AO-020 p.240 |
| Slip / β indication | trim to keep the slip indication centred; it stays yellow while the remaining engine's thrust is below a threshold; with flaps out and above it, it becomes the blue β target (approaching maximum thrust capability) | | FCTM AO-020 p.240 |
| Gear | do not select it down too early: large thrust is needed to hold level flight at high weight or high airports | | FCTM AO-020 p.240 |
| Rudder trim | may be reset to zero late in the approach to ease the landing run; anticipate the higher rudder force; at zero trim the neutral pedal is zero rudder and zero nosewheel | | FCTM AO-020 p.240 |
| GPWS alerts with an engine out | reduce speed with care below VLS with flaps extended (at light weight VMC may be reached before α max); respect the minimum control speed | | PRO-ABN-70 p.335, p.347 |
| ENG SHUT DOWN status | LAND ASAP (amber); CAT 3 SINGLE ONLY; LDG DIST PROC APPLY; AVOID ICING CONDITIONS (if the FIRE pb was pushed); IF SEVERE ICE ACCRETION: MIN SPD VLS + 10 / G DOT; MANEUVER WITH CARE | | PRO-ABN-70 p.346, p.348 |
| TCAS | TCAS MODE SEL TA | ENG SHUT DOWN procedure | PRO-ABN-70 p.346 |
| APU | may be started, APU GEN used; ENG 1 FIRE pb pushed: no APU bleed; ENG 2 FIRE pb pushed: APU bleed with X BLEED SHUT | | PRO-ABN-70 p.349 |

## Circling with one engine inoperative

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | - | LANDING WEIGHT | CHECK against the maximum weight for circling in CONF 3 (table) | | PRO-ABN-10 p.46 |
| 2 | - | FOR LDG | USE FLAP 3 (preferred, to minimise a configuration change on short final) | above the table weight: cannot hold level in CONF 3 with gear down | PRO-ABN-10 p.46 |
| 3 | - | GPWS LDG FLAP 3 | ON | | PRO-ABN-10 p.46 |
| 4 | - | Gear | delay extension (until established on final, FCTM) | above the table weight | PRO-ABN-10 p.46; FCTM AO-020 p.240 |

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Max weight for circling in CONF 3 | sea level: 77 t up to OAT 30 °C; 2 000 ft: 76 t up to OAT 20 °C (lower when hotter or higher) | table, 1 000 kg | PRO-ABN-10 p.46 |
| Normal circling | downwind in CONF 3 with gear extended | | FCTM AO-020 p.240 |
| Gear warnings | below 750 ft RA "L/G NOT DOWN" (cancel with EMER CANC); "TOO LOW GEAR" if not downlocked at 500 ft RA; fly a higher pattern if weather permits | | PRO-ABN-10 p.46; FCTM AO-020 p.241 |

## Go-around with one engine inoperative

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | PF† | Thrust levers | TOGA; apply rudder promptly to compensate the thrust increase and keep the β target centred | go-around | FCTM AO-020 p.241 |
| 2 | PF† | Pitch | follow SRS (engages if the flap lever is at 1 or more); without SRS, initial pitch 12.5° | | FCTM AO-020 p.241 |
| 3 | PF† | Lateral | FD mode GA TRK (or NAV if the option is installed): consider terrain clearance | | FCTM AO-020 p.241 |
| 4 | PF† | Acceleration | at the engine-out acceleration altitude, as after an engine failure after V1: level off, accelerate, retract flaps, green dot, OPEN CLIMB, MCT | | FCTM AO-020 p.241; abnormal/takeoff-failures.md |

"A one engine inoperative go-around is similar to a go-around flown with all engines." (FCTM AO-020 p.241)

## Landing

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Reversers | with at least one operative, select reverse on both engines at landing as per normal procedures (ENG REVERSER FAULT may then appear as a reminder) | | FCTM AO-020 p.241 |
| Landing distance | LDG DIST PROC APPLY (status) | | PRO-ABN-70 p.348 |

## Engine failure in cruise (FCTM)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | PF | Thrust levers / A/THR | all levers MCT and disconnect A/THR, simultaneously | engine failure recognised | FCTM AO-020 p.238 |
| 2 | PF | Speed | select per strategy: standard M 0.78/300 kt (inside the windmill relight envelope); obstacle strategy green dot (drift down) | | FCTM AO-020 p.238-240 |
| 3 | PF | Heading | if appropriate, away from the airway, preferably towards an alternate | | FCTM AO-020 p.238 |
| 4 | PF | Altitude | set the engine-inoperative altitude (REC MAX EO on PROG, or the drift-down ceiling on PERF CRZ) and pull OPEN DES | | FCTM AO-020 p.238-240 |
| 5 | PF | "ECAM ACTION" | require the ECAM actions; do not hurry them | | FCTM AO-020 p.238-239 |
| 6 | PF | V/S | if below 500 ft/min, select V/S −500 and A/THR on (near the level-off altitude) | | FCTM AO-020 p.239 |

## Open questions

- Approach speed and VAPP increments for a normal one-engine-inoperative landing are not printed on these pages (the ENG SHUT DOWN APPR SPD lines apply only to reverser or buffet cases).
- The FCOM gives no actors for these procedures; `PF†` follows the PF duties of PRO-ABN-01 p.37.
- PRO-ABN-10 p.44-46 (immediate VMC landing) are figures with no text layer.
