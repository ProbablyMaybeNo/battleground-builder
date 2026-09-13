# Decluttering UX/UI audit — 12 September 2026

Status: **audit and proposals only; no interface changes made in this review.**

Reviewed local app at http://127.0.0.1:5173/. Checkout is `UI/UX`, commit `2501967`; local `main` resolves to the same commit. No branch switches, merges or pushes were performed. This report supplements the earlier implementation report in `UI-DECLUTTER-AUDIT.md`; it does not mark the findings below implemented.

## Design direction

Prioritize the current task, then its next action, then optional detail. Keep black surfaces, white content, blue navigation, neon green confirmation/on states and red cancellation/removal/off states. JetBrains Mono is already loaded and is the computed font in every sampled workflow panel.

Use the requested 60/30/10 balance as a visual hierarchy guideline rather than a literal pixel quota: black should dominate, blue should organize the interface, and strong action accents should be scarce. Preserve terrain, faction and object colors as meaningful user content. Retain labels, icons and programmatic states so color is not the only cue.

Use disclosure sections for optional settings, compact tabs for alternate tasks, and dialogs for bounded creation/editing. Adding more containers indiscriminately would increase navigation work. Primary actions and immediate blockers must remain visible.

## Findings and proposed changes

P1 = substantial interference with the main task or a confirmed accessibility/layout defect. P2 = clarity, efficiency or hierarchy improvement. These are audit priorities, not claims that underlying gameplay is broken.

| ID | Priority | Observed issue | Proposed change |
|---|---|---|---|
| D01 | P1 | At 768 × 480, the live Battle content viewport is only **157px** tall for **1,390px** of content. Its fixed title, exit, completed setup steps and status messages consume the space needed for actions. At 1024 × 720, the initial status card still pushes actionable controls below the fold. | Replace completed setup progress with compact live round/turn information. Keep the active-unit action group visible; disclose scores, history and detailed status. |
| D02 | P1 | Live Battle exposes three exits: panel-top Back to board editor, floating Return to board editing, and Return to editor at the bottom. At 768px the floating button overlaps the panel header. Compact Board info also intrudes into the inspector header area. | Establish a shared overlay layout. Use one contextual exit while the Battle panel is open, with an accessible fallback when closed. Reserve space for compact board information; never overlay header controls. |
| D03 | P1 | Deployment content is **2,790px** tall within a **424px** viewport at 1024 × 720. Repeated reserve counts, guidance, roster and profile detail precede Arm placement; extensive rule settings follow in the same scroll. | Separate Deploy and Rules stages. Put selected-unit placement beside its selection controls, reduce repeated counts, and disclose profile detail. Keep readiness and the next action visible. |
| D04 | P1 | Global green Save board remains prominent in Battle while Save setup and battle save actions live elsewhere. The labels identify different operations, but their placement creates an avoidable save-context decision. | Group save actions by current mode with explicit Board / Setup / Battle labels. Improve location and naming without changing which data each operation persists. |
| D05 | P1 | In deployment, the native Demo turn structure select visibly truncates its selected value to approximately “Whole t…”. Run demo battle wraps into a narrow three-line button next to real battle controls. | Move demo controls into a separate disclosure and give selects a full-width row at compact sizes. Verify every selected option, not just container overflow. |
| D06 | P1 | Axe's WCAG 2.2 target-size check flags six visible Structure type color inputs: **23 × 17px** with insufficient spacing. | Increase clickable areas to at least 24 × 24 CSS pixels with adequate spacing, preferably larger for comfortable use; consider moving color editing into an Appearance disclosure. |
| D07 | P2 | Board settings gives Create blank board and Clear board high prominence, each with a warning paragraph. Green Create blank board replaces existing content, despite looking like a routine positive setup action. | Put New board in a bounded dialog with dimensions and a concise replacement warning; move Clear into Board actions. Reserve the strong confirmation accent for the final explicit operation. Preserve Undo behavior. |
| D08 | P2 | Structures opens all three categories and shows zero counts plus color inputs on every row. Two stacked mode buttons and table-style headings precede the first type. At 768 × 480, content is 968px tall within 298px. | Use compact Add / On board tabs, remember category expansion, remove zero-count noise, and defer appearance controls. Keep type selection and drawing guidance close together. |
| D09 | P2 | Objects displays Objective diameter before an object has been chosen, including when another type is wanted. Creation controls and existing objects share one growing list. | Show parameters for the selected object type only. Use the same Add / On board pattern as Structures, with a visible selected-tool state and concise placement hint. |
| D10 | P2 | Unit and Equipment creation expose appearance, tags, slots, loadout and restrictions immediately. Conversely, the two-field Faction form occupies a 976px-wide, 518px-high dialog. New Team offers a form even when no unit profiles exist. | Size simple dialogs to their content. Put essential identity/stat fields first; disclose Appearance, Loadout and Restrictions with useful summaries. Give missing prerequisites a direct next step before presenting an incomplete team form. |
| D11 | P2 | Mechanics authoring presents Save, New, Duplicate and Test in a middle column beside configuration, with distribution output below. Its action placement differs from Library's fixed footer. | Give authoring a consistent Save / Close footer. Separate testing/results from definition fields; put optional settings behind disclosure and secondary document actions in a menu. |
| D12 | P2 | Camera shows full preset controls, Reset camera, open Display and Guides sections; the canvas separately offers Reset view. Grid and Snap also appear in Board and on the canvas. | Keep useful quick access, but make one canonical settings location. Collapse less frequent display/guide options, align reset labels, and avoid repeating explanatory copy in both places. |
| D13 | P2 | JetBrains Mono is consistent, but rail and quick-tool labels are 10px, readouts 11px and the status bar 10px. Many small metadata elements compete with the board. | Reduce persistent metadata before shrinking text. Trial at least 12px secondary labels and 13–14px body/control text; verify reflow and browser zoom. This is a readability proposal, not an automatic WCAG font-size failure. |
| D14 | P2 | Completed Battle checkmarks remain white. Action tone is partly inferred from label text in `Controls.tsx`; native icon controls use separate styling. Several confirmation-like operations can therefore differ by implementation or wording. | Use explicit semantic tones on interactive components and completed states. Audit native controls as well as shared Actions. Keep blue for navigation/selection and green/red for actual positive/negative states. |
| D15 | P2 | Empty Library provides five small plus buttons and “Create with +” guidance. Field Guide tells users to look at labels or expandable sections, without taking them to the relevant control. These are concise but weak next-step cues. | Give the empty state one clear starting action; use a labelled New menu for additional types. Add context links to specific Guide topics and replace generic instructions with short task-specific help. |

