---
topic: charts/egss-star
sources:
  - doc: charts
    section: "30-2D (DET 2A, LOGAN 2A RNAV arrivals)"
    pages: 10
    revision: "19 SEP 25 (Eff 2 Oct)"
  - doc: charts
    section: "30-2Q (initial approach Rwy 22 without radar control from ABBOT)"
    pages: 11
    revision: "1 AUG 25 (Eff 7 Aug)"
status: reviewed
---

# EGSS STARs (DET 2A, LOGAN 2A) and the initial approach from ABBOT

Ref format: Jeppesen chart number, then the PDF page (for example `30-2D p.10`). Courses magnetic. Pages 10 and 11 were read at 150 dpi, with 200 dpi crops of the hold and fix areas. Chart CHANGES lines: 30-2D "Bearing updated."; 30-2Q "None."

How to read the Navigation data tables: one row per leg, ending at the Fix. Course, Dist and turn direction describe the leg into that fix. Altitude and Speed are the constraint at the fix. Altitude notation: `FL080` at, `AFL080` at or above, `BFL080` at or below. Speed `MAX 250` is the chart's "MAX 250 KT" (the routing text writes it "K250-"). The charts print no ARINC leg types and no coordinates for any fix, so every leg type is `(inferred)` and every Lat/Lon is "not printed".

## STARs found

| STAR | Designator | Entry fix | End fix | Chart | Ref |
|---|---|---|---|---|---|
| DET 2A | DET2A | DET VOR (Detling VOR/DME 117.3), FL170 | ABBOT, FL080, hold | 30-2D | 30-2D p.10 |
| LOGAN 2A | LOGA2A | LOGAN, FL100, with hold | ABBOT, FL080, hold | 30-2D | 30-2D p.10 |

Both are "RNAV (DME/DME or GNSS) ARRIVALS", RNAV 5, and both end at the ABBOT hold. No runway is named: the two STARs serve both runways. The chart gives no route from ABBOT to the final approach (aircraft are vectored); the only continuation printed is the non-radar procedure on 30-2Q, below.

## Common data

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Navigation | RNAV 5 (DME/DME or GNSS) | | 30-2D p.10 |
| SPEED | MAX 250 KT below FL100 unless otherwise authorized by ATC | | 30-2D p.10 |
| Note 1 | standard routes may be varied by ATC | | 30-2D p.10 |
| Note 2 | aircraft may be instructed "direct to" (waypoint) following radar vectoring | | 30-2D p.10 |
| WARNING | do not proceed beyond ABBOT without ATC clearance | | 30-2D p.10; 30-2Q p.11 |
| Descent planning | pilots should plan for possible descent clearance as follows: DET 2A: FL170 by DET VOR, FL080 by ABBOT. LOGAN 2A: FL100 by LOGAN, FL080 by ABBOT. Actual descent clearance will be as directed by ATC | | 30-2D p.10 |
| ATIS | 127.180 and 114.550 | | 30-2D p.10 |
| Alt Set / transition level | hPa / By ATC (transition altitude 6000 on other EGSS charts) | | 30-2D p.10; 30-1R p.9 |
| Aerodrome elevation | 348 ft | | 30-2D p.10 |
| Radar minimum altitude overlay | NW 2000, NE 1800, SE 1700, SW 2100 around the airport (radials 090°, 180°, 270°, 360°) | same values as 30-1R | 30-2D p.10 |
| Navaids | DET VOR/DME 117.3; CLN VOR/DME 114.55 | | 30-2D p.10 |
| Reference points drawn | EGUW Wattisham, EGMC Southend, EGLC London City, EGKB Biggin Hill, EGKK Gatwick, EGSC Cambridge; highest figure 1305 | context | 30-2D p.10 |

## DET 2A (DET2A)

Routing text: "DET VOR (FL170) - LOFFO (K250-) - ABBOT (K220-; FL080)." (30-2D p.10)

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | DET | not printed | not printed | IF (inferred) | | | FL170 | | Detling VOR/DME 117.3; entry fix | 30-2D p.10 |
| 2 | LOFFO | not printed | not printed | TF (inferred) | 359 | 32.0 | none printed | MAX 250 | leg label "DET 2A", 32.0 NM | 30-2D p.10 |
| 3 | ABBOT | not printed | not printed | TF (inferred) | 360 | 10.8 | FL080 | MAX 220 | MAX 220 KT, FL080 printed at ABBOT; STAR end, hold (below) | 30-2D p.10 |

## LOGAN 2A (LOGA2A)

Routing text: "LOGAN (FL100) - CLN VOR (K250-) - ABBOT (K220-; FL080)." (30-2D p.10)

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | LOGAN | not printed | not printed | IF (inferred) | | | FL100 | | entry fix with hold (row below) | 30-2D p.10 |
| 2 | CLN | not printed | not printed | TF (inferred) | 289 | 18.3 | none printed | MAX 250 | leg label "LOGAN 2A", 18.3 NM; CLACTON VOR/DME 114.55 | 30-2D p.10 |
| 3 | ABBOT | not printed | not printed | TF (inferred) | 296 | 22.7 | FL080 | MAX 220 | STAR end, hold (below) | 30-2D p.10 |

