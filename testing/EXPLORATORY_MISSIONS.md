# Exploratory Mission Library — in-browser QA

Manual, agent-driven, in-browser testing. Modelled on the campaign-console QA
loop: mission categories with numbered runs, 5+ mutations per mission, explicit
failure detectors, invariants checked after every meaningful action, and an
Evidence Bundle on any FAIL.

**Camera matters.** Exploratory runs must switch to the top-down camera before
clicking markers or structure edges. In the default isometric view a 1″ marker
foreshortens to a few pixels, and a structure's north and east edges are occluded
by its own 3D body — clicks land on the building instead. Two runs failed for
exactly this reason before the cause was found; neither was an application defect.

**Driver:** Kapture MCP (real Chrome) when available; Playwright MCP otherwise.
Both drive a real browser and screenshot after every action. The driver used is
recorded per run, because it changes what a failure means.

**Distinct from the automated suite.** `testing/missions/` runs 25 scripted
regression missions unattended. This library is exploratory — it applies
mutations no scripted test anticipates, and it is where new defects are
expected to surface. Findings that prove reproducible get promoted into the
automated suite with a permanent `registry.json` ID.

**This app has no authentication, no backend and no database.** The
campaign-console missions M1 (auth transitions), M6 (permission boundaries) and
M8 (mixed backend) have no equivalent here and are not carried over. All state
is `localStorage`, which makes multi-tab (X7) and storage failure (X1.5) the
high-risk areas instead.

---

## Failure detectors

Watch continuously; any one of these is a finding:

- Console errors or uncaught page errors
- Failed network requests, or 4xx/5xx from `/api/simulation/*`
- A stuck spinner or unresponsive UI for more than 8 seconds
- Persistence mismatch — what is on screen differs from what reloads
- Duplicate or ghost objects after repeated navigation
- Rendered geometry that disagrees with the stored model
- Text clipped off-screen or hidden behind fixed chrome
- A control that silently does nothing

## Invariants — check after every meaningful action

1. No console errors.
2. Saved data survives a reload.
3. The structure/marker counts in the panels match what is on the board.
4. The rendered board matches the persisted model.
5. Undo returns to the exact previous state.
6. The active mode is visible and correct.
7. No object is left selected after it is deleted.

## Mutation checklist — apply 5+ per mission

- **Inputs:** empty, very long, emoji, special characters, leading/trailing spaces, negative, zero, decimals, out-of-range
- **Clicks:** double-click, rapid repeat, cancel mid-action, click during a drag
- **Navigation:** reload after save, reload mid-action, browser back/forward
- **Multi-tab:** same board open twice, edit in both
- **Timing:** act the instant the UI appears, with no pause
- **Storage:** fill or block `localStorage`

---

## X1 — Workspace load and state transitions

| # | Run | Steps | Status |
|---|-----|-------|--------|
| X1.1 | First load | Clear storage → load → confirm sample board renders, no console errors, status reads ready. | **PASS** — sample board renders (8 structures), status reads ready, 0 page errors. |
| X1.2 | Reload with work in progress | Build objects → reload without saving → confirm the draft is restored. | **PASS** — unsaved work survives reload intact (9 → 9 structures, identical geometry). |
| X1.3 | New board discards safely | Populate → New board → confirm cleared → Undo → confirm restored. | **PASS** — 9 → 0 → 9, exact geometry restored by Undo. |
| X1.4 | Load browser save after divergence | Save → edit further → Load browser save → confirm the saved version returns, not the edited one. | **PASS** — saved 9, diverged to 10, Load browser save returns exactly the saved 9. |
| X1.5 | Storage unavailable | Block/fill `localStorage` → edit → confirm the app warns and stays usable rather than failing silently. | **PASS** — writes throw QuotaExceededError; app stays usable, warns "Storage unavailable — export JSON to keep your work", indicator flips to EXPORT TO BACK UP. 0 page errors. |
| X1.6 | Corrupt draft key | Write invalid JSON into `nexus.board.draft.v1` → reload → confirm graceful recovery, not a white screen. | **PASS** — recovers to the sample board, warns "Browser storage unavailable or draft invalid", 0 page errors. No white screen. |

## X2 — Create → Edit → Refresh → Verify

| # | Run | Steps | Status |
|---|-----|-------|--------|
| X2.1 | Structure round-trip | Build → edit every property → reload → confirm all persisted. | **PASS** — position, footprint, colour, opacity and floors all persist byte-identically through reload; height = floors × 3 held. |
| X2.2 | Marker round-trip | Place each marker kind → rename and recolour → reload → confirm. | **PASS** — 5 markers placed, rename persisted, board identical after reload. |
| X2.3 | Element round-trip | Add doorway/window/access/wall → reload → confirm attachment survives. | **PASS** — all four element kinds added and all four survive reload attached to the correct parent. |
| X2.4 | Interior element round-trip | Place an interior wall plus an attached opening → move the parent → reload. | Planned |
| X2.5 | Edit during an active drag | Begin a build drag, then press Escape mid-drag → confirm nothing is created and no state is stranded. | **PASS** — Escape mid-drag creates nothing and returns cleanly to SELECT. |

