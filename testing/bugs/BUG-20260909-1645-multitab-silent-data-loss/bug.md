# BUG-20260909-1645 — Two open tabs silently destroy each other's work

| | |
| --- | --- |
| **Found by** | Exploratory mission **X7.1** (two tabs, edit in both) |
| **Severity** | **HIGH** |
| **Status** | ✅ **RESOLVED** — fixed in `6106aba`, verified by QA retest in RUN-0010 |
| **Commit** | `dfae414` (`main`) |
| **Driver** | Playwright MCP, real Chrome, two tabs on `http://127.0.0.1:5199` |
| **Found** | 2026-09-09 16:45 PDT |
| **Affected subsystem** | Board persistence — `src/state/editor.ts` `persist()` / `initialBoard()`, key `nexus.board.draft.v1` |

## OBSERVED FAILURE

With the editor open in two browser tabs, work done in one tab is **silently and
permanently destroyed** by the next edit in the other tab. No warning appears at
any point, and the losing tab continues to display the destroyed work — together
with a success message — until it is reloaded.

Concretely:

1. Tab A built `Building 04` (4×4 at 31,5). Storage: 9 structures.
2. Tab B, opened afterwards, correctly loaded that board.
3. Tab B built its own building (4×4 at **2,2**). Storage: 10 structures, containing both.
4. Tab A — still holding its own older in-memory board — built a structure (3×3 at 16,30).
5. Tab A's commit **overwrote the whole storage key** with its own state.
6. **Tab B's 4×4 building at (2,2) no longer exists.**

The count masks it. Both tabs independently named their new structure
`Building 05`, and both boards ended up with 10 structures — so a
count-based or name-based check sees nothing wrong. Only the geometry
differs, and only one survives.

### The most damaging part

At the moment Tab B's work had already been destroyed in storage, Tab B's screen
still read:

```
STRUCTURES 10        BUILDING 05        ON BOARD 10
11 OBJECTS           "Building 05 placed · 4 × 4″"
```

with the 4×4 building visibly rendered on the board — while storage held Tab A's
board with 10 structures and no such building. The user is looking at, and being
told about, work that is already gone. See
`screenshots/x7-04-tabB-before-reload.png`.

After reloading Tab B: 10 structures, the building at (2,2) absent, status line
reads only `"Workspace ready. Open Board to start a blank sector."` — **no
warning that anything was lost.**

## EXPECTED BEHAVIOUR

Not specified. The brief permits browser persistence for v1 and does not address
multiple tabs. QA is therefore **not** prescribing a fix and is not claiming a
requirement was violated.

What is reportable regardless of specification: **user work is destroyed with no
warning, and the UI actively reports success for work that no longer exists.**
Silent data loss is a defect under any reasonable standard.

## POSSIBLE CAUSE

**Not determined.** No root-cause diagnosis was performed. The observable
mechanism is that each tab holds its board in memory and writes the whole key on
every commit, with no read-back, version check or `storage` event listener. That
is an observation about the write path, not a verified cause.

## Evidence

| File | Shows |
| --- | --- |
| `screenshots/x7-01-tabA-clean.png` | Clean baseline, 8 structures |
| `screenshots/x7-03-tabA-building04.png` | Tab A after building — `STRUCTURES 09` |
| `screenshots/x7-04-tabB-before-reload.png` | **Tab B showing 11 OBJECTS and its building, already destroyed in storage** |
| `screenshots/x7-05-tabB-after-reload.png` | Tab B after reload — the building is gone |
| `state.json` | Storage before and after the overwrite |
| `steps.md` | Minimal reproduction |
| `console.txt` | Console output — clean throughout |
| `network.txt` | Network activity — no failures |

## Notes for the fixing agent

- A count check will **not** detect this. Both boards had 10 structures.
- A name check will **not** detect this either. Both new structures were
  auto-named `Building 05`, because each tab numbered from its own stale board.
- Only footprint geometry distinguishes them.
- The same shared-key pattern applies to `nexus.battle.runtime.v1`,
  `nexus.battle.setup.v1` and `nexus.content.v1`. **Those were not tested here**
  and may or may not behave the same way — X7.4 covers the battle case and has
  not yet been run.


---

## Second manifestation — X7.3 (added 2026-09-09 17:10)

The same mechanism also **silently undoes a destructive action**:

1. Tab A builds; storage holds 9 structures.
2. Tab B opens and loads that board.
3. Tab A uses **Create blank board** — storage wiped to 0 structures.
4. Tab B, unaware, makes any edit — and writes its stale 10-structure board back.
5. **Tab A's board wipe is undone.** The user who deliberately cleared the board
   finds it restored, with no indication why.

This is the inverse of the X7.1 loss and arguably worse: an explicit, deliberate
destructive action is reverted by another tab without any notice.


---

## Retest — 2026-09-10, against fix `6106aba`

`6106aba` "Prevent stale tabs from overwriting board drafts" — `src/state/editor.ts`
only, 17 insertions / 8 deletions. No files under `testing/` were touched.

| Mission | Previous | Current |
| --- | --- | --- |
| X7.1 | FAIL | **PASS** |
| X7.3 | FAIL | **PASS** |
| X7.2 | PASS | **PASS** (no regression) |

**Observed after the fix.** Tab B's 4×4 at (2,2) survives. The stale tab's write
is now **refused** rather than applied, and Tab A shows:

> Another browser tab changed this board. Reload before editing.

So the resolution is detect-and-refuse with an explicit warning, rather than
silent last-writer-wins. Tab A's own edit is not applied — correct, since its
in-memory board is stale — and the user is told why.

X7.3: the deliberate board wipe is no longer resurrected by the other tab.

**Regression:** RUN-0010, all 25 automated missions PASS.

**Closed by QA.** The fixing agent did not declare this resolved; this retest did.
