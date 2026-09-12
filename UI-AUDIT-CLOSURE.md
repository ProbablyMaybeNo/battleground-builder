# UI/UX audit completion pass — September 12, 2026

Scope: the desktop board editor audited in `UI-UX-AUDIT.md`, plus compact desktop editing. Work stays on `UI/UX`; gameplay rules and persisted schemas are unchanged.

## Batch 1 — Navigation and workflow guidance

- Workspace panels move focus into their controls, return it to the rail on close/Escape, and retain scroll position within the page session.
- Field Guide's text region is keyboard-scrollable without moving selected board objects. The board has a named keyboard focus target.
- Camera has independent Display and Guides disclosures, remembered between panel visits; presets remain visible first.
- Compact Board info retains secondary readouts without crowding the canvas. Empty boards provide Set board, Add structure, Place object and Field Guide actions.
- Battle progress stays outside the scroll area, with explicit deployment, rules, live, paused and finished context. Begin setup has an adjacent disabled reason.

## Batch 2 — Accessible editing and stress handling

- At compact widths the active panel owns the available space; Edit selection explicitly hands off to the inspector without losing selection. Guidance and quick controls fit beside the inspector.
- Structure types, placed structures, object types, placed objects and camera presets expose selection state. Selected catalog/list items also use a thicker edge.
- Dialog save errors receive focus and scroll into view. Library drafts survive Escape and failed saves; Mechanics rejects empty names before saving.
- Token color has the correct accessible label; an empty team explains its unit-profile prerequisite.
- Battle logs have a bounded keyboard-scrollable region, search/no-match feedback and per-battle session position retention.
- Interior preview rotation remains available with R while typing fields and modal dialogs isolate editor shortcuts.

## Batch 3 — Acceptance evidence

The 12 original desktop audit findings are addressed. Verification completed on the local `UI/UX` checkout:

- Main Playwright suite: **87/87 passed** in real headless Chrome, including 22 visual snapshot comparisons.
- Independent QA mission suite: **25/25 passed**, invoked directly without the notification runner. Covers drawing, geometry, camera, selection, history, persistence/import errors, deployment, simulation state and actual rendered pixels.
- Final keyboard/form follow-up: **11/11 passed**, including repeated failed saves, Field Guide keyboard isolation and interior preview rotation.
- Production typecheck/build passed; **498 unit tests across 88 files passed**. The existing large JavaScript bundle warning remains.
- All eight workflows were checked at **1440×900, 1024×720, 768×600, 768×480 and 1024×480**. Automated bounds and control-separation checks passed, with no captured console errors or uncaught page errors in that matrix.
- Visual review sampled desktop/compact panels, short-height Battle and Field Guide, Camera groups, selected-object inspector handoff, long names, expanded properties and join warnings. Forty viewport/workflow screenshots and the refreshed snapshot set are retained; this is not a claim of manual review of every captured image.
- Axe checks passed for all eight panels and all five Library authoring dialogs in Clean display and maximum glow, plus the populated live Battle panel. Focus return/wrapping, failed-save recovery, draft retention and shortcut separation have dedicated browser checks.
- Stress coverage: 120 profiles, 100 stats in a compact Unit form, 100 placed structures and a searchable 600-event battle log. Clean display and live OS reduced-motion changes were verified by measuring camera settling in the browser.

Evidence: `verification/ux-chrome-*`, `verification/ux-closure-*`, `e2e/polish.spec.ts-snapshots/`, and the three new `e2e/ui-*` acceptance files.

| Original finding | Implementation / acceptance evidence |
| --- | --- |
| Clipped board instruction | `ui-workspace-chrome`: guidance bounds, width and separation from controls |
| Battle setup dead end | Library entry path and adjacent Begin setup explanation; authoring/deployment/browser battle tests |
| Battle task context | Persistent progress header; 600-event log test and battle screenshots |
| Weak Library overview | Existing counts/disclosures/search; 120-profile stress tests and dialog checks |
| Flat Structures catalog | Existing remembered categories; pressed states and 100-structure list retention test |
| Objects creation vs existing list | Existing Add object / On board sections; selected object feedback and editor tests |
| Mechanics empty state | Existing workflow/example; dialog save/error recovery and mechanics regression |
| Camera grouping | Separate Display and Guides; remembered disclosures, readable presets, display tests |
| Color/icon-only controls | Labels, pressed states, selection edges, focus outlines, axe checks |
| Terse vocabulary | Existing Field Guide workflow, AP/LOS/ISO definitions and X-ray explanation |
| Crowded compact chrome | Board info disclosure, separate guidance/control rows, short-height navigation scrolling |
| Empty board next action | Four direct actions in the empty-board prompt and Board guidance |

## Verification boundaries

Automated accessibility checks are not a screen-reader certification. This pass does not claim exhaustive coverage of every combination of advanced rules or phone/touch editing. The original audit is desktop-focused. Independent game-balance and engine QA remain separate from UI acceptance.

## Files changed

- Navigation and layouts: `src/ui/App.tsx`, `Panels.tsx`, `WorkspacePanelFrame.tsx`, `BoardInformation.tsx`, `DisplayControls.tsx`, `BattleProgress.tsx`, `styles.css`, and the focusable wrapper in `src/scene/BoardScene.tsx`.
- Authoring and battle feedback: `src/ui/ContentPanel.tsx`, `MechanicsPanel.tsx`, `FormError.tsx`, `BattlePanel.tsx`, `CombatPanel.tsx`, `BattleEventLog.tsx`.
- Acceptance: three new UI browser test files; updates to `ui-workspace-chrome`, `ui-library-stress`, `batch3` and `extended`; refreshed visual baselines/evidence; `package.json` and lockfile add the axe browser test dependency.
- Audit records: this report, `UI-UX-AUDIT.md` and `UI-UX-SWEEP-STATUS.md`.

Remaining UX follow-ups are full phone/touch editing and manual assistive-technology review. The detailed forms were tested for naming, invalid ranges, drafts, focus and compact overflow; every possible per-field rule combination is not claimed. No original desktop finding is left pending within the documented acceptance scope.
