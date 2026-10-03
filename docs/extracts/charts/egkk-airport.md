---
topic: charts/egkk-airport
sources:
  - doc: charts
    section: "20-9 (EGKK aerodrome chart)"
    pages: 4
    revision: "7 NOV 25"
  - doc: charts
    section: "20-9A (EGKK parking stands)"
    pages: 5
    revision: "7 NOV 25"
  - doc: charts
    section: "20-1R (radar minimum altitudes)"
    pages: 1
    revision: "7 JUN 24 (Eff 13 Jun)"
  - doc: charts
    section: "20-3X8 (Director frequency, transition altitude only)"
    pages: 2
    revision: "1 AUG 25 (Eff 7 Aug)"
  - doc: charts
    section: "21-0B, 21-2 (MSA only)"
    pages: 6-7
    revision: "25 JUL 25, 7 NOV 25"
status: reviewed
---

# EGKK / LGW London Gatwick: aerodrome and departure data

Ref format: Jeppesen chart number, then the PDF page of `CHARTS.pdf` (for example `20-9 p.4`). Heights in ft, distances in m or ft as printed, courses magnetic. The chart pages are what the PDF contains: p.5 (20-9A) is the parking-stand chart, and the take-off minima and runway data are on p.4 (20-9). Chart CHANGES lines: 20-9 "New EASA."; 20-9A "None."; 20-1R "Sector added, altitude."

## Aerodrome

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Aerodrome | EGKK/LGW GATWICK, LONDON, UK | | 20-9 p.4 |
| ARP | N51 08.9 W000 11.4 | | 20-9 p.4 |
| Aerodrome elevation | 203 ft | "Apt Elev" | 20-9 p.4; 20-1R p.1 |
| Magnetic variation | 01°E | north arrow on the plan | 20-9 p.4 |
| Altimeter setting | hPa | "Alt Set" | 20-1R p.1 |
| Transition altitude | 6000 ft | | 20-1R p.1; 20-3X8 p.2 |
| Transition level | By ATC | | 20-1R p.1 |
| Runway pairs | 08L/26R (north) and 08R/26L (south) | parallel, 077°/257° | 20-9 p.4 |
| Displaced thresholds | All runways have displaced thresholds | WARNING: crews to be familiar with departure procedures when operating from displaced-threshold runways | 20-9 p.4 |
| Holding points boxed on plan (P1, N1, J2, J5, J6, J8, H2, G2, Q1, Z1) | holding point for Rwy 08L/26R only | legend | 20-9 p.4; 20-9A p.5 |

## Frequencies

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| D-ATIS | 136.525 | ACARS: D-ATIS and DCL (departure clearance) | 20-9 p.4 |
| GATWICK Delivery (Cpt) | 121.955 | asterisk printed before the name; SID clearance is requested here (20-3X8 note 5) | 20-9 p.4; 20-3X8 p.2 |
| Ground | 121.805 | asterisk printed before the name | 20-9 p.4 |
| Tower | 124.230 | | 20-9 p.4 |
| GATWICK Director (APP/R) | 126.825 | radar approach and director; also printed on 20-1R | 20-1R p.1; 21-2 p.7 |
| GATWICK Director | 118.950 | departure: "When instructed contact GATWICK Director" (20-3X8 note 1) | 20-3X8 p.2 |
| LONDON Control | not printed | "report c/s, SID designator, current altitude and initial cleared altitude at first contact with LONDON Control" | 20-3X8 p.2 |

## Navaids shown (frequencies as printed; no coordinates printed)

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | IWW | not printed | not printed | | 257 | | | | LOC/DME 110.9, ILS Rwy 26L; "ILS DME reads zero at Rwy 26L threshold" | 21-0B p.6 |
| 2 | IGG | not printed | not printed | | | | | | shares the label "IGG/IWW ILS DME" on 20-1R; presumably the ILS of the opposite runway direction (inferred); frequency not printed | 20-1R p.1 |
| 3 | MAY | not printed | not printed | | | | | | Mayfield VOR/DME 117.9 | 20-3X8 p.2; 21-0B p.6 |
| 4 | DVR | not printed | not printed | | | | | | VOR/DME 114.95 (the name is not printed on the chart) | 20-3X8 p.2 |
| 5 | MID | not printed | not printed | | | | | | Midhurst VOR/DME 114.0 | 21-0B p.6 |
| 6 | OCK, BIG, GWC, EPM | not printed | not printed | | | | | | Ockham VOR/DME, Biggin VOR/DME, Goodwood VOR/DME, Epsom NDB; frequencies not printed | 20-1R p.1 |

