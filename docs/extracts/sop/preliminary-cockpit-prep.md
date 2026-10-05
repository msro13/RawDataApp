---
topic: sop/preliminary-cockpit-prep
sources:
  - doc: fcom
    section: PRO-NOR-SOP-04
    pages: 446-451
    revision: "11 DEC 13 (page footer; item idents 05 AUG 10 to 15 JAN 13)"
status: draft
---

# Preliminary cockpit preparation (FCOM PRO-NOR-SOP-04)

Notes:
- Performed by the PNF (printed in the general paragraph; PNF = PM in the session, i.e. the Captain). Every row below is the PNF's; Actor is "PNF" for that reason (the sections give no actor per line).
- Purpose: all required checks are done before electrical power is applied, to avoid inadvertent operation of systems and danger to aircraft and personnel. It includes APU starting and the establishment of electrical and pneumatic power. (PRO-NOR-SOP-04 p.446)
- "*" = items marked by asterisks are the only steps to be completed during a transit stop. Kept as printed in the item name. (PRO-NOR-SOP-04 p.446)
- FCOM section order: safety exterior inspection (SOP-03), this section (the items under "BEFORE WALK-AROUND" are done before the exterior walk-around), exterior inspection (SOP-05), cockpit preparation (SOP-06).
- Branch bullets: the three round bullets under "not supplied for 6 h or more" (below 25.5 V / after 20 min / above 25.5 V) are siblings (p.447 image). "If the AVAIL light is on" is a top-level bullet of the ELEC block.

## Flow

### AIRCRAFT POWER UP: ENG

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | PNF | ENG MASTER 1 and 2 sw | OFF | | PRO-NOR-SOP-04 p.446 |
| 2 | PNF | MODE selector | NORM | | PRO-NOR-SOP-04 p.446 |

### AIRCRAFT POWER UP: L/G

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 3 | PNF | L/G lever | CHECK DOWN position | | PRO-NOR-SOP-04 p.446 |

### AIRCRAFT POWER UP: WIPERS

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 4 | PNF | CAPT WIPER selector and F/O WIPER selector | OFF | | PRO-NOR-SOP-04 p.446 |

### AIRCRAFT POWER UP: ELEC

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 5 | PNF | BAT 1 pb and BAT 2 pb | CHECK OFF | if the aircraft has not been electrically supplied for 6 h or more | PRO-NOR-SOP-04 p.446 |
| 6 | PNF | BAT 1 and 2 VOLTAGE | CHECK ABOVE 25.5 V (above 25.5 V ensures a charge above 50 %) | same condition | PRO-NOR-SOP-04 p.446 |
| 7 | PNF | BAT 1 pb and BAT 2 pb | AUTO | if battery voltage is below 25.5 V: a charging cycle of about 20 min is required | PRO-NOR-SOP-04 p.446 |
| 8 | PNF | EXT PWR pb | ON | charging cycle | PRO-NOR-SOP-04 p.447 |
| 9 | PNF | ELEC SD page | check the battery contactor is closed and the batteries are charging | charging cycle | PRO-NOR-SOP-04 p.447 |
| 10 | PNF | BAT 1 + 2 pb | OFF | after 20 min | PRO-NOR-SOP-04 p.447 |
| 11 | PNF | BAT 1 and 2 VOLTAGE | CHECK ABOVE 25.5 V | after 20 min | PRO-NOR-SOP-04 p.447 |
| 12 | PNF | BAT 1 pb and BAT 2 pb | AUTO | if battery voltage is above 25.5 V | PRO-NOR-SOP-04 p.447 |
| 13 | PNF | APU start on batteries only | start the APU within 30 min after BAT selection to AUTO (35 min after: battery charge less than 25 % of maximum capacity) | if the APU is started on batteries only | PRO-NOR-SOP-04 p.447 |
| 14 | PNF | BAT 1 pb and BAT 2 pb | AUTO | if the aircraft has been electrically supplied during the last 6 h | PRO-NOR-SOP-04 p.447 |
| 15 | PNF | EXT PWR pb | ON | if the AVAIL light is on | PRO-NOR-SOP-04 p.447 |

### AIRCRAFT POWER UP: HYD

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 16 | PNF | WARNING | do not pressurize hydraulic systems without clearance from ground crew | | PRO-NOR-SOP-04 p.447 |

