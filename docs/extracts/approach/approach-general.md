---
topic: approach/approach-general
sources:
  - doc: fctm
    section: NO-110
    pages: 159-170
    revision: "06 MAR 14"
status: reviewed
---

# Approach general (FCTM NO-110)

Notes: the FCTM says PNF (= PM in the session). Generic for A318/A319/A320/A321. Figures read as images: p.160 (decelerated vs early stabilised), p.163-165 (monitoring and exceedance tables), p.167-168 (GS mini). ILS, NPA/RNP and go-around details are in `ils.md`, `npa-rnp.md`, `go-around.md`.

## Flow

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | crew | Drills by approach part (figure) | initial: navigation accuracy check, select approach type and strategy; intermediate: manage deceleration to the strategy (early stabilised or decelerated), manage final approach path interception, select the flying reference; final: monitor engagement of the intended approach modes, monitor the trajectory against the strategy, be stabilised at 1 000 ft (500 ft) | initial / intermediate / final approach | NO-110 p.159 |
| 2 | crew | Navigation accuracy | no check while GPS PRIMARY is available; otherwise do the check (it decides AP modes and ND display) | before any approach | NO-110 p.159 |
| 3 | PF | Flying reference | FD crossbars for vertical managed guidance (LOC G/S, FINAL APP); FPV ("bird") with FPD for FPA guidance (LOC FPA, NAV FPA, TRK FPA) | initial approach | NO-110 p.160 |
| 4 | PF | Approach phase | activate: automatic in NAV with managed speed when the deceleration pseudo-waypoint sequences; early deceleration: MCDU PERF APPR page; HDG (radar vectors): manually. Magenta target becomes VAPP | initial approach | NO-110 p.160 |
| 5 | PF | Technique: decelerated | landing configuration at VAPP by 1 000 ft; normally CONF 1 and S speed at the FAF; preferred for vertical managed guidance; the pseudo-waypoint assumes it | | NO-110 p.160 |
| 6 | PF | Technique: early stabilised | landing configuration at VAPP at the FAF; recommended for FPA non-precision approaches; enter VAPP as a speed constraint at the FAF to get a valid pseudo-waypoint and timely deceleration | | NO-110 p.160 |
| 7 | crew | F-PLN sequencing | NAV: automatic. HDG/TRK: automatic only if flying close to the route. Cue: TO waypoint (ND upper right) stays meaningful. If vectored and not sequencing: DIR TO RADIAL IN, or delete the FROM WPT until the next likely waypoint is TO | whole approach | NO-110 p.161 |
| 8 | PF | Speed | managed recommended; A/THR guides to the manoeuvring speed of the current configuration if above VAPP | intermediate | NO-110 p.161 |
| 9 | PF | Configuration | select the next configuration at next-configuration manoeuvring speed + 10 kt (IAS below VFE next), e.g. CONF 1 at green dot + 10 kt | intermediate | NO-110 p.161 |
| 10 | PF | ATC speed | select the speed on FCU (may be below the current manoeuvring speed, above VLS); push the FCU speed knob to resume managed; if intermediate is flown in selected speed, activate the approach phase | ATC speed | NO-110 p.161 |
| 11 | PF | Insufficient deceleration | gear down, preferably below 220 kt and before Flap 2; speedbrakes also possible | tailwind or heavy weight | NO-110 p.161-162 |
| 12 | PF | Final course interception | choose IAS for a suitable GS (intercept angle, distance to threshold) using raw data (LOC, needles), ND XTK, wind component | intermediate | NO-110 p.162 |
| 13 | PF | Radar vectors | DIR TO RADIAL IN-BND: insert the radial (final course 090 = radial 270); sequence the F-PLN first, then press APPR pb; no DIR TO once LOC is armed or engaged | vectored | NO-110 p.162 |
| 14 | PF | Landing wind | update MCDU PERF APPR if ATC gives a new wind | | NO-110 p.163 |
| 15 | PF | APPR pb | press to arm approach modes | cleared for approach and on the intercept trajectory | NO-110 p.163 |
| 16 | PF / PNF | Mode engagement | monitor G/S* (ILS) or FINAL (managed NPA); selected NPA: select FPA at final descent; abnormal capture: use a selected mode or take over | final approach | NO-110 p.163 |
| 17 | PF | A/THR | use it; keep hand on the thrust levers; check target speed against GS (ND top left); disconnect if unsatisfactory | final approach | NO-110 p.164 |
| 18 | PF | Go-around altitude | set on FCU any time after G/S or FINAL engages; selected NPA (FPA or V/S): only when current altitude is below the missed approach altitude (avoids ALT*) | established on final | NO-110 p.164 |
| 19 | PF | Stabilisation | landing configuration, VAPP, small corrections only, thrust stabilised (usually above idle) | by 1 000 ft AAL in IMC, 500 ft AAL in VMC | NO-110 p.164 |
| 20 | PNF | Exceedance callout | see Callouts | any exceedance | NO-110 p.164-165 |
| 21 | PF | Reply to a callout | acknowledge; correct at once; assess whether stabilised conditions return early enough, otherwise go around | after callout | NO-110 p.165 |
| 22 | crew | Minima | decision at MDA/DH at the latest: appropriate visual reference and aircraft properly established: continue and land; otherwise go around | at "MINIMUM" | NO-110 p.165 |
| 23 | PF | FCU altitude at minima | do not set MDA/DH as FCU target (spurious ALT*, destabilises a critical stage) | final approach | NO-110 p.165 |
| 24 | PF | AP disconnection for manual landing | disconnect early enough to take over and judge drift before the flare; avoid large sidestick inputs; crosswind: do not drift downwind; errors: descending below the path, reducing drift too early | final approach | NO-110 p.165 |
| 25 | PF | Manual thrust landing | disconnect A/THR | by 1 000 ft on final | NO-110 p.164 |
| 26 | crew | Discontinued approach | callout "CANCEL APPROACH"; first action: disengage and disarm any AP/FD approach mode with APPR pb or LOC pb; no TOGA needed | at or above the selected FCU altitude | NO-110 p.168-169 |

