# Operator scripts — live acceptance campaign, September 2026

These are the scripts the QA agent sent to the live driver (`testing/live/driver/`) to run the
missions in `testing/live/MISSION-PACKET-2026-09-15.md`, along with their outputs. They are
kept as the procedural record of what was actually clicked, typed and read for each recorded
result. The sealed results are elsewhere:

- `testing/acceptance/2026-09-16-live/report.json` is the run ledger.
- `testing/bugs/` holds the confirmed defects.

## Folders

There is one folder per agent session, in order:

| Folder | Session | Span (PDT) | Covers |
| --- | --- | --- | --- |
| `1-bd5dba6d` | bd5dba6d | 2026-09-15 → 09-17 | Harness bring-up (Kapture probes, preflight, calibration) and B06–B09. B01–B05 have no per-mission `m*` files here. |
| `2-a4d10fc8` | a4d10fc8 | 2026-09-17 → 09-18 | B08–B12, including re-runs |
| `3-02f92495` | 02f92495 | 2026-09-18 → 09-19 | B12–B21 and their re-runs, session close, and the D1–D15 handoff generators |

## Naming

| Pattern | What it is |
| --- | --- |
| `m<BB><MM>[a-d].mjs` | A mission's recorded steps (`L.startMission` / `L.step` / `L.observe`), e.g. `m1403.mjs` is M14-03. A suffix is a follow-up script for the same mission. |
| `f<BB><MM>.mjs` | The mission's assessment and finish (`L.assess` / `L.finishMission`). |
| `b<BB><MM>.mjs` | Finishes a mission as BLOCKED, with the harness reason. |
| `c<BB><MM>.mjs` | A correction appended to an already-finished mission's record. |
| `*.out.json` | The script's return value (or `ERROR` and the stack) as the driver reported it. |
| `diag*`, `probe*`, `pre*`, `st*`, `x*`, `cal*` | Read-only diagnostics, preflight checks, state reads and calibration. |
| `*.py` | Packet and report editing, and the defect-handoff generators (`handoff_evidence.py`, `handoff_docs.py`). |

## Caveats

- **They won't run as they are.** The scripts run inside the driver as
  `AsyncFunction(ctx, live, page)`, not as standalone modules. Several import helpers by
  absolute scratchpad path, and they assume the preview on `127.0.0.1:5231` and the driver on
  `:5298`.
- **Deliberately left out:**
  - **Screenshots from the scratchpads.** One was a full-desktop capture.
  - **Copied app source** (`*.split.tsx`).
  - **Browser artefacts:** the test profile, its Chrome history databases, and the download
    folders.
- **Driver files are kept once.** Files identical to `testing/live/driver/` were not
  duplicated here.
