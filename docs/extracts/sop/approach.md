---
topic: sop/approach
sources:
  - doc: fcom
    section: PRO-NOR-SOP-18-A
    pages: 528-533
    revision: "11 DEC 13 (page footer; DU idents 29 MAY 13 to 03 DEC 13; For A/C 18-CMHE, applicable to ALL)"
  - doc: fcom
    section: PRO-NOR-SOP-18-B
    pages: 534-541
    revision: "11 DEC 13 (page footer; DU idents 29 MAY 13 and 24 JUN 13; one TDU 29 MAY 13; applicable to ALL)"
  - doc: fcom
    section: PRO-NOR-SOP-18-C
    pages: 542-561
    revision: "11 DEC 13 (page footer; DU idents 29 MAY 13 to 03 DEC 13; applicable to ALL)"
status: draft
---

How to read: the General part (SOP-18-A and 18-B) applies to every approach type; then one `##` per approach type in the printed order: ILS (LOC G/S guidance), FINAL APP, FINAL APP for RNAV(RNP), FPA guidance, circling, visual. The ILS, FINAL APP, RNAV(RNP) and FPA sections say their items are "in addition to previous SOP chapters", so the crew flies the General part plus the type section. Headings are the printed ones (`###`); under SOP-18-B the printed block headings (AT GREEN DOT SPEED, WHEN FLAPS ARE AT 2...) are `####`.

Actor column: item lines carry no actor (`-`). PF and PNF are printed only in explanation lines (FMA announcements, flight-parameter callouts and response, "PF orders PNF" for FD OFF and runway track); they are used where printed. PNF is printed here where other sections say PM. Row ids: G general, I ILS, F FINAL APP, R RNAV(RNP), P FPA, C circling, V visual, D pattern figure.

Which type applies to the EGSS runway 22 approaches (inferred, not printed): the p.528 note says "RNP APCH" = RNAV(GNSS) approaches and "RNP AR APCH" = RNAV(RNP) approaches. The plan lists the EGSS RNP Z with LNAV/VNAV and LNAV minima (RNP APCH), so FINAL APP is the section to follow and the RNAV(RNP) section (RNP AR) is not needed; the ILS uses LOC G/S. Where the FCOM and the company OM differ the OM governs; the OM is not available, so stabilization gates, callouts and minima policy are the FCOM's.

The "PATTERN (DECELERATED)" figure (p.540) has no text layer and was read from a page image (rows D1 to D10). Figures on p.557 (low visibility circling pattern) and p.560 (visual approach pattern) were not viewed. Inline icons (one private-use glyph in the text layer, meaning not stated) follow MLS, GLS and FLS and the item SLIDING TABLE.

## General

### Introduction (approach types)

Approach types covered (PRO-NOR-SOP-18-A p.528): ILS / MLS / GLS approaches; conventional approaches VOR, VOR-DME, NDB, NDB-DME; approaches based on a LOC signal without G/S: LOC ONLY, ILS G/S OUT, LOC B/C; RNAV approaches: RNAV(GNSS) with LNAV or LNAV/VNAV minimum, and RNAV(RNP) approaches for which Authorization is Required (AR), if the capability is installed. Note (p.528, ICAO PBN Manual names): "RNP APCH operations" corresponds to RNAV(GNSS) approaches; "RNP AR APCH operations" corresponds to RNAV(RNP) approaches.

### Cross-reference table (guidance modes per approach type)

Rebuilt from text positions (see Open questions).

| Approach type | LOC G/S | FINAL APP | LOC FPA | NAV FPA | TRK FPA | Ref |
|---|---|---|---|---|---|---|
| ILS / MLS / GLS | Refer to APPR using LOC G/S | N/A | N/A | N/A | N/A | PRO-NOR-SOP-18-A p.528 |
| LOC ONLY; ILS G/S OUT | N/A | N/A | Refer to APPR using FPA Guidance | N/A | N/A | PRO-NOR-SOP-18-A p.528 |
| LOC B/C | N/A | N/A | N/A | N/A | Refer to APPR using FPA Guidance | PRO-NOR-SOP-18-A p.528 |
| RNAV(GNSS) with LNAV/VNAV minima | N/A | Refer to APPR using FINAL APP | N/A | Not Authorized | Not Authorized | PRO-NOR-SOP-18-A p.528 |
| RNAV(GNSS) with LNAV minima | N/A | Refer to APPR using FINAL APP (1) | N/A | Refer to APPR using FPA Guidance | Not Authorized | PRO-NOR-SOP-18-A p.529 |
| RNAV(GNSS) with LPV minima | N/A | Not Authorized | N/A | Not Authorized | Not Authorized | PRO-NOR-SOP-18-A p.529 |
| VOR; VOR-DME; NDB; NDB-DME | N/A | Refer to APPR using FINAL APP (1) | N/A | Refer to APPR using FPA Guidance | Refer to APPR using FPA Guidance | PRO-NOR-SOP-18-A p.529 |
| RNAV(RNP) | N/A | Refer to APPR using FINAL APP for RNAV(RNP) | N/A | Not Authorized | Not Authorized | PRO-NOR-SOP-18-A p.529 |

(1) FINAL APP is the recommended guidance mode for this type of approach. For a visual approach and a circling approach see their own sections below (PRO-NOR-SOP-18-A p.529).

### Flying reference

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| G1 | - | FLYING REFERENCE | recommended: in vertical managed modes HDG-V/S reference with the FD crossbars; in vertical selected modes TRK-FPA reference with the FPD | approach | PRO-NOR-SOP-18-A p.529 |

### Stabilization criteria

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| G2 | - | STABILIZATION | be stabilized on the final descent path at VAPP in the landing configuration. Verify all of: correct lateral and vertical flight path; desired landing configuration; thrust stabilized, usually above idle, to hold the target approach speed along the final approach path; no excessive flight parameter deviation | before or at 1 000 ft above airfield elevation in instrument conditions, or 500 ft above airfield elevation in visual conditions, or as required by Operator policies/regulations | PRO-NOR-SOP-18-A p.529-530 |
| G3 | - | NOT STABILIZED | initiate a go around, unless the crew estimates only small corrections are needed to rectify minor deviations due, among others, to external perturbations | not stabilized at the height of G2 | PRO-NOR-SOP-18-A p.530 |
| G4 | - | TAILWIND (note) | decelerated approach is not permitted; stabilize the speed at around VREF + 5 kt in final | predicted tailwind at landing above 10 kt | PRO-NOR-SOP-18-A p.530 |

### Approach speed technique

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| G5 | - | DECELERATED APPROACH | standard flying technique for ILS / MLS / GLS and for approaches using FLS or FINAL APP guidance, with FD or AP/FD guidance | approach | PRO-NOR-SOP-18-A p.530 |
| G6 | - | EARLY STABILIZED APPROACH | may reduce speed to VAPP in landing configuration at the Final Descent Point (selected guidance, high glide path angle, low altitude intermediate approach). Enter VAPP as a speed constraint at the Final Descent Point to get a valid deceleration pseudo waypoint and a timely deceleration | at the Final Descent Point | PRO-NOR-SOP-18-A p.530 |

### Discontinued approach

