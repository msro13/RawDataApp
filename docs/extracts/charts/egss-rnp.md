---
topic: charts/egss-rnp
sources:
  - doc: charts
    section: "32-3 (RNP Z Rwy 22)"
    pages: 15
    revision: "31 JAN 25"
status: reviewed
---

# EGSS RNP Z Rwy 22 (chart 32-3)

Ref format: `32-3 p.15` (Jeppesen chart number, PDF page of `CHARTS.pdf`). Courses magnetic. Read at 150 dpi with 200 dpi crops of the briefing strip, profile and minima tables. Chart CHANGES line: "New AOM layout." This approach is for runway 22 (single runway 04/22). The chart prints no ARINC leg types and no fix coordinates (only fix names), so every leg type is `(inferred)` unless the chart prints it, and every Lat/Lon is "not printed". Altitude notation: `2500` at, `B3000` at or below.

## Approach data

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Approach | RNP Z Rwy 22 (strip: "RNAV", "RNP Apch") | | 32-3 p.15 |
| Final approach course | 222° | | 32-3 p.15 |
| IF | TOTVO, 2500 ft, MAX 200 KT ("(IF)" printed) | | 32-3 p.15 |
| FAF / FAP | SS22F, MANDATORY 2500 ft (2152 ft above the threshold) | glide path 3.00° from SS22F | 32-3 p.15 |
| Glide path / TCH | 3.00° / 49 ft | | 32-3 p.15 |
| Threshold / runway elevation | 348 ft; aerodrome elevation 348 ft | | 32-3 p.15 |
| LNAV/VNAV DA(H) | 710 ft (362 ft) | | 32-3 p.15 |
| LNAV CDFA DA/MDA(H) | 770 ft (422 ft) | VNAV DA(H) in lieu of MDA(H) depends on operator policy | 32-3 p.15 |
| MAPt | RW22 ("MAP at RW22") | | 32-3 p.15 |
| Minimum temperature | -10°C | strip note | 32-3 p.15 |
| Frequencies on the strip | ATIS 127.180 and 114.550; STANSTED Radar (APP) 120.625; STANSTED Tower 123.805 and 125.550 (by ATC); *Ground 121.730 | | 32-3 p.15 |
| Alt Set / Rwy Elev / transition | hPa / 12 hPa / transition level By ATC, transition altitude 6000 ft | | 32-3 p.15 |
| MSA ARP | 090° to 180° 2000; 180° to 270° 1800; 270° to 360° 1700; 360° to 090° 2100 (ft), radius not printed | bearings to the ARP | 32-3 p.15 |
| Profile block | grey block labelled "1000'" under the TOTVO to SS22F segment; meaning not stated on the chart | see Open questions | 32-3 p.15 |
| Required RNP | not stated on the chart (no RNP value printed) | | 32-3 p.15 |
| Rate of descent on 3.00° | 70 kt 372; 90 kt 478; 100 kt 531; 120 kt 637; 140 kt 743; 160 kt 849 (fpm, by ground speed) | | 32-3 p.15 |
| Hold | none depicted on this chart | ABBOT hold is on 30-2D; the missed approach ends at BKY VOR with no hold drawn | 32-3 p.15 |
| Other obstacles drawn | Wethersfield (closed), 853 ft near BKY; ILS DME *110.5 ISX shown for reference | context | 32-3 p.15 |

No IAF or transition from the STAR (ABBOT) is drawn: TOTVO is the first charted fix (IF) and the chart does not say how aircraft reach it (radar vectors implied; the EGKK RNP chart carries such a note, this one does not).

## Approach legs

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | TOTVO | not printed | not printed | IF (printed "(IF)") | 222 | | 2500 | MAX 200 | level at 2500 to SS22F | 32-3 p.15 |
| 2 | SS22F | not printed | not printed | TF (inferred) | 222 | 3.8 | 2500 | | FAF, MANDATORY 2500 (2152 ft); glide path 3.00° intercept | 32-3 p.15 |
| 3 | RW22 | not printed | not printed | TF (inferred) | 222 | 6.6 | 348 | | MAPt; TCH 49 ft; distances: TOTVO to threshold 10.4 NM, SS22F to threshold 6.6 NM | 32-3 p.15 |

Altitude on the path by distance to RW22: 1.0 NM 710; 2.0 NM 1030; 3.0 NM 1350; 4.0 NM 1670; 5.0 NM 1990; 6.0 NM 2310 (ft). (32-3 p.15)

