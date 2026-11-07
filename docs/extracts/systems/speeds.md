---
topic: systems/speeds
sources:
  - doc: dsc
    section: DSC-22_30 (SPEED/MACH CONTROL, approach, GA, A/THR, FMA), DSC-22_40 (flight envelope function), DSC-31 (PFD airspeed)
    pages: DSC speeds.txt (sections #14-#109, DSC-22_40 #0-#6, DSC-31 #35-#38)
    revision: "idents 17 AUG 10 to 19 DEC 12"
  - doc: fcom
    section: PRO-SUP-10 (OPERATING SPEEDS DEFINITION); LIM-22-20 (automatic landing)
    pages: 798-803; 1047 (VAPP line only)
    revision: "11 DEC 13 (PRO-SUP-10); 16 NOV 11 (LIM-22-20)"
  - doc: fctm
    section: NO-110
    pages: 159-170 (GS mini p.166-167 read as images)
    revision: "06 MAR 14"
  - doc: fctm
    section: NO-080 p.145; NO-140 p.184; NO-150 p.187; SI-010 p.309-312; SI-020 p.317; SI-090 p.348-349, 355-356; OP-020 p.36, 43; AO-090 p.285, 289
    pages: VLS / GS mini passages only
    revision: "06 MAR 14"
status: reviewed
---

# VLS and GS mini (FCOM DSC, FCTM)

Notes: FCOM PRO-SUP-10 added (VLS, VAPP, characteristic speeds). The FCTM is the Maldivian A318/A319/A320/A321 copy. The DSC text received has no PFD figure for the VLS strip or the speed-scale colours: those are "not stated" below. Figure p.167 (GS mini example) was read as an image.

## VLS

| Item | Statement | Ref |
|---|---|---|
| What | VLS = Lowest Selectable Speed. Computed by the FAC from aerodynamic data | FCOM PRO-SUP-10 p.799 (PRO-SUP-10-00002152) |
| PFD shape | Top of an amber strip along the PFD airspeed scale. Hidden on ground / until after lift-off: not stated | FCOM PRO-SUP-10 p.799 |
| Multiples of VS | 1.13 VS at take-off or after a touch and go; 1.23 VS after retraction of one flap step; 1.28 VS in clean configuration (if CONF 0 VLS were 1.23 VS the alpha-protection strip would hit the VLS strip). Gear and lag rules: not stated | FCOM PRO-SUP-10 p.799 |
| Mach / speedbrakes | Above 20 000 ft VLS corrected for Mach effect to keep a 0.2 g buffet margin; VLS increases with speedbrakes extended (amount not stated) | FCOM PRO-SUP-10 p.799 |
| VMC rule | Take-off, until one flap step is retracted: VLS >= the lowest of V2/1.05 and 1.05 VMCA max certified. All other phases: VLS >= VMCL | FCOM PRO-SUP-10 p.799 |
| VS basis | VS = VS1g (not displayed). Factor 0.94: V2 = 1.2 x 0.94 VS1g = 1.13 VS1g; VREF = 1.3 x 0.94 VS1g = 1.23 VS1g. FCOM uses VS for VS1g | FCOM PRO-SUP-10 p.798 |
| MCDU | VLS of normal landing configuration (CONF 3 or FULL), F, S and green dot are shown on MCDU TAKEOFF and/or APPR pages, computed by the FMGC from gross weight (ZFW + FOB) or predicted gross weight (approach / go-around) | FCOM PRO-SUP-10 p.798 |
| F / S / green dot | F = minimum flap retraction speed at take-off; approach target in CONF 2 or 3; about 1.18-1.22 VS of CONF 1+F. S = minimum slat retraction speed; approach target in CONF 1; about 1.22-1.25 VS of clean. Green dot (O) = engine-out clean operating speed, best L/D, final take-off speed; below 20 000 ft = 2 x weight (t) + 85 kt, above 20 000 ft add 1 kt per 1 000 ft | FCOM PRO-SUP-10 p.799 |
| Protection speeds | Valpha PROT = top of black/amber strip (normal law); Valpha MAX = top of red strip; VSW = red/black strip when normal law lost; VMAX = bottom of red/black strip (VMO/MMO, VLE or VFE). FAC computes them for display only; protections are activated by the ELAC | FCOM PRO-SUP-10 p.800 |
| VREF | VREF = 1.23 VS of CONF FULL, shown on MCDU APPR if landing in CONF FULL (VLS CONF FULL) | FCOM PRO-SUP-10 p.801 |
| FAC (DSC) | FAC (flight envelope function) computes VSW, VLS, VFE and VFE next, VLE, VMO/MMO, green dot, S, F. FAC1 feeds PFD1, FAC2 feeds PFD2; values also go to the FMGC as limits | FCOM DSC-22_40 FLIGHT ENVELOPE FUNCTION, GENERAL (DSC-22_40-30-00000860.0001001) |
| Inputs | Real configuration (VLS on the PFD takes the actual configuration, e.g. slats/flaps failure raises it). Speedbrakes raise VLS. Weight: VAPP uses current gross weight once approach phase is active. Gear, take-off vs later phase, lag rules: not stated | FCTM SI-090 p.355, p.349; NO-110 p.162 |
| Selected speed | Selected target may be set below VLS, but with A/THR active guidance limits speed to VLS (or VMAX) | FCOM DSC-22_30 SPEED/MACH CONTROL (selected) |
| Selected speed (ATC) | A speed below the present manoeuvring speed may be selected provided it is above VLS | FCTM NO-110 p.161 |
| A/THR floor | In SPEED mode, speed cannot drop below VLS even if the target is below VLS | FCTM OP-020 p.43 |
| ALT* | Internal protection reduces V/S when VLS or VMAX is reached (becomes the priority target) | FCOM DSC-22_30 AP/FD VERTICAL MODES - ALTITUDE ACQUIRE MODE, GUIDANCE (DSC-22_30-70-65-00010583.0004001) |
| Alternate law | Low-speed natural stability restored at a speed threshold below VLS, stall warning at 1.03 VS1G | FCTM OP-020 p.36 |
| Low-energy warning | "SPEED SPEED SPEED" every 5 s; example at 1 kt/s deceleration: FPA -3 deg about VLS -7 (SI-010) / VLS -8 (OP-020); FPA -4 deg about VLS -1 (SI-010) / VLS -2 (OP-020). CONF 2, 3, FULL only; inhibited TOGA, below 100 ft RA, above 2000 ft RA, alpha-floor/GPWS, alternate/direct law, both RA failed. Comes before alpha floor | FCOM DSC-22_40 LOW-ENERGY WARNING; FCTM SI-010 p.310; OP-020 p.43 |
| Alpha-floor | FAC signal when AOA above a configuration-dependent threshold (CONF 3 and FULL: decreases with deceleration rate, down to -3 deg). Available lift-off to 100 ft RA in approach. No numeric link to VLS stated | FCOM DSC-22_40 FLIGHT ENVELOPE FUNCTION |
| Go-around | SRS target = current speed at GA or VAPP, whichever is higher, limited to VLS+25 kt (two engines) or VLS+15 kt (one engine out); after SRS the target is the smaller of green dot or speed constraints | FCOM DSC-22_30 AP/FD COMMON MODES - GO AROUND (GA) |
| GA CONF 1+F | After approach CONF 3, VLS CONF 1+F may exceed VLS CONF 3 +5 kt; follow SRS up to displayed VLS. VLS CONF 1+F = 1.23 VS1G (regulatory minimum GA speed 1.13 VS1G) | FCTM AO-090 p.289 |
| Landing | Speed reduced to reach VLS at the threshold (stabilised approach, VAPP at FAF) | FCTM AO-090 p.289 |
| Speedbrakes | Use increases VLS; at high level extend slowly, monitor VLS to avoid AOA protection (retracts brakes, may disconnect AP) | FCTM NO-110 p.162; AO-090 p.285 |
| Failures | Some failures raise VLS (PFD shows it); others need a speed increment added to the VLS displayed on the PFD once landing configuration is reached | FCTM SI-090 p.355 |

## VAPP

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Definition | VAPP = VLS + wind correction, calculated by the FMGCs, shown on MCDU APPR | | FCOM PRO-SUP-10 p.801 |
| Wind correction limits | Minimum 5 kt, maximum 15 kt | | FCOM PRO-SUP-10 p.801; LIM-22-20 p.1047 (autoland: VAPP = VLS + wind correction, min 5, max 15 kt) |
| Manual entry | Crew may modify VAPP on MCDU; during autoland, with A/THR on, with ice accretion, or gusty crosswind > 20 kt, VAPP not lower than VLS +5 kt | | FCOM PRO-SUP-10 p.801 |
| Which wind | Tower wind entered on MCDU (see GS mini); the 1/3 headwind formula is only in the FCTM figure | | FCOM PRO-SUP-10 p.802 |
| FCTM wording | VAPP = VLS + approach correction (APPR COR) | general | FCTM SI-090 p.349 |
| VLS basis | VLS for estimated landing weight and landing configuration (QRH table); APPR COR depends on A/THR, ice accretion, headwind component | no failure | FCTM SI-090 p.349 |
| Wind correction in figure | VAPP = VLS + 1/3 HW (example: 130 + 1/3 x 20 = 137) | tower headwind | FCTM NO-110 p.167 (figure) |
| FCTM on correction | If APPR COR > 1/3 headwind, apply SPD correction in landing distance | | FCTM SI-090 p.350 |
| MCDU value | FMGEC gives a correct VAPP when tower wind and FLAPS 3 / FULL are entered | PERF APPR | FCTM SI-090 p.348 |
| Wind entered | Average wind from ATC/ATIS, no gusts (e.g. 150/20-25: enter 150/20); same reference as runway direction (magnetic for magnetic airport) | PERF APPR | FCTM NO-080 p.145; SI-090 p.349 |
| Manual lower VAPP | Down to VLS if landing without A/THR, no wind, no ice | MCDU PERF APPR | FCTM SI-090 p.348 |
| Crosswind | Strong or gusty crosswind > 20 kt: VAPP at least VLS +5 kt, may be raised to VLS +15 kt at crew discretion | | FCTM SI-090 p.348 |
| Windshear | Increase VAPP on PERF APPR up to a maximum VLS +15 kt | if approach continued | FCTM SI-010 p.312 |
| When computed | Estimated landing weight in CRZ/DES; current gross weight once approach phase active | | FCTM SI-090 p.349 |
| With failure | VAPP = VREF (VLS in CONF FULL) + dVREF + APPR COR; sum (dVREF + APPR COR) limited to 20 kt | landing configuration not yet established | FCTM SI-090 p.356 |
| Memorised | At 700 ft RA the current target is memorised by A/THR; below 700 ft new VAPP or WIND entry has no effect. Dual FM failure with LOC and G/S and RA < 700 ft: target = memorised VAPP | managed approach | FCOM DSC-22_30 AP/FD COMMON MODES - APPROACH, SPEED CONTROL; SPEED/MACH CONTROL (dual FM failure) |
| Speed profile end | ... SPD LIM - HOLD SPD - VAPP/GS MIN (NAV engaged); without NAV, constraints ignored, ending VAPP/GS MIN | managed | FCOM DSC-22_30 MODE REVERSIONS, GENERAL |

## GS mini

| Item | Statement | Ref |
|---|---|---|
| Purpose | Keep aircraft energy above a minimum whatever the wind variations or gusts; efficient thrust management in gusts or longitudinal shears; thrust varies in the right sense but in a smaller range (+/-15 % N1) in gusts, hence recommended; extra safety margin in shears; target going up = headwind gust (monitor magenta bug) | FCTM NO-110 p.166 (NO-110-00005526.0002001) |
| Display | Managed approach target is the magenta PFD target, variable during the approach, computed by the FMGS "ground speed mini function" | FCOM DSC-22_30 AUTOTHRUST (DSC-22_30-90-D-00011970.0001001); DSC-31 AIRSPEED |
| GS mini | GS mini = VAPP - tower head wind component | FCTM NO-110 p.166 |
| IAS target | IAS Target Speed = GS mini + current headwind component (FMGS uses the instantaneous wind component experienced by the aircraft) | FCTM NO-110 p.166 |
| Tower wind | Wind entered at MCDU PERF APPR: average ATC/ATIS wind, no gusts; used as headwind component along the runway axis | FCTM NO-080 p.145; FCOM PRO-SUP-10 p.802 |
| Current wind | Actual headwind measured by ADIRS (FCOM); "instantaneous wind component experienced by the aircraft" (FCTM). Filtering: not stated | FCOM PRO-SUP-10 p.802; FCTM NO-110 p.166 |
| FCOM definition | VAPP TARGET = GS mini + actual headwind (measured by ADIRS); GS mini = VAPP - TOWER WIND, tower wind = headwind component along the runway axis calculated by the FMGC from the tower wind entered on the MCDU. Shown as a magenta triangle | FCOM PRO-SUP-10 p.802 |
| Upper limit | VFE -5 (very strong gusts) | FCTM NO-110 p.166 |
| Lower limit | VAPP, in case of tailwind or if instantaneous wind is lower than tower wind | FCTM NO-110 p.166 |
| Condition | Managed speed (also with VAPP manually inserted). Selected speed: A/THR always targets the FCU speed, so no GS mini | FCTM SI-090 p.349; FCOM DSC-22_30 AP/FD COMMON MODES - APPROACH, SPEED CONTROL |
| Phase | Approach phase active (profile ends VAPP/GS MIN). SEC F-PLN with runway lets it apply on final in a circuit; keep managed speed from downwind | FCOM DSC-22_30 MODE REVERSIONS; FCTM NO-140 p.184, NO-150 p.187 |
| Freeze | Below 700 ft RA new VAPP or WIND entries have no effect; target memorised at 700 ft RA | FCOM DSC-22_30 AP/FD COMMON MODES - APPROACH, SPEED CONTROL |
| Windshear use | GS mini protection plus FPV: approach speed variations and lateral FPV displacement show horizontal wind gradient | FCTM SI-010 p.309; SI-020 p.317 |
| Not stated | Activation by A/THR on/off or AP/FD state, landing configuration requirement, stop at go-around or flare / below some height other than the 700 ft freeze | |

### Worked example (FCTM figure)

Inputs on the figure: VLS 130 kt, tower wind 20 kt headwind, VAPP = 130 + 1/3 HW = 137 kt, GS mini = VAPP - HW = 117 kt (figure). Cases (a) 20 kt headwind, (b) 40 kt headwind, (c) 10 kt tailwind. Target values are not printed; derived from the formula (inferred):

| Case | Current headwind | Target = 117 + HW | After limit | Ref |
|---|---|---|---|---|
| (a) steady | 20 kt | 137 | 137 = VAPP (inferred) | FCTM NO-110 p.167 |
| (b) headwind gust | 40 kt | 157 | 157 if below VFE -5 (inferred) | FCTM NO-110 p.167 |
| (c) tailwind | -10 kt | 107 | VAPP 137 (inferred) | FCTM NO-110 p.167 |

## Cautions

- WHEN gusts are present THEN use managed speed on final; do not enter gust values in PERF APPR. (FCTM NO-080 p.145; SI-090 p.349)
- WHEN speed is selected THEN A/THR targets the FCU value and the GS mini function is not used. (FCOM DSC-22_30 APPROACH, SPEED CONTROL)
- WHEN selected speed is used in the intermediate approach THEN activate the approach phase so that resuming managed speed decelerates correctly. (FCTM NO-110 p.161)
- WHEN the PFD and MCDU show SET MANAGED SPEED / SET GREEN DOT SPEED THEN a manual change to managed is proposed. (FCOM DSC-22_30 SPEED/MACH CONTROL)
- Selected speed has priority over managed; the only automatic change from selected to managed is at go-around engagement. (FCOM DSC-22_30 SPEED/MACH CONTROL)
- Check the target against GS on the ND (top left) on final. (FCTM NO-110 p.164)

## Open questions

- VLS strip hidden on ground or until a time after lift-off, gear effect, lag/transition timing between 1.13/1.23/1.28 VS, speedbrake increment: not stated.
- VAPP wind correction: FCOM gives min 5 / max 15 kt and the VLS +5 kt floors; the 1/3 headwind rule is only in the FCTM figure (p.167); the FMGC formula is not stated in the FCOM.
- FCTM crosswind rule (> 20 kt: at least VLS +5, up to +15 at crew discretion) and FCOM (not lower than VLS +5 kt) are consistent; the FCOM has no +15 statement.
- GS mini: current-wind filtering and exact stop conditions at go-around/flare: not stated.
- Low-energy alert values differ: VLS -7 / -1 (SI-010 p.310) versus VLS -8 / -2 (OP-020 p.43).
- Figure p.167 prints no target values; the numbers in case table are inferred.