At or above the altitude selected on the FCU the crew can either apply the GO AROUND procedure or the discontinued approach technique; below the FCU altitude the GO AROUND procedure must be applied (PRO-NOR-SOP-18-A p.531).

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| G7 | - | CANCEL APPROACH | Announce "CANCEL APPROACH" | if at or above the FCU altitude | PRO-NOR-SOP-18-A p.531 |
| G8 | - | APPR pb or LOC pb | press, to disarm any AP/FD approach mode (valid only for ILS / MLS / GLS / FLS or FINAL APP guidance) | | PRO-NOR-SOP-18-A p.531 |
| G9 | - | lateral mode | select as required (NAV or HDG mode) | | PRO-NOR-SOP-18-A p.531 |
| G10 | - | vertical mode | select as required (level off or adjust V/S) | | PRO-NOR-SOP-18-A p.531 |
| G11 | - | SPEED | select and adjust | | PRO-NOR-SOP-18-A p.531 |
| G12 | - | LAT REV | perform at the last waypoint and redefine the destination in the NEW DEST field | if the F-PLN has no destination anymore | PRO-NOR-SOP-18-A p.532 |

### Aircraft configuration management: INITIAL APPROACH

#### GENERAL

The initial approach procedure below is general guidance whatever the type of approach expected (PRO-NOR-SOP-18-B p.534).

#### INITIAL APPROACH

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| G13 | - | F-PLN SEQUENCING | ADJUST. NAV mode is available after a go-around only if the F-PLN is properly sequenced; the TO waypoint at the upper right of the ND should stay meaningful. NAV mode sequences automatically; HDG/TRK sequences automatically only close to the F-PLN route | initial approach | PRO-NOR-SOP-18-B p.534 |
| G14 | - | ENG MODE selector | AS RQRD: select IGN if the runway is covered with standing water, or heavy rain or severe turbulence is expected in the approach or go-around area | initial approach | PRO-NOR-SOP-18-B p.534 |
| G15 | - | APPROACH PHASE | CHECK/ACTIVATE. In NAV mode the APPR phase activates automatically when the aircraft overflies the DECEL pseudo waypoint. In HDG/TRK mode activate and confirm the APPROACH phase on the MCDU (PERF DES page) | approx. 15 nm from touchdown (HDG/TRK mode) | PRO-NOR-SOP-18-B p.534 |
| G16 | - | MANAGED SPEED | CHECK. If ATC requires a particular speed use selected speed; return to managed speed when the ATC speed constraint no longer applies | | PRO-NOR-SOP-18-B p.534 |
| G17 | - | POSITIONING | MONITOR: in NAV mode use VDEV on the PFD and PROG page; in HDG/TRK mode use the energy circle on the ND (required distance to land) | | PRO-NOR-SOP-18-B p.535 |
| G18 | - | SPEED BRAKES lever | AS RQRD. Speed brakes raise VLS: ensure an appropriate speed margin before extending them and before starting a turn with them extended (avoids Alpha-Floor protection). In clean configuration VLS with speed brakes fully extended may exceed green dot speed or VFE FLAP 1 | | PRO-NOR-SOP-18-B p.535 |

#### RADAR

The item is printed twice: the original DU (RADAR ... ADJUST AS APPROPRIATE) and a TDU (29 MAY 13) with the gain rule and notes; the TDU version is used.

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| G19 | - | RADAR | ADJUST AS APPROPRIATE: gain manually +4 with MULTISCAN selector on AUTO below FL 200. Weather good or insignificant: down tilt "under displaying ground echoes" (as printed) to check the radar. Ambiguous display: manual tilt, standard technique. Below FL 200 with low-level weather, low reflectivity or ahead of suspected active cells: switch to manual and tilt down until weather is detected or ground clutter appears on the upper display; manual gain may be raised (AUTO or manual) to show lower reflectivity, with possible ground clutter | below FL 200 for the gain rule | PRO-NOR-SOP-18-B p.535-536 |

#### NAVIGATION ACCURACY

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| G20 | - | NAV ACCURACY | MONITOR. With GPS PRIMARY available no monitoring is required. If GPS PRIMARY is lost or GPS not installed, check on the PROG page that the required navigation accuracy suits the phase of flight. If NAV ACCURACY is LOW at least one ND must be in ROSE LS/VOR depending on the approach | | PRO-NOR-SOP-18-B p.536 |

#### APPROACH CHECKLIST

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| G21 | - | APPROACH CHECKLIST | PERFORMED (checklist call; content in checklist/normal-checklist) | | PRO-NOR-SOP-18-B p.536 |

### Aircraft configuration management: INTERMEDIATE/FINAL APPROACH

#### GENERAL

The intermediate and final approach procedure below is general guidance whatever the type of approach expected (PRO-NOR-SOP-18-B p.536).

#### AT GREEN DOT SPEED

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| G22 | - | FLAPS 1 | ORDER | at green dot speed | PRO-NOR-SOP-18-B p.536 |
| G23 | - | FLAPS 1 lever | SELECT: more than 3 nm before the Final Descent Point; check deceleration toward "S" speed; for decelerated approaches the aircraft must reach or be established on the final descent with FLAPS 1 and "S" speed at or above 2 000 ft AGL. If it does not decelerate on the flight path or speed is well above "S" speed, extend the landing gear to slow down (speedbrakes possible, they raise VLS) | at green dot speed | PRO-NOR-SOP-18-B p.537 |
| G24 | - | TCAS Mode selector | TA or TA/RA. FAA recommends TA only: with known nearby traffic in visual contact; at airports or procedures the Operator identifies as prone to unwanted or inappropriate resolution advisories (closely spaced parallel runways, converging runway, low terrain along the final approach, etc.) | at green dot speed (block as printed) | PRO-NOR-SOP-18-B p.537 |

#### AT 2 000 FT AGL MINIMUM

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| G25 | - | FLAPS 2 | ORDER | at 2 000 ft AGL minimum | PRO-NOR-SOP-18-B p.537 |
| G26 | - | FLAPS 2 lever | SELECT: check deceleration toward "F" speed. For ILS / MLS / GLS and approaches using FLS, if the flight path is intercepted below 2 000 ft AGL select FLAPS 2 at one dot below the flight path. If speed is well above "F" speed on the flight path or the aircraft does not decelerate, extend the landing gear (speed brakes not recommended). With speed brakes out, flaps beyond FLAPS 1 may induce a slight roll and a small lateral control asymmetry may remain in calm conditions | at 2 000 ft AGL minimum | PRO-NOR-SOP-18-B p.537 |

#### WHEN FLAPS ARE AT 2

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| G27 | - | LDG GEAR DOWN | ORDER | when flaps are at 2 | PRO-NOR-SOP-18-B p.537 |
| G28 | - | LDG GEAR lever | SELECT DOWN | when flaps are at 2 | PRO-NOR-SOP-18-B p.537 |
| G29 | - | AUTO BRK | CONFIRM. If runway conditions changed from the approach briefing consider another braking mode | when flaps are at 2 | PRO-NOR-SOP-18-B p.538 |
| G30 | - | GROUND SPOILERS | ARM | when flaps are at 2 | PRO-NOR-SOP-18-B p.538 |
| G31 | - | EXTERIOR LIGHTS | SET: NOSE sw to TAXI and RWY TURN OFF sw to ON | when flaps are at 2 | PRO-NOR-SOP-18-B p.538 |

