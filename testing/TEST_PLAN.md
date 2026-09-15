# NEXUS Battleground Builder — QA Test Plan

> Historical design document. The suite described here has since been implemented. For the September 2026 visible acceptance campaign, use [the readiness audit](LIVE-READINESS-AUDIT.md) and [live mission protocol](live/README.md).

**Author:** Independent QA agent
**Created:** 2026-09-09
**Repository state at authoring:** `main` @ `650c7e5` — https://github.com/ProbablyMaybeNo/battleground-builder (private)
**Status:** DRAFT — awaiting approval before the suite is implemented

This plan describes what will be tested, how, and with what tooling. No test
missions have been implemented yet. Nothing in the application has been
modified by QA.

---

## 1. Application understanding

### 1.1 What the product is

A single-page web application for tabletop wargame designers: a 3D/isometric
skirmish board editor (Phase 1, complete) with a battle simulation runtime
built on top of it (Phases 2–3, in progress through "Batch 18"). Boards are
measured in inches on a 1″ grid; the grid is the coordinate system the
simulation queries, not decoration.

### 1.2 Architecture — verified by inspection

| Layer | Implementation |
| --- | --- |
| Frontend | React 19 + TypeScript (strict) + Vite 8 |
| 3D | Three.js 0.185 via `@react-three/fiber` + `@react-three/drei` |
| State | Zustand — five independent stores: `editor`, `battle`, `combat`, `spatial`, `display` |
| Domain | Pure TS in `src/domain/` and `src/simulation/` — no React imports |
| Persistence | Browser `localStorage` + JSON file import/export |
| "Backend" | A **Vite middleware plugin only** (`server/simulationBridge.ts`) |
| Dice/resolution engine | Python 3.13 subprocess (`simulation/bridge.py` + vendored `sim_core`) |

**There is no application server, no database, and no authentication.** Nothing
to seed, no credentials, no test accounts. Every user-visible state lives in the
browser.

**Architecturally important:** `/api/simulation/*` is served by a Vite plugin
(`configureServer` + `configurePreviewServer`). It exists under `npm run dev`
and `npm run preview` — **it does not exist in a plain static deployment of
`dist/`.** Any test of the simulation API must therefore run against Vite, and
any future static hosting of `dist/` would silently lose dice resolution. This
is recorded as an observation, not a defect claim.

The bridge exposes four POST operations — `check`, `validate-board`,
`experiment`, `distribution` — with a 15 s timeout, a 6 MB request cap and a
6 MB response cap. Verified live: `POST /api/simulation/check` with `{}`
returned `{"error":"Unsupported board snapshot."}`, confirming Python spawns
and responds.

### 1.3 Data model (source of truth)

`src/domain/model.ts` defines the board as data, with the 3D scene rendered
from it — not the reverse. This is what makes the app cheaply and
deterministically testable.

```
Board { version, name, width, depth, grid{visible,snap}, appearance, types, … }
 ├── Structure[]  { id, name, type, x, y, parts[Rect], floors, height, color, opacity }
 │    └── Element[]  { id, type: access|doorway|window|wall, parentId, x, y,
 │                     side, floor, width, placement: edge|interior, wallId? }
 └── Marker[]     { id, name, type: objective|terminal|poi|loot|deployment, x, y, w, d, … }
```

11 structure kinds (`building, ruins, scatter, obstacle, road, water, woods,
platform, wall, barrier, container`), 5 marker kinds, 4 element kinds.

Non-obvious invariants QA must assert against (all read from source, not
assumed):

- Building `height` **must** equal `floors × 3`; enforced in `parseBoard`.
- Structures may not overlap, except ground-layer kinds (`woods`, `water`,
  `road`) which are exempt, and platforms which support structures placed on
  top — but the platform must be placed **first**.
- `woods` footprints are forced square and render as circles.
- Objective markers are forced square (`d = w`) and render as circles.
- Interior openings (doorway/window) can bind to an interior wall via `wallId`;
  `reconcileWallAttachments` must keep them attached when the wall moves,
  rotates, lengthens or changes floor, and must reject overlapping openings.
