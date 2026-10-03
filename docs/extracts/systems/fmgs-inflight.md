---
topic: systems/fmgs-inflight
sources:
  - doc: fcom
    section: PRO-NOR-SRP-01-30
    pages: 628-637
    revision: "15 FEB 13 (page footer; block idents 16 NOV 11 to 09 OCT 12; A318/A319/A320/A321, For A/C: 18-CMHE, applicable to ALL)"
  - doc: fcom
    section: PRO-NOR-SRP-01-40
    pages: 638-645
    revision: "11 DEC 13 (page footer; block idents 09 OCT 12 and 03 DEC 13)"
  - doc: fcom
    section: PRO-NOR-SRP-01-50
    pages: 646-661
    revision: "11 DEC 13 (page footer; block idents 09 DEC 09 to 24 JUN 13)"
  - doc: fcom
    section: PRO-NOR-SRP-01-60
    pages: 662-673
    revision: "15 FEB 13 (page footer; block idents 09 DEC 09 to 09 OCT 12)"
  - doc: fcom
    section: PRO-NOR-SRP-01-70
    pages: 674-695
    revision: "11 DEC 13 (page footer; block idents 16 NOV 11 to 26 NOV 13)"
  - doc: fcom
    section: PRO-NOR-SRP-01-80
    pages: 696-701
    revision: "30 MAY 12 (page footer; block idents 09 DEC 09 to 22 MAY 12)"
status: draft
---

# FMGS use by the crew: takeoff to go-around (FCOM Systems Related Procedures - FMS)

Takeoff, climb, cruise, descent, approach and go-around, in the printed order. The chapter amplifies the SOP (PRO-NOR-SRP-01-05 p.590). Its examples use the FCOM's own flight plan, not EGKK to EGSS.

Notation and reading notes:
- `[1L]`, `[6R]`... are line select keys as the text prints them. None was added from memory.
- Actor is `-` where the text prints none. PF and PNF appear only where the text or a figure gives them (climb MCDU displays, CAT I task sharing, go-around task sharing). In the session PNF is PM.
- FMA columns are cited as the text numbers them: first column (thrust), second column (vertical mode), 5th column (A/THR). The go-around figure (p.699) shows the FMA as: column 1 thrust, 2 vertical, 3 lateral, 5 AP/FD/A/THR.
- Figures were not in the text layer. Read as images: p.696 (PERF GO AROUND page) and p.699 (go-around task sharing). The other figures were not viewed (see Open questions).
- This section has no RNP APCH, FINAL APP or LNAV/VNAV procedure (see Open questions).
- Normal flow: the first two takeoff tables. Takeoff with no FD, with no V2 and with the opposite-runway localizer are degraded cases, kept for completeness and marked (degraded).

## Takeoff

### Monitoring the takeoff

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | - | ND, aircraft symbol | CHECK that the navigation is updated to the runway threshold: symbol centred on the runway threshold of the ND | at power set (thrust levers in FLX or TOGA) | PRO-NOR-SRP-01-30 p.628 |
| 2 | - | FMA | CHECK for appropriate mode selection | at power set | PRO-NOR-SRP-01-30 p.628 |
| 3 | - | ND wind | do not rely on the wind displayed on the NDs | until the aircraft is airborne | PRO-NOR-SRP-01-30 p.628 |
| 4 | - | NAV | engages automatically if armed; if NAV is not armed, RWY TRK engages and stays displayed until the crew selects another lateral mode | at 30 ft | PRO-NOR-SRP-01-30 p.628-629 |
| 5 | - | AP1 or AP2 | ENGAGE | at 100 ft | PRO-NOR-SRP-01-30 p.629 |
| 6 | - | FMA first column | "CLB" flashes | at thrust reduction altitude | PRO-NOR-SRP-01-30 p.629 |
| 7 | - | Thrust levers | SET to the CL detent; A/THR activates automatically | CLB flashing | PRO-NOR-SRP-01-30 p.630 |
| 8 | - | FMA 5th column | CHECK that A/THR turns to white | after step 7 | PRO-NOR-SRP-01-30 p.630 |
| 9 | - | FMA first column | CHECK that CLB appears in green | after step 7 | PRO-NOR-SRP-01-30 p.631 |
| 10 | - | FMA second column | CLB or ALT is armed: ALT in blue if the next predicted level-off is the FCU-selected altitude (target altitude blue at the top of the ALT scale); ALT in magenta if it is an ALT CSTR (target altitude magenta) | depends on the next level-off altitude | PRO-NOR-SRP-01-30 p.631 |
| 11 | - | PFD target speed | jumps to the initial climb speed; the vertical phase switches to climb and CLB mode engages | at the acceleration altitude | PRO-NOR-SRP-01-30 p.631 |
| 12 | - | FMA second column | CHECK that "CLB" appears in green | after step 11 | PRO-NOR-SRP-01-30 p.632 |

- WHEN an ILS is tuned to a station corresponding to the departure runway THEN RWY mode appears at power set; otherwise no lateral mode comes up until the aircraft has lifted off. (PRO-NOR-SRP-01-30 p.628)
- WHEN the aircraft lifts off THEN an FMGS internal delay prevents the AP from engaging for 5 s. (PRO-NOR-SRP-01-30 p.629)
- WHEN the aircraft reaches the thrust reduction altitude THEN "CLB" flashes in the first FMA column and the crew sets the thrust levers to the CL detent. (PRO-NOR-SRP-01-30 p.629-630)
- WHEN the aircraft reaches the acceleration altitude THEN the vertical phase switches automatically to climb, CLB engages and the target speed jumps to the initial climb speed. (PRO-NOR-SRP-01-30 p.631)
- SRS stays engaged until the CLB phase engages, which occurs at ACCEL ALT or at any other vertical mode engagement, whichever comes first. (PRO-NOR-SRP-01-30 p.632)
- WHEN the FCU altitude is set below the current aircraft altitude during takeoff THEN the system ignores the FCU altitude and the aircraft stays in SRS until the pilot selects an altitude above the aircraft altitude or engages another mode. (PRO-NOR-SRP-01-30 p.632)
- WHEN a HDG or TRK was preset and engaged THEN OP CLB engages at the acceleration altitude (CLB is not available in HDG/TRK). (PRO-NOR-SRP-01-30 p.632)
- The normal takeoff profile figure (p.633) was not viewed; the SOP takeoff extract has the FMA at each point.

### Preselected HDG or TRK

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 13 | - | HDG/TRK selector knob | PULL OUT | when required, if a HDG or TRK was preselected on the ground | PRO-NOR-SRP-01-30 p.632 |
| 14 | - | FMA | CHECK that the HDG/TRK mode is active and displayed | after step 13 | PRO-NOR-SRP-01-30 p.632 |

### Takeoff with no flight director (degraded)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 15 | - | Pitch | establish an initial climb of 15 degrees | takeoff started without FDs | PRO-NOR-SRP-01-30 p.634 |
| 16 | - | Climb speed | SELECT | reaching THR RED ALT | PRO-NOR-SRP-01-30 p.634 |
| 17 | - | Thrust levers | SET to the CL detent | reaching THR RED ALT | PRO-NOR-SRP-01-30 p.634 |
| 18 | - | A/THR | ACTIVATE (do not engage the autothrust before a target speed is selected on the FCU) | reaching THR RED ALT | PRO-NOR-SRP-01-30 p.633-634 |
| 19 | - | FDs | TURN ON (basic modes engage); SELECT the appropriate mode | reaching THR RED ALT | PRO-NOR-SRP-01-30 p.634 |

- WHEN a takeoff is initiated without FDs THEN there are no FD bars, no A/THR arming and no guidance; the PFD target speed is the one selected on the FCU or defaults to 100 kt; the CL detent does not activate A/THR. (PRO-NOR-SRP-01-30 p.633)
- WHEN both FDs fail after the start of the takeoff THEN the FD bars disappear; the FCU window shows the target speed synchronised on V2 or on the current speed if higher; A/THR remains armed; at the thrust reduction altitude "LVR CLB" flashes, and if the levers go to the CLB detent A/THR becomes active in selected SPD mode (thrust decreases if the current speed exceeds the target); at the acceleration altitude the target speed does not change because it is selected. (PRO-NOR-SRP-01-30 p.634)

### Takeoff with no V2 entry (degraded)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 20 | - | FCU speed | SELECT the appropriate climb speed and PULL out the knob | to regain a normal speed target | PRO-NOR-SRP-01-30 p.635 |
| 21 | - | A/THR pb | PUSH | at ACC ALT | PRO-NOR-SRP-01-30 p.635 |
| 22 | - | Thrust levers | SET to the CL detent | at ACC ALT | PRO-NOR-SRP-01-30 p.635 |
| 23 | - | SPD selector knob | PUSH in to get a managed speed target | at ACC ALT | PRO-NOR-SRP-01-30 p.635 |

- WHEN V2 is not inserted THEN SRS does not engage for takeoff; 5 s after lift-off V/S mode engages and the current airspeed becomes the FCU target speed. (PRO-NOR-SRP-01-30 p.635)

