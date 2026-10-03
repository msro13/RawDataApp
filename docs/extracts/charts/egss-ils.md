---
topic: charts/egss-ils
sources:
  - doc: charts
    section: "31-2 (ILS DME or LOC DME Rwy 22)"
    pages: 14
    revision: "31 JAN 25"
status: reviewed
---

# EGSS ILS DME or LOC DME Rwy 22 (chart 31-2)

Ref format: `31-2 p.14` (Jeppesen chart number, PDF page of `CHARTS.pdf`). Courses magnetic. Read at 150 dpi with 200 dpi crops of the briefing strip, profile and minima tables. Chart CHANGES line: "New AOM layout." This approach is for runway 22 (single runway 04/22). The chart prints no ARINC leg types and no fix coordinates, so every leg type is `(inferred)` and every Lat/Lon is "not printed". Altitude notation: `2500` at, `B3000` at or below.

## Approach data

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Approach | ILS DME or LOC DME Rwy 22 | | 31-2 p.14 |
| Localizer | ISX, 110.5 (asterisk printed); ILS DME 110.5 ISX | "ILS DME reads zero at rwy 22 threshold" | 31-2 p.14 |
| Final approach course | 222° | | 31-2 p.14 |
| Glide path | 3.00° | | 31-2 p.14 |
| TCH | 49 ft | | 31-2 p.14 |
| FAF / glide path intercept | D6.6 ISX [FF22], 2500 ft (2152 ft above the threshold) | briefing strip block; the word MANDATORY is not printed on this chart (it is on the RNP chart) | 31-2 p.14 |
| Threshold / runway elevation | 348 ft; aerodrome elevation 348 ft | | 31-2 p.14 |
| ILS DA(H) | 548 ft (200 ft) | CAT I only; no CAT II/III minima on this chart | 31-2 p.14 |
| LOC (GS out) CDFA DA/MDA(H) | 740 ft (392 ft) | | 31-2 p.14 |
| MAPt | D0.5 ISX [ML22] ("MAP at D0.5 ISX") | | 31-2 p.14 |
| Frequencies on the strip | ATIS 127.180 and 114.550; STANSTED Radar (APP) 120.625; STANSTED Tower 123.805 and 125.550 (by ATC); *Ground 121.730 | | 31-2 p.14 |
| Alt Set / Rwy Elev / transition | hPa / 13 hPa / transition level By ATC, transition altitude 6000 ft | | 31-2 p.14 |
| MSA ARP | 090° to 180° 2000; 180° to 270° 1800; 270° to 360° 1700; 360° to 090° 2100 (ft), radius not printed | bearings to the ARP | 31-2 p.14 |
| Note 1 | ILS: aircraft unable to receive DME advise ATC; radar range will be given at 4 NM inbound | marker 1 | 31-2 p.14 |
| Rate of descent on 3.00° | 70 kt 372; 90 kt 478; 100 kt 531; 120 kt 637; 140 kt 743; 160 kt 849 (fpm, by ground speed) | | 31-2 p.14 |
| Hold | none depicted on this chart | the ABBOT hold and the BKY R084 non-radar procedure are on 30-2D and 30-2Q; the missed approach ends at BKY VOR with no hold drawn | 31-2 p.14 |
| Other obstacles drawn | Wethersfield (closed), 853 ft near BKY | context | 31-2 p.14 |

No initial or intermediate approach is drawn on 31-2: the chart starts at the FAF (aircraft are radar vectored to the localizer, or fly the non-radar procedure on 30-2Q: IAF D22.5 BKY at 6000, D16.5 BKY at 4000, then left onto the localizer to D6.6 ISX at 2500).

## Final approach legs

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | D6.6 ISX [FF22] | not printed | not printed | IF (inferred, first charted fix) | 222 | | 2500 | | FAF and glide path intercept (FAP) | 31-2 p.14 |
| 2 | D4.0 ISX | not printed | not printed | TF (inferred) | 222 | 2.6 | glide path 1670 | | "GS 1670"; LOC (GS out) altitude 1670 | 31-2 p.14 |
| 3 | D1.0 ISX | not printed | not printed | TF (inferred) | 222 | 3.0 | glide path 710 | | "GS 710" | 31-2 p.14 |
| 4 | D0.5 ISX [ML22] | not printed | not printed | TF (inferred) | 222 | 0.5 | | | MAPt | 31-2 p.14 |
| 5 | RW22 | not printed | not printed | TF (inferred) | 222 | 0.5 | 348 | | threshold; TCH 49 ft | 31-2 p.14 |

