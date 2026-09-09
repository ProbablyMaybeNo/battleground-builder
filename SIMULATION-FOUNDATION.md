# Simulation foundation

The existing Phase 1 editor board remains the only editable board. `simulationInput` validates and snapshots its domain data; it does not create a second editor or replace any rendering. Full original structure parts, floor counts, attached openings, terrain types, markers and IDs are retained. Geometry envelopes are transport metadata, **not yet movement or visibility rules**. Decorative trees and waves do not enter gameplay geometry.

## Run locally

Use `npm run dev` from this project folder. Open http://127.0.0.1:5173/ and choose **Dice**. The Mechanics lab can validate the open board's data connection, save a mechanic, run a seeded check, repeat its saved command and export the recorded test.

The local bridge needs Python 3.13 on Windows (`py -3.13`). Set `NEXUS_PYTHON` to an executable path to override discovery. Each request runs in a separate hidden Python process with a 15-second deadline. It imports only the project-local vendored generic core; the Settlements application does not need to be running.

`npm run preview` also includes the bridge. Uploading `dist` alone to a static host does **not** provide the Python service. A distributable bundled runtime remains future packaging work; this milestone supports the approved local development workflow.

## Contracts

- Editor files remain version 1 and use the existing parser/migrations.
- `nexus.simulation_input` version 1 contains the board and a `wargame.scene` version 1 transport view, in inches with Z elevation.
- `nexus.mechanic` version 1 stores the authored check.
- `nexus.check_run` version 1 stores initial state, the exact check command, engine source hash, seed, explained result, event and final state. The saved record also contains the board snapshot and mechanic.
- Repeating a saved test uses its original command and board, not subsequently edited controls. A changed engine hash is rejected rather than silently claiming the old result was reproduced.
- Mechanics and test records use IndexedDB independently of the editor's persistence and undo history.

The UI currently exposes summed dice, highest/lowest die, success counting, positive/negative modifiers, numeric comparisons, higher-score opposed checks with explicit ties, one reroll of natural ones, and one non-chaining bonus die on maximum faces. Success pools currently require an at-least goal and have no numeric modifier. Broader configurable conditions and stat bindings belong to 2.2.

The local `/api/simulation/experiment` harness connects the generic success-gated check pipeline for integration tests, limited to 10,000 trials per request. It is a check experiment, not a battle simulator. Its UI and broader authoring belong to the dice milestone; automated battles remain Phase 3.

## Verification and provenance

- `npm test`: board adapter, archived board compatibility, deterministic commands/events, numeric check examples and bridge errors, plus existing editor tests.
- `py -3.13 -m unittest discover -s simulation -p 'test_*.py'`: source hashes, legacy event contract, sequential experiments and invalid requests.
- `npm run test:e2e`: actual browser workflows, persistence and editor regressions.
- `npm run build`: TypeScript and production build.

`milestones/phase1-baseline` contains a recoverable source archive and representative existing board files. `simulation/vendor/SOURCE.json` records the exact generic modules reused. `simulation/fixtures/provenance.json` identifies the frozen legacy journal used only to test event reading/cursors; its source game's board and rules are not used by the application.

## Remaining work

The Battle panel now deploys saved team instances in the existing board scene, with ground/platform setup placement and save/resume. It does not yet enforce gameplay movement/LOS, execute combat or complete a battle. Continue the approved 2.1–2.4 sequence on the existing board, and record the Phase 2 completion gate before beginning Phase 3. Full battle command schemas and spatial legality must be verified with the corresponding milestones; a valid data snapshot alone is not evidence of legal gameplay.


### Equipment and unit stat checks
The Library now stores equipment, unit tags, slot capacities and loadouts. Equipment bonuses stay separate from base stats. Mechanics Lab can bind acting/target profile or live-unit stats to supported numeric check fields; its result records the source values and equipment contributions. Saved checks repeat their original resolved command even after library edits. Equipment kinds and notes do not yet execute combat/status effects.
