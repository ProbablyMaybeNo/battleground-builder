# Testing branch QA — 2026-09-11

Source: `bf01e456c2e230ffd06dd04cd43bce8688340ef8`. Changes are tests and visual references only; application architecture and gameplay are unchanged.

## Results

| Check | Baseline | Verified result |
| --- | --- | --- |
| TypeScript and Vite production build | Pass | Pass |
| Vitest (`npm test`) | 249 passed, 44 files | 249 passed, 44 files |
| Python (`py -3.13 -m unittest discover -s simulation -p 'test_*.py'`) | 16 passed | 16 passed |
| Existing E2E suite | 63 passed, 6 failed | All six failures passed targeted retesting |
| QA missions | 24 passed, 1 failed | Full suite: 25 passed |
| New browser-health tests | Added during QA | 2 passed, at 1440px and 1024px |

The final targeted E2E run contains eight passing tests: six repaired existing tests and two new tests. Combined with the 63 unchanged passing tests, all 71 E2E cases have passing verification. This was a baseline run plus targeted retests, not a single final 71-test run. No retries or skipped tests were used. Machine-readable counts, test names and timings are in the adjacent JSON report.

## Coverage

Real Chrome workflows covered board creation and editing, snapping, interior walls/openings, rotation, selection, clipboard, undo/redo, import/export, local persistence, library authoring, deployment, battle activation, action economy, reactions, resources, recovery, movement, visibility, advanced mechanics and equipment. Dense-board editing also passed.

The new health tests navigate all eight workspace panels, run a demo battle, save/reload it and return to editing. They assert no console errors, uncaught exceptions or HTTP errors. Both tested widths were clean. A separate interactive Chrome check confirmed the rendered demo board and return to the original editor board.

All 22 refreshed polish references were reviewed in labelled contact sheets. They cover board, camera, display controls, guide, terrain, objects, structure properties, long names, join warnings, elements and markers at 1024px and 1440px. The four polish tests subsequently passed with snapshot updates disabled. This verifies those captured states, not every possible UI state or browser/GPU combination.

## Changes and diagnosis

- `e2e/batch3.spec.ts`: open the existing Advanced movement and terrain checks disclosure after import and resume. The test previously queried its hidden region.
- `e2e/display.spec.ts` and `e2e/polish.spec.ts`: open the existing DISPLAY AND GUIDES disclosure before using its controls.
- `testing/missions/vis.spec.ts`: measure the rendered outline at the known footprint edge, including its disappearance on deletion. The old centre sample averaged a dark fill against a dark grid and failed despite a visibly rendered structure. The change threshold remains 12; the outside-footprint control remains intact.
- `e2e/polish.spec.ts-snapshots/`: refresh 19 changed Windows references (22 reviewed in total) for the UI already in the source commit, including board guidance, labelled quick controls and updated inspector content. No product styles were changed to fit references.
- `e2e/runtime-health.spec.ts`: add browser-error and demo recovery coverage at two widths; accept the toolbar's existing compact label when shortcut letters are hidden.

## Isolation and remaining limitations

Initial inspection confirmed `Testing`, with only pre-existing untracked `verification/ux-initial.png`. During the first browser run another process edited `src/ui/App.tsx` and `src/ui/styles.css`, and later switched the shared checkout to `main`. This QA task did not switch branches. The first shared run (61 passed, 8 failed) is not used as the stable branch result.

Validation was repeated against a `git archive` snapshot of the source commit under `test-results/qa-source`, served on dedicated port 5208. Only QA edits were copied into that snapshot. The QA commit is created directly on the `Testing` reference using an isolated index, leaving the shared checkout and its index unchanged. No merge or push is performed.

The shared run's two interior-rotation failures did not reproduce against the committed source: both original tests passed there. They occurred alongside an uncommitted keyboard-focus guard in App.tsx and remain outside this verified commit. Concurrent edits and generated shared verification artifacts are not included in the QA commit.

No failing checks remain for the tested snapshot. The existing Vite bundle-size warning remains (approximately 1.70 MB minified JavaScript). Current concurrent edits on `main` are not certified by this report. These results are Windows/Chrome-specific and do not certify cross-browser support or game balance.

## Reproduction

Start `npm run dev -- --host 127.0.0.1 --port 5208 --strictPort` from the desired stable checkout. For the inherited suite set `PLAYWRIGHT_BASE_URL=http://127.0.0.1:5208` and run `npm run test:e2e`. For QA missions set `QA_BASE_URL=http://127.0.0.1:5208` and run `npx playwright test --config=testing/playwright.config.ts`.

The final targeted command was `npx playwright test e2e/batch3.spec.ts e2e/display.spec.ts e2e/polish.spec.ts e2e/runtime-health.spec.ts`, without snapshot updates. Full baseline logs, traces and review sheets remain under the original workspace's ignored `test-results/` directory.
