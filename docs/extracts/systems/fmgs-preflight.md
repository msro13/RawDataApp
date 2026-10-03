---
topic: systems/fmgs-preflight
sources:
  - doc: fcom
    section: PRO-NOR-SRP-01-05
    pages: 590-591
    revision: "15 FEB 13 (page footer; block ident 09 OCT 12; A318/A319/A320/A321, For A/C: 18-CMHE, applicable to ALL)"
  - doc: fcom
    section: PRO-NOR-SRP-01-10
    pages: 592-619
    revision: "15 FEB 13 (page footer; block idents 09 DEC 09 to 09 OCT 12)"
  - doc: fcom
    section: PRO-NOR-SRP-01-15
    pages: 620-623
    revision: "30 MAY 12 (page footer; block idents 09 DEC 09 and 22 MAY 12)"
  - doc: fcom
    section: PRO-NOR-SRP-01-20
    pages: 624-627
    revision: "15 FEB 13 (page footer; block idents 22 MAY 12 and 09 OCT 12)"
status: draft
---

# FMGS use by the crew: preflight (FCOM Systems Related Procedures - FMS)

Cockpit preparation, before pushback or start, and taxi. The chapter amplifies the SOP (same chapters and paragraph titles, PRO-NOR-SRP-01-05 p.590). Its worked example is the FCOM's own flight plan (LFBO 15R to EGLL 27R, flight AI101), not EGKK to EGSS.

Notation and reading notes:
- `[1L]`, `[6R]`... are line select keys exactly as the text prints them. None was added from memory; the PERF TAKE OFF layout comes from the p.627 figure.
- No PF or PNF is printed on these steps, so Actor is `-`. The exceptions are the two MCDU displays at takeoff (p.627).
- The text layer has none of the MCDU drawings. Only p.627 was read as an image (see Open questions).
- Pages 590-591 (introduction) and 623 (blank) carry no steps. The SOP order of these items is in `docs/extracts/sop/`.

## Cockpit preparation

### FMGS initialization: clock, database, stored data

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | - | CLOCK DATE | CHECK and ADJUST, if necessary | | PRO-NOR-SRP-01-10 p.592 |
| 2 | - | MCDU message "CHECK DATA BASE CYCLE" | check the period of validity in the second database and select it, if required | the active database date does not match the clock date | PRO-NOR-SRP-01-10 p.592 |
| 3 | - | DATA key, next page key, then STORED WAYPOINT, STORED NAVAIDS, STORED RUNWAYS, STORED ROUTES | SELECT successively as required; CHECK the contents of each data storage and DELETE items, as appropriate | as required | PRO-NOR-SRP-01-10 p.592 |
| 4 | - | DATA key, POSITION MONITOR page, SELECTED NAVAIDS page | NAVAIDS deselection: under "DESELECT", INSERT the NAVAID identifier in the brackets (six deselections at most) | NOTAMs say a selected NAVAID is unreliable or unserviceable | PRO-NOR-SRP-01-10 p.593 |

- WHEN the navigation database is cycled THEN the active and secondary flight plans are deleted; airborne it also deletes the flight plan, eliminates all speed predictions and blanks the ND, and in managed speed Green Dot becomes the speed target (CAUTION: do not cycle it airborne). (PRO-NOR-SRP-01-10 p.592)

### INIT A: flight plan initialization (route)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 5 | - | Route is a company route stored in the database | follow the SOP instructions | | PRO-NOR-SRP-01-10 p.594 |
| 6 | - | FROM/TO city pair | WRITE the "FROM/TO" city pair, then ENTER it; if company routes exist between the cities the ROUTE SELECTION page appears: INSERT the preferred company route | company route unknown | PRO-NOR-SRP-01-10 p.595 |
| 7 | - | INIT key, FROM/TO field | no company route in the database: PRESS the INIT key; ENTER a city pair in the FROM/TO field; the ROUTE SELECTION page comes up with "NONE"; SELECT RETURN [6L]; then construct the flight plan manually | database has no company route | PRO-NOR-SRP-01-10 p.595 |
| 8 | - | Waypoint, NAVAID or airport not in the NAV database | define and store it manually with the "data stored" function | not in the NAV database | PRO-NOR-SRP-01-10 p.596 |

