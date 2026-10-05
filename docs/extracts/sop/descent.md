---
topic: sop/descent
sources:
  - doc: fcom
    section: PRO-NOR-SOP-17
    pages: 522-527
    revision: "11 DEC 13 (page footer; DU idents 13 AUG 10 to 08 AUG 13; one TDU 07 APR 11; For A/C 18-CMHE, applicable to ALL)"
  - doc: fcom
    section: PRO-NOR-SRP-01-60
    pages: 662-667
    revision: "15 FEB 13 (page footer; DU idents 14 FEB 11 and 22 MAY 12; read only for the item that PRO-NOR-SOP-17 p.522 refers to)"
status: draft
---

Actor column: the FCOM prints PF and PNF only inside the two MCDU item names; every other line has no actor (`-`). PNF is printed here where other sections say PM. p.527 is "Intentionally left blank". On p.524 the RADAR knob item appears twice, as the original DU (18 MAR 11) and as a TDU (07 APR 11) with the gain rule and notes; the TDU version is used. Rows 4 to 6 and 13 to 21 come from PRO-NOR-SRP-01-60 (the "Descent Monitoring - DES Mode Engaged" reference of the DESCENT MONITOR row, plus the descent initiation procedure on the same page) and carry that Ref. No page images were viewed.

## Flow

### DESCENT INITIATION

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | - | DESCENT | INITIATE: normal method is to select DES mode at the FMGS calculated top of descent (T/D) | at T/D | PRO-NOR-SOP-17 p.522 |
| 2 | - | DES mode | use DES mode, which guides the aircraft down at a lower vertical speed to converge on the required path (the pilot may use a V/S of -1 000 ft/min) | if ATC requires an early descent | PRO-NOR-SOP-17 p.522 |
| 3 | - | DES mode | beyond T/D a DECELERATE message appears on the PFD and MCDU: start reducing speed towards green dot speed (with ATC permission); when cleared to descend select DES mode with managed speed active | if ATC delays the descent | PRO-NOR-SOP-17 p.522 |
| 4 | - | FCU altitude target | SELECT | at T/D | PRO-NOR-SRP-01-60 p.662 |
| 5 | - | ALT selector knob | PUSH: DES mode engages | at T/D | PRO-NOR-SRP-01-60 p.662 |
| 6 | - | FMA annunciators | CHECK | after DES engages | PRO-NOR-SRP-01-60 p.662 |