### APU FIRE TEST / APU START: APU FIRE

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 17 | PNF | APU FIRE pb-sw | IN and GUARDED | | PRO-NOR-SOP-04 p.447 |
| 18 | PNF | AGENT lights | OUT | | PRO-NOR-SOP-04 p.447 |
| 19 | PNF | APU FIRE TEST pb | PRESS | if the APU is already running, ensure this check has already been completed; if not, perform it | PRO-NOR-SOP-04 p.447 |
| 20 | PNF | Check: ECAM | APU FIRE warning on ECAM + CRC + MASTER WARN light (if AC Power available) | after APU FIRE TEST pb pressed | PRO-NOR-SOP-04 p.447 |
| 21 | PNF | Check: APU FIRE pb-sw | lighted red | | PRO-NOR-SOP-04 p.447 |
| 22 | PNF | Check: SQUIB and DISCH lights | on | | PRO-NOR-SOP-04 p.447 |

### APU FIRE TEST / APU START: APU START

For more information on the APU start the FCOM refers to "APU Controls and indicators/Overhead panel" (not read).

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 23 | PNF | APU MASTER SW pb-sw | ON | if EXT PWR pb ON light is on | PRO-NOR-SOP-04 p.448 |
| 24 | PNF | APU START pb-sw | ON | | PRO-NOR-SOP-04 p.448 |
| 25 | PNF | EXT PWR pb | AS RQRD (keep the external power units ON to reduce the APU load, particularly in hot weather) | | PRO-NOR-SOP-04 p.448 |
| 26 | PNF | APU MASTER SW pb-sw | ON | if EXT PWR pb ON light is out | PRO-NOR-SOP-04 p.448 |
| 27 | PNF | APU START pb-sw | ON | | PRO-NOR-SOP-04 p.448 |

### COCKPIT LIGHTS

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 28 | PNF | * COCKPIT LIGHTS | AS RQRD | | PRO-NOR-SOP-04 p.448 |

### BEFORE WALK-AROUND: F/CTL

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 29 | PNF | FLAPS | CHECK POSITION (the upper ECAM display FLAPS position agrees with the handle position) | | PRO-NOR-SOP-04 p.448 |
| 30 | PNF | * SPEEDBRAKE lever | CHECK RETRACTED and DISARMED | | PRO-NOR-SOP-04 p.448 |
| 31 | PNF | WARNING | if flight control surface positions do not agree with the control handle positions, check with the maintenance crew before applying hydraulic power | if positions disagree | PRO-NOR-SOP-04 p.448 |

### BEFORE WALK-AROUND: * PARKING BRAKE

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 32 | PNF | * PRK BRK handle | ON | | PRO-NOR-SOP-04 p.449 |
| 33 | PNF | * BRAKE and ACCU PRESS indicator | CHECK: normal indications; the ACCU PRESS indication must be in the green band | | PRO-NOR-SOP-04 p.449 |
| 34 | PNF | Brake accumulator | if required use the electric pump on the yellow hydraulic system to recharge it | if ACCU PRESS is not in the green band | PRO-NOR-SOP-04 p.449 |
| 35 | PNF | WARNING | yellow and green hydraulic systems are pressurized from the yellow electric pump: get ground crew clearance before using it | before using the electric pump | PRO-NOR-SOP-04 p.449 |

### BEFORE WALK-AROUND: PROBE/WINDOW HEAT

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 36 | PNF | PROBE/WINDOW HEAT pb | CHECK AUTO | | PRO-NOR-SOP-04 p.449 |

### BEFORE WALK-AROUND: AIR COND

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 37 | PNF | APU BLEED pb-sw | ON | do not use APU BLEED if ground personnel confirms a ground air unit is connected; also check the BLEED SD page for an HP ground air unit (pressure in the bleed system) | PRO-NOR-SOP-04 p.449 |
| 38 | PNF | ALL WHITE LIGHTS | OFF | | PRO-NOR-SOP-04 p.449 |
| 39 | PNF | X BLEED selector | AUTO | | PRO-NOR-SOP-04 p.449 |
| 40 | PNF | Zone temperature selectors | AS RQRD (full range temperature 24 ± 6 °C (75 ± 11 °F)) | | PRO-NOR-SOP-04 p.449 |

### BEFORE WALK-AROUND: CARGO HEAT

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 41 | PNF | TEMPERATURE selector | AS RQRD | | PRO-NOR-SOP-04 p.449 |

### BEFORE WALK-AROUND: ELEC

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 42 | PNF | ELEC | scan and check that there are no amber lights, except GEN FAULT lights | | PRO-NOR-SOP-04 p.449 |

### BEFORE WALK-AROUND: VENT

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 43 | PNF | VENT | check all lights off | | PRO-NOR-SOP-04 p.449 |