### IRS INIT: ADIRS alignment

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 9 | - | ADIRS alignment | no crew action: with GPS available the initialization is automatic, from the GPS position | GPS available | PRO-NOR-SRP-01-10 p.596 |
| 10 | - | INIT key, IRS INIT prompt | optional manual override: the IRS INIT page shows the airport reference point as default coordinates; if necessary PRESS [1L] and/or [1R] and use the scroll keys to adjust latitude and/or longitude (example: gate coordinates before a flight without GPS over long segments without radio coverage) | at any moment during the alignment phase | PRO-NOR-SRP-01-10 p.596 |
| 11 | - | ALIGN ON REF prompt, then CONFIRM ALIGN* prompt | PRESS both; the displayed coordinates go to ADIRS and the alignment status changes to ALIGNING ON REF | after the override entry | PRO-NOR-SRP-01-10 p.597 |
| 12 | - | MCDU message "CHECK IRS/AIRPORT POS", "REF/GPS POS DIF" or "REF/LAST IRS POS DIF" | CHECK the departure airport on the INIT A page and CORRECT it if necessary; REALIGN the IRS as above | message displayed | PRO-NOR-SRP-01-10 p.597 |
| 13 | - | ALIGN ON REF prompt in [6R] | REALIGN the IRS as above | a new FROM or a new CO RTE entered after the IRS alignment is complete | PRO-NOR-SRP-01-10 p.597 |

### F-PLN: departure (runway, SID, transition)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 14 | - | F-PLN key | PRESS | | PRO-NOR-SRP-01-10 p.599 |
| 15 | - | LAT REV at origin | SELECT (printed on p.621 only; p.599 goes straight to the DEPARTURE prompt) | | PRO-NOR-SRP-01-15 p.621 |
| 16 | - | DEPARTURE prompt [1L] | SELECT | | PRO-NOR-SRP-01-10 p.599 |
| 17 | - | RWY in use, SID, TRANS | SELECT each; NEXT PAGE or the left/right arrow keys give access to the listings of runways, SIDs and transitions | | PRO-NOR-SRP-01-10 p.599 |
| 18 | - | Temporary F-PLN | CHECK the resulting temporary F-PLN | | PRO-NOR-SRP-01-10 p.599 |
| 19 | - | INSERT [6R] or ERASE [6L] | INSERT it using [6R] if it is correct; ERASE it using [6L] if not | | PRO-NOR-SRP-01-10 p.599 |

### F-PLN VERT REV: speed limit

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 20 | - | F-PLN key | PRESS | | PRO-NOR-SRP-01-10 p.600 |
| 21 | - | VERTICAL REVISION | SELECT at the FROM waypoint | | PRO-NOR-SRP-01-10 p.600 |
| 22 | - | New speed limit/altitude | WRITE it (example 230/9 000) and ENTER | | PRO-NOR-SRP-01-10 p.600 |
| 23 | - | Speed limit deletion | CLEAR (the field reverts to brackets), or clear the SPD LIM pseudo-waypoint on the F-PLN A page | to delete | PRO-NOR-SRP-01-10 p.601 |

- WHEN a speed limit is in the vertical flight plan THEN the managed speed target is limited by it while the aircraft flies below the specified altitude. One climb limit and one descent limit can be inserted, modified or cleared; the default for both is 250 kt at 10 000 ft. (PRO-NOR-SRP-01-10 p.600)
- WHEN the revised waypoint is between departure and top of descent THEN the vertical revision page shows the climb speed limit (CLB SPD); WHEN it is between top of descent and destination THEN it shows the descent speed limit (DES SPD). (PRO-NOR-SRP-01-10 p.600-601)