## X3 — Delete → Refresh → Verify

| # | Run | Steps | Status |
|---|-----|-------|--------|
| X3.1 | Delete structure with children | Delete a structure carrying elements → confirm the elements go too, with no orphans in storage. | **PASS** — deleted a structure with 2 attached elements; both removed, 0 orphaned elements left in storage. |
| X3.2 | Delete then undo then reload | Delete → Undo → reload → confirm the object is present exactly once. | **PASS** — 8 → delete → undo → 8 → reload → 8, no duplicates, identical geometry. |
| X3.3 | Clear board | Clear → confirm empty → Undo → confirm everything returns. | **SKIPPED** — no "Clear board" control exists in the Structures panel. The equivalent path (Create blank board → Undo) is covered by X1.3, which passes. Not a defect; the mission assumed a control that isn't there. |
| X3.4 | Delete the selected object | Delete while selected → confirm the contextual panel closes and nothing stays selected. | **PASS** — contextual panel closes on delete, no stale Delete button left behind. |

## X4 — Panel and mode lifecycle

| # | Run | Steps | Status |
|---|-----|-------|--------|
| X4.1 | Open/close every panel ×5 | Cycle all eight rail panels five times → check for console errors and DOM growth. | **PASS** — 5 cycles × 8 panels: DOM node count 192 → 192 (zero growth), 0 console errors. No leak. |
| X4.2 | Mode switching under load | Switch Select/Build/Place rapidly on a dense board → confirm the mode badge always matches behaviour. | **PASS** — 24 rapid switches, badge matched the active mode every time, 0 errors. |
| X4.3 | Panel open during battle | Confirm board-editing panels are correctly locked once a battle starts. | **PASS** — during a live battle all three tools (Build/Place/Select) and all three board panels (Board/Structures/Objects) are disabled. |
| X4.4 | Escape from every mode | Press Escape in each mode → confirm a clean return to Select with nothing stranded. | **PASS** — Build, Place and element-attach modes all return to SELECT on Escape. **Observation, not a defect:** escaping element-attach leaves the parent structure selected and its panel open. That is a deliberate branch in the Escape handler (cancel the element, keep the structure) and the spec does not rule on it. My original expectation of "nothing stranded" invented a requirement; corrected. |

## X5 — Rapid actions and race conditions

| # | Run | Steps | Status |
|---|-----|-------|--------|
| X5.1 | Double-click Save board | Double-click Save → confirm one save, no duplicate state. | **PASS** — triple-clicked Save; saved copy matches the draft exactly (9 structures), no duplication. |
| X5.2 | Rapid undo/redo | Hammer Undo then Redo 20× → confirm the board returns exactly and history bounds hold. | **PASS** — 8 → 11 → 20 undos → 8 → 20 redos → 11, exact geometry both directions. Undo/redo disable correctly at the bounds. |
| X5.3 | Rapid build | Draw ten structures as fast as the UI allows → confirm count and geometry. | **PASS (weak)** — 8 rapid drags attempted, 3 accepted and 5 correctly rejected as overlapping (my drag coordinates overlapped each other). All ids unique, no overlaps stored, readout matched the model. The rejection path was exercised; a true 8-in-a-row build was not. Worth a re-run with spaced coordinates. |
| X5.4 | Reload mid-save | Trigger Save then reload immediately → confirm no partial or corrupt board. | Planned |
| X5.5 | Interrupted drag | Start a build drag, release outside the board → confirm clean rejection. | **PASS** — released far off-board; nothing created, readable refusal shown, board unchanged. |

## X6 — Input mutations

| # | Run | Steps | Status |
|---|-----|-------|--------|
| X6.1 | Name field extremes | Empty, 500 characters, emoji, `<script>`, quotes, leading/trailing spaces → confirm handling and persistence. | **PASS** — 500 chars clamped to the 200 validator limit; empty, emoji, script tag and quotes all stored as inert text; board reloads intact. |
| X6.2 | Dimension extremes | 0, -10, 3, 121, 1e9, decimals, non-numeric → confirm clamping to the documented 4–120 integer range. | **PASS** — every extreme clamped to a 4–120 integer. Non-numeric not testable: the number input rejects text natively. |
| X6.3 | Footprint extremes | Resize to 0, negative, larger than the board → confirm rejection with a readable reason. | **PASS** — 0, -5, 200 and 0.5 all rejected or clamped; footprint never leaves the board. |
| X6.4 | Opacity and floors extremes | Drag opacity to both ends; push floors past the 12 limit → confirm bounds. | **PASS** — opacity clamped 0.1–1; floors capped at 12 with height 36 (invariant height = floors × 3 holds). |
| X6.5 | Marker notes | 4000+ characters into notes → confirm the cap and that saving still works. | **PASS** — 5000 chars stored as exactly 4000, matching the validator cap; board reloads. |
| X6.6 | Colour field | Invalid hex, empty, 3-digit hex → confirm handling. | **PASS** — invalid values rejected by the colour input; stored colour always valid 6-digit hex. |