- Undo history is capped at 80 states.

### 1.4 Persistence keys

Thirteen `localStorage` keys across the app:

`nexus.board.draft.v1` (autosave), `nexus.board.saved.v1` (explicit save),
`nexus.content.v1`, `nexus.display.v1`, `nexus.simulation.v1`,
`nexus.battle.setup.v1`, `nexus.battle.setups.v1`, `nexus.battle.runtime.v1`,
plus `nexus.action`, `nexus.battle`, `nexus.content`, `nexus.mechanic`,
`nexus.status` prefixes.

`nexus.board.draft.v1` is the highest-value assertion target: it holds the live
board and lets a test read exact domain state instead of guessing from pixels.

### 1.5 How the app starts locally

```
npm run dev        # Vite, 127.0.0.1:5173, strictPort — includes the Python bridge
npm run build      # tsc --noEmit && vite build  → dist/
npm run preview    # serves dist/ AND keeps the Python bridge
npm test           # vitest run src
npm run test:e2e   # playwright test
py -3.13 -m unittest discover -s simulation -p "test_*.py"
```

**Operational hazard found:** `strictPort: true` means a second `npm run dev`
fails outright ("Port 5173 is already in use") rather than picking another
port. A dev server was already running during this inspection. The QA runner
must detect an existing listener and either reuse it or fail loudly — it must
never assume it started the server it is testing.

### 1.6 Major user-facing systems

1. **Board & grid** — dimensions in inches (4–120), 1″ grid, visibility, snap
2. **Camera** — orbit / pan / zoom, iso / top / low presets, reset
3. **Build mode** — right-drag to draw a snapped footprint with a live size readout
4. **Structures** — 11 kinds, per-type colour and default height
5. **Structure editing** — move, resize, floors, height, colour, opacity, duplicate, delete, join
6. **Structure elements** — access points, doorways, windows, walls; edge and interior placement
7. **Board objects** — objectives, terminals, POIs, loot caches, multi-cell deployment zones
8. **Selection & modes** — SELECT / BUILD / PLACE / ATTACH ELEMENT, marquee, shift-add
9. **History & clipboard** — undo, redo, copy, cut, paste
10. **Persistence** — draft autosave, browser save/load, JSON export/import with strict validation
11. **Content library** — units, weapons, equipment, stats, game-system packages
12. **Dice mechanics** — custom dice systems, distributions, resolution sequences
13. **Battle setup & deployment** — rosters, factions, deployment into zones
14. **Battle runtime** — activations, action economy, initiative, reactions/interrupts, status effects, shared resources and recovery, equipment and ammunition, area attacks, advanced/forced movement, morale, victory
15. **Display** — glow intensity, clean mode, texture, theme

Roughly 155 distinct `aria-label`ed controls exist across the UI — a large but
well-labelled automation surface. Role-based selectors are viable throughout.

### 1.7 Existing documentation

`README.md` is the original product brief and contains an explicit 35-point
**Phase 1 Definition of Done** — an unusually good ready-made acceptance
checklist, which the board-editor missions below are mapped to.
`PHASE2-COMPLETION-PROPOSAL.md`, `MILESTONE-11-18-PROGRESS.md` and the
`BATCH*-REVIEW.md` files describe simulation scope and claimed acceptance.

QA treats those documents as **claims to be verified**, not as evidence.

---

## 2. Existing test infrastructure

Measured on `650c7e5`, not quoted from the project's own docs:

| Suite | Command | Result observed |
| --- | --- | --- |
| Unit / domain (Vitest) | `npm test` | **43 files, 245 tests — all pass, 1.59 s** |
| Browser E2E (Playwright) | `npm run test:e2e` | **36 spec files, 64 tests** (listed; not executed this session) |
| Python contracts (unittest) | `py -3.13 -m unittest …` | **16 tests — all pass, 0.011 s** |
| Type check | `npx tsc --noEmit` | **Clean, exit 0** |