### F-PLN VERT REV: speed constraint

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 24 | - | F-PLN key | PRESS | | PRO-NOR-SRP-01-10 p.601 |
| 25 | - | VERT REV page | SELECT at the revised waypoint | | PRO-NOR-SRP-01-10 p.602 |
| 26 | - | Scratchpad, then [3L] | WRITE the speed constraint value and ENTER it in 3L | | PRO-NOR-SRP-01-10 p.602 |
| 27 | - | *CLB or DES* prompt ([6L] or [6R]) | INSERT the constraint with the appropriate prompt when displayed; if CLB and DES are not displayed, insertion occurs when the value is entered in 3L | prompt displayed | PRO-NOR-SRP-01-10 p.602 |
| 28 | - | F-PLN A page, right-hand key of the waypoint | alternative entry (entry format is not in the text); the clear key on the relevant right-hand key deletes the constraint, and also an altitude constraint at the same point | | PRO-NOR-SRP-01-10 p.602-603 |

- WHEN predictions are not yet available, or the waypoint is part of the cruise phase as originally defined, THEN the CLB or DES prompt is displayed at [6L] or [6R]. (PRO-NOR-SRP-01-10 p.602)
- WHEN predictions are not yet available THEN the constraints show in magenta on the F-PLN A page; WHEN they are available THEN a star (*) highlights the constraint: magenta if the predicted speed matches it, amber if it will be missed. (PRO-NOR-SRP-01-10 p.602)
- WHEN a speed constraint cannot be met by more than 10 kt THEN the FMGS generates "SPD ERROR AT WPT XX". (PRO-NOR-SRP-01-10 p.602)
- A speed constraint can be assigned to any waypoint in the climb or descent phase except the FROM, origin and destination waypoints and any pseudo waypoint. (PRO-NOR-SRP-01-10 p.602)
- WHEN a speed constraint is assigned to a waypoint THEN it limits the managed speed target as printed: "In takeoff or climb phase until you pass the constrained waypoint. In descent an approach phase, after passing the constrained waypoint" (wording as printed, see Open questions). (PRO-NOR-SRP-01-10 p.602)
- Speed constraints are observed by the FMGS when NAV mode and managed speed are active. (PRO-NOR-SRP-01-10 p.602)

### F-PLN VERT REV: altitude constraint

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 29 | - | F-PLN key | PRESS | | PRO-NOR-SRP-01-10 p.603 |
| 30 | - | VERT REV page | SELECT at the revised waypoint | | PRO-NOR-SRP-01-10 p.604 |
| 31 | - | Scratchpad, then [3R] | WRITE the altitude constraint and ENTER it in 3R | | PRO-NOR-SRP-01-10 p.604 |
| 32 | - | *CLB or DES* prompt | INSERT the constraint with the prompt when displayed; otherwise the value is inserted when entered in 3R | prompt displayed (predictions not yet available, or waypoint in the cruise phase as originally defined) | PRO-NOR-SRP-01-10 p.604 |
| 33 | - | F-PLN A page, scratchpad | alternative entry: type the value with a leading slash (/-120 or /-FL 120); without the slash a value within the speed range is taken as a speed constraint; CLR deletes it from the page (and a speed constraint at the same waypoint) | | PRO-NOR-SRP-01-10 p.606-607 |

Entry format (p.604):

| Constraint | Entry | Ref |
|---|---|---|
| AT | no sign | PRO-NOR-SRP-01-10 p.604 |
| AT or ABOVE | preceded by + (for example +FL 130) | PRO-NOR-SRP-01-10 p.604 |
| AT or BELOW | preceded by - (for example -15 000) | PRO-NOR-SRP-01-10 p.604 |
| Altitude | four or five digits with the lead zero (0 500 ft) | PRO-NOR-SRP-01-10 p.604 |
| Flight level | two or three digits, with or without "FL", lead zero optional (+FL 120 or +120; -FL 090 or -90 or -090) | PRO-NOR-SRP-01-10 p.604 |
| Valid range | higher than the thrust reduction altitude and lower than the cruise flight level | PRO-NOR-SRP-01-10 p.604 |
| QFE operations | convert the constraint and enter it as an altitude in feet | PRO-NOR-SRP-01-10 p.604 |

