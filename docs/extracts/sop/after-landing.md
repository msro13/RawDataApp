---
topic: sop/after-landing
sources:
  - doc: fcom
    section: PRO-NOR-SOP-21
    pages: 570-571
    revision: "11 DEC 13 (page footer; DU idents 10 AUG 10 to 08 AUG 13; For A/C 18-CMHE, applicable to ALL)"
status: draft
---

Actor column: the FCOM prints no actor on any line of this section (`-`). Inline icons follow PREDICTIVE WINDSHEAR SYSTEM and appear twice in the NAV & LOGO sentence; the text layer renders them as one private-use glyph, so their meaning is not known (the pages were not viewed). Order is the printed order.

## Flow

### AFTER LANDING

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | - | LAND lights | RETRACT: retract landing lights, unless they are needed | after landing | PRO-NOR-SOP-21 p.570 |
| 2 | - | STROBE selector | AUTO | when leaving the runway | PRO-NOR-SOP-21 p.570 |
| 3 | - | OTHER EXT LIGHTS | AS RQRD: external lights can be turned off unless needed; set NAV & LOGO to ON as required to turn on the navigation and logo lights | | PRO-NOR-SOP-21 p.570 |
| 4 | - | GROUND SPOILERS | DISARM | | PRO-NOR-SOP-21 p.570 |
| 5 | - | RADAR | OFF/STBY | | PRO-NOR-SOP-21 p.570 |
| 6 | - | PREDICTIVE WINDSHEAR SYSTEM | OFF (radar and predictive windshear OFF after landing avoids radiating persons at the gate area) | | PRO-NOR-SOP-21 p.570 |
| 7 | - | ENG MODE selector | NORM | | PRO-NOR-SOP-21 p.570 |
| 8 | - | FLAPS | RETRACT: set the FLAPS lever to 0. Do not retract flaps and slats until after engine shutdown and ground crew confirmation that they are clear of ice if the approach was in icing conditions or the runway was contaminated with slush or snow. Slats/flaps must be retracted before all ADIRS are set to OFF simultaneously (protects the RTLU mechanical stop) | | PRO-NOR-SOP-21 p.570 |
| 9 | - | TCAS | SET on standby | | PRO-NOR-SOP-21 p.571 |
| 10 | - | ATC | AS RQRD. Depending on local regulation the ATC transponder may be operated in mode S (Refer to DSC-34-50-10 Description) | | PRO-NOR-SOP-21 p.571 |
| 11 | - | APU | START (may be delayed until just prior to engine shutdown) | | PRO-NOR-SOP-21 p.571 |
| 12 | - | ANTI ICE | AS RQRD. If engine anti-ice is used, control taxi speed, especially on wet or slippery surfaces (N1 ground idle is increased) | | PRO-NOR-SOP-21 p.571 |
| 13 | - | BRAKE TEMPERATURE | CHECK: brake temperature on the WHEEL SD page, for discrepancies and high temperature. If brake fans are installed: delay fan selection by a minimum of about 5 min, or select just before stopping at the gate, whichever occurs first; with short turnaround or brake temperature likely above 500 °C use the fans at once. Brake temperature limits requiring maintenance: Refer to PRO-SUP-32 | taxi-in (inferred; fan timing as stated) | PRO-NOR-SOP-21 p.571 |
| 14 | - | AFTER LANDING CHECKLIST | COMPLETE (checklist call; content in checklist/normal-checklist) | once the aircraft has cleared the runway | PRO-NOR-SOP-21 p.571 |

## Limits and criteria

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Slats configuration | keep slats in CONF 1 | OAT above 30 °C, transit, to avoid "AIR L (R) WING LEAK" warnings | PRO-NOR-SOP-21 p.570 |
| Flaps and slats | do not retract until after engine shutdown and ground crew confirmation | icing approach, or runway contaminated with slush or snow | PRO-NOR-SOP-21 p.570 |
| Brake fans | delay at least about 5 min, or until just before stopping at the gate | to allow thermal equalization (avoids oxidation of hot spots, carbon dust blown at ground personnel) | PRO-NOR-SOP-21 p.571 |
| Brake fans, use at once | brake temperature likely above 500 °C, or short turnaround | disregard possible oxidation | PRO-NOR-SOP-21 p.571 |

## System behaviour

- WHEN the OAT is above 30 °C on the ground THEN overheating may be detected around the wing bleed ducts and "AIR L (R) WING LEAK" warnings can appear. (PRO-NOR-SOP-21 p.570)
- WHEN all ADIRS are set OFF with slats/flaps still extended THEN the RTLU (Rudder Travel Limit Unit) mechanical stop can be damaged. (PRO-NOR-SOP-21 p.570)
- WHEN engine anti-ice is used on the ground THEN N1 ground idle is increased. (PRO-NOR-SOP-21 p.571)

## Callouts

None printed in this section.

## Open questions

- No actor is printed; PF/PM roles for the after-landing flow are not in this section.
- The trigger "after landing" is not stated per item: only STROBE (when leaving the runway) and the checklist (once the aircraft has cleared the runway) carry a condition.
- The inline icons after PREDICTIVE WINDSHEAR SYSTEM and in the NAV & LOGO sentence are not interpreted (icon of the control or an option marker; not stated). The fan icon in the brake fan sentence is seen on the same kind of line in PRO-NOR-SOP-22 p.574.
- Row 13 trigger "taxi-in" is an inference from the fan timing sentence ("about 5 min" or "just before stopping at the gate"); the FCOM gives no trigger for the temperature check itself.
