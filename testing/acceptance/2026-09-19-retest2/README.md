# Round-2 retest run 2026-09-19T23-25-20-543Z

Sealed ledger of the round-2 retest (D3, D5, D8, R1) driven from
`testing/live/RETEST-PACKET-2026-09-19-2a7714a.md`, ended 2026-09-19T23:42:58Z.

- **Tested commit:** `2a7714a` ("fix: close D3 D5 D8 and status regression"), frozen worktree
  `Battleground-builder-retest-2a7714a`.
- **Browser:** visible Chrome, fresh profile, 1440×900. **Result:** 4 missions — 2 PASSED, 2 FAILED.
- **Outcome:** D5, D8 and R1 fixed; D3 partly fixed (lapses once a battle has been run); D4 reopened by the R1 fix.
- `vitest-2a7714a.txt` is the unit-suite output (426 passed). The core tier is `testing/reports/RUN-0012.md` (22/22).

**Summary report:** `testing/reports/QA-RETEST2-2026-09-19-2a7714a.md`.

Video and per-interaction screenshots (146 MB) stay in the worktree's gitignored
`test-results/live/2026-09-19T23-25-20-543Z/`; per-defect screenshots are copied into
`testing/bugs/BUG-…/retest2-2026-09-19/`.
