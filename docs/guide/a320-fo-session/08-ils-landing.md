# 11. Second approach: ILS DME 22

ATC tells you the ILS is back in service. You are in the go-around phase, climbing to 3000 ft on the missed approach.

## 11.1 Reprogramming and briefing

| Step | Who | What to do | Ref |
|---|---|---|---|
| 1 | **You** | Fly the missed approach in NAV, or HDG as cleared (above 100 ft). Managed speed is green dot; no predictions in the go-around phase | SRP-01-80 p.696, 698 |
| 2 | **You** (PM checks) | **ARRIVAL:** revise the primary flight plan and insert the **ILS 22** approach (with its VIA as cleared). Check the temporary flight plan and the missed approach, then INSERT. If a non-ILS approach stays in the flight plan, APPR gives no LOC/G/S and "CHECK APPR SELECTION" appears. (Had the ILS been prepared in the SEC F-PLN, you would activate that instead) | SRP-01-70 p.683, 677 |
| 3 | **You** (PM checks) | **PERF APPR:** minimum **548** in the BARO field (a CAT I DA is always baro-referenced; RADIO "– – –"). Check QNH, wind, CONF FULL, VAPP. Changing the approach type erases the previous minimum, so enter it again | SRP-01-70 p.685; PRO-SUP-34 p.905; SOP-16 p.519 |
| 4 | – | **RAD NAV:** the ILS (ISX 110.5, course 222°) is tuned automatically once the ILS is in the flight plan; check it | SRP-01-50 p.659; SRP-01-70 p.683 |
| 5 | **You** → PM | Entering the initial approach area: PERF GO AROUND page, **ACTIVATE APPR PHASE** [6L], then CONFIRM. "ACTIVATE APPROACH PHASE" / "APPROACH PHASE ACTIVATED". The managed speed returns to S, F or VAPP, and the predictions and the minimum come back on the PFD | SRP-01-80 p.696, 698; SOP-90 p.586 |
| 6 | **You** | Short re-brief: ILS DME 22, ISX 110.5, FAF D6.6 ISX at 2500, 3.00°, **DA 548 (200)**, RVR 550 m. **Manual landing**. The missed approach is the same as before | 31-2 |
| 7 | **You** → PM | APPROACH checklist (MINIMUM: 548 set) | SOP-18-B p.536 |

Without the approach phase activated there is no managed approach speed, no predictions, and no BARO minimum on the PFD (SRP-01-80 p.698).

## 11.2 Flying the ILS

| When | PF (you) | PM (Captain) | What you see | Ref |
|---|---|---|---|---|
| Before the intercept | LS pb ON: check the LOC and G/S scales and the **ISX** ident on the PFD | LS pb on their side | | FCTM NO-120 p.171; SOP-17 p.525 |
| Cleared for the ILS, on the LOC intercept path | Press **APPR**: "LOC blue, G/S blue". Engage the **second AP**. Pressing too early, well outside the normal capture area, can give a false G/S* | "CHECKED" | LOC and G/S engage no sooner than 3 s after arming. The FMA shows the capability (CAT 1 above 5000 ft AGL) | SOP-18-C p.542; FCTM NO-120 p.172; SRP-01-70 p.678 |
| LOC capture | Announce "LOC*", then "LOC" | "CHECKED" | Deviations move towards the centre | SRP-01-70 p.682 |
| G/S* | Announce "G/S*". "SET GA ALTITUDE 3000 FT" | "GA ALTITUDE SET" | | SOP-18-C p.543; SOP-90 p.586 |
| Configuration | As on the RNP: FLAPS 1 at green dot; **FLAPS 2 at 2000 ft AGL** (or one dot below the glide slope if you intercept below 2000 ft); gear down; FLAPS 3; FLAPS FULL; LANDING checklist | Selects and reads | | SOP-18-B p.536–539 |
| D6.6 ISX | "CHECKED" | "PASSING D6.6 ISX, 2500 FT" | | SOP-90 p.586; 31-2 |
| Monitoring | Respond to any PM callout and correct at once | "LOC" or "GLIDE" at ½ dot; "SPEED", "SINK RATE", "BANK", "PITCH" as on the RNP | | SOP-18-C p.543; SOP-90 p.581 |
| 1348 ft QNH (1000 ft AAL) | Stabilised, or go around | "ONE THOUSAND" | | SOP-18-A p.529 |
| 700 ft RA | | | ILS frequency and course freeze | SRP-01-70 p.681 |
| 400 ft RA | | | LAND mode engages (only a go-around can disengage it) | SRP-01-70 p.681 |
| 350 ft RA | Check the ILS course on the PFD; "LAND" when it shows | | | SRP-01-70 p.685 |
| 648 ft (DA + 100) | "CHECKED" | "ONE HUNDRED ABOVE" | | SOP-18-C p.543; SOP-90 p.586 |
| **548 ft (DA)** | Visual: **"CONTINUE"**. Disconnect the APs; SPEED stays engaged. Do not duck under the glide slope; keep a stabilised path to the flare. Not visual: "GO AROUND – FLAPS" | "MINIMUM" | | SOP-18-C p.543–544; SRP-01-70 p.679, 685 |

