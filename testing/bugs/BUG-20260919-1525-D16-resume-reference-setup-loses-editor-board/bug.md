# BUG-20260919-1525 — D16: resuming a reference battle's setup replaces the editor board, with no backup

| | |
| --- | --- |
| **Defect** | **D16** — found during the D1–D15 retest, **outside** that scope |
| **Found by** | Mission **M22-17** (board-safety probe, with a control), after the same loss occurred three times during **M22-09** |
| **Severity** | **high** (data safety: the user's unsaved board is silently dropped from the editor draft) |
| **Status** | ✅ **RESOLVED** — fixed in `d1e4646`, verified by QA retest M26-01 on 2026-09-20 |
| **Commit** | Observed on `6c5c475`; the same path reproduces on `7abdfb7` (out-of-session probe, preview on port 5232) |
| **Driver** | Project live harness `testing/live/session.mjs`, headed Google Chrome, 1440×900, preview `http://127.0.0.1:5231`; comparison probe in headless Chrome against `http://127.0.0.1:5232` |
| **Found** | 2026-09-19 15:25 PDT (22:25 UTC) |
| **Affected subsystem** | Battle setup resume and the editor draft — `src/state/battle.ts` (`resume`) with `src/state/combat.ts:35` (`backupEditor`) / `:79-82` (`leave`) |

## OBSERVED FAILURE

A battle that carries its own board — the reference battles, and any imported battle — leaves its board in the editor
when its **setup** is resumed and then left:

1. Editor board "QA Retest D17 user board" (36 × 36, 14 structures); no backup pending.
2. Load the **Summed roll-over** reference battle. The draft becomes "Summed roll-over" (18 × 18) and the backup key
   correctly holds the user board.
3. **Back to board editor** restores the user board and clears the backup — this is the D10 path, and it works.
4. **Resume current setup** — which resumes the *reference battle's* setup, the one the app offers after step 3 — loads
   **"Summed roll-over" 18 × 18 into the editor draft, and writes no backup** (`nexus.battle.editor-backup.v1` is absent).
5. **Back to board editor** leaves the 18 × 18 board in the editor. The user's board is gone from the draft; it can only
   be recovered if it happened to be saved by name ("Load browser save" restored it here).

**Control (same mission):** a setup begun from the editor board never changes the draft — it stays
"QA Retest D17 user board" through Begin setup, leaving, resuming and leaving again. The loss is specific to setups whose
battle brings its own board.

**Not a regression.** An out-of-session probe ran the identical click path against the previous build `7abdfb7`
(dedicated preview on port 5232, fresh profile) and produced the same result: after resume-and-leave the draft was
"Summed roll-over 18x18 s1" with no backup. This is the likely real cause of the campaign's B16 / M17-01A board incident,
which D10's report attributed to the reload path.

## EXPECTED BEHAVIOUR

Not specified in the app or docs, so QA is not prescribing the fix. What is reportable: the same protection that exists
for entering a battle (back up the editor board, restore it on leave) is absent on the resume path, and the user's board
disappears from the editor with no warning and no undo.

## POSSIBLE CAUSE

**Traced in source; not fix-tested.** `combat.ts` guards the *battle* path: `open()` calls `backupEditor()` (which writes
`nexus.battle.editor-backup.v1` only when absent) and `leave()` restores and clears it. Resuming a **setup** goes through
the battle store instead, which loads the setup's board snapshot into the editor without calling `backupEditor()`, so the
later `leave()` finds no backup to restore.

## Evidence

| File | Shows |
| --- | --- |
| `steps.md` | Minimal reproduction, plus the `7abdfb7` comparison |
| `screenshots/M22-17-0003-after.png` | After resume-and-leave: the 18 × 18 reference board in the editor |
| `screenshots/M22-17-0004-after.png` | Recovery through Board files > "Load browser save" |
| `ledger.md` | Verbatim steps, expectations and observations from the sealed retest ledger (M22-17) |
| `console.txt`, `network.txt` | Diagnostics recorded during the mission (none) |
| `../../acceptance/2026-09-19-retest/report.json` | The full retest ledger, including the three earlier occurrences during M22-09 |

## Notes for the fixing agent

- **Suggested direction:** back the editor board up whenever a setup that carries its own board becomes active (the same
  `backupEditor()` call that `open()` makes), and restore it when that setup is left; or refuse to overwrite a dirty
  editor draft without asking.
- The reference/imported-battle path is the one that matters: setups begun from the editor board are unaffected (control).
- Related but already fixed: **D10** covers the *reload* path and passes on `6c5c475` (mission M22-10).

## Retest (QA, on the fixing commit)

- With a distinctive editor board R: load a reference battle, leave, **Resume current setup**, leave again — the editor
  must still hold R, or offer a documented way to restore it.
- The control must keep passing: a setup begun from the editor board leaves the board untouched.
- D10's M22-10 checks must keep passing.

---

## Retest round 3 — 2026-09-20, against `0895d33`

Retested on `0895d33` ("fix: preserve editor board when resuming setup", with `7440f2f` and `5357c87`) in the frozen worktree `Battleground-builder-retest-0895d33`, preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Packet: `testing/live/RETEST-PACKET-2026-09-19-0895d33.md`. Evidence: `retest3-2026-09-20/` in this folder and the ledger `testing/acceptance/2026-09-20-retest3/report.json`.

**Mission M24-04B — PASSED. The board is no longer lost.**

- Board R = "QA D16 clean R" (36 × 36, 14 structures), no backup pending. **Resume current setup** on the reference
  battle's setup loaded "Summed roll-over" (18 × 18) into the editor **and backed R up**
  (`nexus.battle.editor-backup.v1` = "QA D16 clean R 36x36"). At `7abdfb7`/`6c5c475` nothing was backed up and R was gone.
- "Back to board editor" left the 18 × 18 board in the editor with the backup pending, and a **page reload restored R
  exactly** ("Board loaded"). The criterion's second branch — "or a backup exists to restore it" — is met.
- Control: a setup begun from the editor board left the draft untouched through begin, leave, resume and leave.
- Fix: `BattlePanel.restore()` and `resumeCurrent()` call `useCombat.protectEditorBoard()`.

**Two caveats, both recorded rather than treated as this defect's failure:**

1. **Residual display gap:** until the next page load the editor still shows the battle board, with no on-screen cue.
2. 🔴 **New regression R2:** the backup written here is never cleared when the setup is left, so a later battle exit
   restores that stale snapshot over newer work — see
   `testing/bugs/BUG-20260920-0200-R2-stale-editor-backup-overwrites-newer-board/`.

**Closed by QA**, with R2 raised.

---

## Retest round 4 — 2026-09-20, against `5500cd2`

Retested on `5500cd2` ("fix: clear editor backups when leaving setup") in the frozen worktree `Battleground-builder-retest-5500cd2`, preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Packet: `testing/live/RETEST-PACKET-2026-09-20-5500cd2.md`. Evidence: `retest4-2026-09-20/` in this folder and the ledger `testing/acceptance/2026-09-20-retest4/report.json`.

**Mission M25-02 — check 1 FAILED, check 2 PASSED. D16 has regressed.**

- User board R = "QA D16 R4" (36 × 36), no backup pending. The battle round trip still restores R correctly (D10 path).
- **Resume current setup** on the reference battle's setup loaded "Summed roll-over" (18 × 18) into the editor and
  backed R up — the protection is active while the setup runs, as intended.
- **Back to board editor** then **cleared the backup without restoring the board**: the draft stayed
  "Summed roll-over 18x18 s1" and the backup key was absent.
- **A page reload no longer recovers it** — the draft was still the 18 × 18 board, status "Workspace ready…". On
  `0895d33` the backup survived the exit and the next load restored R exactly. Here R survives only because this mission
  had saved it by name; an unsaved board would be gone.
- Control: a setup begun from the editor board is unaffected.

**Suggested fix (satisfies D16 and R2 together):** on the setup-exit path, do what `combat.leave()` does for battles —
restore the backup into the editor **and then** remove the key. `restoreEditorBackup()` in `src/state/combat.ts` already
does exactly this and is currently used only on page load; calling it from `BattleExit.returnToBoardEditor()` in place of
`clearEditorBackup()` should close both.

**Retest (QA, on the fixing commit):** M25-02's two checks, M25-01's three checks (R2 must stay fixed), and the D10 and
R1 guards.

---

## Retest round 5 — 2026-09-20, against `d1e4646`

Retested on `d1e4646` ("fix: restore protected board when leaving setup") in the frozen worktree `Battleground-builder-retest-d1e4646`, preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Packet: `testing/live/RETEST-PACKET-2026-09-20-d1e4646.md`. Evidence: `retest5-2026-09-20/` in this folder and the ledger `testing/acceptance/2026-09-20-retest5/report.json`.

**Mission M26-01 — PASSED. D16 is fixed, and fixed without reopening R2.**

- User board R = "QA D16 R5" (36 × 36, 14 structures), no backup pending.
- **Resume current setup** on the reference battle's setup loaded "Summed roll-over" (18 × 18) into the editor and
  backed R up (`backup: "QA D16 R5 36x36"`) — the protection is active while the setup runs.
- **Back to board editor** then **restored R into the editor and cleared the backup** in one step: draft
  `"QA D16 R5 36x36 s14"`, backup `null`, status bar `"Battle paused. Resume to continue deployment."` (the D4 cue).
  No reload was needed. On `5500cd2` the editor kept the 18 × 18 board and R was unrecoverable; on `0895d33` R came back
  only after a reload.
- A page reload left the board unchanged and the backup absent, so no stale snapshot is waiting to be applied.
- Control: a setup begun from the editor board leaves the draft untouched through begin → leave → resume → leave.
- Fix: `BattleExit.returnToBoardEditor()` calls `restoreEditorBackup()` **then** `clearEditorBackup()` — the same
  restore-then-clear order `combat.leave()` uses for battles, which is what QA recommended in round 4.

**Closed by QA.** R2 was re-run in the same session (M26-02) and stays fixed.
