---
topic: charts/egkk-approaches
sources:
  - doc: charts
    section: "21-0B (ILS DME Rwy 26L, initial approach)"
    pages: 6
    revision: "25 JUL 25 (Eff 7 Aug)"
  - doc: charts
    section: "21-2 (CAT I/II/III ILS DME Rwy 26L, final approach)"
    pages: 7
    revision: "7 NOV 25"
  - doc: charts
    section: "22-3 (RNP Rwy 26L)"
    pages: 8
    revision: "7 NOV 25"
status: reviewed
---

# EGKK approaches (brief, for a return to Gatwick)

Ref format: Jeppesen chart number, then the PDF page (for example `21-2 p.7`). Courses magnetic. Brief only: the three charts cover runway 26L. No coordinates are printed for any fix on these pages, and the charts print no ARINC leg types, so every leg type is `(inferred)`. Altitude notation: `2000` at, `A3000` at or above, `B3000` at or below. Image detail: 21-0B read at 150 dpi with 200 dpi crops of the plan, 21-2 and 22-3 at 150 dpi with 200 dpi crops of the minima tables. Chart CHANGES lines: 21-0B "Bearings."; 21-2 "New EASA."; 22-3 "New EASA."

## Approaches found

| Approach | Runway | Final course | FAF and altitude | Decision | Ref |
|---|---|---|---|---|---|
| ILS DME Rwy 26L (CAT I/II/III) | 26L | 257° | D5.5 IWW [FF26L], 2000 ft mandatory (1804 ft above threshold) | CAT I DA(H) 396 ft (200 ft); CAT II DA(H) 296 ft (100 ft), RA 102 ft | 21-2 p.7 |
| LOC DME Rwy 26L (GS out, CDFA) | 26L | 257° | D5.5 IWW [FF26L], 2000 ft | DA/MDA(H) 610 ft (414 ft) | 21-2 p.7 |
| RNP Rwy 26L (LNAV/VNAV, LNAV CDFA) | 26L | 257° | K26LF, 3000 ft mandatory (2804 ft above threshold) | LNAV/VNAV DA(H) 580 ft (384 ft); LNAV DA/MDA(H) 610 ft (414 ft) | 22-3 p.8 |

## Common data

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Frequencies on the strip | D-ATIS 136.525; Director (APP/R) 126.825; Tower 124.230; *Ground 121.805 | | 21-0B p.6; 21-2 p.7; 22-3 p.8 |
| ILS | LOC IWW 110.9, final approach course 257°, ILS DME 110.9 IWW | | 21-0B p.6; 21-2 p.7 |
| Elevations | airport 203 ft; runway (threshold) 196 ft | | 21-2 p.7 |
| Alt Set / Rwy Elev | hPa / 7 hPa | | 21-0B p.6; 21-2 p.7; 22-3 p.8 |
| Transition level and altitude | By ATC / 6000 ft | | 21-0B p.6; 21-2 p.7; 22-3 p.8 |
| ILS DME | reads zero at the Rwy 26L threshold | note 1 | 21-0B p.6; 21-2 p.7 |
| ILS procedure use | to be used when radar control is not available | note 2 | 21-0B p.6; 21-2 p.7 |
| DME unavailable | aircraft unable to receive DME advise ATC; equivalent radar fix provided at D5.5 IWW and D4.0 IWW | | 21-2 p.7 |
| MSA ARP | 090° to 180° 2200; 180° to 270° 2300; 270° to 360° 2000; 360° to 090° 2100 | radius not printed | 21-0B p.6; 21-2 p.7; 22-3 p.8 |
| Glide path | 3.00°, TCH 52 ft (ILS); 3.00°, TCH 53 ft (RNP) | | 21-2 p.7; 22-3 p.8 |
| Rate of descent on 3.00° | 70 kt 372; 90 kt 478; 100 kt 531; 120 kt 637; 140 kt 743; 160 kt 849 (fpm, by ground speed) | | 21-2 p.7; 22-3 p.8 |
| RNP notes | in radio communication failure follow conventional arrival procedures to establish on the final approach course; request the RNP approach on first contact with the Director; minimum temperature -10°C; aircraft will be radar vectored to OLEVI | | 22-3 p.8 |

## ILS DME Rwy 26L, initial approach (21-0B)

