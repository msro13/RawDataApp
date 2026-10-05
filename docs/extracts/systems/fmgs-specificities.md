---
topic: systems/fmgs-specificities
sources:
  - doc: fcom
    section: PRO-SUP-22-20-15
    pages: 818-825
    revision: "11 DEC 13 (page footer; DU idents 16 MAR 11 to 03 DEC 13; A318/A319/A320/A321, For A/C 18-CMHE, applicable to ALL)"
  - doc: fcom
    section: PRO-SUP-22-20-20
    pages: 826-827
    revision: "11 DEC 13 (page footer; DU ident 08 AUG 13; p.827 intentionally blank)"
  - doc: fcom
    section: PRO-SUP-34
    pages: 892-905
    revision: "11 DEC 13 (page footer; DU idents 03 FEB 11 to 14 OCT 13)"
  - doc: fcom
    section: PRO-NOR-SOP-18-C
    pages: 542
    revision: "11 DEC 13 (page footer; DU ident 03 DEC 13)"
status: draft
---

# FMGS and FG specificities, navigation supplementary procedures (FCOM PRO-SUP-22-20, PRO-SUP-34)

Notes:
- PRO-SUP-22-20-15 is headed "FMS2 Honeywell Specificities" (p.818 mentions "the current H2 standard") and PRO-SUP-22-20-20 "FG Specificities". Both are lists of documented FMGS/FG misbehaviours, each with an explanation and an operational recommendation, all "Applicable to: ALL". Whether the simulated FMGS should reproduce them is a plan decision (none is expected in a normal flight, inferred). PRO-SUP-34 (Navigation) mixes crew procedures (standby radio tuning, IRS alignment, minima insertion) with tolerances and TCAS, EGPWS and PAPI notes.
- The assigned pages hold almost no FINAL APP, APP NAV or approach-phase logic. That logic is in `approach/rnp-apch.md` (FINAL APP, GPS PRIMARY, HIGH/LOW, NAV ACCUR DOWNGRAD, go-around triggers), `systems/fmgs-inflight.md` (approach phase activation, "CHECK APPR SELECTION", ILS FMA) and `sop/approach.md` (SOP-18). One line from PRO-NOR-SOP-18-C p.542 is added here because it completes the LOC convergence rule.
- Actor column: none of these items prints an actor (`-`). The IRS INIT flow with GPS is in `systems/fmgs-preflight.md`. PRO-ABN-34 (TCAS WARNINGS), to which p.897 points, and PRO-SUP-22-10 (FMGS reset) were not read.

## Flow

### Crew actions for the documented FMGS and FG anomalies

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | - | IR 1 FAULT, with the FMS position-loss effects | de-activate (do not reset) the FMS on the same side: pull FMGC 1 CB B2 (VU 49) | in flight, ECAM "IR 1 FAULT" with the effects listed under System behaviour | PRO-SUP-22-20-15 p.820 |
| 2 | - | IR 2 FAULT, same effects | pull FMGC 2 CB M17 (VU 121) (do not reset) | same | PRO-SUP-22-20-15 p.820 |
| 3 | - | Suspected erroneous fuel prediction (two descent altitude constraints) | delete and enter again one altitude constraint in descent and compare the F-PLN fuel predictions with and without the geometric segment; do not permanently delete altitude constraints stored in the navigation database | in preflight or in flight | PRO-SUP-22-20-15 p.820 |
| 4 | - | Erroneous speed target with an RTA | manually select a speed to continue the descent | erroneous target displayed at high altitude | PRO-SUP-22-20-15 p.821 |
| 5 | - | AP disconnects, or FMGC reverts to V/S, at an altitude constraint | adjust the vertical speed or level off to comply with the altitude constraint; "Understand your FMA at all times" | in CLB or DES | PRO-SUP-22-20-15 p.823 |
| 6 | - | VOR/DME or VOR/TACAN not auto-tuned | manually tune the expected VOR/DME or VOR/TACAN to get the ND display back; clear the manual tuning when the navaid is no longer required so auto-tuning resumes | misbehaviour seen | PRO-SUP-22-20-15 p.823 |
| 7 | - | ECON speeds not updated after an automatic step climb deletion | re-enter the CRZ FL on the PROG page, or the CI on the PERF page, to force an immediate update of ECON CLIMB and ECON CRUISE speed/Mach | suspected during the flight | PRO-SUP-22-20-15 p.824 |
| 8 | - | LOC convergence may affect NAV guidance along the F-PLN | on the LOC intercept trajectory push the APPR pb (or the LOC pb-sw) when appropriate | NAV engaged with LOC armed, approach | PRO-SUP-22-20-15 p.825 |
| 9 | - | Aircraft does not follow the intended trajectory in NAV with LOC armed | revert to HDG/TRK and intercept the LOC axis with HDG/TRK engaged and LOC armed | approach | PRO-SUP-22-20-15 p.825 |
| 10 | - | AP/FD orders an unexpected left turn in HDG/TRK | disconnect the AP and the FD and turn manually; when established on the intended trajectory re-engage the FD first, then the AP | immediately | PRO-SUP-22-20-20 p.826 |
| 11 | - | Flight number erased by an AOC F-PLN uplink | re-enter the correct flight number on the INIT A page | after an uplink without flight number | PRO-SUP-22-20-15 p.819 |

