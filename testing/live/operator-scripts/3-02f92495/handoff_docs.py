"""Write bug.md and steps.md for D1-D15 into the folders built by handoff_evidence.py."""
import json, pathlib, re

SCRATCH = pathlib.Path(r"C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad")
BUGS = pathlib.Path(r"D:/AI-Workstation/Battleground builder/testing/bugs")
INDEX = json.load(open(SCRATCH / "handoff_index.json", encoding="utf8"))

PACKET = "`testing/live/MISSION-PACKET-2026-09-15.md`"
DRIVER = "Project live harness `testing/live/session.mjs`, headed Google Chrome 153.0.8010.48, 1440×900, production preview `http://127.0.0.1:5231`"
COMMIT = "`7abdfb7` (local `Testing` branch; not on `main`). `src/` is unchanged at `4f560ba`, so every line reference below is current."

D = {}

D["D1"] = dict(
title="Step-0.1 number fields store and show floating-point noise",
severity="low",
mission="M12-01 (Unit profiles), check 2",
subsystem="Shared `NumberField` control — `src/ui/Controls.tsx:5` (`commit`)",
observed=r"""
Typing **1.4** into the step-0.1 **Base diameter** field of Edit Unit ("QA Ranger") and
pressing Save showed **`1.4000000000000001`** in the field, and the profile was saved with
`baseDiameter: 1.4000000000000001`. Reopening Edit shows **"1.4000000000000001 in"**.

The harness typed exactly `1.4`. See `screenshots/M12-01-0008-after.png`.
""",
expected=r"""
Not written down anywhere. 1.4 is on the field's own step (0.1), so the value the user typed
is the value one would expect to be stored and shown. QA is recording the mismatch, not
prescribing a rounding policy.
""",
cause=r"""
**Verified by direct evaluation; not fix-tested.** `commit()` stores
`Math.round(n/step)*step`. In IEEE-754, `14 * 0.1 === 1.4000000000000001`.

The same expression gives 0.3 → `0.30000000000000004`, 0.7 → `0.7000000000000001` and
2.3 → `2.3000000000000003`, while 1.5, 2.5 and 1.1 come out exact.
""",
notes=r"""
- **Scope:** every `NumberField` with a fractional step can store noise. That includes base
  size, silhouette, point costs, slot costs, range bands and more. Only Base diameter was
  exercised live.
- **Suggested direction:** round the product to the step's decimal places, e.g.
  `Number((Math.round(n / step) * step).toFixed(decimals))`, with `decimals` derived from `step`.
- **Existing data:** values saved before a fix keep their noise. Fixing `commit()` alone won't
  change what the field shows for those records.
- An off-step entry is *meant* to round: 1.25 → 1.3 was correct, and was an operator error
  in the first attempt.
""",
retest=r"""
Type 1.4, 0.3, 0.7 and 2.3 into a step-0.1 field and save. The stored and displayed values
must be exact. 1.25 must still round to 1.3.
""",
rate="1/1 observed live. The arithmetic itself is deterministic, and was checked directly for 0.3, 0.7, 1.4 and 2.3.",
setup="A Library with at least one unit profile.",
steps=r"""
1. Library → Units → **Edit** a unit.
2. Token appearance: Base shape **Circle**. Type `1.4` into **Base diameter** and press **Save**.
3. **Edit** the same unit again. Base diameter reads `1.4000000000000001 in`.
4. The saved profile in browser storage holds `baseDiameter: 1.4000000000000001`.
""",
)

D["D2"] = dict(
title="Library dialog validation alert is clipped and forces a horizontal scroll",
severity="low (layout)",
mission="M12-06 (Library dialog behaviour), check 2. The mission itself PASSED; D2 is logged separately",
subsystem="Library authoring dialog — `src/ui/ContentPanel.tsx:284`, `src/ui/styles.css:644`",
observed=r"""
In Edit Equipment ("QA Kit"), clearing **Item name** and pressing **Save** shows a focused
`role=alert` reading "$.equipment[4].name: expected a non-empty string". At 1440×900:

- The alert is **285 px wide, but its text needs 384 px**. The visible text stops at
  "…expected a non-emp".
- The dialog body **scrolls horizontally** (scrollWidth 1150 against clientWidth 1063).

Observed twice (interactions 4 and 8). See `screenshots/M12-06-0004-after.png` and
`screenshots/M12-06-0008-after.png`.
""",
expected=r"""
Not specified. The alert is the dialog's own error surface, and its message is cut off
mid-word. Everything else about the validation behaves as the check expected: the alert is
shown and focused, and the draft is kept.
""",
cause=r"""
**Traced in source; not fix-tested.** `FormError` is rendered as the third child of the
Save/Close `.button-pair` (`ContentPanel.tsx:284`). It therefore inherits
`.button-pair > * { flex: 1; white-space: nowrap }` (`styles.css:644`), so the message can't
wrap. The measured DOM agrees: the row's children are `BUTTON`, `BUTTON`, `P[alert]`.
""",
notes=r"""
- **Scope:** line 284 is the shared footer for every Library authoring dialog (Stat, Faction,
  Unit, Team, Equipment). Only Equipment was exercised.
- **Suggested direction:** render the error below the button pair, or give it
  `white-space: normal` and a full-width row.
- **Not part of this defect** (product-decision list): the text is a raw data path
  (`$.equipment[4].name`) rather than a field label. It also stays visible after the field is
  corrected, until the next Save.
""",
retest=r"""
Trigger the alert in the Equipment and Unit dialogs at 1440×900. The whole message must be
visible, and the dialog body must not scroll horizontally.
""",
rate="2/2 observed (interactions 4 and 8), with the same measurement both times.",
setup="A Library with at least one equipment item. Viewport 1440×900.",
steps=r"""
1. Library → Equipment → **Edit** an item.
2. Clear **Item name** and press **Save**.
3. The alert appears to the right of Save/Close, truncated at "…expected a non-emp". The dialog body gains a horizontal scrollbar.
""",
)