## Proposed implementation batches

1. **Layout and accessibility:** D02, D05, D06, D13, D14. Fix overlap, selected-value truncation, hit areas and semantic/readability inconsistencies. Recheck compact layouts and zoom before moving on.
2. **Editor decluttering:** D07, D08, D09, D12. Align Board, Structures, Objects and Camera patterns; preserve drawing gestures, selection, Undo and board persistence.
3. **Authoring and guidance:** D10, D11, D15. Standardize dialog sizing/actions, reveal optional fields progressively, and provide direct prerequisite/help routes.
4. **Battle flow:** D01, D03, D04. Separate deployment from rule configuration and live actions; clarify save context without modifying gameplay or stored formats.

Acceptance for each batch: current action and next step easy to locate; no overlapping controls; complete option labels; keyboard focus and Escape remain predictable; optional sections retain state appropriately; no canvas shortcuts while typing; relevant existing tests pass; real-browser screenshots and error logs are reviewed. No gameplay, schema or persistence changes are proposed.

## Verification performed

- Real Chrome through Playwright, isolated browser contexts against the running local app. Existing user browser storage was not used.
- Opened all eight workflow panels at **1440 × 900**, **1024 × 720**, and **768 × 480**. Captured text, computed font, panel dimensions, button colors/states and screenshots.
- Opened all five Library creation dialogs and the Mechanics creation dialog at 1024 × 720, and exercised Escape dismissal.
- Started the built-in demo to inspect live Battle at 1024 × 720 and 768 × 480, including the bottom of its scrollable controls.
- Imported a demonstration setup with four reserve units in isolated storage, selected a unit and inspected deployment at 1024 × 720.
- Opened the compact Structure inspector through On board → Edit selection. Entered a 200-character Board name: the field wrapped with equal scroll/client dimensions (262px wide, 180px tall), without internal clipping.
- **37 screenshots** captured. Manually reviewed representative screenshots across every workflow and the specific findings above; not every captured screenshot was separately inspected.
- No horizontal overflow in the **24 sampled main-panel states**. This does not establish that every nested control is free from text truncation: D05 demonstrates the distinction.
- No console errors or uncaught page errors in the three successful audit runs.
- Axe checks using WCAG 2 A/AA, 2.1 AA and 2.2 AA tags on all eight panels, New Unit dialog and compact live Battle: **one violation category, six affected Structure color controls**. Other sampled states returned no violations. Earlier tests omitted the WCAG 2.2 tag, which explains why this target-size issue could escape those checks.
- The initial accessibility harness required an explicit browser context; this tooling error was corrected and the scan rerun successfully. It was not an app failure.

Evidence: `verification/audit-review/observations.json`, `accessibility.json`, `depth.json` and the adjacent PNG files. Reproduction scripts are included in the same directory; run from the repository root with the local server running.

Important screenshots: `768-live-battle.png`, `768-live-battle-bottom.png`, `1024-deployment.png`, `1024-deployment-bottom.png`, `dialog-Unit.png`, `dialog-mechanic.png`, `dialog-Faction.png`, `768-inspector.png` and `768-long-board-name.png`.

## Limits and remaining checks

This is a usability audit, not a complete functional regression certification. No production build or full unit/E2E suite was rerun because no application code changed. The prior suite's results are not presented as current-run evidence.

Phone portrait layouts, 200% zoom, full screen-reader navigation, exhaustive keyboard/canvas input conflict checks, very large populated libraries, all inspector variants, and every advanced battle configuration still need targeted verification during implementation. The 768 × 480 check represents a compact landscape window, not complete mobile support. Native color-picker interaction and every dropdown option were not exhaustively exercised.

All fifteen findings remain proposed work. Only this report and audit evidence were added; no new implementation was committed or merged.
