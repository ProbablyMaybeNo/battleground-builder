# BUG-20260918-1922 — D15: Without WebGL the workspace goes blank; the fallback never shows

| | |
| --- | --- |
| **Defect** | **D15** in the live acceptance campaign (retest queue in `testing/live/MISSION-PACKET-2026-09-15.md`, Final report) |
| **Found by** | Mission **M21-04 (3D workspace failure boundary, fault injection), checks 1 and 2** |
| **Severity** | medium |
| **Status** | ✅ **RESOLVED** — fixed in `6c5c475`, verified by QA retest M22-15 on 2026-09-19 |
| **Commit** | `7abdfb7` (local `Testing` branch; not on `main`). `src/` is unchanged at `4f560ba`, so every line reference below is current. |
| **Driver** | Project live harness `testing/live/session.mjs`, headed Google Chrome 153.0.8010.48, 1440×900, production preview `http://127.0.0.1:5231` |
| **Found** | 2026-09-18 19:22 PDT (2026-09-19 02:22 UTC) |
| **Affected subsystem** | 3D workspace error boundary — `src/ui/App.tsx:14-17` (`CanvasBoundary`) |

## OBSERVED FAILURE

The test used a separate visible Chrome launched with
`--disable-webgl --disable-webgl2 --disable-3d-apis`. In it, `getContext('webgl')` and
`getContext('webgl2')` both returned null.

**What rendered:**

- The header, toolbar, rail and readouts rendered.
- The **3D area was blank black**.
- The status bar read "Workspace ready. Open Board to start a blank sector.".
- **No "The 3D workspace could not start"** message, and **no "Reload workspace"** control.

**The console** showed "A WebGL context could not be created… disabled by enterprise policy
or commandline switch", followed by an **uncaught page error**, "Error: THREE.WebGLRenderer:
Error creating WebGL context.".

The Board and Library panels still opened and responded.

## EXPECTED BEHAVIOUR

`App.tsx:17` renders "The 3D workspace could not start" with a "Reload workspace" button
when the canvas fails. The mission's checks came from that fallback.

## POSSIBLE CAUSE

**Inferred; not traced through React Three Fiber.** The renderer failure surfaces as an
**uncaught page error**, not as an error thrown during React rendering. So
`getDerivedStateFromError` never runs, and the boundary never engages. The evidence is the
uncaught page error together with the absent fallback.

## Evidence

| File | Shows |
| --- | --- |
| `steps.md` | Minimal reproduction |
| `console.txt` | Every console and page diagnostic the harness recorded during the mission |
| `ledger.md` | Step, expectation and observation for each interaction above, verbatim from the run ledger |
| `network.txt` | Failed requests and HTTP >= 400 responses recorded during the mission |
| `screenshots/M21-04-webgl-off-panels.png` | The same browser with the Board and Library panels open and working |
| `screenshots/M21-04-webgl-off.png` | The WebGL-disabled browser: blank 3D area, "Workspace ready" status |

The full ledger for the run is `testing/acceptance/2026-09-16-live/report.json`. Video and
every other screenshot stay local, in the frozen worktree's
`test-results/live/2026-09-16T18-01-59-539Z/` (gitignored).

## Notes for the fixing agent

- **Impact:** a user whose browser or policy blocks WebGL gets an empty board, a misleading
  "Workspace ready", and no guidance.
- **Suggested direction:** detect WebGL before mounting the Canvas, or catch the creation
  error and render the boundary state. Options include R3F's `onCreated`, its `fallback`
  prop, or a `window` error listener.

## Retest (QA, on the fixing commit)

Launch Chrome with the same three flags. The fallback message and **Reload workspace** must
appear, and the rest of the UI must stay usable.

---

## Retest — 2026-09-19, against `6c5c475`

Retested on `6c5c475` ("fix: resolve live acceptance defects D1-D15") in the frozen worktree `Battleground-builder-retest-6c5c475`, production preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Retest packet: `testing/live/RETEST-PACKET-2026-09-19-6c5c475.md`. Evidence: `retest-2026-09-19/` in this folder and the sealed ledger `testing/acceptance/2026-09-19-retest/report.json`.

**Mission M22-15 — PASSED. D15 is fixed.**

- In a separate Chrome launched with `--disable-webgl --disable-webgl2 --disable-3d-apis` (both contexts null), the app
  now renders the fallback: **"The 3D workspace could not start"**, the hint, and a **"Reload workspace"** button, with no
  canvas mounted and **no console or page errors** (screenshot `retest-2026-09-19/screenshots/M22-15-webgl-off.png`).
  At `7abdfb7` the 3D area was blank black, the status bar said "Workspace ready…", and an uncaught
  "THREE.WebGLRenderer: Error creating WebGL context." went to the console.
- "Reload workspace" works, and the Board and Library panels remain usable in that browser.
- Control: in the WebGL-capable test browser there is no fallback and the board renders (1365 × 788 canvas with a live context).
- Fix: `CanvasBoundary.componentDidMount` probes `webgl2`/`webgl` before mounting the renderer (`App.tsx:17`).

**Closed by QA.**
