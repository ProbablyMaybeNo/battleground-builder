# Minimal reproduction — BUG-20260909-1645

**Repro rate: 1/1 observed.** The formal 3× repeat required by the QA process is
**outstanding**. The mechanism is deterministic rather than a race — the second
tab's commit unconditionally overwrites the whole storage key — so repetition is
expected to be reliable, but that expectation is not yet evidence.

## Setup

Dev server on any port. Clear `localStorage` so the sample board loads.

## Steps

1. **Tab A** — open the editor. Confirm `STRUCTURES 08`.
2. **Tab A** — Build mode, right-drag a footprint in free space (used board
   cells 31,5 → 34,8). Confirm `STRUCTURES 09` and the notice
   `"Building 04 placed · 4 × 4″"`.
3. **Tab B** — open the editor in a second tab on the same origin. It correctly
   loads Tab A's board: `STRUCTURES 09`.
4. **Tab B** — Build mode, right-drag a footprint in different free space
   (used board cells 2,2 → 5,5). Confirm `STRUCTURES 10`. Storage now holds both.
5. **Tab A** — switch back. Do **not** reload. Build mode, right-drag another
   footprint (used board cells 16,30 → 18,32).
6. **Inspect storage.** Tab B's structure at (2,2) is gone.
7. **Tab B** — switch back. It still displays `11 OBJECTS` and its own building,
   with the notice `"Building 05 placed · 4 × 4″"`.
8. **Tab B** — reload. The building at (2,2) is absent. No warning is shown.

## Why a naive check misses this

Both tabs auto-named their new structure `Building 05`, because each numbered
from its own stale board. Both boards ended with 10 structures. Count and name
comparisons both report "unchanged". Distinguish by footprint geometry:

| | Tab B's structure | Tab A's structure |
| --- | --- | --- |
| Position | x 2, y 2 | x 16, y 30 |
| Footprint | 4 × 4 | 3 × 3 |

Only Tab A's survives.
