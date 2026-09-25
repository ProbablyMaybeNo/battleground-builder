# Staging qualification checklist

Run every item against **protected staging**, on the exact image intended for
production. Record the `buildId` from `/api/version` at the top of the results —
evidence is only meaningful when it is tied to one artifact.

Nothing here has been run against a hosted environment yet. Everything marked
"rehearsed locally" passed against the same image running in Docker.

**Build under test:** `________________`
**Date:** `________________`
**Tester:** `________________`

## A. Reachability and protection

- [ ] The staging URL requires a username and password. An incognito window with
      no credentials cannot see the app.
- [ ] HTTPS works; there is no certificate warning.
- [ ] `/healthz` returns 200.
- [ ] `/readyz` returns 200 with `"detail":"python runtime responded"`.
- [ ] `/api/version` reports the expected `buildId`, `commit` and `engineHash`.
- [ ] The `engineHash` matches a local `npm run build` from the same commit.
      *(Rehearsed locally: Windows and the Linux image match exactly.)*

## B. The application loads

- [ ] The app loads in a fresh browser profile with no console errors.
- [ ] The 3D board renders; the starter board is visible.
- [ ] Fonts render as JetBrains Mono, not a fallback.
- [ ] No Content-Security-Policy violation in the console.
- [ ] `/licenses.txt` loads and names JetBrains Mono.
      *(Rehearsed locally: `e2e/production/production-smoke.spec.ts`, 8 checks.)*

## C. Core workflow, as a new user

Do this without looking at the code, as a first-time user would.

- [ ] Open the Field Guide and follow the getting-started path.
- [ ] Move and place terrain on the starter board.
- [ ] Save the board. The status bar confirms it saved in this browser.
- [ ] Export the board to a file.
- [ ] Create or import a game library.
- [ ] Set up a battle and run at least one turn.
- [ ] Run a check in the Mechanics lab and see a result.
- [ ] Run a small seeded simulation batch and open its replay.
- [ ] Return to the board editor. **The original board is intact**, including
      after a reload — assert the actual contents, not just that a backup key
      disappeared.

## D. Saving and recovery

- [ ] Data panel states clearly that storage is browser-local.
- [ ] Download full backup; the file is named with today's date.
- [ ] The file contains the board **and** IndexedDB records.
- [ ] Clear site data. The app starts empty.
- [ ] Restore from the backup. Everything returns after a reload.
- [ ] Importing a file that is not a backup is refused and changes nothing.
- [ ] Cancelling a restore changes nothing.
- [ ] Each feature-level export still works (board, library, setup, archive).
      *(Rehearsed locally: `e2e/production/backup-restore.spec.ts`, 3 checks.)*

## E. Determinism on the hosted runtime

- [ ] The same seed and mechanic give the same result on two consecutive runs.
- [ ] A result from a local build matches the same seed on staging.
- [ ] A seeded simulation batch reproduces its recorded outcome.
- [ ] A replay steps through and matches the recorded run.
      *(Rehearsed locally: seeded results byte-identical between Windows Python
      3.13 and the Linux container.)*

## F. API behaviour

- [ ] `GET /api/simulation/check` → 405 with an `Allow` header.
- [ ] `POST /api/simulation/nonsense` → 404.
- [ ] `GET /api/anything-else` → 404 **as JSON**, never the HTML app.
- [ ] Malformed JSON → 400.
- [ ] An oversized body → **413 received by the client**, not a dropped
      connection.
- [ ] An invalid board → 400 with a readable message that does not echo the
      board back.
- [ ] A deep link such as `/some/path` returns the app.
- [ ] A missing asset returns 404, not HTML.
      *(Rehearsed locally: `server/simulationApi.test.mjs`, 34 tests.)*

## G. Capacity on the purchased tier

**Re-measure here. The local numbers in `release/CAPACITY.md` are not a
prediction for rented hardware.**

```bash
node scripts/loadtest.mjs --url https://STAGING --clients 8 --seconds 30 --op check
node scripts/loadtest.mjs --url https://STAGING --clients 40 --seconds 30 --op check
```

- [ ] Sustained throughput recorded: `______ req/s`
- [ ] p50 / p90 / p99 latency recorded: `______ / ______ / ______ ms`
- [ ] Under overload: requests are refused with 429/503 and `Retry-After`; no
      dropped connections, no crash.
- [ ] `/readyz` still healthy afterwards.
- [ ] Peak memory stayed within the instance limit.
- [ ] `SIMULATION_CONCURRENCY` chosen from these results, not from the defaults.
- [ ] Time for one realistic simulation batch recorded: `______`

## H. Operational controls

- [ ] Set `SIMULATION_ENABLED=false`, restart. Simulations return a clear 503;
      **the editor, saving and exporting still work.**
- [ ] The app shows the "simulations are switched off" notice.
- [ ] Set it back to `true`. Simulations work again.
- [ ] Restart the service. In-flight requests are not left hanging.
- [ ] Deploy a second build, then roll back to the first. `/api/version` shows
      the rollback, and no browser data is lost.
- [ ] With the app open, deploy a different build. The tab shows the update
      notice and **does not reload on its own**.

## I. Monitoring

- [ ] Uptime check on `/healthz` alerts somewhere you read.
- [ ] A billing alert is set at a figure you chose.
- [ ] Logs are visible and contain **no board data**.
- [ ] You know where to look for 429s and 503s.

## J. Browsers and accessibility

- [ ] Chrome — full workflow.
- [ ] Edge — full workflow.
- [ ] Firefox — record what works and what does not.
- [ ] Safari — record what works and what does not, if you have access.
- [ ] Keyboard: panels reachable, focus visible, Escape closes dialogs.
- [ ] A 1366×768 laptop screen is usable.
- [ ] Modest laptop GPU: the board renders at a workable frame rate.

Firefox and Safari are **not** claimed as supported until they pass. Publish the
matrix you actually tested.

## K. First-load performance

- [ ] Time to interactive on a normal connection: `______`
- [ ] Transferred bytes on first load: `______` (expect ~500 KB compressed)
- [ ] A repeat visit re-downloads nothing but the HTML.

## Sign-off

- [ ] Every item above is either passed or recorded as a known limitation.
- [ ] No unresolved data-loss, security or core-workflow defect.
- [ ] `release/RELEASE-READINESS.md` updated with the results.
- [ ] Owner has personally used the release as a new user.

Only then is the build **verified on staging**. Public release is a separate
approval.
