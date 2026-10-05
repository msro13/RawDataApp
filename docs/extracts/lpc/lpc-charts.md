---
topic: lpc/lpc-charts
sources:
  - doc: lpc
    section: "Jeppesen charts bundled with the brief"
    pages: 2-20
    revision: "chart dates per row below"
  - doc: charts
    section: "CHARTS.pdf, the separate chart file"
    pages: 1-20
    revision: "chart dates per row below"
status: draft
---

# LPC chart pack against the separate chart file

The LPC document bundles 19 Jeppesen pages (`lpc/lpc-brief.md`). The separate `CHARTS.pdf` holds 20 pages, mostly the same charts in other editions; the extracts in `charts/` were written from it. This file lists where the two editions differ. Method: the text layers of each pair of pages were compared for frequencies, altitudes, DME fixes, courses, RVR values and fix names, then each difference was read in context. Layout-only changes (for example the EASA minima-box layout) were not compared line by line.

## Editions

| Chart | LPC pack (date, CHANGES line) | CHARTS.pdf (date, CHANGES line) | Values that differ | Ref |
|---|---|---|---|---|
| EGKK 20-1R | 7 JUN 24, "Sector added, altitude." | same edition | none | LPC p.2; charts p.1 |
| EGKK 20-3X8 | not in the pack | 1 AUG 25 | n/a (WIZAD 4M/4V) | charts p.2 |
| EGKK 20-3U | 21 JAN 22, "Tactical routing note revised." | same edition | none | LPC p.3; charts p.3 |
| EGKK 20-9 | 13 JUN 25, "None." | 7 NOV 25, "New EASA." | take-off minima box re-laid out (low-visibility take-off values); no runway, frequency or distance change found | LPC p.4; charts p.4 |
| EGKK 20-9A | 13 JUN 25 | 7 NOV 25, "None." | none found | LPC p.5; charts p.5 |
| EGKK 21-0B | 30 MAY 25, "Reindex, MID radials, bearings." | 25 JUL 25, "Bearings." | none found in the text layer | LPC p.6; charts p.6 |
| EGKK 21-2 | 30 MAY 25, "Reindex, mandatory altitude at FAF." | 7 NOV 25, "New EASA." | CAT II/III minima box re-laid out; CAT I DA(H) 396 (200), LOC 610 (414), RVRs, FAF and missed approach identical | LPC p.7; charts p.7 |
| EGKK 22-3 | 21 MAR 25, "LNAV and circling minimums." | 7 NOV 25, "New EASA." | MID radio-failure leg bearings 104°/284° (LPC) against 103°/283°; minima, FAF and missed approach identical | LPC p.8; charts p.8 |
| EGSS 30-1R | 18 FEB 22, "Radar callsign, notes added." | same edition | none | LPC p.9; charts p.9 |
| EGSS 30-2D | 27 NOV 20, "New procedures at this airport." | 19 SEP 25, "Bearing updated." | none found ("FL80" against "FL080" only) | LPC p.10; charts p.10 |
| EGSS 30-2Q | 25 AUG 23, "BKY VOR radials, bearings at ABBOT holding." | 1 AUG 25, "None." | none found | LPC p.11; charts p.11 |
| EGSS 30-9, 30-9A, 31-2, 32-3 | 31 JAN 25 | same editions | none | LPC p.12–15; charts p.12–15 |
| EGGW 50-1R | 18 FEB 22 | same edition | none | LPC p.16; charts p.16 |
| EGGW 50-2B | 18 FEB 22 | not in CHARTS.pdf | n/a | LPC p.17 |
| EGGW 50-9 | 23 DEC 22, "Twy K label added." | 26 SEP 25 (Eff 2 Oct) | apron names and two distance labels added; no frequency or runway value change found | LPC p.18; charts p.17 |
| EGGW 50-9A | not in the pack | 26 SEP 25, "Stands 10, 11, 12, 13, 14, 43, 44, 45 withdrawn." | n/a | charts p.18 |
| EGGW 51-0C | 25 MAR 22, "None." | 11 JUL 25, "LUTON Tower frequency, area EG(D)-206 withdrawn." | see below | LPC p.19; charts p.19 |
| EGGW 51-2 | 18 FEB 22, "Re-indexed, apt elev, MHA, SDF withdrawn, FITME IF, new AOM." | 11 JUL 25, "Tower frequency." | see below | LPC p.20; charts p.20 |

## Differences that change what the crew does

| Parameter | LPC pack | CHARTS.pdf (newer) | Condition / phase | Ref |
|---|---|---|---|---|
| EGGW ILS 25 missed approach, turn point | "Climb STRAIGHT AHEAD to D1.5 ILJ outbound or 1500' whichever is later, then turn LEFT onto track 088°" | "Climb STRAIGHT AHEAD to **D2.3 ILJ** outbound or 1500' whichever is later, then turn LEFT onto track 088°"; profile box "D2.3 / 1500'" | single-engine go-around at Luton | 51-2 LPC p.20; 51-2 charts p.20 |
| LUTON Tower, second frequency | 126.725 (by ATC) | 126.730 (by ATC) | first frequency 132.555 unchanged | 51-2 and 51-0C LPC p.19–20; charts p.19–20 |
| ABBOT hold (51-0C) and IAF radial | hold 265° inbound / 085° outbound; ABBOT D20.0 / R-085 BKY | 264° / 084°; ABBOT D20.0 / R-084 BKY | the 50-2B in the pack and 30-2D both keep 265° | 51-0C LPC p.19; 51-0C charts p.19 |
| Restricted area EG(D)-206 | drawn north-west of the Luton initial approach | withdrawn | | 51-0C LPC p.19; charts p.19 |

## Open questions

- Which edition the examiner uses. The LPC pack is the session's own document, so the guide follows it and flags the newer values.
- The low-visibility take-off and CAT II/III boxes (20-9, 21-2) were not compared value by value; they do not apply to this session's weather.