Playwright is configured for Chrome channel, headless, 1440×900, `workers: 1`,
120 s timeout, screenshots on failure, trace retained on failure. Visual
snapshots exist for `polish.spec.ts` at 1024 and 1440 with a 2.5 % pixel
tolerance to absorb GPU bloom variance.

### 2.1 Honest assessment of what exists

**Strengths — do not rewrite these.** The domain logic is genuinely well
covered by fast, deterministic unit tests. The Playwright specs drive real user
interactions (mouse drags on the canvas, keyboard shortcuts) and assert against
persisted domain JSON rather than pixels. That is the right instinct and the
new suite will follow the same pattern.

**Gaps that make it unfit as a QA system**, each of which this plan addresses:

1. **No `webServer` in `playwright.config.ts`.** The E2E suite silently
   requires a dev server someone started by hand. An unattended run against a
   dead server fails as 64 connection errors, not as a clear BLOCKED result.
2. **Tests are organised by development batch, not by feature or workflow.**
   `batch1.spec.ts` … `batch11-18-complete.spec.ts` mirror the build history.
   There is no stable identity for "the thing being tested", so a failure
   cannot be tracked across commits.
3. **No persistent test IDs**, so no retest targeting and no fix-attempt tracking.
4. **No run history.** Results exist only as terminal output; there is no
   record of what passed at which commit.
5. **No severity model.** Every failure is equally loud.
6. **No regression tiering.** It is all-or-nothing: 3.3 minutes for the full run.
7. **Author dependence.** The specs were written by the agent that wrote the
   feature, in the same session. They encode the implementer's assumptions.
   That is a legitimate use of tests, but it is not independent verification.
8. **`test-results/` is gitignored**, so failure evidence is discarded.

**Recommendation:** keep all three existing suites and run them as an inherited
regression tier. Do not delete or weaken them. Build the QA suite alongside as
independently authored missions.

---

## 3. Proposed testing architecture

### 3.1 Directory layout

```
testing/
  TEST_PLAN.md              this document
  TEST_REGISTRY.md          human-readable index of every mission (ID → name, system, severity, tier, status)
  registry.json             machine-readable mirror of the registry — the runner's source of truth
  missions/                 mission specs, one file per system (brd.spec.ts, sim.spec.ts, …)
  regression/               tier definitions: smoke.json, core.json, full.json
  fixtures/                 deterministic board/library/battle JSON, seeded and hand-checked
  scripts/
    run.mjs                 the runner: RUN ID, git metadata, server lifecycle, execution, reporting
    reporter.mjs            Playwright reporter → mission-keyed results
    report.mjs              writes RUN-XXXX.md + RUN-XXXX.json
    events.mjs              emits protocol events through a transport interface
    transports/             console.mjs, file.mjs (now) · slack.mjs, github.mjs (later)
    attempts.mjs            fix/retest attempt tracking and the 3-strike rule
  reports/                  RUN-0001.md / RUN-0001.json … never overwritten, never deleted
  screenshots/RUN-XXXX/     failure screenshots, keyed by mission ID
  logs/                     events.jsonl, console capture, network capture, dev-server logs
  state/
    attempts.json           per-mission consecutive failed-retest counter
    last-run.json           pointer to the most recent run
  playwright.config.ts      QA-owned config — leaves the app's own config untouched
```

### 3.2 Runner behaviour

A single entry point, `node testing/scripts/run.mjs [--tier smoke|core|full] [--missions BRD-001,SIM-002] [--retest]`:

1. **Resolve identity** — allocate the next sequential `RUN-XXXX` by scanning
   `reports/`; capture `git rev-parse HEAD`, short SHA, branch, `git status
   --porcelain` (a dirty tree is recorded explicitly, because a result against
   uncommitted changes is not reproducible).
2. **Preflight** — is 5173 listening? If yes, reuse it and record
   `serverMode: "reused"`. If no, start `npm run dev`, wait for readiness, and
   record `serverMode: "started"` so it can be torn down. If Python 3.13 is
   absent, mark simulation-API missions **BLOCKED**, not FAILED.
