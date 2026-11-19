---
topic: systems/fwc-alerts
sources:
  - doc: dsc
    section: DSC-31-10 (ECAM description: classification, priority rules, audio indicators), DSC-31-30 (attention getters), DSC-31-40 (PFD flags)
    pages: systems/DSC-31.json sections #13, #14, #32, #42
    revision: "idents 10 DEC 09 to 22 MAY 12"
status: draft
---

# Flight warning computer: alert levels, attention getters, aural indicators

## Limits and criteria

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Level 3 (red warning) | immediate action: dangerous configuration or limit flight conditions (e.g. stall, overspeed), or a failure altering flight safety (e.g. ENG FIRE, EXCESS CAB ALT); continuous repetitive chime, specific sound or synthetic voice; MASTER WARN flashing red or a specific red light; red E/WD message; system page called (with exceptions) | | DSC-31-10 (00001203, 17 FEB 11) |
| Level 2 (amber caution) | awareness, no immediate action; single chime; MASTER CAUT steady amber; amber E/WD message; system page called | | DSC-31-10 |
| Level 1 (amber caution) | crew monitoring, loss of redundancy; amber message, no aural, no attention getter | | DSC-31-10 |
| Priority | level 3 over level 2 over level 1 | FWC | DSC-31-10 (00001204) |
| Continuous repetitive chime | red warnings; permanent; cancelled by pressing MASTER WARN | | DSC-31-10 (00001206, 22 MAY 12) |
| Single chime | amber caution; 0.5 s | | DSC-31-10 |
| Cavalry charge, AP disconnection by the takeover pb | 1.5 s; cancelled by a second push on the takeover pb | | DSC-31-10 |
| Cavalry charge, AP disconnection due to failure | permanent; cancelled by MASTER WARN or the takeover pb | | DSC-31-10 |
| Triple click | 0.5 s (3 pulses): landing capability downgrade or "GPS PRIMARY LOST" in approach, or mode reversion | | DSC-31-10 |
| Cricket + "STALL" (synthetic voice) | stall; permanent; no cancellation | | DSC-31-10 |

## System behaviour

- WHEN a level 3 warning occurs THEN the MASTER WARN lights flash red, with its aural warning (CRC, specific sound or synthetic voice). (DSC-31-30, ATTENTION GETTERS)
- WHEN a level 2 caution occurs THEN the MASTER CAUT lights come on steady amber with a single chime. (DSC-31-30)
- WHEN a pilot presses the light, the situation ends, or CLR or EMER CANC is pressed THEN the lights go out, except for some red warnings such as the overspeed and stall warnings (not by the light or CLR). (DSC-31-30)
- WHEN a pilot presses MASTER WARN, the warning situation ends, or EMER CANC is pressed THEN the aural warning stops, except for some red warnings such as overspeed and stall (not by MASTER WARN). (DSC-31-30)
- WHEN the PFD loses all attitude data THEN its sphere is cleared and shows a red ATT flag. (DSC-31-40, FLAGS AND MESSAGES)

## Open questions

- The DSC-31 audio table continues on a page not in the transcription (other specific sounds, e.g. C-chord).
- Which red warnings cannot be silenced is given only by example ("such as the overspeed and stall warnings").
