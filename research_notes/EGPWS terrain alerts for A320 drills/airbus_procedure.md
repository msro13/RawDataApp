# Airbus A320 EGPWS / GPWS alerts: procedure, technique, and panel (verification notes)

Source classes used below:
- **[OFFICIAL-AIRBUS]**: Airbus Safety First or Airbus-published material.
- **[BASELINE-FCOM]**: the FCOM PRO-ABN-34 p.278-279 (11 DEC 13) extract supplied in the task brief. I did not re-retrieve it online and cite it as given.
- **[SECONDARY]**: flashcards, forums, FlyByWire sim docs, industry (IATA, FSF, SKYbrary, KLM) documents.

I found no publicly accessible current (2018-2026) Airbus A320 FCOM, QRH or FCTM text. Nothing below should be read as verification against a current official edition.

## 1. Does current/recent FCOM/QRH word the procedure the same way? (incl. "EGPWS ALERTS"/"TAWS" renaming, A320neo)

### Takeaway
A user-posted A320 memory-item deck has no date or source. It matches the 2013 baseline line for line: AP OFF, full backstick, TOGA, speedbrakes check retracted, bank wings level or adjust, then decrease pitch and accelerate, then clean up above VLS with V/S positive. It also adds a note that a turn may be started for TERRAIN AHEAD / OBSTACLE AHEAD. I could not get a 2018-2026 official FCOM/QRH to confirm wording, the "EGPWS ALERTS" vs "TAWS" title, or neo differences.

