# BUG-20260918-1456 — D4: "Back to board editor" never shows its pause message

| | |
| --- | --- |
| **Defect** | **D4** in the live acceptance campaign (retest queue in `testing/live/MISSION-PACKET-2026-09-15.md`, Final report) |
| **Found by** | Mission **M14-04 (Setup files and leaving setup), check 3** |
| **Severity** | low |
| **Status** | ✅ **RESOLVED** — fixed in `6c5c475` (QA retest M22-04 checks 1–2), but the fix introduced regression **R1** |
| **Commit** | `7abdfb7` (local `Testing` branch; not on `main`). `src/` is unchanged at `4f560ba`, so every line reference below is current. |
| **Driver** | Project live harness `testing/live/session.mjs`, headed Google Chrome 153.0.8010.48, 1440×900, production preview `http://127.0.0.1:5231` |
| **Found** | 2026-09-18 14:56 PDT (2026-09-18 21:56 UTC) |
| **Affected subsystem** | Leaving battle setup — `src/state/battle.ts:122` (`stop`), `src/ui/BattlePanel.tsx:187`, `src/ui/App.tsx:22` (`Statusbar`) |

## OBSERVED FAILURE

Pressing **Back to board editor** during setup sets the message "Battle paused. Resume to
continue deployment.", but it is **never visible**:

- Right after leaving, the text was in neither the page text nor any `title` attribute.
- The reopened Battle panel didn't show it either.

What the user sees instead:

- **Status bar:** a **stale editor notice**, "Board saved in this browser. Export JSON for a
  portable copy.", left over from a Save board press much earlier.
- **Battle panel:** the progress line reads "Select teams below to begin.", although a paused
  setup exists. The **Resume current setup** button is the only cue.

## EXPECTED BEHAVIOUR

`stop()` sets that message, so the app intends the user to see it. The packet's check was
written from that string. Whether the message should appear, or be removed as dead code, is
the builder's call.

## POSSIBLE CAUSE

**Traced in source; not fix-tested.** `battle.message` renders in only two places:

- the **active** setup view (`BattlePanel.tsx:187`);
- the status bar, but only while a battle is active (`battle.active ? battle.message : notice`, `App.tsx:22`).

`stop()` sets `active: false`, and leaving closes the panel. So neither place can show it.

## Evidence

| File | Shows |
| --- | --- |
| `steps.md` | Minimal reproduction |
| `M14-04-0002-state.yml` | Accessibility snapshot after M14-04 interaction 2 |
| `M14-04-0003-state.yml` | Accessibility snapshot after M14-04 interaction 3 |
| `console.txt` | Every console and page diagnostic the harness recorded during the mission |
| `ledger.md` | Step, expectation and observation for each interaction above, verbatim from the run ledger |
| `network.txt` | Failed requests and HTTP >= 400 responses recorded during the mission |
| `screenshots/M14-04-0002-after.png` | M14-04 interaction 2, after the step |
| `screenshots/M14-04-0002-before.png` | M14-04 interaction 2, before the step |
| `screenshots/M14-04-0003-after.png` | M14-04 interaction 3, after the step |

The full ledger for the run is `testing/acceptance/2026-09-16-live/report.json`. Video and
every other screenshot stay local, in the frozen worktree's
`test-results/live/2026-09-16T18-01-59-539Z/` (gitignored).

## Notes for the fixing agent

- "Resume current setup" works correctly: it restored the paused setup, including an unsaved
  change (6/8).
- Related, but not part of this defect: the inactive panel's "Select teams below to begin."
  is misleading while a paused setup exists.

## Retest (QA, on the fixing commit)

Begin a setup, place a unit, then press **Back to board editor**. A visible cue must say that
the setup is paused and can be resumed. "Resume current setup" must still restore the setup
exactly.

---

## Retest — 2026-09-19, against `6c5c475`

Retested on `6c5c475` ("fix: resolve live acceptance defects D1-D15") in the frozen worktree `Battleground-builder-retest-6c5c475`, production preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Retest packet: `testing/live/RETEST-PACKET-2026-09-19-6c5c475.md`. Evidence: `retest-2026-09-19/` in this folder and the sealed ledger `testing/acceptance/2026-09-19-retest/report.json`.

**Mission M22-04 — checks 1 and 2 PASSED (D4 itself is fixed); the mission FAILED on check 3 because of a new regression.**

- After "Back to board editor" during setup the status bar now reads **"Battle paused. Resume to continue deployment."**
  (also in its `title`) — screenshot `retest-2026-09-19/screenshots/M22-04-0012-after.png`. At `7abdfb7` the text appeared nowhere.
- "Resume current setup" restores the setup exactly (8/8, identical roster entries).
- Residual, unchanged: the inactive panel's progress line still reads "Select teams below to begin."
- 🔴 **New regression R1** from the same change: `App.tsx` now renders `battle.active ? battle.message : battle.message || notice`,
  and `battle.message` is never empty (`battle.ts:50` starts it as "No active battle."), so the status bar always shows a
  battle line in the editor and **every editor notice is masked**. See
  `testing/bugs/BUG-20260919-1515-R1-editor-notices-masked-by-battle-message/`.
