---
topic: charts/eggw
sources:
  - doc: lpc
    section: "EGGW 50-1R (radar minimum altitudes)"
    pages: 16
    revision: "18 FEB 22 (Eff 24 Feb)"
  - doc: lpc
    section: "EGGW 50-2B (DET 2A / LOGAN 2A RNAV arrivals, all runways)"
    pages: 17
    revision: "18 FEB 22 (Eff 24 Feb)"
  - doc: lpc
    section: "EGGW 50-9 (aerodrome)"
    pages: 18
    revision: "23 DEC 22 (Eff 29 Dec)"
  - doc: lpc
    section: "EGGW 51-0C (conventional initial approach via ABBOT, NDB ILS DME or NDB LOC DME Rwy 25)"
    pages: 19
    revision: "25 MAR 22"
  - doc: lpc
    section: "EGGW 51-2 (CAT I/II/III NDB ILS DME Rwy 25)"
    pages: 20
    revision: "18 FEB 22 (Eff 24 Feb)"
status: draft
---

# EGGW / LTN London Luton: the alternate in the LPC pack

Ref format: Jeppesen chart number, then the page of the LPC document (`51-2 LPC p.20`). This file follows the LPC editions; newer editions of 50-9, 51-0C and 51-2 in `CHARTS.pdf` are compared in `lpc/lpc-charts.md`. Read from 200 dpi renders of each page. Heights in ft, courses magnetic. No fix coordinates and no ARINC leg types are printed, so every Lat/Lon is "not printed" and every leg type is `(inferred)`. Chart CHANGES lines: 50-1R "LUTON Radar freq, LUTON Director & notes added."; 50-2B "Airport elevation revised, chart reindexed."; 50-9 "Twy K label added."; 51-0C "None."; 51-2 "Re-indexed, apt elev, MHA, SDF withdrawn, FITME IF, new AOM."

## Aerodrome

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Aerodrome | EGGW/LTN LUTON, LONDON, UK | | 50-9 LPC p.18 |
| ARP | N51 52.5 W000 22.1 | | 50-9 LPC p.18 |
| Aerodrome elevation | 527 ft | | 50-9 LPC p.18; 50-1R LPC p.16; 51-2 LPC p.20 |
| Magnetic variation | VAR 0° | north arrow on the plan | 50-9 LPC p.18 |
| Altimeter setting | hPa | | 50-1R LPC p.16; 51-2 LPC p.20 |
| Transition altitude / level | 6000 ft / By ATC | | 50-1R LPC p.16; 51-2 LPC p.20; 51-0C LPC p.19 |
| Runway | 07/25 (074°/254°), 7093 ft / 2162 m long, 148 ft / 45 m wide, grooved | | 50-9 LPC p.18 |
| Elevations on the plan | 515 ft at the west end (threshold 07); 508 ft at the east end (threshold 25) | "Rwy 508'" on 51-2 | 50-9 LPC p.18; 51-2 LPC p.20 |
| Stopway | 187 ft / 57 m at the west end | beyond the end of runway 25 | 50-9 LPC p.18 |
| Lighting and aids, 07 and 25 | HIRL, CL (spacing 15 m), HIALS-II, TDZ, PAPI-L (3.0°), RVR | | 50-9 LPC p.18 |
| Landing distance beyond, rwy 25 | threshold 6824 ft / 2080 m; glide slope 5852 ft / 1784 m | | 50-9 LPC p.18 |
| Landing distance beyond, rwy 07 | glide slope 6182 ft / 1884 m; threshold value not printed in the 07 row | | 50-9 LPC p.18 |
| Take-off run available, rwy 25 | from the runway head 7093 ft (2162 m); Twy A intersection 5810 ft (1771 m); Twy C intersection 3455 ft (1053 m) | note 4 | 50-9 LPC p.18 |
| Take-off run available, rwy 07 | from the runway head 7093 ft (2162 m); Twy B intersection 6503 ft (1982 m); Twy H intersection 5538 ft (1688 m); Twy C intersection 3714 ft (1132 m) | note 4 | 50-9 LPC p.18 |
| Turn-offs onto Twy C | "Turn-offs from Rwy 07/25 onto Twy C prohibited except when authorised by ATC." | note 1 | 50-9 LPC p.18 |
| Hot spot HS1 | "Collison risk and mis-route hotspot." (spelling as printed), around Twys A/B near A6, B6 | | 50-9 LPC p.18 |
| LVP, arriving traffic | report "RWY vacated" when the aircraft has passed the last alternate yellow and green centreline lights (the extent of the ILS LOC sensitive area) | during CAT II/III | 50-9 LPC p.18 |
| LVP, departing traffic | RWY 07: B1 holding point; RWY 25: A1 holding point | during CAT II/III | 50-9 LPC p.18 |