### RAD NAV: takeoff using the localizer of the opposite runway (degraded)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 24 | - | RAD NAV page | SELECT | the ILS of the opposite runway must be used for takeoff | PRO-NOR-SRP-01-30 p.635 |
| 25 | - | ILS IDENT | ENTER; if the ILS is in the database the system tunes the frequency; CHECK that the ILS front course is displayed in the CRS field (may trigger "RWY/ILS MISMATCH": disregard it) | | PRO-NOR-SRP-01-30 p.635 |
| 26 | - | Frequency and CRS field | SET the frequency and the ILS front course | ILS not in the database | PRO-NOR-SRP-01-30 p.636 |
| 27 | - | LS pb on the FCU | DESELECT (the PFD displays reverse deviation) | | PRO-NOR-SRP-01-30 p.636 |
| 28 | - | LS pb on the ISIS | DESELECT (the ISIS displays LOC reverse deviation) | | PRO-NOR-SRP-01-30 p.636 |
| 29 | - | ND | SELECT ROSE-ILS on one ND | | PRO-NOR-SRP-01-30 p.636 |

## Climb

### Monitoring the climb phase

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 30 | PF | MCDU | should display the PERF CLB page to monitor the climb | climb | PRO-NOR-SRP-01-40 p.638 |
| 31 | PNF | MCDU | should display the F-PLN page: time, speed and altitude predictions, and matched or missed constraints | climb | PRO-NOR-SRP-01-40 p.638 |
| 32 | - | FMA vertical mode | CHECK CLB | NAV engaged | PRO-NOR-SRP-01-40 p.638 |
| 33 | - | FMA vertical mode | CHECK OP CLB | HDG/TRK engaged | PRO-NOR-SRP-01-40 p.638 |

- The ND (ROSE NAV or ARC) displays the lateral and vertical paths in the current AP/FD active modes. (PRO-NOR-SRP-01-40 p.638)

### FCU altitude against the next altitude constraint

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 34 | - | FCU ALT, case 1 | FCU altitude set above the next altitude constraint: the FMA and ND show the tactical situation (the text gives nothing more; the figure on p.639 was not viewed) | CLB mode engaged | PRO-NOR-SRP-01-40 p.639 |
| 35 | - | FCU ALT, case 2 | FCU altitude set at the next altitude constraint: the aircraft levels off automatically at this altitude | CLB mode engaged | PRO-NOR-SRP-01-40 p.640 |
| 36 | - | FCU ALT | SELECT the next constraint (if any) or the cruise FL | during the level-off (Position 4 in the figure), to resume the climb automatically when the waypoint is reached | PRO-NOR-SRP-01-40 p.641 |
| 37 | - | FCU ALT selector knob | PUSH to arm CLB mode | after step 36 | PRO-NOR-SRP-01-40 p.641 |

- Recommendation: to be sure not to miss the next constraint, select the FCU altitude to the next constraint. (PRO-NOR-SRP-01-40 p.642)

### Monitoring the constraints

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 38 | - | MCDU constraints | SPEED, ALTITUDE and TIME constraints can be checked on the MCDUs; each is preceded by a star: magenta = matched, amber = missed | | PRO-NOR-SRP-01-40 p.642 |
| 39 | - | Altitude constraint predicted missed | SET the FCU ALT to the next ALT CSTR; CHECK the level-off symbol (blue arrow) on the ND against the constraint waypoint; DECREASE the target speed until the constraint is met | | PRO-NOR-SRP-01-40 p.642-643 |
| 40 | - | Speed constraint | CHECK the SPD CSTR predictions on the MCDU (magenta or amber star) | | PRO-NOR-SRP-01-40 p.643 |
| 41 | - | "CHECK WEIGHT" message | see PRO-SUP-22-10 Other Abnormal Procedures (not read) | message displayed | PRO-NOR-SRP-01-40 p.643 |

- WHEN the aircraft is going to miss a speed constraint by more than 10 kt THEN the MCDU scratchpad shows "SPD ERROR AT WPT ----". (PRO-NOR-SRP-01-40 p.643)
- WHEN HDG/TRK is engaged THEN the guidance ignores every F-PLN constraint; if the crew disengages NAV, CLB reverts to OP CLB. (PRO-NOR-SRP-01-40 p.643)

### Speed selection

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 42 | - | SPD selector knob | TURN and PULL; the target speed turns blue on the PFD speed scale | a specific speed is required | PRO-NOR-SRP-01-40 p.644 |

- WHEN the speed is selected THEN the F-PLN page predictions assume it stays selected until the next SPD LIM or SPD CSTR, or the next phase, whichever comes first. (PRO-NOR-SRP-01-40 p.644)

### Immediate return to the origin airport

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 43 | - | SEC F-PLN | ACTIVATE, then DIR TO the appropriate waypoint | SEC F-PLN prepared for the return | PRO-NOR-SRP-01-40 p.644 |
| 44 | - | Lateral revision at the TO waypoint | PERFORM; ENTER the departure airport ident in the NEW DEST field and INSERT the temporary flight plan | SEC F-PLN not prepared | PRO-NOR-SRP-01-40 p.644-645 |
| 45 | - | Lateral revision at the new destination | PERFORM; SELECT APPR, STAR, VIA, TRANS and INSERT | after step 44 | PRO-NOR-SRP-01-40 p.645 |
| 46 | - | DIR TO | PERFORM to the suitable waypoint; ENTER QNH, WIND, MDA/MDH, LDG CONF; CHECK the RAD NAV page | when cleared to divert | PRO-NOR-SRP-01-40 p.645 |

## Cruise

### Reaching the cruise flight level

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 47 | - | FMA second column | CHECK that it displays "- - -" (aircraft at the cruise FL and at ECON CRZ MACH) | on reaching the cruise FL | PRO-NOR-SRP-01-50 p.646 |
| 48 | - | PROG key, cruise FL | PRESS; ENTER the current cruise flight level | the FMA does not show "- - -" at the assigned FL (ATC level lower than the preplanned FL entered on the PROG page) | PRO-NOR-SRP-01-50 p.646 |
| 49 | - | FCU speed selector knob | PRESS to activate the managed Mach | "SET SPD AUTO" (or "SET MANAGED SPD"; the body text prints "SET MANAGED SPEED") shows on the PFD and MCDU: climb flown in selected speed, cruise planned in managed | PRO-NOR-SRP-01-50 p.646-647 |

- WHEN the cruise FL is captured and Mach is stabilised for 2 min THEN the FMGS engages SOFT ALT mode, which lets the aircraft deviate +/- 50 ft from the target altitude to limit thrust variation and fuel consumption. (PRO-NOR-SRP-01-50 p.646)
- WHEN the FMA does not display "- - -" at the assigned FL THEN SOFT ALT does not engage and the predictions are computed at the preplanned FL. (PRO-NOR-SRP-01-50 p.646)
- WHEN the current cruise FL is above the preplanned FL THEN selecting it on the FCU updates the PROG page automatically. (PRO-NOR-SRP-01-50 p.646)

### PROG: navigation accuracy

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 50 | - | Navigation accuracy check | not required while GPS PRIMARY is available; otherwise check periodically in cruise | aircraft with GPS PRIMARY | PRO-NOR-SRP-01-50 p.647 |
| 51 | - | PROG page estimated accuracy (centre of the sixth line) | HIGH: FM position accurate enough for the EN ROUTE criteria. LOW: compare raw data from the tuned navaids with the FM position on the ND or PROG page. Compare periodically even when HIGH, to quantify the FM position error | GPS PRIMARY not available | PRO-NOR-SRP-01-50 p.647 |
| 52 | - | "NAV ACCUR DOWNGRAD" | same crosscheck | message on the MCDU | PRO-NOR-SRP-01-50 p.647 |
| 53 | - | Quick check | possible when the TO waypoint is a DME type (VOR/DME, VOR/TAC, DME, TAC); the method figure was not viewed; the full method is in the SOP and DSC-22_20-20-20 (not read) | | PRO-NOR-SRP-01-50 p.647 |
| 54 | - | DATA key, POSITION MONITOR page, "FREEZE" | SELECT; on the other MCDU select the GPS MONITOR page | raw data position and FM position disagree | PRO-NOR-SRP-01-50 p.648 |

### FUEL PRED and F-PLN: fuel predictions

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 55 | - | F-PLN waypoints, step altitudes, predicted winds | UPDATE periodically to keep the FMS predictions accurate | in addition to the SOP fuel management (PRO-NOR-SOP-15) | PRO-NOR-SRP-01-50 p.649 |
| 56 | - | FUEL PRED page, MIN DEST FOB | CHECK that it is meaningful (default ALTN + FINAL; ALTN, FINAL and MIN DEST FOB can be modified); update if not | beginning of CRZ, and after any change of destination or alternate | PRO-NOR-SRP-01-50 p.649 |
| 57 | - | F-PLN or FUEL PRED page, DEST EFOB | CHECK and MONITOR; adapt the flight strategy if necessary | | PRO-NOR-SRP-01-50 p.649 |
| 58 | - | "DEST EFOB BELOW MIN" | CHECK DEST EFOB; CHECK the FMS hypotheses (F-PLN waypoints, step altitudes, winds up to date); CHECK that MIN DEST FOB matches the fuel strategy; ADAPT the flight strategy | message on the MCDU | PRO-NOR-SRP-01-50 p.649-650 |

