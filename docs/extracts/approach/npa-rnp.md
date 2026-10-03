---
topic: approach/npa-rnp
sources:
  - doc: fctm
    section: NO-130
    pages: 175-182
    revision: "06 MAR 14"
  - doc: fctm
    section: NO-110
    pages: 164-165
    revision: "06 MAR 14"
status: reviewed
---

# Non-precision approach, managed FINAL APP (FCTM NO-130)

Notes: the FCTM says PNF (= PM in the session). The chapter never says "RNP", "LNAV/VNAV" or "RNP APCH": an RNAV approach is simply one of the NPAs (VOR, NDB, LOC/LOC-BC, R-NAV), flown managed (FINAL APP) or selected. The session RNP APCH LNAV/VNAV in managed FINAL APP follows the "managed" rows. NPA exceedance callouts and the minima rule come from NO-110 p.164-165. Figures p.177, p.180 not transcribed (illustrations); p.176 table read as an image.

## Flow

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | crew | Strategy | fly the NPA "ILS alike": AP/FD guidance and monitoring referenced to the F-PLN, consolidated by raw data; make sure FMS data are right (accuracy, lateral and vertical F-PLN, leg sequencing) | NPA | NO-130 p.175 |
| 2 | crew | AP | use the AP (recommended for all NPAs) | NPA | NO-130 p.175 |
| 3 | crew | FINAL APP conditions | approach is in the navigation database; crew has cross-checked it with the published procedure; final approach not modified by the crew | before using FINAL APP | NO-130 p.175 |
| 4 | PF | Flying reference | FD crossbars with FINAL APP; FPV (bird) with FPD for FPA approaches | initial approach | NO-130 p.176 |
| 5 | PF | Technique | decelerated approach may be flown with FINAL APP; early stabilised recommended for LOC FPA, NAV FPA, TRK FPA with the bird | approach phase activation | NO-130 p.176 |
| 6 | crew | F-PLN check | NAV and APP NAV fly the active F-PLN leg and the managed vertical mode holds VDEV = 0 (computed along the remaining F-PLN): check sequencing, TO WPT (ND upper right) meaningful, especially after HDG | intermediate approach | NO-130 p.176 |
| 7 | PF | Radar vectors | DIR TO FAF with RADIAL INBND: creates an ILS-alike beam that NAV and APP NAV intercept; VDEV is realistic and XTK is relative to the beam. Monitor the TO WPT: if the waypoints behind the aircraft are not cleared the TO WPT is wrong (no proper guidance or prediction); once beyond them and cleared, VDEV is meaningful and APP NAV or NAV may be armed (figure) | vectored | NO-130 p.177 |
| 8 | PF | APPR pb (managed approach) | press: APP NAV active, FINAL armed; VDEV ("brick") scale active (may include a level segment) | cleared for final course interception | NO-130 p.178 |
| 9 | PF | ILS / LS pb | do not press: the VDEV scale shows only if ILS/LS is not pressed; V/DEV flashes amber if pressed by mistake | managed NPA | NO-130 p.178 |
| 10 | crew | FINAL APP engagement conditions | stabilised laterally and vertically before the final descent point; DECEL sequenced and FMS approach phase active; APP NAV engaged and FINAL armed; FMS provides predictions; ND shows a blue arrow where FINAL APP is predicted to engage (white arrow = a condition is missing) | before the final descent point | NO-130 p.178 |
| 11 | PF | Selected approach | select the right TRK on FCU to establish final course tracking from raw data; once established the selected track compensates for drift; monitor interception on raw data | selected approach | NO-130 p.178-179 |
| 12 | crew | MCDU F-PLN | do not modify the final approach | final approach | NO-130 p.179 |
| 13 | crew | Managed monitoring | ND start-of-descent blue symbol; FMA; VDEV, XTK and F-PLN on ND with GPS PRIMARY; VDEV, XTK, F-PLN confirmed by needles and distance/altitude | FINAL APP active | NO-130 p.179 |
| 14 | crew | FINAL does not engage | consider interrupting the approach unless visual references can be kept throughout | beginning of final descent | NO-130 p.179 |
| 15 | PF | Go-around altitude | set on FCU any time after G/S or FINAL engages (selected NPA: only when below the missed approach altitude) | established on final | NO-110 p.164 |
| 16 | PF | Selected approach, FPA | preset the FPA on FCU at the latest 1 nm before the final descent point; pull the FPA selector 0.3 nm before it for a smooth capture | before the final descent point | NO-130 p.180 |
| 17 | PF | Scan | expand the instrument scan to include outside visual cues | approaching MDA | NO-130 p.181 |
| 18 | crew | Minimum | "MINIMUM" monitored or called; the altitude value turns amber | reaching MDA | NO-130 p.181 |
| 19 | PF | Not visual | missed approach | required visual conditions not met by MDA | NO-130 p.181 |
| 20 | PF | Visual | disconnect the AP, FDs off, bird on, runway track, continue visually | required visual conditions met | NO-130 p.181 |
| 21 | crew | Do not set MDA/DH on FCU | spurious ALT* near the minimum | final approach | NO-110 p.165 |
| 22 | crew | LOC only | LS p/b on the EIS control panel (initial); press LOC pb-sw on FCU when cleared and on the intercept; monitor LOC armed then captured; at the final descent point descend as with selected vertical guidance (FPA, early stabilised, bird) | LOC only approach | NO-130 p.181 |
| 23 | crew | LOC back course | enter the ILS on RAD NAV (ident, RWY/ILS MISMATCH disregarded, or frequency) with the front course in CRS; ROSE ILS and TRK/FPA; no ILS or LS p/b on EIS panel or ISIS (reverse deviation); intercept manually on the blue TRK index with LOC/BC deviation; do not arm LOC or APPR; select the FPA approaching the FAF | LOC-BC approach | NO-130 p.181-182 |

