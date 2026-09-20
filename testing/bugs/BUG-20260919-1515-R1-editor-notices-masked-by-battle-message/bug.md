# BUG-20260919-1515 — R1: every editor notice is masked by the battle message in the status bar

| | |
| --- | --- |
| **Defect** | **R1** — a **new regression** introduced by `6c5c475` while fixing D4 |
| **Found by** | Missions **M22-04** (check 3) and **M22-16** (regression probe) of the D1–D15 retest, plus the automated core tier **RUN-0011** |
| **Severity** | **medium** (feedback loss: refused editor actions now give the user no reason at all) |
| **Status** | ✅ **RESOLVED** — fixed in `2a7714a`; re-verified as a guard on `d1e4646` (QA retest M26-04, 2026-09-20) |
| **Commit** | `6c5c475` ("fix: resolve live acceptance defects D1-D15"). Not present at `7abdfb7`. |
| **Driver** | Project live harness `testing/live/session.mjs`, headed Google Chrome, 1440×900, production preview `http://127.0.0.1:5231` (frozen worktree `Battleground-builder-retest-6c5c475`) |
| **Found** | 2026-09-19 15:15 PDT (22:15 UTC) |
| **Affected subsystem** | Status bar — `src/ui/App.tsx:23` (`WorkspaceOverlay`/`Statusbar`), with `src/state/battle.ts:50` |

## OBSERVED FAILURE

In the board editor the status bar now always shows the **battle** store's message, so **no editor notice is ever
shown** — neither success nor refusal.

- **Before any battle** (fresh profile): the status bar reads **"No active battle."** Pressing **Save board** writes the
  named save (`nexus.board.saved.v1` appears) but the status bar does not change, and no other element carries the
  notice. At `7abdfb7` it read "Board saved in this browser. Export JSON for a portable copy."
- **After leaving a battle setup:** it reads "Battle paused. Resume to continue deployment." and Save board again
  changes nothing (M22-04 interaction 15).
- **After any battle has run:** it keeps the last battle line, e.g. **"Initiative determined."**, while the user is in
  the editor (M22-16).
- **A refused build gives no feedback at all.** In Build mode a right-drag from cell 22,10 to 24,12 over the
  "Operations" building was refused — the board stayed at 14 structures — and the status bar still read
  "Initiative determined.", with no `role="alert"` anywhere. At `7abdfb7` this refusal read
  "Structures cannot overlap. Place them edge to edge to join." (campaign mission M07-04A).
- **A successful build is silent too.** The control right-drag in free space did build ("Building 04@30,4", 15
  structures), proving the drag works, and its notice was masked as well.

**Independently reproduced by the automated suite.** `testing/reports/RUN-0011.md` (core tier on `6c5c475`) fails four
missions that passed on previous commits:

```
BLD-002  Locator: getByRole('status')
         Expected pattern: /overlap/i
         Received string:  "No active battle."
```

plus `PER-001`, `PER-002` (CRITICAL) and `PER-003`, all `toContainText` failures on the same status region.

## EXPECTED BEHAVIOUR

Editor notices are the editor's only feedback channel, and the app still sets them (`useEditor` `notice`). Before this
commit the status bar showed `battle.active ? battle.message : notice`, so the editor notice appeared whenever no battle
was live — including the refusal messages that the QA suite asserts on (BLD-002 has expected `/overlap/i` there since the
suite was written).

D4 only required that the **pause** message become visible after leaving a setup; it did not require battle messages to
take over the editor's status line.

## POSSIBLE CAUSE

**Traced in source; not fix-tested.** `App.tsx:23` now builds

```js
const text = battle.active ? battle.message : battle.message || notice;
```

and `battle.message` is never empty: `src/state/battle.ts:50` initialises it to `'No active battle.'` (or
`'Saved deployment ready. Resume to continue.'`), and every battle action leaves its own last message behind. The
`|| notice` branch is therefore unreachable in practice.

## Evidence

| File | Shows |
| --- | --- |
| `steps.md` | Minimal reproduction |
| `screenshots/M22-04-0015-after.png` | After leaving a setup and pressing Save board: status bar still "Battle paused…" |
| `screenshots/M22-16-0002-after.png` | Save board in the editor: status bar still shows the stale battle line |
| `screenshots/M22-16-0005-after.png` | The refused overlapping build: board unchanged, no reason anywhere |
| `screenshots/M22-16-0007-after.png` | The control build in free space: it succeeds, and its notice is masked too |
| `ledger.md` | Verbatim steps, expectations and observations from the sealed retest ledger |
| `console.txt`, `network.txt` | Diagnostics recorded during those missions (none) |
| `../../reports/RUN-0011.md` | Automated core tier on `6c5c475`: BLD-002, PER-001, PER-002, PER-003 fail with the same cause |

## Notes for the fixing agent

- **The simplest fix that keeps D4:** show the battle message only while a battle or setup is in play, and let the editor
  notice win otherwise — e.g. keep `battle.active ? battle.message : notice`, and additionally surface the pause text by
  clearing `battle.message` when leaving, or by writing the pause line into the editor `notice` instead.
