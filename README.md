# Battleground Builder

A browser tool for designing 3D tabletop boards, defining a game's rules, and
testing them with deterministic battles and seeded simulation batches.

Built for tabletop game designers and players who want to try a rule change
before printing anything.

## What it does

* **Board editor** — 3D terrain, structures with interiors, objects, markers and
  deployment zones on a one-inch grid.
* **Game library** — stats, unit profiles, equipment, factions and teams.
* **Mechanics lab** — author dice mechanics (summed roll-over, success pools,
  opposed rolls, roll-under, custom faces, rerolls, explosions, critical rules)
  and test them against a distribution.
* **Battles** — deploy units and play manually, or let policy-driven automated
  players resolve turns.
* **Simulation batches** — run the same battle across many seeds, record every
  decision, replay it step by step, and compare variants.
* **Local-first** — everything is stored in your browser. No account, no sign-up.

Dice resolution runs in a small Python engine behind an HTTP API; everything
else runs in the browser.

## Running it locally

Requires **Node 22.12+** and **Python 3.13**.

```bash
npm ci
npm run dev          # http://127.0.0.1:5173
```

The development server also serves the simulation API, using the same
implementation as production.

### Production build

```bash
npm run build        # type-check, build, generate licences, precompress
npm start            # production server on :8080
```

`npm start` runs `server/productionServer.mjs`, which serves the built frontend
and the API on one origin. It needs no `node_modules` at runtime — only Node
built-ins and the Python standard library.

### Container

```bash
docker build --build-arg GIT_COMMIT=$(git rev-parse HEAD) -t battleground-builder .
docker run --rm -p 8080:8080 battleground-builder
```

See `release/DEPLOYMENT.md`.

## Tests

```bash
npm run typecheck            # app and server
npm test                     # unit tests (vitest)
npm run test:server          # API contract and admission control (node:test)
python -m pytest simulation  # simulation engine
npm run verify               # the three above

npx playwright test --project=app         # regression, needs `npm run dev`
npx playwright test --project=production  # against a built container
```

The two Playwright projects target different things on purpose. The `app` suite
reaches into the application with `await import('/src/…')`, which only the Vite
dev server can serve. The `production` suite is black-box over HTTP and is the
only one that says anything about a deployed artifact — point it at a container
with `PLAYWRIGHT_BASE_URL`.

## Layout

```
src/
  domain/       board model and persistence
  scene/        Three.js rendering
  simulation/   battle runtime, mechanics, storage, backup
  state/        Zustand stores
  ui/           React interface
server/         production server, API, admission control  (.mjs, type-checked via JSDoc)
simulation/     Python engine and its vendored core
scripts/        build, licences, load testing
e2e/            Playwright — e2e/production/ is the black-box suite
release/        deployment, operations and release documentation
```

`server/` is JavaScript with JSDoc types rather than TypeScript so the
production server runs with no build step and no experimental flags. It is still
type-checked: `tsconfig.server.json` runs `tsc` over it with `checkJs`.

## Configuration

Every setting has a working default. See `.env.example`. The ones that matter:

| Variable | Default | Purpose |
| --- | --- | --- |
| `SIMULATION_CONCURRENCY` | CPUs − 1, max 4 | Maximum simultaneous Python processes — the real capacity control |
| `SIMULATION_ENABLED` | `true` | Set `false` to switch off simulations while leaving the editor working |
| `RATE_LIMIT_MAX` | `1200` / minute | Per-client request cap |
| `BASIC_AUTH_USER` / `_PASSWORD` | unset | Set both to password-protect the whole site |

## Your data

Everything you create is stored by your browser, on your device. There is no
server copy and no account, so nobody can recover it for you.

The **Data** panel has **Download full backup**, which writes one file
containing every board, library, setup, battle and recorded run. Use it.
`release/USER-GUIDE-BACKUP.md` is written for people using the app.

## Status

`1.0.0-beta.1` — prepared for deployment, not yet verified on staging and not
approved for public release. `release/RELEASE-READINESS.md` tracks what is done
and what is outstanding; `release/OWNER-ACTIONS.md` lists what needs the owner.

## Licence

Not yet decided — see `LICENSING.md`. Third-party notices are generated at build
time and served at `/licenses.txt`.
