# BUG-20260920-0200 — R2: a stale editor backup from a setup resume is restored over newer board work

| | |
| --- | --- |
| **Defect** | **R2** — a **new regression** introduced by `0895d33` while fixing D16 |
| **Found by** | Mission **M24-06** (dedicated probe) of the round-3 retest, after the same loss appeared in **M24-04A** |
| **Severity** | **high** (data safety: newer editor work is silently replaced by an older snapshot) |
| **Status** | ✅ **RESOLVED** — fixed in `5500cd2`; re-verified on `d1e4646` after the D16 fix (QA retest M26-02, 2026-09-20) |
| **Commit** | `0895d33` ("fix: preserve editor board when resuming setup"). The backup write it adds is what leaves the stale key behind. |
| **Driver** | Project live harness `testing/live/session.mjs`, headed Google Chrome, 1440×900, preview `http://127.0.0.1:5231` (frozen worktree `Battleground-builder-retest-0895d33`) |
| **Found** | 2026-09-19 19:00 PDT (2026-09-20 02:00 UTC) |
| **Affected subsystem** | Editor backup lifecycle — `src/ui/BattlePanel.tsx:138,161` (`protectEditorBoard`), `src/state/combat.ts:35` (`backupEditor`) and `:79-87` (`leave`) |

## OBSERVED FAILURE

`0895d33` fixes D16 by backing the editor board up when a setup loads its own board. Nothing clears that backup when the
setup is left, and `backupEditor()` refuses to refresh a key that already exists, so a later battle exit restores the
**older** snapshot over newer work.

Reproduced cleanly in M24-06, from a clean state with no backup pending:

1. Board renamed **"QA D16 probe B1"**; backup key empty.
2. **Resume current setup** — after a reference battle this resumes the reference setup — backs up B1 and loads
   "Summed roll-over" (18 × 18) into the editor.
3. **Back to board editor** leaves the 18 × 18 board in the editor **and the B1 backup in place**.
4. The user edits what is on screen: renamed **"QA D16 probe B2"** (draft "QA D16 probe B2 18x18", backup still
   "QA D16 probe B1 36x36").
5. Load the Summed roll-over reference battle. `backupEditor()` does **not** refresh the key, because it is occupied.
6. **Back to board editor** → `leave()` restores the stale backup: the draft becomes **"QA D16 probe B1 36x36"** and the
   backup is cleared. **B2 is gone**, with no warning.

The same mechanism cost a rename in M24-04A: a backup left by an earlier setup resume ("Outpost / Sector 07") was
restored over the newer "QA D16 user board".

**Beginning a setup from the editor board is safe** — it writes no backup (M24-06 interactions 3–4), and the control in
M24-04B (begin, leave, resume, leave on the editor's own board) never changed the draft. The loss needs a setup whose
battle carries a different board: the reference battles, imported battles, or a restored saved setup.

## EXPECTED BEHAVIOUR

Not specified in the app or docs, so QA is not prescribing the fix. What is reportable: the backup exists to protect the
user's board, and in this path it destroys newer work instead. D10's contract — "never let `leave()` apply a backup
older than the current draft" — is the same principle, and it is violated here.

## POSSIBLE CAUSE

**Traced in source; not fix-tested.** `BattlePanel.restore()` and `BattlePanel.resumeCurrent()` call
`useCombat.getState().protectEditorBoard()`, which is `backupEditor()` — and that writes
`nexus.battle.editor-backup.v1` **only when the key is absent** (`combat.ts:35`). Leaving a setup goes through
`BattleExit`/`battle.stop()`, which does not clear the key (only `combat.leave()` does, for battles). So the key can
outlive the setup, go stale as the user keeps editing, and then be applied by the next `leave()`.

## Evidence

| File | Shows |
| --- | --- |
| `steps.md` | Minimal reproduction |
| `screenshots/M24-06-0008-after.png` | After leaving the resumed setup: the 18 × 18 board in the editor with the B1 backup pending |
| `screenshots/M24-06-0010-after.png` | After the battle round trip: the draft is back to B1 — B2 is gone |
| `ledger.md` | Verbatim steps, expectations and observations (M24-06, and the first occurrence in M24-04A) |
| `console.txt`, `network.txt` | Diagnostics (only the known three.js deprecation warning) |
| `../../acceptance/2026-09-20-retest3/report.json` | The sealed round-3 ledger |

## Notes for the fixing agent

- **Suggested direction:** clear the backup when a setup is left (the mirror of what `combat.leave()` does for battles),
  or make the key carry a timestamp/board id so `leave()` can refuse to apply a snapshot older than the current draft.
- **Keep:** the D16 improvement itself is good — the user board is no longer lost when a reference setup loads its own
  board, and a page reload restores it (verified in M24-04B).
- **Related:** D10 (mid-battle reload) passes on this commit and must keep passing; D16's remaining gap is that the
  editor keeps showing the battle board until the next reload.

## Retest (QA, on the fixing commit)

- Run the six steps in `steps.md`: the newer board B2 must survive the battle round trip.
- Resuming a reference setup must still protect the user board (D16's M24-04B checks).
- D10's M24-05 checks must still pass, and beginning a setup from the editor board must still leave the draft untouched.

---

## Retest round 4 — 2026-09-20, against `5500cd2`

Retested on `5500cd2` ("fix: clear editor backups when leaving setup") in the frozen worktree `Battleground-builder-retest-5500cd2`, preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Packet: `testing/live/RETEST-PACKET-2026-09-20-5500cd2.md`. Evidence: `retest4-2026-09-20/` in this folder and the ledger `testing/acceptance/2026-09-20-retest4/report.json`.

**Mission M25-01 — PASSED. R2 is fixed.**

- The six-step reproduction no longer loses work. After resuming the reference setup (backup = "QA R2 B1 36x36") and
  leaving it, the backup was **cleared**; renaming the board on screen to "QA R2 B2" and then loading the reference
  battle backed up **B2** and leaving restored exactly B2. On `0895d33` this restored the stale B1 and discarded B2.
- Leaving a setup leaves no backup behind, on the reference path and on the control path.
- Control: a setup begun from the editor board still leaves the draft untouched.
- Fix: `BattleExit.returnToBoardEditor()` calls the new `clearEditorBackup()` on the setup branch.

**Closed by QA** — but note that clearing without restoring is what reopened **D16**; see that report.

---

## Retest round 5 — 2026-09-20, against `d1e4646`

Retested on `d1e4646` ("fix: restore protected board when leaving setup") in the frozen worktree `Battleground-builder-retest-d1e4646`, preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Packet: `testing/live/RETEST-PACKET-2026-09-20-d1e4646.md`. Evidence: `retest5-2026-09-20/` in this folder and the ledger `testing/acceptance/2026-09-20-retest5/report.json`.

**Mission M26-02 — PASSED. R2 stays fixed under the new restore-then-clear order.**

- The six-step reproduction preserves newer work end to end. Leaving the resumed setup restored B1
  (`"QA R2b B1 36x36 s14"`) **and** left `backup: null`; the board was then renamed B2, and the later battle round trip
  restored exactly **B2** with the notice "Battle paused. Original editor board restored." On `0895d33` this step
  restored the stale B1 and silently discarded B2.
- Every setup and battle exit in the mission ended with the backup key absent and the correct board in the editor.
- Control: a setup begun from the editor board still leaves the draft untouched.

This mission and M26-01 observe the same moment from the two opposite directions, which is why one commit can now
satisfy both. **Closed by QA.**