### DESCENT MONITORING

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 7 | PF | MCDU | PROG/PERF DES: PROG page for VDEV or RQD DIST TO LAND/DIRECT DIST TO DEST; PERF DES for predictions down to any inserted altitude in DES/OP DES modes and EXP mode | descent | PRO-NOR-SOP-17 p.522 |
| 8 | PNF | MCDU | F-PLN | descent | PRO-NOR-SOP-17 p.522 |
| 9 | - | DESCENT | MONITOR (Refer to PRO-NOR-SRP-01-60 Descent Monitoring - DES Mode Engaged; rows 13 to 21) | descent | PRO-NOR-SOP-17 p.522 |
| 10 | - | NAV mode | use DES mode: the aircraft descends along the descent flight path, VDEV is on the PFD and PROG page, all F-PLN constraints are taken into account | flying in NAV mode | PRO-NOR-SOP-17 p.523 |
| 11 | - | HDG or TRK mode | DES mode is not available (out of the lateral F-PLN). The NDs show a level-off symbol along the flight path (position from the current AP/FD and A/THR modes) to monitor the descent; MCDU predictions assume a return to the lateral F-PLN and descent path | flying in HDG or TRK mode | PRO-NOR-SOP-17 p.523 |
| 12 | - | FPA | may be selected from time to time to check remaining distance is approximately altitude change divided by FPA: FPA (°) = ΔFL/DIST (NM) | stabilized descent | PRO-NOR-SOP-17 p.523 |
| 13 | - | FCU altitude | SET the ATC-cleared altitude, considering the safe altitude. If the lowest safe altitude is higher, check with ATC that this constraint applies; if confirmed set the FCU to the safe altitude until it is safe to go to the cleared altitude | DES mode engaged | PRO-NOR-SRP-01-60 p.662 |
| 14 | - | VDEV | MONITOR on the PFD and the PROG page | DES mode engaged | PRO-NOR-SRP-01-60 p.662 |
| 15 | - | speed change symbol (magenta ball) | MONITOR the speed change | when reached under managed speed | PRO-NOR-SRP-01-60 p.663 |
| 16 | - | FMA | MONITOR ALT*, ALT CST*, ALT, ALT CST | when reaching level symbols | PRO-NOR-SRP-01-60 p.663 |
| 17 | - | descent profile | on profile (within 50 ft, VDEV close to zero): MONITOR the predicted descent point after the next level-off; A/THR adjusts thrust, first FMA column may show "THR IDLE" or "SPEED" | aircraft on the descent profile | PRO-NOR-SRP-01-60 p.663 |
| 18 | - | descent profile | above profile (VDEV down on the PFD, positive on PROG): A/THR sets IDLE and the AP increases speed, at the upper limit of the managed speed range the aircraft diverges and holds that speed. SELECT a descent speed above the upper limit when possible; MONITOR the intercept symbol | aircraft above the profile | PRO-NOR-SRP-01-60 p.663-665 |
| 19 | - | MORE DRAG / ALT ERROR | when the intercept symbol reaches the next ALT CSTR waypoint "MORE DRAG" appears on the PFD (advisory: extend speedbrakes); if an altitude constraint is predicted to be missed by more than 250 ft the vertical revision page shows ALT ERROR at the waypoint | aircraft above the profile | PRO-NOR-SRP-01-60 p.665 |
| 20 | - | speed constraint | SELECT an appropriate speed; RESUME managed speed when back on the descent path | speed constraint predicted to be missed by more than 10 kt | PRO-NOR-SRP-01-60 p.665 |
| 21 | - | descent profile | below profile (VDEV up on the PFD, negative on PROG): the system keeps the target speed; MONITOR the intercept symbol and any levelling off at the next ALT CSTR. To increase the rate of descent on ATC requirement: SELECT OP DES mode, increase the target speed or extend the speedbrakes | aircraft below the profile | PRO-NOR-SRP-01-60 p.666-667 |

