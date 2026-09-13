# Compact panels and clearer hierarchy — browser audit and implementation plan

**Audit only. No application code changed.** Reviewed `UI/UX` at `8f42fde` against the running app on 13 September 2026. This plan incorporates the user's populated-Library screenshot and supersedes the earlier, lighter Library proposal.

## Recommendation

Replace expandable cards for simple records with compact rows. Reserve expansion for information that actually needs more space. Strengthen category boundaries while reducing the number of boxes inside each category. The current problem is primarily layout and information hierarchy, not a need for smaller text.

Start with Library. A working example of this pattern will provide the reusable row, section header, icon action and compact form components for the remaining panels.

## Browser evidence and coverage

Used real Chrome controlled through Playwright: clicked panels, selected records, opened editors, expanded disclosures, changed form modes/toggles, loaded advanced examples, ran a mechanic test, entered deployment, opened rule dialogs, visited every game-system tab and attempted a live ranged attack. Scrolled long panels/forms and captured their successive visible portions. Reviewed contact sheets and enlarged representative problem screens.

The audit ran in an isolated browser context populated through **Add test content**. It preserved the user's open browser and saved data. Main review at 1440 × 900, repeated eight-panel inspection at 1024 × 720 and 768 × 480, plus compact Stat/Unit/Team dialogs and live Battle.

Evidence is in [the screenshot gallery](verification/density-audit-2026-09-13/index.html). Each image is linked at full resolution and annotated with its surface-specific diagnosis and proposal. `manifest.json` records screen text and scroll dimensions; `measurements.json` records stat-row measurements and captured console errors.

| Workflow | Interactions and screens reviewed |
|---|---|
| Library | Populated categories; expanded Stat, Faction, Unit, Team and Equipment records; files/test-content disclosures; all five New and Edit dialogs; compact Stat/Unit/Team forms |
| Board | Settings, Board files, Next steps, compact layout |
| Structures | All type categories; On board list; selected building; dimensions/appearance; attached elements; doorway editor; multiple selection |
| Objects | All five populated types, On board list, selected objective inspector |
| Camera | Presets, expanded camera controls, Display and Guides |
| Field Guide | Workflow introduction, keyboard/camera, structures/attachments, saving/returning, terms/display |
| Mechanics | Populated saved checks, utilities, New authoring, stat bindings, advanced dice, critical controls, outcome rule, sandbox, references, opposed and success-pool modes, cancellation, actual test result and detailed audit output |
| Battle setup | Team selection, files/examples, eight-model deployment, selected unit, readiness, checks/objective, initiative, reactions, recovery, resource costs, action economy |
| Advanced game system | All ten tabs: System, Actions, Statuses, Sequences, Resources, Equipment, Interrupts, Areas, Movement, Scenario/terrain |
| Spatial configuration | Movement settings, interactive terrain, terrain behavior, floor/platform access links |
| Live Battle | Status, active unit/target, action costs, manual dice, movement, terrain/objective, latest event, full log, file/example controls, post-attack feedback and compact viewports |

This covers the principal application surfaces and their listed expanded states. It is not an exhaustive test of every data-dependent combat prompt, every possible form value or every attachment variant. OS file/color pickers, full battle completion, interrupt/reaction choice windows, and all sequence-resolution branches were not exhaustively exercised. These remain explicit implementation-verification targets, not implied passes.

## Findings and proposed treatment

### 1. Library: use rows, not nested cards — first priority

The expanded Health record measures **146.6px high** to show its name, range and Edit/Delete actions. Closed records are 43px high but conceal their useful range. A 36–40px row can expose the complete simple record with roughly 73% less height than the expanded card; that is a design target, not an implemented result.

Proposed row:

```text
STATS · 6                                      [+]
Dex                 0–10                   [✎] [×]
STR                 0–10                   [✎] [×]
Health              0–20                   [✎] [×]
```

Use a pencil for Edit and a trash icon for Delete in the actual interface, keeping X for Close/Cancel. Both actions remain visible, keyboard reachable and explicitly labelled for assistive technology. No expansion needed to read a stat range. Editing can happen within the row: name, minimum, maximum, green check and red cancel. Preserve existing save/validation behavior underneath.

Use category-specific row summaries:

| Category | At-a-glance row | Extra detail |
|---|---|---|
| Stats | Name · range · edit/delete | None needed to browse |
| Factions | Color swatch · name · edit/delete | None needed to browse |
| Units | Name · faction · cost, optionally HP/Move on line two | Loadout, appearance and full stats in a separate detail/editor view |
| Teams | Name · model count · points/budget | Roster rows: profile · quantity · remove |
| Equipment | Name · kind · slot · cost | Effects, restrictions and notes on demand |

Do not force every category to use the same card template. Keep the same action alignment and spacing across their different summaries.

### 2. Library: make category boundaries unmistakable