- WHEN the predicted EFOB at destination is below the MIN DEST FOB THEN the destination EFOB turns amber on the F-PLN, FUEL PRED, PERF (CLB, CRZ, DES) and REPORT pages, and after 2 min in the CRZ or DES phase the amber message "DEST EFOB BELOW MIN" shows in the scratchpad. If it was cleared and the EFOB is still below MIN, it comes back at the beginning of the descent phase. (PRO-NOR-SRP-01-50 p.649)

### PERF STEP ALTS: step climb or step descent

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 59 | - | PERF key, STEP ALTS prompt | SELECT (the prompt shows on the PERF page in cruise; STEP ALTS can also be called with a vertical revision at any cruise waypoint) | cruise | PRO-NOR-SRP-01-50 p.650 |
| 60 | - | Optimal step, step altitude or FL [1R] | WRITE the altitude or FL and ENTER it in [1R]; CHECK the FUEL and TIME SAVINGS on [5L] and [5R]; PUSH INSERT [6R] if adequate | optimal step (step climb only; at most one) | PRO-NOR-SRP-01-50 p.650 |
| 61 | - | UPDATE prompt [6R] | PRESS to refresh the optimum step | after insertion (it updates only when pressed) | PRO-NOR-SRP-01-50 p.650 |
| 62 | - | Geographic step [1L] to [4L] | WRITE position/altitude (or FL), where position is a waypoint or waypoint/distance (an along-track offset waypoint); ENTER in [1L] to [4L]; CHECK the predictions | up to four geographic steps | PRO-NOR-SRP-01-50 p.651 |
| 63 | - | Clearance and FCU altitude | REQUEST climb (or descent) clearance; ADJUST the FCU altitude to the STEP ALT and PUSH | reaching the step climb pseudo-waypoint (S/C), or S/D for a step descent | PRO-NOR-SRP-01-50 p.650-651 |

- The ND shows symbols for the start of climb (S/C) and top of climb (T/C); the MCDU shows the associated pseudo-waypoints. An optimum step can be converted into a geographic step by overwriting [1L]. (PRO-NOR-SRP-01-50 p.650)
- The initial geographic step point needs both a valid waypoint and an altitude. Position and altitude of an existing step can be changed independently, but not in one entry (change the position first, then the altitude). (PRO-NOR-SRP-01-50 p.651)
- WHEN the DIST/TIME field shows ABOVE MAX THEN the step altitude exceeds the MAX ALT; IGNORED: the start step point is less than 50 nm from the top of descent; STEP NOW: the aircraft is within 20 nm of the step point. (PRO-NOR-SRP-01-50 p.652)
- WHEN the aircraft overflies the step waypoint without starting the climb or descent THEN the system deletes the step ("STEP DELETED" in the scratchpad) and recomputes the predictions. A step is not deleted if the FCU altitude was only partly moved towards the step altitude. The flight phase stays cruise whenever a step is initiated. (PRO-NOR-SRP-01-50 p.652)
- For an altitude restriction at a waypoint less than 50 nm before the top of descent and below the CRZ FL, enter an altitude constraint rather than a step. (PRO-NOR-SRP-01-50 p.652)

### Immediate change of level in cruise (no step inserted)

- WHEN the FCU-selected altitude is above the previous CRZ FL THEN the CRZ FL on the PROG page changes to the new level. (PRO-NOR-SRP-01-50 p.653)
- WHEN the FCU-selected altitude is below the previous CRZ FL and the distance to DEST is more than 200 nm THEN the CRZ FL on the PROG page changes; at the start of the descent the Mach target is the managed Mach of the initial cruise FL, and on reaching the new level it switches to the Mach (or, past the crossover altitude, the speed) for the lower CRZ FL, which prevents exceeding VMO in the descent. (PRO-NOR-SRP-01-50 p.653)
- WHEN the FCU-selected altitude is below the previous CRZ FL and the aircraft is within 200 nm of its destination THEN the system activates the descent phase. (PRO-NOR-SRP-01-50 p.653)
- The pilot may reactivate the cruise phase by entering a new cruise flight level on the PROG page. (PRO-NOR-SRP-01-50 p.653)

### Preparation for descent and approach: F-PLN arrival revision

The preparation consists of entering PERF and WIND data, defining the lateral and vertical F-PLN, and checking the tuning (auto or manual) of the appropriate navaids, once the arrival information is received (PRO-NOR-SRP-01-50 p.653).

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 64 | - | Lateral revision at the destination | PERFORM | after receiving the arrival information | PRO-NOR-SRP-01-50 p.655 |
| 65 | - | ARRIVAL | SELECT | | PRO-NOR-SRP-01-50 p.655 |
| 66 | - | APPROACH, STAR, TRANSITION, VIA | SELECT (the pages sequence automatically as items are selected; NEXT PAGE brings up the APPR and STAR pages successively) | | PRO-NOR-SRP-01-50 p.655 |
| 67 | - | Temporary revision | CHECK, including the missed approach | | PRO-NOR-SRP-01-50 p.655 |
| 68 | - | INSERT [6R] | INSERT the temporary revision | | PRO-NOR-SRP-01-50 p.655 |
| 69 | - | Constraints on the ND | CHECK the speed and altitude constraints (CSTR pushbutton) | | PRO-NOR-SRP-01-50 p.655 |
| 70 | - | VERT REV page | ENTER any additional speed or altitude constraints; to avoid being too fast at the start of the approach a speed constraint can be inserted at the FAF | | PRO-NOR-SRP-01-50 p.655 |
| 71 | - | Flight plan | REVIEW using the approach chart | when all computations are completed | PRO-NOR-SRP-01-50 p.656 |

- WHEN the destination runway changes and the previously selected STAR is compatible with the new runway THEN the system selects that STAR automatically in the temporary F-PLN; any revision or constraint the crew entered on it is not transferred and must be re-entered. (PRO-NOR-SRP-01-50 p.656)
- Descent winds: see DSC-22_20-30-20-25 Wind - Temperature - QNH - General (not read). (PRO-NOR-SRP-01-50 p.656)

### PERF DES: managed descent speed preselection and cabin rate

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 72 | - | PERF key | PRESS | descent phase not yet active | PRO-NOR-SRP-01-50 p.657 |
| 73 | - | NEXT PHASE prompt | SELECT (DES page) | | PRO-NOR-SRP-01-50 p.657 |
| 74 | - | Descent speed | WRITE in the scratchpad and ENTER; the 3L field displays the imposed managed speed value | to replace the optimum descent speed with a speed, a Mach or both | PRO-NOR-SRP-01-50 p.656-657 |
| 75 | - | Cabin rate [4R] | WRITE the new cabin rate and ENTER it in [4R] | after PERF key | PRO-NOR-SRP-01-50 p.658 |

- WHEN a descent speed is preselected THEN the flight guidance computer uses it instead of the optimum speed to compute the descent profile; WHEN the system switches to the descent phase THEN the managed target speed is the entered speed, which can then be modified only with the FCU selector knob; in the descent phase the pilot cannot modify the managed speed again. (PRO-NOR-SRP-01-50 p.657)

### PERF APPR: approach data

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 76 | - | NEXT PHASE [6R] | SELECT on the PERF DES page to display the APPR page | | PRO-NOR-SRP-01-50 p.658 |
| 77 | - | QNH, TEMP, WIND | ENTER for the destination (wind in magnetic north reference) | | PRO-NOR-SRP-01-50 p.658 |
| 78 | - | Minimum, RADIO or BARO field | ENTER | | PRO-NOR-SRP-01-50 p.658 |
| 79 | - | LDG CONF, VAPP, TRANS ALT | CHECK and, if necessary, MODIFY (the FM-computed VAPP may be modified) | | PRO-NOR-SRP-01-50 p.659 |

- The PFD displays the entered BARO or RADIO minimum only when the distance to destination is less than 250 nm. (PRO-NOR-SRP-01-50 p.658)
- WHEN the approach page is not completed 180 nm from destination THEN the scratchpad shows "ENTER DEST DATA". (PRO-NOR-SRP-01-50 p.659)

### PERF GO AROUND: thrust reduction and acceleration altitudes

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 80 | - | NEXT PHASE | SELECT on the APPR page to display the GO AROUND page | | PRO-NOR-SRP-01-50 p.659 |
| 81 | - | THR RED ALT and ACC ALT | CHECK and, if necessary, MODIFY | | PRO-NOR-SRP-01-50 p.659 |

### RAD NAV and PROG: radio navaids for the approach

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 82 | - | Navaids for the approach | CHECK or SELECT the appropriate ones | | PRO-NOR-SRP-01-50 p.659 |
| 83 | - | ILS | autotuned for an ILS procedure | | PRO-NOR-SRP-01-50 p.659 |
| 84 | - | NDBs | ENTER manually | | PRO-NOR-SRP-01-50 p.659 |
| 85 | - | VOR/DME at the destination | ENTER it manually in the VOR field (RAD NAV page, inferred) and its identifier in the BRG/DIST field of the PROG page; this gives a permanent NAV accuracy check | the destination has a VOR/DME | PRO-NOR-SRP-01-50 p.659-660 |

