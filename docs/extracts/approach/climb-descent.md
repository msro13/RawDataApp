---
topic: approach/climb-descent
sources:
  - doc: fctm
    section: NO-060
    pages: 129-132
    revision: "09 OCT 12"
  - doc: fctm
    section: NO-080
    pages: 143-148
    revision: "11 SEP 13"
  - doc: fctm
    section: NO-090
    pages: 149-156
    revision: "06 MAR 14"
  - doc: fctm
    section: NO-100
    pages: 157-158
    revision: "09 OCT 12"
status: reviewed
---

# Climb, descent preparation, descent, holding (FCTM NO-060, NO-080, NO-090, NO-100)

Notes: the FCTM says PNF (= PM in the session) and is generic for A318/A319/A320/A321. Figures read as images: p.132 and p.156 (10 000 ft flow), p.145 (MCDU/chart cross-check), p.152-153 (speed range), p.146-147 (briefing table layout).

## Climb flow

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | PF | Vertical mode | managed CLB, recommended as long as the aircraft is cleared along the F-PLN | climb | NO-060 p.129 |
| 2 | PF | Selected vertical modes | OP CLB if ATC gives a radar vector or clears direct to a FL without climb constraints; V/S (low values, < 1 000 ft/min) for small altitude changes; EXPED only for maximum gradient | tactical | NO-060 p.129 |
| 3 | PF | V/S in use | watch the speed trend: V/S takes precedence over speed | V/S engaged | NO-060 p.129 |
| 4 | PF | Lateral mode | NAV while following the SID; HDG for ATC vectors until cleared to resume the SID or go direct; ensure waypoints are properly sequenced | | NO-060 p.131 |
| 5 | PF | Climb speed | managed (ECON, includes speed constraints); selected only when operationally required (ATC constraint, weather) | | NO-060 p.130-131 |
| 6 | PF | Selected speed options | before take-off: preselect on MCDU PERF CLB (sharp turn after take-off, high climb angle, ATC compliance); airborne: FCU. Max rate of climb: between ECON and green dot (rule of thumb: turbulence speed). Max gradient: green dot | | NO-060 p.130 |
| 7 | PF | ATC enquiries | "can you climb to FL": MCDU PROG MAX REC ALT / OPT ALT; "can you make FL by waypoint": MCDU PERF CLB predictions (assume CLB) and ND level arrow (assumes current AP mode); "10 nm before waypoint": use PD waypoint,-10 | | NO-060 p.131 |

## 10 000 ft flow

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | - | LAND LIGHTS | (state not printed) | climbing through 10 000 ft (inferred from the pattern name) | NO-060 p.132 |
| 2 | - | SEAT BELTS | (state not printed) | | NO-060 p.132 |
| 3 | PF / PNF | EFIS OPTION | PF selects CSTR for grid MORA; PNF selects ARPT | | NO-060 p.132 |
| 4 | - | ECAM MEMO | check | | NO-060 p.132 |
| 5 | - | NAVAIDS, SEC F-PLN, OPT/MAX ALT | check (MCDU) | | NO-060 p.132 |
| 6 | - | LAND LIGHTS | (state not printed) | descending through 10 000 ft (inferred from the pattern name) | NO-090 p.156 |
| 7 | - | SEAT BELTS | (state not printed) | | NO-090 p.156 |
| 8 | - | EFIS OPTION | CSTR on both EFIS sides | | NO-090 p.156 |
| 9 | - | LS P/B | (state not printed) | | NO-090 p.156 |
| 10 | - | RADIO NAV | check | | NO-090 p.156 |
| 11 | - | NAV ACCY | check | | NO-090 p.156 |

Flow order is the number order (figures: arrows 1 to 5 climb, 1 to 6 descent). The actor is not printed except for the climb EFIS option. (NO-060 p.132, NO-090 p.156)