### IRS alignment and position initialization (PRO-SUP-34)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 12 | - | Complete alignment required | before the first flight of the day; at a crew change; GPS not available and NAVAIDS coverage poor on the expected route; GPS not available and expected flight time more than 3 h | before flight | PRO-SUP-34 p.896 |
| 13 | - | Fast alignment required | IRS position deviates from the FMGC position by 5 nm or more | any time on ground | PRO-SUP-34 p.896 |
| 14 | - | Alignment conditions | aircraft stopped on the ground (any movement restarts the alignment automatically); do not align during engine start or with the engines running | alignment | PRO-SUP-34 p.896 |
| 15 | - | ADIRS selector, complete alignment | OFF for more than 5 s, then NAV (the ON BAT light comes on for 5 s) | | PRO-SUP-34 p.896 |
| 16 | - | ADIRS selector, fast alignment | OFF, then back to NAV within 5 s | | PRO-SUP-34 p.896 |
| 17 | - | Position initialization, GPS available | automatic, from the GPS position | | PRO-SUP-34 p.896 |
| 18 | - | Position initialization, GPS not available | manual: MCDU coordinates for IRS position initialization Check/Modify (gate coordinates are the most appropriate); ALIGN IRS prompt Press | | PRO-SUP-34 p.896 |
| 19 | - | INIT coordinates reset | entering or modifying the origin airport (FROM) or the CO RTE resets the MCDU INIT coordinates to the Airport Reference Point (ARP); they may then be modified manually | | PRO-SUP-34 p.897 |
| 20 | - | "REALIGN IRS" prompt on the INIT page | check and confirm the position initialization coordinates, then validate the prompt (the IRS keep their last NAV-mode position and estimate latitude during a complete alignment, so they detect a significant initialization error) | | PRO-SUP-34 p.897 |
| 21 | - | "REF/GPS POS DIFF" or "REF/LAST IRS POS DIFF" on the MCDU | if a REF position was entered before, enter it a second time; the "ALIGN ON REF" prompt then shows on the INIT page of that IRS | | PRO-SUP-34 p.897 |
| 22 | - | IR FAULT light flashing | the associated ADIRU can only be used in ATT mode | | PRO-SUP-34 p.897 |
| 23 | - | "RESET IRS TO NAV" on the MCDU | the INIT coordinates were changed after the end of the alignment: crosscheck them against the IRS position on the MCDU POSITION MONITOR page | | PRO-SUP-34 p.897 |

### Standby navigation radios (PRO-SUP-34, both FMGCs or both MCDUs inoperative only)

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 24 | - | Use | CAUTION: only when both FMGCs or both MCDUs are inoperative; press both RMP NAV keys (green lights on) | | PRO-SUP-34 p.892 |
| 25 | - | Both RMPs | ON/OFF switch CHECK ON; NAV key (guarded) PRESS, green light on; the lit STBY NAV key shows the system selected earlier in radio-nav standby and the windows show the frequencies used | | PRO-SUP-34 p.892 |
| 26 | - | RMP of the receiver to tune: ADF | ADF key PRESS (green light, windows show the previous frequencies); rotating knob TURN, watching the STBY/CRS window (outer knob units, inner knob decimals); Transfer key PRESS (swaps ACTIVE and STBY, the ADF is tuned to the new ACTIVE); BFO key PRESS if necessary (green light) | | PRO-SUP-34 p.893 |
| 27 | - | RMP of the receiver to tune: VOR or ILS | VOR (or ILS) key PRESS (green light); set the frequency in the STBY/CRS window; Transfer key PRESS (ACTIVE shows the frequency, STBY/CRS the former active one); turn the knob to set the course in the STBY/CRS window; to pick another station press Transfer again before retuning | | PRO-SUP-34 p.893 |
| 28 | - | VHF or HF needed while NAV is ON | select the VHF or HF key on the RMP; the NAV key must stay ON so navaid tuning does not change the NAV receiver frequencies | | PRO-SUP-34 p.893 |
| 29 | - | Confirm the ident | the ND auto-identifies the tuned ADF, VOR or ILS, but confirm the tuning via the audio system when a station was autotuned or tuned by ident on the MCDU RAD NAV page and the ND shows the wrong ident, or when it was tuned manually on an RMP or by frequency on the RAD NAV page | any tuning | PRO-SUP-34 p.894 |

