# BUG-20260918-1456 — D4: "Back to board editor" never shows its pause message

| | |
| --- | --- |
| **Defect** | **D4** in the live acceptance campaign (retest queue in `testing/live/MISSION-PACKET-2026-09-15.md`, Final report) |
| **Found by** | Mission **M14-04 (Setup files and leaving setup), check 3** |
| **Severity** | low |
| **Status** | ✅ **RESOLVED** — fixed in `0895d33`, verified by QA retest M24-02 on 2026-09-20 (and R1 stays fixed) |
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

---

## Retest round 2 — 2026-09-19, against `2a7714a`

Retested on `2a7714a` ("fix: close D3 D5 D8 and status regression") in the frozen worktree `Battleground-builder-retest-2a7714a`, production preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Packet: `testing/live/RETEST-PACKET-2026-09-19-2a7714a.md`. Evidence: `retest2-2026-09-19/` in this folder and the sealed ledger `testing/acceptance/2026-09-19-retest2/report.json`.

**Mission M23-04 check 2 — FAILED. D4 has regressed.**

- With a setup deployed 8/8, pressing **Back to board editor** left the status bar showing the stale editor notice
  "Test board examples added. Undo available.", and the string "Battle paused" appeared **nowhere** in the page
  (`retest2-2026-09-19/screenshots/M23-04-0009-after.png`). This is the original D4 symptom.
- "Resume current setup" still restores the setup exactly (8/8, roster identical), so D4's check 2 still holds.
- **Cause:** `App.tsx:23` is back to `battle.active ? battle.message : notice` — correct for R1 — so
  `battle.message` ("Battle paused. Resume to continue deployment.", set by `battle.ts` `stop()`) is unreachable while
  inactive. `2a7714a` added an editor notice for the **battle**-leave path (`combat.ts:85`,
  "Battle paused. Original editor board restored.") but not for the **setup**-leave path.
- **Suggested direction:** have the setup-leave path set an editor `notice` the same way `combat.leave()` does, rather
  than relying on `battle.message`. That keeps R1 fixed and restores the cue.

**Retest (QA, on the fixing commit):** deploy a setup, press Back to board editor, and confirm a visible pause cue; then
confirm R1 stays fixed (Save board and a refused overlapping build still show their own notices) and the core tier stays
at 22/22.

---

## Retest round 3 — 2026-09-20, against `0895d33`

Retested on `0895d33` ("fix: preserve editor board when resuming setup", with `7440f2f` and `5357c87`) in the frozen worktree `Battleground-builder-retest-0895d33`, preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Packet: `testing/live/RETEST-PACKET-2026-09-19-0895d33.md`. Evidence: `retest3-2026-09-20/` in this folder and the ledger `testing/acceptance/2026-09-20-retest3/report.json`.

**Mission M24-02 — PASSED. D4 is fixed, this time without reintroducing R1.**

- With the setup deployed 8/8, "Back to board editor" showed **"Battle paused. Resume to continue deployment."** in the
  status bar and in its title, and the phrase is present in the page text. Reopening the Battle panel still showed the
  cue beside "Resume current setup".
- "Resume current setup" restored the setup exactly: "Deploy · 8/8", status "Deployment resumed.", roster identical.
- Fix: `BattleExit` calls `useEditor.notify('Battle paused. Resume to continue deployment.')` when leaving an active
  setup, so the cue travels through the editor-notice channel that R1 restored — verified together in M24-03.

**Closed by QA.**