D["D3"] = dict(
title="During battle setup, clicking empty ground selects the first placed unit",
severity="medium-low",
mission="M14-03A (Elevated deployment and live unit edits). The mission PASSED; D3 is logged separately",
subsystem="Battle setup selection — `src/ui/CombatPanel.tsx:122-123`, `src/scene/DeploymentLayer.tsx:56`",
observed=r"""
During battle setup (QA Battle One, 8 units), a click on **empty board ground** selects the
**first placed unit** in the roster instead of clearing the selection.

- Clicking empty cells 30,12, 25,33, 18,25 and 20,21 each selected **Alpha Leader**.
- With Alpha Leader returned to reserve, the same click selected **Alpha Trooper**, the next
  placed unit.
- Clicking a token still selects that token's unit. Verified for Bravo Scout, Alpha Scout and
  Bravo Trooper.
""",
expected=r"""
An empty-ground click clears the selection. The code states that intent:
`DeploymentLayer.tsx:56` calls `s.select(id)` with `id = null` when the click hits no unit.
""",
cause=r"""
**Confirmed by a control experiment; not fix-tested.**

- `CombatPanel` stays mounted inside the hidden "Rules & play" view of the Battle panel.
- Its effect runs `const first = setup.units.find(u => u.position); if (first && !selectedId) select(first.id);`
  (`CombatPanel.tsx:122-123`). So it re-selects the first placed unit whenever the selection
  becomes empty.
- **Control:** with the Battle panel closed, which unmounts `CombatPanel`, an empty-ground
  click cleared the selection. It stayed clear after 800 ms. Reopening the panel immediately
  selected Alpha Leader.
""",
notes=r"""
- **Impact:** a user who clicks the board to deselect lands on another unit. They can then
  arm, edit or return the wrong unit to reserve.
- **Suggested direction:** only auto-select in the live combat view, or only on first mount,
  not whenever the selection becomes empty during setup.
- **Check before changing:** the same effect may also drive unit selection in the live
  combat view. QA didn't test that path in isolation.
""",
retest=r"""
- **Setup:** a setup with at least 2 placed units, with the Battle panel open.
- **Empty clicks:** select a unit, then click empty ground at three different cells. The
  selection must clear each time.
- **Token clicks:** still select that token's unit.
- **Live battle:** active-unit selection is unchanged.
""",
rate="Observed from 4 empty cells plus the reserve variant (5 clicks). The panel-closed control was run once.",
setup="Begin a battle setup with two teams and at least two units placed. Keep the Battle panel open.",
steps=r"""
1. Click a placed unit's token to select it (e.g. Bravo Scout).
2. Click empty ground away from any token.
3. The selection moves to the **first placed unit** in the roster (e.g. Alpha Leader), not to nothing.
4. **Control:** close the Battle panel and repeat step 2. The selection clears and stays clear. Reopen the panel, and the first placed unit is selected again.
""",
)

D["D4"] = dict(
title="\"Back to board editor\" never shows its pause message",
severity="low",
mission="M14-04 (Setup files and leaving setup), check 3",
subsystem="Leaving battle setup — `src/state/battle.ts:122` (`stop`), `src/ui/BattlePanel.tsx:187`, `src/ui/App.tsx:22` (`Statusbar`)",
observed=r"""
Pressing **Back to board editor** during setup sets the message "Battle paused. Resume to
continue deployment.", but it is **never visible**:

- Right after leaving, the text was in neither the page text nor any `title` attribute.
- The reopened Battle panel didn't show it either.

What the user sees instead:

- **Status bar:** a **stale editor notice**, "Board saved in this browser. Export JSON for a
  portable copy.", left over from a Save board press much earlier.
- **Battle panel:** the progress line reads "Select teams below to begin.", although a paused
  setup exists. The **Resume current setup** button is the only cue.
""",
expected=r"""
`stop()` sets that message, so the app intends the user to see it. The packet's check was
written from that string. Whether the message should appear, or be removed as dead code, is
the builder's call.
""",
cause=r"""
**Traced in source; not fix-tested.** `battle.message` renders in only two places:

- the **active** setup view (`BattlePanel.tsx:187`);
- the status bar, but only while a battle is active (`battle.active ? battle.message : notice`, `App.tsx:22`).

`stop()` sets `active: false`, and leaving closes the panel. So neither place can show it.
""",
notes=r"""
- "Resume current setup" works correctly: it restored the paused setup, including an unsaved
  change (6/8).
- Related, but not part of this defect: the inactive panel's "Select teams below to begin."
  is misleading while a paused setup exists.
""",
retest=r"""
Begin a setup, place a unit, then press **Back to board editor**. A visible cue must say that
the setup is paused and can be resumed. "Resume current setup" must still restore the setup
exactly.
""",
rate="1/1 observed, checked at two moments (right after leaving, and after reopening the panel).",
setup="A battle setup in progress, with at least one unit placed.",
steps=r"""
1. In the Battle panel, press **Back to board editor**.
2. Search the page text and title attributes for "Battle paused". It is absent. The status bar shows whatever editor notice was last set.
3. Reopen the Battle panel. The progress line reads "Select teams below to begin." Only the **Resume current setup** button shows that a setup is paused.
""",
)

