# BUG-20260918-1716 — D9: A saved game system breaks Start battle for every other setup

| | |
| --- | --- |
| **Defect** | **D9** in the live acceptance campaign (retest queue in `testing/live/MISSION-PACKET-2026-09-15.md`, Final report) |
| **Found by** | Mission **M17-01A (Portable saves). The mission was BLOCKED by this defect, not by the harness** |
| **Severity** | medium |
| **Status** | 🔴 **OPEN** — confirmed by QA, awaiting a fix |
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