## Frequencies

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| ATIS | 120.580 | | 50-9 LPC p.18; 51-2 LPC p.20 |
| LUTON Delivery | 121.885 (by ATC) | | 50-9 LPC p.18 |
| Ground | 121.755 (asterisk printed) | | 50-9 LPC p.18; 51-2 LPC p.20 |
| Tower | 132.555; 126.725 (by ATC) | 50-9 prints 132.555 only | 50-9 LPC p.18; 51-2 LPC p.20 |
| LUTON Radar (APP) | 129.550, 132.050 | 51-2 and 51-0C print 129.550 only | 50-1R LPC p.16; 51-2 LPC p.20 |
| LUTON Director (R) | 128.750 | | 50-1R LPC p.16 |

## Take-off minima (Std/State)

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Low-visibility take-off, HIRL & CL (spacing 15 m or less) and relevant RVR | TDZ R125 m, Mid R125 m, Rollout R125 m | R75 m with an approved lateral guidance system or HUD/HUDLS (note 1) | 50-9 LPC p.18 |
| Low-visibility take-off, RL & CL and relevant RVR | TDZ R150 m, Mid R150 m, Rollout R150 m | | 50-9 LPC p.18 |
| RL & CL | R200 m | | 50-9 LPC p.18 |
| RL & RCLM (day) / RL or CL (night) | R300 m | | 50-9 LPC p.18 |
| RL or RCLM (day) / RL or CL (night) | R/V400 m | | 50-9 LPC p.18 |
| Adequate visual reference | day R/V500 m; night NA | | 50-9 LPC p.18 |

## Radar minimum altitudes (50-1R)

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Area values | 2000 (main area and its north-west and north-east edges), 2200 (south-west edge), 2100 (south-east edge), two boxes at 1500 (one west, one east of the airport around LUT) | radar minimum altitudes, ft; area boundaries are not given in figures | 50-1R LPC p.16 |
| Use | "This chart may only be used for cross-checking of altitudes assigned when in receipt of an ATC surveillance service." | | 50-1R LPC p.16 |
| Outside the area | the radar controller allocates the minimum sector altitude or 1000 ft above any fixed obstacle within 5 NM of the aircraft, or within the sector 15 NM ahead and 20° either side of the track; 3 NM or 10 NM when the aircraft is within 15 NM of the radar antenna | | 50-1R LPC p.16 |
| Loss of communication, initial approach | continue visually or by an appropriate approved final approach aid; if not possible, proceed at the last assigned level to LUT Lctr | | 50-1R LPC p.16 |
| Loss of communication, intermediate and final approach | continue visually or by an appropriate final approach aid; if not possible, follow the missed approach procedure to LUT Lctr at 3000 | | 50-1R LPC p.16 |
| Final approach vectoring | descent below the surveillance minimum altitude area to the final approach vectoring altitude only when established on the final approach track, or on an intercept of 40° or less and (for approaches other than SRA) cleared to intercept | | 50-1R LPC p.16 |
| Navaids drawn | LUT LCTR (345), BNN VOR DME, BKY VOR DME, BPK VOR DME, CIT LCTR, HEN NDB, CHT NDB; obstacle 1154 ft south of the airport | | 50-1R LPC p.16 |

## Arrivals: DET 2A and LOGAN 2A (50-2B, RNAV 5, all runways)

Speed: "MAX 250 KT BELOW FL100 UNLESS OTHERWISE AUTHORIZED BY ATC". Notes: "1. Standard routes may be varied by ATC. 2. ACFT may be instructed 'direct to' (wpt) following RADAR vectoring." Warning: "Do not proceed beyond ABBOT without ATC clearance." Descent planning: LOGAN 2A FL100 by LOGAN, FL080 by ABBOT; DET 2A FL170 by DET VOR, FL080 by ABBOT; "ACTUAL DESCENT CLEARANCE WILL BE AS DIRECTED BY ATC." Routing as printed: "LOGAN (FL100) - CLN VOR (K250-) - ABBOT (K220-; FL080)"; "DET VOR (FL170) - LOFFO (K250-) - ABBOT (K220-; FL080)". (50-2B LPC p.17)

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | LOGAN | not printed | not printed | IF (inferred) | | | FL100 (planning) | | LOGAN 2A start; hold 289° inbound, left turns (inferred from the drawing; outbound 109°): MAX 240 KT FL150–FL410, MAX 220 KT FL100–FL140, MAX FL410, MHA FL100 | 50-2B LPC p.17 |
| 2 | CLN | not printed | not printed | TF (inferred) | 289 | 18.3 | | B250 | Clacton VOR DME 114.55 | 50-2B LPC p.17 |
| 3 | ABBOT | not printed | not printed | TF (inferred) | 296 | 22.7 | FL080 (planning) | B220 | hold 265° inbound, right turns (inferred from the drawing), 6.0 NM legs (outbound 085°): MAX 220 KT, MAX FL140, MHA FL080 | 50-2B LPC p.17 |