D["D5"] = dict(
title="Deployment accepts positions that Start battle then rejects (water, wall clearance)",
severity="medium",
mission="M14-05 (Rules and play configuration), check 3; widened in M15-08A",
subsystem="Deployment vs battle validation — `src/simulation/deployment.ts:286,298` (`previewPlacement`, `placeUnit`), `src/simulation/battleRuntime.ts:289`, `src/simulation/spatialGeometry.ts:94`, `src/simulation/movement.ts:232` (`positionErrors`)",
observed=r"""
**Water.** Units can be deployed **in the river**. The ghost reads "CLICK TO DEPLOY" and
readiness reports **Ready**. With every unit Ready, **Start battle** refused with:

> Invalid battle setup: $.units[1].position: The model base overlaps blocked geometry.

`units[1]` is Alpha Trooper at 15.5, 5.5, in the water. After both river units were moved to
open ground, the same setup **started LIVE BATTLE** (interaction 7).

**Wall clearance (M15-08A).** A 1.4-inch base placed 0.707 in from a building corner is
accepted by deployment, then refused at Start.

**The message:** it names an internal JSON path instead of the unit, and it reports only the
first offender.
""",
expected=r"""
Deployment and Start battle should agree. A position that deployment accepts as Ready should
either start, or be refused at placement with a readable reason. **Which rule is correct is
a product decision.** QA isn't prescribing whether units may deploy in water.
""",
cause=r"""
**Traced in source; not fix-tested.**

- **Deployment:** `previewPlacement` and `placeUnit` refuse only off-board positions, solid
  structures, unsupported platform edges and overlaps.
- **Start battle:** it attaches the default spatial config (`battleRuntime.ts:289`). Its water
  profile is `traversable: false` (`spatialGeometry.ts:94`), so `validateBattleSetup` →
  `positionErrors` refuses the setup.
- **Walls:** `positionErrors` adds base radius + 0.06 in of clearance to walls, and deployment
  doesn't.
""",
notes=r"""
- **Related:** D11 is the same family, a preview/placement check that disagrees with
  `positionErrors`. One shared validator may fix both.
- **Suggested direction:** either validate deployment with the same spatial rules, refusing at
  placement with a readable, unit-named message, or accept such positions at start. Either way,
  the Start refusal should name the unit(s), not `$.units[n]`.
- M14-03/M14-03A's own check expected water deployment to succeed. If water becomes
  non-deployable, QA will update those checks from the new behaviour. It will not score the
  change as a regression.
""",
retest=r"""
Deploy one unit in water and one within base radius + 0.06 in of a wall corner. Each must
either be refused at placement with a unit-named reason, or the battle must start. No setup
reported Ready may be refused at Start.
""",
rate="Water: 1/1 refusal, plus the move-to-open-ground control. Wall clearance: 1/1 (M15-08A).",
setup="A two-team setup on a board with a water feature (the campaign board's river at y ≈ 5.5).",
steps=r"""
1. Deploy one unit on a water cell (e.g. 15.5, 5.5). The ghost says CLICK TO DEPLOY and readiness counts it as Ready.
2. Deploy the rest on open ground, so that everything reads Ready.
3. Rules & play → **Start battle**. It is refused with "Invalid battle setup: $.units[n].position: The model base overlaps blocked geometry."
4. **Control:** move the water unit to open ground and press Start battle again. LIVE BATTLE starts.
""",
)

D["D6"] = dict(
title="Milestone actions run while a reaction window is pending",
severity="medium",
mission="M15-07 (Reactions), check 2",
subsystem="Battle action dispatch — `src/simulation/battleRuntime.ts:430-435`; the `MilestonePlay` buttons",
observed=r"""
The pending window read "REACTION / 3 OF 4 … Other actions are waiting.". While it was open:

- **Rest / recover** (Resource operations and recovery) stayed **enabled** for the acting
  team's QA Ranger #5.
- Pressing it was **accepted**. The Latest event became "recover processed.", with
  "3 shared pools initialized." and two "Recovery … applied." lines.
- The reaction window **stayed open**.

The standard actions (attacks, movement, Hack, Interact, Capture, Damage terrain) and End
turn were correctly **disabled**.
""",
expected=r"""
The window's own hint says "Other actions are waiting.", and the runtime has a refusal for
this case: "Resolve the pending reaction window first." (`battleRuntime.ts:435`).
""",
cause=r"""
**Traced in source; not fix-tested.**

- The milestone action types (authored, advancedMove, recover, resourceEffect, equipment
  use/reload/switch, sequence, morale, forcedMove) are dispatched to
  `executeMilestoneBattleAction` **before** the `if (runtime.reaction)` guard at lines 434-435.
- `MilestonePlay`'s buttons are disabled only while busy.
""",
notes=r"""
- **Scope:** only Rest / recover was pressed live. Grant, Drain, Transfer, Commit Climb, Use
  item, Reload and the morale buttons were all **enabled** during the window. Going by the
  source, they would also run.
- **Suggested direction:** refuse every non-reaction action while `runtime.reaction` is set,
  by moving the guard ahead of the milestone dispatch. Also disable those buttons in the UI.
- **Careful:** the same dispatch also resolves **authored interrupts** (`interruptChoice` and
  the continue actions; for example, the reference battle's Overwatch). These are a different
  mechanism from `runtime.reaction`. M21-11 exercised them, and they must keep working.
""",
retest=r"""
- **Window open:** every milestone button must be disabled, or refused with "Resolve the
  pending reaction window first.". Rest / recover must change nothing.
- **Still working:** Pass reaction and Return fire must still resolve the window, and the
  reference Overwatch interrupt must still resolve.
""",
rate="1/1 observed live (Rest / recover).",
setup="A whole-team battle with reactions enabled (Configure reactions → \"1 per unit / round\", After enemy movement on) and two opposing teams within reaction range.",
steps=r"""
1. Move an acting unit so that an enemy reaction window opens ("REACTION / n OF m … Other actions are waiting.").
2. Select an acting-team unit in Active unit and open **Resource operations and recovery**.
3. **Rest / recover** is enabled. Press it. The event "recover processed." is logged while the reaction window stays open.
""",
)

