# Release readiness tracker — Battleground Builder public beta

Branch `release/public-beta-prep`, worktree `D:\AI-Workstation\Battleground-builder-release`.
Baseline: `main` @ `ae1b780`. Updated as work proceeds.

**Current milestone: PREPARED FOR DEPLOYMENT.**
Not yet *verified on staging* (needs a hosting account) and not *approved for public release* (owner decision).

**Release candidate:** the tip of `release/public-beta-prep`
· engine identity `e8753a6e23c6…` · image `battleground-builder:release`
· working tree clean.

The engine identity is the figure that matters and is stable across the
documentation commits at the end of this branch — confirm it with
`node -p "require('./dist/build-info.json').engineHash"` after a build, and
against the deployed service at `/api/version`.

## Status key

`DONE` implemented and verified · `PART` implemented, verification blocked · `BLOCKED` needs the owner · `FOLLOW-UP` deliberately out of scope

## 1. Production hosting

| # | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 1.1 | Simulation boundary extracted from the Vite-only plugin | DONE | `server/simulationApi.mjs` shared by plugin and production server |
| 1.2 | Production server replaces `vite preview` | DONE | `server/productionServer.mjs`, `npm start` |
| 1.3 | Contract tests around the extraction | DONE | `server/simulationApi.test.mjs`, 34 tests |
| 1.4 | Static serving: types, compression, cache headers, routing | DONE | brotli/gzip precompressed; `/assets/*` immutable, `index.html` no-cache |
| 1.5 | Unknown API route never falls back to HTML | DONE | contract test + live check |
| 1.6 | Pinned Node/Python runtimes, reproducible image | DONE | base image pinned to `node:22.23.3-trixie-slim`; the image records the versions it actually shipped (`runtime` in build-info) rather than claiming them |
| 1.7 | Non-root user, read-only filesystem, resource limits | DONE | uid 10001, `--read-only` verified |
| 1.8 | Liveness/readiness, structured logs, graceful shutdown, child cleanup | DONE | `/healthz`, `/readyz`, SIGTERM handler, `killAllBridgeProcesses` |
| 1.9 | Engine/build identity verified on Linux vs Windows | DONE | both `e8753a6e23c6…`; seeded results byte-identical |
| 1.10 | HTTPS, security headers, CSP | DONE | headers verified live; CSP verified in Chrome with no violations, WebGL and fonts working. HTTPS itself is the host's, untested |
| 1.11 | Protected staging configuration | DONE | `ACCESS_MODE=protected` refuses to start without valid credentials; every surface gated except `/healthz`; 12 config tests + 11 browser tests |
| 1.12 | Hosting config + environment template | DONE | `render.yaml` validated against the provider spec and in CI; `.env.example` |

## 2. Security, capacity and cost

| # | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 2.1 | Payload, complexity and output limits | DONE | 6 MB in/out, 413 before buffering |
| 2.2 | Bounded concurrency + bounded queue + queue timeout | DONE | `server/admission.mjs`; peak concurrency asserted in tests |
| 2.3 | Timeouts and process cleanup | DONE | 15 s default, SIGTERM→SIGKILL escalation |
| 2.9 | Readiness obeys the same limits as real work | DONE | `server/readiness.mjs`: single-flight, gate-bound, never probes when disabled; 10 tests |
| 2.4 | Rate limiting | DONE | fixed window per client, bounded client table |
| 2.5 | Emergency simulation kill switch | DONE | `SIMULATION_ENABLED=false`; editor keeps working |
| 2.6 | Safe error handling, no payload logging | DONE | test asserts board data never appears in an error |
| 2.7 | Client-side restrictions not treated as server security | DONE | server gate independent of the browser worker setting |
| 2.8 | Monitoring and spend-alert instructions | DONE | `release/OPERATIONS.md` |

## 3. Saving and recovery

| # | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 3.1 | Full inventory of persisted data | DONE | `release/DATA-INVENTORY.md` — 11 localStorage keys, 4 IndexedDB databases |
| 3.2 | Browser-local vs downloadable backup made unmistakable | DONE | backup panel + status wording |
| 3.3 | One combined backup covering every store | DONE | `src/simulation/fullBackup.ts` |
| 3.4 | Storage-failure handling | DONE | explicit failure surfaces, never a silent success |
| 3.7 | A failed restore never half-replaces a workspace | DONE | rollback point, databases before settings, undo on failure; 6 browser tests incl. simulated database failure and an interrupted transaction |
| 3.5 | Schema/version round-trip and rollback safety | DONE | unit tests over export→import |
| 3.6 | Localhost→production migration instructions | DONE | `release/USER-GUIDE-BACKUP.md` |

