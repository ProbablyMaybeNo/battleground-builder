# UI density implementation — 13 September 2026

Implemented on `UI/UX`, based on `8f42fde`. No gameplay engine, saved schemas or persistence services changed.

## UX changes

- **Library:** one active category with counts and scoped searches remembered per category. Stats and factions use compact rows with readable values and labelled pencil/delete icons. Desktop stat rows measure 39px, versus the audited expanded stat's 146.6px (about 73% less height). Complex previews sit outside the list. Yellow marks the active section; names and values are white, edits/navigation blue, positive actions green and destructive actions red.
- **Editors:** content-sized Stat/Faction dialogs; tighter team roster and loadout quantity rows; stat grids; Appearance, Squads, Slots, Restrictions, Modifiers and Notes disclosed when needed. Existing drafts, validation and reference deletion safeguards remain.
- **Board workflows:** New board dimensions are clearly separated from current-board editing. Objects uses Add/On board views and shows objective diameter only for objective placement. Structure/object lists have subtle separators and white names. Camera presets and inspector property rows are smaller; marker notes are optional. Field Guide instructions match the new navigation.
- **Mechanics:** Definition/Advanced/Test views retain the same draft. Outcome audit is optional. Errors remain visible across views; switching views resets their scroll position.
- **Battle:** Deploy/Rules views, placement controls before optional unit properties, compact roster and rule summaries, shorter live team/status display and disclosed scores/mode. The floating exit appears when the Battle panel is closed; the duplicate third exit is removed. Entering live battle starts at the top of its controls.
- **Advanced rules:** compact definition selector; copyable IDs under Technical details; Pools/Recovery and Movement/Forced movement views; multiline Expert JSON with visible parse feedback; optional actor/target restrictions and readable access-link rows. Target-kind toggles expose pressed state and green/red meaning.
- **Accessibility/feedback fixes:** focus filtering excludes hidden disclosure controls, icon hit areas remain usable, long names wrap, and the old 760px app minimum width no longer clips narrower viewports. Initiative and Action Economy editor keys now differ, resolving the duplicate-key cause identified in the audit.

## Verification

- Production build passes. Existing large-bundle warning remains.
- Final canonical source suite: **252 tests / 45 files passed**, matching the 45 tracked test files in HEAD. The initial discovery run reported 501 tests / 89 files; no tracked source tests were removed or skipped. The precise source of the earlier additional discovery was not retained.
- **7 browser regressions passed:** Library CRUD/search/reload/references/reflow; Mechanic view draft retention; distinct Battle editor identities; modal keyboard isolation and focus restoration; real board deployment and independent live stats; reaction persistence through both exit routes and saved reload. The two density tests passed again after the last advanced-control refinements.
- Manual Playwright interactions in isolated Chrome at **1440×900, 1024×720 and 768×480**, including populated panels, Library editors, all ten advanced-system views, deployment, live demo, inspector, and reaction screenshots from the regression run. **720×450** checks 200%-equivalent reflow for a 1440×900 window; native browser zoom itself was not driven. Long names wrap and the document width equals the viewport at 720px.
- Axe WCAG A/AA scans reported no violations for the Library panel, live Battle panel and sampled advanced action dialog. These scoped scans are not a whole-product accessibility certification.
- Final clean-page console/page-error capture is empty. Temporary Vite reload errors during an incomplete edit are retained separately in `transient-dev-errors.json`; the build and clean-page checks subsequently passed.
- [Screenshot gallery](verification/density-implementation-2026-09-13/index.html) contains iterative, final and regression evidence. `manifest.json` records captured states; `final-checks.json` records final coverage. Historical screenshots overwritten by existing tests were restored; this run's copies use the `regression-` prefix.

## Remaining UX concerns and coverage limits

- Advanced authoring still contains expert concepts and explicit reference fields. Structured JSON is intentionally retained for unsupported form types; this pass does not replace every expert editor with a guided form.
- Very long names expand beyond two lines to preserve the full text. Large rosters and short screens still require scrolling.
- Conditional interrupt/sequence dialogs and every advanced combat combination were not exhaustively revisited. Reaction return-fire and saved-state flows were exercised. OS file pickers and native 200% browser zoom were not manually reviewed.
- The entire legacy E2E collection was not run. Tests outside the verified set may still need navigation updates for the category/disclosure/view changes.

## Files changed

- `e2e/batch8.spec.ts`
- `e2e/deployment.spec.ts`
- `src/main.tsx`
- `src/ui/App.tsx`
- `src/ui/AuthoringDialog.tsx`
- `src/ui/BattlePanel.tsx`
- `src/ui/BattleProgress.tsx`
- `src/ui/CombatPanel.tsx`
- `src/ui/ContentPanel.tsx`
- `src/ui/EquipmentEditor.tsx`
- `src/ui/InitiativeEditor.tsx`
- `src/ui/Inspector.tsx`
- `src/ui/MechanicsPanel.tsx`
- `src/ui/MilestoneAuthoring.tsx`
- `src/ui/Panels.tsx`
- `src/ui/ReactionEditor.tsx`
- `src/ui/RecoveryEditor.tsx`
- `src/ui/ResourceEditor.tsx`
- `src/ui/SpatialPanel.tsx`
- `src/ui/WorkspacePanelFrame.tsx`
- `src/ui/density.css`
- `e2e/ui-density.spec.ts`
- `UI-DENSITY-IMPLEMENTATION-2026-09-13.md`
- `verification/density-implementation-2026-09-13/` (screenshots, gallery and verification records)