## Limits and criteria

### Approach minima insertion (MCDU PERF APPR page)

The two tables are titled "QNH USE FOR AIRCRAFT EQUIPPED WITH QFE OPTION" and "QFE USE FOR AIRCRAFT EQUIPPED WITH QFE OPTION" and "explain how the flight crew must insert the approach minimum". Checked on the page image.

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| LOC G/S CAT II and CAT III approaches | BARO field "---"; RADIO field "DH or RA"; FMA display "RADIO XXX" | QNH and QFE alike | PRO-SUP-34 p.905 |
| LOC G/S CAT I approaches | BARO field "DA" (QNH) or "DH" (QFE); RADIO field "---"; FMA "BARO XXXX" | | PRO-SUP-34 p.905 |
| FINAL APP | BARO field "DA or MDA" (QNH) or "DH or MDH" (QFE); RADIO field "---"; FMA "BARO XXXX" | | PRO-SUP-34 p.905 |
| NAV FPA, LOC FPA, LOC B/C FPA, TRK FPA | BARO field "MDA" (QNH) or "MDH" (QFE); RADIO field "---"; FMA "BARO XXXX" | a pictogram follows "LOC B/C FPA" in the heading, meaning not stated | PRO-SUP-34 p.905 |

### Flight instrument tolerances

Values apply to symmetrical flight (no sideslip), clean configuration, straight and level flight (PRO-SUP-34 p.894).

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| PFD 1 or 2 altitude | plus or minus 25 ft (8 m) | ground check | PRO-SUP-34 p.894 |
| Altitude difference ADR 1 / ADR 2 (on PFD), ft | GND 20 (6 m); FL 50/250 kt 50 (15 m); FL 100/250 kt 55 (17 m); FL 200/300 kt 90 (27 m); FL 300/.78 130 (40 m); FL 390/.78 130 (40 m) | maximum difference | PRO-SUP-34 p.895 |
| Altitude difference ADR 3 / ADR 1 or ADR 3 / ADR 2 (on PFD), ft | GND 20 (6 m); FL 50/250 kt 65 (20 m); FL 100/250 kt 80 (24 m); FL 200/300 kt 135 (41 m); FL 300/.78 195 (59 m); FL 390/.78 195 (59 m) | maximum difference | PRO-SUP-34 p.895 |
| Altitude difference ISIS / any ADR, ft | GND 100 (30 m); FL 50/250 kt 130 (40 m); FL 100/250 kt 185 (56 m); FL 200/300 kt 295 (90 m); FL 300/.78 390 (119 m); FL 390/.78 445 (136 m) | maximum difference | PRO-SUP-34 p.895 |
| Speed (Mach) difference ADR 1 / ADR 2 (on PFD), kt | GND 6 (0.008); FL 50/250 kt 4 (0.005); FL 100/250 kt 4 (0.005); FL 200/300 kt 3 (0.007); FL 300/.78 3 (0.010); FL 390/.78 3 (0.010) | maximum difference | PRO-SUP-34 p.895 |
| Speed (Mach) difference ADR 3 / ADR 1 or ADR 2, kt | GND 6 (0.008); FL 50/250 kt 4 (0.007); FL 100/250 kt 5 (0.008); FL 200/300 kt 5 (0.011); FL 300/.78 5 (0.014); FL 390/.78 4 (0.014) | maximum difference | PRO-SUP-34 p.895 |
| Speed (Mach) difference ISIS / any ADR, kt | GND 6 (-); FL 50/250 kt 7 (-); FL 100/250 kt 8 (0.032); FL 200/300 kt 9 (0.033); FL 300/.78 9 (0.025); FL 390/.78 8 (0.025) | maximum difference | PRO-SUP-34 p.895 |
| Mach on the ISIS | values below M 0.50 in climb and M 0.45 in descent are not displayed | ISIS | PRO-SUP-34 p.895 |
| Heading | maximum difference between the magnetic heading indications on the NDs 4 deg | | PRO-SUP-34 p.895 |

