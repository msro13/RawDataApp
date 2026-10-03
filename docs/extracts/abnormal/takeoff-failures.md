---
topic: abnormal/takeoff-failures
sources:
  - doc: fcom
    section: PRO-ABN-10 (ENG FAILURE AFTER V1 - CONTINUED TAKEOFF; ENGINE FAILURE DURING INITIAL CLIMB-OUT; REJECTED TAKEOFF)
    pages: 42, 51-53
    revision: "11 DEC 13 (idents 22 NOV 11, 25 APR 12)"
  - doc: fctm
    section: AO-020 (LOW SPEED ENGINE FAILURE; REJECTED TAKEOFF; INTRODUCTION TO EMERGENCY EVACUATION; TASKSHARING IN CASE OF EMERGENCY EVACUATION; ENGINE FAILURE AFTER V1; ENGINE FAILURE DURING INITIAL CLIMB-OUT; THRUST LEVERS MANAGEMENT IN CASE OF INOPERATIVE REVERSER(S))
    pages: 227-237, 241
    revision: "06 MAR 14 (idents 2008-2014)"
  - doc: fctm
    section: OP-040 (ECAM handling, task sharing rules)
    pages: 69-71
    revision: "06 MAR 14"
status: draft
---

# Take-off failures: rejected take-off, engine failure after V1

