# Live retest round 2 — D3, D5, D8 and R1 on `2a7714a`

**Status: COMPLETE.** Run 2026-09-19T23-25-20-543Z, sealed 2026-09-19T23:42:58Z.

Created 2026-09-19 by the QA agent. Round 1 (`testing/live/RETEST-PACKET-2026-09-19-6c5c475.md`) verified 12 of the 15
campaign defects on `6c5c475` and left four items open: **D3** and **D8** still failing, **D5** partial, and **R1**, a
regression introduced by that commit. This packet retests exactly those four against `2a7714a`
("fix: close D3 D5 D8 and status regression"), which `main`, `Build` and `Testing` all point at.

## How the run works

| Item | Setting |
| --- | --- |
| Build under test | A frozen worktree, `D:\AI-Workstation\Battleground-builder-retest-2a7714a`, detached at `2a7714a`. `npm run build` (including `tsc --noEmit`) passed there. |
| Server | Production preview at `http://127.0.0.1:5231`, started from the worktree. |
| Browser | Visible Chrome, driven by the project harness, with a **fresh isolated profile**, at 1440×900. Tracing is stopped and discarded straight after launch; video, screenshots, accessibility snapshots and diagnostics are recorded. |
| Fixtures | Built through the UI: "Add test content", the reference battles, `verification/phase2-first-battle.json`. |
| Mission IDs | Batch **B23**: M23-01 = D3, M23-02 = D5, M23-03 = D8, M23-04 = R1. |
| Criteria | The **Retest** section of each defect's `bug.md`, verbatim. R1's criteria include D4's checks, because the R1 fix changes the same status-bar expression that made D4's pause cue visible. |

**Statuses and rules** are as in the campaign packet: PASSED needs every check evidenced; a failure is ruled out as a
harness problem first (⚠️ HOLD → ✅ CLEARED / 🔴 CONFIRMED); no app code edits and no retrying until green.

---

## B23 — Round-2 retest on 2a7714a

### M23-01 — D3 retest: empty-ground click during setup
- **Tests:** `BUG-20260918-1453-D3-empty-click-selects-first-unit` (still failing on `6c5c475`, mission M22-03).
- **Precondition:** A two-team setup with at least two placed units, and the Battle panel open.
- **Related:** D3, M22-03, M14-03A
- **Checks:**
  1. With a unit selected, clicking empty ground at three different cells clears the selection each time
  2. Clicking a token still selects that token's unit
  3. In a live battle, unit selection is unchanged: a unit is selected when the battle starts, and clicking a token selects it
- **Status:** FAILED
- **Result:** D3 is only partly fixed on 2a7714a. The new `runtime &&` guard works in a clean page session, but `combat.leave()` never clears `combat.runtime`, so after the user has started and left any battle — the normal case in a working session — an empty-ground click during setup again selects the first placed unit. Suggested direction: clear (or null) the runtime in leave(), or gate on the live battle's status rather than on the presence of a runtime object. Token clicks and live-battle selection are correct. Carried forward: LIVE BATTLE of setup "QA D3 clean" (8/8), camera Top down, calibration ctx.vars.cal.
  - **Check 1 (FAILED):** 🔴 PARTLY FIXED, still reproduces after any battle has been run. State A — the carried-forward session in which a battle had been started and left during M23-04: with the 8/8 setup resumed, all three empty-ground clicks (cells 32,8 / 31,26 / 30,14, each after selecting a different token) re-selected the first placed unit, Alpha Leader, and it persisted 800 ms later — exactly the 7abdfb7 and 6c5c475 behaviour (interactions 2–7). State B — a clean page session: after a reload (which clears the in-memory runtime) and a fresh 2-unit setup, the same clicks CLEARED the selection and it stayed clear (interactions 9–10). ⚠️ HOLD → 🔴 CONFIRMED, not a harness artefact: the roster confirms the units were placed exactly at 22.5, 19.5 and 24.5, 19.5, every empty cell resolved to bare CANVAS, and the same screen coordinates were used in both states. Cause: the new guard is `runtime && battleActive && first && !selectedId` (CombatPanel.tsx:123), but `combat.leave()` (state/combat.ts:80-87) never clears `runtime` — it only pauses and resets useBattle — so once any battle has been run and left, `runtime` stays truthy for the rest of the page session and the guard passes again during setup.
  - **Check 2 (PASSED):** Token clicks select their own unit in both states: Bravo Scout, Alpha Trooper and Bravo Leader in state A (interactions 2, 4, 6) and Alpha Trooper and Alpha Leader in state B (interactions 9–10), each aimed at the drawn token centre.
  - **Check 3 (PASSED):** Live battle unchanged: after Start battle a unit is already active ("Bravo Scout #8 / Team Bravo", interaction 12) and clicking a different unit's token switched the active unit to "Alpha Leader #1 / Team Alpha" (interaction 14).
  - Evidence: `2026-09-19T23-25-20-543Z/M23-01-*` (15 recorded interactions).
  - Diagnostics: One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at the page reload — the known library deprecation, not an application error.

