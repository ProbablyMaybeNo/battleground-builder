# Menu panel refinement — September 8, 2026

Implemented the requested overview-first Library and Dice panels. Library displays Stats, Factions, Units, Teams and Equipment as vertical sections. Each has an add button; saved entries expand for read-only details and offer Edit, Duplicate where supported, and Delete. Editing uses the existing wide modal and persists on Save before closing. File actions are collapsed under Library files. Dice lists saved mechanics with expandable details, Edit and Test, plus a visible New mechanic action.

Applied compact reference styling across all eight sidebars: smaller text and controls, thin ruled data rows, wrapping navigation controls, amber headings/selected states, neon lime primary actions and orange destructive actions. Preserved Flexi VGA commands and JetBrains Mono data. Existing board rendering and battle mechanics were not rebuilt.

Verification: manually created STR and Recruit using wide editors and checked the inline stat summary. Browser tests cover all sidebar widths at 1024 and 1440, modal width/focus/draft recovery, save/reload, stat rename, units/teams/equipment, duplication isolation, referenced deletion protection, and dice testing/export. Production build passes with the existing bundle-size warning.

This is a UI refinement at the Batch 5 review checkpoint, not advancement to the next simulation batch. Library storage remains the existing reusable local library; the change does not migrate it to per-board storage.
