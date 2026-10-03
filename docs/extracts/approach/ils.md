---
topic: approach/ils
sources:
  - doc: fctm
    section: NO-120
    pages: 171-174
    revision: "06 MAR 14"
  - doc: fctm
    section: NO-110
    pages: 165
    revision: "06 MAR 14"
status: reviewed
---

# ILS approach (FCTM NO-120)

Notes: the FCTM says PNF (= PM in the session). NO-110 general recommendations also apply (see `approach-general.md`). The two ILS-only exceedance callouts come from NO-110 p.165 (listed here for convenience). The raw data (bird) technique is not the session technique (AP/FD coupled) and is kept short.

## Flow

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | PF | MCDU PERF APPR, CAT I | insert DA/DH in the MDA field (MDH field if QFE function available): baro-referenced values | approach preparation | NO-120 p.171 |
| 2 | PF | MCDU PERF APPR, CAT II or III | insert DH in the DH field: radio-altimeter-referenced | approach preparation | NO-120 p.171 |
| 3 | crew | Navigation accuracy | GPS PRIMARY available: no NAV ACCURACY monitoring; GPS PRIMARY lost: check on MCDU PROG that accuracy is appropriate; if NAV ACCURACY DOWNGRAD shows, use raw data for the check | initial approach | NO-120 p.171 |
| 4 | PF | Approach technique | decelerated approach for a standard ILS; early stabilised instead if G/S angle > 3.5 ° or forecast tailwind at landing > 10 kt (if permitted by the AFM) | approach phase activation | NO-120 p.171 |
| 5 | crew | ILS / LS pb | check pressed in; check LOC and GS scales and deviations on PFD; check IDENT on PFD (if none or wrong, check audio ident) | first stage of the approach | NO-120 p.171 |
| 6 | PF | APPR pb | press: LOC and G/S show blue (armed) on the FMA | cleared for the ILS and on the intercept trajectory for the LOC | NO-120 p.172 |
| 7 | PF | AP | select the second AP, if available | when APPR is armed | NO-120 p.172 |
| 8 | PF | APPR pb timing | delay the push if the aircraft is not on the LOC intercept trajectory (example: cleared for the procedure at a point before the intercept) | clearance received early | NO-120 p.172 |
| 9 | PF | LOC pb-sw | press it instead of APPR | ATC clears LOC capture only | NO-120 p.172 |
| 10 | PF | Gear and flaps (G/S from above) | lower the gear and select flaps as required, at least CONF 2 so speed does not increase; speedbrakes may be used (NO-110 cautions) | established on the LOC, cleared by ATC, below limiting speeds | NO-120 p.173 |
| 11 | PF | APPR pb (G/S from above) | press APPR pb, confirm G/S armed | cleared to intercept the G/S | NO-120 p.173 |
| 12 | PF | FCU altitude (G/S from above) | select above the aircraft altitude to avoid unwanted ALT* | | NO-120 p.173 |
| 13 | PF | V/S (G/S from above) | select V/S 1 500 ft/min initially; use V/S rather than OP DES so A/THR stays in SPEED mode, not IDLE | | NO-120 p.173 |
| 14 | PF | Monitoring (G/S from above) | watch the rate of descent (VFE); monitor G/S capture with raw data (pitch and G/S deviation) | G/S* engages when approaching the path | NO-120 p.173 |
| 15 | PF | Go-around altitude | set on FCU | at G/S* | NO-120 p.173 |
| 16 | PF | Flying reference, raw data | "bird" is the reference; early stabilised approach | initial approach | NO-120 p.173 |
| 17 | PF | TRK index, raw data | set to the ILS course; once on the LOC the tail of the bird coincides with the TRK index | intermediate | NO-120 p.173 |
| 18 | PF | LOC deviation, raw data | fly the bird towards the LOC index; when re-established, bird tail on the TRK index again; if it deviates again check residual bank and suspect slight IRS drift | on the LOC | NO-120 p.174 |
| 19 | PF | G/S interception, raw data | smoothly fly the FPV down to the glide path angle; small corrections in the direction of a deviation; reset the bird to the G/S angle when re-established | 1/2 dot below the G/S | NO-120 p.174 |

## Callouts

| Trigger | Who | Callout | Reply | Ref |
|---|---|---|---|---|
| localizer excess deviation, 1/2 dot PFD | PNF | "LOC" | PF acknowledges, corrects, assesses (go around if stabilised conditions will not return) | NO-110 p.165 |
| glide slope excess deviation, 1/2 dot PFD | PNF | "GLIDE" | same | NO-110 p.165 |
| reaching DA/DH | crew (not specified) | "MINIMUM" | | NO-110 p.165 |

Other exceedance callouts (SPEED, SINK RATE, PITCH, BANK) are in `approach-general.md`.

## Limits

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Early stabilised approach threshold | G/S angle > 3.5 ° or forecast tailwind > 10 kt | planning the ILS | NO-120 p.171 |
| Minimum configuration, G/S from above | CONF 2 | below limiting speeds | NO-120 p.173 |
| Initial V/S, G/S from above | 1 500 ft/min; above 2 000 ft/min speed rises towards VFE | G/S intercept from above | NO-120 p.173 |
| DA/DH entry | CAT I: baro DA/DH in MDA (MDH) field; CAT II/III: radio DH in DH field | MCDU PERF APPR | NO-120 p.171 |
| Bird interception | start the G/S capture 1/2 dot below the G/S | raw data | NO-120 p.174 |
| G/S from above | apply only when established on the localizer | | NO-120 p.173 |

## System behaviour

- WHEN APPR pb is pressed on the intercept THEN the approach modes arm and LOC and G/S appear in blue on the FMA. (NO-120 p.172)
- WHEN ATC clears the approach at a significant distance (e.g. 30 nm) THEN the G/S may be perturbed and "CAT 1" shows on the FMA until a valid radio altimeter signal is received. (NO-120 p.172)
- WHEN approaching the G/S path from above THEN G/S* engages. (NO-120 p.173)
- WHEN ILS or LS is selected THEN LOC and G/S scales, deviations and IDENT show on the PFD. (NO-120 p.171)
- WHEN V/S is used instead of OP DES THEN A/THR stays in SPEED mode (OP DES would put it in IDLE). (NO-120 p.173)
- WHEN LOC mode is armed or engaged THEN do not use DIR TO to sequence the F-PLN (it reverts to NAV). (NO-110 p.162)

## Open questions

- The FCTM says to select the second AP, if available, when APPR is armed. Whether the session flies the CAT I ILS with AP1 only or AP1+2 before the manual landing is for FCOM SOP / OM-A.
- This chapter does not say when the AP is disconnected for a manual landing (only "early enough to evaluate the drift before the flare", NO-110 p.165) nor what FD/bird configuration to use afterwards (FCOM SOP, OM-A minimum AP use height).
- "LAND" and "FLARE" appear as FMA modes only in NO-180 p.212; their engagement heights are not in these pages.
- Decelerated versus early stabilised for ILS 22 depends on the G/S angle (3.5 ° test) and the forecast tailwind (weather script, charts).
- The tailwind test (> 10 kt "if permitted by the AFM") depends on the AFM tailwind limit, not in the FCTM (FCOM LIM pending).
- The raw data (bird) technique and G/S-from-above are recorded for completeness; neither is planned in the session.
