# Document intake

How the A320 source documents (FCOM, FCTM, QRH, normal checklist, OM-A, OM-C, charts, cockpit posters) become short, referenced extracts that the rest of the project reads. The aim is to spend model tokens only on the pages that matter. Plan: [docs/plans/a320-sim-session.md](../plans/a320-sim-session.md).

```
private repo flight-train-sources        this repo (private)
raw PDFs and posters                     .intake/  (gitignored)          docs/extracts/
        │  intake:split / render / tile       │  doc-intake agents             │
        └────── no model tokens ─────────────►└──── read only what a task ──►─┘  reviewed, committed
                                                     needs (Sonnet / Haiku)
```

## 1. You: put the files in a private repo

1. On github.com create a **private** repository, for example `msro13/flight-train-sources`.
2. Use this layout (names are free, folders help Claude sort them):
   ```
   raw/fcom/     FCOM chapters (PDF)
   raw/fctm/
   raw/qrh/      QRH and the normal checklist card
   raw/om-a/
   raw/om-c/
   raw/charts/   one file per chart, named after it (EGKK_SID_RWY26L.pdf, EGSS_RNP_RWY22.pdf…)
   raw/posters/  overhead, glareshield, main panel, pedestal (PNG/JPG, largest you have)
   ```
3. Upload:
   - Files up to 25 MB: on the repo page, **Add file → Upload files**, drag the folders in, commit.
   - Files up to 100 MB: GitHub Desktop (Mac). Clone the repo, copy the files into its folder in Finder, then **Commit** and **Push**.
   - Over 100 MB: export only the chapters you need. In Preview: **File → Print…**, choose the page range, then **PDF → Save as PDF**. Use Git LFS (`brew install git-lfs`) only if a single file really must stay bigger.
4. If the Claude GitHub App is installed for selected repositories only, add the new repo: github.com → Settings → Applications → Installed GitHub Apps → Claude → Configure.
5. Make `msro13/Flight-Train` private too: Settings → General → Danger Zone. Extracts are committed only after that.

If inventory reports a PDF with no text layer, it is a scan. Claude can only read it as page images, which costs about 2–3k tokens per page, so export a text PDF instead if you can.

## 2. Claude: split without reading (no model tokens)

In a cloud session, ask: *"Run the document intake (docs/intake/README.md)."* Claude attaches the sources repo, confirms both repos are private, then runs:

```
npm run intake:inventory -- <sources>/raw                          # files, pages, text layer, first lines
npm run intake:split -- <sources>/raw/fcom/<file>.pdf --doc fcom   # index.md + one text file per section
npm run intake:render -- <pdf> --pages 3,5-6                       # chart pages → PNG (150 dpi default)
npm run intake:tile -- <image>                                     # poster → overview + 1900 px tiles
```

Everything lands in `.intake/` (gitignored: it holds verbatim manual text). `split` finds sections from the identifier printed in each page's header or footer (for example `PRO-NOR-SOP-12 P 3/8`) and ignores cross-references in the body. Documents without such identifiers (OM-A, OM-C) are grouped by page, or split with `--code-regex`. Every page in the outputs starts with `=== p.<pdf page> | <section> ===`.

## 3. Claude: delegate extraction (doc-intake agents)

The orchestrating session reads only `.intake/<doc>/index.md` (a few thousand tokens). It then starts one [`doc-intake`](../../.claude/agents/doc-intake.md) agent per family, in parallel. Each task names the sections (codes and pages from the index), the target files and the format ([extract-format.md](extract-format.md)). Keep each task under about 150k tokens of source text (the sum of the `~tokens` column) and split bigger families.

| Family | Sources | Extract files | Model |
|---|---|---|---|
| sop | FCOM normal procedures, safety exterior inspection → securing; task sharing | `docs/extracts/sop/<phase>.md` | Sonnet |
| checklist | Normal checklist card, QRH | `docs/extracts/checklist/normal-checklist.md` | Haiku |
| callouts | FCOM standard callouts, OM-A callouts | `docs/extracts/callouts/standard-callouts.md` | Haiku |
| approach | FCOM RNP APCH / LNAV-VNAV; FCTM NPA, go-around, ILS, manual landing | `docs/extracts/approach/<topic>.md` | Sonnet |
| systems | FCOM DSC: FMGS modes, ECAM memos and SD pages, ELEC, APU, ADIRS, engine start | `docs/extracts/systems/<system>.md` | Sonnet |
| limits | FCOM LIM; OM-A stabilised approach, minima and approach ban, transfer of control, noise abatement, fuel policy | `docs/extracts/limits/<topic>.md` | Sonnet |
| airports | OM-C EGKK and EGSS | `docs/extracts/airports/<icao>.md` | Haiku |
| charts | SID, route, STAR, RNP 22, ILS 22, aerodrome and stand charts | `docs/extracts/charts/<chart>.md` | Sonnet |
| panels | Cockpit posters | `docs/extracts/panels/<panel>.md` | Sonnet |

Per token, Sonnet 5.5 costs half as much as Opus 5.5 and Haiku 4.5 a quarter. Haiku is for straight transcription. Sonnet is for anything that needs judgement or reading images: Sonnet and Opus see up to 2576 px / 3.75 MP per image, while Haiku downscales above 1568 px (use `--tile 1060` if Haiku must read tiles). Each agent answers in at most 15 lines, so the main conversation stays small.

## 4. Claude: review and commit

- Confirm `msro13/Flight-Train` is private.
- Spot-check each extract against its sections (the refs make this quick), fix or ask about open questions, set `status: reviewed`.
- Commit `docs/extracts/` only. Never commit `.intake/` or raw files to this repo.
- From then on, sessions read `docs/extracts/` and go back to `.intake/` only to fill a specific gap.