- Cost index for long-range cruise: p.660 has a table of CILRC values by engine type (valid for CRZ FL = OPT ALT +/- 1 000 ft). Not extracted: the engine variant of the simulated aircraft is not stated.

## Descent

### Descent initiation

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 86 | - | FCU altitude | SELECT the altitude target | reaching the top of descent (T/D) | PRO-NOR-SRP-01-60 p.662 |
| 87 | - | FCU ALT selector knob | PUSH; DES mode engages | after step 86 | PRO-NOR-SRP-01-60 p.662 |
| 88 | - | FMA | CHECK the annunciators (vertical mode DES, inferred) | after step 87 | PRO-NOR-SRP-01-60 p.662 |

- The top of descent (T/D on the F-PLN page, symbol on the ND) is computed assuming the descent starts in DES mode with managed speed, with the profile built from all the vertical F-PLN data (ALT CSTR, ECON or AUTO MACH/SPD, SPD CSTR, SPD LIMIT) to reach VAPP at 1 000 ft AGL. (PRO-NOR-SRP-01-60 p.662)
- WHEN HDG (or TRACK) mode is engaged THEN the ND does not display the top of descent. (PRO-NOR-SRP-01-60 p.662)

### Monitoring the descent: DES mode engaged

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 89 | - | FCU altitude | SET the ATC-cleared altitude, considering the safe altitude; if the lowest safe altitude is higher than the cleared one, check with ATC; if confirmed, SET the safe altitude until it is safe to go to the cleared altitude | | PRO-NOR-SRP-01-60 p.662 |
| 90 | - | VDEV | MONITOR on the PFD and the PROG page | | PRO-NOR-SRP-01-60 p.662 |
| 91 | - | Speed change symbol (magenta ball) | MONITOR the speed change | managed speed, symbol reached | PRO-NOR-SRP-01-60 p.663 |
| 92 | - | FMA | MONITOR ALT*, ALT CST*, ALT, ALT CST | level symbols reached | PRO-NOR-SRP-01-60 p.663 |
| 93 | - | Predicted descent point after the next level-off | MONITOR | aircraft on the profile | PRO-NOR-SRP-01-60 p.663 |
| 94 | - | Descent speed | SELECT a speed higher than the upper limit, when possible | aircraft above the profile and holding the upper limit of the managed range | PRO-NOR-SRP-01-60 p.665 |
| 95 | - | Intercept symbol | MONITOR; when it reaches the next ALT CSTR waypoint "MORE DRAG" shows on the PFD (advisory: extend the speedbrakes to match the constraint) | aircraft above the profile | PRO-NOR-SRP-01-60 p.665 |
| 96 | - | Speed | SELECT an appropriate speed; RESUME managed speed when back on the descent path | a speed constraint is predicted to be missed by more than 10 kt | PRO-NOR-SRP-01-60 p.665 |
| 97 | - | Intercept symbol ([ ]) and next ALT CSTR | MONITOR on the ND, with any levelling off at the next ALT CSTR | aircraft below the profile | PRO-NOR-SRP-01-60 p.666 |
| 98 | - | OP DES mode | SELECT; then increase the target speed or extend the speedbrakes | ATC requires a higher rate of descent | PRO-NOR-SRP-01-60 p.667 |

- WHEN DES mode is engaged THEN NAV is engaged and the system takes all altitude and speed constraints into account; VDEV (PFD and PROG page) is the key monitoring parameter. (PRO-NOR-SRP-01-60 p.662)
- The aircraft is on the profile when within 50 ft of it: VDEV is close to zero and the system predicts it will match the constraints up to the next FCU-altitude level-off. A/THR adjusts thrust per segment and the first FMA column may display "THR IDLE" or "SPEED". (PRO-NOR-SRP-01-60 p.663)
- WHEN the aircraft is above the profile THEN VDEV is down on the PFD and positive on the PROG page; A/THR sets IDLE and the AP increases speed by calling for down elevator; at the upper limit of the managed speed range the aircraft diverges and holds that speed. (PRO-NOR-SRP-01-60 p.663-664)
- WHEN the aircraft is on or below the profile with speedbrakes out THEN the system adds thrust to stay on the profile within the speed target range: speedbrake extension raises the descent rate only if the aircraft is above the profile. (PRO-NOR-SRP-01-60 p.665)
- WHEN an altitude constraint is predicted to be missed by more than 250 ft THEN the vertical revision page shows "ALT ERROR" at the waypoint. (PRO-NOR-SRP-01-60 p.665)
- WHEN the aircraft is below the profile THEN VDEV is up on the PFD and negative on the PROG page and the system holds the target speed (managed or selected). Above both the descent speed limit altitude and the destination elevation +5 000 ft the FMGS holds V/S -1 000 ft/min; below either of them V/S -500 ft/min; until the altitude constraint is reached or the profile intercepted. (PRO-NOR-SRP-01-60 p.666)

### Monitoring the descent: OP DES, V/S or FPA mode engaged

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 99 | - | FCU altitude | SET as cleared by ATC, considering the safe altitude (same check with ATC and same safe altitude rule as step 89) | | PRO-NOR-SRP-01-60 p.668 |
| 100 | - | Speed target | MONITOR | speed change symbol reached | PRO-NOR-SRP-01-60 p.668 |
| 101 | - | FMA | MONITOR ALT*, ALT | level symbol reached | PRO-NOR-SRP-01-60 p.668 |
| 102 | - | ND energy circle (green arc along the current track, centred on the aircraft) | MONITOR | HDG or TRK mode engaged | PRO-NOR-SRP-01-60 p.668-669 |
| 103 | - | F-PLN page SPD/ALT constraint predictions | CHECK before re-engaging DES mode (they assume DES re-engages immediately) | HDG or TRK mode engaged | PRO-NOR-SRP-01-60 p.669 |

- WHEN OP DES, V/S or FPA is engaged THEN the aircraft is no longer guided on the descent profile and altitude constraints are disregarded: with NAV engaged the ND shows a white circle at waypoints with an altitude constraint (removed when NAV is disengaged); the PFD still shows VDEV for reference; the target altitude is always the FCU altitude (blue) and the ND level-off symbol is blue; with NAV engaged and managed speed the speed constraints are still considered. (PRO-NOR-SRP-01-60 p.667)
- VDEV stays available on the PFD in HDG mode and is useful while the crosstrack error is less than 5 nm. (PRO-NOR-SRP-01-60 p.669)
- WHEN the aircraft flies over the DECEL pseudo waypoint with NAV (or LOC*, LOC) engaged THEN it decelerates automatically for the approach; it does not do so otherwise. (PRO-NOR-SRP-01-60 p.669)

### EXPED: expedite descent (if installed)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 104 | - | EXPED pb | DEPRESS | ATC requires a rapid descent | PRO-NOR-SRP-01-60 p.669 |
| 105 | - | ALT selector knob | PUSH (or engage any other vertical mode) | to resume a normal descent | PRO-NOR-SRP-01-60 p.669 |

- WHEN EXPED is pressed THEN the flight guidance pitches the aircraft to acquire and hold 0.80/340 with a pitch rate producing no more than 0.15 g; it can initiate an emergency descent. (PRO-NOR-SRP-01-60 p.669)

### PROG: area and procedure RNP in the terminal area

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 106 | - | PROG page REQUIRED field | CLEAR or MODIFY a manually entered RNP value that does not match the RNP specified for the area (navigation or approach chart) (sentence garbled in the source, see Open questions) | MCDU message "AREA RNP IS XX.X" or "PROCEDURE RNP IS XX.X" | PRO-NOR-SRP-01-60 p.670 |

### Too steep path

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 107 | - | VDEV and predictions at the next CSTR waypoint | MONITOR | passing the first waypoint of the too steep path | PRO-NOR-SRP-01-60 p.671 |
| 108 | - | Speedbrakes | EXTEND, if required, before "MORE DRAG" shows | passing the first waypoint of the too steep path | PRO-NOR-SRP-01-60 p.671 |
| 109 | - | Holding pattern | CONSIDER, if necessary | | PRO-NOR-SRP-01-60 p.671 |

- WHEN the system predicts a too steep path THEN "TOO STEEP PATH AHEAD" shows on the MCDU scratchpad and TOO STEEP PATH on the F-PLN page. WHEN the aircraft crosses the first waypoint of the too steep path THEN the system computes a flyable descent profile (with an idle segment) and VDEV jumps because it refers to the new profile. (PRO-NOR-SRP-01-60 p.670)

### F-PLN: holding pattern

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 110 | - | F-PLN key | PRESS | a hold is required in the descent (it can be inserted manually) | PRO-NOR-SRP-01-60 p.672 |
| 111 | - | Lateral revision page | SELECT | | PRO-NOR-SRP-01-60 p.672 |
| 112 | - | HOLD prompt | SELECT | | PRO-NOR-SRP-01-60 p.672 |
| 113 | - | HOLDING data | CHECK, and MODIFY if necessary | | PRO-NOR-SRP-01-60 p.672 |
| 114 | - | Temporary F-PLN | CHECK and INSERT the holding pattern in it | | PRO-NOR-SRP-01-60 p.672 |
| 115 | - | Approach phase | activate manually (on the PERF page, see PRO-NOR-SRP-01-70 p.674) so that the managed target speed becomes VAPP and does not increase inappropriately | holding fix close to the DECEL pseudo waypoint with managed speed | PRO-NOR-SRP-01-60 p.672 |

