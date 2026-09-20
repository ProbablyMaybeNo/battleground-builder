# Operator scripts — round-3 retest on `0895d33` (2026-09-20)

Scripts sent to the live driver for `testing/live/RETEST-PACKET-2026-09-19-0895d33.md` (batch B24: M24-01 = D3,
M24-02 = D4, M24-03 = R1 guard, M24-04/04A/04B = D16, M24-05 = D10 guard, M24-06 = the R2 probe). Results:
`testing/acceptance/2026-09-20-retest3/report.json`; summary `testing/reports/QA-RETEST3-2026-09-20-0895d33.md`.

Naming follows the earlier rounds: `m24NN*.mjs` steps, `f24NN.mjs` assessments and finish, `b24NN.mjs` blocked-mission
bookkeeping, `write_*.py` / `copy3.py` / `r2eq.py` the reporting helpers. Prefixed at call time with `lib.mjs`,
`battle.mjs` and `hr.mjs` from `testing/live/driver/` and round 1.
