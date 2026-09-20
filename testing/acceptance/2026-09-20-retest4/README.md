# Round-4 retest run 2026-09-20T09-53-25-882Z

Sealed ledger of the round-4 retest (R2, with D16, D10 and R1 guards) driven from
`testing/live/RETEST-PACKET-2026-09-20-5500cd2.md`, ended 2026-09-20T10:02:20Z.

- **Tested commit:** `5500cd2` ("fix: clear editor backups when leaving setup"), frozen worktree
  `Battleground-builder-retest-5500cd2`.
- **Result:** 4 missions — 3 PASSED, 1 FAILED.
- **Outcome:** R2 fixed; D10 and R1 guards pass; **D16 reopened** — leaving a resumed setup now clears the backup
  without restoring the board.
- `vitest-5500cd2.txt` is the unit-suite output (426 passed); the core tier is `testing/reports/RUN-0014-5500cd2.md` (22/22).

**Summary report:** `testing/reports/QA-RETEST4-2026-09-20-5500cd2.md`.