### DESCENT ADJUSTMENT

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 22 | - | rate of descent | to increase it: increase descent speed (selected speed) if comfort and ATC permit (economically better in time and fuel than the options below); maintain high speed as long as possible (SPD LIM may be suspended subject to ATC clearance); if high and fast, keep the high speed to the ALT* knob and decelerate rather than mix descent and deceleration; if below the profile use SPEED and the V/S knob mode to adjust | rate of descent has to be increased | PRO-NOR-SOP-17 p.523 |
| 23 | - | EXPEDITE DESCENT: EXPED pb (FCU) | push: descent target speed becomes M 0.8 or 340 kt, whichever is lower; FMA IDLE/EXP/DES - - -. Back to DES mode: push the FCU ALT knob. Back to SPEED/V/S modes: pull the FCU V/S knob. Monitor the FMA for proper engagement | high rate of descent required | PRO-NOR-SOP-17 p.523 |
| 24 | - | SPEED BRAKE lever | AS RQRD: with engine anti-ice selected in descent flight idle increases, so up to half speedbrakes may be needed in OPEN DES to keep the earlier rate of descent; full speedbrakes may be used if the rate must increase. In DES mode, on or below the path with ATC asking for more rate, do not use speedbrakes (A/THR may add thrust against the drag): use OPEN DES with speedbrakes | descent | PRO-NOR-SOP-17 p.524 |
| 25 | - | RADAR knob | AS APPROPRIATE: set the gain manually to +4 with MULTISCAN selector on AUTO below FL 200. Good or insignificant weather: tilt down until ground echoes show, to check the radar. Ambiguous or unexpected display: manual tilt, standard technique. Below FL 200 with low-level weather, low reflectivity or in front of suspected active cells: switch to Manual and tilt down until weather is detected or ground clutter appears on the upper display; manual gain may be raised (AUTO and Manual) to show lower reflectivity, which may also show ground clutter | below FL 200 for the gain rule | PRO-NOR-SOP-17 p.524 |
| 26 | - | BARO REF | SET: QNH (or QFE) on the EFIS control panel and on the standby altimeter; crosscheck BARO settings and altitude readings; in low OAT consider the altitude corrections of PER-OPD-GEN ALTITUDE TEMPERATURE CORRECTION | approaching the transition level and when cleared for an altitude | PRO-NOR-SOP-17 p.525 |
| 27 | - | TERR ON ND | AS RQRD: in mountainous areas consider displaying terrain on the ND; if radar is required consider radar on the PF side and TERR ON ND on the PNF side only; do not use TERR on ND if NAV ACCURACY is LOW | | PRO-NOR-SOP-17 p.525 |
| 28 | - | ECAM STATUS | CHECK: no status reminder on the upper ECAM display; if there is one check the aircraft STATUS. Check the ECAM status page before completing the approach checks, noting any degradation in landing capability or other effect on approach and landing | before the approach checks | PRO-NOR-SOP-17 p.525 |

### AT 10 000 FT

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 29 | - | LAND lights | ON (according to airline policy or regulatory recommendations) | at 10 000 ft | PRO-NOR-SOP-17 p.525 |
| 30 | - | SEAT BELTS | ON | at 10 000 ft | PRO-NOR-SOP-17 p.525 |
| 31 | - | EFIS option | CSTR: select CSTR on both sides | at 10 000 ft | PRO-NOR-SOP-17 p.525 |
| 32 | - | LS pushbutton | AS RQRD: select LS if an ILS or LOC approach is intended | at 10 000 ft | PRO-NOR-SOP-17 p.525 |
| 33 | - | RAD NAVAIDS | SELECTED/IDENTIFIED: appropriate radio NAVAIDS tuned and identified; for NDB approaches select the reference NAVAID manually | at 10 000 ft | PRO-NOR-SOP-17 p.525 |
| 34 | - | NAV ACCURACY | CHECK: no check needed with GPS PRIMARY available (GPS primary aircraft); otherwise crosscheck on the PROG page (BRG/DIST computed data) against the ND (VOR/DME raw data) | at 10 000 ft (placement: see Open questions) | PRO-NOR-SOP-17 p.526 |

## Limits and criteria

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Early descent V/S | -1 000 ft/min | ATC requires an early descent (DES mode) | PRO-NOR-SOP-17 p.522 |
| EXPEDITE DESCENT speed | M 0.8 or 340 kt, whichever is lower; FMA IDLE/EXP/DES - - - | EXPED pb pushed | PRO-NOR-SOP-17 p.523 |
| Speedbrakes with engine anti-ice | up to half speedbrakes to hold the earlier rate; full if the rate must increase | OPEN DES | PRO-NOR-SOP-17 p.524 |
| Speedbrake retraction time | approx. 25 s from full extension; SPD BRAKES amber on the ECAM memo until done | speedbrakes used above 315 kt/M .75 with AP engaged | PRO-NOR-SOP-17 p.524 |
| Speedbrake retraction before level-off | at least 2 000 ft before the selected altitude | ALT* mode, to avoid overshoot | PRO-NOR-SOP-17 p.524 |
| Radar gain | manual +4 | MULTISCAN AUTO and below FL 200 | PRO-NOR-SOP-17 p.524 |
| LAND lights, SEAT BELTS, CSTR | ON, ON, CSTR (both sides) | 10 000 ft | PRO-NOR-SOP-17 p.525 |
| On the descent profile | within 50 ft of it | DES mode | PRO-NOR-SRP-01-60 p.663 |
| Altitude constraint predicted missed | by more than 250 ft: ALT ERROR on the vertical revision page | DES mode, above profile | PRO-NOR-SRP-01-60 p.665 |
| Speed constraint predicted missed | by more than 10 kt: select an appropriate speed | DES mode, above profile | PRO-NOR-SRP-01-60 p.665 |
| Below-profile V/S held by the FMGS | -1 000 ft/min above both the descent speed limit altitude and destination elevation +5 000 ft; -500 ft/min below either | DES mode, below profile | PRO-NOR-SRP-01-60 p.666 |

