# Minimal reproduction — BUG-20260918-1453 (D3)

**Repro rate:** Observed from 4 empty cells plus the reserve variant (5 clicks). The panel-closed control was run once. The formal 3× repeat required by the QA process is
**outstanding** unless stated otherwise above.

## Setup

Begin a battle setup with two teams and at least two units placed. Keep the Battle panel open.

## Steps

1. Click a placed unit's token to select it (e.g. Bravo Scout).
2. Click empty ground away from any token.
3. The selection moves to the **first placed unit** in the roster (e.g. Alpha Leader), not to nothing.
4. **Control:** close the Battle panel and repeat step 2. The selection clears and stays clear. Reopen the panel, and the first placed unit is selected again.