### Manual termination

- Do not use DES mode when entering a leg with a manual termination (a track or heading with no termination, always part of a database procedure): the computed descent profile may not be adequate on such a leg. (PRO-NOR-SRP-01-60 p.673)

## Approach

### Initial approach: approach phase, speed, clearance

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 116 | - | Approach phase | ACTIVATE manually on the PERF page | HDG or TRK engaged, or flying a go-around, or an early deceleration is required | PRO-NOR-SRP-01-70 p.674 |
| 117 | - | Target speed | CHECK that managed speed is active: MONITOR the target speed | initial approach | PRO-NOR-SRP-01-70 p.675 |
| 118 | - | FCU speed selector knob | TURN and PULL to switch to selected speed; ADJUST the aircraft configuration accordingly | ATC requires a specific speed | PRO-NOR-SRP-01-70 p.676 |
| 119 | - | V/S or FPA mode | USE; MONITOR VDEV | ATC orders successive step descents down to the final approach flight path | PRO-NOR-SRP-01-70 p.676 |
| 120 | - | NAV accuracy | as required by the SOP; for a non-precision approach flown with the FLS function CHECK the FLS capability; with no GPS installed and no DME for the accuracy check use HIGH/LOW on the PROG page, counting "HIGH" as a positive crosscheck | | PRO-NOR-SRP-01-70 p.676 |
| 121 | - | F-PLN, RAD NAV, PERF APPR | MODIFY to agree with the latest clearance and landing information | ATC clearance | PRO-NOR-SRP-01-70 p.676 |

- WHEN the aircraft flies over the DECEL pseudo waypoint with NAV, LOC*, LOC, F-LOC* or F-LOC engaged THEN the approach phase activates automatically. (PRO-NOR-SRP-01-70 p.674)
- During the approach the autothrust limits the speed to that of the current configuration (GD, S, F, VAPP). (PRO-NOR-SRP-01-70 p.675)

### ILS: decelerated approach, APPR pushbutton, capability

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 122 | - | Technique | fly a decelerated approach with the AP/FDs, LOC and G/S modes and A/THR in SPEED mode (managed speed target recommended): the aircraft reaches 1 000 ft at VAPP, and the final descent path is usually intercepted with CONF 1 at S speed | ILS approach entered in the F-PLN | PRO-NOR-SRP-01-70 p.677 |
| 123 | - | APPR pushbutton (FCU) | DEPRESS to arm the APPR mode for the approach entered in the flight plan (LOC and G/S arm) | cleared by ATC and when appropriate (early selection is allowed) | PRO-NOR-SRP-01-70 p.677, p.680-681 |
| 124 | - | FMA | CHECK that it displays the correct capability for the intended approach (CAT 2 or CAT 3 for the intended ILS; "CAT 1" shows while the radio altimeter signals are invalid above 5 000 ft AGL) | below 5 000 ft AGL | PRO-NOR-SRP-01-70 p.678, p.681 |
| 125 | - | LOC capture | MONITOR: PFD and ND deviation indications must move toward the centre of the scale; do not arm LOC too early (false capture) | | PRO-NOR-SRP-01-70 p.682 |
| 126 | - | Glideslope | bring the aircraft onto the beam and SELECT an appropriate V/S to intercept (see PRO-NOR-SOP-18-C) | aircraft above the glideslope (G/S is not captured automatically from above) | PRO-NOR-SRP-01-70 p.681 |

- The approach must be stabilised at approach speed (minimum ground speed) in the landing configuration before 1 000 ft AGL. (PRO-NOR-SRP-01-70 p.677)
- WHEN the APPR pb is pressed THEN LOC and G/S arm or engage if: an ILS approach is entered in the F-PLN; or no approach (or only a runway) is in the F-PLN and an ILS is manually tuned on the RAD NAV page; or both RMPs are set to NAV and an ILS is selected. (PRO-NOR-SRP-01-70 p.678)
- WHEN a non-precision approach is selected in the active F-PLN and an ILS is tuned manually on RAD NAV THEN the MCDU and PFD display "CHECK APPR SELECTION": the guidance modes available with the APPR pb are APP NAV-FINAL. (PRO-NOR-SRP-01-70 p.677)
- LOC capture begins when the deviation is two dots or less and brings the aircraft onto the beam with a single overshoot even at a large intercept angle (a figure of intercept angle against distance keeps the overshoot under 1.5 dot, not viewed). ICAO requires normal capture within 10 nm and +/- 35 degrees of the course centreline; some ILS only just meet this and can give false captures outside these limits. (PRO-NOR-SRP-01-70 p.682)
- WHEN the aircraft reaches 700 ft RA with APPR mode (LOC and G/S) armed or engaged and at least one AP/FD engaged THEN the ILS frequency and course freeze in the receiver (MCDU or RMP changes have no effect); with managed speed the system also rejects PERF APPR changes (surface wind, landing configuration, VAPP) for speed guidance below that altitude. (PRO-NOR-SRP-01-70 p.681)
- WHEN the aircraft reaches 400 ft RA THEN LAND mode engages; it can only be disengaged by engaging GO AROUND mode. (PRO-NOR-SRP-01-70 p.681)
- WHEN both FMGCs fail THEN the RMPs back up the ILS tuning: select NAV on RMP 1 and RMP 2 first; either RMP controls the ILS; the PFD does not show the ILS DME (fly without DME, increase DH if necessary). (PRO-NOR-SRP-01-70 p.681)

### ILS: switch from a non-ILS to an ILS approach

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 127 | - | SEC F-PLN | prepare the ILS in advance: COPY the ACTIVE flight plan; REVISE the ARRIVAL (insert the ILS approach and the applicable STAR/VIA); on RAD NAV TUNE the ILS manually; REVISE the PERF APPR page | an ILS approach may become possible while a non-ILS is scheduled, time permitting | PRO-NOR-SRP-01-70 p.683 |
| 128 | - | SEC F-PLN | ACTIVATE and adjust; follow the subsequent standard procedures | ATC changes the clearance from non-ILS to ILS and an SEC F-PLN is prepared | PRO-NOR-SRP-01-70 p.683 |
| 129 | - | Primary F-PLN ARRIVAL | REVISE, inserting the ILS approach; REVISE the PERF APPR page; follow the subsequent standard procedures | ATC changes the clearance and no SEC F-PLN is prepared | PRO-NOR-SRP-01-70 p.683 |
| 130 | - | RAD NAV, ILS pushbutton, EIS CONTROL panel | manually TUNE the ILS and CHECK that "CHECK APPR SELECTION" comes up; press the ILS pushbutton and select ROSE ILS; fly with HDG, V/S or TRK, FPA modes | the ILS is flown without revising the arrival (a non-ILS stays in the primary F-PLN) | PRO-NOR-SRP-01-70 p.683 |

- WHEN a non-ILS approach is still in the primary F-PLN and the APPR pb is pressed THEN LOC and G/S modes are not available. (PRO-NOR-SRP-01-70 p.683)

### ILS: autoland

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 131 | - | FMA | CHECK the aircraft capability (CAT 2 or CAT 3) for the intended ILS approach; MONITOR the radio automatic callout | | PRO-NOR-SRP-01-70 p.678 |
| 132 | - | FMA "LAND", ILS course | CHECK; if LAND is not displayed or the course is not correct, do not autoland (go around if the visual references are not sufficient) | at 350 ft RA | PRO-NOR-SRP-01-70 p.678 |
| 133 | - | FMA "FLARE" | CHECK | between 50 and 40 ft RA | PRO-NOR-SRP-01-70 p.678 |
| 134 | - | FMA "IDLE" | CHECK, and that A/THR starts to reduce thrust toward IDLE | at about 30 ft RA | PRO-NOR-SRP-01-70 p.678 |
| 135 | - | Thrust levers | MOVE to IDLE; the autothrust disconnects | at 10 ft, on the "RETARD" callout | PRO-NOR-SRP-01-70 p.678 |
| 136 | - | FMA "ROLL OUT" | CHECK | at touchdown | PRO-NOR-SRP-01-70 p.678 |
| 137 | - | Autopilot | DISCONNECT | at the end of the rollout | PRO-NOR-SRP-01-70 p.679 |

- WHEN the AP is not disconnected at the end of the rollout and the nosewheel steering handwheel is used to taxi off THEN the AP tries to steer back to the runway centreline if the handwheel is released and the heading is less than 20 degrees off it, and disconnects automatically at 20 degrees or more. (PRO-NOR-SRP-01-70 p.679)
- With a tailwind during an automatic rollout, manual braking without delay or automatic braking is recommended for centreline tracking. (PRO-NOR-SRP-01-70 p.678)

### ILS: manual landing

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 138 | - | Autopilots | DISCONNECT; SPEED mode remains engaged | at DH | PRO-NOR-SRP-01-70 p.679 |
| 139 | - | Thrust levers | MOVE to IDLE if they are not already there (the A/THR disconnects) | at 20 ft, on the "RETARD" automatic callout | PRO-NOR-SRP-01-70 p.679 |
| 140 | - | FMA "ROLL OUT" and PFD yaw bar | appear | at touchdown | PRO-NOR-SRP-01-70 p.679 |