The current blue outline is used for search fields, rows, selected records and sections. The strength of a border does not reliably tell the user what it contains. Category headings are visually close to ordinary rows, while expanded records push the next category far away. The expanded populated Library reaches **2,253px** at desktop; the compact captured state is over 2,000px long.

Recommended default: one category strip — **Units / Teams / Equipment / Stats / Factions** — with a count and an obvious active underline. Show one category's rows at a time. Use one search field for the current category, with its scope in the accessible label, and one labelled New action. Keep Files and Test content in a secondary overflow menu.

If an all-categories view remains useful, give it distinct section headers: blue title, count, add icon, stronger top divider and 16px between groups. Use only subtle horizontal separators between rows. Avoid a border around every text/value pair. Do not keep both global and five category search fields visible together.

### 3. Authoring: compact fields and correctly sized dialogs

Stat and Faction dialogs are too wide for two or three fields. Team roster entries use separate full-width Profile and Quantity rows; three entries occupy most of the right column. Unit forms show empty Slots and Loadout sections and preview explanations before the user has chosen to use them.

Use content-sized Stat/Faction editing. Use a compact roster table with **Profile / Qty / Squad / Remove**, with Squad omitted until used. Put team name, faction and budget together; show `4 models · 90/100 pts` once. For Units, show name/faction/cost and a compact stat grid first; disclose Appearance, Slots and Loadout with counts. Equipment starts with name/kind/cost; show slot and restrictions only when relevant. Put long notes and explanatory text behind a clearly named disclosure.

Use one consistent, visible Save/Cancel area. Keep save actions labelled; icon-only controls work better for repeated row actions than for committing an entire form. At short heights, preserve a useful body viewport instead of spending it on oversized headers and footers.

### 4. Structures, Objects and inspectors: align repeated controls

Structures has stacked mode buttons, table headings, type rows, counts and color inputs. Objects mixes creation choices, an always-visible Objective diameter and placed objects. The inspector adds further full-width actions and repeated dimensions.

Use compact **Add / On board** tabs in both panels. A type row should contain icon, white name, count and a properly sized color control or Appearance action. Put selected-type parameters immediately below the selected row; Objective diameter should appear when Objective is selected. Keep the placement instruction to one context-specific line.

Use compact inspector property rows and group dimensions/position in a labelled grid. Keep the useful floor stepper. Put Duplicate/Delete in a consistent action strip; keep Delete red. Attachment rows can show `Doorway · F1 · South` with edit/select affordance. Selection, hover and focus must remain visually distinct.

### 5. Board and Camera: separate settings from occasional actions

Board combines identity/dimensions, replacing the board, clearing objects, file actions and guidance. Camera combines presets, reset, navigation instructions and visual effects. These different tasks look equally important.

Show name, dimensions and Grid/Snap compactly. Move New/Clear/Import/Export into Board actions, with the existing explicit replacement explanation retained at the relevant action. In Camera, use a compact preset strip and reset icon; place visual options in aligned label/toggle rows. Put controls reference behind Help. Keep useful canvas quick controls, but avoid repeating their full instructions in multiple places.

### 6. Mechanics: separate browse, define and test

Four saved checks take **913px** of panel content at desktop. Each check has a summary plus large Edit and Test buttons. In authoring, advanced settings grow one column while the other becomes empty; enabled advanced options reached **3,406px**, and adding an outcome rule grew the form further. Test result/audit output extends the same form again.

Use saved-check rows: `Name · 2d6 ≥ 8 · pencil · roll`. Use Definition / Test / Advanced views within the editor. Group dice count/sides, operator and target into a compact expression row. Make binding rows `source · stat · destination · multiplier · remove`. Give each advanced section a title and a separate short summary with real spacing — screenshots show strings such as `Outcome rules0 configured` and `Sandbox stateIndependent…` visually running together.

Show a short test result first, then Distribution / Event details / Raw audit on demand. Keep seed and repeat/export controls with the test view. Preserve explanatory rules where needed, but do not repeat them beside every control.

### 7. Battle: one current task, one primary action area

Setup combines roster, selected-unit values, placement, rules and advanced terrain configuration in one scroll. Live Battle keeps completed setup steps, a large status block and three exit paths. At 768 × 480, a floating exit overlaps the panel header and the remaining control viewport is very small.

Use actual **Teams → Deploy → Rules → Play** views. During Deploy, use team-grouped compact roster rows with placement state and put the selected unit's placement action next to its selection. During Rules, show compact summary rows with edit icons: `Reactions Off ✎`, `Actions 2 AP/unit ✎`, `Recovery Off ✎`.

During Play, use a compact `Round · Team · HP · AP` header and a stable current-action area. Keep targets and relevant action parameters together. Put logs, detailed status, files and examples behind separate disclosures. Retain clear labels on unfamiliar combat actions; replacing every battle action with an unexplained icon would reduce usability. Keep one exit and clear context-specific save controls.