Valid for 90 to 240 kt TAS. "For final approach see 21-2." Designed for manoeuvring speeds up to 240 kt, assuming a descent of about 300 ft/NM. Hold turn directions are inferred from the drawing.

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | MAY | not printed | not printed | HM (inferred) | 087 | | | | MAY VOR/DME 117.9. Hold: inbound 087°, outbound 267°, left turns (inferred), D5.0 MAY on the outbound limit, MHA 3000. Arrivals from TIMBA and WILLO cross MAY at 4000 (rows 8 and 11) | 21-0B p.6 |
| 2 | D1.5 MAY | not printed | not printed | CI (inferred) | 087 | | 3000 | | leave MAY holding via D1.5 MAY at 3000, turn LEFT to intercept R-002 MAY | 21-0B p.6 |
| 3 | D3.0 MAY | not printed | not printed | CF (inferred) | 002 | | descend to 2000 | | "only via MAY holding"; at D3.0 MAY descend to 2000 | 21-0B p.6 |
| 4 | D8.5 MAY | not printed | not printed | CF (inferred) | 002 | 8.5 | 2000 | | MANDATORY 2000; 8.5 is printed on the 002° leg from MAY; turn LEFT onto 257° | 21-0B p.6 |
| 5 | CF26L | not printed | not printed | CF (inferred) | 257 | | | | final approach course fix, just before D5.5 IWW; distance not printed | 21-0B p.6 |
| 6 | D5.5 IWW [FF26L] | not printed | not printed | TF (inferred) | 257 | | 2000 | | FAF; continue per 21-2 | 21-0B p.6 |
| 7 | TIMBA | not printed | not printed | HM (inferred) | 306 | | | | hold: inbound 306°, outbound 126°, MHA 4000, right turns (inferred); then 306° to MAY | 21-0B p.6 |
| 8 | MAY (from TIMBA) | not printed | not printed | TF (inferred) | 306 | 7.0 | 4000 | | MANDATORY 4000, then into the MAY hold | 21-0B p.6 |
| 9 | WILLO | not printed | not printed | HM (inferred) | 283 | | 4000 | | "Leave at 4000"; hold: inbound 283°, outbound 103°, MHA 4000, left turns (inferred); note 2 "Descend in holding to 4000" (marker on the hold). WILLO = D16.9 MID and D11.8 R-259 MAY (printed on 22-3) | 21-0B p.6; 22-3 p.8 |
| 10 | D22.0 MID [D113V] | not printed | not printed | TF (inferred) | 103 | | | | end of the WILLO outbound leg; MID VOR/DME 114.0 | 21-0B p.6 |
| 11 | MAY (from WILLO) | not printed | not printed | TF (inferred) | 041 | | 4000 | | MANDATORY 4000, then into the MAY hold; distance not printed | 21-0B p.6 |

## ILS DME Rwy 26L, final approach (21-2)

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | D5.5 IWW [FF26L] | not printed | not printed | IF (inferred) | 257 | | 2000 | | FAF, MANDATORY 2000 (1804 ft); glide path intercept | 21-2 p.7 |
| 2 | D4.0 IWW | not printed | not printed | TF (inferred) | 257 | 1.5 | glide path 1520 | | LOC (GS out) altitude 1520 | 21-2 p.7 |
| 3 | D1.0 IWW | not printed | not printed | TF (inferred) | 257 | 3.0 | glide path 570 | | | 21-2 p.7 |
| 4 | D0.5 IWW [MA26L] | not printed | not printed | TF (inferred) | 257 | 0.5 | | | MAPt ("MAP at D0.5 IWW") | 21-2 p.7 |
| 5 | RW26L | not printed | not printed | TF (inferred) | 257 | 0.5 | 196 | | threshold elevation 196 ft, TCH 52 ft | 21-2 p.7 |

LOC (GS out) altitude by ILS DME: 2.0 NM 880; 3.0 NM 1200; 4.0 NM 1520; 5.0 NM 1840 (ft). (21-2 p.7)

Missed approach, runway 26L ILS (21-2 p.7): "Climb to 3000' - STRAIGHT AHEAD until passing 2000' or D1.0 IWW inbound whichever is later, then turn LEFT onto hdg 178°, then as directed."

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | passing 2000 ft or D1.0 IWW inbound, whichever is later | | | CA (inferred) | 257 | | 3000 (climb to) | | straight ahead on the runway track | 21-2 p.7 |
| 2 | hdg 178 | | | VM (inferred) | 178 (heading) | | 3000 | | turn LEFT onto heading 178°, then as directed | 21-2 p.7 |

Missed approach with lost communication (21-2 p.7): proceed as the missed approach above and continue on hdg 178°. 2 min after initiating the missed approach or passing D7.0 IWW, whichever is later, proceed to MAY VOR not above 3000.

## RNP Rwy 26L (22-3)

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | OLEVI | not printed | not printed | IF (printed "(IF)") | 257 | | 3000 | | initial/intermediate fix; aircraft are radar vectored to OLEVI | 22-3 p.8 |
| 2 | K26LF | not printed | not printed | TF (inferred) | 257 | 2.0 | 3000 | | FAF, MANDATORY 3000 (2804 ft) | 22-3 p.8 |
| 3 | RW26L | not printed | not printed | TF (inferred) | 257 | 8.6 | 196 | | MAPt ("MAP at RW26L"), TCH 53 ft, glide path 3.00°; K26LF to threshold 8.6 NM, OLEVI to threshold 10.6 NM | 22-3 p.8 |