3. **Emit `TEST_RUNNING`.**
4. **Execute** the selected missions through Playwright with the QA reporter,
   capturing per-mission console errors, page errors, failed network requests
   and screenshots.
5. **Map results to missions** by the `[ID]` tag in each test title, reconciled
   against `registry.json`. A mission in the registry that produced no result is
   reported **BLOCKED**, never silently dropped — absence of an error is not
   evidence of correctness.
6. **Write both reports**, copy evidence into `screenshots/RUN-XXXX/`.
7. **Update attempt state** — on a retest run, a mission that fails again
   increments its counter; at 3 it is flagged `HUMAN_REVIEW_REQUIRED` with the
   accumulated evidence from all attempts.
8. **Emit `TEST_RUN_COMPLETE`** (or `BLOCKED` / `HUMAN_REVIEW_REQUIRED`).

### 3.3 Mission format

Each mission exists in three places, kept consistent by the runner:

- **Registry entry** — ID, name, system, purpose, preconditions, expected
  result, severity, tier, related missions.
- **Executable spec** — a Playwright test titled `[BRD-001] Create a 36×36
  board…`, containing the numbered steps as code.
- **Run result** — actual result, status, evidence paths, duration, commit.

Statuses: `PASS` · `FAIL` · `BLOCKED` · `SKIPPED`.
Severity: `CRITICAL` · `HIGH` · `MEDIUM` · `LOW`.

Severity is a property of the mission (what it would mean if this broke), fixed
at authoring time so it cannot be quietly downgraded when something fails.

### 3.4 Regression tiers

| Tier | Contents | Target runtime | When |
| --- | --- | --- | --- |
| `smoke` | ~6 CRITICAL missions — app loads, board builds, save survives reload | < 90 s | Every fix |
| `core` | All board-editor + persistence + history missions | ~5 min | Before any retest is accepted |
| `full` | Every QA mission + the inherited `e2e/` suite + Vitest + Python contracts | ~10 min | Milestones, and any battle-runtime change |

### 3.5 Communication layer

The engine writes protocol events to `testing/logs/events.jsonl` and hands each
to whatever transports are registered. A transport is a module exporting
`send(event)`. `console` and `file` ship first; `slack` and `github` drop in
later with no change to the test engine — that separation is the requirement,
so it is built in from the start rather than retrofitted.

Event types: `TEST_REQUEST`, `TEST_RUNNING`, `TEST_RUN_COMPLETE`,
`FIX_RUNNING`, `READY_FOR_RETEST`, `BLOCKED`, `HUMAN_REVIEW_REQUIRED`.

### 3.6 Loop safety

`state/attempts.json` keys each mission ID to its consecutive failed-retest
count and a log of `{runId, commit, timestamp, summary}` per attempt. Three
unsuccessful fix/retest cycles on the same mission ID produce
`HUMAN_REVIEW_REQUIRED` with the full accumulated evidence, and the runner will
not auto-retest that mission again until the flag is cleared deliberately.

---

## 4. Recommended tooling

| Need | Tool | Why |
| --- | --- | --- |
| Browser / workflow tests | **Playwright** (already present, v1.63) | Already configured and proven against this canvas app; real Chrome; traces and screenshots built in. No reason to introduce anything else. |
| Domain / unit tests | **Vitest** (already present) | Fast, already covers the domain layer well. |
| Python engine contracts | **unittest** (already present) | Already in place; adding pytest would be churn for no gain. |
| Runner, reporting, events | **Plain Node ESM scripts** | No new dependency. The reporting and protocol requirements are specific enough that a bespoke ~400-line runner is simpler and more legible than bending a framework around them. |
| Assertion target | **`localStorage` domain JSON** | Deterministic and exact. Pixels are the fallback, never the primary evidence. |
| Visual checks | Playwright screenshots, **advisory only** | See §5. |

**No new runtime dependencies are proposed.** If Ross wants dependency-free
guaranteed, the runner uses only Node built-ins plus the already-installed
`@playwright/test`.

---

## 5. What can be automated, and what cannot

