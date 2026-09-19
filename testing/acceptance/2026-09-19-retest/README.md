# D1–D15 retest run 2026-09-19T21-18-02-338Z

`report.json` / `report.md` are the sealed ledger of the defect retest driven from
`testing/live/RETEST-PACKET-2026-09-19-6c5c475.md`. It holds every mission, interaction, assessment and harness
diagnostic, and ended at 2026-09-19T22:31:01Z.

- **Tested commit:** `6c5c475` ("fix: resolve live acceptance defects D1-D15"), run from the frozen worktree
  `Battleground-builder-retest-6c5c475`.
- **Browser:** visible Google Chrome, fresh profile, 1440×900; a separate WebGL-disabled Chrome for M22-15.
- **Server:** production preview on `127.0.0.1:5231`, with `localhost:5231` as the second origin.
- **Result:** 20 missions — 11 PASSED / 6 FAILED / 3 BLOCKED (all three blocked by operator harness errors, each re-run).

**Summary report:** `testing/reports/QA-RETEST-2026-09-19-6c5c475.md`.

**What stays local.** Video and the per-interaction screenshots (567 MB) remain in the worktree's
`test-results/live/2026-09-19T21-18-02-338Z/`, which is gitignored. Screenshots for each defect are copied into
`testing/bugs/BUG-…/retest-2026-09-19/`. Tracing was discarded at launch.