- The MCDU shows the entered value as "ALT" or "FL" according to the transition altitude. (PRO-NOR-SRP-01-10 p.604)
- An altitude constraint can be assigned (by crew or database) to any waypoint in the climb or descent except the FROM, origin and destination waypoints and any pseudo waypoint; the database may define a window. (PRO-NOR-SRP-01-10 p.604)
- WHEN predictions are not available THEN the ALT CSTR is magenta; WHEN they are available THEN the predicted altitude at the waypoint is highlighted by a star: magenta if it matches, amber if missed by more than 250 ft. (PRO-NOR-SRP-01-10 p.604)
- WHEN a constraint is missed THEN the vertical revision page displays "ALT ERROR" with the difference between the constraint and the predicted altitude. (PRO-NOR-SRP-01-10 p.605)
- WHEN a waypoint has an altitude constraint THEN the ND marks it with a circle: white if the guidance does not take the constraint into account; magenta if it does and predicts it will be matched; amber if it does and predicts it will not be matched. (PRO-NOR-SRP-01-10 p.605-606)

### SEC F-PLN: estimated time of takeoff (ETT)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 34 | - | SEC F-PLN key | SELECT | preflight phase | PRO-NOR-SRP-01-10 p.607 |
| 35 | - | VERT REV | SELECT at any waypoint | | PRO-NOR-SRP-01-10 p.607 |
| 36 | - | Required Time of Arrival (RTA) prompt (2R) | SELECT; the MCDU displays the RTA page | | PRO-NOR-SRP-01-10 p.607 |
| 37 | - | Estimated Takeoff Time [6R] | ENTER in 6R, format HHMMSS (seconds not mandatory) | | PRO-NOR-SRP-01-10 p.607 |

- WHEN the aircraft has not taken off by the entered time THEN the MCDU displays "CLK IS TAKE OFF TIME" and the system replaces the ETT with the actual time. (PRO-NOR-SRP-01-10 p.608)
- WHEN the takeoff roll begins THEN the system adopts that clock time as the takeoff time. (PRO-NOR-SRP-01-10 p.608)
- WHEN the origin airport is changed, or the clock time is invalid, THEN the system deletes the ETT. (PRO-NOR-SRP-01-10 p.608)

### F-PLN check and SEC F-PLN

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 38 | - | EOSID | CHECK on the ND plan mode (yellow line); to review its details, select the EOSID as a TMPY F-PLN, review it, then ERASE it | flight plan check | PRO-NOR-SRP-01-10 p.608 |
| 39 | - | SEC F-PLN | details are in DSC-22_20-60-50 Secondary Flight Plan (not read) | | PRO-NOR-SRP-01-10 p.608 |

### RAD NAV

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 40 | - | NAVAID IDENT | correctly decoded and in agreement with the published one: no audio check needed (Morse is shown on the ND for VOR/DME, VOR/TAC, DME, ADF, and on the PFD for ILS) | | PRO-NOR-SRP-01-10 p.609 |
| 41 | - | NAVAID entry | preferably use the identifier | | PRO-NOR-SRP-01-10 p.609 |
| 42 | - | ADF frequency | include a decimal point (for example 315. or 325.7) | ADF IDENT not in the database | PRO-NOR-SRP-01-10 p.609 |
| 43 | - | Runway ILS | recommended: tune the ILS manually by its identifier | the runway ILS is to be kept for guidance after takeoff | PRO-NOR-SRP-01-10 p.609 |

