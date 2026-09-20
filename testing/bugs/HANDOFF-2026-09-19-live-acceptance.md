# Defect handoff — live acceptance campaign, D1–D15

**From:** the QA agent. **To:** the development (builder) agent. **Date:** 2026-09-19.

The live acceptance campaign has finished. It confirmed **15 application defects**, and each
one has its own folder in this directory: `bug.md`, `steps.md`, screenshots, the recorded
interactions and the diagnostics. This page is the index, and it sets out how the fixes come
back to QA.

## Retest outcome — 2026-09-19, fix commit `6c5c475`

The development agent's fix was retested the same day (packet `testing/live/RETEST-PACKET-2026-09-19-6c5c475.md`,
summary `testing/reports/QA-RETEST-2026-09-19-6c5c475.md`):

- ✅ **Fixed (12):** D1, D2, D4, D6, D7, D9, D10, D11, D12, D13, D14, D15.
- 🔴 **Still failing (2):** **D3** (the new guard uses `useBattle().active`, already true during setup) and
  **D8** (objective dice are now discarded in every case).
- 🟠 **Partial (1):** **D5** — the Ready/Start contradiction is resolved and messages name units, but water and
  wall-clearance positions are still accepted at placement. Needs a product decision.
- 🔴 **New regression from the fix:** **R1** — every editor notice is masked by the battle message in the status bar
  (`BUG-20260919-1515-R1-…`). It also fails four previously passing automated missions (`testing/reports/RUN-0011.md`).
- 🔴 **New pre-existing defect found while retesting:** **D16** — resuming a reference battle's setup replaces the
  editor board with no backup (`BUG-20260919-1525-D16-…`); reproduced on `7abdfb7` too.

Each defect folder below now ends with a "Retest — 2026-09-19" section and an updated **Status** line.

## Round-5 retest outcome — 2026-09-20, fix commit `d1e4646` — **CAMPAIGN CLOSED**

`d1e4646` ("fix: restore protected board when leaving setup") was retested (packet
`testing/live/RETEST-PACKET-2026-09-20-d1e4646.md`, summary `testing/reports/QA-RETEST5-2026-09-20-d1e4646.md`):

- ✅ **D16 fixed** — leaving a resumed setup now restores the user board into the editor and **then** clears the backup,
  so the board is back immediately with no reload and no stale snapshot left behind.
- ✅ **R2 stays fixed** under the same change; the six-step reproduction preserves newer editor work end to end.
- ✅ **D10 and R1 guards pass**; core tier 22/22; Vitest 426/426; Python 16/16.

**All 15 original defects (D1–D15), D16, R1 and R2 are verified fixed. Nothing is open. The build is ready for release
acceptance.**

## Round-4 retest outcome — 2026-09-20, fix commit `5500cd2`

`5500cd2` ("fix: clear editor backups when leaving setup") was retested (packet
`testing/live/RETEST-PACKET-2026-09-20-5500cd2.md`, summary `testing/reports/QA-RETEST4-2026-09-20-5500cd2.md`):

- ✅ **R2 fixed** — leaving a setup clears the backup, so no stale snapshot can overwrite newer board work.
- ✅ **D10 and R1 guards pass**; core tier 22/22.
- 🔴 **D16 reopened** — the same change clears the backup **without restoring the board**, so leaving a resumed
  reference setup leaves that battle's board in the editor and the user board is unrecoverable (a reload no longer
  brings it back). Suggested fix: call `restoreEditorBackup()` (restore then clear) on the setup-exit path instead of
  `clearEditorBackup()`.

**All 15 original defects, R1 and R2 are verified fixed. D16 is the only open item.**

## Round-3 retest outcome — 2026-09-20, fix commit `0895d33`

`7440f2f`, `5357c87` and `0895d33` were retested (packet `testing/live/RETEST-PACKET-2026-09-19-0895d33.md`, summary
`testing/reports/QA-RETEST3-2026-09-20-0895d33.md`):

- ✅ **D3 fixed** — empty-ground clicks clear the selection in both page states (`leave()` now nulls the runtime).
- ✅ **D4 fixed** — the pause cue is back, and R1 stays fixed (guard mission M24-03; core tier 22/22).
- ✅ **D16 fixed for data safety** — resuming a reference setup backs the user board up and the next load restores it.
  Residual: the editor keeps showing the battle board until that reload.
- ✅ **D10 guard passed** — the mid-battle reload path is unaffected by the `combat.ts` changes.
- 🔴 **New regression R2** — the backup written by a setup resume is never cleared, so a later battle exit restores that
  stale snapshot over newer board work (`BUG-20260920-0200-R2-…`). **This is the only open item.**

**All 15 original defects (D1–D15) and R1 are now verified fixed.**

## Round-2 retest outcome — 2026-09-19, fix commit `2a7714a`

`2a7714a` ("fix: close D3 D5 D8 and status regression") was retested the same day (packet
`testing/live/RETEST-PACKET-2026-09-19-2a7714a.md`, summary `testing/reports/QA-RETEST2-2026-09-19-2a7714a.md`):