### M23-02 — D5 retest: deployment versus Start battle
- **Tests:** `BUG-20260918-1502-D5-deployment-accepts-unstartable-positions` (partial on `6c5c475`, mission M22-05A).
- **Precondition:** A two-team setup on a board with a water feature and a building corner.
- **Related:** D5, M22-05A, M14-05
- **Checks:**
  1. A unit deployed in water is either refused at placement with a unit-named reason, or the battle starts with it there
  2. A unit within base radius + 0.06 in of a wall corner is either refused at placement with a unit-named reason, or the battle starts
  3. No setup that deployment reports as Ready is refused at Start battle
- **Status:** PASSED
- **Result:** D5 FIXED on 2a7714a. previewPlacementChecked now runs positionErrors, so water and wall-clearance positions are refused at placement with the reason on the unit's ghost and in the status bar, nothing is placed, and a legal Ready setup still starts. This closes the gap left by 6c5c475, where those positions were accepted at placement and only flagged in readiness. Note for the campaign record: missions M14-03/M14-03A expected water deployment to succeed — that expectation is now superseded by this fix, not a regression. Carried forward: Alpha Scout has a 1.4 in base; water sits at 31,23; LIVE BATTLE of "QA D5 round2".
  - **Check 1 (PASSED):** Water is now refused AT PLACEMENT. With the 2 × 2 "Test Rivers / lakes" moved to 31,23, hovering Alpha Leader over 31.5, 23.5 showed the ghost "Alpha Leader · The model base overlaps blocked geometry." instead of "CLICK TO DEPLOY", the click placed nothing (roster entry stayed "Alpha Leader · Reserve", Deploy · 0/8) and the status bar read "The model base overlaps blocked geometry." (interaction 5, screenshot M23-02-0005-after.png). The reason is carried on the unit's own ghost, so it names the unit. At 7abdfb7 and 6c5c475 this position was accepted at placement.
  - **Check 2 (PASSED):** The wall-clearance case behaves the same way. Alpha Scout was given a 1.4 in base (radius 0.7 + 0.06 clearance > the 0.707 in corner distance, the original D5 geometry); hovering 28.5, 17.5 beside the Operations corner (28,17) showed "Alpha Scout · The model base overlaps blocked geometry.", the click placed nothing and the roster stayed "Alpha Scout · Reserve" at 0/8 (interaction 6).
  - **Check 3 (PASSED):** No Ready setup is refused at Start. Deploying all 8 units on open ground (x 22.5–28.5 × y 19.5 / 21.5) gave "Deploy · 8/8" with "Deployment readiness · Ready" and no readiness items, and "Start battle" opened LIVE BATTLE / ROUND 1 with no refusal message (interactions 7–8).
  - Evidence: `2026-09-19T23-25-20-543Z/M23-02-*` (8 recorded interactions).
  - Diagnostics: No console, page or network diagnostics were recorded.

### M23-03 — D8 retest: objective manual dice
- **Tests:** `BUG-20260918-1641-D8-objective-manual-dice-ignored` (still failing on `6c5c475`, mission M22-08).
- **Precondition:** `verification/phase2-first-battle.json` imported and started, with the objective check pending and saved as a portable battle.
- **Related:** D8, M22-08, M16-03
- **Checks:**
  1. With the combat Rolls field empty, objective dice 1 fails the check using [1]
  2. With combat Rolls "1" and objective dice 6, the check succeeds using [6]
  3. The PHASE2-QUICKSTART flow (enter 6, Resolve objective check) still ends "Winner: Cyan"