## X7 — Multi-tab (shared localStorage)

The highest-risk area in this app: two tabs share one storage key with no
coordination layer.

| # | Run | Steps | Status |
|---|-----|-------|--------|
| X7.1 | Two tabs, edit in both | Open the board in tabs A and B → build in A, build in B → reload both → determine which survives and whether either lost work silently. | **PASS** (was FAIL) — retested against fix `6106aba`. Tab B's work survives; the stale tab's write is refused with "Another browser tab changed this board. Reload before editing." |
| X7.2 | Save in A, reload B | Save in A → reload B → confirm B shows A's board or a clear conflict, not a silent mix. | **PASS** — B loads A's board identically (9 structures, same geometry). |
| X7.3 | New board in A while B edits | New board in A → continue editing in B → reload both → check for cross-contamination. | **PASS** (was FAIL) — retested against fix `6106aba`. The wipe is no longer resurrected by the stale tab. |
| X7.4 | Battle in one tab, edit in the other | Start a battle in A, edit the board in B → confirm the battle snapshot is not corrupted. | **INCONCLUSIVE** — battle runtime unchanged, but the demo board is 18×18, too small for the ruler-based coordinate helper (needs ≥21″ wide), so tab B never actually edited. Needs a re-run with a larger board. |

## X8 — Battle lifecycle

| # | Run | Steps | Status |
|---|-----|-------|--------|
| X8.1 | Setup → battle → exit → re-enter | Full cycle → confirm the board is unchanged and the setup is restored. | Planned |
| X8.2 | Reload mid-battle | Reload during a live battle → confirm resume is offered and state is exact. | Planned |
| X8.3 | Battle with no units | Attempt to start with an empty roster → confirm a clean refusal. | Planned |
| X8.4 | Deploy outside the board | Attempt deployment off-board and inside a structure → confirm refusal. | Planned |
| X8.5 | Exit battle without saving | Exit mid-battle → confirm a clear warning or a clean discard. | Planned |

## X9 — Panels and overlays

One run per rail panel: open, exercise its primary control, close, verify no
errors and no broken state.

| # | Panel | Steps | Status |
|---|-------|-------|--------|
| X9.1 | Board | Dimensions, appearance, new/load/export/import. | Planned |
| X9.2 | Terrain (Structures) | All 11 kinds; counts update; per-type colour edit. | Planned |
| X9.3 | Objects | All five marker kinds; objective diameter. | Planned |
| X9.4 | Camera | All presets; reset. | Planned |
| X9.5 | Dice (Mechanics) | Build a mechanic; run a distribution against the Python bridge. | Planned |
| X9.6 | Library (Content) | Create a profile, weapon, team; export/import. | Planned |
| X9.7 | Battle | Setup, rules, start, live controls. | Planned |
| X9.8 | Guide | Field guide opens and is readable. | Planned |

## X10 — Camera, viewport and rendering

| # | Run | Steps | Status |
|---|-----|-------|--------|
| X10.1 | Extreme zoom | Zoom fully in and fully out → confirm the board stays usable and visible. | Planned |
| X10.2 | Window resize during interaction | Resize mid-drag → confirm no stranded preview or broken coordinates. | Planned |
| X10.3 | Very large board | 120×120 → confirm grid, rulers and responsiveness. | Planned |
| X10.4 | Very small board | 4×4 → confirm rulers and coordinates still work at the minimum. | Planned |
| X10.5 | Dense board | 100+ structures → confirm responsiveness and that counts stay correct. | Planned |

---

## Evidence Bundle

On any FAIL, create `testing/bugs/BUG-YYYYMMDD-HHMM-short-title/` containing:

```
bug.md         summary, severity, observed vs expected, affected subsystem
steps.md       minimal reproduction, plus the repro rate over 3 attempts
console.txt    console and page errors
network.txt    failed requests and non-2xx responses
state.json     the persisted board/battle state at the moment of failure
screenshots/   before, at-failure, after
```

`bug.md` separates **OBSERVED FAILURE** from **POSSIBLE CAUSE**, and leaves the
cause undetermined unless the run gathered evidence supporting one.

## Reporting

After each mission batch:

1. Update the Status column here (Done / **FAIL** / Skipped / Blocked) with a
   one-line note per run.
2. Post to `#battleground-builder-testing`, marking every item either
   ⚠️ **HOLD — QA verifying**, ✅ **CLEARED** (harness defect, disregard) or
   🔴 **CONFIRMED** (real defect, with the Evidence Bundle path).
3. Promote reproducible confirmed defects into `registry.json` so they are
   regression-tested from then on.
