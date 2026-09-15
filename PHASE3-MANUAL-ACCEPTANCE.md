# Phase 3 hands-on browser acceptance — September 14, 2026

This is agent-operated, hands-on acceptance evidence, not the user's final release approval. The production app was tested in an isolated Codex browser tab at http://127.0.0.1:5222/. The user's original 5199 tab and its browser storage were preserved. Automated browser coverage is listed separately below.

## Designer journey performed through the interface

| Workflow | Observed result |
| --- | --- |
| Blank board | Created a 24 × 24 board; placed an objective; set name “Release test objective”, diameter 4 and notes; duplicated and undid; saved and reloaded. One objective, name, position and dimensions persisted. |
| Content from scratch | Created a Health stat, Prototype Scout with Health 3 and cost 10, and Prototype Alpha/Beta teams containing one model each. Saved content survived reload and loading unrelated reference battles. |
| Mechanic from scratch | Created Prototype attack, 1d6 ≥ 4. Seed 42 produced 6/success. Repeat saved test reproduced 6 using its saved board and seed. |
| Deployment | Chose the two custom teams; armed and clicked both models onto the board; readiness changed from 0/2 to 2/2. Round-base authoring migration was verified with the previously saved profiles. |
| Manual combat | Selected Alpha, attacked Beta for 1 damage with the authored check, previewed and committed a one-inch move, spent exactly 2 AP, saved and reloaded. Position 9.5,11.5,0, HP and the three-event log were restored. |
| Custom victory | Continued the saved game using explicit manual rolls of 6, ended both team turns, eliminated Beta and observed Winner: Prototype Alpha in round 2. The final save remained usable after the casualty-preview repair. |
| Objective target | Started a fresh custom game with Points to win 5. First capture scored one and left play active. Repeated capture did not award additional points. This retested the default-scenario threshold fix. |
| Controlled experiment | Saved Prototype damage 1 vs 2 using paired seeds 42/44, ran both versions and inspected 2 completed pairs / 0 exclusions. These records predate the objective-target repair and correctly preserve their original one-point objective scenario; they are not evidence about the repaired five-point scenario or balance. |
| Analysis exploration | Inspected wins/intervals, seed-level observations, switched heatmap version and activity, opened the exact baseline run. Triggered analysis JSON/CSV and reproducible experiment exports; actual downloaded contents are independently verified by automated tests. |
| Recorded playback | Stepped capture forward/back; played at Fast; used Home on the seek slider; inspected ownership, policy and event explanations. Ctrl+A/Delete in replay did not change the parent battle; closing returned to its original move log. Reopened the saved comparison and replay after reload and engine changes. Team names displayed correctly. |
| Summed roll-over reference | Loaded with the automation preset; observed paused/0 initially. Ran, paused at exactly 100 actions, saved/reloaded at paused/100, explicitly resumed and completed at 131 actions. |
| Success-pool reference | Activated a unit, manually attacked: five dice [6,1,1,6,3], two successes, failed target three. Continued automatically to completion in 14 further automated actions. |
| Opposed roll-under reference | Selected the next initiative model; manually attacked with actor 6/opponent 1, dealing one damage. Continued automatically to completion in four further automated actions. |
| Portable recovery between games | Saved the custom battle before the references; selected an enemy in a reference, then loaded the custom portable save. After repair the custom board, units and original move log returned without a stale target or blank screen. |
| Editor isolation | Back to board editor restored the 24 × 24 custom board with its objective; custom teams remained in Library. Earlier development pass also inspected the shelter and attached door on a reference board. |

## Defects found by the hands-on pass and repaired

1. New round-base units carried a rectangle-only base depth and could not deploy. Removed that default, normalized legacy circle depths during content validation and cleared depth when switching back to Circle.
2. Starter advanced examples assumed literal health/armor IDs. Bind effects to the designer's stat IDs; omit armor equipment when no armor stat exists. A custom Health-only game now starts and heals without injecting unknown stats.
3. Default scenario creation ignored the basic objective points target. Unauthored defaults now inherit the chosen marker, interaction range and points target; explicitly authored scenarios keep their own settings.
4. Loading a different game retained local target selection and crashed cover inspection. Remount battle controls for the new runtime identity.
5. Eliminating the selected enemy left a cover preview querying its removed position. Only compute cover for a present, deployed target. Retested the killing blow through the real custom battle and in regression coverage.

## Coverage boundaries

This hands-on journey exercised the main designer loop and all three reference systems, but did not click every possible rule combination. Right-button building drags, the full interior/bridge/wood/destruction/reaction matrix, responsive widths, corrupted archive imports, storage aborts, quota behavior and migration were exercised by the full application and independent QA browser suites. The available hands-on drag API supports left-button dragging, so right-drag construction is automated-browser coverage, not claimed as a hands-on action.

Physical Windows restart was not repeated in this turn. Existing Phase 2 Windows restart evidence remains in verification/phase2-windows-restart.md. This pass explicitly tested page reload and saved-action recovery. Fresh production regression tests collect console/page errors; the retained browser session includes the defects above before repair and an earlier development hot-reload error. The existing THREE.Clock deprecation warning remains a warning.