D["D7"] = dict(
title="Round limit never ends a battle started from the UI",
severity="medium",
mission="M15-11A (Round limit and points to win), check 1; S2 confirmed",
subsystem="Battle end conditions — `src/simulation/phase2Completion.ts:258`, `src/simulation/battleRuntime.ts:105-112` (`finish`)",
observed=r"""
With **Round limit 2** (Rules & play read "Round limit: 2" at Start), End turn took the
battle through "ROUND 3 / playing" and on to **"ROUND 8 / QA Squad Team / playing"**. There
was no outcome, and the scores stayed 0 / 0. The earlier run, M15-11, showed the same trail.
""",
expected=r"""
The Rules & play field is labelled **Round limit**. The runtime's own non-scenario branch
ends the battle once `round > roundLimit` (`battleRuntime.ts:112`).
""",
cause=r"""
**Traced in source; not fix-tested.**

- Every UI-started battle carries a Phase 2 package, the "Standard manual scenario". It is
  built with **`roundLimit: 0`** (`phase2Completion.ts:258`) instead of the rules' Round limit.
- `finish()` defers to `phase2Victory` whenever `runtime.phase2` exists. Only the
  non-scenario branch reads `rules.roundLimit`.
- So the Round limit field, including its default of 6, has no effect.
""",
notes=r"""
- Points to win **does** end the battle: check 2 passed ("Winner: QA Squad Team").
- **Suggested direction:** pass the rules' Round limit into the standard scenario, or check
  it in both branches. Name the ending team in the outcome.
- **Also seen:** with "No objective selected", the Scenario panel's "capture objective" still
  scores, and Points to win still ends the battle. That was recorded as behaviour, not as
  part of D7.
""",
retest=r"""
- **Round limit:** with Round limit 2 in a whole-team battle, End turn through round 2. The
  battle must finish at the limit with an outcome.
- **Points to win:** it must still end the battle.
""",
rate="2/2 (M15-11 and M15-11A).",
setup="Any two-team battle started from the Battle panel.",
steps=r"""
1. Rules & play: set **Round limit 2** and turn structure **Whole team**, then **Start battle**.
2. Press **End turn** repeatedly, reading the header after each.
3. The header passes "ROUND 3 / playing" and keeps going (to round 8 in the run). No outcome appears.
""",
)

D["D8"] = dict(
title="Objective manual dice are ignored; the combat Rolls field decides objective checks",
severity="medium",
mission="M16-03 (Objective checks and objective manual dice), check 2; S1 confirmed",
subsystem="CombatPanel dispatch wrapper — `src/ui/CombatPanel.tsx:209-216`, `src/ui/CombatPanel.tsx:937`",
observed=r"""
Following PHASE2-QUICKSTART's "First battle in five minutes" (import the first-battle
fixture, capture, enter **6**, Resolve) **appears** to work: "cyan scores 1 point(s).",
"Winner: Cyan". The saved battle's resolving event shows which dice were actually used:

| Combat Rolls field | Objective manual dice | Dice used | Result |
| --- | --- | --- | --- |
| empty | 6 | seeded [6], no `manualRolls` | success |
| empty | **1** | seeded [6] (seed 42) | **still success** |
| **"1"** | 6 | **[1]** (`manualRolls: [1]`) | **failed** |

So the quickstart's "enter 6, Cyan wins" works only because seed 42's first die is a 6.
""",
expected=r"""
`PHASE2-QUICKSTART.md:8` says: "A checked objective creates a pending choice; enter manual
dice or leave the field blank for seeded resolution." Line 28 says: "Enter `6` in Objective
manual dice and Resolve objective check. Cyan wins".
""",
cause=r"""
**Traced in source; not fix-tested.**

- `Phase2BattleControls` receives CombatPanel's own `dispatch` (`CombatPanel.tsx:937`).
- That wrapper (`CombatPanel.tsx:209-216`) replaces `manualRolls` with `parseRolls(manual)`
  from the **combat** Rolls field, for every action that carries the key. That includes
  `objectiveInteract`.
- With the combat field empty, `manualRolls` becomes `undefined`, which means seeded dice.
""",
notes=r"""
- **Impact:** in M15-05, the combat Rolls value persisted after attacks. Stale combat dice can
  therefore silently decide objective checks.
- **Suggested direction:** apply the combat Rolls field only to combat actions, or pass
  `Phase2BattleControls` the raw `combat.dispatch`.
""",
retest=r"""
From the pending first-battle check:

- **Combat Rolls empty, objective dice 1:** the check must fail using [1].
- **Combat Rolls "1", objective dice 6:** the check must succeed using [6].
- **The quickstart flow:** it must still end "Winner: Cyan".
""",
rate="4 loads of the same pending portable save, with the results tabled above.",
setup="Import `verification/phase2-first-battle.json` (PHASE2-QUICKSTART step 1) and start it.",
steps=r"""
1. Choose Cyan Scout #1 and press **capture objective**. "Pending objective check" opens.
2. Save a portable battle here, so that each variant can reload the same pending state.
3. **Variant A:** leave the combat **Rolls** field empty, enter `1` in **Objective manual dice**, and press **Resolve objective check**. The check succeeds, using seeded [6].
4. **Variant B:** reload, enter `1` in the combat **Rolls** field and `6` in Objective manual dice, then Resolve. The check fails, using [1].
5. Save the battle, then read the resolving event in it to see `manualRolls`.
""",
)