- The "RETARD" callout is only a reminder when the landing is manual. (PRO-NOR-SRP-01-70 p.679)

### Task sharing and callouts: CAT I approach and landing

Anytime a precision approach is flown the PNF announces a parameter exceedance (p.684). LIM-22-20 holds the CAT I, II and III limitations (not read).

| Trigger | Who | Callout | Reply | Ref |
|---|---|---|---|---|
| 350 ft AGL (or RA) | PF | checks the ILS course on the PFD; announces "LAND" when displayed on the FMA | | PRO-NOR-SRP-01-70 p.685 |
| Decision Altitude (DH if QFE) +100 ft | PNF | monitors the auto callout or announces "ONE HUNDRED ABOVE" (see note 1) | | PRO-NOR-SRP-01-70 p.685 |
| Decision Altitude (DH if QFE) | PNF | monitors the auto callout or announces "MINIMUM" (see note 1) | | PRO-NOR-SRP-01-70 p.685 |
| external visual references sufficient | PF | "CONTINUE" | | PRO-NOR-SRP-01-70 p.685 |
| automatic landing not performed | PF | disconnects the APs and performs the landing | | PRO-NOR-SRP-01-70 p.685 |
| manual landing | PNF | monitors the auto callouts or announces as appropriate: 300 ft, 200 ft, 100 ft, 50 ft, 30 ft, 20 ft, 10 ft | | PRO-NOR-SRP-01-70 p.685 |
| "RETARD" annunciation | PF | retards the thrust levers to IDLE if not yet done | | PRO-NOR-SRP-01-70 p.685 |
| external visual references not sufficient | PF | "GO AROUND, FLAPS" and executes | | PRO-NOR-SRP-01-70 p.685 |
| automatic landing performed | PF/PNF | follow the CAT III without DH task sharing from 40 ft RA to touchdown | | PRO-NOR-SRP-01-70 p.685 |

Note 1: the CAT I minimum (DH or DA) is always BARO-referenced and must be entered in the BARO field of the PERF APPR page. Pin programming lets the operator select the callouts. (PRO-NOR-SRP-01-70 p.685)

PNF exceedance announcements, precision approach (p.684):

| Trigger | Who | Callout | Reply | Ref |
|---|---|---|---|---|
| glide beam capture: pitch below -2.5 degrees or above +10 degrees (nose up); V/S above +500 ft/min or below -1 250 ft/min | PNF | announces that the parameter is exceeded (no wording printed) | | PRO-NOR-SRP-01-70 p.684 |
| final approach: speed below target -5 kt or above target +10 kt | PNF | "SPEED" | | PRO-NOR-SRP-01-70 p.684 |
| final approach: pitch below -2.5 degrees or above 10 degrees | PNF | "PITCH" | | PRO-NOR-SRP-01-70 p.684 |
| final approach: bank above 7 degrees | PNF | "BANK" | | PRO-NOR-SRP-01-70 p.684 |
| final approach: descent rate above 1 000 ft/min | PNF | "SINK RATE" | | PRO-NOR-SRP-01-70 p.684 |
| final approach: too much LOC or GLIDE deviation | PNF | "LOCALIZER" or "GLIDE" | | PRO-NOR-SRP-01-70 p.684 |

- If the crew suspects the AP guidance is not effective they use the instinctive disconnect pushbutton or perform an automatic go-around. (PRO-NOR-SRP-01-70 p.684)

### CAT II and CAT III task sharing (not used in the scenario)

- CAT II or III may be flown if: the FMA displays the category, the required systems and functions are operative, the airport is approved, and the crew is qualified. For CAT III, AUTO CALL OUT RA and A/THR in SPEED mode are mandatory; AUTO CALL OUT is not mandatory for CAT 2 (the PNF may do it). (PRO-NOR-SRP-01-70 p.684)
- CAT II: PF checks the ILS course, starts outside scanning and announces "LAND" at 350 ft RA. PNF: "ONE HUNDRED ABOVE" at DH +100 ft and "MINIMUM" at DH (monitor the auto callout or announce); callouts 200, 100, 50, 30, 20 ft in a manual landing; "RETARD" auto callout at 10 ft if LAND mode is engaged with one or two APs, otherwise announced at 20 ft. PF "CONTINUE" or "GO-AROUND, FLAPS". (PRO-NOR-SRP-01-70 p.685-686)
- CAT III with DH: as CAT II to "MINIMUM" (auto callouts "HUNDRED ABOVE" and "MINIMUM"); PNF checks FLARE at 40 ft RA and announces; monitors auto callouts at 30 ft; at 10 ft RA auto "RETARD", PF retards both levers to IDLE; at touchdown PNF checks ROLL OUT, spoilers, reverse green, deceleration and announces, and announces 70 kt; PF selects and controls reverse and disengages the APs at the end of the rollout (leaving the runway at the latest). (PRO-NOR-SRP-01-70 p.686-687)
- CAT III without DH: same flare and landing items; at 100 ft RA PF says "CONTINUE" if no failure is detected; enter "NO" in the DH field of the MCDU to avoid false "HUNDRED ABOVE" or "MINIMUM" auto callouts. (PRO-NOR-SRP-01-70 p.687)
- The failure tables for CAT II/III (above 1 000 ft p.690-691; below 1 000 ft p.692-694) were not extracted (see Open questions).

### Landing categories and warnings

- WHEN the landing capability is computed THEN each FMGC computes its own category (CAT1, CAT2, CAT3 single, CAT3 dual) and displays it on the FMAs; a downgrade sounds a triple click aural warning. (PRO-NOR-SRP-01-70 p.688)
- WHEN the aircraft is below 100 ft RA THEN the FMGS freezes the landing capability until LAND mode disengages or both APs are off; a failure below 100 ft does not change the category. (PRO-NOR-SRP-01-70 p.688)
- WHEN LAND or FLARE is green on the FMA with at least one AP engaged, below 200 ft RA, and the APs are lost, or the aircraft gets too far off the beam (LOC or G/S flash on the PFD), or the LOC signal is lost above 15 ft or the glide signal above 100 ft, or the two radio altimeters differ by more than 15 ft, THEN the red AUTOLAND light comes on and the autoland must be discontinued. (PRO-NOR-SRP-01-70 p.689)
- WHEN the G/S deviation exceeds 1 dot (above 100 ft RA) or the LOC deviation exceeds 1/4 dot (above 15 ft RA) THEN the LOC and G/S scales flash on the PFD and the ND ROSE ILS. (PRO-NOR-SRP-01-70 p.689)
- WHEN both the localizer and glideslope receivers fail THEN red LOC and G/S flags show (ILS pb pressed green) and the scales leave the PFD; if LOC or G/S are engaged with an AP/FD engaged the AP disengages and the FD reverts to HDG-V/S or TRK-FPA. (PRO-NOR-SRP-01-70 p.689)
- WHEN the LOC or G/S transmitter fails after capture THEN the index is lost and the scales and FD bar flash. Above 200 ft RA a failure shorter than 7 s keeps LOC, G/S or LAND on the FMA and the APs can regain them; longer, the AP disengages and the FD reverts to basic modes. Below 200 ft RA the AUTOLAND warning appears and the crew goes around (if visual references are insufficient) with one or two APs engaged. (PRO-NOR-SRP-01-70 p.690)

### RAD NAV: back-course localizer approach

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 141 | - | ND | fly with the ND in ILS rose mode | back-course localizer approach | PRO-NOR-SRP-01-70 p.694 |
| 142 | - | RAD NAV key | PRESS | | PRO-NOR-SRP-01-70 p.694 |
| 143 | - | ILS IDENT | ENTER; if the ILS is in the database the system tunes the frequency and the front course (may trigger "RWY/ILS MISMATCH": disregard it) | | PRO-NOR-SRP-01-70 p.695 |
| 144 | - | Frequency and FRONT CRS (CRS field) | SET | ILS not in the database | PRO-NOR-SRP-01-70 p.695 |
| 145 | - | EFIS control panel | SELECT ILS ROSE mode (shows the correct LEFT/RIGHT beam deviation) | ILS not in the database | PRO-NOR-SRP-01-70 p.695 |
| 146 | - | FD | may be used with TRK-FPA or HDG-V/S | | PRO-NOR-SRP-01-70 p.695 |

- CAUTION: do not select the ILS with the LS pushbutton (the PFD shows reverse deviations); do not arm LOC or APPR; do not select the LS pushbutton on the ISIS (it shows the LOC deviations the wrong way). (PRO-NOR-SRP-01-70 p.695)

## Go-around

### PERF GO AROUND page and phase behaviour (p.696 figure read as an image)