## Runway thresholds

Threshold coordinates are not printed on any EGKK page (only the ARP). Courses are the runway headings printed in the designator bubbles.

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | ARP | N51 08.9 | W000 11.4 | | | | 203 | | aerodrome reference point | 20-9 p.4 |
| 2 | RW08L | not printed | not printed | | 077 | | 196 | | threshold elevation 196 ft; north runway | 20-9 p.4 |
| 3 | RW26R | not printed | not printed | | 257 | | 192 | | threshold elevation 192 ft; north runway | 20-9 p.4 |
| 4 | RW08R | not printed | not printed | | 077 | | 203 | | threshold elevation 203 ft; stopway 203 ft (62 m) at the 08R end | 20-9 p.4 |
| 5 | RW26L | not printed | not printed | | 257 | | 196 | | threshold elevation 196 ft; stopway 243 ft (74 m) at the 26L end; TCH 52 ft (ILS), 53 ft (RNP) | 20-9 p.4; 21-2 p.7; 22-3 p.8 |

## Runway data

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Length 08R/26L (south) | 10,883 ft (3317 m) | plan label | 20-9 p.4 |
| Length 08L/26R (north) | 8402 ft (2561 m) | plan label | 20-9 p.4 |
| Width | 148 ft (45 m) | both runways | 20-9 p.4 |
| Surface | runways grooved | note 1 | 20-9 p.4 |
| Landing beyond threshold, 08R | 9072 ft (2765 m) | glide slope: 8615 ft (2626 m) | 20-9 p.4 |
| Landing beyond threshold, 26L | 9285 ft (2830 m) | glide slope: 8456 ft (2577 m) | 20-9 p.4 |
| Landing beyond threshold, 08L | 7352 ft (2241 m) | no glide-slope figure printed | 20-9 p.4 |
| Landing beyond threshold, 26R | 7041 ft (2146 m) | no glide-slope figure printed | 20-9 p.4 |
| Take-off length, 08L | 8402 ft (2561 m) | "TAKE-OFF" column | 20-9 p.4 |
| Take-off length, 26R | 8251 ft (2515 m) | "TAKE-OFF" column | 20-9 p.4 |
| Take-off run available, 08R | from rwy head 10,364 ft (3159 m); int hold posn H1 9636 ft (2937 m); int hold posn G1 9094 ft (2772 m) | note 6 | 20-9 p.4 |
| Take-off run available, 26L | from rwy head 10,679 ft (3255 m); int hold posn A1 10,322 ft (3146 m); int hold posn B1 9485 ft (2891 m); int hold posn C1 8071 ft (2460 m) | note 6; "Starter extension of 492 ft (150 m) is available" (printed under the 26L block) | 20-9 p.4 |
| Lighting 08R | HIRL (60 m), CL (15 m), HIALS-II (914 m), TDZ, PAPI-R 3.0°, HSTIL-D and CR, RVR | notes 3, 4 | 20-9 p.4 |
| Lighting 26L | HIRL (60 m), CL (15 m), HIALS-II (914 m), TDZ, PAPI-L 3.0°, HSTIL-E and FR, RVR | notes 3, 5 | 20-9 p.4 |
| Lighting 08L/26R | HIRL (60 m), HIALS (420 m), REIL, PAPI-L 3.0°, RVR | one combined line for both ends, note 2 | 20-9 p.4 |
| Taxiway holding points, west end inset | J1 to J7, G1 to G3, H1 to H3 (J2, J5, J6, H2, G2 boxed) | inset "TAXIWAY HOLDING POINTS", read from the image | 20-9 p.4 |

## Take-off minima

