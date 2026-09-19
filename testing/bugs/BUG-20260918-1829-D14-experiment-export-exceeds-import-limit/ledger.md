# Recorded interactions — D14 (M19-07)

Verbatim from the sealed run ledger `report.json` (`test-results/live/2026-09-16T18-01-59-539Z` in the frozen worktree). Times are UTC as recorded.


## M19-07 interaction 4 — 2026-09-19T01:29:07.426Z

**Step:** Open a tab on http://localhost:5231 (a separate local origin), open Battle panel > Simulation batches and import the downloaded reproducible experiment (1789781271840-experiment-archive.json, 68.2 MB) with "Import simulation archive"; read the message and the stored batches and experiments

**Expected:** The exported reproducible experiment can be imported elsewhere, as PHASE3-QUICKSTART describes

**Observed:** Second origin: import input found 1; message "Archive exceeds 50 MB."; stored before {"batches":1,"experiments":0}, after {"batches":1,"experiments":0}; Saved experiment options ["Choose experiment"].

**Files:** `screenshots/M19-07-0004-after.png`, `M19-07-0004-state.yml`
