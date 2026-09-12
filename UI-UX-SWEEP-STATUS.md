# UI sweep checkpoint — September 11, 2026

Branch: ui-ux-live. Original board and simulation mechanics retained.

## Implemented in this checkpoint
- Library section disclosures, item counts, per-section name search and no-match feedback.
- Collapsible structure categories: Terrain, Buildings and props, Walls and surfaces.
- Direct Board panel actions for adding structures and objects.
- Visible Grid, Snap and Reset view labels.
- Field Guide workflow and AP/LOS/ISO/X-ray explanations.
- Battle sequence current-step correction: having teams no longer implies that they have been selected.

## Verified this session
- Production typecheck and build passed (existing large-bundle warning).
- Browser Library search for DEX filtered out other stats; collapsing Stats updated aria-expanded to false.
- New Unit opened a native dialog; Shift-Tab wrapped inside it and Escape closed it.
- Visual inspection of Library and grouped Structures at compact desktop width.
- Board, Objects, Camera, Mechanics, Library and Battle panel bounds stayed inside 1024x720 and 1440x720 viewports (12 checks).
- Temporary viewport override reset afterwards.

## Remaining acceptance coverage
This checkpoint does not establish completion of the entire audit. Long-name/large-library stress checks, exhaustive authoring-dialog coverage, quantitative clean-display contrast measurements, and reduced-motion runtime checks remain. Independent engine QA remains separate.

## Follow-up checkpoint
- Library search and section collapse, Structures tab and category disclosures now survive panel switches within the page session.
- Clean display explains why glow is disabled and preserves the saved glow/texture choices.
- Browser verified retained Stats search/collapse and Terrain collapse across Camera panel switches; clean display was inspected visually and the original glow setting restored.
- Ten Playwright tests passed: authoringWindows (1), batch4 (3), batch1Authoring (1), equipment (1), content (2), panelOverview (2). This covers battle pause/save/resume and victory, content persistence, authoring draft/focus behavior, and menu overviews at 1440 and 1024 widths.
- Production build passed with the existing bundle-size warning. Independent engine QA remains separate.

## Battle-first workflow and audit follow-up
- Team selection and Begin setup precede demo/load tools. Active deployment shows the reserve count and explicit select / arm / click instructions before the roster; battle configuration follows unit placement controls. Optional spatial checks are collapsed.
- Empty library guidance now checks for actual profiles/teams rather than only whether loading completed.
- Camera damping is disabled for Clean display and OS reduced-motion, including live preference changes.
- Passed: batch4 (3), panelOverview (2), deployment (1), new ui-library-stress (2). The stress fixture contains 120 long-named profiles at 1024px and checks all five Library creation dialogs opening and Escape dismissal.
- Build and 249 unit tests passed. An initial deployment run collided with concurrent Playwright trace cleanup; rerun with isolated output passed.
- Browser visually reviewed initial Battle guidance. Sampled clean-display text ratios against black: blue headings 11.60:1, mint hints 13.51:1, white toggle text 21:1, yellow selected text 17.12:1. These are palette samples, not an exhaustive accessibility certification.
- Remaining: exhaustive per-field/error/focus review of every editor and direct runtime camera-motion comparison. Creation dialog smoke coverage is complete for the five Library categories; detailed acceptance is not implied.

## September 12 follow-up

See [UI-AUDIT-CLOSURE.md](UI-AUDIT-CLOSURE.md) for the next implementation and verification pass. Its evidence supersedes the remaining-coverage lists above; these earlier checkpoints are retained as history.