#### WHEN LANDING GEAR IS DOWN

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| G32 | - | FLAPS 3 | ORDER | when landing gear is down | PRO-NOR-SOP-18-B p.538 |
| G33 | - | FLAPS 3 lever | SELECT below VFE NEXT | when landing gear is down | PRO-NOR-SOP-18-B p.538 |
| G34 | - | ECAM WHEEL SD page | CHECK: the page appears below 800 ft or at gear extension. Check three green indications on the landing gear indicator panel; at least one green triangle on each strut of the WHEEL SD page shows downlocked; also rely on the green "LDG GEAR DN" LDG MEMO message | when landing gear is down | PRO-NOR-SOP-18-B p.538 |
| G35 | - | RESIDUAL BRAKING PROC | APPLY (brief pressure indications on BRAKES PRESS come from the alternate braking functional test after gear downlock) | if residual pressure is indicated on the triple indicator | PRO-NOR-SOP-18-B p.538 |
| G36 | - | FLAPS FULL | ORDER | when landing gear is down | PRO-NOR-SOP-18-B p.538 |
| G37 | - | FLAPS FULL lever | SELECT below VFE NEXT. Retract the speed brakes before selecting FLAPS FULL (they retract automatically, causing a pitch down). Check deceleration towards VAPP; check the correct TO waypoint on the ND | when landing gear is down | PRO-NOR-SOP-18-B p.538 |
| G38 | - | A/THR | CHECK IN SPEED MODE OR OFF | when landing gear is down | PRO-NOR-SOP-18-B p.538 |
| G39 | - | WING ANTI-ICE pb-sw | OFF; switch to ON only in severe icing conditions | when landing gear is down | PRO-NOR-SOP-18-B p.538 |
| G40 | - | SLIDING TABLE | STOW | when landing gear is down | PRO-NOR-SOP-18-B p.538 |
| G41 | - | LDG MEMO | CHECK NO BLUE LINE | when landing gear is down | PRO-NOR-SOP-18-B p.539 |
| G42 | - | CABIN REPORT | OBTAIN | when landing gear is down | PRO-NOR-SOP-18-B p.539 |
| G43 | - | CABIN CREW | ADVISE | when landing gear is down | PRO-NOR-SOP-18-B p.539 |
| G44 | - | LANDING CHECKLIST | COMPLETE (checklist call; content in checklist/normal-checklist) | when landing gear is down | PRO-NOR-SOP-18-B p.539 |
| G45 | - | FLIGHT PARAMETERS | MONITOR | when landing gear is down (same printed block) | PRO-NOR-SOP-18-B p.539 |
| G46 | PF | FMA | announces any FMA modification | while monitoring | PRO-NOR-SOP-18-B p.539 |
| G47 | PNF | flight parameters | calls out if: speed below target -5 kt or above target +10 kt; pitch below -2.5 ° or above +10 ° nose up; bank above 7 °; descent rate above 1 000 ft/min | while monitoring | PRO-NOR-SOP-18-B p.539 |
| G48 | PF | response to a PNF callout | acknowledge the callout; take immediate corrective action to bring the parameter back into stabilized conditions; assess whether stabilized conditions will be recovered early enough prior to landing, otherwise initiate a go-around | after a PNF exceedance callout | PRO-NOR-SOP-18-B p.539 |

### PATTERN (DECELERATED)

Read from the page image of p.540 (figure, no text layer). The figure assumes managed speed.

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| D1 | - | FLAPS 1 | select | at GREEN DOT SPEED | PRO-NOR-SOP-18-B p.540 (image) |
| D2 | - | final descent path interception | at or above 2000 ft; for ILS, MLS, GLS and FLS, interception below 2000 ft (drawn as a level segment joining the path) | | PRO-NOR-SOP-18-B p.540 (image) |
| D3 | - | S SPEED | reached after FLAPS 1 selection, before the FLAPS 2 point (drawn before the 2000 FT line) | after FLAPS 1 | PRO-NOR-SOP-18-B p.540 (image) |
| D4 | - | FLAPS 2 | select | at 2000 FT ABOVE GROUND; for ILS, MLS, GLS and FLS with interception below 2000 ft: ONE DOT BELOW THE GLIDE | PRO-NOR-SOP-18-B p.540 (image) |
| D5 | - | L/G | DOWN | WHEN FLAPS 2 | PRO-NOR-SOP-18-B p.540 (image) |
| D6 | - | FLAPS 3 * | select | WHEN L/G DOWN | PRO-NOR-SOP-18-B p.540 (image) |
| D7 | - | FLAPS FULL | CHECK BELOW VFE NEXT ** THEN FLAPS FULL | after FLAPS 3 | PRO-NOR-SOP-18-B p.540 (image) |
| D8 | - | VAPP STABLE; LDG CONFIG | stabilized at VAPP in landing configuration | 1000 FT AGL *** | PRO-NOR-SOP-18-B p.540 (image) |
| D9 | - | GO AROUND | SET GA THRUST; ROTATE TO SRS (15 ° IF NO SRS); RETRACT FLAPS ONE STEP; then at POSITIVE CLIMB L/G UP; BRAKES (WHEN REQUIRED) | go-around | PRO-NOR-SOP-18-B p.540 (image) |
| D10 | - | TOUCHDOWN | REVERSE; REV IDLE (later in the rollout) | touchdown | PRO-NOR-SOP-18-B p.540 (image) |

Figure notes (p.540): NOTE 1: this approach assumes managed speed; if not, select speed manually: S after FLAPS 1 selection, F after FLAPS 2 selection, VAPP after landing flap selection. NOTE 2: if earlier stabilization at VAPP is required, start deceleration at a higher altitude. *: flap changes are almost continuous given the extension time of the surfaces, but VFE NEXT on the PFD has to be considered in certain cases (aircraft heavy). **: to minimize flap wear extend flaps at VFE -15 kt when possible. ***: 1000 ft AGL minimum IMC, 500 ft AGL minimum VMC, or as restricted by airline policy/regulations.

## ILS (approach using LOC G/S guidance: ILS / MLS / GLS)

### GENERAL

Items in addition to the previous SOP chapters for ILS / MLS / GLS approaches (PRO-NOR-SOP-18-C p.542).

### INTERMEDIATE APPROACH

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| I1 | - | APPR pb on FCU | PRESS: arms the LOC and G/S modes. In NAV mode the aircraft may leave the F-PLN to capture the LOC. LOC and G/S capture engage no sooner than 3 s after arming. Arming well outside the normal G/S capture envelope can give a spurious G/S* (pitch up if below the beam, pitch down if above): disconnect the AP if engaged, disengage APPR and re-arm APPR within the normal capture zone | when cleared for approach and on the intercept trajectory for the final approach course | PRO-NOR-SOP-18-C p.542 |
| I2 | - | BOTH APs | ENGAGE (AP1 and AP2 when APPR mode is selected) | APPR selected | PRO-NOR-SOP-18-C p.542 |
| I3 | - | LOC CAPTURE | MONITOR | | PRO-NOR-SOP-18-C p.542 |
| I4 | - | G/S CAPTURE | MONITOR | | PRO-NOR-SOP-18-C p.542 |
| I5 | - | GO AROUND ALTITUDE | SET | | PRO-NOR-SOP-18-C p.543 |

### GLIDE INTERCEPTION FROM ABOVE

Apply only when established on the localizer; react without delay to meet the stabilization criteria. To get the best rate of descent when cleared by ATC and below the limiting speeds, lower the landing gear and select CONF 2 (PRO-NOR-SOP-18-C p.543).

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| I6 | - | APPR pb on FCU | PRESS | if above the glideslope | PRO-NOR-SOP-18-C p.543 |
| I7 | - | FCU ALTITUDE | SET ABOVE A/C ALTITUDE | if above the glideslope | PRO-NOR-SOP-18-C p.543 |
| I8 | - | V/S MODE | SELECT: V/S 1 500 ft/min initially; above 2 000 ft/min the speed increases towards VFE; at VFE the AP holds VFE and reduces V/S without MODE REVERSION | if above the glideslope | PRO-NOR-SOP-18-C p.543 |