## Callouts

| Trigger | Who | Callout | Reply | Ref |
|---|---|---|---|---|
| IAS above speed target +10 kt or below -5 kt | PNF | "SPEED" | PF acknowledges, corrects, assesses | NO-110 p.164 |
| V/S below -1 000 ft/min | PNF | "SINK RATE" | same | NO-110 p.164 |
| Pitch above +10 ° or below -2.5 ° (upper +7.5 ° for A321) | PNF | "PITCH" | same | NO-110 p.164-165 |
| Bank 7 ° | PNF | "BANK" | same | NO-110 p.165 |
| ILS: localizer excess deviation 1/2 dot PFD | PNF | "LOC" | same | NO-110 p.165 |
| ILS: glide slope excess deviation 1/2 dot PFD | PNF | "GLIDE" | same | NO-110 p.165 |
| NPA: XTK greater than 0.1 nm | PNF | "CROSS TRACK" | same | NO-110 p.165 |
| NPA: V/DEV greater than 1/2 dot | PNF | "V/DEV" | same | NO-110 p.165 |
| NPA: course greater than 2.5 ° (VOR) or 5 ° (ADF) | PNF | "COURSE" | same | NO-110 p.165 |
| NPA: altitude/distance check | PNF | "__FT HIGH (LOW)" | same | NO-110 p.165 |
| Reaching MDA/DH | crew (not specified) | "MINIMUM" | | NO-110 p.165 |
| Interrupting an approach without TOGA | crew | "CANCEL APPROACH" | | NO-110 p.169 |

## Speed and configuration

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Target speed once approach phase is active | VAPP, or the speed constraint entered at the FAF; until then the manoeuvring speed of the current configuration if above VAPP | approach phase active | NO-110 p.160-161 |
| Next configuration | select at next-configuration manoeuvring speed + 10 kt, IAS below VFE next (e.g. CONF 1 at green dot + 10 kt) | intermediate | NO-110 p.161 |
| Manoeuvring speeds quoted | green dot for CONF 0; S speed for CONF 1 (F speed for CONF 2 and VAPP for the landing configuration not stated here) | approach phase active | NO-110 p.161 |
| Mean deceleration | about 10 kt/NM in level flight; about 20 kt/NM with speedbrakes | intermediate | NO-110 p.161 |
| Gear extension | preferably below 220 kt (gear doors) and before Flap 2 | deceleration insufficient (tailwind, heavy weight) | NO-110 p.161-162 |
| Speedbrake cautions | VLS increases; limited effect at low speed; auto-retract when landing configuration is selected (not A318) | deceleration | NO-110 p.162 |
| Selected speed floor | above VLS (may be below the current manoeuvring speed) | ATC speed | NO-110 p.161 |
| Decelerated approach | CONF 1 and S speed at the FAF (usual case); landing configuration at VAPP by 1 000 ft | preferred with vertical managed guidance | NO-110 p.160 |
| Early stabilised approach | landing configuration at VAPP at the FAF; VAPP entered as speed constraint at the FAF | recommended for FPA non-precision approaches | NO-110 p.160 |
| Stabilisation gate | 1 000 ft above airfield elevation in IMC; 500 ft in VMC (Airbus policy) | final approach | NO-110 p.164 |
| A/THR disconnect | by 1 000 ft on final | manual thrust landing | NO-110 p.164 |