## 4. First-use experience

| # | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 4.1 | Getting-started path | DONE | Field Guide first-session section |
| 4.2 | Starter content, original, non-destructive | DONE | sample board, confirm-before-replace |
| 4.3 | Offline / unavailable / busy / unsupported-browser states | DONE | retry-with-backoff client, WebGL guard |
| 4.4 | Stale wording and product identity settled | DONE | see §7 decisions |

## 5. Release operations

| # | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| 5.1 | Reproducible CI | DONE | `.github/workflows/ci.yml` |
| 5.2 | Deployment + rollback instructions | DONE | `release/DEPLOYMENT.md` |
| 5.3 | Version/build identity for support | DONE | `/api/version`, in-app About |
| 5.4 | Release notes | DONE | `release/RELEASE-NOTES.md` |
| 5.5 | Support and bug reporting | DONE | `release/SUPPORT.md` |
| 5.6 | Licence inventory and attribution | DONE | `LICENSING.md` |
| 5.7 | Privacy and terms drafts | BLOCKED | drafted from actual behaviour; owner must supply provider log retention, then legal review |
| 5.8 | Stale README replaced | DONE | was the original build prompt; archived to `design/ORIGINAL-BRIEF.md` |

## 6. Verification

Full evidence log in `release/VERIFICATION.md`; regression attribution in
`release/REGRESSION-ANALYSIS.md`.

| Suite | Result |
| --- | --- |
| TypeScript (app + server) | 0 errors |
| Unit tests (vitest) | **437 passed** |
| Server API, admission, readiness and access config | **57 passed** |
| Python engine | **16 passed** + 3 subtests |
| Production suite against the container | **43 passed** (open + password-protected) |
| Regression suite (`app`), controlled run | **144 passed, 2 failed** of 146 |
| `npm audit --omit=dev` | **0 vulnerabilities** |
| Blueprint validation | passes `scripts/validate_blueprint.py` |
| Engine hash, host vs Linux image | **identical** (`e8753a6e23c6…`) |
| Seeded results, Windows vs container | **byte-identical** |

**Not verified:** any hosted environment, Firefox, Safari, mobile, real-device
GPU performance, first-load timing on a real connection, penetration testing,
screen readers, capacity on rented hardware. See `VERIFICATION.md` §9.

## 7. Decisions taken as implementation defaults

These follow the stated working assumptions. Each can be overridden.

1. **Public name: "Battleground Builder".** The in-app brand read `NEXUS`, a stale internal codename; package name, repository and all planning documents use Battleground Builder. Storage keys keep their `nexus.*` prefix deliberately — renaming them would orphan every existing save.
2. **Version `1.0.0-beta.1`**, clearly labelled a beta.
3. **Licence: not yet chosen.** `package.json` previously claimed ISC, which was not a considered decision. Set to `SEE LICENSE IN LICENSING.md` and marked `private` so it cannot be published to npm by accident.
4. **Engine identity still covers `server/`.** Broader than necessary, but it fails safe. See follow-up F1.

## 8. Follow-ups deliberately not done for this release

| ID | Item | Why deferred |
| --- | --- | --- |
| F1 | Narrow the engine hash to determinism-relevant sources | Current behaviour fails safe; narrowing is a correctness risk that needs its own test campaign |
| F2 | Persistent Python worker pool | ~75 ms of each ~106 ms request is interpreter startup; a pool would roughly 3–5× throughput. Deferred as a behaviour risk not required at beta scale — see `release/CAPACITY.md` |
| F3 | PWA / offline shell | Does not make Python-dependent features work offline |
| F4 | Mobile and touch pass | Desktop-first release; support must be earned separately |
| F5 | Update the 19 Field Guide tests to the modal design | Needs a product decision on intended behaviour first — see `release/REGRESSION-ANALYSIS.md` |
| F6 | Investigate `batch8` reaction persistence and `phase2-acceptance:141` | Pre-existing at `ae1b780`, reproduced on the baseline; close to a launch gate |