### FINAL APPROACH

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| I9 | - | FLIGHT PARAMETERS | MONITOR: the PNF calls out if excessive deviation occurs: LOC ½ dot; GLIDE ½ dot (Refer to PRO-NOR-SOP-90 Flight Parameters in Approach) | final approach | PRO-NOR-SOP-18-C p.543 |

### AT ENTERED MINIMUM +100 FT

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| I10 | - | ONE HUNDRED ABOVE | MONITOR OR ANNOUNCE | at entered minimum +100 ft | PRO-NOR-SOP-18-C p.543 |

### AT ENTERED MINIMUM

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| I11 | - | MINIMUM | MONITOR OR ANNOUNCE. Below minimum the visual references must be the primary reference until landing | at entered minimum | PRO-NOR-SOP-18-C p.543 |
| I12 | - | CONTINUE | ANNOUNCE. Do not duck under the glide slope; keep a stabilized flight path down to the flare | if visual references are sufficient | PRO-NOR-SOP-18-C p.544 |
| I13 | - | GO AROUND | ANNOUNCE; initiate a go around | if visual references are not sufficient | PRO-NOR-SOP-18-C p.544 |

## FINAL APP (approach using FINAL APP guidance)

### GENERAL

For RNAV(GNSS) approaches with LNAV and LNAV/VNAV minima, and conventional VOR or NDB approaches using FINAL APP guidance; items in addition to the previous SOP chapters. For RNAV(RNP) see the next section (PRO-NOR-SOP-18-C p.544).

### AIRCRAFT EQUIPMENT

For RNAV(GNSS) approaches 1 FMS must be operative in GPS PRIMARY. Recommended: 1 MCDU, 1 FD, 1 PFD and 1 ND on the PF side, and both FCU channels (PRO-NOR-SOP-18-C p.544).

### DESCENT PREPARATION

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| F1 | - | WEATHER AND LANDING INFORMATION | OBTAIN. The FMS ignores low OAT effects on the vertical profile, so vertical managed guidance may not be used below a minimum OAT (on the approach chart or defined by the Operator) | descent preparation | PRO-NOR-SOP-18-C p.544 |
| F2 | - | F-PLN A page | CHECK. Acceptable differences MCDU versus chart: 0,1 degree on the final vertical path; 1 degree on the final lateral track; 3 degree on the final lateral track for conventional radio NAVAID approaches | descent preparation | PRO-NOR-SOP-18-C p.545 |
| F3 | - | PROG page | COMPLETE: insert the reference RWY threshold in the BRG/DIST field for position monitoring | descent preparation | PRO-NOR-SOP-18-C p.545 |
| F4 | - | GO AROUND STRATEGY | REVIEW (the briefing includes a review of the "Management of Degraded Navigation" chapter) | descent preparation | PRO-NOR-SOP-18-C p.545 |

### DESCENT

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| F5 | - | NAV ACCURACY | CHECK. If LOW use TRK FPA mode for the approach (see FPA guidance) | descent | PRO-NOR-SOP-18-C p.545 |
| F6 | - | GPS PRIMARY | CHECK: must be available on at least 1 FMS | for RNAV(GNSS) approach | PRO-NOR-SOP-18-C p.545 |
| F7 | - | BARO REF | SET. Vertical guidance needs a precise baro setting; maximum acceptable discrepancy between altimeters 100 ft | descent | PRO-NOR-SOP-18-C p.545 |

### INTERMEDIATE/FINAL APPROACH

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| F8 | - | POSITION | MONITOR: check that ATC clearances let the aircraft fly through the capture area of the vertical profile; after radar vectoring consider a DIR TO RDL IN to sequence the F-PLN | intermediate/final approach | PRO-NOR-SOP-18-C p.545 |
| F9 | - | APPR pb on FCU | PRESS | | PRO-NOR-SOP-18-C p.545 |
| F10 | - | APP NAV | CHECK ARMED or ENGAGED | | PRO-NOR-SOP-18-C p.545 |
| F11 | - | FINAL | CHECK ARMED: V/DEV scale displayed on the PFD; at the Final Descent Point a blue arrow on the ND indicates FINAL APP engagement conditions are met | | PRO-NOR-SOP-18-C p.546 |
| F12 | - | FINAL APP | CHECK ENGAGED | at the Final Descent Point | PRO-NOR-SOP-18-C p.546 |
| F13 | - | GO AROUND ALTITUDE | SET | | PRO-NOR-SOP-18-C p.546 |
| F14 | - | FLIGHT PARAMETERS | MONITOR: XTK error on the ND; V/DEV on the PFD; crosscheck distances versus altitudes published on the charts; on a conventional radio NAVAID procedure monitor lateral and vertical guidance with raw data. The PNF calls out if excessive deviation occurs: XTK > 0.1 nm; V/DEV > ½ dot (one dot = 100 ft, ½ dot = 50 ft). Refer to PRO-NOR-SOP-90 Flight Parameters in Approach | | PRO-NOR-SOP-18-C p.546 |

### AT ENTERED MINIMUM +100 FT

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| F15 | - | ONE HUNDRED ABOVE | MONITOR OR ANNOUNCE | at entered minimum +100 ft | PRO-NOR-SOP-18-C p.546 |

### AT ENTERED MINIMUM

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| F16 | - | MINIMUM | MONITOR OR ANNOUNCE. Below minimum the visual references must be the primary reference until landing | at entered minimum | PRO-NOR-SOP-18-C p.546 |
| F17 | - | CONTINUE | ANNOUNCE | if visual references are sufficient | PRO-NOR-SOP-18-C p.546 |
| F18 | - | AP | OFF. The AP disengages automatically at the MAP. At minimum -50 ft with the AP still engaged, the message DISCONNECT AP FOR LDG pulses on the FMA (automatic landing not available) | if visual references are sufficient | PRO-NOR-SOP-18-C p.546 |
| F19 | PF | FD | OFF: the PF orders the PNF to set FDs OFF | if visual references are sufficient | PRO-NOR-SOP-18-C p.547 |
| F20 | - | TRK FPA | SELECT | if visual references are sufficient | PRO-NOR-SOP-18-C p.547 |
| F21 | PF | RUNWAY TRACK | CHECK/SET: if needed the PF orders the PNF to set the runway track | if visual references are sufficient | PRO-NOR-SOP-18-C p.547 |
| F22 | - | GO AROUND | ANNOUNCE; initiate a go around | if visual references are not sufficient | PRO-NOR-SOP-18-C p.547 |

### MANAGEMENT OF DEGRADED NAVIGATION

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| F23 | - | raw data fallback | be prepared to continue with the appropriate raw data by reverting to NAV FPA if vertical guidance is not satisfactory, TRK FPA if lateral and vertical guidance are not satisfactory | VOR and NDB approaches | PRO-NOR-SOP-18-C p.547 |
| F24 | - | remaining AP/FD | use the appropriate remaining AP/FD | RNAV(GNSS) with LNAV or LNAV/VNAV minima: GPS PRIMARY LOST on one ND; NAV ACCUR DOWNGRAD on one FMGS | PRO-NOR-SOP-18-C p.547 |
| F25 | - | approach | discontinue if external visual references are not sufficient to proceed visually | RNAV(GNSS) with LNAV or LNAV/VNAV minima: GPS PRIMARY LOST on both NDs; XTK > 0.3 nm; NAV FM/GPS POS DISAGREE on ECAM; NAV ACCUR DOWNGRAD on both FMGS | PRO-NOR-SOP-18-C p.547 |
| F26 | - | approach | discontinue | RNAV(GNSS) with LNAV/VNAV minima: deviation of 75 ft below the vertical path (V/DEV > ¾ dot) | PRO-NOR-SOP-18-C p.547 |