### BEFORE WALK-AROUND: * ECAM

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 44 | PNF | * RCL key | PRESS 3 s (recalls all the warnings the flight crew cleared or cancelled during the last flight) | | PRO-NOR-SOP-04 p.450 |
| 45 | PNF | * Check MEL | if required | | PRO-NOR-SOP-04 p.450 |
| 46 | PNF | DOOR SD page: * OXY | CHECK PRESSURE | | PRO-NOR-SOP-04 p.450 |
| 47 | PNF | MIN FLT CREW OXY CHART | CHECK PRESSURE (verify the pressure is sufficient for the scheduled flight, refer to LIM-35 Cockpit Fixed Oxygen System) | if the OXY pressure is half boxed in amber | PRO-NOR-SOP-04 p.450 |
| 48 | PNF | HYD SD page: * RESERVOIR FLUID LEVEL | CHECK WITH NORMAL RANGE | | PRO-NOR-SOP-04 p.450 |
| 49 | PNF | ENG SD page: * ENG OIL QUANTITY | CHECK NORMAL (at or above 9.5 qt + estimated consumption; average estimated consumption ~ 0.5 qt/h) | | PRO-NOR-SOP-04 p.450 |

### BEFORE WALK-AROUND: * OPERATIONS ENGINEERING BULLETINS (OEB)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 50 | PNF | * OEB in QRH | CHECK (go to the OEB section of the QRH and review all OEBs, particularly red OEBs, applicable to the aircraft) | | PRO-NOR-SOP-04 p.450 |
| 51 | PNF | OEB (note) | remind the incoming flight crew of the applicable OEBs during the briefing done when transferring the duties | if there is a transfer of duties during this flight | PRO-NOR-SOP-04 p.450 |

### BEFORE WALK-AROUND: EMERGENCY EQUIPMENT

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 52 | PNF | EMER EQPT | CHECK: life jackets stowed; axe stowed; smoke hoods or portable oxygen equipment and full face masks stowed and serviceable; portable fire extinguisher lockwired and pressure in the green area; smoke goggles stowed (smoke hoods); oxygen masks stowed; flashlights stowed; escape ropes stowed | | PRO-NOR-SOP-04 p.450-451 |

### BEFORE WALK-AROUND: RAIN REPELLENT

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 53 | PNF | RAIN RPLNT indicators | CHECK PRESSURE and QUANTITY | | PRO-NOR-SOP-04 p.451 |
| 54 | PNF | CAUTION | never use rain repellent to wash the windshield and never use it on a dry windshield | | PRO-NOR-SOP-04 p.451 |

### BEFORE WALK-AROUND: REAR AND OVERHEAD CIRCUIT BREAKERS PANELS

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 55 | PNF | REAR and OVERHEAD CIRCUIT BREAKERS panels | CHECK (all circuit breakers set; reset as necessary) | | PRO-NOR-SOP-04 p.451 |

### BEFORE WALK-AROUND: GEARS PINS AND COVERS

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 56 | PNF | * GEARS PINS and COVERS | CHECK (three are on board and stowed) | | PRO-NOR-SOP-04 p.451 |

## Limits and criteria

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Time without electrical supply | 6 h or more: battery check required; supplied during the last 6 h: BAT to AUTO directly | aircraft power up | PRO-NOR-SOP-04 p.446-447 |
| Battery voltage | above 25.5 V (ensures a charge above 50 %); below 25.5 V: charging cycle of about 20 min | BAT check | PRO-NOR-SOP-04 p.446-447 |
| APU start on batteries only | within 30 min after BAT AUTO (35 min: charge below 25 % of maximum capacity) | APU start | PRO-NOR-SOP-04 p.447 |
| RCL key | pressed for 3 s | ECAM | PRO-NOR-SOP-04 p.450 |
| ENG oil quantity | at or above 9.5 qt + estimated consumption (average ~ 0.5 qt/h) | ENG SD page | PRO-NOR-SOP-04 p.450 |
| Zone temperature, full range | 24 ± 6 °C (75 ± 11 °F) | AIR COND | PRO-NOR-SOP-04 p.449 |
| Gear pins and covers on board | three | gear pins and covers check | PRO-NOR-SOP-04 p.451 |

## Open questions

- The text layer leaves blank gaps (probably small applicability symbols) after "Smoke hoods", "full face masks" and "(smoke hoods)" in the EMER EQPT list (p.450-451); which items apply to a given aircraft is not shown. Those pages were not rendered.
- Actor is "PNF" for every row because the general paragraph assigns the whole procedure to the PNF; no row prints its own actor.
- The sequence between the ECAM RCL key (row 44) and the "ELEC / VENT" scans is the printed order; the FCOM does not say whether the APU start (rows 23 to 27) has to be complete before the BEFORE WALK-AROUND items begin.
- Row 5 to 15: which ELEC branch applies to the session (cold and dark, more than 6 h unpowered, or not) is a plan decision; the FCOM covers both.
