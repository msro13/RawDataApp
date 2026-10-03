---
topic: charts/egss-airport
sources:
  - doc: charts
    section: "30-9 (EGSS aerodrome chart)"
    pages: 12
    revision: "31 JAN 25"
  - doc: charts
    section: "30-9A (EGSS parking stands)"
    pages: 13
    revision: "31 JAN 25"
  - doc: charts
    section: "30-1R (radar minimum altitudes)"
    pages: 9
    revision: "18 FEB 22 (Eff 24 Feb)"
  - doc: charts
    section: "31-2, 32-3, 30-2D (Tower 125.550, Radar, MSA, navaid frequencies only)"
    pages: 10, 14-15
    revision: "19 SEP 25 (30-2D); 31 JAN 25 (31-2, 32-3)"
status: reviewed
---

# EGSS / STN London Stansted: aerodrome data

Ref format: Jeppesen chart number, then the PDF page of `CHARTS.pdf` (for example `30-9 p.12`). Heights in ft, distances in m or ft as printed, courses magnetic. Aerodrome pages were read at 150 dpi, with 200 dpi crops of the tables, notes and runway labels. Chart CHANGES lines: 30-9 "New AOM layout."; 30-9A "None."; 30-1R "Radar callsign, notes added."

## Aerodrome

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Aerodrome | EGSS/STN STANSTED, LONDON, UK | | 30-9 p.12 |
| ARP | N51 53.1 E000 14.1 | | 30-9 p.12 |
| Aerodrome elevation | 348 ft | "Apt Elev" | 30-9 p.12; 30-1R p.9 |
| Magnetic variation | 1°E | north arrow on the plan | 30-9 p.12 |
| Altimeter setting | hPa | | 30-1R p.9 |
| Transition altitude | 6000 ft | | 30-1R p.9; 31-2 p.14; 32-3 p.15 |
| Transition level | By ATC | | 30-1R p.9; 31-2 p.14 |
| Runways | one runway, 04/22 (042°/222°) | | 30-9 p.12 |
| Departure clearance | clearance is available for departing aircraft approximately 22 min before departure on the Delivery frequency, otherwise Ground, and must be obtained at least 10 min before start-up to allow data to be processed; failure to do so may incur delays | note 1 (marker on the Delivery frequency) | 30-9 p.12 |
| Rwy 04 CAT II/III operations | aircraft on Twy G with wingspan greater than 118 ft / 36 m may be required to cross the runway at V for departure | note 2 | 30-9 p.12 |

## Frequencies

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| ATIS | 127.180 and 114.550 | ACARS: DCL (departure clearance); 114.550 is the same as the CLN VOR frequency, so probably ATIS also on the VOR (inferred) | 30-9 p.12; 30-2D p.10 |
| STANSTED Delivery | 121.955 | asterisk printed before the name; see note 1 | 30-9 p.12 |
| Ground | 121.730 | asterisk printed before the name | 30-9 p.12; 31-2 p.14 |
| Tower | 123.805 | | 30-9 p.12; 31-2 p.14 |
| Tower (second) | 125.550 | "(by ATC)", printed on the approach charts only | 31-2 p.14; 32-3 p.15 |
| STANSTED Radar (APP) | 120.625 | | 30-1R p.9; 31-2 p.14; 32-3 p.15 |
| STANSTED Director (R) | 136.2 | asterisk printed before the name | 30-1R p.9 |

## Navaids shown (frequencies as printed; no coordinates printed)

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | ISX | not printed | not printed | | 222 | | | | LOC/DME 110.5 (asterisk printed), ILS Rwy 22; "ILS DME reads zero at rwy 22 threshold" | 31-2 p.14 |
| 2 | BKY | not printed | not printed | | | | | | Barkway VOR/DME 116.25 | 30-2Q p.11; 31-2 p.14 |
| 3 | DET | not printed | not printed | | | | | | Detling VOR/DME 117.3 | 30-2D p.10 |
| 4 | CLN | not printed | not printed | | | | | | Clacton VOR/DME 114.55 | 30-2D p.10 |
| 5 | BPK, LAM | not printed | not printed | | | | | | Brookmans Park VOR/DME, Lambourne VOR/DME; frequencies not printed | 30-1R p.9 |

## Runway thresholds

Threshold coordinates are not printed on any EGSS page (only the ARP). Courses are the runway headings printed in the designator bubbles.

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | ARP | N51 53.1 | E000 14.1 | | | | 348 | | aerodrome reference point | 30-9 p.12 |
| 2 | RW04 | not printed | not printed | | 042 | | 324 | | threshold elevation 324 ft (SW end); landing distance beyond the threshold 9019 ft against a 10,003 ft runway, so a displaced threshold is likely (inferred, not stated) | 30-9 p.12 |
| 3 | RW22 | not printed | not printed | | 222 | | 348 | | threshold elevation 348 ft (NE end); TCH 49 ft | 30-9 p.12; 31-2 p.14 |

