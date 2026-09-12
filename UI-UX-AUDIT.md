# Battleground Builder — UI/UX audit

Audit date: 2026-09-09  
Scope: live desktop app at `http://127.0.0.1:5173/`, current board, all workspace panels, compact viewport behavior, interaction naming, hierarchy, guidance, contrast and clutter.

## Current implementation status

The September 12 follow-up is tracked in [UI-AUDIT-CLOSURE.md](UI-AUDIT-CLOSURE.md), with implementation mapping, browser acceptance and explicit coverage limits. The findings below preserve the original September 9 audit.

## Audit boundary and evidence

The app loaded with meaningful content, no Vite error overlay and no blank state. The live browser reported a 1258 × 622 viewport with hidden page overflow. The open panel measured 300 × 494 and remained within the viewport; its scroll region matched the available height. Primary controls and all eight workspace-panel toggles were present in the interactive snapshot.

Reviewed states and screenshots:

- `verification/ux-audit-home.png`
- `verification/ux-audit-board.png`
- `verification/ux-audit-structures.png`
- `verification/ux-audit-objects.png`
- `verification/ux-audit-camera.png`
- `verification/ux-audit-mechanics.png`
- `verification/ux-audit-library.png`
- `verification/ux-audit-battle.png`
- `verification/ux-audit-guide.png`

This is a UX/UI review, not a claim that engine mechanics are correct. The independent QA chat remains responsible for build/fix findings.

## What is working well

- The board remains visually dominant when panels open.
- The approved black, white, blue, mint and yellow hierarchy is consistent; red is reserved for destructive/exit actions.
- ToshibaSat headings and Liberation Mono body text create a strong terminal identity.
- Panel headers, close controls and scrolling boundaries are consistent.
- The panel rail exposes the major workspaces in a stable location.
- Core controls have accessible names, including panel toggles, tool modes, inputs, switches and sliders.
- The app gives immediate mode/readout feedback and preserves a strong board coordinate/status language.
- The live viewport check found no panel extending beyond the viewport and no error overlay.

## Findings, prioritized

### High — the board instruction is clipped behind the rail

In `ux-audit-home.png`, the bottom mode guidance begins mid-sentence (`to select · Shift-drag to add`) because the mode strip starts underneath the left rail. This removes the action verb from the first instruction a new user sees.

Fix: reserve the rail width for the mode strip, keep the hint within the board canvas, and truncate only after a deliberate responsive rule. Add a compact-width browser assertion that the first visible character is not clipped.

### High — Battle setup can become a dead end

The Battle panel says “Choose saved teams, then begin deployment” and “Create teams in the Game library first,” but when no teams exist it provides no direct **Create team** action or step link. The primary **Begin setup** action is disabled without explaining the shortest path in the same visual group.

Fix: make readiness a visible step list: `1 Library: create team → 2 Battle: choose teams → 3 Deploy → 4 Configure → 5 Start`. Add a contextual **Open Game library** action when teams are missing and explain the disabled reason beside **Begin setup**.

### High — task context is not persistent enough inside Battle

The setup panel has a good one-line hint, but after entering deeper configuration the user can lose the relationship between setup, deployment, rules and start. Battle controls and setup use the same narrow panel with no persistent progress indicator.

Fix: add a compact step/status rail at the top of Battle, with the current step highlighted and completed steps summarized. Keep the red board exit visible. Use `Battle setup`, `Deployment`, `Rules`, `Ready`, and `Live battle` as explicit states.

### Medium — library sections are visually tidy but weak as an overview

The Library snapshot is compact, but each empty section repeats similar copy and the plus control is visually small. There is no search/filter, item count is easy to miss, and the visible panel ends partway through Equipment at compact height.

Fix: use one-line section rows with count, a clearly grouped add button, and a single empty-state sentence. Add search/filter only when content exists. Keep create/edit in the spacious dialog, but make the overview scannable and complete.

### Medium — Structures is a long undifferentiated catalog

The Structures panel presents terrain, walls and auxiliary types in one flat list. The user must scan many rows to distinguish board terrain from interior/building elements.

Fix: group into `Terrain`, `Buildings`, `Interior elements`, and `Special surfaces`. Keep the current item rows and behavior, but add collapsible groups with remembered open state.