- **Status:** PASSED
- **Result:** D8 FIXED on 2a7714a. CombatPanel now omits the combat Rolls override for objectiveInteract in the spread as well as in the computation, so the dice entered in "Objective manual dice" reach the runtime: an entered 1 fails the check and an entered 6 succeeds, both recorded as manualRolls on the resolving event. Carried forward: the first-battle fixture is finished (Winner: Cyan) with its pending-check portable save in IndexedDB.
  - **Check 1 (PASSED):** From the pending first-battle check (Scout #1 capture, saved as a portable battle), with the combat Rolls field EMPTY and Objective manual dice "1": the check FAILED — "Objective check failed.", "Objective check failed; objective state unchanged.", scores 0/0 — and the resolving event in the saved battle records manualRolls [1], rolls [1], success false (interaction 4). The entered die was used. At 6c5c475 the same case succeeded with seeded [6] and no manualRolls; at 7abdfb7 it also succeeded.
  - **Check 2 (PASSED):** With combat Rolls "1" and Objective manual dice "6": the check SUCCEEDED using the entered dice — "cyan scores 1 point(s).", outcome "Winner: Cyan", and the saved event records manualRolls [6], rolls [6], success true (interaction 5). The combat Rolls value no longer leaks into the objective check, and the objective dice are no longer discarded.
  - **Check 3 (PASSED):** PHASE2-QUICKSTART step 5 (combat Rolls cleared, Objective manual dice 6, Resolve objective check): "Objective interaction resolved.", "cyan scores 1 point(s).", "Objective payment: 1 AP", outcome "Winner: Cyan", with manualRolls [6] recorded (interaction 6) — the documented flow now works because the entered dice are used, not because seed 42 happens to roll a 6.
  - Evidence: `2026-09-19T23-25-20-543Z/M23-03-*` (6 recorded interactions).
  - Diagnostics: No console, page or network diagnostics were recorded.

### M23-04 — R1 retest: editor notices in the status bar
- **Tests:** `BUG-20260919-1515-R1-editor-notices-masked-by-battle-message` (regression introduced by `6c5c475`).
- **Precondition:** Fresh profile, board editor. The D4 checks are included because the R1 fix changes the expression that made D4's pause cue visible.
- **Related:** R1, D4, M22-04, M22-16, RUN-0011
- **Checks:**
  1. In a fresh profile, Save board shows its own notice, and a refused overlapping build shows "Structures cannot overlap…"
  2. After leaving a setup the pause cue is still visible, and "Resume current setup" restores the setup exactly (D4's checks)
  3. After a battle has run and been left, an editor action's notice is shown, not the last battle line
  4. The QA core tier returns BLD-002 and PER-001…PER-003 to PASS
- **Status:** FAILED
- **Result:** R1 is FIXED: editor notices are visible again in the status bar (save, refused overlapping build, legal build, and after a battle has run), and the automated core tier is back to 22/22. The mission FAILS on check 2 because the same change REGRESSED D4: leaving a battle SETUP now shows no pause cue at all (the status bar keeps a stale editor notice), although "Resume current setup" still restores the setup exactly. The new notice added in combat.ts leave() only covers leaving a live battle. Carried forward: test content added; setup "QA R1 setup" 8/8 paused; a battle has been started and left; camera Top down with calibration ctx.vars.cal.
  - **Check 1 (PASSED):** Fresh profile (localStorage empty at load): the status bar read the editor line "Workspace ready. Open Board to start a blank sector." — not "No active battle." as on 6c5c475. "Save board" showed "Board saved in this browser. Export JSON for a portable copy." (interaction 2). In Build mode a right-drag over the "Operations" building was refused and the status bar read "Structures cannot overlap. Place them edge to edge to join." (interaction 4; board unchanged at 8 structures). Control: a legal right-drag in free space built "Building 04" and showed "Building 04 placed · 3 × 3″" (interaction 5), then Undo restored 8 structures. Every editor notice is visible again; R1 is fixed.
  - **Check 2 (FAILED):** 🔴 D4 HAS REGRESSED with this fix. After deploying 8/8 and pressing "Back to board editor" from the SETUP (interaction 9), the status bar showed the stale editor notice "Test board examples added. Undo available." and the string "Battle paused" appeared NOWHERE in the page (screenshot M23-04-0009-after.png). D4's check 1 — a visible cue that the setup is paused and can be resumed — no longer holds; it passed on 6c5c475 (M22-04). D4 check 2 still holds: "Resume current setup" restored the setup exactly (8/8, roster identical entry-for-entry). Cause: App.tsx now renders battle.active ? battle.message : notice, so battle.message ("Battle paused. Resume to continue deployment.", set by battle.ts stop()) is unreachable while inactive, and the new editor notice added in combat.ts leave() covers only leaving a LIVE BATTLE, not leaving a setup.
  - **Check 3 (PASSED):** After a battle had run: Start battle → LIVE BATTLE / ROUND 1 with status "Initiative determined." (interaction 11); "Back to board editor" then showed the new editor notice "Battle paused. Original editor board restored." (interaction 12), i.e. a cue for the battle-leave path and not a stale battle line; and "Save board" then showed "Board saved in this browser. Export JSON for a portable copy." (interaction 13). Editor notices are shown after a battle has run.
  - **Check 4 (PASSED):** The QA core tier was re-run on this commit while the session was idle: RUN-0012 — 22 missions, 22 PASS, 0 FAIL. BLD-002, PER-001, PER-002 and PER-003 are all back to PASS (they failed on 6c5c475 in RUN-0011 with "Received string: \\"No active battle.\\""). Evidence: testing/reports/RUN-0012.md.
  - Evidence: `2026-09-19T23-25-20-543Z/M23-04-*` (13 recorded interactions).
  - Diagnostics: One warning, "THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.", logged by three.js at first load — the known library deprecation, not an application error.

---

## Retest report

**Run:** `test-results/live/2026-09-19T23-25-20-543Z` in the frozen worktree `Battleground-builder-retest-2a7714a`
(146 MB of video, screenshots, snapshots), sealed 2026-09-19T23:42:58Z. Ledger copied to
`testing/acceptance/2026-09-19-retest2/`.

**Mission counts (4 missions in B23):**

| PASSED | FAILED | BLOCKED | NOT RUN |
| --- | --- | --- | --- |
| **2** | **2** | **0** | **0** |

**Outcomes:**

| # | Verdict on `2a7714a` | Mission | Summary |
| --- | --- | --- | --- |
| D5 | ✅ **FIXED** | M23-02 | Water and wall-clearance positions are now refused **at placement** — the ghost reads "<unit> · The model base overlaps blocked geometry.", nothing is placed, and a legal Ready setup still starts |
| D8 | ✅ **FIXED** | M23-03 | Entered objective dice are used: 1 fails the check (`manualRolls [1]`), 6 succeeds (`manualRolls [6]`), and the quickstart flow still ends "Winner: Cyan" |
| R1 | ✅ **FIXED** | M23-04 (checks 1, 3, 4) | Editor notices are visible again — save, refused overlapping build ("Structures cannot overlap…"), legal build, and after a battle has run. The core tier is back to **22/22** (RUN-0012) |
| D3 | 🟠 **PARTLY FIXED — still open** | M23-01 | The new `runtime &&` guard works in a clean page session, but `combat.leave()` never clears `combat.runtime`, so once any battle has been started and left, empty-ground clicks select the first placed unit again |
| **D4** | 🔴 **REGRESSED (reopened)** | M23-04 check 2 | Leaving a battle **setup** now shows no pause cue at all; the status bar keeps a stale editor notice. "Resume current setup" still restores the setup exactly |

**Automated suites on `2a7714a`:**

| Suite | Result |
| --- | --- |
| Vitest (`npm test`) | **426 passed**, 55 files |
| Python (`py -3.13 -m unittest discover -s simulation`) | **16 passed** |
| QA core tier (`node testing/scripts/run.mjs --tier core`) | **22 passed, 0 failed** (RUN-0012) — BLD-002 and PER-001…003 are back to PASS |

**The two remaining items are one line of code each in different directions:**

- **D3** — `combat.leave()` (`src/state/combat.ts:80-87`) pauses and resets `useBattle` but leaves `runtime` in place. Either
  clear it there, or gate `CombatPanel.tsx:123` on the live battle's status rather than on the presence of a runtime.
- **D4** — `App.tsx:23` is back to `battle.active ? battle.message : notice`, which is what makes editor notices work
  again, so the setup-leave path needs its own editor notice, exactly as `combat.leave()` now sets one for the
  battle-leave path (`combat.ts:85`). `battle.ts` `stop()` sets only `battle.message`, which is unreachable while inactive.

**Recommendation:** still not ready for release acceptance, but much closer — D5, D8 and R1 are verified fixed, and the
only open items are D3 (partial) and D4 (reopened), plus the pre-existing D16 from round 1.