## Limits

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|
| Stabilised conditions | on the final approach path laterally and longitudinally, landing configuration, VAPP; small corrections only; thrust stabilised, usually above idle | at the gate | NO-110 p.164 |
| Monitoring data, LOC G/S | LOC and G/S deviations | any navigation accuracy | NO-110 p.164 |
| Monitoring data, FINAL APP | XTK (or L/DEV), VDEV, raw data | GPS PRIMARY or High accuracy; Low accuracy: "-" (none printed) | NO-110 p.164 |
| Monitoring data, NAV FPA | XTK, altitude vs distance, raw data | GPS PRIMARY or High accuracy; Low accuracy: "-" (none printed) | NO-110 p.164 |
| Monitoring data, LOC FPA and LOC-B/C FPA | LOC, altitude vs distance | any navigation accuracy | NO-110 p.164 |
| Monitoring data, TRK FPA | raw data, altitude vs distance | any navigation accuracy | NO-110 p.164 |
| GS mini | VAPP minus tower head wind | managed speed on approach | NO-110 p.166 |
| IAS target with GS mini | GS mini + current head wind; capped at VFE -5; not below VAPP in tailwind or if instantaneous wind is below tower wind | managed speed on approach | NO-110 p.166 |
| Thrust range in gusts with GS mini | ±15 % N1 | gusty approach | NO-110 p.166 |
| VAPP example | VLS 130 kt, tower wind 20 kt head: VAPP = VLS + 1/3 head wind = 137 kt; GS mini = 117 kt | figure | NO-110 p.167 |
| Pitch exceedance | +10 ° / -2.5 ° (A321 upper +7.5 °; footnote printed "or A321") | stabilised approach | NO-110 p.165 |

## System behaviour

- WHEN the approach phase is activated THEN deceleration starts towards VAPP or the speed constraint at the FAF and the magenta target becomes VAPP. (NO-110 p.160)
- WHEN lateral mode is HDG THEN deceleration does not occur automatically; the approach phase must be activated manually. (NO-110 p.160, p.162)
- WHEN DIR TO or DIR TO RADIAL IN is used THEN NAV mode is armed; pull the HDG knob to disarm it. (NO-110 p.161)
- WHEN a DIR TO is performed with LOC armed or engaged THEN the FMGS reverts to NAV and LOC must be re-armed and re-engaged. (NO-110 p.162)
- WHEN the intercept is flown with APPR armed THEN the FMA example shows ALT with G/S armed (blue) and NAV with LOC armed (blue) (figure). (NO-110 p.163)
- WHEN NAV-mode final course interception is wanted THEN it is allowed only with GPS PRIMARY or a positive navigation accuracy check. (NO-110 p.162)
- WHEN managed speed is resumed after selected speed without approach phase active THEN the aircraft accelerates to the previous descent-phase speed. (NO-110 p.161)
- WHEN managed approach speed is flown THEN the magenta target moves with the wind (head wind gust raises it); GS mini keeps GS at or above VAPP minus tower head wind. (NO-110 p.164, p.166)
- WHEN head wind gust (figure b) THEN IAS target rises, IAS rises, GS mini kept, thrust increases slightly; WHEN tailwind gust (figure c) THEN IAS target falls (not below VAPP), GS rises, thrust decreases slightly. (NO-110 p.168)
- WHEN MDA/DH is set on the FCU THEN a spurious ALT* occurs near the minimum. (NO-110 p.165)
- WHEN the missed approach altitude is set above the aircraft altitude on a selected NPA (FPA or V/S) THEN an unwanted ALT* can occur. (NO-110 p.164)
- WHEN the AP is engaged on final THEN the aircraft is stabilised, so large sidestick inputs at disconnection must be avoided. (NO-110 p.165)

## Open questions

- Conflict with the plan: the plan says "early-stabilised RNP final per FCTM/OM" but the FCTM calls the decelerated approach preferred for vertical managed guidance (FINAL APP) and early stabilised recommended for FPA non-precision approaches (NO-110 p.160, NO-130 p.176). OM-A / FCOM RNP APCH decide (OM governs).
- FCTM stabilisation gates are 1 000 ft IMC / 500 ft VMC (Airbus policy); the OM-A gate and approach-ban rules govern.
- Manoeuvring speeds for CONF 2, 3 and FULL (F speed, VAPP), flap and gear call sequence and the landing configuration (CONF 3 or FULL) are not stated here (FCOM SOP).
- Discontinued approach: only the callout and the first action are printed (p.169 has no further steps); the rest of the technique is not in these pages.
- Pitch exceedance footnote reads "+7.5 ° or A321" (printed); read as A321 only, so +10 ° applies to the A320 (inferred).
- Monitoring data: the Low-accuracy cell for FINAL APP and NAV FPA is "-" (printed in the table); meaning (not usable) is inferred.
- VAPP wind correction is quoted only as 1/3 head wind in the example (FCOM/QRH give the limits); VAPP determination is not in this chapter.
- FD / bird configuration for a manual ILS landing is not stated in this chapter (FCOM SOP).
