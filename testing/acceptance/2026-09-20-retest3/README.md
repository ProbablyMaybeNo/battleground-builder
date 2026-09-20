# Round-3 retest run 2026-09-20T01-47-13-552Z

Sealed ledger of the round-3 retest (D3, D4, D16, with D10 and R1 guards) driven from
`testing/live/RETEST-PACKET-2026-09-19-0895d33.md`, ended 2026-09-20T02:05:55Z.

- **Tested commit:** `0895d33` ("fix: preserve editor board when resuming setup", with `7440f2f`, `5357c87`), frozen
  worktree `Battleground-builder-retest-0895d33`.
- **Result:** 8 missions — 5 PASSED, 1 FAILED, 2 BLOCKED (both mine, re-run as M24-04A → M24-04B).
- **Outcome:** D3, D4 and D16 fixed; D10 and R1 guards pass; one new regression **R2** (a stale editor backup from a
  setup resume is restored over newer board work).
- `vitest-0895d33.txt` is the unit-suite output (426 passed); the core tier is `testing/reports/RUN-0013-0895d33.md` (22/22).

**Summary report:** `testing/reports/QA-RETEST3-2026-09-20-0895d33.md`.

Video and per-interaction screenshots stay in the worktree's gitignored `test-results/live/2026-09-20T01-47-13-552Z/`;
per-defect screenshots are copied into `testing/bugs/BUG-…/retest3-2026-09-20/`.
