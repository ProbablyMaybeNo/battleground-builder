# Operator scripts — D1–D15 retest on `6c5c475` (2026-09-19)

The scripts sent to the live driver for the retest packet
(`testing/live/RETEST-PACKET-2026-09-19-6c5c475.md`), with their helpers. The sealed results are in
`testing/acceptance/2026-09-19-retest/report.json`; the per-defect outcomes are in each `testing/bugs/BUG-…/bug.md`.

| Pattern | What it is |
| --- | --- |
| `m22NN*.mjs` | A retest mission's steps (`m2203a`, `m2203b`, … are consecutive parts of one mission) |
| `f22NN.mjs` | That mission's assessments and `finishMission` |
| `b22NN.mjs` | Finishes a mission as BLOCKED after an operator error, and appends its re-run |
| `probe*.mjs` | Read-only locator and state probes, run outside `live.step` |
| `start.mjs`, `close.mjs` | Session open (tracing stopped and discarded) and close |
| `hr.mjs` | Helper prefix for this run: `h16.mjs` from the campaign plus `pickText` |
| `oldprobe.mjs` | Out-of-session comparison probe against the `7abdfb7` build (used to classify D16 as pre-existing) |
| `write_packet.py`, `write_bugs.py`, `copy_evidence.py` | Render the ledger into the packet, the bug reports and the evidence folders |

**Caveats.** These run inside the driver as `AsyncFunction(ctx, live, page)` and are prefixed at call time with
`lib.mjs`, `battle.mjs` and `hr.mjs` (`cat lib.mjs battle.mjs hr.mjs mission.mjs > run.js`). They assume the preview on
`127.0.0.1:5231` and the driver on `:5298`, and several import helpers by absolute scratchpad path.
