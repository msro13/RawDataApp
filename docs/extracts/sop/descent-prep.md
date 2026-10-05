---
topic: sop/descent-prep
sources:
  - doc: fcom
    section: PRO-NOR-SOP-16
    pages: 518-521
    revision: "11 DEC 13 (page footer; DU idents 18 AUG 10 to 29 MAY 13; For A/C 18-CMHE, applicable to ALL)"
status: draft
---

Actor column: no PF/PM actor is printed anywhere in this section; `-` means none printed. The section has no sub-headings. Row groups below follow the printed order and the DU idents.

## Flow

Timing (p.518): descent preparation and approach briefing take approximately 10 min, so they should begin approximately 80 nm before top of descent.

### Landing data

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | - | LDG ELEV | CHECK. Check on the ECAM CRUISE page that LDG ELEV AUTO is displayed | approximately 80 nm before top of descent | PRO-NOR-SOP-16 p.518 |
| 2 | - | WEATHER AND LANDING INFORMATION | OBTAIN. Check weather reports at ALTERNATE and DESTINATION airports; airfield data should include the runway in use for arrival | | PRO-NOR-SOP-16 p.518 |
| 3 | - | LANDING PERFORMANCE | CONFIRM | | PRO-NOR-SOP-16 p.518 |

### MCDU pages

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 4 | - | ARRIVAL page | COMPLETE/CHECK. Insert APPR, STAR, APPR VIA and TRANS if applicable (access by lateral revision at destination) | | PRO-NOR-SOP-16 p.518 |
| 5 | - | F-PLN A page | CHECK. Ensure the inserted F-PLN agrees with the planned approach and missed approach | | PRO-NOR-SOP-16 p.518 |
| 5a | - | F-PLN A page | check the F-PLN thoroughly with the scroll key, using the ND in PLAN mode as necessary. Tracks and distances between waypoints show on the second line from the top of the MCDU; approach and missed approach tracks and distances must be checked from the navigation charts | | PRO-NOR-SOP-16 p.518 |
| 5b | - | F-PLN A page | check speed and altitude constraints; add new speed or altitude constraints if required. In all cases do not modify the final approach (FAF to runway or MAP), including altitude constraints | | PRO-NOR-SOP-16 p.518 |
| 5c | - | F-PLN A page | identify the position and altitude of the Final Descent Point (FDP) and check the FPA value after the FDP; identify the Missed Approach Point | | PRO-NOR-SOP-16 p.518 |
| 6 | - | DES WIND | CHECK. Enter winds for descent starting at cruise flight level | | PRO-NOR-SOP-16 p.518 |
| 7 | - | PERF CRUISE page | CHECK. Modify the cabin descent rate if a different pressure rate is required | | PRO-NOR-SOP-16 p.518 |
| 8 | - | PERF DES page | CHECK. Before descent check ECON MACH/SPD. If a speed other than ECON is required, insert that MACH or SPD into the ECON field: it becomes the speed for the descent path and T/D computation and for the managed descent profile (instead of ECON) | prior to descent | PRO-NOR-SOP-16 p.519 |
| 9 | - | PERF APPR page | COMPLETE/CHECK. Enter the QNH, temperature and wind at destination | | PRO-NOR-SOP-16 p.519 |
| 9a | - | PERF APPR page | wind: insert the average wind given by ATC or ATIS, not the gust value (Ground Speed Mini takes the instantaneous gust into account); for 15020G35KT insert 150/20 | | PRO-NOR-SOP-16 p.519 |
| 9b | - | PERF APPR page | insert the minimum. Changing the RWY or the type of approach automatically erases the previous minimums | | PRO-NOR-SOP-16 p.519 |
| 9c | - | PERF APPR page | check or modify the landing configuration, always selected on the PERF APP page: CONF FULL normal; consider CONF 3 depending on runway length and go-around performance, or if windshear/severe turbulence is considered possible during approach | if forecast tailwind at landing is greater than 10 kt, CONF FULL is required | PRO-NOR-SOP-16 p.519 |
| 9d | - | PERF APPR page | check or modify the transition altitude | | PRO-NOR-SOP-16 p.519 |
| 9e | - | PERF APPR page | after the activation of the SEC F-PLN, check VAPP and modify if necessary | after SEC F-PLN activation | PRO-NOR-SOP-16 p.519 |
| 10 | - | GO-AROUND page | CHECK/MODIFY. Check THR RED ALT and ACC ALT and modify if necessary | | PRO-NOR-SOP-16 p.519 |
| 11 | - | RAD NAV page | CHECK. Set navaids as required and check idents on the NDs (VOR-ADF) and PFDs (ILS). If a VOR/DME exists close to the airfield, select it and enter its ident in the BRG/DIST field of the PROG page for NAV ACCY monitoring during descent | | PRO-NOR-SOP-16 p.519 |
| 11a | - | RAD NAV page | for an NDB approach the system tunes the ADF automatically only when passing the first fix of the approach, so tune the ADF manually earlier | before activating the approach phase | PRO-NOR-SOP-16 p.519 |
| 12 | - | SELECTED NAVAID page | CHECK/MODIFY. For RNP AR approaches, deselect all NAVAIDS through the RADIONAV SELECTED/DESELECTED prompt | RNP AR approaches | PRO-NOR-SOP-16 p.520 |
| 13 | - | SEC F-PLN page | AS RQRD. Set the SEC F-PLN to an alternate runway for the destination, or to the landing runway in case of circling; routing to the alternate should be available. If last-minute runway change: activate the secondary F-PLN and check/set the new minimum and navaids | before top of descent | PRO-NOR-SOP-16 p.520 |