### INIT B: weights and fuel planning

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 44 | - | INIT key, then next page key | PRESS to reach the INIT B page | | PRO-NOR-SRP-01-10 p.610 |
| 45 | - | ZFW/ZFWCG [1R] | ENTER ZFW and ZFWCG (needed for the FMS fuel planning); the "FUEL PLANNING →" prompt then appears in [3R]. Until the final Load and Trim Sheet exists, enter estimated values, then update them with the final ones | | PRO-NOR-SRP-01-10 p.610 |
| 46 | - | TAXI [1L], RTE RSV [3L], FINAL TIME [5L] | CHECK/MODIFY; defaults come from the AMI file (examples "0.4 t", "5.0 %", "0045") | | PRO-NOR-SRP-01-10 p.610 |
| 47 | - | ALTN [4L] | ENTER the ALTN fuel (for example from the CFP), as necessary | | PRO-NOR-SRP-01-10 p.611 |
| 48 | - | MIN DEST FOB [6L] | ENTER as necessary (it equals ALTN + FINAL and can be increased, for example if a hold is expected at destination) | | PRO-NOR-SRP-01-10 p.611 |
| 49 | - | TRIP WIND [5R] | ENTER an average wind as necessary, only for realistic fuel and time predictions on the ground; enter a wind profile on the WIND pages for predictions in flight (this erases the TRIP WIND) | no wind profile entered; not possible once any wind profile, even partial, exists | PRO-NOR-SRP-01-10 p.611 |
| 50 | - | BLOCK | ENTER the planned BLOCK fuel from the CFP | | PRO-NOR-SRP-01-10 p.611 |
| 51 | - | FUEL PLANNING prompt [3R] | PRESS to get the minimum BLOCK (EXTRA = 0): the value shows in [2R] and a BLOCK CONFIRM prompt appears in [3R] | planned BLOCK not available | PRO-NOR-SRP-01-10 p.611 |
| 52 | - | ZFW/ZFWCG [1R], BLOCK [2R] | ENTER the final values; the FMS computes the predictions and estimates the EXTRA fuel | final Load and Trim Sheet available | PRO-NOR-SRP-01-10 p.612 |
| 53 | - | TRIP, RTE RSV, ALTN, FINAL, EXTRA fuel | CHECK against the CFP; modify ALTN or FINAL if necessary | after step 52 | PRO-NOR-SRP-01-10 p.612 |
| 54 | - | PREFLIGHT REPORT | PRINT if necessary (copy of the F-PLN with the FMS predictions) | final ZFW/ZFWCG/BLOCK entered | PRO-NOR-SRP-01-10 p.612 |

- WHEN the aircraft takes off THEN the RTE RSV field is automatically reset to 0 and the RTE RSV fuel is added to the EXTRA fuel, so that EXTRA and MIN DEST FOB stay consistent in flight. (PRO-NOR-SRP-01-10 p.611)
- For a realistic FUEL PLANNING result the F-PLN initialization must be complete (ALTN F-PLN and/or ALTN fuel and/or MIN DEST FOB if necessary) and CRZ FL, step climbs and winds inserted. (PRO-NOR-SRP-01-10 p.611)

### FUEL PRED: weights not entered before takeoff or engine start

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 55 | - | ZFW/ZFWCG | the crew must enter them on INIT B before engine start | before engine start | PRO-NOR-SRP-01-10 p.613 |
| 56 | - | FUEL PRED key | PRESS | weights not entered at engine start (MCDU shows amber "INITIALIZE WEIGHTS" in the scratchpad) | PRO-NOR-SRP-01-10 p.613 |
| 57 | - | ZFW/ZFWCG [4R] | INSERT; this allows predictions and performance computation | after engine start | PRO-NOR-SRP-01-10 p.613 |
| 58 | - | TRIP, RTE RSV, ALTN, FINAL, EXTRA fuel | CHECK against the CFP; modify ALTN or FINAL if necessary; PRINT the PREFLIGHT REPORT if necessary | after step 57 | PRO-NOR-SRP-01-10 p.613 |

- WHEN ZFW/ZFWCG were not entered before takeoff, or the FMGC lost them in a power interruption, THEN SRS is available at takeoff (provided a V2 was inserted); when the aircraft leaves SRS the target speed becomes the current speed and reverts to selected. If the AP/FD reverted to ALT or V/S (FPA), the A/THR mode is SPEED and thrust will probably reduce. To regain FMS predictions and managed modes, INSERT ZFW/ZFWCG on the FUEL PRED page. (PRO-NOR-SRP-01-10 p.613)

### PERF TAKE OFF: takeoff data