## Descent preparation flow

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | crew | Landing information | obtain latest (weather, runway state, braking action) | at the latest 15 min before descent | NO-080 p.144 |
| 2 | crew | Landing performance | check VAPP and landing distance; assess in reported conditions (see triggers below) | same | NO-080 p.143-144 |
| 3 | PF | F-PLN lateral | landing runway, STAR, approach and go-around procedure; F-PLN to alternate | | NO-080 p.144 |
| 4 | PF | F-PLN vertical | altitude and speed constraints; compare vertical F-PLN on MCDU with the approach chart (altitudes, course, FPA / gradient, distances) | | NO-080 p.144-145 |
| 5 | PF | F-PLN, non-precision approach | identify where the final descent starts (check position, altitude, FPA); identify the MAP | | NO-080 p.144 |
| 6 | PF | RAD NAV | manually tune VOR/DME and/or NDB if required; check ident, frequency, course of destination airfield; do not force the navaid identifier (a late runway change would not auto-tune) | | NO-080 p.145 |
| 7 | PF | PROG | insert VOR/DME or landing runway threshold in the BRG/DIST field as required | | NO-080 p.145 |
| 8 | PF | PERF APPR | descent winds; destination QNH, temperature, wind (average ATC/ATIS wind, no gust values); minima (check OAT is within the limit for FINAL APP guidance); landing configuration (windshear anticipated or failure) | | NO-080 p.145 |
| 9 | PF | PERF GO AROUND | check thrust reduction and acceleration altitude | | NO-080 p.146 |
| 10 | PF | FUEL PRED | check estimated landing weight, EFOB, extra fuel | | NO-080 p.146 |
| 11 | PF | SEC F-PLN | cover contingencies (runway change, circling, diversion) | | NO-080 p.146 |
| 12 | PF | Approach briefing | to PNF: practical, concise, logical, at low workload; resolve misunderstandings (content below) | | NO-080 p.146 |

In-flight landing performance assessment triggers (NO-080 p.143): wet runway (smooth runway, hot and high, descending slope); contaminated runway (FAA: dispatch assumes wet, always reassess; EASA: reassess, especially descending slope); runway condition deteriorated since dispatch; degrading or rapidly changing conditions (find the worst acceptable conditions); decision to land with autoland and/or autobrake; runway change versus dispatch assumptions (unknown plan: assume longest runway, no wind); in-flight failure affecting landing performance; preparing alternative runways. If in doubt, request a better runway or divert.

## Approach briefing

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | PF | Briefing | inform the PNF of the intended course of action: practical, relevant to the expected weather, concise, logical; resolve any misunderstanding | at a time of low workload if possible | NO-080 p.146 |
| 2 | PF | General | aircraft type and technical status; NOTAM | briefing | NO-080 p.146 |
| 3 | PF | Weather | accessibility; runway in use | briefing | NO-080 p.146 |
| 4 | PF | Fuel | extra fuel (cross-check: FUEL PRED page) | briefing | NO-080 p.146 |
| 5 | PF | Descent | TOD (time, position) (cross-check: F-PLN page) | briefing | NO-080 p.146 |
| 6 | PF | Descent | MORA, STAR, MSA (cross-check: F-PLN page) | briefing | NO-080 p.146 |
| 7 | PF | Descent | altitude and speed constraints (no cross-check printed) | briefing | NO-080 p.146 |
| 8 | PF | Holding | entry in holding pattern; MHA and MAX speed | briefing, if a hold is expected | NO-080 p.146 |
| 9 | PF | Approach | approach type (cross-check: PERF APPR and ND) | briefing | NO-080 p.147 |
| 10 | PF | Approach | altitude and final descent point identification (cross-check: F-PLN) | briefing | NO-080 p.147 |
| 11 | PF | Approach | glide path (cross-check: PFD/FMA) | briefing | NO-080 p.147 |
| 12 | PF | Approach | minima (cross-check: PERF APPR) | briefing | NO-080 p.147 |
| 13 | PF | Approach | missed approach procedure (cross-check: F-PLN) | briefing | NO-080 p.147 |
| 14 | PF | Approach | alternate considerations (cross-check: F-PLN) | briefing | NO-080 p.147 |
| 15 | PF | Approach | management of degraded navigation | briefing | NO-080 p.147 |
| 16 | PF | Landing | runway data (length, surface smooth/grooved/porous, contaminant type and depth, braking action if available, expected wind); landing performance versus runway data; tail strike awareness; use of autobrake (mode, manual take over); use of reverses (IDLE, Max); expected taxi route | briefing | NO-080 p.147 |
| 17 | PF | Radio aids | (cross-check: RAD NAV) | briefing | NO-080 p.147 |

