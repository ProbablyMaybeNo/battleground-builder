# Batch 4 — Playable battle review

Status: implemented and verified; ready for user review. Phase 3 has not started.
Verified September 8, 2026.

## Play the example

Open [Nexus](http://127.0.0.1:5173/), choose **Battle**, then **Run demo battle**. The Relay skirmish uses the existing board renderer and board data model, with two Scouts per team, one objective, a terminal and a building. The original editor board is backed up and restored by **Return to editor**.

The example uses d6 checks succeeding on 4+, three health, two actions per unit per team turn, six inches of movement, one damage and one point to win. Both sides are controlled manually. Seed 42 determines the starting order.

1. Select a Cyan Scout and an Amber target. **Ranged attack** resolves a seeded roll, or expand **Manual dice entry** and enter a roll such as `6` before attacking. Rolls, modifiers, damage and action spending appear in the event log.
2. The first Cyan Scout begins near the terminal. Select **Relay terminal** under **Terrain and objective**, then **Hack**. Failed attempts spend an action too.
3. Preview a movement with XYZ fields or **Pick on board**, then commit the displayed path. Vertical movement uses your existing configured floor/platform links.
4. **End turn** passes control to the other team. Each unit in that team receives its action allowance. You may end a turn with actions unspent.
5. Move within interaction range of the objective and choose **Capture**. Enemies within the same objective reach contest it. Each uncontested capture scores one point, at most once per team turn.
6. **Pause**, **Save**, reload, then choose **Load saved battle**. Resume the same round, actions, units, terrain, scores, ammunition, statuses and log.

Victory occurs at the configured score threshold, when only one team remains, or at the round limit. At the round limit the highest score wins; equal scores draw. The demonstration has no round limit; a custom battle offers one.

## Use your own rules and board

Use the Library and Dice panels to author units, teams, equipment and reusable mechanics. Begin a setup on your current Phase 1 board, deploy every unit, then configure **First playable battle**.

- Choose the custom stat representing health; its definition must support zero and positive values. Armor and movement stat bindings are optional.
- Choose saved attack and hacking mechanics, action allowance, ranges, damage, penetration, dangerous-terrain damage, objective and points to win.
- Equipped single-target weapons use their captured mechanic, range bands, numeric band modifier, damage, penetration and ammunition. Default attacks use the battle's configured check. Melee additionally requires melee reach.
- Each valid move, attack, capture, hack or terrain interaction costs one action. Invalid actions or resolution-service failures change no battle state. Legal failed checks spend their action.
- Armor reduces damage by `max(0, armor − penetration)`. Equipment stat bonuses contribute to the configured armor/movement stats and explicit dice bindings.
- Authored numeric outcomes and named statuses apply to live units before the attack's configured base damage. Status values are available as named condition values on subsequent checks and expire at the end of their owning team's turn. They do not automatically invent a stun, morale or movement rule.
- Door operations and terminal/access use require proximity. **Damage terrain** applies the configured damage as a nearby demolition action. Destruction updates the existing geometry; removing an occupied supporting floor is blocked.
- Dangerous movement applies its configured damage once per move, not once per overlapping terrain volume.

## Boundaries

This is the approved first manually controlled battle loop. Whole-team turns and one-action costs are the initial turn policy. Alternate activation systems, reactions, advanced scenarios, area/cone/line attacks, automated players, repeated simulation and analytics remain Phase 3.

Unsupported area weapon shapes are rejected explicitly. A numeric range-band modifier on a success pool is rejected; use a zero-modifier band and express pool behavior in its mechanic. Cover is measured and logged; this initial battle policy does not silently impose a game-specific cover penalty.

Battle rules and content are captured when the battle starts. Changing a library template later does not rewrite an active battle. Manual rolls must supply every requested face, including rerolls, explosions and opposed dice; missing or extra faces reject the action.

Live rule outcomes must reference supported unit stats within their authored bounds. Keep base damage at zero when your mechanic already defines the entire damage outcome. Resurrection, healing eliminated models, automatic behavior from status names and other expanded tactical effects are outside this batch.

## Verification

- Production build and type checking pass; the existing large-bundle warning remains.
- 124 TypeScript tests and 16 Python tests pass.
- All 39 browser regression tests pass, including original Phase 1 editing, selection, interiors, save/load, camera and board interactions. After the final effect-order/proximity refinements, all three affected battle workflows passed again. The complete elimination workflow was also rerun with an exact editor-board restoration assertion.
- Browser acceptance plays both teams through terminal hacking, failed and successful attacks, pause/save/reload/resume, elimination victory, movement and objective victory. It also verifies authored numeric effects, saved status duration and correct expiry.
- Separate hands-on browser review selected a target and resolved a manual d6 attack; the visible log showed the roll, range, armor, damage and remaining action. No page errors were reported. Normal and compact screenshots were reviewed.
- Additional acceptance tests cover equipped weapon checks/range modifiers/ammunition, melee, armor/penetration, legal movement, failed checks versus service errors, dangerous terrain damage, demolition/supporting floors, corrupted saves and authored set-effect ordering.

Evidence images: `verification/batch4-manual.png`, `verification/batch4-victory.png`, `verification/batch4-objective-compact.png`.

## Known performance limitation

The 100-structure stress board remains editable and passes data-integrity checks, but measured median frame time was 83.3ms (about 12 FPS), with p95 100ms in the full run and 116.6ms in a separate repeat. Earlier runs measured 16.7ms; the cause of the variation is not established. This is a confirmed large-board performance follow-up, not a claim that all boards run at 60 FPS. The four-unit demonstration and normal interaction checks completed successfully.

The approved Phase 2 functional milestones are implemented and verified, pending this batch's user review. Phase 3 work has not begun.
