---
topic: systems/windshear
sources:
  - doc: dsc
    section: DSC-22_40 (Flight Augmentation: flight envelope, alpha floor, low-energy warning, windshear detection)
    pages: systems/DSC-22_40.json sections #3-#6
    revision: "idents 09 DEC 09 to 24 JAN 11"
  - doc: dsc
    section: DSC-34-60-30 / -40 (Weather radar: predictive windshear system, warnings and cautions)
    pages: systems/DSC-34.json sections #43-#45
    revision: "idents 16 FEB 11 to 29 JAN 13"
  - doc: dsc
    section: DSC-31-45 (Indications on ND: predictive windshear area); DSC-22_30-80-40 (go-around SRS)
    pages: systems/DSC-31.json section #44; systems/DSC-22_30.json sections #88-#89
    revision: "idents 17 AUG 10"
status: draft
---

# Windshear: reactive (FAC) and predictive (PWS) detection

The DSC text is a JSON transcription without figures: the FAC's angle-of-attack threshold, the PWS's detection envelope shape and the ND symbol drawings are not in it. The crew procedures are in [../abnormal/memory-items.md](../abnormal/memory-items.md) (WINDSHEAR, WINDSHEAR AHEAD).

## Limits and criteria

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Reactive detection, take-off | from 3 s after lift-off up to 1 300 ft RA | at least CONF 1 | DSC-22_40-40 (WINDSHEAR DETECTION FUNCTION) |
| Reactive detection, landing | from 1 300 ft RA to 50 ft RA | at least CONF 1 | DSC-22_40-40 |
| Reactive warning, visual | "WINDSHEAR" red message on both PFDs, for a minimum of 15 s | | DSC-22_40-40 |
| Reactive warning, aural | synthetic voice "WINDSHEAR" three times | | DSC-22_40-40 |
| PWS operation | PWS switch AUTO (even with the radar OFF); RA 0 to 2 300 ft; at least one engine running; ground speed above 30 kt, or longitudinal acceleration above a threshold for at least 0.5 s | | DSC-34-60-30 (00006420, 29 JAN 13) |
| PWS scan range | 5 nm ahead of the aircraft | | DSC-34-60-30 |
| PWS ND symbol | below 1 500 ft, when windshear is detected | | DSC-34-60-30 |
| PWS alert levels | warning: red "W/S AHEAD" on the PFD + aural; caution: amber "W/S AHEAD" on the PFD + aural; advisory: ND only, no PFD message | | DSC-34-60-30 |
| Approach downgrade | warnings become cautions between 370 ft AGL and 50 ft AGL, and between 1.5 nm and 0.5 nm range | final approach | DSC-34-60-30 (00006422, 14 MAY 12) |
| PWS inhibition, take-off | above 100 kt and up to 50 ft | | DSC-34-60-30 (00006426, 16 FEB 11) |
| PWS inhibition, landing | below 50 ft | | DSC-34-60-30 (00006426) |
| ND range for PWS | above 10 nm: "W/S SET RNG 10 nm" message | ARC and ROSE modes | DSC-31-45 |
| Alpha floor availability | from lift-off to 100 ft RA in approach; lost in alternate or direct law, and engine-out with slats/flaps extended | | DSC-22_40-30 (FLIGHT ENVELOPE FUNCTION) |
| Alpha floor threshold | angle of attack above a threshold depending on configuration; in CONF 3 and FULL it decreases with the deceleration rate (down to -3°) | | DSC-22_40-30 |
| Low-energy warning | "SPEED SPEED SPEED" every 5 s, CONF 2, 3 and FULL | inhibited with TOGA selected, below 100 ft RA, above 2 000 ft RA, in alpha floor, with a GPWS alert, in alternate or direct law, both RAs failed | DSC-22_40-30 (LOW-ENERGY WARNING) |
| SRS speed target (go-around) | current speed at engagement or VAPP, whichever is higher; at most VLS + 25 kt (two engines), VLS + 15 kt (engine out) | | DSC-22_30-80-40 |

## System behaviour

- WHEN the FAC's predicted energy level falls below a threshold THEN it generates the windshear warning; the energy level is expressed as an angle of attack and compared with an angle-of-attack threshold above which windshear is most likely. (DSC-22_40-40, WINDSHEAR DETECTION PRINCIPLES)
- WHEN computing the energy level THEN the FAC uses the ADIRS vertical speed, air and ground speeds and slope, and derived total slope, longitudinal wind gradient and vertical wind. (DSC-22_40-40)
- WHEN windshear is encountered THEN the FD shows the specially adapted SRS pitch orders; the pilot sets go-around thrust at once (which also triggers SRS) and follows the pitch order for the optimum escape. (DSC-22_40-40, GUIDANCE)
- WHEN a thrust lever is set to TOGA with the flaps lever at least in 1, in flight THEN SRS and NAV (or GA TRK if HDG/TRK was preset) engage, the FD bars come back, and an FPV/FPD reverts to the FD bars. (DSC-22_30-80-40)
- WHEN the PWS detects windshear THEN the ND shows a red and black icon with two yellow radial lines, with "PWS SCAN" while active; depending on the alert level the PFD shows "W/S AHEAD". (DSC-31-45; DSC-34-60-30)
- WHEN the predictive windshear function fails THEN "PRED W/S DET FAULT", single chime, MASTER CAUT (inhibited in flight phases 3, 4, 5, 8); "PRED W/S OFF" memo when switched off. (DSC-34-60-40)

## Open questions

- The FAC's angle-of-attack threshold for the reactive warning is not printed: the game uses an estimate.
- The PWS warning and caution envelopes (cone, distances, severity) are figures not in the transcription: the game uses an estimate (red within 5 nm below 1 500 ft, downgraded per the table).
- The aural words of the PWS alerts are in the PRO-ABN procedure ("WINDSHEAR AHEAD", "GO AROUND, WINDSHEAR AHEAD"; memory-items.md), not in these DSC sections.