### Cited Findings
- [SECONDARY] An undated user-made Brainscape deck, "EGPWS Alerts Memory Items" in an "ATP A320 Type" collection, gives these items:
  - **CAUTION:** night/IMC, apply immediately; day VMC with terrain clearly in sight, the alert may be considered cautionary; take corrective action until the alert stops or a safe flight path is assured.
  - **PULL UP / TERRAIN AHEAD PULL UP / OBSTACLE AHEAD PULL UP:** AP OFF; PITCH PULL UP (full backstick and maintain); THRUST LEVERS TOGA; SPEED BRAKES CHECK RETRACTED; BANK WINGS LEVEL or ADJUST.
  - **Wings level note:** wings level gives the best climb performance; for TERRAIN AHEAD / OBSTACLE AHEAD a turn may be initiated if the crew judges it the safest option.
  - **When the warning stops and the flight path is safe:** decrease pitch and accelerate. **When above VLS and V/S is positive:** clean up as required.
  - **TERRAIN TERRAIN / TOO LOW TERRAIN:** adjust flight path or initiate a go-around.
  - **TERRAIN AHEAD / OBSTACLE AHEAD:** adjust flight path, stop descent, climb and/or turn as necessary, based on analysis of all available instruments.
  - **SINK RATE / DON'T SINK:** adjust pitch and thrust to silence the alert.
  - **TOO LOW GEAR / TOO LOW FLAPS:** go-around.
  - **GLIDE SLOPE:** establish on the glideslope, or set the G/S mode off if flight below the glideslope is intentional.

  — [Brainscape: EGPWS Alerts Memory Items](https://www.brainscape.com/flashcards/egpws-alerts-memory-items-15906687/packs/22057974)
- [OFFICIAL-AIRBUS] In an Airbus Safety First near-CFIT case study, the stated response to "TOO LOW TERRAIN" (Terrain Clearance Floor) is: adjust the flight path in daylight with terrain and obstacles clearly in sight, otherwise go around at night or in IMC. This agrees with the baseline's day-VMC caveat. — [Airbus Safety First: Near CFIT event during non-precision approach](https://safetyfirst.airbus.com/app/themes/mh_newsdesk/documents/archives/near-cfit-event-during-non-precision-approach.pdf)
- [SECONDARY] A PPRuNe poster paraphrases the A320 memory item for TERRAIN TERRAIN / TOO LOW TERRAIN as "adjust the flight path or initiate a go around", the same as the baseline. Another poster says the QRH applicability code "IMHE" covers IAE / Metric / Honeywell / Enhanced GPWS aircraft. A third notes Airbus offers Honeywell EGPWS or Thales T2CAS (both TSO-C151a), and that T2CAS adds an "AVOID TERRAIN" warning. — [PPRuNe: Airbus TERRAIN TERRAIN & TOO LOW TERRAIN](https://www.pprune.org/tech-log/544881-airbus-terrain-terrain-too-low-terrain.html)

### Inferences
- The baseline's seven-step PULL UP item matches what crews currently memorise in the decks found. The undated deck adds the explicit permission to turn for TERRAIN AHEAD / OBSTACLE AHEAD. The 2013 baseline brief only says "BANK WINGS LEVEL or ADJUST", so the app should include the turn note, flagged "verify against your FCOM".
- Aircraft with T2CAS or other TAWS options (e.g. "AVOID TERRAIN" aurals) may have different alert lists in the same FCOM procedure. The app should state that it teaches the Honeywell EGPWS configuration.

### Gaps
- I found no official 2018-2026 FCOM/QRH text. Not confirmed:
  - whether the title is "EGPWS ALERTS", "GPWS/EGPWS" or "TAWS";
  - any line added or removed since 2013;
  - A320neo wording;
  - interaction with AP/FD TCAS or the optional "AUTO PULL UP" / AESS features on newer aircraft. Their existence is not researched here.

## 2. PF/PM roles, callouts, and FCTM technique on a protected (normal law) aircraft

### Takeaway
The Airbus technique for normal law is immediate full aft sidestick with TOGA. The protections hold AoA near its maximum (alpha prot/alpha max), so the aircraft cannot be stalled. Extended speedbrakes retract automatically, per a KLM study citing Airbus. Full backstick loses markedly less height than a 3 deg/s rotation. I found no public official text on PM callouts. Industry guidance has the PM confirm TOGA thrust/modes and monitor.

### Cited Findings
- [SECONDARY, citing Airbus] KLM's A330-200 vs B777-300 CFIT avoidance comparison:
  - Airbus recommends full back stick and TOGA thrust, and speedbrakes, if extended, retract automatically.
  - Control laws stabilise AoA at an optimum value or limit g, so the aircraft cannot be stalled through the normal protections.
  - Simulator/flight-test results:

    | Configuration | Height lost, full backstick | Height lost, 3 deg/s pull | Time below entry altitude, full backstick | Time below entry altitude, 3 deg/s pull |
    |---|---|---|---|---|
    | Approach | ~35 ft | ~75 ft | 5.3 s | 7.8 s |
    | Clean | ~40 ft | ~68 ft | 3.4 s | 5.7 s |

  - Pitch rate with full backstick was about 5.5-6 deg/s.
  - Full backstick needed no extra training and reduced workload. Holding a target pitch (17.5 deg) caused overshoots.
  - The study recommends A320/A330/A340 operators use the manufacturer's full-aft-stick procedure.

  — [KLM CFIT avoidance manoeuvre comparison A330-200 and B777-300](https://www.leonardo-in-flight.nl/PDF/KLM%20CFIT%20Avoidance%20maneuver%20comparison%20A330-200%20and%20B777-300.pdf)
- [SECONDARY] PPRuNe A320 discussion. Full backstick in normal law drives the aircraft toward alpha max (Valpha max), converting kinetic energy into height. One pilot reports over 10,000 fpm climb in a correctly flown A320 simulator EGPWS manoeuvre. — [PPRuNe: A320 full back stick](https://www.pprune.org/tech-log/433227-a320-full-back-stick.html?nojs=1)
- [SECONDARY] PPRuNe poster: outside normal law (Direct Law, protections lost), the FCOM requires respecting the stall warning rather than holding full backstick. This is forum paraphrase, not quoted text. — [PPRuNe thread](https://www.pprune.org/tech-log/544881-airbus-terrain-terrain-too-low-terrain.html)
- [SECONDARY, generic, non-Airbus] IATA/Honeywell pilot-response guidance:
  - Warning: aggressively set maximum thrust; the pilot not flying sets or ensures go-around thrust and modes.
  - Disconnect the AP. Pitch smoothly but aggressively toward the stall-warning/PLI limit.
  - Climb until the warning stops and safe flight is assured. Advise ATC as necessary.
  - Defer to the type AFM manoeuvre.

  — [IATA: Recommendations from guidance on EGPWS](https://www.iata.org/contentassets/06377898f60c46028a4dd38f13f979ad/recommendations_from_iata_guidance_on_egpws.pdf)
- [SECONDARY, generic] SKYbrary's generic pull-up sequence:
  - AP/AT off; thrust to takeoff; pitch near stick-shaker (~20 deg).
  - Leave the gear down and don't retract the flaps; retract speedbrakes.
  - Keep climbing until above MSA or clear of terrain.
  - Points to Airbus FOBN / ALAR Briefing Note 6.3 "Response to GPWS - Pull-up maneuver training", which I could not retrieve.

  — [SKYbrary "Response to a PULL UP warning" (mirror)](https://drupal.imibo.com/articles/response-pull-warning)
- [SECONDARY] FSF ALAR BN 5.2: in IMC or at night, respond immediately to any GPWS/TAWS warning; crews should be prepared and committed to an immediate response. — [FSF ALAR BN 5.2 Terrain](https://flightsafety.org/wp-content/uploads/2016/09/alar_bn5-2-terrain.pdf)
- [OFFICIAL-AIRBUS] The Safety First near-CFIT case highlights the "radio altimeter alive" callout at 2,500 ft AGL and keeping the RA in the scan. It is a standard SOP callout, not part of the EGPWS procedure. The case also shows how much height a slow or partial pull loses: 1/3 to full backstick and TOGA about 4.5 s after the pitch input, and the aircraft still struck power lines at about 5 ft RA. — [Airbus Safety First: Near CFIT](https://safetyfirst.airbus.com/app/themes/mh_newsdesk/documents/archives/near-cfit-event-during-non-precision-approach.pdf)

### Inferences
- PF: calls "PULL UP TOGA" (baseline SOP-90, not re-verified). Then AP off, full aft sidestick held, thrust levers TOGA, wings level (or turn if TERRAIN/OBSTACLE AHEAD and judged safest).
- PM: likely checks speedbrakes retracted and confirms TOGA/FMA, monitors and announces flight parameters (RA trend, V/S), and tells ATC once the aircraft is safe. These are reasonable roles drawn from the generic IATA guidance, not confirmed official Airbus PM wording.
- Speedbrake "CHECK RETRACTED" is a check item because the speedbrakes auto-retract with alpha prot/TOGA (KLM citing Airbus). The lever should still be stowed. The auto-retraction trigger logic (alpha prot, TOGA, flaps) is not confirmed from an official source here.
- Do not teach "pitch to 20 deg" or "pull to stick shaker" (Boeing/generic) for the A320 in normal law. Full backstick is the Airbus technique.

### Gaps
- No official FCTM OP-020 text was retrieved. Not confirmed:
  - the exact PM callout wording;
  - whether alpha floor activation is described (alpha floor would also command TOGA via A/THR; not verified for this scenario);
  - the official alternate/direct law note.
- I could not retrieve Airbus FOBN/ALAR BN 6.3 or "Getting to Grips with ALAR". The pdfcoffee mirror failed and the FSF/imibo page had only an abstract.

## 3. GPWS overhead panel, glareshield lights, TERR ON ND

### Takeaway
On the A320 overhead GPWS panel (FlyByWire sim docs, secondary):
- **SYS:** inhibits basic modes 1-5; has a FAULT light.
- **G/S MODE:** inhibits mode 5 glideslope alerts.
- **FLAP MODE:** inhibits mode 4 flap alerts.
- **LDG FLAP 3:** inhibits flap-mode alerts when landing in CONF 3.
- **TERR:** inhibits the terrain awareness display and TCF; modes 1-5 still work.

Only G/S MODE features in the procedure itself, for an intentional below-glideslope approach (NPA). I found no source for the glareshield GPWS/G/S light or the TERR ON ND pushbutton.

### Cited Findings
- [SECONDARY - simulator docs] FlyByWire A32NX:
  - **TERR:** inhibits TAD and TCF; basic modes 1-5 still work; ECAM "NAV GPWS TERR DET FAULT" shown.
  - **SYS:** inhibits basic modes 1-5; amber FAULT light plus ECAM caution for a mode 1-5 malfunction.
  - **G/S MODE:** inhibits mode 5.
  - **FLAP MODE:** inhibits mode 4 (flap).
  - **LDG FLAP 3:** inhibits flap mode in CONF 3; "FLAPS... 3" shows in the ECAM LDG memo; avoids nuisance warnings in a flaps-3 landing.

  — [FlyByWire A32NX GPWS panel](https://docs.flybywiresim.com/pilots-corner/a32nx/a32nx-briefing/flight-deck/ovhd/gpws/)
- [SECONDARY] The undated deck's GLIDE SLOPE item says to set the G/S mode off if flight below the glideslope is intentional. — [Brainscape deck](https://www.brainscape.com/flashcards/egpws-alerts-memory-items-15906687/packs/22057974)

### Inferences
- **Use in the procedure:**
  - G/S MODE pb OFF: only for a "GLIDE SLOPE" alert when below-glideslope flight is intentional (non-ILS approach).
  - LDG FLAP 3 pb: set before approach (normal procedures) when landing CONF 3. It is not a memory action.
  - SYS / FLAP MODE / TERR: normally used only per ECAM, MEL or specific procedures (e.g. TERR off for a nav-accuracy problem or an airport not in the database), not during the alert response.
- **Glareshield lights:** on many A320s, the captain and F/O glareshield panels have a red "PULL UP" / "GPWS" light. The G/S MODE annunciator is often there too, as an amber "G/S" pushbutton that can cancel/inhibit mode 5 below 1,000/2,000 ft RA. TERR ON ND pushbuttons are near the EFIS panels. These come from general type knowledge, not a source found in this session; treat them as unverified.

### Gaps
- No source retrieved for the glareshield GPWS/PULL UP light, the G/S light/pb, the TERR ON ND pb (location, colours, whether the display pops up automatically on an alert), or the official FCOM DSC-34 panel description.

## 4. Consistency with HiFly A330/340 deck

### Takeaway
The HiFly A330/340 deck (AP OFF, full back stick, TOGA, retract spoilers, wings level, "PULL UP TOGA") matches the A320 items. Airbus applies the same full-aft-stick/TOGA technique across the A320/A330/A340 FBW families.

### Cited Findings
- [SECONDARY, citing Airbus] The KLM study tested on the A330 and recommends the manufacturer's full-aft-stick procedure for A320/A330/A340 operators, with automatic speedbrake retraction. — [KLM comparison](https://www.leonardo-in-flight.nl/PDF/KLM%20CFIT%20Avoidance%20maneuver%20comparison%20A330-200%20and%20B777-300.pdf)
- [SECONDARY] The A320 deck items (AP OFF / full backstick / TOGA / speedbrakes retracted / wings level or adjust) match the HiFly items given in the brief. — [Brainscape deck](https://www.brainscape.com/flashcards/egpws-alerts-memory-items-15906687/packs/22057974)

### Inferences
- The only wording difference is "retract spoilers" (HiFly) vs "SPEED BRAKES ... CHECK RETRACTED" (A320). The action is equivalent. The A320 wording is a check because of auto-retraction.

### Gaps
- No official A330/A350 FCOM text was retrieved. A350 differences (e.g. optional auto pull-up / AESS features) were not researched.
