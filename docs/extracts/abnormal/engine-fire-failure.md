---
topic: abnormal/engine-fire-failure
sources:
  - doc: fcom
    section: PRO-ABN-26 B/C (ENG 1(2) FIRE in flight; ENG 1(2) FIRE on ground)
    pages: 131-132
    revision: "11 DEC 13 (idents 05 MAR 13, 04 MAY 12)"
  - doc: fcom
    section: PRO-ABN-70 J (ENG 1(2) FAIL), AF (ENG 1(2) SHUT DOWN), AQ (ENG RELIGHT in flight), ENG TAILPIPE FIRE
    pages: 334-335, 346-349, 377-379
    revision: "11 DEC 13"
  - doc: fcom
    section: PRO-ABN-80 H (EMERGENCY EVACUATION)
    pages: 400
    revision: "11 DEC 13 (ident 14 NOV 11)"
  - doc: qrh
    section: 70.03A-B ENG RELIGHT (in flight) and envelope; C2 EMERGENCY EVACUATION (inside back cover)
    pages: 92-93, 241
    revision: "11 DEC 13; 15 FEB 13"
  - doc: fctm
    section: OP-040 (ECAM handling); AO-020 (emergency evacuation); AO-070-A (all engine flameout, relight)
    pages: 69-71, 230-233, 281
    revision: "06 MAR 14"
status: draft
---

# Engine fire, engine failure, shutdown and relight (in flight), emergency evacuation

Extracted in the main session from the split text and a render of QRH p.93 (relight envelope). The ENG FIRE and ENG FAIL procedures are ECAM procedures: the QRH holds no paper version of them in this edition (grep), only ENG RELIGHT and EMERGENCY EVACUATION. Actors: the FCOM prints none; the FCTM task sharing applies (PF flies and orders, PNF performs the ECAM actions on command, guarded switches cross-checked). The ECAM callouts are in `callouts/standard-callouts.md`.

## ENG 1(2) FIRE (in flight)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | - | LAND ASAP | (red, first line) | | PRO-ABN-26 p.131 |
| 2 | PF† | THR LEVER (AFFECTED) | IDLE (the PNF never touches the thrust levers) | | PRO-ABN-26 p.131; FCTM OP-040 p.69 |
| 3 | PNF | ENG MASTER (AFFECTED) | OFF, after cross-check with the PF; LP and HP valves close | | PRO-ABN-26 p.131; FCTM OP-040 p.69 |
| 4 | PNF | ENG FIRE P/B (AFFECTED) | PUSH, after cross-check; aural warning stops; pb stays lit while fire is detected; FADEC no longer supplied, so "THR LEVER … IDLE" reappears | | PRO-ABN-26 p.131 |
| 5 | PNF | AGENT 1 AFTER 10 S | DISCH (10 s lets N1 decrease and reduces nacelle ventilation; automatic countdown on the ECAM) | | PRO-ABN-26 p.131 |
| 6 | PF† | ATC | NOTIFY: nature of the emergency, intentions | | PRO-ABN-26 p.131 |
| 7 | PNF | AGENT 2 | DISCH | IF FIRE AFTER 30 S (fire warning 30 s after agent 1) | PRO-ABN-26 p.131 |
| 8 | - | Associated procedure | ENG 1(2) SHUT DOWN; do not attempt to restart the engine | | PRO-ABN-26 p.131 |

## ENG 1(2) FIRE (on ground)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | CAPT† | THR LEVERS | IDLE; full reverse may be used to stop | | PRO-ABN-26 p.132 |
| 2 | CAPT† | PARKING BRK | ON | when the aircraft is stopped | PRO-ABN-26 p.132 |
| 3 | - | ATC (VHF 1) | NOTIFY (only VHF 1 on batteries) | | PRO-ABN-26 p.132 |
| 4 | - | CABIN CREW (PA) | ALERT | | PRO-ABN-26 p.132 |
| 5 | - | ENG MASTER (AFFECTED) | OFF | | PRO-ABN-26 p.132 |
| 6 | - | ENG FIRE P/B (AFFECTED) | PUSH | | PRO-ABN-26 p.132 |
| 7 | - | AGENT 1+2 | DISCH | | PRO-ABN-26 p.132 |
| 8 | - | EMER EVAC PROC | APPLY | | PRO-ABN-26 p.132 |

