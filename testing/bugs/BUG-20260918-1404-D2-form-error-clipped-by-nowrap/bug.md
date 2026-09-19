# BUG-20260918-1404 — D2: Library dialog validation alert is clipped and forces a horizontal scroll

| | |
| --- | --- |
| **Defect** | **D2** in the live acceptance campaign (retest queue in `testing/live/MISSION-PACKET-2026-09-15.md`, Final report) |
| **Found by** | Mission **M12-06 (Library dialog behaviour), check 2. The mission itself PASSED; D2 is logged separately** |
| **Severity** | low (layout) |
| **Status** | 🔴 **OPEN** — confirmed by QA, awaiting a fix |
| **Commit** | `7abdfb7` (local `Testing` branch; not on `main`). `src/` is unchanged at `4f560ba`, so every line reference below is current. |
| **Driver** | Project live harness `testing/live/session.mjs`, headed Google Chrome 153.0.8010.48, 1440×900, production preview `http://127.0.0.1:5231` |
| **Found** | 2026-09-18 14:04 PDT (2026-09-18 21:04 UTC) |
| **Affected subsystem** | Library authoring dialog — `src/ui/ContentPanel.tsx:284`, `src/ui/styles.css:644` |

## OBSERVED FAILURE

In Edit Equipment ("QA Kit"), clearing **Item name** and pressing **Save** shows a focused
`role=alert` reading "$.equipment[4].name: expected a non-empty string". At 1440×900:

- The alert is **285 px wide, but its text needs 384 px**. The visible text stops at
  "…expected a non-emp".
- The dialog body **scrolls horizontally** (scrollWidth 1150 against clientWidth 1063).

Observed twice (interactions 4 and 8). See `screenshots/M12-06-0004-after.png` and
`screenshots/M12-06-0008-after.png`.

## EXPECTED BEHAVIOUR

Not specified. The alert is the dialog's own error surface, and its message is cut off
mid-word. Everything else about the validation behaves as the check expected: the alert is
shown and focused, and the draft is kept.

## POSSIBLE CAUSE

**Traced in source; not fix-tested.** `FormError` is rendered as the third child of the
Save/Close `.button-pair` (`ContentPanel.tsx:284`). It therefore inherits
`.button-pair > * { flex: 1; white-space: nowrap }` (`styles.css:644`), so the message can't
wrap. The measured DOM agrees: the row's children are `BUTTON`, `BUTTON`, `P[alert]`.

## Evidence

| File | Shows |
| --- | --- |
| `steps.md` | Minimal reproduction |
| `M12-06-0004-state.yml` | Accessibility snapshot after M12-06 interaction 4 |
| `M12-06-0008-state.yml` | Accessibility snapshot after M12-06 interaction 8 |
| `console.txt` | Every console and page diagnostic the harness recorded during the mission |
| `ledger.md` | Step, expectation and observation for each interaction above, verbatim from the run ledger |
| `network.txt` | Failed requests and HTTP >= 400 responses recorded during the mission |
| `screenshots/M12-06-0004-after.png` | M12-06 interaction 4, after the step |
| `screenshots/M12-06-0008-after.png` | M12-06 interaction 8, after the step |

The full ledger for the run is `testing/acceptance/2026-09-16-live/report.json`. Video and
every other screenshot stay local, in the frozen worktree's
`test-results/live/2026-09-16T18-01-59-539Z/` (gitignored).

## Notes for the fixing agent

- **Scope:** line 284 is the shared footer for every Library authoring dialog (Stat, Faction,
  Unit, Team, Equipment). Only Equipment was exercised.
- **Suggested direction:** render the error below the button pair, or give it
  `white-space: normal` and a full-width row.
- **Not part of this defect** (product-decision list): the text is a raw data path
  (`$.equipment[4].name`) rather than a field label. It also stays visible after the field is
  corrected, until the next Save.

## Retest (QA, on the fixing commit)

Trigger the alert in the Equipment and Unit dialogs at 1440×900. The whole message must be
visible, and the dialog body must not scroll horizontally.