## Callouts

| Trigger | Who | Callout | Reply | Ref |
|---|---|---|---|---|
| NPA: XTK greater than 0.1 nm | PNF | "CROSS TRACK" | PF acknowledges, corrects, assesses | NO-110 p.165 |
| NPA: V/DEV greater than 1/2 dot | PNF | "V/DEV" | same | NO-110 p.165 |
| NPA: course greater than 2.5 ° (VOR) or 5 ° (ADF) | PNF | "COURSE" | same | NO-110 p.165 |
| NPA: altitude/distance check | PNF | "__FT HIGH (LOW)" | same | NO-110 p.165 |
| reaching MDA | crew (monitored or called) | "MINIMUM" | | NO-130 p.181 |

Other exceedance callouts (SPEED, SINK RATE, PITCH, BANK) are in `approach-general.md`.

## Limits

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| FINAL APP use | approach in database, cross-checked with the chart, final approach unmodified | managed NPA | NO-130 p.175 |
| One engine inoperative | FINAL APP, NAV V/S, NAV/FPA not permitted with AP on (depending on configuration; FCOM/LIM-22-10): FD only, or AP in TRK/FPA or HDG V/S | NPA | NO-130 p.175 |
| FPA preset | at the latest 1 nm before the final descent point | selected NPA | NO-130 p.180 |
| FPA selector pull | 0.3 nm before the final descent point | selected NPA | NO-130 p.180 |
| Minimum OAT | on the chart or set by the operator; below it FINAL APP cannot be used (no temperature correction of the FM final segment): use selected vertical guidance | cold weather | NO-130 p.182 |
| Exceedance thresholds | XTK 0.1 nm; V/DEV 1/2 dot; course 2.5 ° (VOR) or 5 ° (ADF) | monitored NPA | NO-110 p.165 |
| Decision | at MDA/DH at the latest | minimum | NO-110 p.165 |

## System behaviour

- WHEN APPR pb is pressed in a managed NPA THEN the FMA shows APP NAV active and FINAL armed; the VDEV scale becomes active. (NO-130 p.178)
- WHEN FINAL APP engages THEN FMS manages lateral and vertical guidance (FINAL APP active). (NO-130 p.179)
- WHEN ILS or LS is pressed by mistake in a managed NPA THEN V/DEV flashes amber on the PFD. (NO-130 p.178)
- WHEN the ND arrow at the predicted FINAL APP engagement point is blue THEN engagement conditions are met; white means at least one is not. (NO-130 p.178)
- WHEN some NPA final approaches have an idle descent segment THEN the ND shows a magenta level-off symbol followed by a blue start of descent. (NO-130 p.179)
- WHEN GPS PRIMARY LOST or NAV ACCY DNGRADED appears on a managed VOR/ADF/VOR-DME approach THEN cross-check navigation accuracy: positive: continue the managed approach (if HIGH accuracy is lost on one FMGC, continue with the AP/FD of the other FMGC); negative: revert to a selected approach with raw data. (NO-130 p.176)
- WHEN GPS PRIMARY LOST appears on a GPS approach THEN interrupt the approach if external visual references are not sufficient; for NAV ACCY DNGRADED on a GPS approach the table shows "-" (no action printed). (NO-130 p.176)
- WHEN reaching MDA THEN "MINIMUM" is monitored or called and the current altitude value turns amber. (NO-130 p.181)
- WHEN OAT is below the minimum for the approach THEN FINAL APP is not usable (selected vertical guidance only). (NO-130 p.182)
- WHEN navigation accuracy is Low THEN FINAL APP and NAV FPA monitoring data are not listed (printed "-"). (NO-110 p.164)

## Open questions

- No RNP-specific content: RNP value and ANP checks, GPS PRIMARY and "NAV ACCY" HIGH/LOW handling in RNP APCH, LNAV/VNAV minima (DA), temperature limits and RNP-specific go-around rules are not in these pages. The FCOM RNP APCH / LNAV-VNAV procedure is pending.
- The FCTM speaks of MDA/MDH; the RNP LNAV/VNAV minimum is a DA (mapping inferred); loss of height after the minimum is not covered here.
- Decelerated versus early stabilised for FINAL APP: NO-130 p.176 allows decelerated; the plan assumes early stabilised (NO-110 p.160 asks to enter VAPP as constraint at the FAF for that technique). OM-A / FCOM decide (OM governs).
- OEI limitation refers to FCOM/LIM-22-10 (not read); not relevant to the normal session. The cold weather paragraph points to FCTM SI-010 (Cold Weather Operations and Icing Conditions), not read.
- The minimum OAT value is chart-specific (RNP 22 chart pending).
- The "Low" navigation accuracy cells for FINAL APP and NAV FPA are "-" (printed); meaning not stated.
- LOC only and LOC back course are recorded for completeness; neither is used in the session.