**Automated with high confidence** — assert on persisted domain state:
board creation and dimensions, grid config, structure placement geometry and
footprints, placement-rule rejection, all structure edits, element snapping and
wall attachment, marker placement, selection, undo/redo/clipboard,
save/load/export/import, JSON validation and rejection, simulation-bridge HTTP
contracts, battle runtime state transitions, casualty and resource accounting,
save/resume of pending battle state.

**Automated with medium confidence** — real interaction, coarser assertion:
camera orbit/pan/zoom (assert the board data is *unchanged* and the canvas
still renders — camera state is not fully persisted), drag-resize via mouse,
marquee selection, layout integrity at fixed widths (assert bounding boxes do
not overlap rather than comparing images).

**Deliberately not automated as pass/fail:**

- **Aesthetic judgement** — whether the cyberpunk theme "feels right", glow
  balance, typography. Screenshots will be captured and linked for human review,
  reported as `SKIPPED — manual review` rather than being scored.
- **Pixel-perfect 3D rendering.** The project has already documented GPU bloom
  variance, hence its 2.5 % tolerance. Pixel diffs on a Three.js canvas are a
  known flake source; a flaky test that gets ignored is worse than no test.
  I recommend keeping the existing `polish.spec.ts` snapshots as an inherited
  advisory check and **not** adding new pixel-diff missions. Geometry
  correctness is instead asserted through the domain model and through
  targeted canvas probes.
- **Perceived smoothness of camera motion.** Frame timing can be sampled and
  reported as a number, but "smooth" is not a deterministic assertion.
- **True mobile behaviour.** The brief explicitly deprioritises phones; only
  desktop widths (1440 / 1024) are treated as in-scope.

**Recorded uncertainty:** I have not yet executed the existing 64 Playwright
tests. The project's own records claim 64/64 passing at this state. Until I run
them myself I am treating that as an unverified claim; the first full QA run
will establish it independently.

---

## 6. Proposed first 20 missions

Ordered by value. Steps are abbreviated here; each becomes a full mission
record on implementation. Board-editor missions cite the README Definition-of-Done
points they cover.

| ID | Name | System | Severity | Tier | Covers |
| --- | --- | --- | --- | --- | --- |
| **BRD-001** | Create a 36×36″ board and confirm the 1″ grid and coordinate system | Board | CRITICAL | smoke | DoD 2–3 |
| **BRD-002** | Board dimension bounds — accept 4–120″, reject outside, grid follows | Board | HIGH | core | DoD 2 |
| **BLD-001** | Right-drag builds an exact snapped footprint with a live size readout | Build | CRITICAL | smoke | DoD 5–10 |
| **BLD-002** | Overlapping placement is rejected; edge-to-edge placement is allowed | Build | HIGH | core | — |
| **STR-001** | Full edit lifecycle: select → move → resize → recolour → opacity → delete | Structures | CRITICAL | smoke | DoD 13–21 |
| **STR-002** | Change structure floor, close, reopen — floor persists and height = floors × 3 | Structures | HIGH | core | DoD 19 |
| **STR-003** | Join two touching buildings; footprint and attached elements survive | Structures | MEDIUM | core | — |
| **ELM-001** | Add doorway, window, access point and wall; all four stored in the model | Elements | HIGH | core | DoD 22–25 |
| **ELM-002** | Interior wall with attached opening survives moving and lengthening the wall | Elements | HIGH | core | — |
| **MRK-001** | Place all five marker kinds including a multi-cell deployment zone | Objects | HIGH | core | DoD 26–31 |
| **SEL-001** | Selection across structures, elements and markers; empty click deselects | Selection | HIGH | core | — |
| **HIS-001** | Undo and redo across 20 mixed operations return exact prior states | History | CRITICAL | smoke | DoD 32 |
| **HIS-002** | Copy / cut / paste round-trip preserves geometry and child elements | History | MEDIUM | core | — |
| **PER-001** | Save board → reload page → board is byte-identical | Persistence | CRITICAL | smoke | DoD 33–34 |
| **PER-002** | Export JSON → new board → import → board is byte-identical | Persistence | CRITICAL | smoke | DoD 33–35 |
| **PER-003** | Malformed and out-of-spec board JSON is rejected with a readable error | Persistence | HIGH | core | — |
| **CAM-001** | Orbit, pan, zoom and reset never mutate board data | Camera | HIGH | core | DoD 4 |
| **DEP-001** | Deploy units from the library into a deployment zone | Deployment | HIGH | full | — |
| **SIM-001** | An eliminated unit cannot act and leaves the activation queue | Battle | CRITICAL | full | — |
| **SIM-002** | Save and resume mid-activation preserves AP, ammo and pending sequence state | Battle | CRITICAL | full | — |

