# Minimal reproduction — BUG-20260920-0200 (R2)

**Repro rate:** 2/2 on `0895d33` — once incidentally in mission M24-04A (a rename lost to a backup left by an earlier
setup resume) and once in the clean, dedicated sequence below (M24-06). Deterministic.

## Setup

A page state with **no** pending editor backup. Reloading the page first guarantees this: any pending backup is restored
and cleared on load.

## Steps

1. Rename the editor board **"B1"** (any distinctive name). Confirm `nexus.battle.editor-backup.v1` is absent.
2. Load a battle that carries its own board — the **Summed roll-over** reference battle — and press
   **Back to board editor**. (This part is correct: the board comes back and the backup is cleared.)
3. Open the Battle panel and press **Resume current setup**. After a reference battle this resumes *that battle's*
   setup: the editor draft becomes the 18 × 18 board, and **B1 is written to the backup key**.
4. Press **Back to board editor**. The 18 × 18 board stays in the editor, and the B1 backup is still pending.
5. Edit what is on screen — rename it **"B2"**. The draft is now B2; the backup still holds B1.
6. Load the reference battle again and press **Back to board editor**.

**Result:** the draft becomes **B1** and the backup is cleared. The B2 work is silently discarded.

## Control (shows the scope)

- **Beginning** a setup from the editor board writes no backup, and begin → leave → resume → leave never changes the
  draft (M24-04B control).
- The loss needs a setup whose battle carries a different board: a reference battle, an imported battle, or a restored
  saved setup.

## Why it happens

`backupEditor()` writes the key only when it is absent, so step 6 cannot refresh it; and nothing clears the key when a
setup is left, so the snapshot from step 3 is still there — older than the current draft — when `leave()` applies it.
