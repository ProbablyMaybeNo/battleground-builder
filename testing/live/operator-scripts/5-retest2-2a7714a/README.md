# Operator scripts — round-2 retest on `2a7714a` (2026-09-19)

Scripts sent to the live driver for `testing/live/RETEST-PACKET-2026-09-19-2a7714a.md` (batch B23: M23-01 = D3,
M23-02 = D5, M23-03 = D8, M23-04 = R1). Results: `testing/acceptance/2026-09-19-retest2/report.json`; summary
`testing/reports/QA-RETEST2-2026-09-19-2a7714a.md`.

| Pattern | What it is |
| --- | --- |
| `m23NN*.mjs` | A mission's steps (`a`, `b`, `c`… are consecutive parts of the same mission) |
| `f23NN.mjs` | That mission's assessments and `finishMission` |
| `probe*.mjs` | Read-only locator and state probes, run outside `live.step` |
| `start.mjs`, `close2.mjs` | Session open (tracing discarded) and close |
| `write_packet2.py`, `write_bugs2.py`, `copy2.py` | Render the ledger into the packet, the bug reports and the evidence folders |

Prefixed at call time with `lib.mjs`, `battle.mjs` and `hr.mjs` from `testing/live/driver/` and round 1
(`cat lib.mjs battle.mjs hr.mjs mission.mjs > run.js`). They assume the preview on `127.0.0.1:5231` and the driver on
`:5298`, and import helpers by absolute scratchpad path.