## FINAL APP for RNAV(RNP) (RNP AR)

### GENERAL

Items in addition to the previous SOP chapters for RNAV(RNP) approaches. The procedures are generic guidelines that the airline may tailor for specific airfields according to its OPS approval (PRO-NOR-SOP-18-C p.548).

### AIRCRAFT EQUIPMENT

Refer to PRO-SPO-51 RNP AR OPERATIONS (PRO-NOR-SOP-18-C p.548).

### FLIGHT PREPARATION

Use a prediction tool to check GPS PRIMARY availability for the estimated time of operation (ensures the RNP criteria are met; take the terrain environment into account) (PRO-NOR-SOP-18-C p.548).

### DESCENT PREPARATION

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| R1 | - | WEATHER AND LANDING INFORMATION | OBTAIN: verify temperature within limits (vertical managed guidance not below the minimum OAT on the chart or defined by the Operator); verify wind within limits; use of QNH from a remote station is prohibited | descent preparation | PRO-NOR-SOP-18-C p.548 |
| R2 | - | NAVAID | DESELECT: all NAVAIDS on DATA/POSITION MONITOR/SEL NAVAIDS | descent preparation | PRO-NOR-SOP-18-C p.548 |
| R3 | - | PROG page | COMPLETE: insert the reference waypoint or RWY threshold in the BRG/DIST field; check/insert the RNP value in the 6L field | descent preparation | PRO-NOR-SOP-18-C p.548 |
| R4 | - | GO AROUND STRATEGY | REVIEW (briefing includes a review of the "Management of Degraded Navigation" chapter) | descent preparation | PRO-NOR-SOP-18-C p.549 |

### DESCENT

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| R5 | - | GPS PRIMARY ON BOTH FMS | CHECK: GPS PRIMARY must be available on both FMS (not displayed on the NDs) | descent | PRO-NOR-SOP-18-C p.549 |
| R6 | - | GPS 1+2 | CHECK both in NAV on the GPS MONITOR page. Both GPS and both FMS must be available before the IAF; if one FMS is inoperative or one GPS is not in NAV before the IAF, RNAV(RNP) is not allowed | before the IAF | PRO-NOR-SOP-18-C p.549 |
| R7 | - | TERR on ND | AS RQRD | descent | PRO-NOR-SOP-18-C p.549 |

### INITIAL / INTERMEDIATE / FINAL APPROACH

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| R8 | - | BARO REF | SET. Maximum acceptable discrepancy between altimeters 75 ft | | PRO-NOR-SOP-18-C p.549 |
| R9 | - | FD or AP/FD | USE FOR APPROACH (provides the required navigation accuracy; Refer to LIM-22-10 Use of NAV and Final APP Modes for Approach). For operations with RNP < 0.3 nm one AP must be engaged | | PRO-NOR-SOP-18-C p.549 |
| R10 | - | L/DEV | CHECK DISPLAYED: L/DEV scale on the PFD | | PRO-NOR-SOP-18-C p.549 |
| R11 | - | APPR pb on FCU | PRESS | prior to the Vertical Interception Point (VIP) and on the vertical flight plan | PRO-NOR-SOP-18-C p.549 |
| R12 | - | APP NAV | CHECK ARMED or ENGAGED | | PRO-NOR-SOP-18-C p.549 |
| R13 | - | FINAL | CHECK ARMED: V/DEV scale displayed on the PFD; at the VIP a blue arrow on the ND indicates FINAL APP engagement conditions are met | | PRO-NOR-SOP-18-C p.550 |
| R14 | - | FINAL APP | CHECK ENGAGED | at VIP | PRO-NOR-SOP-18-C p.550 |
| R15 | - | GO AROUND ALTITUDE | SET | | PRO-NOR-SOP-18-C p.550 |
| R16 | - | FLIGHT PARAMETERS | MONITOR: L/DEV and V/DEV on the PFD; XTK on the ND; crosscheck distances versus altitudes on the charts. The PNF calls out if: L/DEV reaches 1 dot or XTK reaches ½ RNP (whichever first); V/DEV reaches ½ dot (50 ft). Refer to PRO-NOR-SOP 90 Flight Parameters in Approach | | PRO-NOR-SOP-18-C p.550 |
| R17 | - | GO AROUND | must be initiated if excessive deviation occurs: L/DEV reaches 2 dots or XTK reaches 1 RNP; V/DEV reaches ¾ dot (75 ft) | if excessive deviation occurs | PRO-NOR-SOP-18-C p.550 |

### AT ENTERED MINIMUM +100 FT

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| R18 | - | ONE HUNDRED ABOVE | MONITOR OR ANNOUNCE | at entered minimum +100 ft | PRO-NOR-SOP-18-C p.550 |

### AT ENTERED MINIMUM

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| R19 | - | MINIMUM | MONITOR or ANNOUNCE. Below minimum the visual references must be the primary reference until landing | at entered minimum | PRO-NOR-SOP-18-C p.550 |
| R20 | - | CONTINUE | ANNOUNCE | if visual references are sufficient | PRO-NOR-SOP-18-C p.550 |
| R21 | - | AP | OFF. The AP disengages automatically at the MAP. At minimum -50 ft with the AP still engaged, DISCONNECT AP FOR LDG pulses on the FMA | if visual references are sufficient | PRO-NOR-SOP-18-C p.550 |
| R22 | PF | FD | OFF: the PF orders the PNF to set FDs OFF | if visual references are sufficient | PRO-NOR-SOP-18-C p.551 |
| R23 | - | TRK FPA | SELECT | if visual references are sufficient | PRO-NOR-SOP-18-C p.551 |
| R24 | PF | RUNWAY TRACK | CHECK/SET: if needed the PF orders the PNF to set the runway track | if visual references are sufficient | PRO-NOR-SOP-18-C p.551 |
| R25 | - | GO AROUND | ANNOUNCE; initiate a go around | if visual references are not sufficient | PRO-NOR-SOP-18-C p.551 |

### MANAGEMENT OF DEGRADED NAVIGATION

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| R26 | - | approach | may be continued | single failure of: GPS (MMR); FMGS; EFIS DU; MCDU; AP | PRO-NOR-SOP-18-C p.551 |
| R27 | - | approach | discontinue | FINAL APP does not engage; GPS PRIMARY LOST on both NDs; Dual NAV ACCUR DOWNGRAD; FM/GPS POSITION DISAGREE; FMS1/FMS2 POS DIFF; dual loss of FMGC or dual loss of FINAL APP mode; dual AP failure if RNP < 0.3 nm; loss of GPWS TERRAIN if obstacles or TERRAIN inconsistencies; NAV ALT DISCREPANCY | PRO-NOR-SOP-18-C p.551 |

## FPA guidance (approach using FPA guidance)

### GENERAL

For RNAV(GNSS) approaches with mixed NAV FPA guidance (LNAV minima only); conventional VOR and NDB approaches with selected TRK FPA or mixed NAV FPA guidance; ILS G/S OUT, LOC ONLY and back course localizer approaches. Items in addition to the previous SOP chapters. The approach is flown in TRK FPA when it is not stored in the database or NAV accuracy is LOW (PRO-NOR-SOP-18-C p.552).

### AIRCRAFT EQUIPMENT

