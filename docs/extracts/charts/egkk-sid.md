---
topic: charts/egkk-sid
sources:
  - doc: charts
    section: "20-3X8 (WIZAD 4M, WIZAD 4V)"
    pages: 2
    revision: "1 AUG 25 (Eff 7 Aug)"
  - doc: charts
    section: "20-3U (WIZAD 1X RNAV)"
    pages: 3
    revision: "21 JAN 22 (Eff 27 Jan)"
status: reviewed
---

# EGKK SIDs on the supplied pages (all to WIZAD)

Ref format: Jeppesen chart number, then the PDF page (for example `20-3X8 p.2`). Courses are magnetic. Image detail was read at 200 dpi. Chart CHANGES lines: 20-3X8 "None."; 20-3U "Tactical routing note revised."

How to read the Navigation data tables: one row per leg, ending at the Fix. Course, Dist and the turn direction describe the leg into that fix. Altitude and Speed are the constraint at the fix. Altitude notation: `6000` at, `A5000` at or above, `B6000` at or below, `A3000B6000` window. Speed `MAX 250` is the chart's "MAX 250 KT". The charts print no ARINC leg types and no coordinates for any SID fix, so every leg type is `(inferred)` from the routing text and every Lat/Lon is "not printed".

## SIDs found

| SID | Designator | Runway | Type | Chart | Ref |
|---|---|---|---|---|---|
| WIZAD 4M | WIZA4M | 26L | conventional (VOR/DME) | 20-3X8 | 20-3X8 p.2 |
| WIZAD 4V | WIZA4V | 26R | conventional (VOR/DME), same routing as 4M | 20-3X8 | 20-3X8 p.2 |
| WIZAD 1X | WIZA1X | 26L | RNAV 1 (DME/DME or GNSS) | 20-3U | 20-3U p.3 |

No other SID is on pages 2 and 3. The noise preferential routes charts 20-4A (cited by 20-3X8) and 20-4 (cited by 20-3U) are not in the supplied PDF.

## Common data

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Transition altitude | 6000 ft | | 20-3X8 p.2; 20-3U p.3 |
| Aerodrome elevation | 203 ft | | 20-3X8 p.2; 20-3U p.3 |
| SPEED | MAX 250 KT below FL100 unless otherwise authorized | all three SIDs | 20-3X8 p.2; 20-3U p.3 |
| WARNING | Due to interaction with other routes do not climb above 6000 unless cleared by ATC | all three SIDs | 20-3X8 p.2; 20-3U p.3 |
| WARNING | No turns below 710 (unit not printed) | all three SIDs | 20-3X8 p.2; 20-3U p.3 |
| SID level / initial climb clearance | no separate initial climb altitude is printed; do not climb above the SID level (6000) until instructed by ATC; the initial cleared altitude is given by ATC | 20-3X8 note 4 | 20-3X8 p.2 |
| WIZAD SIDs | tactical routings allocated by ATC to alleviate airspace congestion; pilots unable to accept must inform ATC and are reallocated MIMFO SIDs; not to be used for flight planning | | 20-3X8 p.2; 20-3U p.3 |
| Average track mileage | 55 NM to WIZAD | | 20-3X8 p.2 |
| Delivery frequency | 121.955 | request clearance via SID | 20-3X8 p.2 |
| Director frequency | 118.950 | | 20-3X8 p.2 |
| Navaids on the route | MAY VOR/DME 117.9; DVR VOR/DME 114.95; LOC/DME 110.9 IWW | | 20-3X8 p.2; 20-3U p.3 |

R/T and procedure notes for 20-3X8 (WIZAD 4M, 4V):

1. When instructed contact GATWICK Director, report c/s, SID designator, current altitude and initial cleared altitude at first contact with LONDON Control.
2. SIDs include noise preferential routes (refer to 20-4A).
3. Cruising levels will be issued after TAKE-OFF by LONDON Control.
4. Do not climb above SID level until instructed by ATC.
5. Crew shall request ATC clearance via SID when obtaining their clearance from GATWICK Delivery. Aircraft which do not request clearance to fly SID will be issued with an RNAV 1 SID.

