# Interior editing refinement

- Rotation and element length use separate, full-width rows.
- Element length updates the active preview as valid numbers are entered, without requiring blur or Enter.
- Interior wall ends and faces snap against the inside of the building boundary. Fit checks support joined footprints and tolerate floating-point rounding at boundaries.
- Doors, windows and access points snap to nearby interior walls on the active floor. Preview labels identify the attachment.
- Optional `wallId` stores the attachment. Openings follow wall translation, rotation and floor changes; length changes retain them where possible. Too-small walls and overlapping attached openings are rejected.
- Wall geometry is divided around attached openings. Top-down markers make them visible and selectable from above.
- Attached opening floor/orientation follow the wall. Repositioning can attach them to another wall or detach them into free interior placement.
- Deleting a wall deletes its attached openings; undo restores them. Duplicating a building remaps the child wall links. Save/load validates links while retaining compatibility with earlier unattached interior elements.

Validation: 19 unit tests and the 16-test browser suite passed. The focused browser workflow covers live length edits, vertically stacked controls, door/window snapping, rotation, resizing, boundary alignment, immediate selection after movement, and save/reload.
