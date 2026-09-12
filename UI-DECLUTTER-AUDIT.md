# Declutter and usability audit — September 12, 2026

Goal: minimal, concise and easy to use. Review covered Board, Structures, Objects, Camera, Mechanics, Library, Battle, Field Guide, selected-object inspectors and authoring dialogs. The previous UI/UX work was fast-forwarded into local `main` at `1b1cb84` before this pass began. New work was developed on `UI/UX`.

## Findings and implemented changes

| Priority | Finding | Change |
| --- | --- | --- |
| High | Mixed pixel/data fonts, universal bold type and glow competed with the content | Locally bundled JetBrains Mono; regular body text, semibold controls/headings; no interface text glow |
| High | Action meaning varied between white, mint, yellow and blue | Shared action semantics: neon green confirms/saves/checks; red closes/cancels/removes; blue navigates/opens/selects |
| High | Translucent panel transitions let the board compete with text | Solid black surfaces and immediate panel presentation |
| High | Long names clipped inside single-line fields | Name fields wrap and grow, including after viewport changes; labels and lists wrap; full board name is available in Board info |
| High | Escape could drop the currently focused field's draft before its blur committed | Dialog cancellation commits the field to the in-memory draft before closing; a browser regression verifies reopening it |
| High | Battle repeated setup directions in several places | One persistent progress strip, one prerequisite action and concise deployment instructions |
| High | Secondary battle tools competed with team selection | Demos and saved battles are expandable; an existing resumable session is exposed immediately |
| Medium | Board opened with a tutorial before its actual settings | Name/dimensions first; Board files and Next steps are expandable; undo consequences remain beside destructive actions |
| Medium | Camera directions occupied the top of the panel | Presets first; Camera controls collapsed; shorter Display/Guides copy |
| Medium | The texture toggle became obsolete with solid black UI surfaces | Removed that control; kept stored preference data intact; Map glow still controls rendered board effects |
| Medium | Five Library empty-state paragraphs repeated the same instruction | One concise creation hint plus category counts and creation buttons; meaningful no-match/error feedback remains |
| Medium | Field Guide was a long, unstructured reading task | Short starting sequence plus Keyboard & camera, Structures & attachments, Saving & returning, and Terms & display disclosures |
| Medium | Navigation aliases added terminology to learn | Rail labels now match Structures and Mechanics workflow names |
| Medium | Inspector instructions and decorative labels occupied useful editing space | Shorter element guidance; removed redundant workspace/authoring eyebrows and decorative panel footer text |

## Visual rules

- Foundation: solid black (`#000`) with white body text. Blue (`#82baff`) supplies the secondary hierarchy and interaction affordance.
- Accent: neon green (`#80ff00`) for positive actions/on state, red (`#ff6262`) for dismissal/destruction/off state. Disabled controls are subdued. Labels, icons, switch positions, checked state and focus outlines remain; meaning does not depend on color alone.
- The 60/30/10 principle is used as a hierarchy guideline, not a literal pixel quota. Most of the screen is quiet background/content; smaller navigation areas are blue; green/red are reserved for meaningful action/state. Terrain, faction and marker colors continue to represent user data.
- Persistent settings and gameplay schemas are unchanged. New disclosures and wrapping fields reorganize the interface without removing capabilities. Native dialogs remain reserved for authoring; help and secondary tools use lighter disclosures.

## Measured reduction

Fresh 1440×900 panel captures, default board and empty library. Counts use whitespace-separated rendered panel text, excluding closed disclosure contents; they are density evidence, not a usability score.

| Panel | Before words | After words |
| --- | ---: | ---: |
| Board | 117 | 60 |
| Structures | 112 | 87 |
| Objects | 56 | 50 |
| Camera | 107 | 45 |
| Mechanics | 59 | 36 |
| Library | 100 | 36 |
| Battle | 156 | 56 |
| Field Guide | 276 | 67 |

## Verification

- Final source-frozen Playwright acceptance: **93/93 passed**, including the visual snapshot comparisons. Earlier discovery runs found a hidden resume path and incomplete draft handling; both were corrected before this acceptance run.
- Independent QA: **23 missions passed in the final full run; the remaining two simulation missions passed on targeted rerun after opening the new demo disclosure before choosing its mode**. Persistence/export mission navigation was also updated; domain assertions were retained.
- **498 unit tests across 88 files passed**; production typecheck/build passed. No domain, state or persistence source changes.
- All eight workflows passed layout checks at **1440×900, 1024×720, 768×600, 768×480 and 1024×480**. New text-range checks found no horizontally clipped control labels at 1440, 1024 or 768 widths. Long authoring names also passed at a 600px viewport after live resizing.
- Axe WCAG A/AA checks passed for all eight panels and five Library authoring dialogs in Clean display and maximum glow, plus populated live Battle. Console/page-error collection passed in the viewport and label-fit matrices.
- Verified focus return, switch states, native disclosures, file import/export, editor shortcut separation, Escape draft retention, 100-stat forms, 120 profiles, 100 structures, a 600-event log and live reduced-motion changes.
- Visually reviewed all eight workflows before and after, compact Battle/Library, long-name inspectors, and element/marker editors. Screenshot coverage is broader than manual image review; not every generated snapshot was individually inspected.

Evidence includes `verification/declutter-before-*`, `verification/declutter-after-*`, `verification/declutter-{width}-*` and updated `e2e/polish.spec.ts-snapshots/`.

## Files and boundaries

Main changes: `src/ui/interface.css`, font imports in `src/main.tsx`, font declarations in `styles.css`, shared `Controls.tsx` / `AuthoringDialog.tsx`, and the Board/Structures/Objects/Camera/Field Guide content in `Panels.tsx`. Supporting changes are in `App`, `BoardInformation`, `BattlePanel`, `BattleExit`, `ContentPanel`, `MechanicsPanel`, `DisplayControls` and `Inspector`.

Browser tests add visual-system, disclosure discovery, label-fit and long-name draft checks. Existing demo/file tests now open the relevant disclosure; their gameplay and persistence assertions remain intact. No application domain, simulation or persistence module changed.

Remaining validation boundaries: this is a desktop/compact-desktop editor, not a completed phone/touch redesign. Automated accessibility and keyboard review do not replace manual screen-reader testing or usability sessions with new players. Dense advanced-rule combinations were regression-tested, not individually subjected to a new user study. The existing production bundle-size warning remains.
