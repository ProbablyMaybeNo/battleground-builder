# Verification record

Everything run during release preparation, what passed, and — as importantly —
what was **not** verified.

**Release candidate:** branch `release/public-beta-prep`, worktree
`D:\AI-Workstation\Battleground-builder-release`, baselined on `main` @ `ae1b780`.

Raw output is in `release/evidence/`.

## How to read "verified" here

| Term | Means |
| --- | --- |
| **Observed** | I ran it and saw the result |
| **Source review** | I read the code; no execution |
| **Not verified** | Not done — needs hardware, an account, or a person |

Browser results below were **observed in Chrome** (Playwright, `channel: chrome`)
unless stated. No other browser was driven.

## 1. Baseline, before any change

Taken on the untouched release candidate so later results could be attributed.

| Check | Result |
| --- | --- |
| `npm run build` | Passed |
| Unit tests (vitest) | **426 passed**, 55 files |
| Python tests (pytest) | **16 passed**, 3 subtests |
| `npm audit --omit=dev` | **0 vulnerabilities** |

This matches the launch plan's recorded figures, confirming the starting point.

## 2. Static checks on the candidate

| Check | Result |
| --- | --- |
| `tsc --noEmit` (application) | Passed, 0 errors |
| `tsc -p tsconfig.server.json` (server, `checkJs`) | Passed, 0 errors |
| `npm audit --omit=dev` | 0 vulnerabilities |
| Production dependency licences | 63 packages; MIT 51, Apache-2.0 5, ISC 4, BSD-3-Clause 1, OFL-1.1 1, undeclared 1. **No copyleft reaches the browser.** |

Type-checking the server caught a real defect before it ran: `constants` was
imported from `node:fs` instead of `node:zlib` in the build script, which would
have failed at build time.

## 3. Unit and contract tests

| Suite | Tests | Result |
| --- | --- | --- |
| Application units (vitest) | **437** | Passed |
| Server API contract and admission control (`node:test`) | **34** | Passed |
| Python engine (pytest) | **16** + 3 subtests | Passed |

The 437 includes 11 new tests for backup validation. The 34 server tests are new
and exercise a real HTTP server against a real Python process:

* Seeded determinism, board validation, distributions.
* 405 with `Allow`, 404 for unknown operation, JSON 404 for unknown API route,
  400 for malformed JSON, 413 for oversized input, 400 for an invalid board.
* **An error never echoes the submitted board back** — asserted with a marker
  string planted in a rejected request.
* Queue-full 503 with `Retry-After`, rate-limit 429 with `Retry-After`.
* **Peak Python concurrency never exceeds the configured limit** under a burst.
* 504 on timeout; kill switch returns 503 while `/api/version` still answers.
* A slot is not leaked when a client disconnects mid-request.

## 4. The production artifact

Observed against the **built container**, not the dev server.

| Check | Result |
| --- | --- |
| Container builds | Passed |
| Runs as uid 10001, not root | Observed |
| Read-only filesystem (`--read-only`) | Observed — writing to `/app` refused |
| Python 3.13.5, Node 22.23.3 | Observed |
| `/healthz`, `/readyz`, `/api/version` | Observed correct |
| Production browser suite (`--project=production`) | **17 passed** |

The production suite covers: no console errors under the real CSP, WebGL
initialises, the bundled font loads under the policy, security headers, immutable
and compressed asset caching, same-origin API, deep link returns the app while a
missing asset returns 404 (not HTML), honest health reporting, the backup round
trip (§5) and accessibility (§8).

### Engine identity across platforms

The launch plan required Windows/Linux hash consistency. **Observed identical:**

```
Windows host build : ea4022a5dcb3f658d56da363bb0d389f5150efa56e2eba13693f9f71f854b4ac
Linux container    : ea4022a5dcb3f658d56da363bb0d389f5150efa56e2eba13693f9f71f854b4ac
```

Seeded `check` and `distribution` responses were compared byte-for-byte between
Windows (Python 3.13.7) and the container: **identical**. Also verified identical
against Python 3.12 on an earlier Alpine image, before pinning 3.13 to match the
runtime everything was tested on.

## 5. Backup and recovery

Verified in a real browser against the production container.

| Check | Result |
| --- | --- |
| Full round trip: write → download → clear site data → restore | **Passed** |
| Backup carries IndexedDB records, not just localStorage | **Passed** (asserted by marker) |
| An unreadable file is refused and changes nothing | **Passed** |
| A cancelled restore changes nothing | **Passed** |
| Backup validation unit tests | 11 passed |

This found a real defect before release: reading storage opened databases by
name, which **created** any that did not exist; a later restore then found a
matching version, skipped its upgrade and silently wrote no records. Fixed, and
the test now proves the round trip.

## 6. Capacity and overload

Full detail and reproduction commands in `release/CAPACITY.md`.