## Descent flow

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | PF | MCDU page | PROG (VDEV in NAV mode, BRG/DIST) or PERF DES (predictions to any inserted altitude in DES/OP DES) as required | | NO-090 p.149 |
| 2 | PNF | MCDU page | F-PLN | | NO-090 p.149 |
| 3 | PF | Terrain / radar | mountainous areas: TERR ON ND (any phase); if radar needed: radar display on PF side, TERR on PNF side only | | NO-090 p.149 |
| 4 | PF | Managed descent | set ATC cleared altitude on FCU, push ALT selector: DES engages on FMA; preferably push a few miles before the calculated TOD (controlled entry; high Mach or strong upper wind) | at / before TOD | NO-090 p.151 |
| 5 | PF | Delayed descent | "DECELERATE" message: reduce speed towards green dot; when cleared push for DES and push for managed speed | descent delayed | NO-090 p.151 |
| 6 | PF | Monitoring, DES | VDEV ("yoyo") on PFD or digital value on PROG, and ND level arrow | DES | NO-090 p.150 |
| 7 | PF | Monitoring, OP DES or V/S | Energy Circle (displayed in HDG or TRK) and ND level arrow; yoyo useful if XTK is small | selected descent | NO-090 p.150 |
| 8 | PF | Selected descent | set cleared altitude on FCU, pull ALT selector: OP DES engages; steepen with higher speed or speedbrake (caution at high altitude: VLS increases); shallow with V/S | tactical | NO-090 p.154 |
| 9 | PF | Speedbrakes | retract when the profile is regained | back on path | NO-090 p.153 |
| 10 | PF | DIR TO | removes constraints on deleted waypoints; use DIR TO with ABEAMS if intermediate waypoints matter | ATC direct | NO-090 p.155 |

## Holding flow

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | crew | Anticipated hold | stay at cruise level and reduce to green dot with ATC clearance | holding expected | NO-100 p.157 |
| 2 | crew | Hold entry | NAV engaged + managed speed: automatic reduction to Maximum Endurance speed (about green dot); if above ICAO/state max holding speed: flap 1 below 20 000 ft, fly S speed | entering the pattern | NO-100 p.157 |
| 3 | crew | In the hold | VDEV shows deviation to the altitude at the exit fix on profile; DES guides at -1 000 ft/min to cleared altitude or constraint; LAST EXIT UTC/FUEL on MCDU HOLD page | in the pattern | NO-100 p.157-158 |
| 4 | crew | Exit | IMM EXIT (back to the fix, exit, resume navigation); or HDG / DIR TO if radar vectors | | NO-100 p.158 |
| 5 | crew | Pattern | can be inserted at any F-PLN point or be part of the STAR; crew can modify it | | NO-100 p.157 |

## Limits

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Default speed limit | 250 kt up to 10 000 ft | managed climb | NO-060 p.130 |
| Low V/S for small changes | < 1 000 ft/min | climb | NO-060 p.129 |
| EXPED | target speed = green dot; avoid above FL 250 | climb | NO-060 p.129 |
| Managed descent profile | about 2.5 ° from high altitude | DES | NO-090 p.150 |
| TOD computation | backwards from 1 000 ft on final at VAPP; managed speed; idle segment to first constraint, then geometric | FMGS | NO-090 p.149 |
| DES early descent | 1 000 ft/min until the computed profile is regained | ATC early descent | NO-090 p.151 |
| DES speed range | 20 kt around the managed target speed | DES + managed speed | NO-090 p.151 |
| DES in hold | -1 000 ft/min | in the pattern | NO-100 p.157 |
| Hold fuel rule | Mach 0.05 less for 1 h = 4 min of hold | cruise | NO-100 p.157 |
| Latest landing information | 15 min before descent | descent preparation | NO-080 p.144 |
| Wind entry | average ATC/ATIS wind; no gust (enter the lower value of a gust range) | PERF APPR | NO-080 p.145 |
| LAST EXIT assumptions | landing weight at destination; FL 220 if ALTN < 200 nm else FL 310 at max range speed; constant wind and delta ISA; airway distance (company route) else direct | HOLD page | NO-100 p.157-158 |

## System behaviour

