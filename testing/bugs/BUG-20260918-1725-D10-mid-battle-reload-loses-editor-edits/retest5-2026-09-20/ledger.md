# Round-5 retest interactions — D10 (run 2026-09-20T18-19-30-791Z, commit d1e4646)

Verbatim from the sealed ledger `report.json`. Times are UTC as recorded.


## M26-03 — D10 guard: mid-battle reload and editor board — **PASSED**

**Outcome:** D10 guard passes on d1e4646. All three board-preservation paths are exact: mid-battle reload, after-reload edit round trip, and the normal battle exit. Every battle load wrote the current board to the backup key and every exit restored it and cleared the key, which is the same lifecycle the D16 fix now applies to setup exits. Carried forward: editor board "QA D10 g5 after-reload edit" (36 × 36), no backup pending.


**Check 1 — PASSED:** Load a battle and reload the page: the editor shows R, or a prompt explaining that R can be restored

Reference board R = "QA D10 g5 edited" (36 × 36, 14 structures, 6 elements, 5 markers). Loading the Summed roll-over battle put the 18 × 18 board in the draft and R in the backup key; reloading the page mid-battle brought the editor back to BOARD EDITOR holding R, byte-identical to the pre-battle serialisation (identical: true), with the backup cleared and the status bar reading "Board loaded" (interaction 5). No prompt was needed because the board itself was restored.


**Check 2 — PASSED:** After that, edit the board and do a battle round trip: the edit survives

After that reload the board was renamed "QA D10 g5 after-reload edit" and taken through a full battle round trip. During the battle the backup held the after-reload edit, and leaving restored exactly that board (identical: true) — no stale snapshot displaced it (interaction 6).


**Check 3 — PASSED:** Without a reload, entering and leaving a battle restores R exactly

Without any reload, loading the reference battle and pressing "Back to board editor" restored R byte-identically (identical: true, interaction 3), and the same round trip after renaming to "QA D10 g5 edited" preserved the edit exactly (interaction 4).


### M26-03 interaction 1 — 2026-09-20T18:26:22.990Z

**Step:** Recorded setup: leave any active setup and reload the page so a pending backup is restored and cleared

**Expected:** A clean editor state

**Observed:** Clean state: {"draft":{"name":"QA R2b B2","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}.


### M26-03 interaction 2 — 2026-09-20T18:26:27.470Z

**Step:** Recorded setup: in the Board panel rename the editor board "QA D10 g5 reference" and record it as R

**Expected:** A distinctive editor board R, with no editor backup pending

**Observed:** Rename renamed. R = {"draft":{"name":"QA D10 g5 reference","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}.


### M26-03 interaction 3 — 2026-09-20T18:26:32.754Z

**Step:** Check 3a: load the Summed roll-over reference battle (a different 18 × 18 board), read the editor draft and backup, then press "Back to board editor"

**Expected:** Leaving restores R exactly and removes the backup

**Observed:** Load pressed (LIVE BATTLE); during battle {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA D10 g5 reference","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. Leave pressed: {"draft":{"name":"QA D10 g5 reference","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; identical to R: true.


### M26-03 interaction 4 — 2026-09-20T18:26:46.606Z

**Step:** Check 3b: rename the board "QA D10 g5 edited"; load the reference battle; press "Back to board editor"

**Expected:** The edit survives the round trip

**Observed:** Rename renamed: {"draft":{"name":"QA D10 g5 edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}. Round trip: leave pressed: {"draft":{"name":"QA D10 g5 edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; edit survived: true.


### M26-03 interaction 5 — 2026-09-20T18:27:04.487Z

**Step:** Check 1: load the reference battle, reload the page mid-battle, then read the editor board, the header and the backup key

**Expected:** After the reload the editor shows the pre-battle board ("QA D10 g5 edited"), or a prompt explaining it can be restored

**Observed:** Load pressed; during battle {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA D10 g5 edited","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. After reload: {"draft":{"name":"QA D10 g5 edited","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; identical to the pre-battle board: true; prompts []; status bar "Board loaded".


### M26-03 interaction 6 — 2026-09-20T18:27:19.131Z

**Step:** Check 2: after the reload, rename the board "QA D10 g5 after-reload edit"; load the reference battle; press "Back to board editor"

**Expected:** The after-reload edit survives the round trip (not replaced by a stale backup)

**Observed:** Rename renamed: {"draft":{"name":"QA D10 g5 after-reload edit","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}. Load pressed; during {"draft":{"name":"Summed roll-over","size":"18x18","s":1,"e":1,"m":5},"backup":{"name":"QA D10 g5 after-reload edit","size":"36x36","s":14,"e":6,"m":5},"brand":"LIVE BATTLE","headerName":"Summed roll-over"}. Leave pressed: {"draft":{"name":"QA D10 g5 after-reload edit","size":"36x36","s":14,"e":6,"m":5},"backup":null,"brand":"BOARD EDITOR","headerName":null}; edit survived: true.


**Diagnostics:**

- 2026-09-20T18:26:23.228Z warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.

- 2026-09-20T18:27:14.880Z warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.


**Review:** Two warnings, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js on the two battle loads — the known library deprecation, not application errors.