Extracted in the main session (the doc-intake agents were out of quota), from the split text plus a render of FCTM p.229 (the RTO task-sharing table is an image). FCOM PRO-ABN-10 p.43 (continued-take-off figure) and FCTM p.230 (RTO flow pattern) and p.237 (engine failure after V1 figure) are images and were not read. Callouts already in `callouts/standard-callouts.md` ("Malfunction Before V1 at Takeoff"); the PF/PNF split and the 400 ft rule are in `abnormal/memory-items.md` (## General).

## Rejected take-off: decision

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Who decides | the Captain decides and performs the stop; he keeps his hand on the thrust levers until V1, PF or PNF | | PRO-ABN-10 p.51; FCTM AO-020 p.228 |
| "STOP" | confirms the decision and that the Captain now has control; the only hand-over without "I have control" | | FCTM AO-020 p.228, p.230 |
| "GO" | called by the Captain when a malfunction occurs before V1 and he does not intend to reject | | FCTM AO-020 p.228 |
| ECAM inhibition | warnings that are not essential are inhibited from 80 kt to 1 500 ft (or 2 min after lift-off, whichever first); any warning in that period is significant | | PRO-ABN-10 p.51; FCTM AO-020 p.228 |
| Below 100 kt | reject at the Captain's discretion; seriously consider it for any ECAM warning/caution; 100 kt is not critical | | PRO-ABN-10 p.51 |
| Above 100 kt and below V1 | "go-minded"; reject only for: fire warning or severe damage; sudden loss of engine thrust; malfunctions giving unambiguous indications that the aircraft will not fly safely; any red ECAM warning; amber cautions F/CTL SIDESTICK FAULT, ENG FAIL, ENG REVERSER FAULT, ENG REVERSE UNLOCKED, ENG 1(2) THR LEVER FAULT | | PRO-ABN-10 p.52; FCTM AO-020 p.228 |
| Not a reason above 100 kt | EGT red line exceedance; nose gear vibration | | PRO-ABN-10 p.52 |
| Tire failure between V1 − 20 kt and V1 | get airborne, reduce fuel, land with the full runway, unless tire debris caused serious engine anomalies | | PRO-ABN-10 p.52; FCTM AO-020 p.228 |
| V1 call | has precedence over any other call | | PRO-ABN-10 p.52 |
| Above V1 | take-off must be continued | | PRO-ABN-10 p.52 |
| Factors that make an RTO hazardous | delay in the stopping procedure, damaged tires, worn or faulty or hot brakes, brakes not fully applied, lower runway friction, gross-weight error, line-up not considered | | PRO-ABN-10 p.51; FCTM AO-020 p.227 |

## Rejected take-off: procedure

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | CAPT | "STOP" | ANNOUNCE | decision to reject | PRO-ABN-10 p.52; FCTM AO-020 p.229 |
| 2 | CAPT | THRUST LEVERS | IDLE | simultaneously with 1 | PRO-ABN-10 p.52 |
| 3 | CAPT | REVERSE THRUST | MAX AVAIL | simultaneously | PRO-ABN-10 p.52 |
| 4 | F/O | REVERSERS | CHECK/ANNOUNCE ("REVERSE GREEN", or "NO REVERSE ENGINE __" / "NO REVERSE") | | PRO-ABN-10 p.52; SOP-90 p.586 |
| 5 | F/O | DECELERATION | CHECK/ANNOUNCE ("DECEL" or "NO DECEL"): felt by the crew and confirmed by the speed trend; the DECEL light (autobrake) is not proof of proper autobrake operation | | PRO-ABN-10 p.52; FCTM AO-020 p.229 |
| 6 | F/O | ANY AUDIO | CANCEL | | PRO-ABN-10 p.52 |
| 7 | CAPT | Aircraft position | consider positioning the aircraft to keep any fire away from the fuselage (FCTM: considering the wind) | aircraft stopped | PRO-ABN-10 p.52; FCTM AO-020 p.230 |
| 8 | CAPT | REVERSERS | STOWED | aircraft stopped | PRO-ABN-10 p.52 |
| 9 | F/O | ATC | NOTIFY | aircraft stopped | PRO-ABN-10 p.52 |
| 10 | CAPT | PARKING BRAKE | ON | | PRO-ABN-10 p.53 |
| 11 | F/O | EMER EVAC Procedure (QRH) | LOCATE | | PRO-ABN-10 p.53 |
| 12 | CAPT | CABIN CREW | ALERT (PA; FCTM: the "CABIN CREW AT STATION" call) | | PRO-ABN-10 p.53; FCTM AO-020 p.232 |
| 13 | CAPT | ECAM ACTIONS | ORDER | | PRO-ABN-10 p.53 |
| 14 | F/O | ECAM ACTIONS | PERFORM, until shutting down the remaining engine if the RTO was for an engine fire | | PRO-ABN-10 p.53; FCTM AO-020 p.229, p.231 |
| 15 | CAPT | Evacuation decision | builds the decision: fire out of control after the agents, possible evacuation on the runway, ATC; the aircraft stays stationary meanwhile | | PRO-ABN-10 p.53; FCTM AO-020 p.231 |
| 16 | CAPT | EMER EVAC Procedure | APPLY | if required | PRO-ABN-10 p.53 |
| 17 | F/O | ATC | NOTIFY intention and assistance required (after an RTO the F/O, not the Captain, advises ATC) | evacuation | PRO-ABN-10 p.53; FCTM AO-020 p.232 |

## Rejected take-off: technique and limits

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Reverse | full reverse may be used to a complete stop; if runway permits, reduce passing 70 kt | | PRO-ABN-10 p.53 |
| Brakes | autobrake MAX: the Captain avoids pressing the pedals; no deceleration felt: brake pedals fully down; if in doubt take over manually; autobrake unserviceable: reduce thrust and apply maximum pedal pressure simultaneously, held to the stop | | PRO-ABN-10 p.53; FCTM AO-020 p.229 |
| Below 72 kt | ground spoilers do not deploy, autobrake does not activate | | FCTM AO-020 p.227, p.229 |
| Normal braking inoperative | apply LOSS OF BRAKING (`abnormal/memory-items.md`) | | PRO-ABN-10 p.53 |
| After the stop | do not clear the runway until evacuation is clearly unnecessary and safe; after a stop with autobrake MAX, release brakes before taxi by disarming the spoilers | | PRO-ABN-10 p.53 |
| Reversers with one inoperative | select reverse on both engines at RTO and landing; with none operative, do not select reverse, levers to IDLE | | FCTM AO-020 p.241 |
| Low-speed engine failure | both thrust levers IDLE at once, both reversers whichever engine failed, rudder pedal plus symmetrical or differential braking (same side as the rudder) | | FCTM AO-020 p.227 |
| Emergency evacuation task sharing | the F/O may select the engine masters OFF and push the FIRE pb without the Captain's confirmation | EMER EVAC | FCTM AO-020 p.233 |
| Evacuation order | once triggered it is irreversible; until then the crew may delay or cancel it; ΔP check not applicable after an RTO | | FCTM AO-020 p.232 |

## Engine failure after V1: continued take-off

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | PF† | Rudder | conventionally, to stay on the runway centreline | engine failure after V1 | PRO-ABN-10 p.42; FCTM AO-020 p.234 |
| 2 | PNF | V1 / ROTATE | "V1" has precedence over any call; "ROTATE" at VR | | PRO-ABN-10 p.52; SOP-90 p.585 |
| 3 | PF† | Rotation | at VR, smoothly, slower rate than all-engine, continuous pitch rate to 12.5° | | PRO-ABN-10 p.42; FCTM AO-020 p.234 |
| 4 | PF† | SRS | follow after lift-off (may demand a lower pitch to acquire or keep V2) | airborne | PRO-ABN-10 p.42; FCTM AO-020 p.234 |
| 5 | PNF | "POSITIVE CLIMB" | call | positive rate, radio height increasing | FCTM AO-020 p.234 |
| 6 | PF† | Landing gear | UP ("GEAR UP") | positive climb | PRO-ABN-10 p.42 |
| 7 | PF† | Rudder / beta target | the blue β target replaces the sideslip index shortly after lift-off; adjust rudder to centre it; control heading with bank; no hurry (the yaw damper limits bank to about 5° hands off); accelerate if it cannot be zeroed with full rudder; trim the rudder | | PRO-ABN-10 p.42; FCTM AO-020 p.234 |
| 8 | PF† | TOGA | consider (FLEX take-off: extra margin but not required; more yaw and pitch rate; derated take-off: no asymmetric TOGA below F) | | PRO-ABN-10 p.42; FCTM AO-020 p.235 |
| 9 | PF† | Autopilot | consider; FCTM: STRONGLY recommended, rudder trimmed out first; with AP on, manual rudder trim and reset are inhibited | | PRO-ABN-10 p.42; FCTM AO-020 p.234 |
| 10 | PNF | Warnings | cancels MASTER WARN/CAUT, reads the ECAM title | | FCTM AO-020 p.235 |
| 11 | PF | "ECAM ACTION" | order, at 400 ft minimum, flight path stabilised, after the PNF confirms the failure | | PRO-ABN-10 p.42; FCTM AO-020 p.235; OP-040 p.71 |
| 12 | PNF | ECAM | perform until the engine is secured (ENG MASTER OFF without damage; AGENT 1 DISCH with damage; fire out or AGENT 2 DISCH for a fire); acceleration may be delayed meanwhile | | FCTM AO-020 p.235 |
| 13 | PF† | Level off | at the engine-out acceleration altitude: push ALT or V/S knob, let the speed increase; manually: rudder input reduces as speed increases | | PRO-ABN-10 p.42; FCTM AO-020 p.235-236 |
| 14 | PF† | Flaps | at F CONF 1, at S CONF 0 (retract as normal); at flaps 0 the β target reverts to the sideslip index | | PRO-ABN-10 p.42; FCTM AO-020 p.236 |
| 15 | PF† | Final take-off segment | as the speed trend reaches green dot pull OPEN CLIMB; set MCT when LVR MCT flashes on the FMA; climb at MCT and green dot. If the levers are already in FLX/MCT, move them to CL and back to MCT | | PRO-ABN-10 p.42; FCTM AO-020 p.236 |
| 16 | PNF | ECAM | continue (consider OEB); at STATUS: AFTER T/O checklist, consider computer reset, then review STATUS | final take-off flight path | FCTM AO-020 p.236 |
| 17 | PF | Flight path | as briefed at the gate: EOSID (watch the decision point), SID, or radar vectors | | FCTM AO-020 p.236 |

## Engine failure after V1: limits and behaviour

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Rotation pitch | 12.5° | one engine failed | PRO-ABN-10 p.42; sop/takeoff.md |
| Failure above V2 | keep the SRS attitude (or the speed reached after recovery); minimum speed V2 | initial climb-out | PRO-ABN-10 p.42; FCTM AO-020 p.237 |
| Take-off thrust | 10 min maximum | | PRO-ABN-10 p.42; FCTM AO-020 p.235 |
| Engine-out maximum acceleration altitude | do not exceed it when delaying the acceleration (max altitude reachable at take-off thrust within 10 min) | | FCTM AO-020 p.235 |
| ECAM start | 400 ft above the runway, flight path established | | FCTM AO-020 p.235; OP-040 p.71 |
| Noise abatement | no longer required after an engine failure | | FCTM AO-020 p.236 |
| Best climb | flap 0 and green dot | | FCTM AO-020 p.236 |
| ENG MASTER, FIRE pb, IR, IDG, guarded switches | cross-checked by PF and PNF before moving (except on ground); the PNF never touches the thrust levers | | FCTM OP-040 p.69 |

- WHEN an engine failure is detected THEN the FMGS gives engine-out predictions and deletes pre-selected MCDU speeds. (FCTM AO-020 p.237)
- WHEN the speed index reaches green dot THEN "LVR MCT" flashes on the FMA. (FCTM AO-020 p.236)
- WHEN the flap lever reaches 0 THEN the β target reverts to the normal sideslip indication. (PRO-ABN-10 p.42)

## Open questions

- The engine-out acceleration altitude and the EOSID for Gatwick 26L are company (OM-C) data, not in the documents.
- The FMA strings during the engine-out climb are not printed beyond "LVR MCT" and OPEN CLIMB.
- The FCOM continued-take-off figure (p.43) and the FCTM figures (p.230, p.237) were not read.
