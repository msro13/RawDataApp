# 3. Cockpit preparation

**Who does what.** The PF and PM work through the cockpit "according to the panel scan sequence" (SOP-06 p.460):
- **You (PF):** the overhead panel, the centre instrument panel and the pedestal.
- **Each pilot:** their own lateral console, own instrument panels and own half of the glareshield.

The scan drawing (SOP-06 p.461) has no text and was read from the image.

The text gives the PM two FMGS jobs: checking the gross weight insertion, and calculating and checking the take-off data (SOP-06 p.476). That makes you, as PF, the pilot who sets up the MCDU (inferred: the FCOM prints no actor for the insertions, **OM**).

Before the scan:
- Obtain the technical log: maintenance certificate and daily inspection signed, deferred defects checked.
- If refuelling is complete, check the fuel uplift (SOP-06 p.460).

## 3.1 Overhead panel (you)

Extinguish all white lights as you go (SOP-06 p.462).

| Panel | Item | Setting | Ref |
|---|---|---|---|
| RCDR | * RCDR GND CTL | ON | SOP-06 p.462 |
|  | CVR TEST | Needs the PARK BRK ON. Loudspeakers OFF, INT/RAD to INT, INT reception at maximum. PRESS AND MAINTAIN: you hear a test signal and a beep every 4 s. Talk through the handmike (not the boomset) and check you hear your voice, then release | SOP-06 p.462 |
| EVAC | CAPT & PURS/CAPT sw | AS RQRD (usually CAPT) | SOP-06 p.462 |
| ADIRS | All ADIRS selectors | NAV (align or realign as appropriate) | SOP-06 p.462 |
| EXT LT | STROBE · BEACON · others | AUTO · OFF · AS RQRD | SOP-06 p.463 |
| SIGNS | * SIGNS · * EMER EXIT LT | ON/AUTO · ARM | SOP-06 p.463 |
| CABIN PRESS | LDG ELEV | AUTO | SOP-06 p.463 |
| AIR COND | * PACK FLOW | AS RQRD: LO below 115 passengers; HI in abnormally hot and humid conditions; NORM otherwise. With the APU supplying, the packs select HI flow automatically | SOP-06 p.463 |
| ELEC | ELEC SD page · BAT 1 and 2 | Press ELEC on the ECAM CP. BAT OFF then ON (starts a charging cycle). After 10 s, check each battery's charge current is below 60 A and decreasing; if not, wait for the end of the cycle and check again | SOP-06 p.463–464 |
| FUEL | MODE SEL | CHECK AUTO. If the centre tank holds less than 200 kg for the flight and your airline is affected by FUEL CTR TK PUMPS LO PR cautions: MODE SEL MAN and both CTR TK PUMPs OFF. Never leave MAN on the ground with the centre pumps not OFF (spillage risk) | SOP-06 p.464 |
| ENG FIRE | FIRE pb-sw · AGENT lights · TEST | CHECK IN and GUARDED · CHECK OFF · ENG 1 and ENG 2 TEST: PRESS and MAINTAIN | SOP-06 p.464 |
| Audio | AUDIO SWITCHING · third occupant PA knob | NORM · RECEPT (cabin announcements recorded on the CVR) | SOP-06 p.464 |
| Maintenance panel | All lights | CHECK OFF | SOP-06 p.465 |

## 3.2 Centre panel and pedestal (you)

| Panel | Item | Setting | Ref |
|---|---|---|---|
| ISIS | * ISIS | CHECK: brightness, IAS, altitude, setting, attitude, no flags (reset the attitude if needed) | SOP-06 p.465 |
| Clock | * CLOCK | CHECK and SET | SOP-06 p.465 |
| Steering | * A/SKID & N/W STRG | ON | SOP-06 p.465 |
| ACP | INT · VHF · HF | INT volume up for the ground crew · check VHF transmit and receive · HF if needed (never transmit on HF during refuelling) | SOP-06 p.465–466 |
| Weather radar | * Power · * WINDSHEAR · * GAIN · * MODE | CHECK OFF · CHECK OFF · AUTO/CAL · AS RQRD | SOP-06 p.466 |
| Switching panel | All selectors | CHECK NORM | SOP-06 p.466 |
| ECAM CP | * STS · * PRESS | PRESS: the INOP SYS list must agree with the MEL · PRESS: the CAB PRESS page shows LDG ELEV AUTO | SOP-06 p.466 |
| Cockpit door | ANN LT TEST/BRT, door and override | If required by the local authority: ANN LT TEST, then BRT. Check the door opens with the switch (OPEN light), closes and locks; check the mechanical override | SOP-06 p.466–467 |
| ENG | * Thrust levers · * ENG MASTERs · * MODE | IDLE · OFF · NORM | SOP-06 p.467 |
| Brakes | * PARK BRK · * brake pressure | ON · normal on the ACCU/BRAKES indicator (OFF with hot brakes and chocks in place) | SOP-06 p.467 |
| Gear | GRAVITY GEAR EXTN | CHECK STOWED | SOP-06 p.467 |
| Transponder | * ATC · ALT RPTG · SYS | SET FOR OPERATION (mode S; TCAS on standby, not selected before the holding point or line-up) · ON · 1 (for RVSM, the same side as the AP in use) | SOP-06 p.467–468 |
| RMP | RMP · NAV and SEL lights · COM | ON · CHECK OFF · VHF 1 for ATC, VHF 2 for ATIS and company, VHF 3 for ACARS | SOP-06 p.468 |