Altitude on the path by distance to RW26L: 2.0 NM 880; 3.0 NM 1200; 4.0 NM 1520; 5.0 NM 1840; 6.0 NM 2160; 7.0 NM 2480; 8.0 NM 2790 (ft). (22-3 p.8)

Missed approach, RNP 26L (22-3 p.8): "Climb to 3000' - STRAIGHT AHEAD until passing 2000' or 1NM inbound RW26L whichever is later, then turn LEFT onto hdg 178°, then as directed." The missed approach reverts to conventional navigation after passing 2000 ft. Lost communication: same wording as the ILS (hdg 178°, 2 min or D7.0 IWW, then MAY VOR not above 3000).

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | passing 2000 ft or 1 NM inbound RW26L, whichever is later | | | CA (inferred) | 257 | | 3000 (climb to) | | straight ahead; RNAV until 2000 ft, then conventional | 22-3 p.8 |
| 2 | hdg 178 | | | VM (inferred) | 178 (heading) | | 3000 | | turn LEFT onto heading 178°, then as directed | 22-3 p.8 |

## Minima

R = RVR, V = visibility. Categories A to D. TDZ = touchdown zone lights, CL = centre line lights, ALS = approach lights.

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| CAT III ILS | R75m | | 21-2 p.7 |
| CAT II ILS | RA 102 ft, DA(H) 296 ft (100 ft), R300m | CAT D requires autoland or HUDLS, otherwise R350m | 21-2 p.7 |
| CAT I ILS DA(H) 396 ft (200 ft) | R550m | A to D, all lights; TDZ or CL out also R550m, but R750m when a Flight Director, Autopilot or HUDLS to DA is not used | 21-2 p.7 |
| CAT I ILS DA(H) 396 ft (200 ft) | R1200m | ALS out | 21-2 p.7 |
| LOC (GS out) CDFA DA/MDA(H) 610 ft (414 ft) | R1200m | A to D, including TDZ or CL out; VNAV DA(H) in lieu of MDA(H) depends on operator policy | 21-2 p.7 |
| LOC (GS out) CDFA DA/MDA(H) 610 ft (414 ft) | R1500m (A, B); R1900m (C, D) | ALS out | 21-2 p.7 |
| Circle-to-land | A (max 100 kt) 800 ft (597 ft) V1500m; B (135 kt) 800 ft (597 ft) V1600m; C (180 kt) 1020 ft (817 ft) V2400m; D (205 kt) 1120 ft (917 ft) V3600m | MDA(H), same on 21-2 and 22-3 | 21-2 p.7; 22-3 p.8 |
| RNP LNAV/VNAV DA(H) 580 ft (384 ft) | R1100m | A to D, including TDZ or CL out | 22-3 p.8 |
| RNP LNAV/VNAV DA(H) 580 ft (384 ft) | R1500m (A, B); R1800m (C, D) | ALS out | 22-3 p.8 |
| RNP LNAV CDFA DA/MDA(H) 610 ft (414 ft) | R1200m | A to D, including TDZ or CL out; VNAV DA(H) in lieu of MDA(H) depends on operator policy | 22-3 p.8 |
| RNP LNAV CDFA DA/MDA(H) 610 ft (414 ft) | R1500m (A, B); R1900m (C, D) | ALS out | 22-3 p.8 |

## Open questions

- No fix coordinates are printed (OLEVI, K26LF, D5.5 IWW, CF26L, MAY, TIMBA, WILLO, D22.0 MID, RW26L). They must come from the UK AIP.
- Hold turn directions and some leg lengths are not printed. Turn directions for MAY (left), TIMBA (right) and WILLO (left) are read from the drawing. The 041° leg D22.0 MID to MAY and the TIMBA hold leg lengths have no distance.
- On 21-2 the missed approach says "D1.0 IWW inbound" while the DME reads zero at the threshold: the meaning of "inbound" for the climb on the runway track is not explained.
- Only runway 26L approaches are in the supplied pages (no 08R or 08L).
- The RNP chart does not state the required RNP value.
- WILLO is described on 22-3 as "D16.9 MID, D11.8/R-259 MAY" while the outbound leg end is "D22.0 MID [D113V]" on 21-0B (R-103 shown as a grey line from MID): the relationship of the two fixes is not stated.
- The initial approach routes were read at 200 dpi but the leg between D22.0 MID and MAY (041°) carries no distance, and the TIMBA hold extends beyond the chart frame.