Page as drawn ("PERF PAGE, GO-AROUND PHASE ACTIVE", example data): [5L] THR RED/ACC (1500/2000), [5R] ENG OUT ACC (2000), [6L] label ACTIVATE over the prompt `<APPR PHASE`, [6R] label NEXT over `PHASE>`. Keys [4L] and [4R] are drawn but their lines are cropped. The figure legend reads: "ACTIVATE THE APPROACH PHASE MANUALLY / THIS WILL SWITCH THE MANAGED SPEED TO APPROPRIATE SPEED (S,F,VAPP,VAPP TARGET)" and points at [6L]. (PRO-NOR-SRP-01-80 p.696)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 147 | - | Thrust levers | SET to TOGA: this engages the GO-AROUND phase and the go-around modes | at least CONF 1 selected | PRO-NOR-SRP-01-80 p.696 |
| 148 | - | FCU HDG/TRK window, HDG/TRK knob | SET the heading or track; PULL the knob to engage the mode on the preset value | when necessary; the preset works when LOC*, LOC, LAND, FINAL or GA is engaged | PRO-NOR-SRP-01-80 p.696 |

- WHEN the thrust levers are set to TOGA with at least CONF 1 THEN the GO-AROUND phase and modes engage and the previously flown approach is automatically strung back into the flight plan at the end of the missed approach procedure. (PRO-NOR-SRP-01-80 p.696)
- WHEN the aircraft is in the GO-AROUND phase THEN the system makes no predictions, so CLB and DES modes are not available and the crew must monitor the constraints; the managed speed is Green Dot. (PRO-NOR-SRP-01-80 p.696)
- WHEN the aircraft leaves the GO-AROUND phase THEN all predictions and modes become available again. (PRO-NOR-SRP-01-80 p.696)
- WHEN the approach phase is activated on the PERF GO AROUND page ([6L]) THEN the managed speed switches to the appropriate speed (S, F, VAPP, VAPP TARGET). (PRO-NOR-SRP-01-80 p.696)

### Task sharing during a go-around (p.699 figure read as an image)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 149 | PF | Go-around call and thrust | announce "GO AROUND, FLAPS"; simultaneously set the thrust levers to TOGA | go-around decision | PRO-NOR-SRP-01-80 p.699 |
| 150 | PNF | Flaps and engines | retract the flaps one step; monitor the engine parameters | after the call | PRO-NOR-SRP-01-80 p.699 |
| 151 | PF | Flight path | monitor | | PRO-NOR-SRP-01-80 p.699 |
| 152 | - | FMA after TOGA (figure) | column 1 "TOGA"; column 2 "SRS" with "ALT" on the line below; column 3 "GA TRK"; column 5 "AP1+2", "FD1" (faded in the figure), "A/THR" in BLUE | after step 149 | PRO-NOR-SRP-01-80 p.699 |
| 153 | PNF | Positive climb | announce "POSITIVE CLIMB" | rate of climb positive | PRO-NOR-SRP-01-80 p.699 |
| 154 | PF | Landing gear | announce "GEAR UP" | rate of climb positive | PRO-NOR-SRP-01-80 p.699 |
| 155 | PNF | Landing gear | retract the gear and confirm "GEAR UP" | after step 154 | PRO-NOR-SRP-01-80 p.699 |
| 156 | PF | Thrust levers | SET to the CL detent | CLB flashes on the FMA | PRO-NOR-SRP-01-80 p.699 |
| 157 | PF | FCU HDG/TRK selector knob | PUSH, or TURN and PULL, according to the ATC clearance | CLB flashes on the FMA | PRO-NOR-SRP-01-80 p.699 |
| 158 | - | FMA after steps 156-157 (figure, HDG case) | column 1 "CLB"; column 2 "SRS" with "ALT" below; column 3 "HDG"; column 5 "AP1", "FD1" (faded), "A/THR" in WHITE | after steps 156-157 | PRO-NOR-SRP-01-80 p.699 |
| 159 | PF | Target speed | monitor that it increases to Green Dot | at the go-around acceleration altitude | PRO-NOR-SRP-01-80 p.699 |
| 160 | - | FMA at the acceleration altitude (figure, HDG case) | column 1 "CLB"; column 2 "OP CLB" with "ALT" below; column 3 "HDG"; column 5 "AP1", "FD1" (faded), "A/THR" | at the go-around acceleration altitude | PRO-NOR-SRP-01-80 p.699 |
| 161 | PF | Altitude selector knob | CHECK and PULL to engage OP CLB; the speed target then increases to Green Dot | the speed target does not increase to Green Dot | PRO-NOR-SRP-01-80 p.699 |
| 162 | PF | Flaps | retract on schedule | | PRO-NOR-SRP-01-80 p.699 |

### Missed approach: try again

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 163 | - | Flight plan, target speed | the flight plan has all the data needed for the missed approach; Green Dot is the target speed | the pilot intends to fly another approach to the destination | PRO-NOR-SRP-01-80 p.697 |
| 164 | - | NAV mode, or HDG selector knob | ENGAGE NAV, or TURN and PULL the HDG selector knob to set a heading (HDG, TRK or NAV can only be engaged above 100 ft) | cleared by ATC to follow the missed approach procedure | PRO-NOR-SRP-01-80 p.698 |
| 165 | - | PERF GO AROUND page, [6L] `<APPR PHASE` (label ACTIVATE) | ACTIVATE the approach phase | entering the initial approach area | PRO-NOR-SRP-01-80 p.696, p.698 |

- WHEN the approach phase is not activated THEN the managed approach speed is not available, the system furnishes no predictions and the BARO/RADIO minima do not show on the PFD. (PRO-NOR-SRP-01-80 p.698)

### Missed approach: divert

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 166 | - | ALTN | ENABLE, preferably at the TO waypoint | the crew decides to divert to the alternate | PRO-NOR-SRP-01-80 p.698 |
| 167 | - | DIRECT TO | PERFORM to the waypoint | cleared to a waypoint | PRO-NOR-SRP-01-80 p.698 |

- WHEN a DIRECT TO is performed after the divert is set up THEN the system reverts to the CLB phase and changes the target speed from Green Dot to the initial speed; it sets the CRZ FL to the defaulted alternate CRZ FL (FL 220 or 310) and keeps the previous cost index; the pilot may adjust these. (PRO-NOR-SRP-01-80 p.698)
- A diversion can also start by entering a NEW DEST on the LAT REV page at the TO waypoint, or with the secondary F-PLN if prepared (DSC-22_20-60-30, not read). (PRO-NOR-SRP-01-80 p.698)

### Second approach to the destination (ILS after the RNP go-around): steps assembled from the pages above

The FCOM prints each step but not their order relative to each other; the order here is inferred from the printed triggers.

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 168 | - | Go-around phase | TOGA engages it; the missed approach becomes the active F-PLN (managed speed Green Dot, no predictions) | at the go-around | PRO-NOR-SRP-01-80 p.696 |
| 169 | - | NAV or HDG | ENGAGE NAV, or TURN and PULL HDG, above 100 ft | cleared to follow the missed approach | PRO-NOR-SRP-01-80 p.698 |
| 170 | - | Primary F-PLN ARRIVAL | REVISE, inserting the ILS approach; REVISE the PERF APPR page; follow the subsequent standard procedures (page 683 describes it for a switch made in the approach phase) (inferred order) | ATC changes the clearance to the ILS | PRO-NOR-SRP-01-70 p.683 |
| 171 | - | PERF GO AROUND page, [6L] `<APPR PHASE` | ACTIVATE (inferred order relative to step 170) | entering the initial approach area | PRO-NOR-SRP-01-80 p.698 |
| 172 | - | RAD NAV | the ILS is autotuned for an ILS procedure in the F-PLN; tune it manually if needed | ILS approach | PRO-NOR-SRP-01-50 p.659, PRO-NOR-SRP-01-70 p.683 |
| 173 | - | APPR pushbutton | DEPRESS when cleared by ATC to arm LOC and G/S (needs the ILS entered in the F-PLN, step 170) | cleared for the ILS | PRO-NOR-SRP-01-70 p.677-678 |

## FMGS phase transitions (summary of lines above)

- WHEN the aircraft reaches the acceleration altitude after takeoff THEN the vertical phase switches to climb and CLB engages. (PRO-NOR-SRP-01-30 p.631)
- WHEN the cruise FL is reached THEN the FMA second column shows "- - -" at ECON CRZ MACH, and SOFT ALT engages 2 min after capture with Mach stabilised. (PRO-NOR-SRP-01-50 p.646)
- WHEN the aircraft reaches the top of descent THEN the crew selects the altitude target and pushes the ALT knob, and DES mode engages. WHEN the FCU altitude is set below the previous CRZ FL within 200 nm of destination THEN the descent phase activates. (PRO-NOR-SRP-01-60 p.662, PRO-NOR-SRP-01-50 p.653)
- WHEN the aircraft flies over the DECEL pseudo waypoint with NAV, LOC*, LOC, F-LOC* or F-LOC engaged THEN the approach phase activates and the aircraft decelerates; with HDG or TRK engaged, in a go-around, or for an early deceleration, the approach phase is activated manually on the PERF page. (PRO-NOR-SRP-01-70 p.674, PRO-NOR-SRP-01-60 p.669)
- WHEN the thrust levers go to TOGA with at least CONF 1 THEN the GO-AROUND phase engages; WHEN ACTIVATE APPR PHASE is selected on the PERF GO AROUND page THEN the managed speed returns to S, F, VAPP or VAPP TARGET and predictions and the BARO/RADIO minima come back. (PRO-NOR-SRP-01-80 p.696, p.698)
- WHEN a DIRECT TO is made after ENABLE ALTN in the go-around phase THEN the phase reverts to CLB. (PRO-NOR-SRP-01-80 p.698)
- Pseudo-waypoints and symbols named: T/D (F-PLN and ND, p.662), (SPD) (LIM) pseudo-waypoint (p.601, p.627), S/C, S/D and T/C (step points, p.650-651), DECEL (p.669, p.672, p.674), level-off symbol (blue arrow, p.643), intercept symbol ([ ], p.666), speed change symbol (magenta ball, p.663), energy circle (green arc, p.668).