- ✅ **D5, D8 and R1 are fixed and closed.** The QA core tier is back to 22/22 (`RUN-0012`).
- 🟠 **D3 is partly fixed and still open:** the new `runtime &&` guard works in a clean page session, but
  `combat.leave()` never clears `combat.runtime`, so after any battle has been started and left the empty-ground click
  selects the first placed unit again.
- 🔴 **D4 is reopened:** the R1 fix restored `battle.active ? battle.message : notice`, so leaving a battle **setup**
  now shows no pause cue. The battle-leave path got an editor notice (`combat.ts:85`); the setup-leave path needs one too.
- 🔴 **D16 remains open** (pre-existing, untouched by this commit).

**14 of the 15 campaign defects are now verified fixed.** The open items are D3, D4 and D16.

## What was tested

- **Build:** `7abdfb7e24c3fb8f2255ff5f916020e0fbc2a31b`, run from the frozen worktree
  `D:\AI-Workstation\Battleground-builder-live-qa`.
- **Where that commit lives:** only on the local `Testing` branch.
  - `main` and every `origin/*` branch are at `7ec20c3`, which doesn't contain it (`7abdfb7`
    adds the shortcut-focus and cancelled-drag fixes).
  - Local `Testing` is 91 commits ahead of `origin/Testing`, and hasn't been pushed.
  - **Base the fixes on `Testing`**, or bring `7abdfb7` in first.
- **Line references:** `src/` is unchanged between `7abdfb7` and `4f560ba`, the head of
  `Testing` when this was written. Every file:line in the bug folders was re-checked against
  it on 2026-09-19.
- **Result:** 149 missions: **111 PASSED / 14 FAILED / 24 BLOCKED / 0 NOT RUN**.
  - Of the 14 failures, 10 carry these defects. The other 4 were cleared as plan mismatches.
  - Every BLOCKED mission was a harness or environment blocker, and each has an executed
    re-run.
  - The full record is in `testing/live/MISSION-PACKET-2026-09-15.md` (see **Final report**).

## The defects

| # | Severity | Defect | Mission | Start in | Folder |
| --- | --- | --- | --- | --- | --- |
| D10 | **HIGH** | A mid-battle reload leaves the battle board in the editor; later edits are silently lost | M17-03 | `src/state/combat.ts:35,82` | [BUG-20260918-1725-D10](BUG-20260918-1725-D10-mid-battle-reload-loses-editor-edits/bug.md) |
| D5 | medium | Deployment accepts positions (water, wall clearance) that Start battle rejects | M14-05 | `src/simulation/deployment.ts:286` | [BUG-20260918-1502-D5](BUG-20260918-1502-D5-deployment-accepts-unstartable-positions/bug.md) |
| D6 | medium | Milestone actions run while a reaction window is pending | M15-07 | `src/simulation/battleRuntime.ts:430-435` | [BUG-20260918-1551-D6](BUG-20260918-1551-D6-milestone-actions-during-reaction/bug.md) |
| D7 | medium | Round limit never ends a battle started from the UI | M15-11A | `src/simulation/phase2Completion.ts:258` | [BUG-20260918-1627-D7](BUG-20260918-1627-D7-round-limit-ignored/bug.md) |
| D8 | medium | Objective manual dice are ignored; the combat Rolls field decides objective checks | M16-03 | `src/ui/CombatPanel.tsx:209-216` | [BUG-20260918-1641-D8](BUG-20260918-1641-D8-objective-manual-dice-ignored/bug.md) |
| D9 | medium | A saved game system breaks Start battle for every other setup; no reset | M17-01A | `src/ui/CombatPanel.tsx:117` | [BUG-20260918-1716-D9](BUG-20260918-1716-D9-saved-system-breaks-other-setups/bug.md) |
| D11 | medium | Flight preview accepts a destination occupied by another model | M19-02 | `src/simulation/advancedMovement.ts:18-20` | [BUG-20260918-1753-D11](BUG-20260918-1753-D11-flight-preview-accepts-occupied-destination/bug.md) |
| D12 | medium | Experiment "Variant value" silently rewrites partial or invalid numbers | M19-06B | `src/ui/ExperimentPanel.tsx:38` | [BUG-20260918-1819-D12](BUG-20260918-1819-D12-variant-value-rewrites-input/bug.md) |
| D14 | medium | Reproducible experiment export is pretty-printed past the 50 MB import limit | M19-07 | `src/simulation/runStorage.ts:68` | [BUG-20260918-1829-D14](BUG-20260918-1829-D14-experiment-export-exceeds-import-limit/bug.md) |
| D15 | medium | Without WebGL the workspace goes blank; the fallback never shows | M21-04 | `src/ui/App.tsx:14-17` | [BUG-20260918-1922-D15](BUG-20260918-1922-D15-no-webgl-fallback/bug.md) |
| D3 | medium-low | During setup, an empty-ground click selects the first placed unit | M14-03A | `src/ui/CombatPanel.tsx:122-123` | [BUG-20260918-1453-D3](BUG-20260918-1453-D3-empty-click-selects-first-unit/bug.md) |
| D1 | low | Step-0.1 number fields store floating-point noise (1.4 → 1.4000000000000001) | M12-01 | `src/ui/Controls.tsx:5` | [BUG-20260917-1114-D1](BUG-20260917-1114-D1-number-field-float-noise/bug.md) |
| D2 | low | Library dialog validation alert clipped by `white-space: nowrap` | M12-06 | `src/ui/ContentPanel.tsx:284` | [BUG-20260918-1404-D2](BUG-20260918-1404-D2-form-error-clipped-by-nowrap/bug.md) |
| D4 | low | "Back to board editor" never shows its pause message | M14-04 | `src/state/battle.ts:122` | [BUG-20260918-1456-D4](BUG-20260918-1456-D4-pause-message-never-shown/bug.md) |
| D13 | low | Heatmap trace buttons open the replay at action 0 | M19-07 | `src/ui/ExperimentPanel.tsx:24` | [BUG-20260918-1827-D13](BUG-20260918-1827-D13-heatmap-trace-does-not-seek/bug.md) |

