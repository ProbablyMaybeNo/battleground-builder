# BUG-20260918-1725 — D10: A mid-battle reload leaves the battle board in the editor, and later edits are silently lost

| | |
| --- | --- |
| **Defect** | **D10** in the live acceptance campaign (retest queue in `testing/live/MISSION-PACKET-2026-09-15.md`, Final report) |
| **Found by** | Mission **M17-03 (Editor board safety around battles), check 2; S7 confirmed** |
| **Severity** | **HIGH** (data safety) |
| **Status** | 🔴 **OPEN** — confirmed by QA, awaiting a fix |
| **Commit** | `7abdfb7` (local `Testing` branch; not on `main`). `src/` is unchanged at `4f560ba`, so every line reference below is current. |
| **Driver** | Project live harness `testing/live/session.mjs`, headed Google Chrome 153.0.8010.48, 1440×900, production preview `http://127.0.0.1:5231` |
| **Found** | 2026-09-18 17:25 PDT (2026-09-19 00:25 UTC) |
| **Affected subsystem** | Editor backup around battles — `src/state/combat.ts:18` (key), `:35` (`backupEditor`), `:79-82` (`leave`) |

## OBSERVED FAILURE

**1. After a reload during a live battle**, the app opens in the board editor with the
**battle's board as the editor board** ("Summed roll-over", 18×18). The user's own board
survives only in `nexus.battle.editor-backup.v1`, and nothing on screen says so.

**2. Edits made after that reload are silently lost.**

- In the editor as it appeared after the reload, the board was renamed "QA M17-03
  after-reload edit".
- The next battle round trip **replaced it with the stale backup** ("QA M17-03 edited",
  36×36).
- No warning was shown at any point.

The normal path, without a reload, is fine: entering and leaving a battle restored the board
key-for-key (check 1), and edits survived a round trip (check 3).

## EXPECTED BEHAVIOUR

M17-03's purpose was that editor work survives entering, reloading and leaving battles. The
backup key exists to restore the user's board after a battle. On the reload path, it
restores a stale board over newer work instead.

## POSSIBLE CAUSE

**Traced in source; not fix-tested.**

- Opening a battle loads the battle board into the autosaved editor draft. The user's board is
  kept only in the backup key.
- `backupEditor()` writes that key **only if it is absent** (`combat.ts:35`).
- A reload never restores the backup.
- The next `leave()` (`combat.ts:82`) loads **whatever backup is lingering**, and removes it.

## Evidence

| File | Shows |
| --- | --- |
| `steps.md` | Minimal reproduction |
| `M17-03-0003-state.yml` | Accessibility snapshot after M17-03 interaction 3 |
| `M17-03-0005-state.yml` | Accessibility snapshot after M17-03 interaction 5 |
| `console.txt` | Every console and page diagnostic the harness recorded during the mission |
| `ledger.md` | Step, expectation and observation for each interaction above, verbatim from the run ledger |
| `network.txt` | Failed requests and HTTP >= 400 responses recorded during the mission |
| `screenshots/M17-03-0003-after.png` | M17-03 interaction 3, after the step |
| `screenshots/M17-03-0005-after.png` | M17-03 interaction 5, after the step |
| `screenshots/M17-03-0005-before.png` | M17-03 interaction 5, before the step |

The full ledger for the run is `testing/acceptance/2026-09-16-live/report.json`. Video and
every other screenshot stay local, in the frozen worktree's
`test-results/live/2026-09-16T18-01-59-539Z/` (gitignored).

## Notes for the fixing agent

- **Campaign impact:** this explains the campaign's own B16 incident, where the editor draft
  was left holding the reference board.
- **Suggested direction:** on load, if a backup exists and no battle is live, restore it (or
  prompt). Never let `leave()` apply a backup older than the current draft.
- **Why HIGH:** the user loses board edits with no warning, and the editor shows a board that
  isn't theirs, with no indication.

## Retest (QA, on the fixing commit)

Use a distinctive reference board R.

- **Reload path:** load a battle, reload the page, and read the editor. It must show R, or a
  prompt explaining that R can be restored.
- **Round trip:** edit the board, then do a battle round trip. The edit must survive.
- **Normal path:** checks 1 and 3 must still pass.