- WHEN climbing with levers in the CL detent THEN A/THR is active in thrust mode and the FADECs manage thrust up to a maximum depending on ambient conditions. (NO-060 p.129)
- WHEN a high V/S is selected that the aircraft cannot hold with target speed at Max Climb thrust THEN AP/FD follows V/S, A/THR commands up to Max Climb thrust, speed decays to VLS, then the AP pitches down to fly a V/S that maintains VLS, with a triple click. (NO-060 p.129)
- WHEN any vertical mode other than CLB is engaged THEN MCDU altitude constraints are disregarded (observed only with CLB on the FMA), e.g. V/S selected below a constraint with FCU altitude above it. (NO-060 p.129-130)
- WHEN HDG is selected in climb THEN CLB reverts to OP CLB and MCDU constraints are not observed unless set on the FCU. (NO-060 p.131)
- WHEN selected speed is used THEN F-PLN predictions assume it is kept until the next planned speed change (e.g. 250 kt / 10 000 ft). (NO-060 p.130)
- WHEN IAS is selected at low altitude THEN there is an automatic change to Mach at the crossover altitude. (NO-060 p.130)
- WHEN the descent is computed THEN the TOD shows as a white symbol on the ND track; the first segment is idle thrust plus a small amount ("THR DES" on the FMA) to absorb engine anti-ice or wind change. (NO-090 p.149-150)
- WHEN DES is used THEN it follows the pre-computed profile only while the lateral F-PLN is followed (NAV engaged); managed speed is ECON (as modified on PERF DES before DESCENT phase) or the constraint/limit. (NO-090 p.150)
- WHEN the descent is delayed THEN "DECELERATE" shows white on the PFD and amber on the MCDU. (NO-090 p.151)
- WHEN high on path in DES with managed speed THEN speed rises towards the upper limit at idle; at the limit THR IDLE holds, speed stops rising and VDEV grows; ND shows an intercept point assuming half speedbrake; if it nears an altitude-constrained waypoint "AIR BRAKES" or "MORE DRAG" shows on PFD and MCDU. (NO-090 p.152)
- WHEN speedbrakes stay out after the profile is regained THEN ECAM memo "SPD BRK" turns amber and "RETRACT SPEEBRAKES" (as printed) shows white on the PFD. (NO-090 p.153)
- WHEN low on path in DES with managed speed THEN speed decays towards the lower limit at idle; at the limit A/THR reverts to SPEED/MACH and adds thrust; ND shows the intercept point. (NO-090 p.153)
- WHEN selected speed is used in descent THEN the profile is unchanged but the speed range does not apply, so VDEV can grow (e.g. 275 kt selected vs 300 kt in the profile). (NO-090 p.154)
- WHEN HDG or TRK is selected in DES THEN V/S engages automatically and altitude constraints are dropped; in HDG/TRK only V/S or OP DES are available. (NO-090 p.154-155)
- WHEN OP DES is engaged THEN A/THR commands THR IDLE, speed is held by pitch (THS), speed shows only as a magenta target if managed, MCDU constraints are ignored and the descent is unrestricted to the FCU altitude. (NO-090 p.154)
- WHEN V/S is used to shallow the path THEN A/THR reverts to SPEED mode; speedbrakes are not recommended to slow down (thrust would increase). (NO-090 p.154)
- WHEN a high V/S target is flown (or after DES to V/S reversion) THEN the AP pitches down, speed rises at idle, near VMO/VFE the AP pitches up to hold VMO/VFE, with a triple click. (NO-090 p.154)
- WHEN an ATC DIR TO is entered THEN speed/altitude constraints of the deleted waypoints are dropped. (NO-090 p.155)
- WHEN the hold fix is sequenced THEN the FMGS assumes one pattern and updates predictions; the hold is not in the TOD or fuel computation. (NO-090 p.149, NO-100 p.157)

## Open questions

- No values for descent speed limits (250 kt below 10 000 ft), transition altitude/level or the 10 000 ft switch states: FCOM SOP and OM-A.
- 10 000 ft flow: who performs items 1, 2, 4-6, and the switch states, are not printed.
- NO-080 refers to SI-090 (landing performance assessment definitions) and FCOM/SOP DESCENT PREPARATION (conditions for REV IDLE on a wet runway): not read, FCOM pending.
- The wind example is printed "150 kt/20-25 kt" (direction/speed typo); only the rule "enter the lower gust value" is recorded.
- The briefing table and approach preparation are generic; the company OM-A briefing content governs.
- ICAO/state maximum holding speed and MHA come from charts/AIP, not the FCTM.
- The approach briefing "Descent: altitude and speed constraints" row has no cross-check entry in the table (printed layout).