- AP limits for this CAT I approach: not below 160 ft AGL; the FCOM manual-landing sequence disconnects it at the DH (LIM-22-10 p.1042; SRP-01-70 p.679).
- Disconnect early enough to settle into manual flight and judge the drift before the flare. Avoid large sidestick inputs. Keep a crosswind from drifting you downwind, don't descend below the path, and don't take the drift out too early (FCTM NO-110 p.165).
- **Glide slope from above** (only once established on the LOC):
  - gear down and at least CONF 2 when cleared and below the limiting speeds;
  - press APPR, set the FCU altitude **above** the aircraft altitude, then V/S −1500 ft/min to start with. V/S rather than OP DES keeps the A/THR in SPEED;
  - above −2000 ft/min the speed rises towards VFE;
  - set the GA altitude at G/S* (SOP-18-C p.543; FCTM NO-120 p.173).

# 12. Landing and roll-out

## 12.1 Visual segment and flare

| When | PF (you) | PM (Captain) | Ref |
|---|---|---|---|
| Breaking out | Read the drift from the bird against the aircraft symbol. Don't turn towards the runway; don't duck under | | FCTM NO-170 p.199 |
| Visual final | Keep the PAPI "on path" (2 white, 2 red): about 20 ft of wheel clearance at the threshold. Reach the flare height at VAPP on a stable path. If a normal touchdown point is not achievable, go around | "SINK RATE" if the vertical speed is excessive before the flare | FCTM NO-170 p.199–201, 209 |
| About 30 ft | **Flare:** a prompt, positive back-pressure, held as needed (about 4° more pitch). Never push forward once started; easing the pressure is fine. No float: don't lengthen the flare by raising the nose. Look well ahead | Watches the attitude: "PITCH, PITCH" at 10°, "BANK, BANK" at 7° (also automatic) | SOP-19 p.565; FCTM NO-170 p.201–203 |
| 20 ft RA, "RETARD" | Both levers to **IDLE** (at the latest by touchdown, so the ground spoilers deploy). The A/THR disconnects | | SOP-19 p.565; FCTM NO-170 p.202 |
| Crosswind | Final: crabbed, wings level, on the centre line. Flare: rudder to align with the runway, lateral stick to hold the centre line. Up to about 5° of crab at touchdown is acceptable | | FCTM NO-170 p.202 |

Ground clearance: the tail touches at 13.5° pitch with the gear extended (11° compressed); a wing tip or engine scrapes at 20° bank (16° compressed). Expect a pitch-up as the ground spoilers extend (SOP-19 p.565).