### Other numeric criteria

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| VOR/DME auto-tune ceiling | the FMS may not auto-tune above 12 000 ft (terminal VOR/DME or VOR/TACAN) and above 18 000 ft (low altitude NAVAID) | auto-tuning | PRO-SUP-22-20-15 p.823 |
| LOC convergence | active with NAV engaged and LOC armed, within 20 nm of the destination runway, track within 20 deg of the QFU; converging track 20 deg from the LOC axis | approach | PRO-SUP-22-20-15 p.824 |
| LOC / G/S capture | no sooner than 3 s after APPR is armed; normal G/S capture envelope within 10 nm, +/-8 deg of the centreline, 0.3 theta to 1.75 theta; FMA shows CAT 1 above 5 000 ft AGL, the real capability below | LOC G/S approach | PRO-NOR-SOP-18-C p.542 |
| FG left-turn condition | right turn in HDG/TRK and, within 180 ms, FCU target minus current heading/track (initially above 85 deg) falls below 85 deg then rises above 95 deg | HDG or TRK | PRO-SUP-22-20-20 p.826 |
| Geometric segment fuel error | a long segment (for example above 100 nm) may give a 1.5 t error in the destination fuel prediction | descent with two altitude constraints | PRO-SUP-22-20-15 p.820 |
| ECON CRUISE update rate | 0.01 Mach/min after the new CRZ FL is reached | after a missed step climb deletion | PRO-SUP-22-20-15 p.824 |
| Fast IRS alignment threshold | IRS position at or above 5 nm from the FMGC position | ground | PRO-SUP-34 p.896 |
| TCAS vertical speed | limit to 1 500 ft/min in the last 2 000 ft of a climb or descent | especially with converging traffic about to level off 1 000 ft above or below | PRO-SUP-34 p.898 |
| PAPI / TVASI | eye-to-wheel height on approach 25 ft; minimum recommended wheel clearance over the threshold 20 ft; do not follow PAPI or "T"-VASI below 200 ft when its Minimum Eye Height over Threshold is less than 45 ft | visual segment | PRO-SUP-34 p.904 |

## System behaviour

### Position, navaids and accuracy

- WHEN an IRS is lost or off (dispatched inoperative) THEN the onside FG wrongly tells the FMS the IRS data are still valid and the FMS position is lost on the same side (IRS 1 for FMS 1, IRS 2 for FMS 2); selecting IRS 3 (ATT HDG on CAPT 3 or F/O 3) does not recover it. (PRO-SUP-22-20-15 p.819)
- WHEN the FMS position is lost after an IRS loss THEN the ND shows the message printed as "MAP NOT AVAIL GPS, PRIMARY LOST", DIR TO is unavailable on both MCDUs, and in approach transient A/THR thrust variations may occur at AP disconnection (IR 1 FAULT only). (PRO-SUP-22-20-15 p.819)
- WHEN no NAVAID is in the F-PLN and none is recommended in the inserted procedure, or the aircraft is above 12 000 ft (terminal VOR/DME, VOR/TACAN) or 18 000 ft (low altitude NAVAID), THEN the FMS may not auto-tune the expected VOR/DME or VOR/TACAN and the ND and MCDU RAD NAV page may not show it. (PRO-SUP-22-20-15 p.823)
- WHEN a navaid is tuned manually THEN it overrides auto-tuning until the manual tuning is cleared. (PRO-SUP-22-20-15 p.823)
- WHEN the navaid of an ILS approach is a DME THEN the FMS uses its own magnetic variation table instead of the variation coded for the ILS in the database; where the airport and ILS navaid variations differ by a few degrees the F-PLN legs of the ILS approach do not match the beam (or the intermediate approach waypoint), the ND trajectory for the LS approach is wrong, and guidance would be wrong if the legs were flown in NAV instead of LOC. (PRO-SUP-22-20-15 p.818)
- WHEN the EGPWS needs the aircraft position for its enhanced functions THEN the GPS supplies it and the FMS position is the backup. (PRO-SUP-34 p.905)