D["D9"] = dict(
title="A saved game system breaks Start battle for every other setup",
severity="medium",
mission="M17-01A (Portable saves). The mission was BLOCKED by this defect, not by the harness",
subsystem="Manual-mechanics package loading — `src/ui/CombatPanel.tsx:117` (load), `src/ui/CombatPanel.tsx:429` (save)",
observed=r"""
In M16-07A, the game system was saved (`nexus.manual-mechanics.v1`, revision 3) while the
reference battle's setup was open. After that, a **library** setup (QA Squad Team vs
Team Bravo, 8/8 deployed) was refused at **Start battle**:

> Invalid battle setup: $.units[0].stats.armor: references a missing stat

The app has **no control to reset or re-derive** the saved system. The message names an
internal JSON path.
""",
expected=r"""
Not specified. A system saved while one setup was open shouldn't stop unrelated setups from
starting, or the user should be told which system is in use and be able to reset it. QA
isn't prescribing which.
""",
cause=r"""
**Confirmed with the app's own `startBattle`, via `repro.ts`.**

- The saved package snapshots the content of the setup that was open when it was saved
  (stats health/armor/move, teams cyan/amber).
- `CombatPanel.tsx:117` loads that one saved package for **every** setup:
  `saved ? parseMilestoneConfiguration(saved) : defaultMilestoneConfiguration(setup, …)`.
- A setup whose stats are `example.stat.*` therefore fails validation.

Output of `repro.ts`, run on 2026-09-19 against the current checkout:

```
setup Untitled sector units 8 placed 8 teams [ 'example.alpha.team', 'example.bravo.team' ]
saved system (M16-07A) -> refused: Invalid battle setup: $.units[0].stats.armor: references a missing stat
default system for this setup -> started playing round 1
```
""",
notes=r"""
- **Suggested direction:** key the saved system to its setup/content, or re-bind content at
  start. Add a "Reset to default system" control.
- **Workaround used in the campaign:** removing `nexus.manual-mechanics.v1` from localStorage.
  There is no way to do that from the UI.
- `D9-saved-system-and-setup.json` holds the saved system (`mech`) and a captured library
  setup (`setup`) from the live run.
""",
retest=r"""
- **Script:** run `repro.ts`. The saved system must start the setup, or the refusal must be
  replaced by a documented, user-visible path.
- **Live:** save a system on setup A, then begin setup B with different stats. Start battle
  must succeed, or the UI must explain and offer a reset.
""",
rate="1/1 live, plus the deterministic `repro.ts` (re-run 2026-09-19 against the current checkout: reproduces).",
setup="Any setup whose content differs from the one open when the game system was saved.",
steps=r"""
**Scripted (fastest).** From the repository root, run:

```
npx tsx testing/bugs/BUG-20260918-1716-D9-saved-system-breaks-other-setups/repro.ts testing/bugs/BUG-20260918-1716-D9-saved-system-breaks-other-setups/D9-saved-system-and-setup.json
```

It prints the refusal for the saved system and a normal start for the default system.

**In the UI:**
1. Load a reference battle and go back to its setup. In Rules & play, open **Author actions, effects and advanced rules** and press **Save system**. The system is written to `nexus.manual-mechanics.v1`.
2. Back to board editor. Begin a new setup from the Library teams (stats `example.stat.*`) and deploy every unit.
3. **Start battle** is refused with "Invalid battle setup: $.units[0].stats.armor: references a missing stat".
""",
)

D["D10"] = dict(
title="A mid-battle reload leaves the battle board in the editor, and later edits are silently lost",
severity="**HIGH** (data safety)",
mission="M17-03 (Editor board safety around battles), check 2; S7 confirmed",
subsystem="Editor backup around battles — `src/state/combat.ts:18` (key), `:35` (`backupEditor`), `:79-82` (`leave`)",
observed=r"""
**1. After a reload during a live battle**, the app opens in the board editor with the
**battle's board as the editor board** ("Summed roll-over", 18×18). The user's own board
survives only in `nexus.battle.editor-backup.v1`, and nothing on screen says so.

**2. Edits made after that reload are silently lost.**

- In the editor as it appeared after the reload, the board was renamed "QA M17-03
  after-reload edit".
- The next battle round trip **replaced it with the stale backup** ("QA M17-03 edited",
  36×36).
- No warning was shown at any point.

The normal path, without a reload, is fine: entering and leaving a battle restored the board
key-for-key (check 1), and edits survived a round trip (check 3).
""",
expected=r"""
M17-03's purpose was that editor work survives entering, reloading and leaving battles. The
backup key exists to restore the user's board after a battle. On the reload path, it
restores a stale board over newer work instead.
""",
cause=r"""
**Traced in source; not fix-tested.**

- Opening a battle loads the battle board into the autosaved editor draft. The user's board is
  kept only in the backup key.
- `backupEditor()` writes that key **only if it is absent** (`combat.ts:35`).
- A reload never restores the backup.
- The next `leave()` (`combat.ts:82`) loads **whatever backup is lingering**, and removes it.
""",
notes=r"""
- **Campaign impact:** this explains the campaign's own B16 incident, where the editor draft
  was left holding the reference board.
- **Suggested direction:** on load, if a backup exists and no battle is live, restore it (or
  prompt). Never let `leave()` apply a backup older than the current draft.
- **Why HIGH:** the user loses board edits with no warning, and the editor shows a board that
  isn't theirs, with no indication.
""",
retest=r"""
Use a distinctive reference board R.

- **Reload path:** load a battle, reload the page, and read the editor. It must show R, or a
  prompt explaining that R can be restored.
- **Round trip:** edit the board, then do a battle round trip. The edit must survive.
- **Normal path:** checks 1 and 3 must still pass.
""",
rate="The post-reload battle board was observed 2/2 (interactions 3 and 5). The loss of the after-reload edit was observed 1/1 (interaction 5).",
setup="A distinctive editor board, e.g. renamed \"QA M17-03 reference\", 36×36.",
steps=r"""
1. Battle panel → Demos and saved battles → load the **Summed roll-over** reference battle (a different 18×18 board).
2. **Reload the page** while the battle is live.
3. The editor now shows the 18×18 "Summed roll-over" board. `nexus.battle.editor-backup.v1` holds the user's board, and nothing on screen mentions it.
4. In that editor, rename the board (e.g. "after-reload edit").
5. Load the reference battle again, then press **Back to board editor**.
6. The editor shows the old backup (the pre-step-1 board). The rename from step 4 is gone, with no warning.
""",
)

