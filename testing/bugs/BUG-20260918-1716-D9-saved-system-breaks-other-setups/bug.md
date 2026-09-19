# BUG-20260918-1716 — D9: A saved game system breaks Start battle for every other setup

| | |
| --- | --- |
| **Defect** | **D9** in the live acceptance campaign (retest queue in `testing/live/MISSION-PACKET-2026-09-15.md`, Final report) |
| **Found by** | Mission **M17-01A (Portable saves). The mission was BLOCKED by this defect, not by the harness** |
| **Severity** | medium |
| **Status** | ✅ **RESOLVED** — fixed in `6c5c475`, verified by QA retest M22-09 on 2026-09-19 |
| **Commit** | `7abdfb7` (local `Testing` branch; not on `main`). `src/` is unchanged at `4f560ba`, so every line reference below is current. |
| **Driver** | Project live harness `testing/live/session.mjs`, headed Google Chrome 153.0.8010.48, 1440×900, production preview `http://127.0.0.1:5231` |
| **Found** | 2026-09-18 17:16 PDT (2026-09-19 00:16 UTC) |
| **Affected subsystem** | Manual-mechanics package loading — `src/ui/CombatPanel.tsx:117` (load), `src/ui/CombatPanel.tsx:429` (save) |

## OBSERVED FAILURE

In M16-07A, the game system was saved (`nexus.manual-mechanics.v1`, revision 3) while the
reference battle's setup was open. After that, a **library** setup (QA Squad Team vs
Team Bravo, 8/8 deployed) was refused at **Start battle**:

> Invalid battle setup: $.units[0].stats.armor: references a missing stat

The app has **no control to reset or re-derive** the saved system. The message names an
internal JSON path.

## EXPECTED BEHAVIOUR

Not specified. A system saved while one setup was open shouldn't stop unrelated setups from
starting, or the user should be told which system is in use and be able to reset it. QA
isn't prescribing which.

## POSSIBLE CAUSE

**Confirmed with the app's own `startBattle`, via `repro.ts`.**

- The saved package snapshots the content of the setup that was open when it was saved
  (stats health/armor/move, teams cyan/amber).
- `CombatPanel.tsx:117` loads that one saved package for **every** setup:
  `saved ? parseMilestoneConfiguration(saved) : defaultMilestoneConfiguration(setup, …)`.
- A setup whose stats are `example.stat.*` therefore fails validation.

Output of `repro.ts`, run on 2026-09-19 against the current checkout:

```
setup Untitled sector units 8 placed 8 teams [ 'example.alpha.team', 'example.bravo.team' ]
saved system (M16-07A) -> refused: Invalid battle setup: $.units[0].stats.armor: references a missing stat
default system for this setup -> started playing round 1
```

## Evidence

| File | Shows |
| --- | --- |
| `steps.md` | Minimal reproduction |
| `D9-saved-system-and-setup.json` | The saved game system (`mech`) and a captured library setup (`setup`) from the live run |
| `M17-01A-0002-state.yml` | Accessibility snapshot after M17-01A interaction 2 |
| `console.txt` | Every console and page diagnostic the harness recorded during the mission |
| `ledger.md` | Step, expectation and observation for each interaction above, verbatim from the run ledger |
| `network.txt` | Failed requests and HTTP >= 400 responses recorded during the mission |
| `repro.ts` | Scripted reproduction against the current checkout (see steps.md) |
| `screenshots/M17-01A-0002-after.png` | M17-01A interaction 2, after the step |

The full ledger for the run is `testing/acceptance/2026-09-16-live/report.json`. Video and
every other screenshot stay local, in the frozen worktree's
`test-results/live/2026-09-16T18-01-59-539Z/` (gitignored).

## Notes for the fixing agent

- **Suggested direction:** key the saved system to its setup/content, or re-bind content at
  start. Add a "Reset to default system" control.
- **Workaround used in the campaign:** removing `nexus.manual-mechanics.v1` from localStorage.
  There is no way to do that from the UI.
- `D9-saved-system-and-setup.json` holds the saved system (`mech`) and a captured library
  setup (`setup`) from the live run.

## Retest (QA, on the fixing commit)

- **Script:** run `repro.ts`. The saved system must start the setup, or the refusal must be
  replaced by a documented, user-visible path.
- **Live:** save a system on setup A, then begin setup B with different stats. Start battle
  must succeed, or the UI must explain and offer a reset.

---

## Retest — 2026-09-19, against `6c5c475`

Retested on `6c5c475` ("fix: resolve live acceptance defects D1-D15") in the frozen worktree `Battleground-builder-retest-6c5c475`, production preview `127.0.0.1:5231`, visible Chrome at 1440×900, fresh profile. Retest packet: `testing/live/RETEST-PACKET-2026-09-19-6c5c475.md`. Evidence: `retest-2026-09-19/` in this folder and the sealed ledger `testing/acceptance/2026-09-19-retest/report.json`.

**Mission M22-09 — PASSED. D9 is fixed.**

- After Save system on setup A (reference setup; package renamed "QA Retest system A", stored with
  `nexus.manual-mechanics.setup` = that setup's id), a **new library setup B** with different stats
  (`example.stat.*`) deployed 8/8, showed the **default** package in its authoring dialog, and **started** —
  no "references a missing stat" refusal. At `7abdfb7` Start was refused for every other setup.
- The saving setup keeps its system across leave/resume (package "QA Retest system A2" still shown after returning).
- The scripted repro is unchanged (`saved system -> refused`, `default system -> started`), as expected: it passes the
  foreign system to the engine directly, while the fix is in the UI's choice of system.
- **Observations for Ross (not D9 criteria):**
  1. the saved system is keyed to a setup id that reference battles regenerate on every load
     (`setupFromTeams` → `crypto.randomUUID()`), so a system saved while working in a reference battle is silently not
     applied the next time that reference is loaded;
  2. only one saved system exists at a time — saving for another setup replaces it;
  3. there is still no "Reset to default system" control.

**Closed by QA.**