## 3.3 Airfield data and clearance

| Who | Item | What to do | Ref |
|---|---|---|---|
| – | * AIRFIELD DATA | OBTAIN: runway in use, altimeter setting, weather. Gatwick D-ATIS 136.525 (or by ACARS) | SOP-06 p.468; 20-9 |
| – | * ATC CLEARANCE | Obtain it, or use the probable clearance. At Gatwick, ask GATWICK Delivery (121.955) for the clearance via the SID; aircraft that don't are given an RNAV 1 SID | SOP-06 p.468; 20-3X8 note 5 |
| – | * ACARS | Initialise now or after the FMGS initialisation, per company policy (**OM**) | SOP-06 p.468 |

## 3.4 MCDU set-up (you)

| # | Page | What to do | Ref |
|---|---|---|---|
| 1 | Power-up | Allow 3 min for the FMGS and FCU tests. Press no key while "PLEASE WAIT" is displayed | SOP-06 p.469 |
| 2 | DATA → STATUS | * Engine and aircraft type. * Database validity. On "CHECK DATA BASE CYCLE" select the second database if its dates are valid. Never cycle the database in flight: that deletes the flight plans | SOP-06 p.469; SRP p.592 |
| 3 | DATA → POSITION MONITOR → SELECTED NAVAIDS | If NOTAMs make a VOR or DME unreliable: deselect it (up to six) | SOP-06 p.469; SRP p.593 |
| 4 | INIT A | CO RTE or FROM/TO **EGKK/EGSS** and check · ALTN/CO RTE (**EGGW**) · flight number exactly as on the ICAO flight plan, no spaces · cost index (**20**) · initial CRZ FL (**110**) · CRZ TEMP and tropopause · GND TEMP (**14 °C** per the METAR) | SOP-06 p.469–470; LPC p.1 |
| 5 | INIT A → IRS INIT | Check the alignment latitude/longitude. With GPS the alignment is automatic, with no crew action | SOP-06 p.470; SRP p.596 |
| 6 | F-PLN, departure | LAT REV at EGKK → DEPARTURE → RWY **26L** → SID **WIZAD 1X** (RNAV 1) → TRANS. Check the temporary flight plan, then INSERT [6R] (or ERASE [6L]). An RNAV SID is loaded from the database and checked for reasonableness (waypoints, tracks, distances, altitude constraints against chart 20-3U); don't modify it unless ATC instructs | SOP-06 p.470; SRP p.599, 621; PRO-SPO-51 p.772 |
| 7 | F-PLN, route and vertical | Route: **WIZAD – DCT LOGAN – LOGAN 2A – CLN – ABBOT** (lateral revisions), the STAR and approach to EGSS 22 now or in the descent preparation. Vertical revisions: climb speed limit and constraints per the clearance (altitude constraints: `+` at or above, `−` at or below, e.g. +FL120, −15000). SPD LIM defaults to 250 kt below 10 000 ft | SOP-06 p.470, 472; SRP p.600–604; LPC p.1 |
| 8 | Winds | Choose trip wind or forecast winds for climb, cruise and descent | SOP-06 p.470 |
| 9 | F-PLN check | F-PLN page and ND PLAN against the flight plan and chart. DIST TO DEST against the flight plan's total distance | SOP-06 p.471 |
| 10 | SEC F-PLN | AS APPROPRIATE: normally a copy of the active plan. It can be modified for an immediate return, a take-off alternate, or a likely runway or SID change | SOP-06 p.471 |
| 11 | RAD NAV | Check what the FMGC has tuned (VOR, ILS, ADF); modify if needed and check the identifiers (VOR and DME Morse on the ND, ILS on the PFD). **NOTAM: the 26L ILS is "on test"**, so don't use it for guidance. The WIZAD 1X passes over MAY VOR 117.9 (useful for raw-data monitoring) | SOP-06 p.471; SRP p.609; LPC p.1; 20-3U |
| 12 | INIT B | This session: **ZFW 56.0 t, fuel 8.0 t** (reserve fuel 2.8 t on the brief; ZFWCG not given). Insert * ZFW/ZFWCG and * BLOCK fuel **after** everything else (otherwise the predictions recompute at every change). Check TAXI, RTE RSV, FINAL TIME, ALTN, MIN DEST FOB. Compare TRIP, RTE RSV, ALTN, FINAL and EXTRA with the flight plan. The MCDU's green dot, F, S and VLS come from ZFW and ZFWCG, so the Captain must check them carefully | SOP-06 p.471–472; SRP p.610–612 |
| 13 | PERF TAKE OFF | This session: **CONF 1+F, FLEX 48 °C**; V-speeds from your performance calculation (blank on the brief). * V1 [1L], VR [2L], V2 [3L]. RWY [1R]. * FLAPS/THS [3R]. * FLEX TO TEMP [4R]. TRANS ALT [4L] (6000 at Gatwick). * THR RED/ACC [5L] and * ENG OUT ACC [5R]. None of these heights may be less than 400 ft above the airfield. TO SHIFT [2R] only for an intersection departure | SOP-06 p.472; SRP p.614 |
| 14 | PFD | Check V1 and V2 on the speed scale (V2 shows only with at least one FD ON) | SRP p.614–615 |
| 15 | PERF CLB / CRZ | AS RQRD: preselect a climb speed for a close-in turn or altitude constraint, or a cruise Mach. Turns of more than 120° in the initial climb are one of the reasons the FCOM gives. The WIZAD 1X turns left 90° at KKW04 and another 70° at KKS06 (MAX 220 KT at both) | SOP-06 p.472; SRP p.615–616; 20-3U |