Page layout (p.627 figure, page title TAKE OFF, example data of the FCOM flight plan): left keys [1L] V1, [2L] VR, [3L] V2, [4L] TRANS ALT, [5L] THR RED/ACC; centre computed speeds FLP RETR (F=), SLT RETR (S=), CLEAN (O=); right keys [1R] RWY, [2R] TO SHIFT (shown `[M][ ]*`), [3R] FLAPS/THS (shown 2/UP1.0), [4R] FLEX TO TEMP, [5R] ENG OUT ACC, [6R] NEXT PHASE>.

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 59 | - | PERF key | PRESS (PERF TAKE OFF page) | | PRO-NOR-SRP-01-10 p.614 |
| 60 | - | V1 [1L], VR [2L], V2 [3L] | WRITE successively and ENTER (LSKs from the p.627 figure) | | PRO-NOR-SRP-01-10 p.614 |
| 61 | - | T.O. SHIFT [2R], FLX TEMP [4R] or DRT TO | WRITE successively and ENTER; a flex temperature is written in the scratchpad and entered with [4R]. An icon follows "DRT TO" in the source (not rendered; presumably an option marker) | | PRO-NOR-SRP-01-10 p.614-615 |
| 62 | - | THR RED ALT, ACC ALT [5L] | CHECK/MODIFY (altitudes less than 400 ft above airfield elevation cannot be selected) | | PRO-NOR-SRP-01-10 p.614 |
| 63 | - | ENG OUT ACC [5R] | CHECK/MODIFY (same 400 ft limit) | | PRO-NOR-SRP-01-10 p.614 |
| 64 | - | TRANS ALT [4L] | CHECK/MODIFY (same 400 ft limit as printed) | | PRO-NOR-SRP-01-10 p.614 |
| 65 | - | PFD | CHECK V1 and V2; if the PFD does not display V2 at the top of its speed scale, check that at least one FD is ON | | PRO-NOR-SRP-01-10 p.614-615 |

### PERF CLB: climb speed preselection

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 66 | - | PERF key | PRESS; the PERF TAKE OFF page is displayed | the climb phase is not active | PRO-NOR-SRP-01-10 p.616 |
| 67 | - | NEXT PHASE [6R] | SELECT to display the CLB page | | PRO-NOR-SRP-01-10 p.616 |
| 68 | - | Climb speed | WRITE a climb speed and ENTER it | managed initial climb speeds not suitable: ATC gives an initial climb speed; turns of more than 120 degrees in the initial climbout; obstacle clearance or other need for a high climb angle; a risk area to clear quickly (birds reported) | PRO-NOR-SRP-01-10 p.615-616 |
| 69 | - | ECON [3L] | PRESS to revert to managed speed | | PRO-NOR-SRP-01-10 p.616 |

- WHEN the aircraft transitions into the climb phase THEN the preselected value becomes the target speed: selected speed target active, target speed in blue on the PFD, new speed or Mach in the FCU speed window. (PRO-NOR-SRP-01-10 p.616)

### PERF CRZ: cruise Mach preselection

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 70 | - | PERF key, then NEXT PHASE [6R] until the CRZ page shows | PRESS | a Mach other than the ECON cruise Mach is required | PRO-NOR-SRP-01-10 p.617 |
| 71 | - | Cruise Mach (or speed) [4L] | WRITE in the scratchpad and ENTER in [4L] | cruise phase not yet active (it cannot be preselected once active) | PRO-NOR-SRP-01-10 p.617 |
| 72 | - | [3L] | PRESS to revert to managed speed | | PRO-NOR-SRP-01-10 p.617 |

- WHEN the aircraft transitions to the cruise phase THEN the speed target symbol goes to the preselected value and MACH (or SPD) becomes selected: blue target on the PFD and target Mach in the FCU speed/Mach window. (PRO-NOR-SRP-01-10 p.616)

