"""Append the retest outcome to each D1-D15 bug.md and update its Status line."""
import pathlib, re

BUGS = pathlib.Path(r"D:/AI-Workstation/Battleground builder/testing/bugs")
COMMON = ("Retested on `6c5c475` (\"fix: resolve live acceptance defects D1-D15\") in the frozen worktree "
          "`Battleground-builder-retest-6c5c475`, production preview `127.0.0.1:5231`, visible Chrome at 1440×900, "
          "fresh profile. Retest packet: `testing/live/RETEST-PACKET-2026-09-19-6c5c475.md`. "
          "Evidence: `retest-2026-09-19/` in this folder and the sealed ledger "
          "`testing/acceptance/2026-09-19-retest/report.json`.")

D = {}
D["D1"] = ("*D1-number-field*", "✅ **RESOLVED** — fixed in `6c5c475`, verified by QA retest M22-01A on 2026-09-19", """
**Mission M22-01A — PASSED. D1 is fixed.**

- Typing 1.4, 0.3, 0.7 and 2.3 key by key into the step-0.1 **Base diameter** field (Edit Unit, Alpha Scout) and
  saving stored and redisplayed each value **exactly**; the screenshot `retest-2026-09-19/screenshots/M22-01A-0006-after.png`
  shows "1.4 in". At `7abdfb7` the same 1.4 produced `1.4000000000000001`.
- Off-step 1.25 still rounds to 1.3, in the field and in storage.
- `Controls.tsx` now rounds the stepped product through `Number(snapped.toPrecision(12))`.
- **Note:** values stored with noise before the fix keep it; this retest created fresh values only.

**Closed by QA.**""")
D["D2"] = ("*D2-form-error*", "✅ **RESOLVED** — fixed in `6c5c475`, verified by QA retest M22-02 on 2026-09-19", """
**Mission M22-02 — PASSED. D2 is fixed.**

- Equipment dialog, blank Item name, Save at 1440×900: the alert renders on its own full-width row below Save/Close,
  1036 px wide with `scrollWidth` 1036 (the text fits), `white-space: normal`, wholly inside the dialog. Nothing in the
  dialog scrolls horizontally. At `7abdfb7` it was 285 px wide with 384 px of text, clipped at "…expected a non-emp".
- The Unit dialog behaves the same way.
- The alert still takes focus and the invalid draft is kept (Equipment cost 7, Unit cost 12 preserved; storage unchanged).
- Fix: `src/ui/interface.css` gives `[role="alert"]` in `.authoring-form .button-pair` `flex: 1 0 100%` and normal wrapping.
- **Unchanged, product decision:** the message is still a raw data path (`$.equipment[2].name`).

**Closed by QA.**""")
D["D3"] = ("*D3-empty-click*", "🔴 **OPEN** — NOT fixed by `6c5c475`; QA retest M22-03 reproduced it on 2026-09-19", """
**Mission M22-03 — FAILED. D3 still reproduces.**

- During setup (8/8 deployed, Battle panel open) an empty-ground click still selects the **first placed unit**
  (Alpha Leader) instead of clearing the selection. Reproduced at three separate empty cells — 32,8; 31,26; 30,14 —
  and it persisted 800 ms later each time. Screenshot `retest-2026-09-19/screenshots/M22-03-0004-after.png` shows the
  cursor on empty ground with Alpha Leader selected.
- ⚠️ HOLD → 🔴 CONFIRMED: all three cells were bare canvas (`elementFromPoint` = CANVAS) far from any token, and the
  original control still holds — with the Battle panel closed (CombatPanel unmounted) the click clears the selection
  and it stays clear; reopening the panel immediately selects Alpha Leader again.
- **Why the fix misses:** `CombatPanel.tsx:123` now reads `if (battleActive && first && !selectedId) select(first.id)`,
  but `battleActive` is `useBattle(s => s.active)` (`CombatPanel.tsx:71`), which is **already true during setup**
  (`battle.ts` `begin()` sets `active: true`). The guard therefore does not exclude the setup phase.
- **Suggested direction (updated):** gate on the live battle runtime rather than `battle.active` — for example
  `combat.runtime`/`active.status === 'playing'` — or only auto-select on first mount when nothing has been selected yet.
- Unaffected and still correct: token clicks select their own unit, and live-battle selection is unchanged.""")
D["D4"] = ("*D4-pause-message*", "✅ **RESOLVED** — fixed in `6c5c475` (QA retest M22-04 checks 1–2), but the fix introduced regression **R1**", """
**Mission M22-04 — checks 1 and 2 PASSED (D4 itself is fixed); the mission FAILED on check 3 because of a new regression.**

- After "Back to board editor" during setup the status bar now reads **"Battle paused. Resume to continue deployment."**
  (also in its `title`) — screenshot `retest-2026-09-19/screenshots/M22-04-0012-after.png`. At `7abdfb7` the text appeared nowhere.
- "Resume current setup" restores the setup exactly (8/8, identical roster entries).
- Residual, unchanged: the inactive panel's progress line still reads "Select teams below to begin."
- 🔴 **New regression R1** from the same change: `App.tsx` now renders `battle.active ? battle.message : battle.message || notice`,
  and `battle.message` is never empty (`battle.ts:50` starts it as "No active battle."), so the status bar always shows a
  battle line in the editor and **every editor notice is masked**. See
  `testing/bugs/BUG-20260919-1515-R1-editor-notices-masked-by-battle-message/`.""")