## Missed approach

Text: "Resume to conventional navigation at 800'. Climb STRAIGHT AHEAD to not above 3000'. At D3.1 ISX/BKY VOR R-156 turn RIGHT onto BKY VOR R-171 inbound at D8.0 BKY, continue climb as necessary to VOR at 3000', or as directed. MAX 185 KT until established on BKY VOR R-171. Acft unable to receive VOR, inform ATC." (32-3 p.15)

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | passing 800 ft | | | CA (inferred) | 222 | | 800 | | climb straight ahead from RW22; resume conventional navigation at 800 | 32-3 p.15 |
| 2 | D3.1 ISX [D222C] | not printed | not printed | CF (inferred) | 222 | 3.1 (inferred, DME from the threshold) | B3000 | MAX 185 | D3.1 ISX = BKY R-156; "MAX 3000" printed at D3.1 ISX; "Not above 3000" box | 32-3 p.15 |
| 3 | D8.0 BKY [D171H] | not printed | not printed | DF (inferred) | | | | MAX 185 | turn RIGHT onto BKY R-171 inbound; MAX 185 KT until established | 32-3 p.15 |
| 4 | BKY | not printed | not printed | TF (inferred) | 351 | 8.0 (inferred from the fix name D8.0 BKY) | 3000 | | Barkway VOR/DME 116.25; climb to 3000 at the VOR "or as directed"; inbound course 351° printed | 32-3 p.15 |

## Minima

R = RVR, V = visibility. Categories A to D. Max kt is the circling speed limit per category. ALS = approach lights. This chart has no "TDZ or CL out" column.

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| LNAV/VNAV DA(H) 710 ft (362 ft) | R1000m | A to D, approach lights in use | 32-3 p.15 |
| LNAV/VNAV DA(H) 710 ft (362 ft) | R1500m (A, B); R1700m (C, D) | ALS out | 32-3 p.15 |
| LNAV CDFA DA/MDA(H) 770 ft (422 ft) | R1300m | A to D, approach lights in use; VNAV DA(H) in lieu of MDA(H) depends on operator policy | 32-3 p.15 |
| LNAV CDFA DA/MDA(H) 770 ft (422 ft) | R1500m (A, B); R2000m (C, D) | ALS out | 32-3 p.15 |
| Circle-to-land, category A (max 100 kt) | MDA(H) 900 ft (552 ft), V1500m | | 32-3 p.15 |
| Circle-to-land, category B (max 135 kt) | MDA(H) 900 ft (552 ft), V1600m | | 32-3 p.15 |
| Circle-to-land, category C (max 180 kt) | MDA(H) 1030 ft (682 ft), V2400m | | 32-3 p.15 |
| Circle-to-land, category D (max 205 kt) | MDA(H) 1050 ft (702 ft), V3600m | | 32-3 p.15 |

Relation to the ILS DA on 31-2 (for the planned scenario): ILS DA 548 ft (200 ft above the threshold) and LNAV/VNAV DA 710 ft (362 ft), so a cloud base between 200 and 362 ft above the threshold (548 to 710 ft amsl) lies between the two decision altitudes. The charts do not give the approach-ban values (company OM).

## Open questions

- No fix coordinates are printed (TOTVO, SS22F, RW22, D3.1 ISX, D8.0 BKY, BKY). They must come from the UK AIP.
- The required RNP value (for example RNP 0.3) is not printed on the chart, and no RF or radius is shown.
- Meaning of the grey "1000'" block under TOTVO to SS22F is not stated (possibly a segment clearance figure).
- "Rwy Elev: 12 hPa" here but "13 hPa" on the ILS chart 31-2.
- No transition, IAF or hold leading to TOTVO is printed. The ABBOT hold and radar vectoring (30-2D) precede it.
- The path from D3.1 ISX to D8.0 BKY is drawn as a smooth arc (DF assumed); distances D3.1 ISX to D8.0 BKY, and the 3.1 and 8.0 NM figures, are derived from DME values, not printed.
- The word "MANDATORY" is printed at SS22F and not at TOTVO; the 2500 ft at TOTVO is read as an at-altitude constraint.
- Missed approach: "Resume to conventional navigation at 800'" does not say whether the first segment is an RNAV leg coded in the database or a heading.