| Measurement | Result |
| --- | --- |
| Throughput, host, concurrency 4 | 37.7 req/s, p50 208 ms |
| Throughput, container at 0.5 CPU, concurrency 2 | 15.6 req/s, p50 224 ms |
| Python interpreter startup | 54–80 ms — **about 70% of each request** |
| Overload, 80 clients / 20 s | 0 errors; 66,653 × 429 and 214 × 503, served at 3,344 req/s |
| Peak Python processes under overload | 2 — never exceeded the limit |
| Service healthy afterwards | Yes |

⚠ Measured on the development workstation. **Not a prediction for rented
hardware** — re-measure on the purchased tier (`release/STAGING-CHECKLIST.md` §G).

## 7. Regression suite (`--project=app`)

The existing regression suite (136 tests in the `app` project), run against the
dev server it requires.

> **Why not against the container:** 42 of the spec files call
> `await import('/src/simulation/….ts')` inside the browser. Only the Vite dev
> server serves raw TypeScript modules, so these tests cannot judge a production
> build. A first attempt to run the whole suite against the container produced
> failures that were entirely this artifact, not defects. The suites are now
> split so the distinction is structural rather than something to remember.

**Result: 109 passed, 27 failed of 136 tests (33.7 minutes). Zero regressions.**

Every failure was categorised and each category tested, not assumed:

| Category | Tests | Verdict |
| --- | --- | --- |
| Fail identically on the untouched `ae1b780` baseline | 22 | **Pre-existing** |
| Pass when the machine is not overloaded | 5 | **Environment** |
| Caused by this release | **0** | — |

Effective figure on a quiet machine: **114 passing, 22 pre-existing failures.**

Nineteen of the pre-existing failures are tests that still encode the Field
Guide as a side panel; commit `621a0ce` made it a modal, after the last QA
campaign. Three others (`batch8` x2, `phase2-acceptance:141`) also reproduce
exactly on the baseline.

The environment failures were traced to the workstation exhausting its Windows
commit limit (`VirtualAlloc ... errno=1455`) with the container, a second
worktree and the suite running together — 21 GB of RAM was free, so this was
address-space exhaustion, not memory pressure.

Full working, including the baseline comparison runs, is in
`release/REGRESSION-ANALYSIS.md`. Evidence:
`release/evidence/e2e-app-release.log` and `e2e-app-release-retry.log`.

## 8. Accessibility

`e2e/production/accessibility.spec.ts` — **6 tests, all passing** against the
deployed container. axe-core (WCAG 2.0/2.1 A and AA) over the workspace, the
data panel and the Field Guide, plus checks axe cannot make: every rail control
keyboard-reachable with a visible focus indicator, Escape closing the Guide,
status messages carrying `role="status"`, and a declared language and
descriptive title.

**This found a real pre-existing defect.** The Guide rail button declared
`aria-controls="workspace-panel-help"` but, after the modal redesign, no element
had that id — axe reported `aria-valid-attr-value`. Fixed by giving the dialog
that id.

⚠ **A floor, not conformance.** Automated rules catch a minority of real
problems. No screen-reader session and no testing with disabled users was done,
and neither is claimed.

## 9. Not verified — be explicit about these

| Area | Status |
| --- | --- |
| **Any hosted environment** | Nothing ran on real hosting. No account exists. |
| **Firefox, Safari** | Not driven at all. Do not list as supported. |
| **Mobile, tablet, touch** | Not tested. Not supported. |
| **Real-device GPU performance** | Not measured. Chrome headless only. |
| **First-load time on a real connection** | Not measured. Byte sizes are known; timing is not. |
| **Penetration testing** | None. `npm audit` is not a security audit. |
| **Capacity on rented hardware** | Not measured — §6 is local only. |
| **Screen readers** | Not used. |
| **HSTS behaviour** | `ENABLE_HSTS` defaults off and was not exercised over real HTTPS. |
| **Provider log retention** | Unknown — blocks publishing the privacy notice. |
| **Rollback on a host** | Rehearsed locally; not on a platform. |
| **Multi-user concurrency** | Only synthetic load; no real cohort. |

## 10. Defects found and fixed during preparation

1. **Oversized payload dropped the connection** instead of returning 413 — the
   socket was destroyed before the response flushed. Present in the original
   Vite bridge too. Found by a contract test.
2. **A busy service failed simulation runs.** 429/503 were fatal to the client.
   Now retried with backoff honouring `Retry-After`. Found by load testing.
3. **Reading storage created empty databases**, silently breaking a later
   restore. Found by the end-to-end restore test.
4. **`constants` imported from `node:fs` instead of `node:zlib`.** Found by
   type-checking the server.
5. **A developer-only message shown to users** ("Start the app with
   `npm run dev`"). Found by review.
6. **A stale API message** claiming battle movement and combat were not
   implemented. Found by review.
7. **5.2 MB of unused fonts shipped to every visitor**, one under CC BY-SA.
   Found by the licence inventory.
8. **`package.json` declared ISC** with no licence file or copyright notice
   anywhere — an unintended open-source grant. Found by the licence inventory.

Items 1–3 were found by tests written for this release, not by inspection.