D["D5"] = ("*D5-deployment-accepts*", "🟠 **PARTIAL** — `6c5c475` resolves the Ready/Start contradiction, but the retest criterion is not met (QA retest M22-05A, 2026-09-19)", """
**Mission M22-05A — checks 1 and 2 FAILED, check 3 PASSED. D5 is partially fixed.**

- **Still accepted at placement:** a unit hovered over water (31.5, 23.5) shows "CLICK TO DEPLOY" and the click places it
  ("Unit placed."); the same holds for a 1.3 in base at 28.5, 17.5 — 0.707 in from the Operations corner, inside the
  base + 0.06 in clearance. So neither position is refused at placement, and neither battle starts with the unit there.
- **What did improve:** Deployment readiness now reports **"2 to check"** and names the units —
  "Alpha Leader: The model base overlaps blocked geometry.", "Alpha Scout: …" — and Start battle refuses with the same
  unit-named text instead of `$.units[1].position` (screenshot `retest-2026-09-19/screenshots/M22-05A-0014-after.png`).
  Control: moving both units to open ground turns readiness to **Ready** and Start opens LIVE BATTLE. **No setup reported
  as Ready is refused at Start any more**, which was the core contradiction.
- **Source:** `placeUnit` (`deployment.ts:306`) only refuses `positionErrors` matching `/inside|surface/`, so
  "overlaps blocked geometry" passes placement; `deploymentReadiness` adds the per-unit issue instead.
- **Decision needed from Ross:** if readiness-time flagging is accepted instead of placement-time refusal, D5 can be
  closed as a product decision. As written, the retest criterion ("refused at placement with a unit-named reason, or the
  battle starts") is not met.""")
