# BUG-20260918-1829 — D14: An exported reproducible experiment can't be re-imported: it is pretty-printed past the 50 MB limit

| | |
| --- | --- |
| **Defect** | **D14** in the live acceptance campaign (retest queue in `testing/live/MISSION-PACKET-2026-09-15.md`, Final report) |
| **Found by** | Mission **M19-07 (Experiment runs and results), check 3. D14 is scored separately from D13** |
| **Severity** | medium |
| **Status** | ✅ **RESOLVED** — fixed in `6c5c475`, verified by QA retest M22-14 on 2026-09-19 |
| **Commit** | `7abdfb7` (local `Testing` branch; not on `main`). `src/` is unchanged at `4f560ba`, so every line reference below is current. |
| **Driver** | Project live harness `testing/live/session.mjs`, headed Google Chrome 153.0.8010.48, 1440×900, production preview `http://127.0.0.1:5231` |
| **Found** | 2026-09-18 18:29 PDT (2026-09-19 01:29 UTC) |
| **Affected subsystem** | Simulation archives — `src/simulation/runStorage.ts:61` (`limitArchive`), `:68` (`exportExperiment`), `:72-73` (`importSimulationArchive`) |

## OBSERVED FAILURE

**Export reproducible experiment** for "QA Exp M19-07" (12 matched seeds) downloaded
`experiment-archive.json` at **68.2 MB** (68,220,871 bytes).

Importing it on a second local origin (`http://localhost:5231`) was refused with
**"Archive exceeds 50 MB."**, and nothing was stored. The same data as compact JSON is
**23.9 MB**.

## EXPECTED BEHAVIOUR

`PHASE3-QUICKSTART.md:39` says: "Export reproducible experiment includes both frozen batches
and full replay records. Import that archive in Simulation batches on another local browser
to inspect it."

## POSSIBLE CAUSE

**Traced in source; not fix-tested.**

- `exportExperiment` checks the limit on **compact** JSON (`limitArchive`, line 61).
- It then returns `JSON.stringify(result, null, 2)`, which is **pretty-printed**.
- `importSimulationArchive` measures the **raw text** it is given (line 73).

A 12-seed reference experiment is enough to cross the limit.

## Evidence

| File | Shows |
| --- | --- |
| `steps.md` | Minimal reproduction |
| `M19-07-0004-state.yml` | Accessibility snapshot after M19-07 interaction 4 |
| `console.txt` | Every console and page diagnostic the harness recorded during the mission |
| `ledger.md` | Step, expectation and observation for each interaction above, verbatim from the run ledger |
| `network.txt` | Failed requests and HTTP >= 400 responses recorded during the mission |
| `screenshots/M19-07-0004-after.png` | M19-07 interaction 4, after the step |

The full ledger for the run is `testing/acceptance/2026-09-16-live/report.json`. Video and
every other screenshot stay local, in the frozen worktree's
`test-results/live/2026-09-16T18-01-59-539Z/` (gitignored).

## Notes for the fixing agent

- **Scope:** `exportBatch` (`runStorage.ts:47`) has the same shape: it checks the compact
  size, then returns pretty-printed JSON. So a large **batch** export can probably fail to
  re-import too. That was **not tested**.
- **Suggested direction:** export compact JSON, or measure the same way on both sides.
- The 68 MB archive is too large to commit. It remains in the run folder as
  `1789781271840-experiment-archive.json`.

## Retest (QA, on the fixing commit)

- **Export:** re-create a 12-seed damage 1 → 2 experiment on the automated Summed roll-over
  reference battle and export it. The file must be at most 50 MB.
- **Import:** importing it on a second local origin must succeed.
- **Batch:** a large batch export must round-trip as well.

---

## Retest — 2026-09-19, against `6c5c475`

Retested on `6c5c475` ("fix: resolve live acceptance defects D1-D15") in the frozen worktree `Battleground-builder-retest-6c5c475`, production preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Retest packet: `testing/live/RETEST-PACKET-2026-09-19-6c5c475.md`. Evidence: `retest-2026-09-19/` in this folder and the sealed ledger `testing/acceptance/2026-09-19-retest/report.json`.

**Mission M22-14 — PASSED. D14 is fixed.**

- "Export reproducible experiment" for the 12-seed experiment downloaded **26.29 MB** (26,288,752 bytes), under the
  50 MB import limit; at `7abdfb7` the equivalent export was 68.2 MB because it was pretty-printed while the limit was
  checked on compact JSON.
- Importing it on the second local origin `http://localhost:5231` reported **"Archive imported. Choose the saved batch or
  reopen experiments."** and stored the experiment plus both batches (the origin started empty).
- "Export batch records" (5.59 MB) also imports there — the batch and its 4 runs are stored and listed.
- Fix: `runStorage.ts` returns compact JSON from both `exportExperiment` and `exportBatch`.
- **Observations for Ross (not D14 criteria):** re-importing an already-stored archive reports "Simulation storage failed;
  last committed checkpoint retained." rather than a duplicate-identity refusal; and after importing an experiment the
  "Saved experiment" select stays empty until the page is reloaded.

**Closed by QA.**