- Whatever the approach, `battle.ts`'s idle message ("No active battle.") must not occupy the editor's status line.
- **Please re-run the QA core tier** (`node testing/scripts/run.mjs --tier core`): BLD-002 and PER-001…003 assert on
  `getByRole('status')` and will confirm the fix.

## Retest (QA, on the fixing commit)

- In a fresh profile: Save board shows its own notice; a refused overlapping build shows "Structures cannot overlap…".
- After leaving a setup, the pause cue is still visible (D4's M22-04 checks 1–2 must keep passing).
- After a battle has run and been left, an editor action's notice is shown, not the last battle line.
- The core tier returns BLD-002 and PER-001…003 to PASS.

---

## Retest round 2 — 2026-09-19, against `2a7714a`

Retested on `2a7714a` ("fix: close D3 D5 D8 and status regression") in the frozen worktree `Battleground-builder-retest-2a7714a`, production preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Packet: `testing/live/RETEST-PACKET-2026-09-19-2a7714a.md`. Evidence: `retest2-2026-09-19/` in this folder and the sealed ledger `testing/acceptance/2026-09-19-retest2/report.json`.

**Mission M23-04 — checks 1, 3 and 4 PASSED; check 2 FAILED because the fix reopened D4.**

- **Fresh profile:** the status bar reads "Workspace ready. Open Board to start a blank sector." — not "No active
  battle." Save board shows "Board saved in this browser. Export JSON for a portable copy.", a refused overlapping build
  shows **"Structures cannot overlap. Place them edge to edge to join."**, and a legal build shows "Building 04 placed ·
  3 × 3″" (`retest2-2026-09-19/screenshots/`).
- **After a battle has run and been left:** the status bar shows the new editor notice "Battle paused. Original editor
  board restored.", and a subsequent Save board shows its own notice.
- **Automated:** the QA core tier is back to **22/22** (`testing/reports/RUN-0012.md`); BLD-002, PER-001, PER-002 and
  PER-003 all PASS again.
- Fix: `App.tsx:23` is back to `battle.active ? battle.message : notice`, and `combat.leave()` sets an editor notice.
- 🔴 **Consequence:** the same change removed the cue D4 needed. Leaving a battle **setup** now shows no pause message at
  all — see `testing/bugs/BUG-20260918-1456-D4-pause-message-never-shown/`.

**Closed by QA**, with D4 reopened.

---

## Retest round 3 — 2026-09-20, against `0895d33`

Retested on `0895d33` ("fix: preserve editor board when resuming setup", with `7440f2f` and `5357c87`) in the frozen worktree `Battleground-builder-retest-0895d33`, preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Packet: `testing/live/RETEST-PACKET-2026-09-19-0895d33.md`. Evidence: `retest3-2026-09-20/` in this folder and the ledger `testing/acceptance/2026-09-20-retest3/report.json`.

**Mission M24-03 — PASSED. R1 stays fixed after the D4 change.**

- Fresh profile: status bar "Workspace ready. Open Board to start a blank sector."; **Save board** → "Board saved in
  this browser. Export JSON for a portable copy."; a refused overlapping build → **"Structures cannot overlap. Place
  them edge to edge to join."**; a legal build → "Building 04 placed · 3 × 3″".
- After a battle had run and been left: "Battle paused. Original editor board restored.", then the save notice for a
  subsequent Save board.
- The QA core tier stayed at **22/22** (`testing/reports/RUN-0013-0895d33.md`), BLD-002 and PER-001…003 passing.

The new editor notification added for D4 did not reintroduce the masking.

---

## Retest round 4 — 2026-09-20, against `5500cd2`

Retested on `5500cd2` ("fix: clear editor backups when leaving setup") in the frozen worktree `Battleground-builder-retest-5500cd2`, preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Packet: `testing/live/RETEST-PACKET-2026-09-20-5500cd2.md`. Evidence: `retest4-2026-09-20/` in this folder and the ledger `testing/acceptance/2026-09-20-retest4/report.json`.

**Mission M25-04 — PASSED.** "Save board" shows "Board saved in this browser…", a refused overlapping build shows
"Structures cannot overlap. Place them edge to edge to join." (board unchanged at 14 structures), leaving a setup shows
the D4 cue "Battle paused. Resume to continue deployment.", and leaving a battle shows "Battle paused. Original editor
board restored." The QA core tier stayed at **22/22** (`testing/reports/RUN-0014-5500cd2.md`).

---

## Retest round 5 — 2026-09-20, against `d1e4646`

Retested on `d1e4646` ("fix: restore protected board when leaving setup") in the frozen worktree `Battleground-builder-retest-d1e4646`, preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Packet: `testing/live/RETEST-PACKET-2026-09-20-d1e4646.md`. Evidence: `retest5-2026-09-20/` in this folder and the ledger `testing/acceptance/2026-09-20-retest5/report.json`.

**Mission M26-04 — PASSED.** "Save board" shows "Board saved in this browser. Export JSON for a portable copy.", a
refused overlapping build shows "Structures cannot overlap. Place them edge to edge to join." with the board unchanged
at 14 structures, leaving a setup shows the D4 cue "Battle paused. Resume to continue deployment.", and leaving a battle
shows "Battle paused. Original editor board restored." The four paths keep their distinct messages. The QA core tier
stayed at **22/22** (`testing/reports/RUN-0015-d1e4646.md`).