D["D6"] = ("*D6-milestone-actions*", "✅ **RESOLVED** — fixed in `6c5c475`, verified by QA retest M22-06 on 2026-09-19", """
**Mission M22-06 — PASSED. D6 is fixed.**

- With "REACTION / 1 OF 4" pending, **all 13** milestone actions that remain enabled were pressed one at a time —
  Rest / recover, Grant, Drain, Transfer, Execute Support, Use item, Reload, Select, Start sequence, Trigger morale,
  Fail morale, Rally, Complete retreat — and **every one was refused** with "Resolve the pending reaction window first."
  The event log stayed at 2 entries, Latest event stayed "move resolved.", and the window stayed at 1 OF 4.
  At `7abdfb7`, Rest / recover was accepted and logged "recover processed."
- Pass reaction and Return fire still resolve the window (4 responders, then End turn re-enabled).
- The reference battle's **authored Overwatch interrupt** still opens and resolves (Resolve reaction, then Pass, then the
  Jump revalidates and resumes), so the new guard does not block `interruptChoice`.
- **Residual UX (criterion allows "disabled or refused"):** those controls stay enabled and are refused only at runtime,
  as a status line rather than an alert.

**Closed by QA.**""")
D["D7"] = ("*D7-round-limit*", "✅ **RESOLVED** — fixed in `6c5c475`, verified by QA retest M22-07 on 2026-09-19", """
**Mission M22-07 — PASSED. D7 is fixed.**

- Round limit 2, whole team, seed 7: End turn went R1 Bravo → R1 Alpha → R2 Bravo → R2 Alpha, and completing round 2
  **finished the battle** — "Battle finished in a draw.", End turn disabled
  (screenshot `retest-2026-09-19/screenshots/M22-07-0007-after.png`). At `7abdfb7` the same setting ran on to round 8.
- Points to win still ends a battle: Alpha Leader's Capture scored 1 and ended it with "Winner: Team Alpha".
- Fix: `startBattle` passes `rules.roundLimit` into `defaultPhase2Configuration` (`phase2Completion.ts:254-258`).
- **Cosmetic:** the header counter reads ROUND 3 at the finish, i.e. it advances before the limit check ends the battle.

**Closed by QA.**""")
D["D8"] = ("*D8-objective-manual-dice*", "🔴 **OPEN** — NOT fixed by `6c5c475`; QA retest M22-08 found the dice are now ignored in every case", """
**Mission M22-08 — checks 1 and 2 FAILED, check 3 PASSED. D8 still fails, by a new route.**

- From the pending first-battle check, with the combat **Rolls** field empty and **Objective manual dice "1"**, the check
  **succeeded** and the saved resolving event records seeded rolls `[6]` (seed 42) with **no `manualRolls`**. The entered 1
  was ignored; at `7abdfb7` this case was also wrong, but for the opposite reason.
- With combat Rolls "1" and objective dice 6 the check succeeded with `[6]` and no `manualRolls` — so the combat field no
  longer overrides the objective check (a real improvement), but the **entered dice are still discarded**.
- The PHASE2-QUICKSTART flow still ends "Winner: Cyan" — only because seed 42's first die is a 6.
- **Why:** the wrapper at `CombatPanel.tsx:209-216` computes
  `manualRolls = ("manualRolls" in action && action.type !== 'objectiveInteract') ? parseRolls(manual) : undefined`
  and then spreads `{ manualRolls }` into **every** action carrying the key, so an `objectiveInteract` action's own dice
  from `Phase2BattleControls.tsx:22` are overwritten with `undefined` (seeded). The runtime would honour them
  (`battleRuntime.ts:422`).
- **Suggested direction (updated):** only spread `manualRolls` when the wrapper actually computed one, e.g. omit the key
  for `objectiveInteract` and let the action's own value through, or pass `Phase2BattleControls` the raw `combat.dispatch`.""")