D["D11"] = dict(
title="The Flight preview accepts a destination occupied by another model",
severity="medium",
mission="M19-02 (Running and cancelling a batch). The mission PASSED; D11 is scored separately",
subsystem="Advanced movement preview — `src/simulation/advancedMovement.ts:18` (`clearanceErrors`), `:20` (`previewAdvancedMovement`), vs `src/simulation/movement.ts:232` (`positionErrors`)",
observed=r"""
QA Batch 2, seed 13, ended **failed** with:

> Action could not resolve: Invalid battle setup: $.units[1].position: The model base overlaps blocked geometry.. Battle state retained; retry explicitly.

The run's decision log shows what happened:

- The automated player chose **Flight** for Cyan Scout #2 to **9, 9**, exactly where Amber
  Scout #3 stood.
- Overwatch interrupted the move.
- The resumed move failed validation.
""",
expected=r"""
The preview and the commit should agree. A destination that the preview reports as legal
("landing valid") should be committable.
""",
cause=r"""
**Confirmed with the app's own functions on the run's checkpoint, via `repro.ts`.**

- `previewAdvancedMovement` reports Flight to 9,9 and to 7.75,9 as **legal**, with no errors.
- `positionErrors` at the same points says "The model base overlaps blocked geometry."
- `clearanceErrors` checks geometry only, not other models.

Output of `repro.ts`, run on 2026-09-19 against the current checkout:

```
flight to {"x":9,"y":9,"z":0} -> legal true errors [] | positionErrors at dest ["The model base overlaps blocked geometry."]
flight to {"x":7.75,"y":9,"z":0} -> legal true errors [] | positionErrors at dest ["The model base overlaps blocked geometry."]
flight to {"x":5,"y":5,"z":0} -> legal true errors [] | positionErrors at dest []
```
""",
notes=r"""
- **Impact:** a user can be offered "landing valid" onto another model, then get an
  internal-path error on commit. Automation trusts the preview, so batch runs fail.
- **Scope:** Jump goes through the same preview. Only Flight was reproduced.
- **Related:** D5 is the same family, a preview/placement check that disagrees with
  `positionErrors`.
- **Suggested direction:** run the model-overlap check inside the Flight/Jump previews.
- `D11-seed13-run.json` is the failed run record, with its checkpoint and decision log.
""",
retest=r"""
- **Script:** run `repro.ts`. 9,9 and 7.75,9 must be **illegal**, with a reason. 5,5 must
  stay legal.
- **Batch:** re-run an automated batch on the Summed roll-over reference battle. No run may
  fail with this overlap error.
""",
rate="1/1 in a live batch, plus the deterministic `repro.ts` (re-run 2026-09-19 against the current checkout: reproduces).",
setup="None for the scripted repro. The live path needs an automated batch on the Summed roll-over reference battle.",
steps=r"""
**Scripted (fastest).** From the repository root, run:

```
npx tsx testing/bugs/BUG-20260918-1753-D11-flight-preview-accepts-occupied-destination/repro.ts testing/bugs/BUG-20260918-1753-D11-flight-preview-accepts-occupied-destination/D11-seed13-run.json
```

**In the UI:**
1. On a live battle with Flight available, choose Flight for a unit, with a destination on another model's base.
2. The preview reports the landing as valid.
3. Commit. The move is refused with "Invalid battle setup: $.units[n].position: The model base overlaps blocked geometry."
""",
)