## Holds

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | ABBOT | not printed | not printed | HM (inferred) | 265 | 6.0 | MHA FL080; max FL140 | MAX 220 | inbound track 265°, outbound 085°; 6.0 NM outbound leg; right-hand pattern (inferred from the drawing). On 30-2Q the inbound course is printed 264° (BKY R084 inbound) and the outbound end is D26.0 BKY at FL080. ABBOT lies at D20 BKY | 30-2D p.10; 30-2Q p.11 |
| 2 | LOGAN | not printed | not printed | HM (inferred) | 289 | | MHA FL100; max FL410 | MAX 240 (FL150 to FL410); MAX 220 (FL100 to FL140) | inbound track 289°, outbound 109°; left-hand pattern (inferred from the drawing); leg length or time not printed | 30-2D p.10 |

## Initial approach, Rwy 22, without radar control from ABBOT (30-2Q)

Title: "INITIAL APPROACH (RWY 22) WITHOUT RADAR CONTROL FROM ABBOT". "For final approach see approach charts" (31-2 for the ILS, 32-3 for the RNP).

Routing text: "From the outbound end of the holding at FL080 descend to 6000, intercept BKY R084 inbound, at D22.5 BKY descend not below 4000, cross D16.5 BKY at 4000, descend to 2500, turn LEFT, intercept LOC and continue ILSDME or LOCDME approach procedure." (30-2Q p.11)

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Design speed | initial approach designed for manoeuvring speeds up to 220 kt, descent gradient about 300 ft/NM | note 1 | 30-2Q p.11 |
| Continuous descent | CDA should be used whenever practicable unless otherwise instructed by ATC; the procedure is compatible with a 3° descent path from the outbound end of the holding pattern | note 2 | 30-2Q p.11 |
| ATIS / aerodrome elevation | 127.180 and 114.550 / 348 ft | | 30-2Q p.11 |
| Navaids | BKY Barkway VOR/DME 116.25; LOC/DME *110.5 ISX | | 30-2Q p.11 |
| Radar minimum altitude overlay | NW 2000, NE 1800, SE 1700, SW 2100 | | 30-2Q p.11 |

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | D26.0 BKY | not printed | not printed | HM (inferred) | 084 outbound | | FL080 | | outbound end of the ABBOT hold, MHA FL080 | 30-2Q p.11 |
| 2 | D22.5 BKY | not printed | not printed | CF (inferred) | 264 | 3.5 (inferred from the DME values) | 6000 | | IAF; intercept BKY R084 inbound after descending to 6000 | 30-2Q p.11 |
| 3 | ABBOT (D20 BKY) | not printed | not printed | CF (inferred) | 264 | 2.5 | | | ABBOT lies on the leg; the descent after D22.5 BKY is "not below 4000" until D16.5 BKY | 30-2Q p.11 |
| 4 | D16.5 BKY | not printed | not printed | CF (inferred) | 264 | 3.5 | 4000 | | cross at 4000; then descend to 2500 | 30-2Q p.11 |
| 5 | D6.6 ISX [FF22] | not printed | not printed | CI (inferred) | 222 | | 2500 | | FAF; turn LEFT after D16.5 BKY and intercept the localizer (222°); distance D16.5 BKY to the intercept not printed; continue with 31-2 | 30-2Q p.11; 31-2 p.14 |

## Open questions

- No coordinates are printed for DET, LOFFO, LOGAN, CLN, ABBOT or any BKY/ISX DME fix. They must come from the UK AIP.
- Leg types are not printed. TF/CF/CI/HM are inferred. The DET 2A leg to ABBOT, the hold legs and the 30-2Q intercept are the least certain.
- ABBOT hold inbound course is 265° on 30-2D (19 SEP 25) but 264° (R084 inbound) on 30-2Q (1 AUG 25). The 30-2D chart carries "Bearing updated" in CHANGES; 30-2Q is older.
- Hold leg length or timing for LOGAN is not printed; for ABBOT only the 6.0 NM outbound leg. Turn directions (ABBOT right, LOGAN left) are read from the drawing, not stated.
- No altitude is printed at LOFFO or CLN, and no STAR transition to the ILS 22 or RNP Z 22 (TOTVO) is printed: arrival from ABBOT is by radar vectors, with the non-radar procedure on 30-2Q.
- The distance D26.0 BKY to D22.5 BKY (3.5 NM) is derived from the DME values, not printed; "2.5" and "3.5" printed on 30-2Q are read as D22.5 to ABBOT and ABBOT to D16.5.
- 30-2Q shows 6000 at D22.5 BKY (at) while the text says "at D22.5 BKY descend not below 4000"; read as 6000 at the fix, then descend to 4000 by D16.5 BKY.
- The STAR is not tied to a runway; the transition altitude is not printed on 30-2D or 30-2Q (6000 on other EGSS charts).