D["D9"] = ("*D9-saved-system*", "✅ **RESOLVED** — fixed in `6c5c475`, verified by QA retest M22-09 on 2026-09-19", """
**Mission M22-09 — PASSED. D9 is fixed.**

- After Save system on setup A (reference setup; package renamed "QA Retest system A", stored with
  `nexus.manual-mechanics.setup` = that setup's id), a **new library setup B** with different stats
  (`example.stat.*`) deployed 8/8, showed the **default** package in its authoring dialog, and **started** —
  no "references a missing stat" refusal. At `7abdfb7` Start was refused for every other setup.
- The saving setup keeps its system across leave/resume (package "QA Retest system A2" still shown after returning).
- The scripted repro is unchanged (`saved system -> refused`, `default system -> started`), as expected: it passes the
  foreign system to the engine directly, while the fix is in the UI's choice of system.
- **Observations for Ross (not D9 criteria):**
  1. the saved system is keyed to a setup id that reference battles regenerate on every load
     (`setupFromTeams` → `crypto.randomUUID()`), so a system saved while working in a reference battle is silently not
     applied the next time that reference is loaded;
  2. only one saved system exists at a time — saving for another setup replaces it;
  3. there is still no "Reset to default system" control.

**Closed by QA.**""")
D["D10"] = ("*D10-mid-battle-reload*", "✅ **RESOLVED** — fixed in `6c5c475`, verified by QA retest M22-10 on 2026-09-19", """
**Mission M22-10 — PASSED. D10, the campaign's only HIGH defect, is fixed.**

- With a reference battle live (editor draft = the 18 × 18 battle board, backup = the user board), a **page reload** now
  opens the board editor showing the **pre-battle board** — "QA Retest D10 edited", 36 × 36, key-for-key identical — and
  the backup key is cleared (screenshot `retest-2026-09-19/screenshots/M22-10-0004-after.png`).
- An edit made after that reload ("QA Retest D10 after-reload edit") **survives** the next battle round trip; at
  `7abdfb7` it was silently replaced by the stale backup.
- The normal path is still exact: entering and leaving restores the board key-for-key and an edit survives a round trip.
- Fix: `combat.ts` adds `restoreEditorBackup()` and runs it on load when no battle is active.
- **Not covered by D10 and still open:** resuming a *reference battle's setup* replaces the editor board with no backup —
  see `testing/bugs/BUG-20260919-1525-D16-resume-reference-setup-loses-editor-board/` (pre-existing, also at `7abdfb7`).

**Closed by QA.**""")
D["D11"] = ("*D11-flight-preview*", "✅ **RESOLVED** — fixed in `6c5c475`, verified by QA retest M22-11 on 2026-09-19", """
**Mission M22-11 — PASSED. D11 is fixed.**

- **Scripted repro** (run exactly as documented): flight to 9,9 and to 7.75,9 are now **illegal** —
  "Destination overlaps another model (amber:unit:1:amber-scout)." / "(amber:unit:2:amber-scout)." — while 5,5 stays legal.
- **In the UI:** Flight to 16,4 (Amber Scout #4's base) previews "Destination overlaps another model…" with
  **Commit Flight disabled**; Flight to free ground at 13,6 previews "landing valid" with Commit enabled.
- **In automation:** batch "QA Retest D11" (seeds 11–14) finished the queue with **seed 13 finished (146 actions)** and no
  run failing with the overlap error. At `7abdfb7` seed 13 ended "failed" with
  "Invalid battle setup: $.units[1].position: The model base overlaps blocked geometry."
- Fix: `clearanceErrors` now runs `footprintOverlaps` against other models at the same elevation (`advancedMovement.ts:19`).
- **Unchanged, product decision:** the reason names raw unit ids.

**Closed by QA.**""")
D["D12"] = ("*D12-variant-value*", "✅ **RESOLVED** — fixed in `6c5c475`, verified by QA retest M22-12 on 2026-09-19", """
**Mission M22-12 — PASSED. D12 is fixed.**

- "1e999" typed key by key leaves the field empty (the number input rejects the overflow) and Save is refused with
  **"Variant value must be a finite number."**, storing nothing. "-" and an empty field are refused the same way.
  At `7abdfb7` each invalid entry silently became "0" and typing continued after it, so "1e999" saved 999.
- "2.5" is kept as typed and stored as 2.5. "-1" is now **kept as typed** (at `7abdfb7` it became "01" → 1) and refused
  by a stated rule: "Invalid battle mechanics or damage rules."
- Fix: `ExperimentPanel` keeps the raw string in state and validates on save.
- **Not covered:** the same `Number(e.target.value)` pattern remains in the automation, batch, inspector, display and
  replay number fields — only `ExperimentPanel` was changed in `6c5c475`.

**Closed by QA.**""")
D["D13"] = ("*D13-heatmap-trace*", "✅ **RESOLVED** — fixed in `6c5c475`, verified by QA retest M22-13A on 2026-09-19", """
**Mission M22-13A — PASSED. D13 is fixed.**

- On experiment "QA Retest D13" (damage 1 → 2, seeds 1–12, both sides run, 3 completed pairs), the heatmap trace button
  **"Run 98338e9d-…:1 · action 75 · height 0"** opened the replay at **"Action 75 / 84"** — slider value 75, max 84
  (screenshot `retest-2026-09-19/screenshots/M22-13A-0006-after.png`). At `7abdfb7` it opened at "Action 0 / 84".
- Fix: the heatmap passes the step through `onReplay(runId, step)` and `ReplayDialog` accepts `initialStep`.
- **Unchanged, product decision:** trace buttons label runs by raw id.

**Closed by QA.**""")
D["D14"] = ("*D14-experiment-export*", "✅ **RESOLVED** — fixed in `6c5c475`, verified by QA retest M22-14 on 2026-09-19", """
**Mission M22-14 — PASSED. D14 is fixed.**

- "Export reproducible experiment" for the 12-seed experiment downloaded **26.29 MB** (26,288,752 bytes), under the
  50 MB import limit; at `7abdfb7` the equivalent export was 68.2 MB because it was pretty-printed while the limit was
  checked on compact JSON.
- Importing it on the second local origin `http://localhost:5231` reported **"Archive imported. Choose the saved batch or
  reopen experiments."** and stored the experiment plus both batches (the origin started empty).
- "Export batch records" (5.59 MB) also imports there — the batch and its 4 runs are stored and listed.
- Fix: `runStorage.ts` returns compact JSON from both `exportExperiment` and `exportBatch`.
- **Observations for Ross (not D14 criteria):** re-importing an already-stored archive reports "Simulation storage failed;
  last committed checkpoint retained." rather than a duplicate-identity refusal; and after importing an experiment the
  "Saved experiment" select stays empty until the page is reloaded.

**Closed by QA.**""")
D["D15"] = ("*D15-no-webgl*", "✅ **RESOLVED** — fixed in `6c5c475`, verified by QA retest M22-15 on 2026-09-19", """
**Mission M22-15 — PASSED. D15 is fixed.**

- In a separate Chrome launched with `--disable-webgl --disable-webgl2 --disable-3d-apis` (both contexts null), the app
  now renders the fallback: **"The 3D workspace could not start"**, the hint, and a **"Reload workspace"** button, with no
  canvas mounted and **no console or page errors** (screenshot `retest-2026-09-19/screenshots/M22-15-webgl-off.png`).
  At `7abdfb7` the 3D area was blank black, the status bar said "Workspace ready…", and an uncaught
  "THREE.WebGLRenderer: Error creating WebGL context." went to the console.
- "Reload workspace" works, and the Board and Library panels remain usable in that browser.
- Control: in the WebGL-capable test browser there is no fallback and the board renders (1365 × 788 canvas with a live context).
- Fix: `CanvasBoundary.componentDidMount` probes `webgl2`/`webgl` before mounting the renderer (`App.tsx:17`).

**Closed by QA.**""")

for dn, (glob, status, body) in D.items():
    folders = list(BUGS.glob(glob))
    assert len(folders) == 1, (dn, folders)
    p = folders[0] / "bug.md"
    text = p.read_text(encoding="utf8")
    text = re.sub(r"\| \*\*Status\*\* \| .*? \|", "| **Status** | " + status + " |", text, count=1)
    if "## Retest — 2026-09-19" in text:
        text = text.split("\n---\n\n## Retest — 2026-09-19")[0]
    text = text.rstrip() + "\n\n---\n\n## Retest — 2026-09-19, against `6c5c475`\n\n" + COMMON + "\n" + body.rstrip() + "\n"
    p.write_text(text, encoding="utf8")
    print(dn, "updated", folders[0].name)