D["D12"] = dict(
title="Experiment \"Variant value\" silently rewrites partial or invalid numbers",
severity="medium",
mission="M19-06B (Creating a controlled experiment), check 3",
subsystem="Experiment form — `src/ui/ExperimentPanel.tsx:38`; the unreachable refusal in `src/simulation/runExperiments.ts:11`",
observed=r"""
**Typing "1e999"** character by character, the field read 1 → "1", then e → **"0"**, then
"09", "099", "0999". Save stored **"rule change: 1 → 999"**.

**A no-save input check** (interaction 4) confirmed the pattern:

- Pasting "1e999" leaves "0".
- Typing "-1" gives "-" → "0" → "01", which saves as 1.
- Clearing the field leaves "0".
- Decimals work.

The saved variant can differ from what was typed (999, 0, or 1 instead of −1), with no
warning. Only the summary line after saving shows it.
""",
expected=r"""
`createExperiment` already has a refusal for this case, "Use an experiment name and a finite
variation value." (`runExperiments.ts:11`). An invalid entry should reach it, or be refused
in the form. It should never be silently rewritten.
""",
cause=r"""
**Traced in source; not fix-tested.**

- The field is a controlled `type="number"` input with
  `onChange={e=>setValue(Number(e.target.value))}`.
- A transiently invalid entry reads as `""`, and `Number("")` is `0`. React writes 0 back into
  the field, and typing continues after it.
- So the finite-value refusal can never be reached.
""",
notes=r"""
- **Scope:** the same `Number(e.target.value)` pattern appears 16 times across
  `AutomatedPlayerControls.tsx` (6), `ReplayDialog.tsx` (4), `SimulationRunsPanel.tsx` (3),
  `DisplayControls.tsx`, `Inspector.tsx` and `ExperimentPanel.tsx` (1 each). **Only the
  experiment field was tested.**
- **Suggested direction:** keep the raw text in state, validate on save, and show the refusal.
""",
retest=r"""
- **Invalid entries:** type "1e999", "-" and an empty value into Variant value, then Save.
  Each must be refused with a message, and nothing may be stored.
- **Valid entries:** "2.5" and "-1" must store exactly what was typed, or be refused by a
  stated rule.
""",
rate="1 save plus 1 no-save input check, covering 4 inputs.",
setup="A live automated battle (e.g. the Summed roll-over reference battle, with \"Configure both teams for automation\" ticked). Battle panel → Create an experiment → Battle rule, damage.",
steps=r"""
1. Click into **Variant value** and type `1e999` one key at a time, reading the field after each key: 1 → "1", e → "0", then "09", "099", "0999".
2. Name the experiment and save. The summary reads "rule change: 1 → 999".
3. Clear the field. It shows "0". Type `-1`. It shows "01".
""",
)

D["D13"] = dict(
title="Heatmap trace buttons open the replay at action 0",
severity="low",
mission="M19-07 (Experiment runs and results), check 3; S6 confirmed",
subsystem="Experiment heatmap trace — `src/ui/ExperimentPanel.tsx:24`",
observed=r"""
The trace button **"Run 30ee1e4b-…:1 · action 2 · height 0"** opened the replay at
**"Action 0 / 84"**. The user has to scrub to the listed action by hand.
""",
expected=r"""
`PHASE3-QUICKSTART.md:37` says: "Expand a cell's trace to open its source run and seek to
the listed action."
""",
cause=r"""
**Traced in source; not fix-tested.** The trace button calls `onReplay(p.runId)` without the
step, so `ReplayDialog` opens at action 0.
""",
notes=r"""
- **Suggested direction:** pass the step into `ReplayDialog` as its initial action.
- **Observation (product-decision list):** the trace buttons label runs by raw run id.
""",
retest=r"""
A trace button labelled "action N" must open the replay at "Action N / total".
""",
rate="1/1 observed; the source trace agrees.",
setup="A saved experiment with completed runs (e.g. damage 1 → 2 on the automated Summed roll-over reference battle).",
steps=r"""
1. Experiment results → heatmap → open **Trace activity to recorded runs** → open the first cell.
2. Press a trace button labelled "… · action N · …" with N > 0.
3. The replay opens at "Action 0 / total", not at action N.
""",
)

D["D14"] = dict(
title="An exported reproducible experiment can't be re-imported: it is pretty-printed past the 50 MB limit",
severity="medium",
mission="M19-07 (Experiment runs and results), check 3. D14 is scored separately from D13",
subsystem="Simulation archives — `src/simulation/runStorage.ts:61` (`limitArchive`), `:68` (`exportExperiment`), `:72-73` (`importSimulationArchive`)",
observed=r"""
**Export reproducible experiment** for "QA Exp M19-07" (12 matched seeds) downloaded
`experiment-archive.json` at **68.2 MB** (68,220,871 bytes).

Importing it on a second local origin (`http://localhost:5231`) was refused with
**"Archive exceeds 50 MB."**, and nothing was stored. The same data as compact JSON is
**23.9 MB**.
""",
expected=r"""
`PHASE3-QUICKSTART.md:39` says: "Export reproducible experiment includes both frozen batches
and full replay records. Import that archive in Simulation batches on another local browser
to inspect it."
""",
cause=r"""
**Traced in source; not fix-tested.**

- `exportExperiment` checks the limit on **compact** JSON (`limitArchive`, line 61).
- It then returns `JSON.stringify(result, null, 2)`, which is **pretty-printed**.
- `importSimulationArchive` measures the **raw text** it is given (line 73).

A 12-seed reference experiment is enough to cross the limit.
""",
notes=r"""
- **Scope:** `exportBatch` (`runStorage.ts:47`) has the same shape: it checks the compact
  size, then returns pretty-printed JSON. So a large **batch** export can probably fail to
  re-import too. That was **not tested**.
- **Suggested direction:** export compact JSON, or measure the same way on both sides.
- The 68 MB archive is too large to commit. It remains in the run folder as
  `1789781271840-experiment-archive.json`.
""",
retest=r"""
- **Export:** re-create a 12-seed damage 1 → 2 experiment on the automated Summed roll-over
  reference battle and export it. The file must be at most 50 MB.
- **Import:** importing it on a second local origin must succeed.
- **Batch:** a large batch export must round-trip as well.
""",
rate="1/1 observed; the source trace agrees.",
setup="A saved experiment with 12 matched seeds on the automated Summed roll-over reference battle, with both versions run.",
steps=r"""
1. Experiment results → **Export reproducible experiment**. The file is about 68 MB.
2. Open `http://localhost:5231` (a separate local origin) → Battle panel → Simulation batches → **Import saved batch or experiment**, and choose the file.
3. It is refused with "Archive exceeds 50 MB.", and nothing is stored.
""",
)

