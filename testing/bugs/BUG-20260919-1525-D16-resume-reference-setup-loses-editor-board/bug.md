# BUG-20260919-1525 — D16: resuming a reference battle's setup replaces the editor board, with no backup

| | |
| --- | --- |
| **Defect** | **D16** — found during the D1–D15 retest, **outside** that scope |
| **Found by** | Mission **M22-17** (board-safety probe, with a control), after the same loss occurred three times during **M22-09** |
| **Severity** | **high** (data safety: the user's unsaved board is silently dropped from the editor draft) |
| **Status** | 🔴 **OPEN** — confirmed by QA on 2026-09-19. **Pre-existing, not a regression:** reproduced on `7abdfb7` as well. |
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