For RNAV(GNSS) approaches 1 FMS must be operative in GPS PRIMARY. Recommended: 1 MCDU, 1 FD, 1 PFD and 1 ND on the PF side, and both FCU channels (PRO-NOR-SOP-18-C p.552).

### DESCENT PREPARATION

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| P1 | - | F-PLN A page | CHECK. For approaches using NAV FPA: 1 degree difference between MCDU and charted final lateral track is acceptable; 3 degree for conventional radio NAVAID approaches. In all other cases use TRK FPA mode for the approach | descent preparation | PRO-NOR-SOP-18-C p.552 |
| P2 | - | PROG page | COMPLETE: insert the reference RWY threshold in the BRG/DIST field | descent preparation | PRO-NOR-SOP-18-C p.552 |
| P3 | - | GO AROUND STRATEGY | REVIEW (briefing includes a review of the "Management of Degraded Navigation" chapter) | descent preparation | PRO-NOR-SOP-18-C p.552 |

### DESCENT

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| P4 | - | NAV ACCURACY | CHECK. If LOW use TRK FPA mode for the approach | descent | PRO-NOR-SOP-18-C p.553 |
| P5 | - | GPS PRIMARY | CHECK: must be available on at least 1 FMS | for RNAV(GNSS) approach | PRO-NOR-SOP-18-C p.553 |

### INTERMEDIATE/FINAL APPROACH

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| P6 | - | LATERAL GUIDANCE MODE | SET FOR APPROACH: arm NAV or LOC mode as appropriate | intermediate/final approach | PRO-NOR-SOP-18-C p.553 |
| P7 | - | LOC pb-sw | PRESS (in NAV mode the aircraft may leave the F-PLN to capture the LOC) | LOC ONLY and ILS G/S OUT, when cleared for approach and on the intercept trajectory for the final approach course | PRO-NOR-SOP-18-C p.553 |
| P8 | - | LOC | CHECK ARMED. CAUTION: Do not press the APPR pb | LOC ONLY and ILS G/S OUT | PRO-NOR-SOP-18-C p.553 |
| P9 | - | TRK FPA MODE | USE FOR APPROACH (Refer to PRO-NOR-SRP-01-70 Back-Course Localizer Approach - Procedure) | back course localizer approaches | PRO-NOR-SOP-18-C p.553 |
| P10 | - | LATERAL PATH | INTERCEPT: monitor NAV or LOC engagement as appropriate | | PRO-NOR-SOP-18-C p.553 |
| P11 | - | TRK FPA pb (Bird) | SELECT | | PRO-NOR-SOP-18-C p.553 |
| P12 | - | FPA FOR FINAL APPROACH | SET | | PRO-NOR-SOP-18-C p.553 |
| P13 | - | FPA pb-sw | PULL | at 0.3 nm from the Final Descent Point | PRO-NOR-SOP-18-C p.553 |
| P14 | - | FPA MODE | CHECK ENGAGED: NAV FPA, TRK FPA or LOC FPA | | PRO-NOR-SOP-18-C p.553 |
| P15 | - | POSITION/FLIGHT PATH | CHECK/ADJUST | | PRO-NOR-SOP-18-C p.553 |
| P16 | - | GO AROUND ALTITUDE | SET (when below the go around altitude, to avoid an unexpected altitude capture) | | PRO-NOR-SOP-18-C p.554 |
| P17 | - | FLIGHT PARAMETERS | MONITOR: crosscheck distances versus altitudes on the charts; on a conventional radio NAVAID procedure use raw data for lateral and vertical guidance; with NAV FPA monitor XTK on the ND. The PNF calls out if excessive lateral deviation occurs: NAV mode XTK > 0.1 nm; LOC mode LOC ½ dot; TRK mode VOR ½ dot or 2.5 °, NDB 5 ° (Refer to PRO-NOR-SOP-90 Flight Parameters in Approach) | | PRO-NOR-SOP-18-C p.554 |

### AT ENTERED MINIMUM +100 FT

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| P18 | - | ONE HUNDRED ABOVE | MONITOR OR ANNOUNCE | at entered minimum +100 ft | PRO-NOR-SOP-18-C p.554 |

### AT ENTERED MINIMUM

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| P19 | - | MINIMUM | MONITOR OR ANNOUNCE. Below minimum the visual references must be the primary references until landing | at entered minimum | PRO-NOR-SOP-18-C p.554 |
| P20 | - | CONTINUE | ANNOUNCE | if visual references are sufficient | PRO-NOR-SOP-18-C p.554 |
| P21 | - | AP | OFF. At minimum -50 ft with the AP still engaged, DISCONNECT AP FOR LDG pulses on the FMA | if visual references are sufficient | PRO-NOR-SOP-18-C p.554 |
| P22 | PF | FD | OFF: the PF orders the PNF to set both FDs OFF | if visual references are sufficient | PRO-NOR-SOP-18-C p.554 |
| P23 | PF | RUNWAY TRACK | CHECK/SET: if needed the PF orders the PNF to set the runway track | if visual references are sufficient | PRO-NOR-SOP-18-C p.554 |
| P24 | - | GO AROUND | ANNOUNCE; initiate a go around | if visual references are not sufficient | PRO-NOR-SOP-18-C p.555 |

### MANAGEMENT OF DEGRADED NAVIGATION

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| P25 | - | raw data fallback | be prepared to continue with the appropriate raw data by reverting to TRK FPA | VOR and NDB approaches in NAV FPA, lateral guidance not satisfactory | PRO-NOR-SOP-18-C p.555 |
| P26 | - | remaining AP/FD | use the appropriate remaining AP/FD | RNAV(GNSS) with LNAV minima: GPS PRIMARY LOST on one ND; NAV ACCUR DOWNGRAD on one FMGS | PRO-NOR-SOP-18-C p.555 |
| P27 | - | approach | discontinue if external visual references are not sufficient to proceed visually | RNAV(GNSS) with LNAV minima: GPS PRIMARY LOST on both NDs; XTK > 0.3 nm; NAV FM/GPS POS DISAGREE on ECAM; NAV ACCUR DOWNGRAD on both FMGS | PRO-NOR-SOP-18-C p.555 |

## Circling approach

### GENERAL

The circling approach is the visual phase of an instrument approach that positions the aircraft for landing on a runway not suitably located for a straight-in approach. CAUTION: the crew must fly within the circling area, keeping the required visual references at all times (PRO-NOR-SOP-18-C p.555).

### APPROACH PREPARATION

Additional FMS programming items for a circling approach (PRO-NOR-SOP-18-C p.556).

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| C1 | - | F-PLN | introduce the instrument approach procedure, including its missed approach procedure | approach preparation | PRO-NOR-SOP-18-C p.556 |
| C2 | - | SEC F-PLN | insert the landing runway: copy the active F-PLN, then revise the landing runway | approach preparation | PRO-NOR-SOP-18-C p.556 |

### INSTRUMENT APPROACH

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| C3 | - | INSTRUMENT APPROACH | fly a stabilized approach at "F" speed, configuration 3 and landing gear down | instrument approach | PRO-NOR-SOP-18-C p.556 |

