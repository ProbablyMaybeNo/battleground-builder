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
This checkpoint does not establish completion of the entire audit. A full live battle setup/play/save/resume walkthrough, all authoring dialogs, long-name/large-library stress checks, clean-display contrast measurements, and reduced-motion runtime checks remain. Section collapse preferences currently last only while their panel stays mounted. Independent engine QA remains separate.