## System behaviour

- WHEN the aircraft is beyond T/D and ATC has delayed the descent THEN a DECELERATE message appears on the PFD and MCDU. (PRO-NOR-SOP-17 p.522)
- WHEN the aircraft flies in HDG or TRK mode THEN DES mode is not available and the NDs show a level-off symbol. (PRO-NOR-SOP-17 p.523)
- WHEN the lateral mode changes from NAV to HDG/TRK THEN the vertical mode reverts to V/S at the value at the time of the change. (PRO-NOR-SOP-17 p.523)
- WHEN the EXPED pb is pushed THEN the descent target speed becomes M 0.8 or 340 kt (lower) and the FMA shows IDLE/EXP/DES - - -; WHEN the ALT knob is pushed THEN DES mode returns; WHEN the V/S knob is pulled THEN SPEED/V/S modes return. (PRO-NOR-SOP-17 p.523)
- WHEN engine anti-ice is selected in descent THEN flight idle is increased. (PRO-NOR-SOP-17 p.524)
- WHEN speedbrakes are used in DES mode on or below the path THEN A/THR may add thrust to compensate for the drag. (PRO-NOR-SOP-17 p.524)
- WHEN LS is selected for an ILS or LOC approach and the ILS signal is valid THEN the PFD shows the LOC and glide scales and the deviation symbol. (PRO-NOR-SOP-17 p.525)
- WHEN DES mode is engaged THEN NAV mode is engaged and all altitude and speed constraints are taken into account. (PRO-NOR-SRP-01-60 p.662)
- WHEN the aircraft is above the profile THEN VDEV is down on the PFD and positive on the PROG page; A/THR sets IDLE and the AP increases speed. WHEN below THEN VDEV is up on the PFD and negative on PROG and the system keeps the target speed. (PRO-NOR-SRP-01-60 p.663-666)

## Callouts

None printed in this section.

## Open questions

- Actors: only "PF MCDU" and "PNF MCDU" carry an actor; all other rows are unassigned (task sharing and callouts are in other sections, not read).
- NAV ACCURACY (p.526) is placed under AT 10 000 FT because p.526 starts without a new DU ident, so the item continues the p.525 DU; the page layout was not viewed.
- Inline icons (one private-use glyph in the text layer) follow "EXP mode", "EXPED pushbutton" and TERR ON ND; they are not interpreted.
- The FMA strings for DES mode engagement are not printed ("CHECK the FMA annunciators" only).
- Row 21: the sentence "If the rate of descent has to be increased (ATC requirement)" (p.667) is placed under the below-profile case by its indentation in the text layer; it may be a general DES-mode case.
- No transition altitude or level is printed here; BARO REF is triggered "approaching the transition level and when cleared for an altitude".
- LAND lights at 10 000 ft depend on airline policy or regulatory recommendations; the company OM, not available, would govern.
- PRO-NOR-SRP-01-60 was read only from p.662 to the start of "OP DES, V/S OR FPA MODE ENGAGED" on p.667; that heading and the remainder (p.667-673) are not extracted. The "(F/D)" printed on p.662 for top of descent is a symbol in the text layer.
