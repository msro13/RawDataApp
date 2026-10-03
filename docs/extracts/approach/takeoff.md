---
topic: approach/takeoff
sources:
  - doc: fctm
    section: NO-050
    pages: 121-128
    revision: "06 MAR 14"
status: reviewed
---

# Take-off (FCTM NO-050)

Notes: the FCTM says PNF (= PM in the session). It is generic for A318/A319/A320/A321 (DQA fleet edition). Thrust is given as EPR / N1: the A320ceo CFM56-5B uses the N1 figure. P.128 (noise abatement) is a figure, read as an image.

## Flow

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | PF | Call | announce "Take-off" | before applying power | NO-050 p.121 |
| 2 | PF | Thrust levers, crosswind ≤ 20 kt and no tailwind | idle → 1.05 EPR / 50 % N1 by TLA indicator on the EPR / N1 gauge; when engine parameters have stabilised → FLX/MCT or TOGA detent as appropriate | | NO-050 p.121 |
| 3 | PF | Thrust levers, tailwind or crosswind > 20 kt | idle → 1.05 EPR / 50 % N1; once stabilised → 1.15 EPR / 70 % N1; then FLX / TOGA as required, take-off thrust reached at 40 kt GS | | NO-050 p.121 |
| 4 | PF | FMA | announce the FMA indications (no verbatim string printed) | once thrust is set | NO-050 p.121 |
| 5 | PNF | Thrust | check thrust is set; announce "Thrust Set" | by 80 kt | NO-050 p.121 |
| 6 | Captain | Thrust levers | keep hand on the levers | from FLX/TOGA set until V1 | NO-050 p.121 |
| 7 | PF | Sidestick | half forward (full forward in crosswind case) to counter pitch-up from thrust | from start of roll until 80 kt | NO-050 p.122 |
| 8 | PF | Sidestick | reduce input gradually to zero | zero by 100 kt | NO-050 p.122 |
| 9 | PF | Directional control | pedals; tiller not recommended during the roll | whole roll | NO-050 p.122 |
| 10 | PF | Crosswind take-off | no routine into-wind aileron; small lateral input only if needed for wings level; avoid large deflection (excess spoiler) | roll | NO-050 p.122 |
| 11 | PF | Lateral disturbance | use rudder; excessive rudder can increase the disturbance | roll | NO-050 p.122 |
| 12 | PF | Scan | outside references and PFD (outside has priority in good visibility); low visibility: visual cues primary for centreline, PFD yaw bar helps if ILS available | roll and rotation | NO-050 p.122-123 |
| 13 | PF | Rotation | smooth positive backward input, typically 1/3 to 1/2 backstick, no aggressive or sharp input; initial rate about 3 °/s | at VR (early rotation is defined as below scheduled VR, p.124) | NO-050 p.123-124 |
| 14 | PF | Pitch rate correction | smooth stick corrections only; late extra aft input around lift-off raises tailstrike risk (A321) | rotation | NO-050 p.123 |
| 15 | PF | FD pitch bar | do not chase it during rotation (no pitch-rate order); once airborne only, refine pitch on FD (SRS orders) | rotation, then airborne | NO-050 p.123 |
| 16 | PF | Wings | keep level (lateral stick after lift-off gives a roll-rate demand) | lift-off | NO-050 p.122 |
| 17 | PF | Thrust reduction | manual flying: lower the nose slightly to anticipate the FD pitch-down; thrust levers back to CLB detent | at thrust reduction altitude ("LVR CLB" flashing on FMA) | NO-050 p.125 |
| 18 | crew | Packs (only if take-off was packs OFF) | select back ON, preferably one at a time (comfort) | after thrust reduction | NO-050 p.125 |
| 19 | crew | Speed target | if green dot > managed target (e.g. speed constraint 220 kt): AP/FD guides to green dot; if ATC requires, select the adequate speed (below green dot) on FCU | at acceleration altitude | NO-050 p.126 |
| 20 | crew | Flap retraction | at F speed, accelerating (positive trend): lever to 1; at S speed, accelerating: lever to 0 | accelerating | NO-050 p.126 |
| 21 | PNF | IGN START | confirm with PF when the selector may be deselected | only if IGN START was selected for take-off | NO-050 p.126 |
| 22 | crew | Immediate turn after take-off | retract flaps/slats by the normal procedure, provided FD commands are followed accurately (FD orders give bank limits vs speed and configuration) | turn after take-off | NO-050 p.127 |
| 23 | crew | Low-altitude level-off | expect faster than normal acceleration; retract flaps/slats promptly | level-off below acceleration altitude | NO-050 p.127 |