## 12.2 Touchdown to taxi speed

| When | PF (you) | PM (Captain) | Ref |
|---|---|---|---|
| Main gear on | Lower the nose without undue delay. **REV MAX** (FCTM standard practice). REV IDLE only on a dry runway when the performance allows. Once reverse is selected you must make a full-stop landing | Keeps monitoring the attitude | SOP-19 p.565–566; FCTM NO-170 p.204 |
| Spoilers | | "SPOILERS" (or "NO SPOILER") | SOP-90 p.587 |
| Reversers | | "REVERSE GREEN" (or "NO REVERSE ENGINE __" / "NO REVERSE") | SOP-90 p.587 |
| Deceleration | | "DECEL" (felt, and confirmed by the speed trend and the DECEL light), or "NO DECEL" | SOP-90 p.587 |
| Roll-out | Rudder pedals. The tiller only at taxi speed. No sidestick inputs. Autobrake (LO on a long dry runway, MED on a short or contaminated one), or pedal braking as needed | | SOP-19 p.566; FCTM NO-170 p.203, 206–207 |
| **70 kt** | "CHECKED". Levers to **REV IDLE** | "SEVENTY KNOTS" | SOP-19 p.567; SOP-90 p.587 |
| Taxi speed | Levers to **FWD IDLE** before leaving the runway, never beyond (no forward thrust). Disengage the autobrake before 20 kt | | SOP-19 p.567 |
| Control to the Captain | "YOU HAVE CONTROL" | "I HAVE CONTROL" | SOP-90 p.582 |

- No ground spoilers out: check both levers at IDLE or in reverse, select REV MAX, and brake fully. Without ground spoilers the autobrake doesn't work (SOP-19 p.566).
- If directional control is difficult, reduce to reverse idle until it is satisfactory. Drifting downwind in a crosswind: reverse to idle, release the brakes, correct with rudder (and differential braking), then reapply (SOP-19 p.566; FCTM NO-170 p.203, 207–208).
- High reverse at low speed can stall the engines (airflow distortion). Don't use reverse on taxiways except in an emergency (SOP-19 p.567).
- When the Captain takes over for the taxi is an **OM** point.

# 13. After landing, parking and securing

## 13.1 After landing (once clear of the runway)

| Item | Setting | Ref |
|---|---|---|
| LAND lights · STROBE · other lights | RETRACT · AUTO (leaving the runway) · AS RQRD | SOP-21 p.570 |
| GROUND SPOILERS | DISARM | SOP-21 p.570 |
| RADAR · PREDICTIVE WINDSHEAR | OFF/STBY · OFF (so as not to irradiate people at the gate) | SOP-21 p.570 |
| ENG MODE | NORM | SOP-21 p.570 |
| FLAPS | RETRACT (lever 0). Keep them out until after shutdown and a ground crew check after an icing approach or a slush/snow runway. They must be in before all ADIRS go OFF together | SOP-21 p.570 |
| TCAS · ATC | STBY · as required | SOP-21 p.571 |
| APU | START (can wait until just before shutdown) | SOP-21 p.571 |
| ANTI ICE | AS RQRD (with ENG anti-ice the idle N1 is higher: watch the taxi speed) | SOP-21 p.571 |
| BRAKE TEMP | CHECK on the WHEEL page. Brake fans: wait about 5 min, or switch on just before stopping at the gate (immediately for a short turnaround or above about 500 °C) | SOP-21 p.571 |
| AFTER LANDING checklist | "AFTER LANDING C/L" … "AFTER LANDING C/L COMPLETE" | SOP-21 p.571; SOP-90 p.587 |

<div class="box checklist">

**AFTER LANDING** (card p.1)

| Challenge | Response |
|---|---|
| FLAPS | RETRACTED |
| SPOILERS | DISARMED |
| APU | START |
| RADAR | OFF/STBY |
| PREDICTIVE WINDSHEAR SYSTEM | OFF |

