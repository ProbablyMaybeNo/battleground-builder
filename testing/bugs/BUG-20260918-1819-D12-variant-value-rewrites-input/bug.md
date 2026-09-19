# BUG-20260918-1819 — D12: Experiment "Variant value" silently rewrites partial or invalid numbers

| | |
| --- | --- |
| **Defect** | **D12** in the live acceptance campaign (retest queue in `testing/live/MISSION-PACKET-2026-09-15.md`, Final report) |
| **Found by** | Mission **M19-06B (Creating a controlled experiment), check 3** |
| **Severity** | medium |
| **Status** | 🔴 **OPEN** — confirmed by QA, awaiting a fix |
| **Commit** | `7abdfb7` (local `Testing` branch; not on `main`). `src/` is unchanged at `4f560ba`, so every line reference below is current. |
| **Driver** | Project live harness `testing/live/session.mjs`, headed Google Chrome 153.0.8010.48, 1440×900, production preview `http://127.0.0.1:5231` |
| **Found** | 2026-09-18 18:19 PDT (2026-09-19 01:19 UTC) |
| **Affected subsystem** | Experiment form — `src/ui/ExperimentPanel.tsx:38`; the unreachable refusal in `src/simulation/runExperiments.ts:11` |

## OBSERVED FAILURE

**Typing "1e999"** character by character, the field read 1 → "1", then e → **"0"**, then
"09", "099", "0999". Save stored **"rule change: 1 → 999"**.

**A no-save input check** (interaction 4) confirmed the pattern:

- Pasting "1e999" leaves "0".
- Typing "-1" gives "-" → "0" → "01", which saves as 1.
- Clearing the field leaves "0".
- Decimals work.

The saved variant can differ from what was typed (999, 0, or 1 instead of −1), with no
warning. Only the summary line after saving shows it.

## EXPECTED BEHAVIOUR

`createExperiment` already has a refusal for this case, "Use an experiment name and a finite
variation value." (`runExperiments.ts:11`). An invalid entry should reach it, or be refused
in the form. It should never be silently rewritten.

## POSSIBLE CAUSE

**Traced in source; not fix-tested.**

- The field is a controlled `type="number"` input with
  `onChange={e=>setValue(Number(e.target.value))}`.
- A transiently invalid entry reads as `""`, and `Number("")` is `0`. React writes 0 back into
  the field, and typing continues after it.
- So the finite-value refusal can never be reached.

## Evidence

| File | Shows |
| --- | --- |
| `steps.md` | Minimal reproduction |
| `M19-06B-0003-state.yml` | Accessibility snapshot after M19-06B interaction 3 |
| `M19-06B-0004-state.yml` | Accessibility snapshot after M19-06B interaction 4 |
| `console.txt` | Every console and page diagnostic the harness recorded during the mission |
| `ledger.md` | Step, expectation and observation for each interaction above, verbatim from the run ledger |
| `network.txt` | Failed requests and HTTP >= 400 responses recorded during the mission |
| `screenshots/M19-06B-0003-after.png` | M19-06B interaction 3, after the step |
| `screenshots/M19-06B-0004-after.png` | M19-06B interaction 4, after the step |

The full ledger for the run is `testing/acceptance/2026-09-16-live/report.json`. Video and
every other screenshot stay local, in the frozen worktree's
`test-results/live/2026-09-16T18-01-59-539Z/` (gitignored).

## Notes for the fixing agent

- **Scope:** the same `Number(e.target.value)` pattern appears 16 times across
  `AutomatedPlayerControls.tsx` (6), `ReplayDialog.tsx` (4), `SimulationRunsPanel.tsx` (3),
  `DisplayControls.tsx`, `Inspector.tsx` and `ExperimentPanel.tsx` (1 each). **Only the
  experiment field was tested.**
- **Suggested direction:** keep the raw text in state, validate on save, and show the refusal.

## Retest (QA, on the fixing commit)

- **Invalid entries:** type "1e999", "-" and an empty value into Variant value, then Save.
  Each must be refused with a message, and nothing may be stored.
- **Valid entries:** "2.5" and "-1" must store exactly what was typed, or be refused by a
  stated rule.