`CAPT†`: after an RTO the Captain has control ("STOP"); on ground the guarded switches need no cross-check (FCTM OP-040 p.69; AO-020 p.230).

## ENG 1(2) FAIL

Recognition: flame-out shows a rapid decrease of EGT, N2 and FF, then N1. Damage may come with loud noise, more vibration or buffeting, repeated or uncontrollable stalls, hydraulic fluid loss, or no N2 indication. (PRO-ABN-70 p.334)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | - | LAND ASAP | (amber) | | PRO-ABN-70 p.334 |
| 2 | - | THR LEVER (AFFECTED) · ENG MASTER (AFFECTED) | IDLE · OFF; IF DAMAGE: ENG FIRE P/B PUSH, AGENT 1 DISCH; IF NO DAMAGE: if conditions permit do not restart (keeps FADEC data), ENG RELIGHT CONSIDER | before take-off or after landing | PRO-ABN-70 p.334 |
| 3 | PNF | ENG MODE SEL | IGN (confirms the FADEC's immediate relight attempt) | in flight | PRO-ABN-70 p.334 |
| 4 | PF† | THR LEVER (AFFECTED) | IDLE | in flight | PRO-ABN-70 p.334 |
| 5 | PNF | ENG MASTER (AFFECTED) | OFF, after cross-check | IF NO ENG RELIGHT AFTER 30 S | PRO-ABN-70 p.335 |
| 6 | PNF | ENG FIRE P/B (AFFECTED) | PUSH | IF DAMAGE | PRO-ABN-70 p.335 |
| 7 | PNF | AGENT 1 (AFTER 10 SECONDS IN FLIGHT) | DISCH | IF DAMAGE | PRO-ABN-70 p.335 |
| 8 | - | Associated procedure | ENG 1(2) SHUT DOWN, if damage or relight unsuccessful; persistent high vibration: reduce speed, descend to a safe altitude | | PRO-ABN-70 p.335 |
| 9 | - | ENG (AFFECTED) RELIGHT | CONSIDER (ENG RELIGHT in flight procedure) | IF NO DAMAGE | PRO-ABN-70 p.335 |

Secured engine, for delaying the acceleration after take-off: ENG MASTER OFF (no damage), AGENT 1 DISCH (damage), fire extinguished or AGENT 2 DISCH (fire). (FCTM AO-020 p.235)

## ENG 1(2) SHUT DOWN

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | - | LAND ASAP | (amber) | | PRO-ABN-70 p.346 |
| 2 | - | PACK (AFFECTED SIDE) | OFF (Pack 1 in Elec Emer Config) | wing anti-ice ON | PRO-ABN-70 p.346 |
| 3 | - | X BLEED | OPEN (if ENG FIRE pb not pushed) | wing anti-ice ON | PRO-ABN-70 p.346 |
| 4 | - | ENG MODE SEL | IGN (protects the remaining engine) | | PRO-ABN-70 p.346 |
| 5 | - | IMBALANCE | MONITOR | IF NO FUEL LEAK | PRO-ABN-70 p.346 |
| 6 | - | TCAS MODE SEL | TA | | PRO-ABN-70 p.346 |
| 7 | - | X BLEED · WING ANTI ICE | SHUT · OFF; AVOID ICING CONDITIONS | ENG FIRE pb pushed | PRO-ABN-70 p.346 |
| 8 | - | STATUS | MIN SPD VLS + 10 / G DOT if severe ice accretion; MANEUVER WITH CARE; LDG DIST PROC APPLY; IF PERF PERMITS X BLEED OPEN (single-engine gross ceiling −1 200 ft); IF NO DAMAGE CONSIDER RELIGHT; CAT 3 SINGLE ONLY; ONE PACK ONLY IF WAI ON | | PRO-ABN-70 p.348-349 |
| 9 | - | INOP SYS | CAT 3 DUAL; ENG BLEED; PACK; MAIN GALLEY; GEN; G ENG 1 PUMP or Y ENG 2 PUMP; WING A. ICE and AFT CRG HEAT if the FIRE pb was pushed | | PRO-ABN-70 p.348 |

Reverser cases (doors not stowed, buffet) carry their own landing flap and approach speed lines (PRO-ABN-70 p.348-349); they are outside this extract. Note: with full asymmetric power the aircraft may be control-limited before the protections: reduce speed below VLS with care and respect the minimum control speed (PRO-ABN-70 p.347).

## ENG RELIGHT (in flight)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | - | MAX ALTITUDE | see the envelope | | PRO-ABN-70 p.377; QRH p.92 |
| 2 | - | ENG MASTER (affected) | OFF | | PRO-ABN-70 p.377 |
| 3 | PF† | THR LEVER (affected) | Check IDLE (QRH: IDLE) | | PRO-ABN-70 p.377; QRH p.92 |
| 4 | - | ENG MODE SEL | IGN | | PRO-ABN-70 p.377 |
| 5 | - | X BLEED | OPEN (outside the windmill envelope the FADEC opens the starter valve) | | PRO-ABN-70 p.377 |
| 6 | - | WING A. ICE (for starter assist) | OFF | | PRO-ABN-70 p.377 |
| 7 | - | ENG MASTER (affected) | ON; unlike an autostart on ground, the crew must act on an abnormal start; light-up within 30 s of fuel flow increase; monitor N2; if unsure, advance the thrust lever and check response | | PRO-ABN-70 p.377 |
| 8 | - | ENG PARAMETERS (N2, EGT) | CHECK | | PRO-ABN-70 p.377 |
| 9 | - | ENG MODE SEL · TCAS MODE SEL · affected SYS | NORM · check TA/RA · RESTORE (X BLEED to AUTO) | idle reached (AVAIL pulses green) | PRO-ABN-70 p.377 |
| 10 | - | ENG MASTER (affected) | OFF; wait 30 s before a new attempt (drain) | no relight | PRO-ABN-70 p.377 |

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Envelope ceiling | FL 250 | | QRH p.93 |
| Starter-assisted relight | about 125 kt up to the windmill line (about 280 kt at FL 110), up to FL 200; above FL 200 a narrower band up to FL 250; N2 ≤ 15 % above FL 200 (engine bleed), N2 ≤ 12 % below FL 200 (APU or engine bleed) | values read from the chart | QRH p.93 |
| Windmill quick relight (< 30 s) | about 190 kt up to the windmill line, below FL 200 | read from the chart | QRH p.93 |
| Stabilised windmill relight | from the windmill line (about 260-300 kt depending on level) to 350 kt | read from the chart | QRH p.93 |
| Standard cruise strategy speed | M 0.78/300 kt (stays inside the windmill relight envelope) | engine failure in cruise | FCTM AO-020 p.239 |

## EMERGENCY EVACUATION

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | CAPT | AIRCRAFT/PARKING BRK | STOP/ON | | PRO-ABN-80 p.400; QRH p.241 |
| 2 | F/O (after RTO) | ATC (VHF 1) | NOTIFY (only VHF 1 on batteries) | | PRO-ABN-80 p.400; FCTM AO-020 p.232 |
| 3 | CAPT | CABIN CREW (PA) | ALERT: short announcement that an evacuation may be required | | PRO-ABN-80 p.400 |
| 4 | - | ΔP (only if MAN CAB PR has been used) | CHECK ZERO; not zero: MODE MAN, V/S CTL FULL UP | not applicable after an RTO | PRO-ABN-80 p.400; FCTM AO-020 p.232 |
| 5 | F/O | ENG MASTER (ALL) | OFF (no Captain confirmation needed) | | PRO-ABN-80 p.400; FCTM AO-020 p.233 |
| 6 | F/O | FIRE pushbuttons (ALL: ENG and APU) | PUSH (no confirmation needed) | | PRO-ABN-80 p.400; FCTM AO-020 p.233 |
| 7 | - | AGENTS (ENG and APU) | AS RQRD (engine agent 2 not available; required if ENG FIRE or APU FIRE shows) | | PRO-ABN-80 p.400 |
| 8 | CAPT | EVACUATION | INITIATE: notify the cabin crew, press EVAC COMMAND, advise ATC, preferably in this order | evacuation required | PRO-ABN-80 p.400; FCTM AO-020 p.232 |
| 9 | CAPT | CABIN CREW and PASSENGERS (PA) | NOTIFY | evacuation not required | PRO-ABN-80 p.400 |

## Open questions

- No actors are printed in the ECAM procedures; the PF/PNF split is taken from FCTM OP-040 p.69 and PRO-ABN-01 p.37.
- The relight envelope values are read from a chart image, approximate.
- No paper ENG FIRE or ENG FAIL procedure exists in this QRH edition (search found none).
