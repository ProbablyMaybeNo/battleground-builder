# Batch 1 review — Content and forces

Status: completed, verified and approved by the user. Batch 2 was authorized in the subsequent review.

## What to try

1. Open Library. Create a faction and a custom stat, then create two unit profiles with different base shapes, dimensions and facing.
2. In Dice, save a mechanic. In Library > Equipment, create a weapon and capture that mechanic. Configure range bands, damage, penetration, ammunition and a targeting shape.
3. Equip the profiles using their slots. Create two teams, optionally set a faction and point limit, and assign roster entries to named squads. A squad's coherency distance is optional.
4. Open Battle. Inspect the team costs and any roster issues, then begin setup on the existing board.
5. Place models, rotate a rectangular model, and inspect deployment readiness. Place squad members close enough to form a connected group within the configured coherency distance.
6. Change one unit's live stat/facing, save the setup, return to editing, then resume. The saved profile and other models retain their values.

## Defined boundaries

- This batch creates complete reusable content and deployment inputs. It does not run turns, attacks, armor saves or damage yet.
- Weapon checks are captured copies. Later editing the original Dice mechanic does not silently rewrite weapon definitions or saved battles.
- Range bands meet at boundaries without overlapping interiors. Range execution and final boundary interpretation are part of the action pipeline in later batches.
- Circle area size means diameter; cone/line size means length. Cone angle and line width are separately configurable.
- Coherency is a connected-group deployment check using base separation and elevation. It does not prevent placing the first member of a squad.
- Current placement supports clear ground and platforms. Interior movement, line of sight and interactive terrain remain Batch 3 work.
- Duplicated teams retain links to reusable unit profiles; their squad definitions and roster quantities are independent.

## Acceptance evidence

- Production build and 67 TypeScript unit tests pass; 4 Python contract tests pass.
- Focused browser acceptance covers two forces, captured weapon definitions, faction/budget blockers, circle/rectangle deployment, platform support, live stat/facing isolation, squad links, portable export and resume.
- Authoring acceptance covers faction creation, shape/dimensions/silhouette/facing, weapon check capture, cone geometry, zero ammunition/budget/coherency, duplicate squad IDs, reload and compact desktop fit.
- Interactive review imported the exported setup, selected the rectangular model, rotated its facing from 90 to 180 degrees and saved. No browser runtime errors were observed.
- Screenshots reviewed: verification/batch1-forces.png, batch1-weapon-editor.png, batch1-roster-editor.png and batch1-manual-rotation.png.
- Final standalone full browser regression: all 32 tests passed. A prior overlapping test run conflicted with report files; the clean rerun passed.

## Ready-made review files

- `verification/batch1-example-library.json` — import through Library to inspect the example definitions.
- `verification/batch1-example-setup.json` — import through Battle to inspect the deployed forces and board.

Imports replace the currently displayed library/setup. Export your own work first if you want to keep a separate copy. These files are examples for review, not platform-default game rules.

Performance follow-up: the isolated 100-structure / 20-element / 20-marker stress check remained functional but measured an 83.3 ms median frame (~12 FPS), with a 116.6 ms p95 on this machine. This is slower than the historical baseline. Its cause has not been established; do not treat passing functional tests as a performance sign-off.

Known runtime limitation: the local development/preview server and Python are required for dice execution. The production build still reports the existing large-bundle warning.