DET 2A: DET (117.3, FL170 planning) – 360° 32.0 NM – LOFFO (MAX 250 KT) – 360° 10.8 NM – ABBOT. (50-2B LPC p.17)

## Conventional initial approach via ABBOT (51-0C)

Warning 1: "Procedure contains stepped descent for ATC and airspace requirements. Departure routes cross beneath these procedures. Strict compliance with altitude requirements is essential." Note 2: "Initial approach procedures are designed for manoeuvring speeds up to 220 KT TAS and assume acft can maintain a descent gradient of approximately 300' per NM." Note 3: "ILS DME reads zero at rwy 25 threshold." (51-0C LPC p.19)

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | ABBOT (IAF) | not printed | not printed | IF (inferred) | | | leaving FL080 | | D20.0 / R-085 BKY; hold 265° inbound, right turns (inferred from the drawing; outbound 085°) to D26.0 BKY: MAX 220 KT, MAX FL140, MHA FL080 | 51-0C LPC p.19 |
| 2 | D12.0 BKY | not printed | not printed | TF (inferred) | 265 | 8.0 | 6000 MANDATORY | | | 51-0C LPC p.19 |
| 3 | D6.0 BKY [D085F] | not printed | not printed | TF (inferred) | 265 | 6.0 | 6000 MANDATORY | | | 51-0C LPC p.19 |
| 4 | BKY | not printed | not printed | TF (inferred) | 265 | 6.0 | 3000 | | Barkway VOR DME 116.25; 3000 printed under the D6.0 BKY–BKY leg | 51-0C LPC p.19 |
| 5 | D3.3 BKY | not printed | not printed | CF (inferred) | 217 | 3.3 | | | then left onto the localizer | 51-0C LPC p.19 |
| 6 | D7.7 ILJ [FF25] | not printed | not printed | TF (inferred) | not printed | | 3000 (51-2) | | the drawn track joins the 254° localizer at D7.7 ILJ; final approach on 51-2 / 51-2A | 51-0C LPC p.19; 51-2 LPC p.20 |