**Thrust reduction and acceleration altitudes** are an **OM** point:
- For a noise abatement procedure the FCOM sets the acceleration altitude at or above 3000 ft AGL, adjusted to local rules (SOP-06 p.472).
- The WIZAD 1X requires a minimum climb gradient of **7.4 % to 810** (about 1124 fpm at 150 kt ground speed) and warns "EXPECT close-in obstacles". Its noise preferential route chart (20-4) is not in your pack (20-3U).
- The FCTM noise abatement procedures (NADP 1 and 2) reduce power at or above 800 ft and reach en-route climb speed at 3000 ft (FCTM NO-050 p.128).

**Corrections to the regulated take-off weight and the FLEX temperature** (card p.2, A320 CFM):

| Condition | RTOW | FLEX |
|---|---|---|
| QNH above 1013 | 0 | 0 |
| QNH below 1013 | −140 kg/hPa | −1 °C per 2 hPa |
| ENG A/ICE ON | −300 kg | −5 °C |
| Total A/ICE ON, OAT at or below ISA +5 | −950 kg | −11 °C |
| Total A/ICE ON, OAT above ISA +5 | −1650 kg | −11 °C |
| A/C ON | −2200 kg | −7 °C |
| Operational CG below 27 % | −1000 kg, and V1, VR, V2 +1 kt | −2 °C |

If the corrected temperature is above both the OAT and TREF, use it as the FLEX temperature; if not, use TOGA (card p.2).

## 3.5 Glareshield, FCU and your own panels

| Who | Item | Setting | Ref |
|---|---|---|---|
| BOTH | * BARO REF | SET and CHECK: QNH on the EFIS CP and on the standby altimeter; compare the PFD and standby altitudes | SOP-06 p.473 |
| BOTH | * FD · * LS | CHECK ON · AS RQRD. Do not engage the A/THR on the ground: it can give the AUTO FLT A/THR OFF warning at engine start | SOP-06 p.473 |
| BOTH | * ND MODE and RANGE | ARC if the departure keeps roughly the take-off direction; ROSE NAV if the direction changes by more than 70° after take-off. The WIZAD 1X turns left through 160° in the first 8 NM (257° → 167° → 097°), so ROSE NAV. Range: the smallest that shows the first waypoint | SOP-06 p.473; 20-3X8 |
| BOTH | * ADF/VOR switches | AS RQRD (VOR needle for MAY) | SOP-06 p.473 |
| – | FCU * SPD/MACH window · * HDG V/S – TRK FPA · * ALT | DASHED · HDG V/S · the initial expected clearance altitude (the WIZAD SIDs: do not climb above 6000 unless ATC clears you) | SOP-06 p.473; 20-3X8 |
| BOTH | Oxygen mask test | Warn any mechanic on the intercom (loud noise). CREW SUPPLY ON, loudspeakers ON, INT. Press and hold the reset/test button: the blinker turns yellow briefly, then black. Press the emergency pressure selector at the same time: the blinker stays yellow and you hear oxygen flow. Release: the button returns up and N/100 % shows 100 %. Press the emergency selector again: no yellow. After all masks: no REGUL LO PR on the DOOR/OXY page | SOP-06 p.474–475 |
| BOTH | Your PFD and ND | Brightness. Loudspeaker volume about the 1 o'clock position. * PFD: not transferred; IAS, FMA, target altitude, altimeter, VSI, settings, heading and attitude. * ND: ground speed below 5 kt, heading, first waypoint, VOR/ADF indications | SOP-06 p.475 |

