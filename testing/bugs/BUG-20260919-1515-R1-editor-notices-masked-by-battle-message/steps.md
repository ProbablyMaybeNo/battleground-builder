# Minimal reproduction — BUG-20260919-1515 (R1)

**Repro rate:** 4/4 in the live session (Save board before any battle, Save board after leaving a setup, a refused build,
a successful build), plus 4 automated missions failing on the same assertion in `RUN-0011`. Deterministic: the masking
follows from the status-bar expression and the battle store's non-empty initial message.

## Setup

A fresh browser profile on the production preview. No battle needs to have been started for the first case.

## Steps

**A — success notice, before any battle**

1. Open the app. The status bar already reads **"No active battle."**
2. Press **Save board** in the toolbar.
3. The save happens (`nexus.board.saved.v1` is written), but the status bar still reads "No active battle.". No other
   element shows the save notice.

**B — refusal notice, with no feedback at all**

4. Build a structure, or use the sample board's existing buildings.
5. Switch to **Build** mode and right-drag a footprint that overlaps an existing building (cells 22,10 → 24,12 over
   "Operations" on the test board).
6. The build is correctly refused — the structure count does not change — but nothing tells the user why: the status bar
   still shows the battle line and there is no `role="alert"`.
7. **Control:** right-drag in free space (30,4 → 32,6). The structure is created, which proves the drag works — and that
   notice is masked too.

**C — after a battle**

8. Start any battle, then press **Back to board editor**.
9. The status bar keeps the last battle line ("Battle paused. Resume to continue deployment.", later "Initiative
   determined.") for the rest of the session, so every later editor notice is hidden.

## Automated equivalent

```
node testing/scripts/run.mjs --tier core
```

BLD-002 fails with `Expected pattern: /overlap/i` and `Received string: "No active battle."`; PER-001, PER-002 and
PER-003 fail the same way. All four passed on the previous commits (RUN-0009, RUN-0010).