Header: "Std/State TAKE-OFF". R = RVR, V = visibility. RCLM = runway centre line markings, RL = runway lights, CL = centre line lights.

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Take-off minimum | R125m | "RCLM & RL & CL (spacing 15m or less) & RVR"; Low Visibility Procedures required; approval for Low Visibility Take-off required. Note 1: RWY 08R, 26L: R75m with approved lateral guidance system | 20-9 p.4 |
| Take-off minimum | R150m | "RCLM & RL & CL & RVR"; the two Low Visibility header lines span this column | 20-9 p.4 |
| Take-off minimum | R300m | DAY "RCLM & RL & RVR"; NIGHT "RCLM & RVR & RL or CL"; the two Low Visibility header lines ("Low Visibility Procedures required", "Approval for Low Visibility Take-off required") span this column | 20-9 p.4 |
| Take-off minimum | R/V400m | DAY "RCLM or RL or CL"; NIGHT "RL or CL" | 20-9 p.4 |
| Take-off minimum | R/V500m | "Adequate Vis Ref", DAY | 20-9 p.4 |
| Take-off minimum | NA | "Adequate Vis Ref", NIGHT | 20-9 p.4 |

## Hot spots (information only, not ATC instructions)

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| HS1 | Traffic vacating Twy FR to cross Rwy 26R onto Twy J. When exiting Rwy 26L acft do not have to call for clearance to cross Rwy 26R | west end, near FR/GR/G | 20-9 p.4 |
| HS2 | Potential routing error: traffic vacating Rwy 08R at D be aware of potential confusion between Twy R and Q | near D, R and Q | 20-9 p.4 |
| HS3 | Potential routing error: pilots taxiing eastbound on TWY J be aware the TWY deviates to the north at this point | east of the control tower, near N/P | 20-9 p.4 |

## Taxiway wingspan restrictions (20-9A)

A320 wingspan is below all limits listed (about 34 m, not printed on the chart).

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Twy L, east of stand 36 | max wingspan 200 ft / 61 m | | 20-9A p.5 |
| Twy L between Twys Q and S | substandard but positive physical obstacle clearance (minimum 139 ft / 42.5 m) | proximity of the adjacent road | 20-9A p.5 |
| Twy Y from hold W1 to hold Y3 | max wingspan 200 ft / 61 m | | 20-9A p.5 |
| Twy J between Twy S and hold J5 | max wingspan 164 ft / 50 m | when Rwy 08L/26R is in use | 20-9A p.5 |
| Twy J between Twy S and hold J8 | max wingspan 118 ft / 36 m | when Rwy 08L/26R is in use | 20-9A p.5 |
| Not available for Code D (118 ft/36 m to under 171 ft/52 m) and Code E (171 ft/52 m to under 213 ft/65 m) | Twy AN (east of Twy M); Twy J (east of Twy N); Twy V (east of Twy W); Twy W; Twy Z between Twy N and Twy W | | 20-9A p.5 |

## Parking stands (20-9A)

Stand numbers as printed (read from the image, not exhaustive). Stand coordinates are not printed; the page has latitude/longitude grid ticks only. The chart marks remote de-icing areas "De-icing 43" and "De-icing Sierra".

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| North Terminal, Pier 5 | 552 to 555, 557 to 574 (L/R pairs shown), plus 64 to 68 on the west side of Twy QA | | 20-9A p.5 |
| North Terminal, Pier 6 | 101 to 107, 112, 113 | | 20-9A p.5 |
| North Terminal, Pier 4 | 46 to 54 | | 20-9A p.5 |
| Pier 3 (rotunda) | 31 to 38 | | 20-9A p.5 |
| South Terminal, Pier 2 | 10 to 25, 27, 28 | | 20-9A p.5 |
| South Terminal, Pier 1 | 1 to 5 | | 20-9A p.5 |
| Stands near de-icing 43 | 41, 41E, 41W, 42, 43, 43E, 43W | | 20-9A p.5 |
| Central stands south of Twy K | 130 to 136, 140 to 145 | | 20-9A p.5 |
| Cargo area and Twy S/T area | 150 to 154, 158 to 161, 170 to 178, 180 | | 20-9A p.5 |
| Maintenance Area 3 (inset) | 230 to 235 (L/R) | | 20-9A p.5 |