### 8. Battle rule dialogs: settings first, explanation second

Reaction rules devote one column to three controls and the other to several paragraphs. Recovery, resources and initiative repeat the same large-dialog pattern. Action economy already groups costs more efficiently and can inform the common pattern.

Use compact label/control rows, small numeric inputs and concise summaries. Place full rule explanations in “How this works”. Show configurable costs as an action-by-resource table instead of separate wide form fields plus a second summary of the same data. Keep inactive options out of the main view, with a summary explaining how to enable them.

### 9. Advanced game system and terrain: hide technical detail, preserve access

The ten-tab bar wraps into multiple rows. Definition lists print names and internal IDs, sometimes nearly identical. Resources combines pools and numerous recovery entries; Movement combines normal and forced movement. Several tabs expose structured JSON as ordinary one-line fields, which is neither compactly understandable nor comfortable to edit.

Use grouped navigation and one selected definition at a time. Apply the Library row pattern to definitions. Hide internal IDs under Technical details with a copy action. Separate Pools / Recovery and Movement / Forced movement. Provide compact form controls for supported fields, and retain a clearly labelled Expert JSON editor with adequate space and validation for advanced structures. This is a larger authoring project, not a cosmetic CSS fix; preserve schemas and executable rules.

For spatial configuration, put selected terrain and its current behavior together. Use one behavior summary row and conditional fields. Represent access links as `From · To · Cost · Enabled · Edit/Delete`, rather than a long sequence of unrelated full-width inputs.

### 10. Field Guide and feedback

The narrow Guide produces long wrapped instructions; the same blue lines also separate ordinary settings elsewhere. Use task headings, short steps and a compact shortcut table. Link to the relevant Guide topic from the associated control. Keep rare explanations available instead of deleting them to meet a word count.

Show errors near the affected field/action, with the blocking reason and correction. The audit captured **three React duplicate-key console errors** during the advanced workflow. The exact triggering component was not isolated; investigate this before declaring the redesign regression-free. There was no evidence collected that proves these warnings caused lost data.

## Shared design rules

- Solid black surfaces; white row labels and values; blue category headings, navigation and edit affordances; neon green confirm/on; red cancel/delete/off. Preserve meaningful terrain/faction swatches.
- Start with 36–40px desktop rows, 13–14px readable text, 28–32px icon hit areas with spacing; use larger touch targets where needed. Reduce padding and duplication before font size.
- Use one strong section boundary, subtle row separators and a blue active/focus indicator. Do not add another nested box to solve every hierarchy problem.
- Use pencil, trash, plus, duplicate and reset icons where familiar. Give each an accessible name and hover/focus tooltip. Essential actions must work without hover.
- Permit a second line for long names or essential metadata. Avoid silent clipping; keep action columns stable. On compact screens, reduce visible columns before squeezing labels.
- Keep dropdown summaries informative: `Loadout · 2 items`, `Restrictions · None`, `Recovery · Off`. Do not hide the reason a primary action is unavailable.

## Implementation sequence and acceptance

1. **Library and shared row primitives.** Compact Stats/Factions, category navigation, single scoped search, stable row actions and clear section styling. Acceptance: a stat name/range/Edit/Delete is readable without expanding; at least six simple rows visible at 1024 × 720; existing CRUD and references preserved.
2. **Library editors and other lists.** Compact Team roster, Unit/Equipment sections, content-sized dialogs; apply rows to saved Mechanics, Structures and Objects. Acceptance: repeated entities fit on one or two lines; selecting/editing does not rearrange the entire list or lose scroll/search state.
3. **Board, Camera, inspectors and Guide.** Consolidate occasional actions and contextual help. Acceptance: settings and actions are visually distinct; no input/shortcut conflicts; selected-object context stays obvious.
4. **Mechanics and Battle workflow.** Split definition/test/advanced and teams/deploy/rules/play; reduce fixed chrome and repeated exits. Acceptance: current action is visible at compact heights, headers never overlap controls, Save context is explicit.
5. **Advanced authoring and verification closure.** Compact definition selectors, readable JSON fallback, terrain/access tables, duplicate-key diagnosis and conditional combat-dialog review. Acceptance: no unexplained internal identifiers in normal views, no new console errors, saved formats and gameplay tests unchanged.

Verify each implemented batch in real Chrome at the three audited sizes, plus 200% zoom and keyboard-only use. Check tab order, visible focus, Escape/return focus, text editing versus canvas shortcuts, icon accessible names, hit targets, long names, search/filter state, error states and persistence. Run appropriate existing unit/E2E checks after implementation. The full regression suite was not rerun for this audit because application source was not edited.

**All changes above are proposed, not implemented.** The audit artifacts are separate from the current app and the earlier audit files.
