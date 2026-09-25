# Regression analysis of the `app` suite

**Conclusion: this release introduces no regressions.** Every failure in the
regression suite was reproduced on the untouched baseline, or disappeared when
the machine was not overloaded.

That claim is evidence-based, not assumed. Each failure was put in one of three
categories and each category was tested.

## Method

| Environment | What it is |
| --- | --- |
| **Release candidate** | `release/public-beta-prep`, worktree `D:\AI-Workstation\Battleground-builder-release` |
| **Baseline** | `main` @ `ae1b780`, untouched, worktree `D:\AI-Workstation\Battleground-builder-baseline` |

Both run against their own Vite dev server, one at a time on port 5173, with the
same Playwright version and the same Chrome channel.

## Headline result

Full `app` suite on the release candidate: **109 passed, 27 failed** (136 tests,
33.7 minutes).

| Category | Tests | Verdict |
| --- | --- | --- |
| Passed | 109 | — |
| Fail on the baseline too | 22 | **Pre-existing** |
| Pass when the machine is quiet | 5 | **Environment** |
| Caused by this release | **0** | — |

Re-run on a quiet machine, the effective figure is **114 passing, 22 pre-existing
failures, 0 regressions.**

## Category 1 — pre-existing failures (22)

### 1a. The Field Guide became a modal (19 tests)

Commit `621a0ce` ("feat: move field guide into reference modal") changed the
Field Guide from a side panel to a modal dialog. It landed **after** the last QA
campaign (`d1e4646`), and these tests still encode the side-panel design.

They fail in one of two ways:

* They expect `.side-panel .panel-content` or
  `getByRole('complementary', {name:'Field guide'})` — a modal is neither.
* They open the Guide and then click a rail button. The modal backdrop covers
  the viewport and takes the click, so the first click closes the Guide rather
  than switching panel.

**Verified on the baseline:** the same 19 tests fail identically at `ae1b780`.

| Spec | Tests |
| --- | --- |
| `ui-workspace-chrome.spec.ts` | 6 |
| `polish.spec.ts` | 4 |
| `ui-audit-closure.spec.ts` | 3 |
| `runtime-health.spec.ts` | 2 |
| `panelOverview.spec.ts` | 2 |
| `phase1.spec.ts` | 1 |
| `ui-declutter.spec.ts` | 1 |

⚠ **These need a decision, not a quick fix.** The second failure mode is a
question about intended behaviour: a dialog with `aria-modal="true"` *should*
trap interaction, so the current behaviour is arguably correct and the tests are
out of date. Changing the product to satisfy them would weaken the modal;
changing the tests without deciding would hide the question. Neither was done
here. See "Recommended" below.

### 1b. Failures unrelated to the Field Guide (3 tests)

| Spec | Test |
| --- | --- |
| `batch8.spec.ts` | `reaction survives Back to board editor and saved reload` |
| `batch8.spec.ts` | `reaction survives Return to board editing and saved reload` |
| `phase2-acceptance.spec.ts:141` | `sustained 50-unit manual movement keeps input work bounded` |

All three time out. **Verified on the baseline:** the same three fail
identically at `ae1b780`, with the same timeouts.

These are genuine open questions about the product, independent of this release.
`batch8` covers reaction persistence across a board-editor round trip, which is
close to the "board is preserved through battle" gate in the launch plan — it is
worth investigating before launch, but it is **not something this release broke**.

## Category 2 — environment, not the product (5 tests)

| Spec | Test |
| --- | --- |
| `batch2.spec.ts` | authored critical rule is repeatable, saved, isolated |
| `batch9.spec.ts` | resource authoring, spending and reload at 1024 |
| `batch11-18-complete.spec.ts` | authors, duplicates, exports the advanced package |
| `batch26.spec.ts` | reserve preview, ownership, alternate entry at 1440 |
| `batch34-36.spec.ts` | recorded replay and controlled experiment at 1024 |

All five failed as `page.goto` or `page.reload` timeouts waiting for `load`.

**Cause:** the workstation exhausted its Windows commit limit while the suite,
the production container and a second worktree ran together — around 63 Node and
49 Chrome processes. The symptom was a Go runtime error surfacing in an
unrelated tool:

```
runtime: VirtualAlloc of 8192 bytes failed with errno=1455
fatal error: out of memory
```

21 GB of physical RAM was free at the time, so this was address-space commit
exhaustion, not memory pressure. The dev server itself stayed healthy throughout
(2 ms responses, one Python process).

**Re-run on a quiet machine: all five passed** (16 of 19 re-run tests passed;
the other 3 are category 1b). Evidence:
`release/evidence/e2e-app-release-retry.log`.

## What this run did *not* cover

The `app` suite runs against the Vite dev server, because 42 of its spec files
call `await import('/src/simulation/….ts')` in the browser. It therefore says
nothing about the deployed artifact.

The `production` suite covers that: **17 tests, all passing** against the
hardened container (read-only filesystem, non-root, no new privileges).

An initial attempt to run the whole legacy suite against the container produced
a large number of failures that were entirely this artifact. That is why the
suites are now separated in `playwright.config.ts` — so the distinction is
structural rather than something a future run has to remember.

## One accessibility defect found and fixed

The new `production/accessibility.spec.ts` found a genuine pre-existing
violation: the Guide rail button declared `aria-controls="workspace-panel-help"`,
but after the modal redesign no element had that id. axe reported
`aria-valid-attr-value`.

Fixed by giving the Field Guide dialog that id, so the relationship it advertises
is real. All 17 production tests, including six accessibility checks, now pass.

## Recommended, not done here

1. **Decide the Field Guide's intended behaviour**, then update the 19 tests to
   match it. If the modal is right — and modal semantics say it is — the tests
   should assert the dialog role and that the backdrop dismisses it. This is a
   test-maintenance task that needs a product decision first, which is why it was
   left rather than guessed at.
2. **Investigate the two `batch8` reaction-persistence timeouts.** They are
   pre-existing and close to a launch gate.
3. **Investigate `phase2-acceptance:141`**, a sustained-input performance
   assertion.
4. **Run the suite on a quiet machine** or reduce parallel work. Five false
   failures out of 136 is a poor signal-to-noise ratio for a release gate.