### Medium — Objects mixes placement tools and existing objects

Objective, terminal, point of interest, loot and deployment-zone creation are presented alongside the existing object list. Their different jobs are not strongly separated.

Fix: split `Add object` controls from `On board`. Keep objective diameter next to the objective tool, and show existing objects in a compact table/list below.

### Medium — Mechanics Lab has an unclear empty state

The panel snapshot exposes only `NEW MECHANIC` in the empty state. It does not explain what a mechanic is, how it connects to actions or where it will be reused.

Fix: add a short example formula and a three-part explanation: `Define dice → test in sandbox → attach to an action/weapon`. Keep the creation dialog as the detailed workspace.

### Medium — Camera settings combine view, display and diagnostics

Isometric/top-down/low-angle, solid/X-ray, glow, texture, clean display and selection guides are all in one panel. They are related, but not the same task; the most important camera action is mixed with display preferences.

Fix: use collapsible groups `View`, `Display`, and `Guides`. Keep the camera presets at the top and show one-line explanations for X-ray, clean display and selection guides.

### Medium — important controls rely on color and icon recognition

The interface has strong color roles, but selected state, active state, disabled state and destructive state are sometimes communicated mainly by glow/color. Several quick tools are icon-only and depend on hover or an aria label.

Fix: retain the palette, but add a small text label or persistent tooltip for quick tools; pair selected color with a shape/weight change; ensure disabled controls include a nearby reason. Verify focus rings and color contrast in clean-display mode.

### Medium — mode and status language is terse for first-time users

Labels such as `SELECT`, `BUILD`, `PLACE`, `SNAP`, `ISO`, `AP`, `X-RAY` and `STRUCTURES` fit the terminal style but are not always self-explanatory. The Field Guide currently has only two visible topics in the snapshot.

Fix: keep short labels in the chrome, but add contextual expanded descriptions in the active panel and Field Guide. Define each abbreviation once in a compact legend or tooltip.

### Low — dense status/readout chrome competes with the board at compact sizes

The top readouts and bottom statusbar are visually coherent but information-dense. At compact height, the board hint and statusbar compete for the same lower edge.

Fix: collapse secondary readouts at compact widths behind a single `Board info` control, while keeping board size, current mode and the active instruction visible.

### Low — empty board state does not provide a strong first action

The initial board is populated in the reviewed workspace, but the status message says “Open Board to start a blank sector.” A new user still has to infer whether to open Board, Build or Place.

Fix: add a first-run empty-board prompt with three explicit actions: `Set board`, `Add structure`, `Place object`, plus a link to the Field Guide.

## Interaction and accessibility follow-ups

- Verify every panel at 1440 px and 1024 px wide, plus the actual minimum supported height; current live audit covered a 1258 × 622 viewport.
- Keyboard tab order should move through the active panel before returning to the rail; modal focus should remain trapped until save/cancel.
- Escape should close a dialog before changing the underlying editor mode.
- Focus indicators must remain visible against black backgrounds and blue/mint borders.
- Do not rely on color alone for selected, disabled, blocked or destructive states.
- Add reduced-motion and clean-display checks to the visual pass; glow must not obscure labels or board geometry.
- Check long names, large stat lists, many structures and large event logs for overflow and scroll position loss.
- Ensure opening one panel closes or clearly replaces another so two task contexts do not compete.

## Recommended implementation order

1. Fix the clipped mode instruction and compact-height lower-edge layout.
2. Add the Battle setup stepper, direct Game Library path and disabled-action explanations.
3. Improve empty states and first-run guidance across Board, Mechanics and Battle.
4. Refine Library, Structures and Objects grouping without changing their data model.
5. Separate Camera view/display/guides and add persistent quick-tool labels.
6. Run the full responsive/accessibility/keyboard pass, then tune glow and spacing.
7. Re-run the independent manual QA suite and full browser regression.

## Audit conclusion

The application is visually coherent and structurally sound, but it currently assumes the user already understands the editor vocabulary and workflow. The highest-value work is to make the next action obvious at each state, especially entering Battle, creating the first library content, and reading the board instruction at compact sizes. The recommended pass preserves the terminal aesthetic and existing board mechanics while improving guidance, grouping and state communication.