</div>

## 13.2 Parking (at the stand)

| Item | Setting | Ref |
|---|---|---|
| ACCU PRESS · PARK BRK | In the green band (if low, chocks before engine 1 shutdown) · ON, check the brake pressure. Avoid the parking brake if a brake is above 500 °C (350 °C with fans) unless necessary | SOP-22 p.572 |
| ANTI-ICE · APU BLEED | OFF · ON just before shutdown (keeps exhaust fumes out of the air conditioning). EXT PWR ON if there is no APU | SOP-22 p.572 |
| ENG 1 and 2 MASTER | OFF, no sooner than 3 min after high thrust. Check the parameters decrease; the DOOR/OXY page appears | SOP-22 p.572 |
| Slides · SEAT BELTS · BEACON | Check DISARMED (warn the cabin crew if not) · OFF · OFF once the engines have spooled down | SOP-22 p.573 |
| Ground contact | ESTABLISH; chocks in place | SOP-22 p.573 |
| ELAPSED TIME · FUEL PUMPS · ATC | STOP · OFF · STBY | SOP-22 p.573 |
| IRS PERFORMANCE | POSITION MONITOR: each IRS's drift from the FMGC position. Up to 1.5 h NAV TIME, below 5 NM is acceptable | SOP-22 p.573–574 |
| FUEL QTY | FOB + fuel used agrees with the departure FOB | SOP-22 p.574 |
| STS · brake fans | Check the STATUS page · OFF when not needed | SOP-22 p.574 |
| PARK BRK | AS RQRD: once the chocks are in, release it if a brake is above 300 °C (150 °C with fans) | SOP-22 p.574–575 |
| DUs | DIM | SOP-22 p.575 |
| PARKING checklist | "PARKING C/L" … "PARKING C/L COMPLETE" | SOP-22 p.575; SOP-90 p.588 |

<div class="box checklist">

**PARKING** (card p.1)

| Challenge | Response |
|---|---|
| APU BLEED | ON |
| ENGINES | OFF |
| SEAT BELTS | OFF |
| EXT LT | AS RQRD |
| FUEL PUMPS | OFF |
| PARK BRK and CHOCKS | AS RQRD |
| Consider HEAVY RAIN | |

</div>

## 13.3 Securing the aircraft

| Item | Setting | Ref |
|---|---|---|
| Cold weather | Consider it before these items | SOP-23 p.576 |
| PARK BRK | CHECK ON | SOP-23 p.576 |
| OXYGEN CREW SUPPLY | OFF | SOP-23 p.576 |
| ADIRS 1, 2, 3 | OFF; wait at least 10 s before removing electrical power | SOP-23 p.576 |
| EXTERIOR LIGHTS | OFF | SOP-23 p.576 |
| MAINT BUS | AS RQRD (power for crew or servicing) | SOP-23 p.576 |
| APU BLEED · APU MASTER | OFF · OFF after the passengers have left | SOP-23 p.577 |
| EMER EXIT LT · SIGNS | OFF · OFF | SOP-23 p.577 |
| EXT PWR | AS RQRD | SOP-23 p.577 |
| BAT 1 and 2 | OFF once the APU flap is fully closed (about 2 min after APU AVAIL goes out) | SOP-23 p.577 |
| SECURING checklist | "SECURING THE AIRCRAFT C/L" … "SECURING THE AIRCRAFT C/L COMPLETE" | SOP-23 p.577; SOP-90 p.588 |

<div class="box checklist">

**SECURING THE AIRCRAFT** (card p.1)

| Challenge | Response |
|---|---|
| ADIRS | OFF |
| OXYGEN | OFF |
| APU BLEED | OFF |
| EMER EXIT LT | OFF |
| SIGNS | OFF |
| APU AND BAT | OFF |
| Consider COLD WEATHER | |

</div>

That is the end of the session.