**Wave 2, once wave 1 is green:** `API-001` simulation-bridge HTTP contract
(404 / 413 / 503 / timeout), `UI-001` layout integrity at 1440 and 1024,
`BLD-003` platform stacking order rule, `LIB-001` content library round-trip,
`DIC-001` dice distribution determinism against the Python engine,
`SIM-003` interrupt/reaction pause-and-resume, `SIM-004` area attack hits each
target exactly once, `SIM-005` shared resource spend and round recovery,
`PRF-001` responsiveness on a dense board.

---

## 7. Assumptions recorded

1. Testing targets the **local dev server** at `127.0.0.1:5173`. There is no
   staging or production environment.
2. The QA suite asserts against the app **as specified in `README.md` and the
   batch review documents**. Where the code and the documents disagree, QA
   reports the discrepancy rather than picking a winner.
3. `main` is the working branch; there is no CI. Runs are manual or
   agent-triggered.
4. Simulation missions require Python 3.13 on PATH. Absence ⇒ BLOCKED.

## 8. Decisions

Ruled by Ross on 2026-09-09. These are binding on the implementation.

| # | Question | Ruling |
| --- | --- | --- |
| 1 | Wave-1 battle-runtime depth | **The 20 missions in §6 as proposed** — board editor in depth plus `SIM-001`/`SIM-002` as a bridgehead. Wave 2 expands into Batches 1–18 once the runner is proven. |
| 2 | Existing `e2e/` suite | **Keep and run untouched as an inherited regression tier** in `full`. Never edited to make anything pass. Its results are reported separately from QA mission results — inherited signal, not QA evidence. |
| 3 | Visual regression | **Advisory only.** No new pixel-diff missions. Existing `polish.spec.ts` snapshots stay as an inherited advisory check. Screenshots captured for human review and reported `SKIPPED — manual review`, never scored. Geometry correctness is asserted through the domain model. |
| 4 | Dev-server management | **Reuse whatever is listening on 5173 and record it in the report**, with `--fresh-server` to kill and restart on demand. A reused server is flagged in every report, since it may not match the recorded commit. |

### Still open (not blocking)

5. **Slack / GitHub wiring.** Which Slack channel, and whether CRITICAL/HIGH
   failures should auto-open GitHub issues on
   `ProbablyMaybeNo/battleground-builder`. The transport interface ships from
   day one with `console` and `file`; Slack and GitHub attach later without
   touching the engine.
6. **ChatGPT Builder inbound format.** Unless told otherwise, QA defines the
   message shape as the §3.5 event types serialised as JSON, with the
   human-readable summary block from Phase 6 as the text body. If the Builder
   agent expects something specific, that is a transport-layer change only.

## 9. Repository housekeeping done this session

- Initialised git, committed the full baseline as `650c7e5`, pushed to a new
  private standalone GitHub repo `ProbablyMaybeNo/battleground-builder`.
- `.gitignore` extended to exclude `__pycache__/`, `*.pyc` and `*.zip`
  (the 8.3 MB source snapshot and 3.3 MB checkpoint archives — git now serves
  that purpose; both files remain on disk).
- A stray zero-byte file named `({text` in the project root, evidently from a
  shell-quoting accident, is excluded from git. It is untouched; say the word
  and I will delete it.

No application source was modified.