D["D15"] = dict(
title="Without WebGL the workspace goes blank; the fallback never shows",
severity="medium",
mission="M21-04 (3D workspace failure boundary, fault injection), checks 1 and 2",
subsystem="3D workspace error boundary — `src/ui/App.tsx:14-17` (`CanvasBoundary`)",
observed=r"""
The test used a separate visible Chrome launched with
`--disable-webgl --disable-webgl2 --disable-3d-apis`. In it, `getContext('webgl')` and
`getContext('webgl2')` both returned null.

**What rendered:**

- The header, toolbar, rail and readouts rendered.
- The **3D area was blank black**.
- The status bar read "Workspace ready. Open Board to start a blank sector.".
- **No "The 3D workspace could not start"** message, and **no "Reload workspace"** control.

**The console** showed "A WebGL context could not be created… disabled by enterprise policy
or commandline switch", followed by an **uncaught page error**, "Error: THREE.WebGLRenderer:
Error creating WebGL context.".

The Board and Library panels still opened and responded.
""",
expected=r"""
`App.tsx:17` renders "The 3D workspace could not start" with a "Reload workspace" button
when the canvas fails. The mission's checks came from that fallback.
""",
cause=r"""
**Inferred; not traced through React Three Fiber.** The renderer failure surfaces as an
**uncaught page error**, not as an error thrown during React rendering. So
`getDerivedStateFromError` never runs, and the boundary never engages. The evidence is the
uncaught page error together with the absent fallback.
""",
notes=r"""
- **Impact:** a user whose browser or policy blocks WebGL gets an empty board, a misleading
  "Workspace ready", and no guidance.
- **Suggested direction:** detect WebGL before mounting the Canvas, or catch the creation
  error and render the boundary state. Options include R3F's `onCreated`, its `fallback`
  prop, or a `window` error listener.
""",
retest=r"""
Launch Chrome with the same three flags. The fallback message and **Reload workspace** must
appear, and the rest of the UI must stay usable.
""",
rate="1/1 observed.",
setup="A Chrome instance launched with `--disable-webgl --disable-webgl2 --disable-3d-apis`, with a fresh profile.",
steps=r"""
1. Open the app in that browser.
2. The 3D area is blank black, and the status bar reads "Workspace ready…". There is no "The 3D workspace could not start" and no "Reload workspace".
3. The console shows "THREE.WebGLRenderer: Error creating WebGL context." as an uncaught page error.
""",
)


def describe(name):
    m = re.match(r"(?:screenshots/)?(M\d\d-\d\d[A-Z]?)-(\d{4})-(before|after|state)\.(png|yml)$", name)
    if m:
        mid, n, kind, _ = m.groups()
        n = int(n)
        return {"before": f"{mid} interaction {n}, before the step",
                "after": f"{mid} interaction {n}, after the step",
                "state": f"Accessibility snapshot after {mid} interaction {n}"}[kind]
    return {
        "ledger.md": "Step, expectation and observation for each interaction above, verbatim from the run ledger",
        "console.txt": "Every console and page diagnostic the harness recorded during the mission",
        "network.txt": "Failed requests and HTTP >= 400 responses recorded during the mission",
        "repro.ts": "Scripted reproduction against the current checkout (see steps.md)",
        "D9-saved-system-and-setup.json": "The saved game system (`mech`) and a captured library setup (`setup`) from the live run",
        "D11-seed13-run.json": "The failed run record: checkpoint, decisions and message",
        "screenshots/M21-04-webgl-off.png": "The WebGL-disabled browser: blank 3D area, \"Workspace ready\" status",
        "screenshots/M21-04-webgl-off-panels.png": "The same browser with the Board and Library panels open and working",
    }.get(name, "")


for dn, c in D.items():
    info = INDEX[dn]
    folder = BUGS / info["folder"]
    bug_id = info["folder"][:len("BUG-20260918-1716")]
    files = sorted(set(info["files"]) | {"bug.md", "steps.md", *(["repro.ts"] if dn in ("D9", "D11") else [])})
    evidence_rows = "\n".join(f"| `{f}` | {describe(f)} |" for f in files if f not in ("bug.md", "steps.md"))
    utc = info["found_utc"][11:16]
    bug = f"""# {bug_id} — {dn}: {c['title']}

| | |
| --- | --- |
| **Defect** | **{dn}** in the live acceptance campaign (retest queue in {PACKET}, Final report) |
| **Found by** | Mission **{c['mission']}** |
| **Severity** | {c['severity']} |
| **Status** | 🔴 **OPEN** — confirmed by QA, awaiting a fix |
| **Commit** | {COMMIT} |
| **Driver** | {DRIVER} |
| **Found** | {info['found_pdt']} ({info['found_utc'][:10]} {utc} UTC) |
| **Affected subsystem** | {c['subsystem']} |

## OBSERVED FAILURE
{c['observed']}
## EXPECTED BEHAVIOUR
{c['expected']}
## POSSIBLE CAUSE
{c['cause']}
## Evidence

| File | Shows |
| --- | --- |
| `steps.md` | Minimal reproduction |
{evidence_rows}

The full ledger for the run is `testing/acceptance/2026-09-16-live/report.json`. Video and
every other screenshot stay local, in the frozen worktree's
`test-results/live/2026-09-16T18-01-59-539Z/` (gitignored).

## Notes for the fixing agent
{c['notes']}
## Retest (QA, on the fixing commit)
{c['retest']}"""
    steps = f"""# Minimal reproduction — {bug_id} ({dn})

**Repro rate:** {c['rate']} The formal 3× repeat required by the QA process is
**outstanding** unless stated otherwise above.

## Setup

{c['setup']}

## Steps
{c['steps']}"""
    (folder / "bug.md").write_text(bug.replace("\n\n\n", "\n\n"), encoding="utf8")
    (folder / "steps.md").write_text(steps.replace("\n\n\n", "\n\n"), encoding="utf8")
    print(dn, folder.name, "ok")