(Ref for the five notes: 20-3X8 p.2.)

## WIZAD 4M (RWY 26L) and WIZAD 4V (RWY 26R)

Routing text: "Straight ahead to D2.3 IWW, turn LEFT, intercept MAY R282 inbound by D13.0 MAY, cross D9.0 MAY at or above 3000 (MAX 6000), to MAY VOR, cross at or above 5000 (MAX 6000), turn LEFT, intercept DVR R258 inbound, cross D35.0 DVR at 6000, to WIZAD, cross at 6000." (20-3X8 p.2). The chart shows one runway symbol and one routing for both runways.

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Initial climb | straight ahead on the runway track (257° printed) to D2.3 IWW | | 20-3X8 p.2 |
| Climb gradient (noise) | cross the Noise Monitoring Terminal (refer to 20-4A) at a minimum of 1210, thereafter maintain a minimum climb gradient of 4% to 3000 | due to noise abatement | 20-3X8 p.2 |
| 4% rate of climb by ground speed (fpm) | 75 kt 304; 100 kt 405; 150 kt 608; 200 kt 810; 250 kt 1013; 300 kt 1215 | table on the chart | 20-3X8 p.2 |
| SID end point | WIZAD, cross at 6000 | no further route printed; ATC (LONDON Control) continues | 20-3X8 p.2 |
| WIZAD position | printed as D15.6 DVR on R258; "D32.2" is printed along the final leg (distance from MAY, reference navaid inferred) | | 20-3X8 p.2 |

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | D2.3 IWW | not printed | not printed | CD (inferred) | 257 | | | | straight ahead from the runway to 2.3 DME of LOC/DME 110.9 IWW; no turns below 710; the Noise Monitoring Terminal position is on 20-4A (not supplied) | 20-3X8 p.2 |
| 2 | D13.0 MAY | not printed | not printed | CI (inferred) | 102 | | | | at D2.3 IWW turn LEFT (257° to 102°, about 155°) and intercept MAY R282 inbound by D13.0 MAY; inbound course 102° printed | 20-3X8 p.2 |
| 3 | D9.0 MAY | not printed | not printed | CF (inferred) | 102 | 4.0 | A3000B6000 | | on MAY R282 inbound | 20-3X8 p.2 |
| 4 | MAY | not printed | not printed | CF (inferred) | 102 | 9.0 | A5000B6000 | | MAY VOR/DME 117.9; "R282" printed on the leg | 20-3X8 p.2 |
| 5 | D35.0 DVR | not printed | not printed | CF (inferred) | 078 | 12.8 | 6000 | | at MAY turn LEFT and intercept DVR R258 inbound (course 078° printed) | 20-3X8 p.2 |
| 6 | WIZAD | not printed | not printed | CF (inferred) | 078 | 19.4 | 6000 | | SID end; D15.6 DVR R258 (printed); DVR VOR/DME 114.95 | 20-3X8 p.2 |

## WIZAD 1X (RNAV 1, DME/DME or GNSS, RWY 26L)