## Radar minimum altitudes (20-1R)

Applicable to the Gatwick Director (APP) radar service. The four sector values are printed along the outline, with radial ticks 090°, 180°, 270°, 360° on the west, north, east and south sides (bearings to the antenna, inferred). The same four values appear in the same quadrants on the SID plan (20-3X8 p.2, 20-3U p.3), which confirms the quadrant positions.

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Sector NW of the airport (090° to 180°) | 2200 | designated radar minimum altitude area | 20-1R p.1; 20-3X8 p.2 |
| Sector NE (180° to 270°) | 2300 | | 20-1R p.1; 20-3X8 p.2 |
| Sector SE (270° to 360°) | 2000 | central label "2000" lies east-south-east of the ARP | 20-1R p.1; 20-3X8 p.2 |
| Sector SW (360° to 090°) | 2100 | | 20-1R p.1; 20-3X8 p.2 |
| Circular area west of the ARP | 2100 | local area inside the NW sector | 20-1R p.1 |
| Lobe towards BIG VOR (NE) | 2100 | local area inside the NE sector | 20-1R p.1 |
| Highest elevation figure shown | 1305 (black arrow symbol, NE of OCK/BIG) | unit not printed (ft inferred) | 20-1R p.1 |
| Outside the designated area | minimum altitude allocated is the MSA or 1000 ft above any fixed obstacles within 5 NM of the aircraft and within the sector 15 NM ahead of and within 20° either side of the track | 3 NM and 10 NM respectively when the aircraft is within 15 NM of the radar antenna | 20-1R p.1 |
| Loss of communication, initial approach | continue visually or by an appropriate approved final approach aid; if not possible proceed to MAY at 3000 or last assigned level if higher | | 20-1R p.1 |
| Loss of communication, intermediate and final approach | continue visually or by an appropriate approved final approach aid; if not possible follow the Missed Approach Procedure to MAY | | 20-1R p.1 |

## MSA (briefing strip, ILS and RNP charts)

Centre ARP. The radius is not printed. Sector order as drawn in the MSA circle, with bearings to the ARP.

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| MSA, 090° to 180° | 2200 ft | | 21-0B p.6; 21-2 p.7; 22-3 p.8 |
| MSA, 180° to 270° | 2300 ft | | 21-0B p.6; 21-2 p.7; 22-3 p.8 |
| MSA, 270° to 360° | 2000 ft | | 21-0B p.6; 21-2 p.7; 22-3 p.8 |
| MSA, 360° to 090° | 2100 ft | | 21-0B p.6; 21-2 p.7; 22-3 p.8 |

## Open questions

- Runway threshold and end coordinates, and fix and navaid coordinates, are not printed on any EGKK page (only the ARP N51 08.9 W000 11.4). They must come from the UK AIP.
- The page map named p.5 "airport/runway data, take-off minima": p.5 is the parking-stand chart (20-9A). Take-off minima and runway data are on p.4.
- Asterisk before "GATWICK Delivery (Cpt)" and "Ground", and the meaning of "(Cpt)", are not explained on the chart. Delivery is printed as 121.955, the same figure as STANSTED Delivery on 30-9; both are as printed and not checked against the AIP.
- 20-1R: the geometry of the radar minimum altitude area (outline and the two local 2100 areas) is only drawn, not described. Sector positions are inferred from the radial ticks and from the SID plan overlay.
- 20-1R was revised 7 JUN 24, older than the 2025 pages; the 20-9 take-off minima carry "New EASA" in CHANGES.
- Stand list is a visual read at 200 dpi. The text layer also contains the numbers 99 and 109 to 111 near Pier 6, but no such labels are visible on the image, so they are omitted. L/R sub-stand labels are not itemised.
- The elevation figures near each threshold (196/203/192/196) were assigned to thresholds from the arrows on the image.
- Take-off run available for 26L from the rwy head is 10,679 ft (3255 m); how it relates to the 10,883 ft physical length (stopway/extension) is not stated.