## Callouts

| Trigger | Who | Callout | Reply | Ref |
|---|---|---|---|---|
| before applying power | PF | "Take-off" | | NO-050 p.121 |
| thrust set, levers at FLX/TOGA | PF | the FMA indications (content not printed) | | NO-050 p.121 |
| thrust set, by 80 kt | PNF | "Thrust Set" | | NO-050 p.121 |

## Limits

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Two-step thrust setting | tailwind, or crosswind > 20 kt | thrust application | NO-050 p.121 |
| First thrust stop | 1.05 EPR / 50 % N1 | idle, wait for stabilised parameters | NO-050 p.121 |
| Second thrust stop | 1.15 EPR / 70 % N1 | tailwind or crosswind > 20 kt | NO-050 p.121 |
| Take-off thrust reached | 40 kt GS | tailwind or crosswind > 20 kt | NO-050 p.121 |
| Thrust-set check | by 80 kt | PNF | NO-050 p.121 |
| Sidestick forward | half (full in crosswind) to 80 kt; zero by 100 kt | roll | NO-050 p.122 |
| NWS efficiency | none left at 130 kt (authority decreases with GS, rudder takes over) | roll | NO-050 p.122 |
| Spoiler deflection becomes significant | more than 1/3 sidestick | crosswind roll | NO-050 p.122 |
| Rotation input | 1/3 to 1/2 backstick | rotation | NO-050 p.123 |
| Rotation rate | about 3 °/s (also the performance reference); 2-3 °/s minimal impact on ground run; significantly below 2 °/s avoid | rotation | NO-050 p.123-124 |
| Attitude after lift-off | about 15 ° | all engines operating | NO-050 p.122 |
| Tail-strike pitch | 11.7 ° (L/G compressed); 13.5 ° (L/G extended) | geometry table, not labelled by type | NO-050 p.123 |
| Pitch trim | within the green band on the trim wheel (set manually) | before take-off | NO-050 p.124 |
| Retraction speeds | F → flaps 1; S → flaps 0 (F and S are the minimum speeds) | take-off, accelerating | NO-050 p.126 |
| ARS | CONF 1+F and IAS reaches 210 kt → flaps retract to 0 (VFE CONF 1+F is 215 kt; 225 kt on some A321) | heavy-weight take-off | NO-050 p.126 |
| FLEX configuration | max FLEX temperature configuration is chosen; short runway usually CONF 3; medium or long runway CONF 2 or 1+F (2nd-segment limited); highest flap gives the best tailstrike margin | performance | NO-050 p.124 |
| Noise abatement | not conducted in significant turbulence or windshear | | NO-050 p.127 |
| Tailstrike at take-off | avoid flight at attitude requiring a pressurised cabin; return to the originating airport for damage assessment | after tailstrike | NO-050 p.125 |

## Noise abatement (figure)

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| NADP 1 (noise close to the aerodrome): take-off | take-off thrust, climb at V2 + 10 to 20 kt | until power reduction | NO-050 p.128 |
| NADP 1: power reduction | initiate at or above 800 ft; then climb at V2 + 10 to 20 kt with reduced power and slats/flaps kept in take-off configuration | at or above 800 ft | NO-050 p.128 |
| NADP 1: acceleration | maintain positive rate of climb, accelerate smoothly to en-route climb speed, retract slats/flaps on schedule | at 3000 ft | NO-050 p.128 |
| NADP 2 (noise distant from the aerodrome): take-off | take-off thrust, climb at V2 + 10 to 20 kt | until 800 ft | NO-050 p.128 |
| NADP 2: acceleration and power | accelerate toward S speed + 10 to 20 kt and reduce power with the first slats/flaps retraction; OR once slats/flaps are retracted, reduce power and climb at S speed + 10 to 20 kt (positive rate of climb maintained) | not before 800 ft | NO-050 p.128 |
| NADP 2: en-route speed | transition smoothly to en-route climb speed | at 3000 ft | NO-050 p.128 |