### FCU: heading/track preset for takeoff or go-around

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 73 | - | FCU HDG or TRK window | SET the appropriate HDG or TRK; this disarms the navigation mode and the runway mode stays engaged after takeoff | before takeoff (the preset can be entered on the ground until takeoff) | PRO-NOR-SRP-01-10 p.617 |
| 74 | - | HDG/TRK knob | PULL; the heading or track mode engages on the preset value | after takeoff | PRO-NOR-SRP-01-10 p.618 |
| 75 | - | HDG/TRK knob | PUSH it back in to cancel the preset; this engages or arms the NAV mode | to cancel | PRO-NOR-SRP-01-10 p.618 |

- WHEN a heading is preset before takeoff or go-around THEN the turn direction at engagement is the shortest turn; otherwise the knob rotation direction (left = decreasing heading) sets it. (PRO-NOR-SRP-01-10 p.618)

### SEC INIT A, SEC INIT B, SEC PERF: re-initialization after a cancelled flight

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 76 | - | SEC INIT A, SEC INIT B, SEC PERF pages | PREPARE the new flight data (takeoff speeds, winds, etc.) in the secondary flight plan | a prepared flight is cancelled and replaced by another | PRO-NOR-SRP-01-10 p.618 |
| 77 | - | Secondary flight plan | ACTIVATE | after step 76 | PRO-NOR-SRP-01-10 p.618 |

- WHEN the secondary flight plan is activated THEN these primary data are lost unless the secondary plan replaces them: alternate data; winds and cruise TEMP on the CRZ WIND pages; departure and arrival selection (STAR, APP, RWY) and approach parameters (QNH, TEMP, WIND, TRANS ALT, VAPP, MDA/MDH, DH, LDG CONF); altitude, speed and time constraints; steps; CMS; offsets; flaps/THS; preselected cruise and descent speeds. (PRO-NOR-SRP-01-10 p.619)

## Before pushback or start

### F-PLN: change of runway

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 78 | - | F-PLN key | PRESS | the runway in use changes | PRO-NOR-SRP-01-15 p.621 |
| 79 | - | LAT REV at origin | SELECT | | PRO-NOR-SRP-01-15 p.621 |
| 80 | - | DEPARTURE prompt [1L] | SELECT | | PRO-NOR-SRP-01-15 p.621 |
| 81 | - | New RWY in use | SELECT | | PRO-NOR-SRP-01-15 p.621 |
| 82 | - | SID and TRANS | SELECT the appropriate ones | | PRO-NOR-SRP-01-15 p.621 |
| 83 | - | Temporary F-PLN | CHECK the resulting temporary F-PLN and INSERT it | | PRO-NOR-SRP-01-15 p.621 |
| 84 | - | Scratchpad "CHECK TAKE OFF DATA" | comes up if the PERF TO page had been filled in | after INSERT | PRO-NOR-SRP-01-15 p.621 |
| 85 | - | PERF TAKE OFF | ENTER the new V1, VR, V2, FLEX TEMP or CONF, as appropriate | after step 84 | PRO-NOR-SRP-01-15 p.621 |

- WHEN the previously selected SID is compatible with the new runway THEN it appears automatically in the temporary flight plan; any revision the pilot made to the previous SID is not transferred and has to be re-entered. (PRO-NOR-SRP-01-15 p.621)

### PERF: takeoff from an intersection

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 86 | - | RTOW or FCOM | USE to revise the takeoff parameters | takeoff from an intersection | PRO-NOR-SRP-01-15 p.622 |
| 87 | - | PERF key | PRESS | | PRO-NOR-SRP-01-15 p.622 |
| 88 | - | Takeoff shift | ENTER | | PRO-NOR-SRP-01-15 p.622 |
| 89 | - | V1, VR, V2, FLX TEMP or CONF | ENTER the new values, as appropriate | | PRO-NOR-SRP-01-15 p.622 |

- WHEN the shift is inserted THEN the system can make an accurate revision of its navigation data at takeoff. (PRO-NOR-SRP-01-15 p.622)

## Taxi

### FCU selection for takeoff

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 90 | - | FCU HDG and V/S modes | ENSURE selected (change over pb) | | PRO-NOR-SRP-01-20 p.624 |
| 91 | - | First cleared altitude | CONFIRM or SELECT on the FCU | | PRO-NOR-SRP-01-20 p.624 |
| 92 | - | PFD target altitude | CROSS CHECK | | PRO-NOR-SRP-01-20 p.624 |
| 93 | - | FDs | CONFIRM both ON | | PRO-NOR-SRP-01-20 p.624 |