## Runway data

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Length | 10,003 ft (3049 m) | plan label | 30-9 p.12 |
| Width | 151 ft (46 m) | | 30-9 p.12 |
| Surface | grooved | | 30-9 p.12 |
| Landing beyond threshold, RWY 04 | 9019 ft (2749 m); beyond glide slope 7986 ft (2434 m) | | 30-9 p.12 |
| Landing beyond threshold, RWY 22 | threshold figure left blank on the chart; beyond glide slope 8970 ft (2734 m) | | 30-9 p.12 |
| Take-off run available, RWY 04 | from rwy head 10,003 ft (3049 m); hold posn K1 9262 ft (2823 m); hold posn L1 7848 ft (2392 m); hold posn V1 6017 ft (1834 m) | note 8 | 30-9 p.12 |
| Take-off run available, RWY 22 | from rwy head 10,003 ft (3049 m); hold posn Q1 8809 ft (2685 m); hold posn P3 7657 ft (2334 m); hold posn U 6004 ft (1830 m) | note 8 | 30-9 p.12 |
| Lighting RWY 04 | HIRL (60 m), CL (15 m), ALS (LIH) 780 m, TDZ, PAPI-L 3.0° (MEHT 66 ft), HSTIL-PR and QR, RVR | notes 4, 5 | 30-9 p.12 |
| Lighting RWY 22 | HIRL (60 m), CL (15 m), ALS (LIH) 900 m, TDZ, PAPI-L 3.0° (MEHT 67 ft), HSTIL-NR and LR, RVR | notes 6, 7 | 30-9 p.12 |
| TDZ and CL lighting | not available when Reduced Distance Operations are in force | note 3 | 30-9 p.12 |

## Take-off minima

Header: "Std/State TAKE-OFF". R = RVR, V = visibility. RCLM = runway centre line markings, RL = runway lights, CL = centre line lights.

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Take-off minimum | R125m for TDZ, mid and rollout | "HIRL & CL (spacing 15m or less) & relevant RVR" under "Low Visibility Take-off". Note 1: R75m with approved lateral guidance system or HUD/HUDLS | 30-9 p.12 |
| Take-off minimum | R150m for TDZ, mid and rollout | "RL & CL & relevant RVR" under "Low Visibility Take-off" | 30-9 p.12 |
| Take-off minimum | R200m | "RL & CL" under "Low Visibility Take-off" | 30-9 p.12 |
| Take-off minimum | R300m | DAY "RL & RCLM"; NIGHT "RL or CL"; the "Low Visibility Take-off" header also spans this column | 30-9 p.12 |
| Take-off minimum | R/V400m | DAY "RL or RCLM"; NIGHT "RL or CL" | 30-9 p.12 |
| Take-off minimum | R/V500m | "Adequate Vis Ref", DAY | 30-9 p.12 |
| Take-off minimum | NA | "Adequate Vis Ref", NIGHT | 30-9 p.12 |

## Hot spots (information only, not ATC instructions)

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| HS1 | Traffic vacating the runway has priority. Potential for aircraft conflict in this area, to and from the runway | near N/NR on the south-east side of the runway | 30-9 p.12 |
| HS2 | Two runway entry points in close proximity | near R/S at the north-east end (also on 30-9A) | 30-9 p.12; 30-9A p.13 |

## Radar minimum altitudes (30-1R)

"This chart may only be used for cross-checking of altitudes assigned when in receipt of an ATC surveillance service." Four sector values are printed along the outline, with radial ticks 090°, 180°, 270°, 360° on the west, north, east and south sides (bearings to the antenna, inferred). The same four values appear in the same quadrants around the airport on the STAR plan (30-2D p.10), which confirms the quadrant positions, and again as the MSA on 31-2 p.14.

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Sector NW of the airport (090° to 180°) | 2000 | | 30-1R p.9; 30-2D p.10 |
| Sector NE (180° to 270°) | 1800 | | 30-1R p.9; 30-2D p.10 |
| Sector SE (270° to 360°) | 1700 | | 30-1R p.9; 30-2D p.10 |
| Sector SW (360° to 090°) | 2100 | | 30-1R p.9; 30-2D p.10 |
| Two local areas NE and SW of the ARP | 1500 | trapezoids on the runway axis, probably the final approach vectoring areas (inferred) | 30-1R p.9 |
| Interior label | 1700, east of the ARP | position relative to the sectors unclear, see Open questions | 30-1R p.9 |
| Outside the designated area | minimum altitude allocated is the MSA or 1000 ft above any fixed obstacles within 5 NM of the aircraft or within the sector 15 NM ahead of and within 20° either side of the track | 3 NM and 10 NM respectively when the aircraft is within 15 NM of the radar antenna | 30-1R p.9 |
| Final approach vectoring area | descent clearance below the surveillance minimum altitude area to the final approach vectoring area altitude may only be issued if the aircraft is established on the final approach track or on an intercept of 40° or less, and for instrument approaches other than SRA is cleared to intercept the final approach track | | 30-1R p.9 |
| Loss of communication, initial approach | continue visually or by an appropriate approved final approach aid; if not possible proceed to BKY VOR at 3000 or last assigned level if higher | | 30-1R p.9 |
| Loss of communication, intermediate and final approach | continue visually or by an appropriate final approach aid; if not possible follow the Missed Approach Procedure to BKY VOR at 3000 | | 30-1R p.9 |

