# Minimal reproduction — BUG-20260918-1725 (D10)

**Repro rate:** The post-reload battle board was observed 2/2 (interactions 3 and 5). The loss of the after-reload edit was observed 1/1 (interaction 5). The formal 3× repeat required by the QA process is
**outstanding** unless stated otherwise above.

## Setup

A distinctive editor board, e.g. renamed "QA M17-03 reference", 36×36.

## Steps

1. Battle panel → Demos and saved battles → load the **Summed roll-over** reference battle (a different 18×18 board).
2. **Reload the page** while the battle is live.
3. The editor now shows the 18×18 "Summed roll-over" board. `nexus.battle.editor-backup.v1` holds the user's board, and nothing on screen mentions it.
4. In that editor, rename the board (e.g. "after-reload edit").
5. Load the reference battle again, then press **Back to board editor**.
6. The editor shows the old backup (the pre-step-1 board). The rename from step 4 is gone, with no warning.
