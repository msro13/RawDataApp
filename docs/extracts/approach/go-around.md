---
topic: approach/go-around
sources:
  - doc: fctm
    section: NO-180
    pages: 211-214
    revision: "06 MAR 14"
status: reviewed
---

# Go-around (FCTM NO-180)

Notes: the FCTM says PF / PNF (PNF = PM in the session). This chapter gives the philosophy, the automatic mode behaviour and the FMS handling; it does not list the go-around flow steps or crew callouts (see Open questions). P.213 figure (altitude loss) read as an image.

## Flow

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | crew | Mindset | be "go-around minded"; do not delay the decision (an early go-around is safer than a last-minute one at lower altitude) | approach | NO-180 p.211 |
| 2 | crew | Go-around considered | loss of, or doubt about, situation awareness; malfunction jeopardising a safe completion (e.g. major navigation problem); ATC changes the final approach clearance (rushed action or potentially unstable approach); approach unstable so that stability will not be reached by 1 000 ft IMC or 500 ft VMC; any GPWS, TCAS or windshear alert; adequate visual references not obtained at minima or lost below minima | approach | NO-180 p.211 |
| 3 | PF | Thrust levers | set to the TOGA detent | at go-around | NO-180 p.212 |
| 4 | PF | Flight reference | AP or FD in use: SRS and GA TRK engage, attitude is the reference (go-around is a dynamic manoeuvre); AP and both FDs off: maintain 15 ° pitch | after TOGA | NO-180 p.212 |
| 5 | PF | TOGA not wanted (e.g. early go-around ordered by ATC) | set the levers momentarily but without delay to TOGA (full forward) so SRS GA and the GA phase activate; then set the levers to the CL detent to use A/THR | | NO-180 p.212 |
| 6 | PF | Rotation | avoid an excessive rotation rate (tail strike); a temporary gear contact with the runway is acceptable | go-around near the ground | NO-180 p.211 |
| 7 | PF | Landing gear | order retraction when positive climb is reached and maintained, with no possibility of a subsequent touchdown | climbing | NO-180 p.211 |
| 8 | PF | Flaps after a bounce | consider delaying flap retraction | go-around after a bounce | NO-180 p.211 |
| 9 | PF | Commitment | complete a go-around once initiated; never initiate one after thrust reversers are selected | | NO-180 p.211 |
| 10 | PF | Lateral | GA TRK keeps the track memorised at TOGA; push for NAV to follow the missed approach (it is the active F-PLN if waypoints were sequenced correctly on the approach) | after go-around | NO-180 p.213 |
| 11 | PF | Speed target | SRS flies the higher of VAPP or IAS at TOGA selection until the acceleration altitude, then the target goes to green dot; if that automatic increase fails (FMS misbehaviour), pull the FCU ALT knob (OP CLB): SRS disengages and the target goes to green dot | go-around phase | NO-180 p.212-213 |
| 12 | PF | After the acceleration altitude | target speed is green dot; also when another vertical mode (CLB, OP CLB) is engaged | above go-around acceleration altitude | NO-180 p.213 |
| 13 | crew | Second approach | activate the approach phase on the MCDU PERF GO-AROUND page; target speed then follows the flap lever (green dot for Flaps 0); sequence waypoints so the missed approach route stays available for a further go-around | leaving the go-around phase | NO-180 p.214 |
| 14 | crew | Diversion, ALTN in active F-PLN | lateral revision at the TO WPT, ENABLE ALTN (lateral mode reverts to HDG if it was NAV); fly to the next waypoint by HDG, or NAV via DIR TO | path established, clearance obtained | NO-180 p.214 |
| 15 | crew | Diversion, ALTN in SEC F-PLN | AP/FD in HDG so ACTIVATE SEC F-PLN is offered; activate it, then DIR TO as required | same | NO-180 p.214 |
| 16 | crew | Diversion, no ALTN prepared | selected climb; once established and clear of terrain, lateral revision at any waypoint to insert NEW DEST; update route and CRZ FL (PROG page) | same | NO-180 p.214 |

## Callouts

None printed in NO-180 (no go-around callouts). The decision-height callout "MINIMUM" is in `approach-general.md`.

## Limits

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Pitch reference | 15 ° | AP and both FDs off at go-around | NO-180 p.212 |
| SRS speed cap | VLS + 25 kt (all engines operative); VLS + 15 kt (one engine inoperative, FMS 2) | go-around phase | NO-180 p.212 |
| SRS target | highest of VAPP or IAS at TOGA selection | go-around phase | NO-180 p.212 |
| Altitude loss after TOGA | initial loss while engines spool up; larger if thrust is near idle and/or speed is below VAPP. Figure (approx., read from the graph): VAPP with stabilised thrust about 12 ft, back to level after about 2.6 s; VAPP with idle thrust about 35 ft, back to level after about 6 s | go-around near the ground | NO-180 p.213 |
| Stabilisation gate (go-around criterion) | 1 000 ft IMC, 500 ft VMC | unstable approach | NO-180 p.211 |
| TOGA after reversers | not allowed to initiate a go-around | after reverser selection | NO-180 p.211 |

## System behaviour

- WHEN the thrust levers are set to TOGA and the real slats/flaps configuration is not clean THEN: with AP or FD in use SRS and GA TRK engage; the GA phase activates on the FMS (the missed approach becomes the active F-PLN, and at its end the FMS strings the previously flown approach into the active F-PLN); the FD engages with HDG/VS reference on the FCU if it was not engaged; extended speedbrakes retract automatically. (NO-180 p.212)
- WHEN the thrust levers are not correctly set to TOGA THEN the AP/FD stay in the approach or landing modes (G/S, LOC, LAND, FLARE on the FMA) and the FMS stays in APPR phase (no GA phase). (NO-180 p.212)
- WHEN TOGA is applied on the runway in FULL configuration THEN ECAM "CONFIG FLAPS NOT IN T.O CONFIG" triggers; disregard it. (NO-180 p.212)
- WHEN ALT* engages approaching the FCU clearance altitude THEN the target speed goes to green dot at once. (NO-180 p.213)
- WHEN another vertical mode (CLB, OP CLB) is engaged, or above the go-around acceleration altitude, THEN the target speed is green dot. (NO-180 p.213)
- WHEN the approach phase is activated on the PERF GO-AROUND page THEN the FMS switches to approach phase and the target speed follows the flap lever setting. (NO-180 p.214)
- WHEN ENABLE ALTN is selected and the lateral mode was NAV THEN it reverts to HDG. (NO-180 p.214)
- WHEN TOGA thrust is set THEN the high by-pass ratio engines need time to spool up, so the aircraft first loses some altitude. (NO-180 p.213)

## Open questions

- The go-around flow steps and callouts (for example "GO AROUND - FLAPS", positive climb, gear up, flap retraction schedule, who calls what, AP/FD handling at TOGA) are not in the FCTM chapter: FCOM SOP and OM-A, FCOM pending.
- The go-around acceleration altitude value and the missed approach altitude come from MCDU PERF GO AROUND and the charts, not the FCTM.
- Altitude loss after the minimum for an RNP DA is not covered here.
- Re-using the FMS for an ILS after an RNP go-around (change of approach in the F-PLN, ARR page, approach phase activation) is only covered by the generic "second approach" text (p.214).
- FD "HDG/VS reference" at go-around is printed that way; the exact FMA strings after TOGA beyond SRS and GA TRK are not given.
