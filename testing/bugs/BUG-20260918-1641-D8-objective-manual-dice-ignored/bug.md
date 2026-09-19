# BUG-20260918-1641 — D8: Objective manual dice are ignored; the combat Rolls field decides objective checks

| | |
| --- | --- |
| **Defect** | **D8** in the live acceptance campaign (retest queue in `testing/live/MISSION-PACKET-2026-09-15.md`, Final report) |
| **Found by** | Mission **M16-03 (Objective checks and objective manual dice), check 2; S1 confirmed** |
| **Severity** | medium |
| **Status** | 🔴 **OPEN** — confirmed by QA, awaiting a fix |
| **Commit** | `7abdfb7` (local `Testing` branch; not on `main`). `src/` is unchanged at `4f560ba`, so every line reference below is current. |
| **Driver** | Project live harness `testing/live/session.mjs`, headed Google Chrome 153.0.8010.48, 1440×900, production preview `http://127.0.0.1:5231` |
| **Found** | 2026-09-18 16:41 PDT (2026-09-18 23:41 UTC) |
| **Affected subsystem** | CombatPanel dispatch wrapper — `src/ui/CombatPanel.tsx:209-216`, `src/ui/CombatPanel.tsx:937` |

## OBSERVED FAILURE

Following PHASE2-QUICKSTART's "First battle in five minutes" (import the first-battle
fixture, capture, enter **6**, Resolve) **appears** to work: "cyan scores 1 point(s).",
"Winner: Cyan". The saved battle's resolving event shows which dice were actually used:

| Combat Rolls field | Objective manual dice | Dice used | Result |
| --- | --- | --- | --- |
| empty | 6 | seeded [6], no `manualRolls` | success |
| empty | **1** | seeded [6] (seed 42) | **still success** |
| **"1"** | 6 | **[1]** (`manualRolls: [1]`) | **failed** |

So the quickstart's "enter 6, Cyan wins" works only because seed 42's first die is a 6.

## EXPECTED BEHAVIOUR

`PHASE2-QUICKSTART.md:8` says: "A checked objective creates a pending choice; enter manual
dice or leave the field blank for seeded resolution." Line 28 says: "Enter `6` in Objective
manual dice and Resolve objective check. Cyan wins".

## POSSIBLE CAUSE

**Traced in source; not fix-tested.**

- `Phase2BattleControls` receives CombatPanel's own `dispatch` (`CombatPanel.tsx:937`).
- That wrapper (`CombatPanel.tsx:209-216`) replaces `manualRolls` with `parseRolls(manual)`
  from the **combat** Rolls field, for every action that carries the key. That includes
  `objectiveInteract`.
- With the combat field empty, `manualRolls` becomes `undefined`, which means seeded dice.

## Evidence

| File | Shows |
| --- | --- |
| `steps.md` | Minimal reproduction |
| `M16-03-0004-state.yml` | Accessibility snapshot after M16-03 interaction 4 |
| `M16-03-0005-state.yml` | Accessibility snapshot after M16-03 interaction 5 |
| `M16-03-0006-state.yml` | Accessibility snapshot after M16-03 interaction 6 |
| `M16-03-0007-state.yml` | Accessibility snapshot after M16-03 interaction 7 |
| `console.txt` | Every console and page diagnostic the harness recorded during the mission |
| `ledger.md` | Step, expectation and observation for each interaction above, verbatim from the run ledger |
| `network.txt` | Failed requests and HTTP >= 400 responses recorded during the mission |
| `screenshots/M16-03-0004-after.png` | M16-03 interaction 4, after the step |
| `screenshots/M16-03-0005-after.png` | M16-03 interaction 5, after the step |
| `screenshots/M16-03-0006-after.png` | M16-03 interaction 6, after the step |
| `screenshots/M16-03-0007-after.png` | M16-03 interaction 7, after the step |

The full ledger for the run is `testing/acceptance/2026-09-16-live/report.json`. Video and
every other screenshot stay local, in the frozen worktree's
`test-results/live/2026-09-16T18-01-59-539Z/` (gitignored).

## Notes for the fixing agent

- **Impact:** in M15-05, the combat Rolls value persisted after attacks. Stale combat dice can
  therefore silently decide objective checks.
- **Suggested direction:** apply the combat Rolls field only to combat actions, or pass
  `Phase2BattleControls` the raw `combat.dispatch`.

## Retest (QA, on the fixing commit)

From the pending first-battle check:

- **Combat Rolls empty, objective dice 1:** the check must fail using [1].
- **Combat Rolls "1", objective dice 6:** the check must succeed using [6].
- **The quickstart flow:** it must still end "Winner: Cyan".