### Vertical modes and reversion

- WHEN the aircraft is not on the vertical profile THEN the FMS predictions rest on assumptions (for example selected speed is assumed to return at once to managed speed) and may not match the real trajectory, so the FMS may not anticipate the level-off when the FCU altitude is above the constraint in climb or below it in descent. (PRO-SUP-22-20-15 p.821)
- WHEN the aircraft reaches an altitude constraint in CLB or DES THEN the FMS requests ALT CST* to level off; because of an FMS-FG communication problem the FMGC may unduly revert to V/S, the FWC sounds a triple-click aural warning and the aircraft goes beyond the constraint. (PRO-SUP-22-20-15 p.821-822)
- WHEN the aircraft levels off at a constraint in DES with the FCU altitude below the constraint THEN the FG engages ALT CST* and arms DES to resume the descent beyond the waypoint. (PRO-SUP-22-20-15 p.822)
- WHEN, very rarely, the FMS does not see that DES is armed THEN with FINAL APP armed the FMGC may unduly disconnect the AP, disconnect it and revert to V/S, or revert to V/S; with FINAL APP not armed it may revert to V/S; the FWC sounds a triple click and the aircraft goes beyond the constraint; an AP disconnection triggers the cavalry-charge aural warning. (PRO-SUP-22-20-15 p.822)
- WHEN the FMS has two altitude constraints in the descent THEN it may define a geometric segment between them; if a deceleration is needed inside it the FMS may tag the whole segment as a speedbrake segment (half speedbrakes assumed even where no deceleration is planned) and predict extra thrust, giving erroneous fuel predictions that improve towards the end of the segment and return to normal once the second constraint is sequenced. (PRO-SUP-22-20-15 p.820)
- WHEN a selected FCU altitude above the CRZ FL is set during the FMS climb phase THEN it becomes the new CRZ FL; if it is at or above a step climb altitude the FMS deletes the step climb and displays "STEP DELETED". (PRO-SUP-22-20-15 p.823-824)
- WHEN the step climb is deleted that way THEN the FMS may fail to update ECON CLIMB and ECON CRUISE speed/Mach; ECON CRUISE then updates on reaching the new CRZ FL at 0.01 Mach/min, so the aircraft may need several minutes to reach it. (PRO-SUP-22-20-15 p.824)
- WHEN an RTA is entered (or was entered and deleted) and a profile recomputation follows (VAPP entry or altitude constraint modification) THEN the MCDU and PFD may suddenly show an erroneous speed target at the transition altitude or in DES with managed speed; it is significant at high altitude if the RTA target is lower than the pre-descent target. (PRO-SUP-22-20-15 p.821)

### Lateral modes and guidance

- WHEN NAV is engaged, LOC is armed, the aircraft is within 20 nm of the destination runway and the track differs from the QFU by less than 20 deg THEN the LOC Convergence function guides the aircraft on a track converging 20 deg from the LOC axis; NAV stays engaged (FMA NAV green) but the aircraft no longer follows the F-PLN. (PRO-SUP-22-20-15 p.824)
- WHEN the difference between track and QFU exceeds 20 deg with LOC Convergence active THEN the FMS deactivates it and the aircraft follows the F-PLN again; the function may switch on and off in succession, giving slight oscillations. (PRO-SUP-22-20-15 p.825)
- WHEN the APPR pb is pressed for a LOC G/S approach in NAV mode THEN LOC and G/S are armed and the aircraft may leave the F-PLN to capture the LOC. (PRO-NOR-SOP-18-C p.542)
- WHEN the aircraft is in a right turn in HDG or TRK and the FCU target minus current heading/track, initially above 85 deg, falls below 85 deg and then rises above 95 deg within 180 ms THEN one or both AP/FD may erroneously order a left turn (the crew requests a right turn then rapidly lowers and raises the target, or raises the target under those conditions during a right turn). (PRO-SUP-22-20-20 p.826)

### Predictions and data entry

- WHEN, in preflight, a destination exists but the FMS computes no predictions THEN amber boxes show in the ETA field of the PREDICTIVE GPS page; a manual ETA for the destination (field 1R against DEST 1L) is shown in large cyan but is not taken into account (current H2 standard); the FMS validates it only once predictions exist (GW, CRZ FL, CI and F-PLN entered); an ETA in the WPT field (3L, 3R) can be entered anyway. (PRO-SUP-22-20-15 p.818)
- WHEN an F-PLN uplink is inserted as the active F-PLN without a flight number THEN the flight number entered earlier is erased. (PRO-SUP-22-20-15 p.819)
- WHEN the MCDU INIT coordinates are changed after the end of the IRS alignment THEN "RESET IRS TO NAV" is displayed on the MCDU. (PRO-SUP-34 p.897)

