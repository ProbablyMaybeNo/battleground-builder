# Regression suite: state and remaining failures

Supersedes the earlier version of this document, which reported 22 failures as
"pre-existing" without resolving them. Pre-existing is not a reason to waive a
gate, so each was investigated. **Two were genuine product defects and are
fixed.** Twenty were resolved. Two remain, both explained below.

## Controlled full run

Run on a quiet machine — no container, no second worktree, nothing else
building. That matters: an earlier run on a loaded machine produced five false
timeouts, so the environment is stated as part of the result.

```
npx playwright test --project=app
144 passed, 2 failed of 146 — 9.5 minutes
release/evidence/e2e-app-full-controlled.log
```

The same suite before this correction pass: **109 passed, 27 failed**, 33.7
minutes on a loaded machine.

Targeted reruns of individual specs are reported separately below and were never
used in place of the full run.

## Defects found by investigating the failures

### 1. Leaving a live battle discarded it

`batch8` waited on a "Resume battle" control that no longer exists. Chasing why
found a real defect rather than a stale test.

`leave()` clears the in-memory runtime — deliberate, from the D3/D4 fixes — and
`pause()` only sets an in-memory status. So an unsaved live battle was thrown
away while the notice said *"Battle paused."*

Reproduced directly: nothing in storage before or after the exit, no route back,
no warning.

**Fixed.** `leave()` now persists the battle before clearing it and says where
it went. Covered by a test that starts a battle, never saves, exits, and
requires it to load again.

### 2. A rejected numeric edit still displayed the typed value

`phase1` set Position X to 35 for a 6-wide structure on a 36-wide board and
expected it to revert to 2. It showed 35.

`NumberField` kept its own draft and set it to the typed value after calling
`onChange`. When the board rejected the edit, `value` never changed, so the
syncing effect never fired and the field kept showing a number that was never
applied — a silently ignored edit that looked applied.

**Fixed.** The field now shows what the board accepted. `NumberField` is used
throughout the editor, so the full suite was re-run afterwards: no regression.

## Resolved: the Field Guide became a modal

Nineteen failures came from `621a0ce` turning the Guide from a side panel into a
modal dialog, after the last QA campaign. Suites walked it as a panel, asserted
`.side-panel .panel-content`, and then clicked the rail through its backdrop.

The modal is the intended design, so the tests were retargeted rather than the
product changed:

* `e2e/panels.ts` separates rail panels from the Guide.
* `e2e/field-guide-modal.spec.ts` — 9 new tests pinning the intended behaviour:
  dialog role and accessible name, focus entering the dialog, Escape and
  backdrop dismissal, the close control, background interaction blocked, clean
  reopen, and no page overflow.
* `ui-declutter` and `ui-audit-closure` retargeted to the Guide's current
  structure; the accessibility sweep now covers the Guide too.

One of those tests was right about a real bug: keyboard shortcuts fired
*through* the modal, so typing `b` while the Guide had focus changed the editor
mode behind it. **Fixed** — the handler ignores shortcuts originating inside any
`[role=dialog]`.

Also fixed while here: adding Playwright projects had silently renamed every
stored screenshot to include the project name, orphaning the committed visual
baseline. `snapshotPathTemplate` pins the original filenames, and all four
`polish` visual tests now pass against the original committed images with no
regeneration.

## Remaining failure 1 — a real performance budget breach

`phase2-acceptance.spec.ts:141`, *sustained 50-unit manual movement*.

The budget: no single main-thread task over **200 ms** during 20 sustained move
previews on a 50-unit / 25-structure board.

| Measurement | Longest task |
| --- | --- |
| Recorded at the Phase 2 release (`verification/phase2-release-evidence/`) | 182 ms |
| Recorded at the Phase 3 release (`verification/phase3-release/`) | 198 ms |
| This branch, 3 consecutive runs | 238, 243, 241, 233 ms |
| Untouched `ae1b780` baseline, 2 runs | 234, 232 ms |

**Conclusion: reproducible, not flaky, and not caused by this release.** The
branch and the baseline measure the same, so it arrived between the Phase 3
release and `ae1b780`.

What cannot be separated from here: the historical figures were recorded on a
different machine at a different time, and the Phase 3 figure had 1% headroom,
so hardware alone could account for part of the gap. What is certain is that
roughly 240 ms of main-thread blocking occurs during heavy manual movement on a
50-unit board — perceptible jank.

**The budget was deliberately left at 200 ms.** Raising it to make the suite
green would be weakening a test to get a pass, and would erase the only signal
that this got worse.

**Owner decision:** ship the beta with this as a published limitation — desktop
browsers, large boards, manual movement — or hold for a profiling pass. It is
not data loss and does not block any workflow. Recommended: ship, and profile
after the beta, because the fix is an unknown-size investigation.

## Remaining failure 2 — two tests contradict each other

`ui-workspace-chrome.spec.ts:41` line 50, *sidebar keyboard navigation does not
modify selected board objects*.

Two tests in the repository assert opposite behaviour for the same situation —
a rail button holding keyboard focus:

| Test | Focus | Presses | Expects |
| --- | --- | --- | --- |
| `audit.spec.ts:41` | Board rail toggle (via click) | `b` | Build mode becomes active — **passes** |
| `ui-workspace-chrome.spec.ts:41` | Camera rail toggle (via focus) | `b`, `p` | Select mode stays active — **fails** |

From the key handler's point of view these are identical: a rail button is the
event target in both. They cannot both pass, and no change to the product makes
them both pass.

Its other two phases now pass, including the Field Guide one, after the modal
keyboard fix.

**Left alone deliberately.** Making this one pass means breaking a passing test,
with no evidence about which behaviour is intended. That is a product decision:

* If shortcuts *should* work while the rail has focus, `audit.spec.ts` is right
  and this assertion should be dropped.
* If the rail should swallow them, this test is right and `audit.spec.ts` needs
  changing — along with the handler.

Either is a two-line change once decided. **Neither test was bent to produce a
green run.**

## Suite split, unchanged

The `app` project runs against the Vite dev server because 42 of its spec files
call `await import('/src/…')` in the browser. The `production` project is
black-box over HTTP and is the only one that judges a deployed artifact:
**43 tests, all passing**, against both an open and a password-protected
container.