### Other preparation

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 14 | - | GPWS LDG FLAP 3 pb-sw | AS RQRD. Set to ON if the pilot plans to land in FLAPS 3 configuration | if landing in FLAPS 3 | PRO-NOR-SOP-16 p.520 |
| 15 | - | APPROACH BRIEFING | PERFORM | | PRO-NOR-SOP-16 p.520 |
| 16 | - | AUTO BRK | AS RQRD. Firmly press the appropriate pushbutton according to runway length and condition and check that the related ON light comes on | | PRO-NOR-SOP-16 p.520 |
| 17 | - | DESCENT CLEARANCE | OBTAIN. When obtained, set the ATC-cleared altitude (FL) on the FCU, also considering the safe altitude | | PRO-NOR-SOP-16 p.520 |
| 17a | - | FCU altitude | if the lowest safe altitude is higher than the ATC-cleared altitude, check with ATC that this constraint applies; if confirmed, set the FCU altitude to the safe altitude until it is safe to go to the ATC-cleared altitude | | PRO-NOR-SOP-16 p.520 |
| 18 | - | ANTI ICE | AS RQRD. ENG ANTI ICE must be ON when icing conditions are encountered during descent (refer to PRO-SUP-30 Icing Conditions) | icing conditions in descent | PRO-NOR-SOP-16 p.521 |

## Limits and criteria

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Start of descent preparation and briefing | approximately 80 nm before top of descent; takes approximately 10 min | descent preparation | PRO-NOR-SOP-16 p.518 |
| Final approach | do not modify FAF to runway or MAP, including altitude constraints | F-PLN A page check | PRO-NOR-SOP-16 p.518 |
| Descent speed limit default | 250 kt below 10 000 ft in the managed descent profile; may be deleted or modified on the VERT REV at DEST page | managed descent | PRO-NOR-SOP-16 p.519 |
| Landing configuration | CONF FULL normal; CONF 3 considered for runway length, go-around performance, or windshear/severe turbulence possible | PERF APPR page | PRO-NOR-SOP-16 p.519 |
| Tailwind at landing | greater than 10 kt: CONF FULL required | forecast | PRO-NOR-SOP-16 p.519 |
| Wind entry | average wind from ATC/ATIS, no gust value | PERF APPR page | PRO-NOR-SOP-16 p.519 |
| Autobrake selection | preferable; MAX not recommended at landing; short or contaminated runway: MED; long runway: LO; very long runway with no braking anticipated: not necessary | landing | PRO-NOR-SOP-16 p.520 |
| ANTI ICE effect | ENG ANTI ICE ON: FADEC selects higher idle thrust; descent path angle reduced at idle; compensate with higher speed or up to half speedbrakes | descent | PRO-NOR-SOP-16 p.521 |

## System behaviour

- WHEN the runway or the type of approach is changed THEN the previously inserted minimums are erased automatically. (PRO-NOR-SOP-16 p.519)
- WHEN a speed other than ECON is inserted in the ECON field of the PERF DES page THEN it is used for the descent path, the T/D computation and the managed descent profile. (PRO-NOR-SOP-16 p.519)
- WHEN the flight plan calls for an NDB approach THEN the ADF is tuned automatically only when the aircraft passes the first fix of the approach. (PRO-NOR-SOP-16 p.519)
- WHEN ENG ANTI ICE is ON THEN the FADEC selects a higher idle thrust and the descent path angle at idle is reduced. (PRO-NOR-SOP-16 p.521)

## Callouts

None printed in this section.

## Open questions

- No actor printed for any item (task sharing and the approach-briefing content are not in this section; the briefing itself is only called "PERFORM").
- "Landing performance ... CONFIRM" has no stated method or limits here.
- The section text contains two stray tokens ("1" before ARRIVAL page on p.518, "L13" in the PERF APPR page block on p.519) that are not procedure content; ignored (page images not viewed).
- "Ground Speed Mini Function" and PRO-SUP-30 Icing Conditions are referenced but not read.