### TCAS, EGPWS and visual aids (PRO-SUP-34)

- WHEN an intruder is a potential collision threat THEN a visual and aural Traffic Advisory is given; not every RA is preceded by a TA. (PRO-SUP-34 p.898)
- WHEN the intruder is a real collision threat THEN an aural and visual Resolution Advisory is given: preventive (the actual vertical speed may be maintained, the range to avoid is displayed), corrective (the actual vertical speed is in the range to avoid, a recommended fly-to range is displayed) or modified corrective (changes an RA already displayed). (PRO-SUP-34 p.898)
- WHEN an RA is received THEN always follow it, even if it leads to crossing the intruder's altitude; an intruder that is TCAS equipped may be manoeuvring in response to a coordinated RA. (PRO-SUP-34 p.898)
- WHEN there is an engine failure, flight with the landing gear down (if applicable), known nearby traffic in visual contact, or an airport or procedure the operator identifies as prone to unwanted RAs (closely spaced parallel runways, converging runways, low terrain on final) THEN select TA only mode. (PRO-SUP-34 p.898-899)
- WHEN the TERR pb-sw on the overhead panel is used THEN it enables or deactivates the EGPWS enhanced functions; with TERR ON ND not selected a terrain alert displays the terrain automatically on the ND, with the brightness of the weather radar knob (a low radar setting gives a low terrain brightness, so adjust it). (PRO-SUP-34 p.905)
- WHEN weather radar use is needed THEN refer to FCTM SI-70 (the FCOM page is only a pointer). (PRO-SUP-34 p.894)

## Open questions

- The FMGS/FG anomalies are documented misbehaviours (FMS2 Honeywell, "current H2 standard"); the FCOM does not say whether the session aircraft's FMS carries them, and whether the sim reproduces any of them is a plan decision. LOC convergence is the only item that is designed logic and matters in a normal approach (the session ILS after the go-around, flown with NAV and LOC armed or in LOC).
- p.819 prints the ND effect as one string "MAP NOT AVAIL GPS, PRIMARY LOST": probably the two ND messages "MAP NOT AVAIL" and "GPS PRIMARY LOST"; recorded as printed (the page image was not viewed). The same page says "IRS for FMS2" without a number (IRS 2 assumed).
- The ILS misalignment rule (p.818) applies when the ILS navaid is a DME and the airport and ILS variations differ. The EGSS ILS 22 has a DME (ISX, shown for reference on the RNP chart, `charts/egss-rnp.md`); whether the database variation differs there is unknown. Flying LOC/G/S (not NAV) avoids it.
- PRO-SUP-34 p.900-903 carry no text layer: a low-resolution look shows TCAS RA scenario tables (aural warning, PFD/ND display, crew response); they were not transcribed (TCAS procedures are in PRO-ABN-34, not read). The pictogram next to "LOC B/C FPA" in the minima table (p.905) has no stated meaning.
- TA-only cases differ between PRO-SUP-34 p.898-899 (adds engine failure and gear down) and PRO-NOR-SOP-18-B p.537 (only the nearby-traffic and particular-airport cases, "FAA recommends"). Both are recorded; no conflict found.
- DSC pages cited (DSC-22_30-80-30-10 LOC convergence and APPR mode, DSC-34-80-10 TCAS, DSC-22_20-20-20 estimated position uncertainty) are not in the FCOM volume read, so the exact FMS logic behind these rules is not available.
- PRO-SUP-22-10 (automatic and manual FMGS reset, other abnormal procedures, p.806-817) was outside the assigned pages and not read; it is the natural companion of this file for abnormal FMGS behaviour.
- Approach-phase activation, "CHECK APPR SELECTION" and ILS FMA rules are not in PRO-SUP-22-20 or PRO-SUP-34; they are in `systems/fmgs-inflight.md` and `approach/rnp-apch.md`. The p.528-529 guidance cross-reference table (which approaches allow FINAL APP) is in `approach/rnp-apch.md` and `sop/approach.md`.
- The tolerance tables (p.895) were read from text positions; the column headings and the six rows are consistent, but the page image was not viewed.