## System behaviour

- WHEN thrust levers are not in the proper take-off detent (e.g. FLX instead of TOGA) THEN a message comes up on the ECAM. (NO-050 p.121)
- WHEN thrust is applied too fast or unevenly THEN thrust can increase asymmetrically (severe directional control problem); the two-step technique makes all engines accelerate similarly. (NO-050 p.121)
- WHEN airborne THEN SRS is valid (FD bars are the pitch reference) and the control laws change to flight normal law with automatic pitch trim active. (NO-050 p.123)
- WHEN thrust reduction altitude is reached THEN "LVR CLB" flashes on the FMA; with the levers in the CLB detent A/THR is active (A/THR on the FMA changes from blue to white); the FD pitch-down order depends on the thrust decrease from TOGA or FLX to CLB. (NO-050 p.125)
- WHEN acceleration altitude is reached THEN the FD pitch mode changes from SRS to CLB or OP CLB and the speed target jumps to the managed target (speed constraint, speed limit or ECON climb speed) or to the climb speed preselected on the MCDU PERF CLB page before take-off. (NO-050 p.126)
- WHEN green dot is higher than the managed target (magenta triangle on the PFD speed scale) THEN AP/FD guides to green dot (general managed-speed rule). (NO-050 p.126)
- WHEN in CONF 1+F and IAS reaches 210 kt THEN the Automatic Retraction System retracts the flaps to 0; PFD VFE changes from VFE CONF 1+F to VFE CONF 1; the lever can be selected to 0 once above S speed; flaps do not extend back to 1+F if IAS falls below VFE CONF 1+F. (NO-050 p.126)
- WHEN the flap lever is moved from 1 to 0 at high AOA or low speed THEN the alpha/speed lock holds the slats ("A. LOCK" pulses above the E/WD slat indication) until alpha and speed are within normal values; continue the scheduled acceleration. (NO-050 p.126-127)
- WHEN the aircraft must level off below acceleration altitude THEN ALT* engages, the target speed goes to initial climb speed and "LVR CLB" flashes on the FMA. (NO-050 p.127)
- WHEN the FD is followed accurately in an immediate turn THEN bank limits suit speed and configuration, so normal flap/slat retraction applies. (NO-050 p.127)
- WHEN lift-off occurs THEN any lateral stick input is a roll-rate demand, so wings must be level. (NO-050 p.122)

## Open questions

- FMA strings at take-off (for example thrust mode, SRS, RWY) are not printed in NO-050; the PF "announces the indications on the FMA" without a verbatim callout. FCOM SOP take-off is needed.
- AP engagement height after take-off, and the 100 kt, V1 and rotate callouts, are not in NO-050 (FCOM SOP / OM-A).
- Thrust reduction and acceleration altitude values, and the SRS speed target (V2 / V2 + 10 / IAS at lift-off) are not given here (MCDU PERF, OM-C, FCOM).
- The NADP figure gives 800 ft and 3000 ft without stating the reference (AAL assumed, not printed). OM-A and the SID noise-abatement procedure govern.
- The FCTM keeps the Captain's hand on the thrust levers until V1 regardless of who is PF; check OM-A for the F/O-PF case (OM governs).
- Tail-strike pitch values (11.7 ° / 13.5 °) are shown once in a family-generic table: confirm they apply to the A320.
- EPR values (1.05 / 1.15) do not apply to the CFM56-5B (N1 engine); the 50 % / 70 % N1 figures are used (inferred from engine type).
- The ARS paragraph points to FCOM/LIM-13 (maximum flap/slat speeds, VFE CONF 1+F) for the exact VFE values: FCOM pending.