## ILS DME Rwy 25 (51-2, CAT I/II/III NDB ILS DME)

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Localizer | ILJ, 109.15 (asterisk printed); ILS DME 109.15 ILJ | "ILS DME reads zero at rwy 25 threshold" | 51-2 LPC p.20 |
| Final approach course | 254° | | 51-2 LPC p.20 |
| Glide slope / TCH | 3.00° / 55 ft | | 51-2 LPC p.20 |
| FAF (glide slope intercept) | D7.7 ILJ [FF25], 3000 ft (2492 ft above the threshold) | | 51-2 LPC p.20 |
| IF | FITME, D10.7 ILJ, 3000 ft | "Acft radar vectored/flying RNAV transition." (note 3) | 51-2 LPC p.20 |
| Locator | LUT 345 (IAF), D3.9 ILJ, D13.0 / R-244 BKY; glide slope 1800 ft at LUT | | 51-2 LPC p.20 |
| Hold | at LUT: inbound 254° on the final approach track, right turns (inferred from the drawing), outbound 074° to D10.0 ILJ; MAX 210 KT, MHA 1800 ft ("Acft will normally be required to hold not lower than 3000'.", note 2); "Shuttle in holding if necessary." | | 51-2 LPC p.20 |
| CAT I ILS DA(H) | 708 ft (200 ft) | | 51-2 LPC p.20 |
| CAT I RVR | full lights R550 m; TDZ or CL out R550 m; ALS out R1200 m | note 2, attached to the "TDZ or CL out" value: "R750m when a Flight Director or Autopilot or HUD to DA is not used." | 51-2 LPC p.20 |
| CAT II | DA(H) 608 ft (100 ft), RA 132 ft, R300 m (CAT D without autoland R350 m) | "WARNING: DUE TO SLOPING TERRAIN IN THE APCH AREA, THE RATE OF RADIO ALT HEIGHT REDUCTION PRIOR TO THRESH WILL BE APRX DOUBLE THE NORMAL RATE." | 51-2 LPC p.20 |
| CAT IIIA / IIIB | DH 50 ft, R200 m / R75 m | special aircrew and aircraft certification required (note 1) | 51-2 LPC p.20 |
| Circle-to-land MDA(H) | CAT A 1100 ft (573) V1500 m; CAT B 1100 (573) V1600 m; CAT C 1300 (773) V2400 m; CAT D 1300 (773) V3600 m | max kt 100 / 135 / 180 / 205 | 51-2 LPC p.20 |
| ILS DME / altitude | 1.0 890; 2.0 1200; 3.0 1510; 4.0 1830; 5.0 2150; 6.0 2460; 7.0 2780 | | 51-2 LPC p.20 |
| Rate of descent on 3.00° | 70 kt 372; 90 kt 478; 100 kt 531; 120 kt 637; 140 kt 743; 160 kt 849 (fpm) | | 51-2 LPC p.20 |
| MSA (LUT Lctr) | 090°–270° (north): 2000; 270°–360°: 2100; 360°–090°: 2200 (ft) | as drawn: 2000 in the upper half, 2200 lower left, 2100 lower right | 51-2 LPC p.20; 51-0C LPC p.19 |
| Rwy Elev / Alt Set | 18 hPa / hPa | | 51-2 LPC p.20 |
| Notes | "1. CAT II/III: Special Aircrew & Acft Certification Required. 2. Acft can normally expect to be radar vectored onto final. 3. ILS DME reads zero at rwy 25 threshold. 4. Acft unable to receive DME, inform ATC." | | 51-2 LPC p.20 |
| Lights | HIALS, PAPI | profile | 51-2 LPC p.20 |
| Obstacle | 920 ft, west of D1.5 ILJ | | 51-2 LPC p.20 |
| Other approaches | "FOR RNAV INITIAL APCH SEE 51-0B, FOR CONVENTIONAL INITIAL APCH SEE 51-0C" | 51-0B and 51-2A are not in the pack | 51-2 LPC p.20 |

## Final approach legs

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | FITME (IF) | not printed | not printed | IF (inferred) | 254 | | 3000 | | D10.7 ILJ | 51-2 LPC p.20 |
| 2 | D7.7 ILJ [FF25] | not printed | not printed | TF (inferred) | 254 | 3.0 (inferred) | 3000 | | FAF, glide slope intercept | 51-2 LPC p.20 |
| 3 | LUT (D3.9 ILJ) | not printed | not printed | TF (inferred) | 254 | 3.8 | glide slope 1800 | | locator 345 | 51-2 LPC p.20 |
| 4 | RW25 | not printed | not printed | TF (inferred) | 254 | 3.9 | 508 | | TCH 55 ft | 51-2 LPC p.20 |

## Missed approach

Text: "Climb to 3000'. Climb STRAIGHT AHEAD to D1.5 ILJ outbound or 1500' whichever is later, then turn LEFT onto track 088° continue climb to 3000', then as directed." Radio failure (note 1): "Follow missed apch proc to 3000', then return to Lctr (D3.9 ILJ, D13.0/R-244 BKY VOR) to hold at 3000', or as directed." (51-2 LPC p.20)

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | D1.5 ILJ outbound | not printed | not printed | CD (inferred) | 254 | 1.5 from the threshold (inferred) | A1500 | | turn when at D1.5 ILJ and at or above 1500 ft, whichever is later | 51-2 LPC p.20 |
| 2 | (track 088°) | not printed | not printed | CA (inferred) | 088 | | 3000 | | LEFT turn; "then as directed" | 51-2 LPC p.20 |

## Open questions

- Hold turn directions (LUT on 51-2, ABBOT on 50-2B and 51-0C, LOGAN on 50-2B) are read from the drawings only; no text gives them.
- Rwy 07 "landing beyond threshold" distance: the cell is blank on 50-9.
- 51-2A (LOC minima), 51-0B (RNAV initial approach) and 51-1 or other Luton approaches are referenced but not in the LPC pack.
- `CHARTS.pdf` holds newer editions of 50-1R (same), 50-9 (26 SEP 25), 50-9A (26 SEP 25), 51-0C and 51-2 (11 JUL 25), but no 50-2B. The newer 51-2 moves the missed-approach turn point to D2.3 ILJ and the second Tower frequency to 126.730; the newer 51-0C gives the ABBOT hold as 264°/084° (R-084 BKY). See `lpc/lpc-charts.md`.
