# Operator scripts — round-5 retest on `d1e4646` (2026-09-20)

Scripts for `testing/live/RETEST-PACKET-2026-09-20-d1e4646.md` (batch B26: M26-01 = D16, M26-02 = R2 guard,
M26-03 = D10 guard, M26-04 = R1 guard). Results: `testing/acceptance/2026-09-20-retest5/report.json`; summary
`testing/reports/QA-RETEST5-2026-09-20-d1e4646.md`. Naming and prefixing follow the earlier rounds.

`m26NN.mjs` runs a mission, `f26NN.mjs` assesses and finishes it, `close5.mjs` seals the session. `copy5.py`,
`write_packet5.py` and `write_bugs5.py` file the evidence afterwards. `m2602.mjs`–`m2604.mjs` are the round-4
reproductions with the mission ids, board names and coords path re-pointed, so the guards are the same checks and not
re-written ones.
