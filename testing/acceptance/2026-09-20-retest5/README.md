# Round-5 retest run 2026-09-20T18-19-30-791Z

Sealed ledger of the round-5 retest (D16, with R2, D10 and R1 guards) driven from
`testing/live/RETEST-PACKET-2026-09-20-d1e4646.md`, ended 2026-09-20T18:31Z.

- **Tested commit:** `d1e4646` ("fix: restore protected board when leaving setup"), frozen worktree
  `Battleground-builder-retest-d1e4646`.
- **Result:** 4 missions — **4 PASSED**, 0 FAILED, 0 BLOCKED, 0 NOT RUN.
- **Outcome:** **D16 fixed** — leaving a resumed setup now restores the user board and then clears the backup — and R2
  stays fixed under the same change. The D10 and R1 guards pass. **Nothing from the live acceptance campaign remains
  open.**
- `vitest-d1e4646.txt` is the unit-suite output (426 passed, 55 files) and `coretier-d1e4646.txt` the core-tier console
  output; the core-tier report is `testing/reports/RUN-0015-d1e4646.md` (22/22).

**Summary report:** `testing/reports/QA-RETEST5-2026-09-20-d1e4646.md`.
