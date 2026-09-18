# Live acceptance driver

Operator tooling for the visible live-acceptance campaign (`../MISSION-PACKET-2026-09-15.md`).
It was kept in session scratchpads until 2026-09-18, when a machine reboot lost the in-memory helpers.

| File | Role |
| --- | --- |
| `live-driver.mjs` | Holds one `LiveSession` (`../session.mjs` in the frozen worktree) behind a token-guarded loopback HTTP port (5298). Writes its port/token to `--config`. |
| `lq.mjs` | Sends operator code on stdin to the driver; reads `./live-driver.json` next to itself (gitignored). Uses `node:http`, no timeout. |
| `rehydrate.mjs` | After a driver restart: rebuilds the `LiveSession` from the run's `report.json` (persisted after every event) and reinstalls `ctx.h`. Refuses if a mission is IN PROGRESS. |
| `reattach.mjs` | Relaunches Chrome on the **same** run profile (keeps the carried-forward board and library), clears stale download rows first (Chrome 153 download-crash workaround), replays tracing/video/cursor/diagnostics. |
| `lib.mjs` | Library-panel helpers prefixed to B12+ mission scripts (`lib()`, `dlg()`, `openEdit`, `setValue`, `panelState` …). |
| `regioncal.mjs`, `coords2.mjs` | Board↔screen calibration for canvas-aimed missions. |

Restart after a reboot:
1. `npm --prefix <worktree> run preview -- --host 127.0.0.1 --port 5231 --strictPort` (from the worktree).
2. `node live-driver.mjs --worktree=<worktree> --packet=<packet md> --config=<dir of lq.mjs>/live-driver.json --port=5298`.
3. `node lq.mjs < rehydrate.mjs`, then `{ echo "ctx.vars.reattachOptions = {};"; cat reattach.mjs; } | node lq.mjs`.
4. Resume at the first `NOT RUN` mission.