### CIRCLING APPROACH

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| C4 | - | level off | perform | at the circling MDA(H) at the latest | PRO-NOR-SOP-18-C p.556 |
| C5 | - | go around | initiate | at MAP, if the crew finds no visual reference | PRO-NOR-SOP-18-C p.556 |
| C6 | - | TRK FPA | select | when the required conditions for circling are satisfied | PRO-NOR-SOP-18-C p.556 |
| C7 | - | downwind leg | proceed to the downwind leg | when the required conditions for circling are satisfied | PRO-NOR-SOP-18-C p.556 |
| C8 | - | SEC F-PLN | activate | at any time in the downwind leg | PRO-NOR-SOP-18-C p.556 |
| C9 | - | AP and FDs | disconnect the AP and remove the FDs | at the latest before starting the descent toward the runway | PRO-NOR-SOP-18-C p.556 |
| C10 | - | landing configuration | set when appropriate, ensuring early stabilization in final | circling | PRO-NOR-SOP-18-C p.556 |
| C11 | - | go around | initiate, following the missed approach of the initial instrument approach (unless otherwise specified) | if the required visual references are lost at any time during circling | PRO-NOR-SOP-18-C p.556 |

### LOW VISIBILITY CIRCLING APPROACH PATTERN

Drawing only (PRO-NOR-SOP-18-C p.557); not viewed.

## Visual approach

### GENERAL

Nominal 3 ° glideslope using visual references; stabilized by 500 ft AGL on the correct path in landing configuration at VAPP. Method: AP not used; both FDs OFF; FPV use recommended; A/THR use recommended with managed speed. Beware optical illusions due to hindered night vision. Forecast tailwind at landing above 10 kt: decelerated approach not allowed, stabilize speed around VREF + 5 kt in final (PRO-NOR-SOP-18-C p.558).

### INITIAL/INTERMEDIATE APPROACH

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| V1 | - | MCDU flight plan | should include the landing runway selection; the downwind leg may also be part of it (position cue on the ND). Visual references must still be used | initial/intermediate approach | PRO-NOR-SOP-18-C p.558 |
| V2 | - | APPR | manually ACTIVATE | at the beginning of the downwind leg | PRO-NOR-SOP-18-C p.558 |
| V3 | - | FDs | select OFF | at the beginning of the downwind leg | PRO-NOR-SOP-18-C p.558 |
| V4 | - | TRK FPA | select, to have the FPV displayed | at the beginning of the downwind leg | PRO-NOR-SOP-18-C p.558 |
| V5 | - | A/THR | check active | at the beginning of the downwind leg | PRO-NOR-SOP-18-C p.558 |
| V6 | - | downwind leg | extend to 3 s/100 ft (± 1 s/1 kt of headwind / tailwind) | downwind | PRO-NOR-SOP-18-C p.558 |
| V7 | - | base turn | turn with a maximum of 30 ° of bank; descend with approximate FPA, in FLAPS 2, at F speed | base leg | PRO-NOR-SOP-18-C p.558 |

### FINAL APPROACH

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| V8 | - | thrust | use the speed trend arrow and FPV for timely thrust settings (manual thrust) and path corrections. Avoid descending through the correct path with idle thrust (late recognition may cause considerable speed decay and altitude loss) | final approach | PRO-NOR-SOP-18-C p.558 |
| V9 | - | stabilization | ensure the aircraft is stabilized on the final descent path at VAPP (or ground speed mini) in landing configuration with thrust stabilized (usually above idle). If not stabilized, go around unless only small corrections are needed for minor deviations (external perturbations) | at 500 ft above airfield elevation, or as restricted by Operator policies/regulations | PRO-NOR-SOP-18-C p.559 |
| V10 | - | final approach | avoid any tendency to "duck under" in the late stages; avoid destabilizing the approach in the last 100 ft | final approach | PRO-NOR-SOP-18-C p.559 |

### VISUAL APPROACH (1 OR 2 ENGINES) PATTERN

Drawing only (PRO-NOR-SOP-18-C p.560); not viewed.

## Callouts

Standard wording of the PNF flight-parameter callouts is in PRO-NOR-SOP-90 (extracted separately).

| Trigger | Who | Callout | Reply | Ref |
|---|---|---|---|---|
| discontinuing an approach at or above the FCU altitude | - | "CANCEL APPROACH" (announce) | | PRO-NOR-SOP-18-A p.531 |
| any FMA modification (final approach) | PF | announces it (wording not printed) | | PRO-NOR-SOP-18-B p.539 |
| speed below target -5 kt or above target +10 kt; pitch below -2.5 ° or above +10 ° nose up; bank above 7 °; descent rate above 1 000 ft/min | PNF | calls out (wording not printed) | PF acknowledges, corrects, assesses recovery, else go-around | PRO-NOR-SOP-18-B p.539 |
| ILS: LOC or GLIDE deviation of ½ dot | PNF | calls out | | PRO-NOR-SOP-18-C p.543 |
| FINAL APP: XTK > 0.1 nm; V/DEV > ½ dot | PNF | calls out | | PRO-NOR-SOP-18-C p.546 |
| RNAV(RNP): L/DEV 1 dot or XTK ½ RNP (first reached); V/DEV ½ dot | PNF | calls out | go-around at L/DEV 2 dots, XTK 1 RNP or V/DEV ¾ dot | PRO-NOR-SOP-18-C p.550 |
| FPA: NAV XTK > 0.1 nm; LOC ½ dot; TRK VOR ½ dot or 2.5 °; TRK NDB 5 ° | PNF | calls out | | PRO-NOR-SOP-18-C p.554 |
| entered minimum +100 ft (all approach types) | - | "ONE HUNDRED ABOVE" (MONITOR OR ANNOUNCE) | | PRO-NOR-SOP-18-C p.543, 546, 550, 554 |
| entered minimum (all approach types) | - | "MINIMUM" (MONITOR OR ANNOUNCE) | | PRO-NOR-SOP-18-C p.543, 546, 550, 554 |
| at minimum, visual references sufficient | - | "CONTINUE" (ANNOUNCE) | | PRO-NOR-SOP-18-C p.544, 546, 550, 554 |
| at minimum, visual references not sufficient | - | "GO AROUND" (ANNOUNCE) | | PRO-NOR-SOP-18-C p.544, 547, 551, 555 |
| at green dot / 2 000 ft AGL / flaps at 2 / landing gear down | - | FLAPS 1, FLAPS 2, LDG GEAR DOWN, FLAPS 3, FLAPS FULL (ORDER; wording not printed) | SELECT (lever) | PRO-NOR-SOP-18-B p.536-538 |