## Limits and criteria

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| NAV engagement | at 30 ft if armed, else RWY TRK | takeoff | PRO-NOR-SRP-01-30 p.628-629 |
| AP engagement | at 100 ft; blocked for 5 s after lift-off | takeoff | PRO-NOR-SRP-01-30 p.629 |
| Pitch with no FD | 15 degrees initial climb | takeoff without FDs | PRO-NOR-SRP-01-30 p.634 |
| V/S engagement without V2 | 5 s after lift-off | takeoff with no V2 | PRO-NOR-SRP-01-30 p.635 |
| Missed speed constraint | more than 10 kt: "SPD ERROR AT WPT ----" | climb | PRO-NOR-SRP-01-40 p.643 |
| Missed altitude constraint | more than 250 ft: "ALT ERROR" | descent | PRO-NOR-SRP-01-60 p.665 |
| SOFT ALT | +/- 50 ft; 2 min after FL capture and Mach stabilised | cruise | PRO-NOR-SRP-01-50 p.646 |
| "DEST EFOB BELOW MIN" | after 2 min in CRZ or DES; again at the start of descent | cruise | PRO-NOR-SRP-01-50 p.649 |
| Geographic steps | up to four; IGNORED if the start point is less than 50 nm from T/D; STEP NOW within 20 nm | cruise | PRO-NOR-SRP-01-50 p.650-652 |
| CRZ FL change, FCU below previous CRZ FL | CRZ FL changes if DEST is more than 200 nm away; descent phase activates within 200 nm | cruise | PRO-NOR-SRP-01-50 p.653 |
| "ENTER DEST DATA" | approach page not completed at 180 nm from destination | cruise | PRO-NOR-SRP-01-50 p.659 |
| BARO/RADIO minimum on the PFD | only within 250 nm of destination | cruise, descent | PRO-NOR-SRP-01-50 p.658 |
| On the descent profile | within 50 ft of it | descent | PRO-NOR-SRP-01-60 p.663 |
| V/S below the profile | -1 000 ft/min above both the descent speed limit altitude and destination elevation +5 000 ft; -500 ft/min below either | descent | PRO-NOR-SRP-01-60 p.666 |
| VDEV usable in HDG | crosstrack error less than 5 nm | descent | PRO-NOR-SRP-01-60 p.669 |
| EXPED | 0.80/340; pitch rate at most 0.15 g | descent | PRO-NOR-SRP-01-60 p.669 |
| Managed speed in approach | limited to the speed of the current configuration (GD, S, F, VAPP) | approach | PRO-NOR-SRP-01-70 p.675 |
| Stabilisation | at approach speed (minimum ground speed) in the landing configuration before 1 000 ft AGL | approach | PRO-NOR-SRP-01-70 p.677 |
| Radio altimeter validity | may be invalid above 5 000 ft AGL (FMA shows CAT 1) | ILS | PRO-NOR-SRP-01-70 p.681 |
| LOC capture start | deviation two dots or less | ILS | PRO-NOR-SRP-01-70 p.682 |
| ILS data lock | 700 ft RA, APPR armed or engaged, at least one AP/FD | ILS | PRO-NOR-SRP-01-70 p.681 |
| LAND engagement | 400 ft RA (check at 350 ft RA) | ILS | PRO-NOR-SRP-01-70 p.681, p.678 |
| FLARE, IDLE, RETARD | FLARE 50-40 ft RA; IDLE about 30 ft RA; RETARD at 10 ft (autoland) or 20 ft (manual) | landing | PRO-NOR-SRP-01-70 p.678-679 |
| Landing capability frozen | below 100 ft RA | autoland | PRO-NOR-SRP-01-70 p.688 |
| AUTOLAND warning | below 200 ft RA; radio altimeters differ by more than 15 ft; LOC lost above 15 ft; glide lost above 100 ft | autoland | PRO-NOR-SRP-01-70 p.689 |
| Beam deviation warning | G/S more than 1 dot above 100 ft RA; LOC more than 1/4 dot above 15 ft RA | ILS | PRO-NOR-SRP-01-70 p.689 |
| Transmitter failure | above 200 ft RA a failure under 7 s keeps the modes | ILS | PRO-NOR-SRP-01-70 p.690 |
| AP at the end of the rollout | disconnects if heading is 20 degrees or more off the centreline | after autoland | PRO-NOR-SRP-01-70 p.679 |
| Go-around engagement | TOGA with at least CONF 1; HDG, TRK or NAV only above 100 ft | go-around | PRO-NOR-SRP-01-80 p.696, p.698 |
| Alternate CRZ FL after DIRECT TO | FL 220 or 310 (default) | divert | PRO-NOR-SRP-01-80 p.698 |

## Open questions

- No RNP APCH, FINAL APP or LNAV/VNAV procedure exists in PRO-NOR-SRP-01-70 of this edition. For the scenario's RNP approach in FINAL APP use `docs/extracts/approach/rnp-apch.md` (FCOM PRO-SPO-51 and SOP-18, present in the working tree when this was written) and `docs/extracts/approach/npa-rnp.md` (FCTM); neither was read for this extract. The only FMS hooks here are "CHECK APPR SELECTION" and "APP NAV-FINAL" (p.677, p.683), the heading preset with FINAL engaged (p.696), F-LOC and the FLS capability check (p.674, p.676).
- Figures not viewed (image cap of 4; p.696 and p.699 were viewed, p.698 turned out to hold no figure): p.633 normal takeoff profile, p.639-641 climb FMA/ND cases, p.646 cruise FMA, p.654-656 F-PLN revision pages, p.657-659 PERF DES, APPR and GO AROUND pages, p.662-668 descent figures, p.674-677 initial and decelerated approach, p.680 standard ILS automatic approach, p.682 intercept graph, p.697 try again. The FMA states for takeoff and the ILS approach (LOC*, G/S*, LAND...) are therefore only those the text prints. Worth a follow-up reading of p.633, p.680 and p.697 if the FMA sequences are needed.
- CAT II and CAT III failure tables (p.690-691 in the text layer, p.692-694 figure-only) were not extracted; the scenario ILS is CAT I.
- p.699 figure: the "ALT" line under SRS is read as the armed altitude mode (colour not distinguishable); "FD1" is drawn faded; only the A/THR colour (blue, then white) is labelled. The order POSITIVE CLIMB, GEAR UP, gear retraction comes from the layout of the figure. The figure shows HDG after the CLB flash; NAV is the alternative when the HDG/TRK knob is pushed and its FMA is not drawn.
- Second approach after the go-around: p.698 says to activate the approach phase on PERF GO AROUND when entering the initial approach area; p.683 covers switching from a non-ILS to an ILS only in the approach phase. The FCOM does not say how the strung-back RNP approach is replaced by the ILS after a go-around (which LAT REV waypoint, whether the ARRIVAL page is reachable in the GO-AROUND phase) or the order of ACTIVATE APPR PHASE against the ARRIVAL revision. Steps 168-173 are assembled and their order is inferred.
- p.670 sentence on "AREA RNP IS XX.X" and "PROCEDURE RNP IS XX.X" is garbled in the source; step 106 is a reading of it. The line key of the REQUIRED field is not printed.
- p.629 prints "CLB" flashing in the first FMA column at the thrust reduction altitude, p.634 prints "LVR CLB" flashing in the FD-failure case; both copied as printed (the SOP extract may give the exact FMA text). The FMA text for DES is not printed (step 88 marks it inferred).
- p.662 prints "(F/D)" after "top of descent"; taken as the T/D symbol and ignored.
- The PERF page that carries the "approach phase" activation before a go-around (p.674, p.672 say only "PERF page") is not named; the PERF GO AROUND prompt is [6L] (p.696 figure).
- p.679 manual landing says "At DH: DISCONNECT the APs". The plan says "AP off near the minimum"; no earlier height is printed, and the OM-A (not available) may set one. Other OM-dependent items: stabilisation gate (p.677 says 1 000 ft AGL), the choice of automatic callouts (pin programming, p.685), and the CAT I minimum entry in the BARO field (p.685).
- Cost index table for long-range cruise (p.660) not extracted (engine variant not stated).
- Cross-references named but not read: DSC-22_20-20-20 (accuracy, p.647), DSC-22_20-30-20-25 (winds, p.656), DSC-22_20-60-30 (diversion, p.698), PRO-SUP-22-10 ("CHECK WEIGHT", p.643), PRO-NOR-SOP-15 (fuel, p.649), PRO-NOR-SOP-18-C (G/S from above, p.681), LIM-22-20 (CAT limitations, p.684).