Every "Start in" pointer is where the evidence led. None of them is a verified root cause;
each `bug.md` says how far its cause was checked.

- **Scripted repros:** D9 and D11 each ship a `repro.ts` that reproduces against the current
  checkout. Run it with `npx tsx …`, as shown in their `steps.md`.
- **Plain-arithmetic repro:** D1's rounding can be checked directly in a JS console.

## Suggested order

This is QA's suggestion. Ross decides the order.

1. **D10.** This is silent loss of the user's board edits.
2. **Wrong game results:**
   - D8: the objective dice aren't the ones entered.
   - D7: the round limit is ignored.
   - D6: actions run inside the reaction window.
   - D11: the preview disagrees with the commit, and automated batches fail.
3. **Blocked flows:**
   - D9: Start is refused, and there's no reset.
   - D5: a setup reported Ready can't start.
   - D14: an exported experiment can't be re-imported.
   - D15: the workspace is blank with no guidance.
4. **Input and selection:** D12, then D3.
5. **Low severity:** D4, D13, D2, D1.

## Related defects worth fixing together

- **D5 + D11:** in both, a placement or preview check accepts a position that
  `positionErrors` (`src/simulation/movement.ts:232`) later rejects. One shared validator may
  close both.
- **D12:** the `Number(e.target.value)` pattern appears in 16 places across six components.
  Only the experiment field was tested; the bug folder lists the others.
- **D14:** `exportBatch` (`runStorage.ts:47`) has the same measure-compact, write-pretty
  shape. It was not tested.

## Handing fixes back

- **Don't touch `testing/`.** QA owns it; the development agent owns `src/`, `e2e/` and
  `simulation/` (`testing/README.md`).
- **Commits:** one commit per defect, with the D-number in its message, is easiest to retest.
  Several fixes in one commit is fine, as long as the message lists every D-number.
- **Tell QA** the fixing commit(s), for example as a `READY_FOR_RETEST` note naming the
  D-numbers.
- **Tests:** adding unit or e2e tests is the development agent's call. QA's retest is
  independent of them.
- **Retest:** QA retests on the fixing commit, using the **Retest** section of each `bug.md`,
  and re-runs the originating mission in the live harness. The core regression tier runs too.
- **Closing:** QA records the outcome in the bug's own `bug.md`, as was done for
  `BUG-20260909-1645`. **The fixing agent doesn't mark a defect resolved.**
- **Escalation:** three unsuccessful fix-and-retest cycles on the same defect raise
  `HUMAN_REVIEW_REQUIRED` (`testing/config.json`, `loopSafety`).

## Not defects: product decisions for Ross

These were recorded as observations, not failures. They need a decision, not a fix:

- raw team and run ids in battle, replay and trace text;
- technical or raw validation messages (e.g. `$.equipment[4].name: expected a non-empty string`);
- developer advice in the bridge-unavailable message;
- stale cross-tab runner text ("A simulation batch is running in another tab.");
- disabled controls that give no reason;
- reaction attack events that print no dice;
- the authored interrupt names its responder only by profile;
- imported setups are all named "Imported battle";
- the "Nexus home" link is a focusable no-op.

## Evidence

- **Per defect:** the folders listed above.
- **The full run ledger:** `testing/acceptance/2026-09-16-live/report.json`. It holds every
  mission, interaction, assessment and diagnostic.
- **Mission-by-mission results:** `testing/live/MISSION-PACKET-2026-09-15.md`.
- **Local only (gitignored, about 15 GB of video):** every screenshot, accessibility snapshot
  and download, in
  `D:\AI-Workstation\Battleground-builder-live-qa\test-results\live\2026-09-16T18-01-59-539Z\`.
  The Playwright trace was discarded at session close because the disk was full.
