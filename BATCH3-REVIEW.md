# Batch 3 review — Spatial gameplay

Status: implemented, verified and approved by the user. Batch 4 authorized.
Verified September 8, 2026.

## What is ready

- Movement previews and confirmed paths on the original Phase 1 board, with full-base collision and doorway clearance, unit height, terrain costs and per-move allowance.
- Measured movement or grid steps, configurable distance policies, explicit stairs/ladder/ramp links, building floors, roofs and platform support.
- 3D range and sight checks with center/base range conventions, center or silhouette sight samples, cover percentages, named obstructions and visible rays.
- Existing doors open, close, lock and unlock; terminals/access points record use; manual terrain damage and restoration update movement and sight geometry.
- Configurable terrain behavior: traversal, cost, danger, sight blocking, cover, density, durability, overlap priority and stacking. Overlapping woods use one default penalty. Roads need an explicit bridge surface to cross water.
- Saved setups preserve spatial settings, links, terrain states and interior/elevated unit positions. Battle interactions retain the original board design. Invalid changes that would strand a unit are rejected.
- Battle-only cutaway walls show the existing doors, windows and interior layout. No second board editor or Canvas was created.

Three scoped gpt-5.6-luna agents completed geometry, movement and visibility. The parent integrated controls/rendering/persistence, added independent acceptance cases, fixed integration issues and performed browser review.

## Try it

Open [the local app](http://127.0.0.1:5173/) and choose **Battle**. Import `verification/batch3-example-setup.json` for a prepared two-unit board, or use your own saved teams and board.

1. Select the first Blue Scout at 3, 5. In **Move selected unit**, enter destination X=6, Y=5, Z=0 and preview. The closed west door blocks entry.
2. Expand **Interactive terrain**, select **West door**, and choose **Open door**. Preview again and confirm the legal path into the building.
3. Expand **Range and visibility**, select the other Scout and check visibility. The far building wall obstructs this line. Results explain the obstruction.
4. Under **Floor / platform access links**, create “Stairs” from 6,5,0 to 6,5,3 with cost 3. Preview movement to 7,5,3 and confirm. The unit reaches the second floor through the link.
5. Save setup, reload the app, choose Battle and **Resume current setup**. The unit remains upstairs and the door remains open.
6. On your own terrain, adjust traversal/cover settings or apply damage and recheck movement/sight. Move units off a structure before destroying their supporting floor.

Board destination picking handles ground/platform points. Use the destination surface dropdown and XYZ fields for exact interior and floor targets. An access link connects two explicit walkable coordinates; an access-point marker alone does not create a wall opening.

## Verification

- Production build and type checking pass. The existing large JavaScript bundle warning remains.
- 105 TypeScript tests and 13 Python tests pass.
- Full 36-test browser regression passes. Following the final door-button layout fix, the affected spatial workflow passes again, including bounds checks at 1024px width.
- Acceptance covers closed/open doors, unit width/height, thin terrain crossings, circular woods, affordable detours, explicit bridges and ramps, floor/platform links, low ceilings, grid alignment, sight/cover/destruction and saved interior positions.
- Separate hands-on browser check confirmed closed-door blocking, opening the door, previewing and committing entry. No page errors were reported. Spatial screenshots at normal and compact desktop widths were visually reviewed.
- Dense-board regression measured median 16.7ms and p95 16.8ms with 100 structures, 20 elements and 20 markers on this machine.
- An earlier run hit the coordinate-based Phase 1 selection test once; its isolated rerun and the final full run both passed. The cause was not established.

Screenshots: `verification/batch3-spatial.png` and `verification/batch3-compact.png`.

## Boundaries before Batch 4

This is spatial gameplay tooling, not a complete playable battle. Movement allowance is per move; turn/action spending, attacks, armor/penetration, automatic damage, elimination and victory belong to Batch 4. Dangerous terrain currently warns. Using a terminal/access point records its state; authored game-rule effects follow in the battle loop.

Measured routing uses bounded geometric search, not an unlimited continuous-path solver; difficult cases can report the search limit. Grid destinations follow grid-size offsets from the unit's current position. Terrain and visibility conventions are configurable project policies, not a claim of compatibility with every published game.

Phase 2 ends after Batch 4 / milestone 2.4 is implemented and verified. Phase 3 automation has not started.