### FMA mode check

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 94 | - | FMA | CHECK that the CLB (or ALT) mode is armed | | PRO-NOR-SRP-01-20 p.624 |

- WHEN the FCU altitude or a constraint is set at or below the acceleration altitude THEN ALT (in blue or magenta) may be displayed instead of CLB. (PRO-NOR-SRP-01-20 p.625)
- WHEN a HDG/TRK was preset THEN NAV is disarmed. (PRO-NOR-SRP-01-20 p.625)

### ND range

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 95 | - | ND range | SET the minimum range that displays the first waypoint after departure, or as required for weather radar | | PRO-NOR-SRP-01-20 p.625 |

### MCDU displays for takeoff (p.627, figure read as an image)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 96 | PF | MCDU | "PF SELECTS PERF T.O. PAGE" (the TAKE OFF page, layout under PERF TAKE OFF above) | for takeoff | PRO-NOR-SRP-01-20 p.627 |
| 97 | PNF | MCDU | "PNF SELECTS F-PLN A PAGE" | for takeoff | PRO-NOR-SRP-01-20 p.627 |

- F-PLN A page as drawn (example data): header FROM with the flight number at top right; columns TIME and SPD/ALT; track and distance lines between waypoints; the "(SPD) (LIM)" pseudo-waypoint line (250/FL100); last line DEST with TIME, DIST, EFOB. (PRO-NOR-SRP-01-20 p.627)
- p.626 holds only a figure (nothing in the text layer).

## Open questions

- MCDU drawings are not in the text layer and were not viewed (image cap of 4; p.627 was viewed): INIT A and ROUTE SELECTION (p.595), F-PLN LAT REV and DEPARTURES (p.598), VERT REV and F-PLN A (p.600-606), INIT B (p.610, p.612), PERF CLB and CRZ (p.616-617), the FMA drawing before takeoff (p.625) and the ND figure (p.626). Line select keys are given only where the text or the p.627 figure prints them; the INIT A fields and the page layouts belong to the DSC volume (not extracted here).
- p.599 goes from F-PLN straight to the DEPARTURE prompt [1L]; p.621 inserts "LAT REV at origin". Step 15 follows p.621. How the LAT REV page is reached (which key) is not printed.
- Speed constraint wording (p.602): "In descent an approach phase, after passing the constrained waypoint" is copied as printed. It is garbled, so which side of the waypoint limits the managed target in descent is unclear. Check against the DSC before modelling.
- Speed constraint entry on the F-PLN A page: the format is not in the text. For altitude it needs a leading slash (p.606).
- "DRT TO" (p.614) is followed by an icon (private-use glyph) that the text layer does not render; it presumably flags an aircraft option. Whether a derated takeoff exists in the simulated aircraft is not stated.
- p.614 prints the footnote "See *" (altitudes less than 400 ft above airfield elevation cannot be selected) against TRANS ALT as well as THR RED ALT, ACC ALT and ENG OUT ACC. This looks odd for a transition altitude; copied as printed.
- p.627 maps PF to the PERF T.O. page and PNF to the F-PLN A page. In the session the F/O is PF at takeoff (plan chapter 5), so the PERF TAKE OFF page would be on the F/O's MCDU (inferred).
- No company OM is available: Airbus policy stands in. Nothing in these pages differs from, or is flagged against, an OM.
- Prompt names are as the text prints them: "INSERT" and "ERASE" (no asterisk form), "CONFIRM ALIGN*", "ALIGN ON REF", "FUEL PLANNING", "BLOCK CONFIRM", "RETURN", "*CLB or DES*", "NEXT PHASE", "STEP ALTS". No standalone "CONFIRM" prompt is printed in these pages. The sim's MCDU page model should take prompt wording and layout from the DSC volume.
- Cross-references named in these pages but not read: DSC-22_20-60-50 Secondary Flight Plan (p.608).
