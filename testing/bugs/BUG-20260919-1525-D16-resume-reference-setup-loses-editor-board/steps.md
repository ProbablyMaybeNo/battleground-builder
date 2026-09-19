# Minimal reproduction — BUG-20260919-1525 (D16)

**Repro rate:** 4/4 on `6c5c475` (three times during mission M22-09, once in the dedicated probe M22-17 with a control),
and 1/1 on `7abdfb7` in the comparison probe. Deterministic.

## Setup

Any distinctive editor board. Save it by name first if you want it back — that is the only recovery path.

## Steps

1. In the Board panel, rename the board something recognisable (e.g. "QA user board"). Note the draft in
   `nexus.board.draft.v1`.
2. Battle panel → Demos and saved battles → Portable saves and recovery → Reference battles → **Load Summed roll-over**.
   The editor draft becomes the 18 × 18 reference board and `nexus.battle.editor-backup.v1` holds your board.
3. Press **Back to board editor**. Your board is restored and the backup is cleared. *(This part is correct.)*
4. Open the Battle panel and press **Resume current setup** — the app offers it, and it resumes the reference battle's
   setup. The editor draft is now "Summed roll-over" (18 × 18) and **there is no backup key**.
5. Press **Back to board editor**. The 18 × 18 board stays in the editor; your board is gone from the draft.
6. Recovery: Board panel → Board files → **Load browser save**, which only works if the board was saved by name.

## Control (shows the scope)

7. With your board restored, begin a setup from the editor board (Battle panel → select two teams → **Begin setup**).
8. Leave, **Resume current setup**, and leave again. The editor board is unchanged throughout.

## Comparison with the previous build

The same steps 1–5 against a preview of `7abdfb7` (the pre-fix build) end the same way — draft "Summed roll-over
18x18 s1", no backup — so this is **not** a regression from the D1–D15 fixes.