## 3.6 Data confirmation, fuel and briefing

| Who | Item | What to do | Ref |
|---|---|---|---|
| – | * AIRFIELD DATA · * ATC CLEARANCE | CONFIRM · OBTAIN | SOP-06 p.476 |
| – | * IRS ALIGN | POSITION MONITOR page: IRS in NAV, each IRS less than 5 NM from the FMS position. ND in ROSE NAV or ARC: the aircraft sits at the right place on the airport, SID and navaids | SOP-06 p.476 |
| PM | * GROSS WEIGHT INSERTION | CHECK | SOP-06 p.476 |
| PM | * TO DATA | CALCULATE/CHECK | SOP-06 p.476 |
| – | * F-PLN A page | EFIS CSTR on. Scroll the whole flight plan (ND PLAN as needed). Check SID and EOSID tracks and distances against the charts; check the speed and altitude constraints | SOP-06 p.476 |
| – | * ATC CODE | SET | SOP-06 p.476 |
| – | * FUEL QTY | ECAM fuel on board agrees with the flight plan; imbalance within limits; the last flight's FOB plus any uplift agrees with the current FOB | SOP-06 p.477 |
| You | * TAKEOFF BRIEFING | PERFORM (see below) | SOP-06 p.477 |

<div class="box technique">

**Departure briefing aide-memoire** (card p.2, from FCTM NO-020)

| Topic | Contents |
|---|---|
| Miscellaneous | VARIANT – MEL/CDL/OEB – NOTAMS – WX – RWY – ANTI-ICE – PACKS |
| INIT B page | BLOCK FUEL – EST TOW – EXTRA TIME at DEST |
| Takeoff PERF page | RUNWAY – CONF – FLEX/TOGA – V SPEEDS – TRANS ALT – THR RED ALT – ACC ALT |
| Flight plan | MSA – ALTITUDE/FL – SID – RAD NAV |
| Abnormal ops | Failure before V1 – Failure after V1 |

</div>

What the documents give for this departure:
- **Runway 26L:** TORA 3255 m from the runway head. Elevation 203 ft. TA 6000. Wind 240/10 (about 10 kt of headwind, 3 kt of crosswind from the left, computed); visibility 3100 m in mist, OVC 800 ft; QNH 1011 (LPC p.1; 20-9).
- **MSA:** 090–180°: 2200; 180–270°: 2300; 270–360°: 2000; 360–090°: 2100 (21-0B, 21-2).
- **SID WIZAD 1X** (RNAV 1, chart 20-3U, 21 JAN 22):
  - climb straight ahead to KKW04 (at or above 2000, MAX 220 KT), no turns below 710;
  - turn LEFT to KKS06 (at or above 3000, MAX 220 KT), LEFT to KKS09 (MAX 250 KT), RIGHT to KKS14 (at or above 4000) and MAY VOR (at or above 5000);
  - LEFT to KKS33 and WIZAD, both at 6000;
  - all constraints MAX 6000; do not climb above 6000 unless cleared; MAX 250 KT below FL100;
  - minimum climb gradient 7.4 % to 810.
- **RNAV 1:** GNSS, or DME/DME with INS/IRU and automatic runway updating. Check GPS PRIMARY on the PROG page before the departure. If it isn't available, tell ATC and ask for a procedure that doesn't need GPS. If it is lost during the SID, tell ATC and follow their instructions (20-3U; PRO-SPO-51 p.772–773).
- **NOTAM:** the 26L ILS is "on test". Don't use it for guidance or for the line-up check (LPC p.1).
- **Rejected take-off:** the Captain decides, "STOP" or "GO" (SOP-90 p.586). The full procedure is in chapter 7.
- **Engine failure after V1:** the continued take-off technique is in chapter 7. The EOSID and the company policy are **OM** points, not in the uploaded documents.