Routing text: "Climb straight ahead to KKW04, turn LEFT to KKS06, turn LEFT to KKS09, turn RIGHT to KKS14 - MAY VOR, turn LEFT to KKS33 - WIZAD." (20-3U p.3).

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Minimum climb gradient | 7.4% to 810 | "This SID requires a minimum climb gradient of 7.4% to 810" | 20-3U p.3 |
| 7.4% rate of climb by ground speed (fpm) | 75 kt 562; 100 kt 749; 150 kt 1124; 200 kt 1499; 250 kt 1873; 300 kt 2248 | table on the chart | 20-3U p.3 |
| SID end point | WIZAD, 6000, MAX 250 KT | no further route printed | 20-3U p.3 |
| Navigation requirement | RNAV 1; only for approved aircraft that are GNSS equipped or have DME/DME and INS/IRU with automatic runway updating; operated per JAA TGL-10 or equivalent | notes 1, 2, 8 | 20-3U p.3 |

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | KKW04 | not printed | not printed | CF (inferred) | 257 | 4.0 | A2000B6000 | MAX 220 | climb straight ahead on the runway 26L track; 4.0 NM measured from the runway end as drawn; no turns below 710 | 20-3U p.3 |
| 2 | KKS06 | not printed | not printed | TF (inferred) | 167 | 3.6 | A3000B6000 | MAX 220 | turn LEFT at KKW04 | 20-3U p.3 |
| 3 | KKS09 | not printed | not printed | TF (inferred) | 097 | 4.5 | none printed | MAX 250 | turn LEFT at KKS06 | 20-3U p.3 |
| 4 | KKS14 | not printed | not printed | TF (inferred) | 103 | 2.5 | A4000B6000 | MAX 250 | turn RIGHT at KKS09 | 20-3U p.3 |
| 5 | MAY | not printed | not printed | TF (inferred) | 103 | 9.0 | A5000B6000 | MAX 250 | MAY VOR/DME 117.9; "R283" printed on the leg | 20-3U p.3 |
| 6 | KKS33 | not printed | not printed | TF (inferred) | 078 | 12.8 | 6000 | MAX 250 | turn LEFT at MAY | 20-3U p.3 |
| 7 | WIZAD | not printed | not printed | TF (inferred) | 079 | 19.4 | 6000 | MAX 250 | SID end | 20-3U p.3 |

Notes for 20-3U (Ref: 20-3U p.3):

1. RNAV 1.
2. RNAV 1 SIDs are available only for approved aircraft that are either GNSS equipped or that have DME/DME and INS/IRU with automatic runway updating capability.
3. When instructed contact LONDON Control, report C/S, SID designator, current altitude and initial cleared altitude.
4. SIDs include noise preferential routes (refer to 20-4).
5. Cruising levels will be issued after TAKE-OFF by LONDON Control.
6. EXPECT close-in obstacles.
7. All RNAV flight planned aircraft shall be allocated the RNAV SID. Crew must request ATC clearance via the SID version if required.
8. Only available to approved ACFT which are equipped and operated in accordance with the requirements of JAA TGL-10 or equivalent.

## Open questions

- No coordinates are printed for D2.3 IWW, D13.0 MAY, D9.0 MAY, D35.0 DVR, WIZAD, KKW04, KKS06, KKS09, KKS14, KKS33, MAY, DVR or the runway ends. They must come from the UK AIP (the plan cross-checks against it).
- Leg types are not printed. CD (straight ahead to a DME distance), CI (turn and intercept the radial) and the CF/TF choices are inferred. The first legs of the RNAV SID (CF from the runway) and the intercept legs of 4M/4V could be coded differently in the navigation database.
- Unit of "No turns below 710" is not printed (feet assumed, not verified).
- No initial climb altitude other than "do not climb above 6000 unless cleared" is printed. The 20-4 and 20-4A noise charts are not in the supplied pages, so the noise monitoring terminal position and the noise preferential routing are unavailable.
- 20-3U is dated 21 JAN 22 (Eff 27 Jan) whereas 20-3X8 is dated 1 AUG 25: the RNAV chart is older and its currency is unconfirmed. It also uses R283 / 103° into MAY where 4M/4V use R282 / 102°.
- WIZAD 4V (RWY 26R) shares the 4M routing and the single D2.3 IWW DME fix; the chart does not say which localizer DME is meant for 26R. The "D32.2" label near WIZAD is read as the distance from MAY (equals 12.8 + 19.4).
- The page map listed p.2 as "20-3X8 / 20-4A" and p.3 as "20-3U / 20-4": only 20-3X8 and 20-3U are on those pages.
- The asterisk before "GATWICK Delivery" on 20-3X8 is not explained; the LONDON Control frequency is not printed.
- CD and CI are valid ARINC 424 leg types but are not in the list given in docs/intake/extract-format.md (IF, TF, CF, DF, CA, FA, VA, VM, VI, HM, RF). If the FMS model lacks them, the first leg could be modelled as a straight climb to a DME distance and the second as a turn to intercept the radial.
