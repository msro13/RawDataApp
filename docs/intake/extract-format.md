# Extract format

Extracts live in `docs/extracts/<family>/<topic>.md` (families: see [README.md](README.md)). The `doc-intake` agent writes them, and later sessions read them instead of the manuals. They must be complete for their topic, compact, and traceable to a page. They contain proprietary material, so they are committed only while the repository is private.

## Front matter

```yaml
---
topic: sop/takeoff                # <family>/<topic>, same as the file path
sources:
  - doc: fcom                     # the --doc id used with intake:split
    section: PRO-NOR-SOP-12       # printed identifier, if any
    pages: 812-819                # PDF pages read
    revision: "17 FEB 22"         # revision or date printed on those pages, if any
status: draft                     # draft | reviewed
---
```

## Content

Use only the tables that apply, in this order. Keep headings short (`## Flow`, `## Callouts`…).

**Procedure or flow steps**

| # | Actor | Item | Action / state | When | Ref |
|---|---|---|---|---|---|
| 1 | CM1 | PARKING BRAKE | ON | | PRO-NOR-SOP-03 P2 |

- Actor as the document gives it: CM1, CM2, PF, PM, BOTH, ATC, CABIN, GND.
- When: empty means right after the previous step; otherwise the trigger (`at 100 kt`, `positive climb`, `at thrust reduction altitude`).

**Checklist**

| # | Challenge | Response | Read by / answered by | Ref |
|---|---|---|---|---|

**Callouts**

| Trigger | Who | Callout | Reply | Ref |
|---|---|---|---|---|

**Limits and criteria**

| Parameter | Value | Condition / phase | Ref |
|---|---|---|---|

**System behaviour**: one rule per line:
`- WHEN <condition> THEN <effect>. (Ref)`

**Navigation data**: one table per procedure (SID, route, STAR, hold, approach, missed approach):

| Seq | Fix | Lat | Lon | Leg | Course °M | Dist NM | Altitude | Speed | Notes | Ref |
|---|---|---|---|---|---|---|---|---|---|---|

- Leg: ARINC 424 type (IF, TF, CF, DF, CA, CD, CI, FA, VA, VM, VI, HM, HA, HF, RF). CD is course to a DME distance, CI course to an intercept.
- Altitude: `5000` (at), `A5000` (at or above), `B5000` (at or below), `A3000B5000` (window).
- Coordinates as published (`N51 08.9 W000 11.4`); add `(AIP)` when taken from the UK AIP instead of the chart.
- Also list runway thresholds, elevations, minima, frequencies and magnetic variation shown on the chart.

**Panel map**: one file per poster. Add `poster: <file>` and `image_size: <width>x<height>` to the front matter.

| Control id | Label | Type | x | y | w | h | States / legends | Ref |
|---|---|---|---|---|---|---|---|---|

- x, y, w, h in poster pixels: tile offset from `tiles.json` plus the position inside the tile.
- Type: pb-sw, guarded-pb, toggle, rotary, selector, lever, knob, display, light.
- Control id: `<PANEL>.<SYSTEM>.<CONTROL>` in capitals, for example `OVHD.ELEC.BAT1`.
- Ref: the FCOM DSC panel description that defines the control's states, if read.

## Rules

- **Ref on every row**: the printed identifier and section page (`PRO-NOR-SOP-12 P3`), else document id and PDF page (`om-a p.214`), or the chart file name.
- **Condense explanations.** Copy verbatim only short operational strings: item names, checklist challenges and responses, callouts, FMA and ECAM messages, values with units.
- **No guessing.** Values you infer are marked `(inferred)`; anything missing or ambiguous goes under Open questions.
- **FCOM and company OM differ:** record both, mark the OM one as governing.

## Open questions

Every file ends with `## Open questions`, listing what is missing, ambiguous or conflicting, or "None".