## Limits and criteria

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Stabilization height | 1 000 ft above airfield elevation (instrument conditions); 500 ft (visual conditions); or as required by Operator policies/regulations | all approaches | PRO-NOR-SOP-18-A p.529-530 |
| Tailwind | predicted above 10 kt at landing: no decelerated approach, speed around VREF + 5 kt in final | all approaches | PRO-NOR-SOP-18-A p.530 |
| APPROACH phase activation | approx. 15 nm from touchdown (HDG/TRK mode) | initial approach | PRO-NOR-SOP-18-B p.534 |
| FLAPS 1 | selected more than 3 nm before the Final Descent Point | intermediate approach | PRO-NOR-SOP-18-B p.537 |
| Final descent in FLAPS 1 and S speed | at or above 2 000 ft AGL | decelerated approach | PRO-NOR-SOP-18-B p.537 |
| FLAPS 2 | at 2 000 ft AGL minimum; one dot below the flight path if the ILS/MLS/GLS/FLS path is intercepted below 2 000 ft AGL | intermediate/final approach | PRO-NOR-SOP-18-B p.537 |
| FLAPS 3, FLAPS FULL | select below VFE NEXT (extend at VFE -15 kt when possible, to limit flap wear) | final approach | PRO-NOR-SOP-18-B p.538, 540 |
| WHEEL SD page | appears below 800 ft or at landing gear extension | final approach | PRO-NOR-SOP-18-B p.538 |
| PNF callout thresholds | speed target -5 kt / +10 kt; pitch -2.5 ° / +10 ° nose up; bank 7 °; descent rate 1 000 ft/min | final approach | PRO-NOR-SOP-18-B p.539 |
| ILS normal G/S capture envelope | within 10 nm, ±8 ° of the centerline, 0.3 θ to 1.75 θ (θ = nominal glide path angle) | LOC G/S approach | PRO-NOR-SOP-18-C p.542 |
| LOC / G/S capture delay | no sooner than 3 s after being armed | LOC G/S approach | PRO-NOR-SOP-18-C p.542 |
| FMA approach capability | CAT 1 above 5 000 ft AGL; correct capability below 5 000 ft AGL | LOC G/S approach | PRO-NOR-SOP-18-C p.542 |
| Glide interception from above | gear down, CONF 2, V/S 1 500 ft/min initially (above 2 000 ft/min speed rises towards VFE) | established on the localizer, above the glideslope | PRO-NOR-SOP-18-C p.543 |
| Glide slope geometry | at 50 ft, one dot below the glide slope is 7 ft below it | ILS minimum | PRO-NOR-SOP-18-C p.544 |
| F-PLN A page tolerance | 0,1 degree final vertical path; 1 degree final lateral track; 3 degree final lateral track for conventional radio NAVAID approaches | FINAL APP; FPA with NAV FPA (1 and 3 degree only) | PRO-NOR-SOP-18-C p.545, 552 |
| Altimeter discrepancy | max 100 ft (FINAL APP); max 75 ft (RNAV(RNP)) | BARO REF | PRO-NOR-SOP-18-C p.545, 549 |
| V/DEV scale | one dot = 100 ft; ½ dot = 50 ft; ¾ dot = 75 ft | FINAL APP, RNAV(RNP) | PRO-NOR-SOP-18-C p.546, 550 |
| XTK discontinue | > 0.3 nm (if external visual references are not sufficient) | RNAV(GNSS) LNAV, LNAV/VNAV; FPA with LNAV minima | PRO-NOR-SOP-18-C p.547, 555 |
| V/DEV discontinue | 75 ft below the vertical path (V/DEV > ¾ dot) | RNAV(GNSS) LNAV/VNAV minima | PRO-NOR-SOP-18-C p.547 |
| One AP engaged | required | RNP < 0.3 nm (RNAV(RNP)) | PRO-NOR-SOP-18-C p.549 |
| Go-around triggers | L/DEV 2 dots or XTK 1 RNP; V/DEV ¾ dot (75 ft) | RNAV(RNP) final approach | PRO-NOR-SOP-18-C p.550 |
| FPA pb-sw PULL | at 0.3 nm from the Final Descent Point | FPA guidance | PRO-NOR-SOP-18-C p.553 |
| DISCONNECT AP FOR LDG | pulses on the FMA at minimum -50 ft with the AP still engaged | FINAL APP, RNAV(RNP), FPA | PRO-NOR-SOP-18-C p.546, 550, 554 |
| Circling configuration | stabilized at "F" speed, configuration 3, landing gear down; level off at the circling MDA(H) at the latest | circling | PRO-NOR-SOP-18-C p.556 |
| Visual approach | nominal 3 ° glideslope; stabilized by 500 ft AGL at VAPP; downwind 3 s/100 ft (± 1 s/1 kt wind); base turn max 30 ° bank, FLAPS 2, F speed | visual approach | PRO-NOR-SOP-18-C p.558 |

## System behaviour

- WHEN the aircraft overflies the DECEL pseudo waypoint in NAV mode THEN the APPR phase activates automatically. (PRO-NOR-SOP-18-B p.534)
- WHEN speed brakes are extended THEN VLS increases; with speed brakes fully extended in clean configuration VLS may exceed green dot speed or VFE FLAP 1. (PRO-NOR-SOP-18-B p.535)
- WHEN FLAPS FULL is selected with the speed brakes extended THEN they retract automatically and cause a pitch down. (PRO-NOR-SOP-18-B p.538)
- WHEN the APPR pb is pressed (LOC G/S approach) THEN LOC and G/S modes are armed; in NAV mode the aircraft may leave the F-PLN to capture the LOC. (PRO-NOR-SOP-18-C p.542)
- WHEN the approach is armed well outside the normal G/S capture envelope THEN a spurious G/S* can order a pitch up (below the beam) or a pitch down (above the beam). (PRO-NOR-SOP-18-C p.542)
- WHEN V/S exceeds 2 000 ft/min in a glide interception from above THEN speed increases towards VFE; WHEN VFE is reached THEN the AP holds VFE and reduces V/S without mode reversion. (PRO-NOR-SOP-18-C p.543)
- WHEN FINAL APP engagement conditions are met at the Final Descent Point (VIP for RNAV(RNP)) THEN a blue arrow appears on the ND. (PRO-NOR-SOP-18-C p.546, 550)
- WHEN FINAL APP is flown to the MAP with the AP engaged THEN the AP disengages automatically at the MAP. (PRO-NOR-SOP-18-C p.546, 550)
- WHEN the AP is still engaged at minimum -50 ft THEN DISCONNECT AP FOR LDG pulses on the FMA (automatic landing not available). (PRO-NOR-SOP-18-C p.546, 550, 554)
- WHEN a discontinued approach is flown without TOGA THEN the FMS stays in approach phase, does not string the flown approach back into the F-PLN, and has no destination after the last waypoint. (PRO-NOR-SOP-18-A p.532)

## Open questions

- Actors: no item line carries an actor. ORDER/SELECT pairs (flaps, gear) imply the PF orders and the other pilot selects; "ONE HUNDRED ABOVE", "MINIMUM" are "MONITOR OR ANNOUNCE" without saying who does which. Task sharing and callouts are in other sections, not read.
- The cross-reference table (p.528-529) has merged cells; it was rebuilt from the text positions and not checked on a page image. LOC ONLY and ILS G/S OUT are read as one row, and VOR, VOR-DME, NDB, NDB-DME as one row.
- Which section applies to the EGSS RNP Z approach is inferred from the plan (LNAV/VNAV and LNAV minima = RNP APCH = RNAV(GNSS) = FINAL APP section). If the chart were RNP AR, the RNAV(RNP) section would apply (it also requires PRO-SPO-51, not read).
- The ILS section prints no AP disconnect step or height for a manual landing, and the LOC G/S section has no "FD OFF" step; FINAL APP, RNAV(RNP) and FPA print AP OFF at minimum after CONTINUE (and the AP disconnects at the MAP).
- Stabilization gates and minima policy are the FCOM's ("or as required by Operator policies/regulations"); the company OM would govern and is not available. No "STABILIZED" or "NOT STABILIZED" callout wording is printed here.
- Wording difference: the initial approach radar text reads "down tilt under displaying ground echoes" (p.535) where the descent SOP reads "until displaying ground echoes" (PRO-NOR-SOP-17 p.524).
- The decelerated pattern (p.540) was read from an image; the position of the S SPEED point relative to FLAPS 2 is as drawn, with no distance scale. The p.557 and p.560 pattern drawings, and any drawing in the blank gap on p.531, were not viewed.
- References not read: PRO-NOR-SOP-90 (flight parameters in approach), PRO-NOR-SRP-01-70 (back-course localizer), PRO-SPO-51 (RNP AR), LIM-22-10 (NAV and FINAL APP modes).
- FLS is named in several items (p.530, 531, 537) but has no row or column in the guidance table.