LOC (GS out) altitude by ILS DME: 2.0 NM 1030; 3.0 NM 1350; 4.0 NM 1670; 5.0 NM 1990; 6.0 NM 2310 (ft). (31-2 p.14)

## Missed approach

Text: "Climb STRAIGHT AHEAD to not above 3000'. At D3.1 ISX/BKY VOR R-156 turn RIGHT onto BKY VOR R-171 inbound at D8.0 BKY, continue climb as necessary to VOR at 3000', or as directed. MAX 185 KT until established on BKY VOR R-171. Acft unable to receive VOR, inform ATC." (31-2 p.14)

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | D3.1 ISX [D222C] | not printed | not printed | CF (inferred) | 222 | 3.6 (inferred, 0.5 + 3.1 from the MAPt) | B3000 | MAX 185 | climb straight ahead on the runway track; D3.1 ISX = BKY R-156; "Not above 3000" box under D3.1 ISX | 31-2 p.14 |
| 2 | D8.0 BKY [D171H] | not printed | not printed | DF (inferred) | | | | MAX 185 | turn RIGHT onto BKY R-171 inbound; MAX 185 KT until established on R-171; continue climb as necessary | 31-2 p.14 |
| 3 | BKY | not printed | not printed | TF (inferred) | 351 | 8.0 (inferred from the fix name D8.0 BKY) | 3000 | | Barkway VOR/DME 116.25; climb to 3000 at the VOR "or as directed"; inbound course 351° printed | 31-2 p.14 |

## Minima

R = RVR, V = visibility. Categories A to D. Max kt is the circling speed limit per category. TDZ = touchdown zone lights, CL = centre line lights, ALS = approach lights.

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| ILS DA(H) 548 ft (200 ft) | R550m | A to D, all lights | 31-2 p.14 |
| ILS DA(H) 548 ft (200 ft) | R550m | TDZ or CL out; note 1: R750m when a Flight Director or Autopilot or HUD to DA is not used | 31-2 p.14 |
| ILS DA(H) 548 ft (200 ft) | R1200m | ALS out | 31-2 p.14 |
| LOC (GS out) CDFA DA/MDA(H) 740 ft (392 ft) | R1100m | A to D, including TDZ or CL out; note 2: VNAV DA(H) in lieu of MDA(H) depends on operator policy | 31-2 p.14 |
| LOC (GS out) CDFA DA/MDA(H) 740 ft (392 ft) | R1500m (A, B); R1800m (C, D) | ALS out | 31-2 p.14 |
| Circle-to-land, category A (max 100 kt) | MDA(H) 900 ft (552 ft), V1500m | | 31-2 p.14 |
| Circle-to-land, category B (max 135 kt) | MDA(H) 900 ft (552 ft), V1600m | | 31-2 p.14 |
| Circle-to-land, category C (max 180 kt) | MDA(H) 1030 ft (682 ft), V2400m | | 31-2 p.14 |
| Circle-to-land, category D (max 205 kt) | MDA(H) 1050 ft (702 ft), V3600m | | 31-2 p.14 |

## Open questions

- No fix coordinates are printed (D6.6 ISX, D4.0 ISX, D1.0 ISX, D0.5 ISX, D3.1 ISX, D8.0 BKY, BKY, RW22 threshold). They must come from the UK AIP.
- Leg types are inferred; the right turn from D3.1 ISX to D8.0 BKY is drawn as a smooth arc (DF assumed, an RF leg is possible but no radius is printed).
- The distance D3.1 ISX to D8.0 BKY is not printed. The 3.6 NM (0.5 + 3.1, MAPt to D3.1 ISX) and 8.0 NM (D8.0 BKY to the VOR) figures are derived from the DME values.
- "Rwy Elev: 13 hPa" here but "12 hPa" on RNP Z 22 (32-3): the difference is unexplained.
- The asterisk before the localizer frequency 110.5 and before "Ground" is not explained on the chart.
- No IAF, IF or hold is drawn; the transition from the STAR (ABBOT) is by radar vectors, or the non-radar procedure on 30-2Q (see egss-star).
- No CAT II/III minima are printed on this chart.