## MSA (briefing strips)

Centre ARP, radius not printed. Sector order as drawn in the MSA circle, with bearings to the ARP.

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| MSA, 090° to 180° | 2000 ft | | 31-2 p.14; 32-3 p.15 |
| MSA, 180° to 270° | 1800 ft | | 31-2 p.14; 32-3 p.15 |
| MSA, 270° to 360° | 1700 ft | | 31-2 p.14; 32-3 p.15 |
| MSA, 360° to 090° | 2100 ft | | 31-2 p.14; 32-3 p.15 |

## Parking stands (30-9A)

Stand numbers as printed (read from the image). Aprons labelled A, B, C, D, E and Z; the mapping of each stand to an apron is not asserted. Stand coordinates are not printed; the page has latitude/longitude grid ticks only. 30-9 refers to separate pages "PARKING STANDS (1-214)" and "PARKING STANDS & COORDS (501-520)" (Western Apron area), which are not in the supplied PDF. Remote de-icing pads are shown (see "DE-ICING PADS" pages, not supplied).

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Stands 1 to 15 | 1 to 15 | south-west part of the apron complex | 30-9A p.13 |
| Stands 20 to 34 | 20 to 24, 25L, 25R, 30 to 34 | | 30-9A p.13 |
| Stands 40 to 53 | 40 to 44, 45L, 45R, 50 to 52, 53L, 53R | | 30-9A p.13 |
| Stands 61 to 74 | 61 to 63, 64L, 64R, 65L, 65R, 70 to 74 | north-east part of the apron complex | 30-9A p.13 |
| Stands 81 to 93 | 81, 82, 83L, 83R, 84L, 84R, 85L, 85R, 90 to 93 | north-east end | 30-9A p.13 |
| Apron Z | 204, 204F, 205, 213, 214 | south-west of the cargo centre | 30-9A p.13 |
| Taxilane names printed | A, B, C, E each "west/middle/east"; Z "centre" | | 30-9A p.13 |
| Other areas on 30-9 | Western Apron, Compass Base, Maintenance Area, Terminal, Control Tower | | 30-9 p.12 |

## Open questions

- Runway threshold and end coordinates, and navaid and fix coordinates, are not printed on any EGSS page (only the ARP N51 53.1 E000 14.1). They must come from the UK AIP.
- Asterisks before "STANSTED Delivery", "Ground", "STANSTED Director (R)" and "LOC ISX 110.5" are not explained on the charts. STANSTED Delivery is printed as 121.955, the same figure as GATWICK Delivery on 20-9; both are as printed and not checked against the AIP.
- The chart prints ATIS as "127.180 114.550"; the second figure equals the CLN VOR frequency on 30-2D. Whether it is an ATIS-on-VOR channel is inferred only.
- 30-1R is dated 18 FEB 22 (Eff 24 Feb), older than the other EGSS pages, and shows "STANSTED Director (R) 136.2", while 31-2 and 32-3 show only "Radar (APP) 120.625".
- 30-1R: the structure inside the thick outline is only drawn. The interior label "1700" sits slightly north of the east-west radial (inside the NE quadrant, which is labelled 1800 on the outline). Sector positions were taken from the radial ticks and the 30-2D overlay.
- RWY 22 landing distance beyond the threshold is blank on 30-9 (not stated); RWY 04 shows 9019 ft against a 10,003 ft length, which suggests a displaced threshold of about 984 ft / 300 m (inferred, not stated).
- Hot spot positions HS1 and HS2 were located from the drawing; the text does not name them.
- Stand listing is a visual read; the stands 501 to 520 area and the 1 to 214 list sit on other pages not supplied.
