# BUG-20260918-1725 — D10: A mid-battle reload leaves the battle board in the editor, and later edits are silently lost

| | |
| --- | --- |
| **Defect** | **D10** in the live acceptance campaign (retest queue in `testing/live/MISSION-PACKET-2026-09-15.md`, Final report) |
| **Found by** | Mission **M17-03 (Editor board safety around battles), check 2; S7 confirmed** |
| **Severity** | **HIGH** (data safety) |
| **Status** | ✅ **RESOLVED** — fixed in `6c5c475`; re-verified as a guard on `d1e4646` (QA retest M26-03, 2026-09-20) |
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

---

## Retest — 2026-09-19, against `6c5c475`

Retested on `6c5c475` ("fix: resolve live acceptance defects D1-D15") in the frozen worktree `Battleground-builder-retest-6c5c475`, production preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Retest packet: `testing/live/RETEST-PACKET-2026-09-19-6c5c475.md`. Evidence: `retest-2026-09-19/` in this folder and the sealed ledger `testing/acceptance/2026-09-19-retest/report.json`.

**Mission M22-10 — PASSED. D10, the campaign's only HIGH defect, is fixed.**

- With a reference battle live (editor draft = the 18 × 18 battle board, backup = the user board), a **page reload** now
  opens the board editor showing the **pre-battle board** — "QA Retest D10 edited", 36 × 36, key-for-key identical — and
  the backup key is cleared (screenshot `retest-2026-09-19/screenshots/M22-10-0004-after.png`).
- An edit made after that reload ("QA Retest D10 after-reload edit") **survives** the next battle round trip; at
  `7abdfb7` it was silently replaced by the stale backup.
- The normal path is still exact: entering and leaving restores the board key-for-key and an edit survives a round trip.
- Fix: `combat.ts` adds `restoreEditorBackup()` and runs it on load when no battle is active.
- **Not covered by D10 and still open:** resuming a *reference battle's setup* replaces the editor board with no backup —
  see `testing/bugs/BUG-20260919-1525-D16-resume-reference-setup-loses-editor-board/` (pre-existing, also at `7abdfb7`).

**Closed by QA.**

---

## Retest round 3 — 2026-09-20, against `0895d33`

Retested on `0895d33` ("fix: preserve editor board when resuming setup", with `7440f2f` and `5357c87`) in the frozen worktree `Battleground-builder-retest-0895d33`, preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Packet: `testing/live/RETEST-PACKET-2026-09-19-0895d33.md`. Evidence: `retest3-2026-09-20/` in this folder and the ledger `testing/acceptance/2026-09-20-retest3/report.json`.

**Mission M24-05 — PASSED. D10 still holds after the D3 and D16 changes to `combat.ts`.**

- With the reference battle live, a page reload opened the editor showing the pre-battle board
  ("QA D10 guard edited", 36 × 36) — identical to before the battle — backup cleared, status "Board loaded".
- An edit made after that reload survived the next battle round trip exactly.
- The normal path is still exact: entering and leaving restored R key-for-key, and an edit survived a round trip.

Note: the related stale-backup path is **R2**, which is a different sequence (a setup resume, not a reload).

---

## Retest round 4 — 2026-09-20, against `5500cd2`

Retested on `5500cd2` ("fix: clear editor backups when leaving setup") in the frozen worktree `Battleground-builder-retest-5500cd2`, preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Packet: `testing/live/RETEST-PACKET-2026-09-20-5500cd2.md`. Evidence: `retest4-2026-09-20/` in this folder and the ledger `testing/acceptance/2026-09-20-retest4/report.json`.

**Mission M25-03 — PASSED.** The mid-battle reload still restores the pre-battle board ("QA D10 g4 edited", identical,
backup cleared, status "Board loaded"), an edit made after the reload still survives a round trip, and the normal
enter/leave path is still exact. The new `clearEditorBackup()` sits on the setup branch and does not touch the battle
path. Disclosed: the mission first restored a 36 × 36 board with "Load browser save", because the D16 regression had
left the 18 × 18 reference board in the editor.

---

## Retest round 5 — 2026-09-20, against `d1e4646`

Retested on `d1e4646` ("fix: restore protected board when leaving setup") in the frozen worktree `Battleground-builder-retest-d1e4646`, preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Packet: `testing/live/RETEST-PACKET-2026-09-20-d1e4646.md`. Evidence: `retest5-2026-09-20/` in this folder and the ledger `testing/acceptance/2026-09-20-retest5/report.json`.

**Mission M26-03 — PASSED.** All three board-preservation paths are exact on this commit: the mid-battle reload restores
the pre-battle board byte-identically ("QA D10 g5 edited", backup cleared, status "Board loaded"), an edit made after
that reload survives a full round trip, and the normal enter/leave path restores the board exactly. Every battle load
wrote the current board to the backup key and every exit restored it and cleared the key — the same lifecycle the D16
fix now applies to setup exits. No recovery step was needed this round, because the editor board was no longer being
displaced.
