# Release notes — 1.0.0-beta.1

## Workspace update

- Board, Library, Mechanics and Battle have dedicated workspaces. The Battle
  workspace keeps a running battle available while you create a simulation batch.
- Imported setups carry their name and rosters. The teams saved with a setup are
  shown even if the current Library has none of those teams.
- Account deletion waits until billing has ended. Use **Manage billing or
  cancel** in Account, then return after the subscription ends.
- In-progress simulation batches made with a different engine build remain
  readable and exportable. Use the original build to resume those batches.

## Original beta release

First release prepared for public hosting. The application's features are
unchanged; this release is about being able to run it as a service other people
can reach, and about not losing anyone's work.

## For people using the app

### One backup for everything

A new **Data** panel (hard-drive icon in the left rail) holds:

* **Download full backup** — one file containing every board, your game library,
  battle setups, saved battles and recorded simulation runs. The individual
  exports elsewhere each cover only their own feature; this covers all of it.
* **Restore from backup file** — checks the file first, then asks before
  replacing anything.
* A plain statement of where your work actually lives, what is stored now, and
  how much of your browser's allowance it uses.
* A request for persistent storage, to make the browser less likely to clear
  your data when disk space runs low.
* The build version, for reporting problems.

**Please use it.** There is no account and no server copy: a backup file is the
only thing that survives clearing site data or changing browser. See
`release/USER-GUIDE-BACKUP.md`.

### Clearer behaviour when the service is busy or away

* A busy service now **slows a simulation down instead of failing it**. The app
  waits and retries. Previously a single "too many requests" response failed the
  whole run.
* Going offline shows a clear notice saying editing, saving and exporting still
  work.
* If the site is updated while you have it open, you are told — and asked, not
  reloaded, so nothing unsaved is lost.
* Error messages are written for people using the app. One of them used to say
  "start the app with npm run dev".

### Naming

The interface said **NEXUS**, an internal codename. It now says **Battleground
Builder** throughout, matching the project name. Saved data is unaffected:
storage keys are unchanged deliberately, so nothing is orphaned.

## Known limitations

* Desktop browsers only; tested on Chrome and Edge. Firefox and Safari are not
  yet in the tested matrix. Phones and tablets are not supported.
* Checks and simulations need a connection. Everything else works offline.
* Simulation results are the output of the rules you configured. They are not a
  balance proof, and automated play is policy-driven, not learning AI.
* No accounts, no sharing between users, no cloud saves.

## ⚠ One-off effect on saved simulation batches

A saved simulation batch records the engine identity it was produced under and
will only resume on a matching one. **This release changes that identity once.**

* Batches created by an earlier local build **cannot be resumed** on this build.
* They remain **readable, viewable and exportable**. Nothing is deleted.
* New batches created on this build are unaffected.

If you have an in-progress batch from a pre-release build, either finish it
before updating or export it for preservation.

*Why:* the identity covers the simulation engine and the request boundary, and
the request boundary was rewritten for production. Narrowing it so that
transport changes stop invalidating batches is tracked as follow-up F1.

The engine identity also changes because `package-lock.json` changed (dev-toolchain security updates, plus the rate-limit, account-delete and bridge fixes that touch hashed files).

## For whoever runs the service

### A real production server

The simulation API was implemented as a Vite plugin, which meant production had
to be a development or preview server — something Vite explicitly says it is not
for. There is now a production server (`npm start`) that serves the built
frontend and the API on one origin, and the **same API implementation** backs
development, preview and production.

* Bounded concurrency, a bounded queue with a timeout, per-client rate limiting,
  request timeouts and child-process cleanup.
* `SIMULATION_ENABLED=false` switches off simulation work without taking the
  editor offline.
* Security headers and a content security policy, verified in a real browser.
* Precompressed assets, immutable caching for hashed files, revalidation for
  the HTML entry point.
* `/healthz`, `/readyz` and `/api/version`.
* Structured JSON logs that never contain request bodies.

### Container

A two-stage image running as a non-root user with a read-only filesystem,
carrying **no `node_modules` and no pip packages** at runtime — the server uses
only Node built-ins and the Python standard library. Node 22.23.3 and Python
3.13.5 are pinned by the base image.

Verified: the Linux image and a Windows build produce the same engine hash, and
seeded results are byte-identical.

### Licensing

Five display font families sat in `public/` and shipped to every visitor —
roughly 5.2 MB — although nothing referenced them. One was CC BY-SA. They have
been moved out of the distribution. `/licenses.txt` is now generated at build
time from the real production dependency graph and served, which is what the
bundled font's licence requires. See `LICENSING.md`.

## Fixes made while preparing this release

1. **Oversized requests dropped the connection instead of answering.** The
   socket was destroyed before the 413 could be written, so a client saw a
   network failure rather than a clear limit message.
2. **A busy service failed runs.** 429 and 503 were treated as fatal; they are
   now retried with backoff, honouring `Retry-After`.
3. **Reading local storage created empty databases**, which then made a later
   restore silently write nothing — found by the end-to-end restore test, before
   release.
4. **A developer-only error message** was shown to users.
5. **A stale API message** claimed battle movement and combat were not
   implemented.

## Not in this release

Deliberately deferred, recorded in `release/RELEASE-READINESS.md`:

* A persistent Python worker pool (about 70% of each request is interpreter
  startup; a pool would roughly 3–5× throughput).
* Narrowing the engine identity so transport changes stop invalidating batches.
* Offline shell / PWA, mobile and touch support, Firefox and Safari
  qualification.
