# Deployment and rollback

Covers building the release artifact, deploying it to protected staging, and
promoting it. **Nothing here has been run against a real hosting account** —
creating services costs money and belongs to the account owner. Every step was
rehearsed locally against the same container image.

## 1. What gets deployed

One container image serving both the built frontend and the simulation API on a
single origin. No database, no object storage, no queue, no other service.

```
Browser ──HTTPS──▶ Host TLS ──▶ container :8080
                                  ├── dist/            built frontend
                                  └── /api/simulation  bounded Python execution
```

The image carries **no `node_modules` and no pip packages**: the server uses only
Node built-ins and the Python standard library. That is deliberate — it removes
the runtime dependency surface entirely.

The base image is pinned to an exact tag (`node:22.23.3-trixie-slim`) rather
than a floating `node:22`, so a rebuild cannot change the runtime under a
verified release. Debian's `python3` cannot be pinned reliably, so instead of
claiming a version the image **records** the Node and Python versions it
actually shipped with, in `runtime` inside `dist/build-info.json` and therefore
in `/api/version`. Check that rather than trusting this document.

## 2. Build the image

```bash
docker build \
  --build-arg GIT_COMMIT=$(git rev-parse HEAD) \
  -t battleground-builder:$(git rev-parse --short HEAD) .
```

`GIT_COMMIT` is passed in because `.git` is excluded from the build context. It
ends up in `/api/version` and in the in-app About section, which is how support
identifies a build without asking for anyone's project files.

On Render this is automatic: the platform sets `RENDER_GIT_COMMIT` and converts
service environment variables into Docker build arguments, and the Dockerfile
declares that `ARG`. No blueprint entry is needed — and none is possible, since
`fromService.property` supports only `host`, `port`, `hostport` and `slug`.
`SUPPORT_CONTACT` reaches the build the same way; it is baked into the bundle,
so it must never be a secret.

Verify the image before deploying:

```bash
docker run --rm battleground-builder:TAG node -e \
  "console.log(require('fs').readFileSync('dist/build-info.json','utf8'))"
```

`engineHash` must match the value a local `npm run build` produces from the same
commit. A mismatch means the image was built from different sources; do not
deploy it. This was verified for the release candidate: Windows and the Linux
image produce the same hash, and seeded results are byte-identical.

## 3. Run it locally exactly as production will

```bash
docker run --rm -p 8080:8080 \
  --cpus 1 --memory 512m \
  --read-only --tmpfs /tmp \
  --security-opt no-new-privileges \
  -e SIMULATION_CONCURRENCY=2 \
  -e BASIC_AUTH_USER=preview -e BASIC_AUTH_PASSWORD="$(openssl rand -base64 24)" \
  battleground-builder:TAG
```

Then check:

```bash
curl -s localhost:8080/healthz     # {"status":"ok",...}
curl -s localhost:8080/readyz      # {"status":"ready","detail":"python runtime responded",...}
curl -s localhost:8080/api/version # build identity
PLAYWRIGHT_BASE_URL=http://localhost:8080 npx playwright test --project=production
```

The container runs as uid 10001 with a read-only filesystem. Both were verified.

## 4. First-time hosting setup (owner)

These steps need the account owner and cost money. See
`release/OWNER-ACTIONS.md` for the full checklist.

1. Create the hosting account, enable MFA, set a billing alert.
2. Create a **staging** service from `render.yaml` (or equivalent), Docker
   runtime, health check path `/healthz`.
3. Set `ACCESS_MODE=protected` (already in `render.yaml`) and put
   `BASIC_AUTH_USER` and `BASIC_AUTH_PASSWORD` in the host's secret store —
   never in the repository, never in `render.yaml`. Generate the password with
   `openssl rand -base64 24`; anything under 12 characters is rejected.
   **The service refuses to start if either is missing**, so a lost secret takes
   staging down rather than opening it to the public.
4. Set `ENABLE_HSTS=true` only once the domain is HTTPS-only. Browsers remember
   this; enabling it on a host you later serve over plain HTTP makes the site
   unreachable.
5. `TRUST_PROXY` is the number of proxy hops in front of the server whose
   `X-Forwarded-For` entry may be trusted. The rate-limit identity is the Nth
   entry from the **right** of the chain; entries to its left are supplied by the
   client and are ignored. `false` or `0` (the default) means no proxy: the
   socket address is used and the header is ignored. `true` means 1 hop.
   `render.yaml` sets `TRUST_PROXY=true`, i.e. **1 hop** (Render's load balancer).
   **This hop count is NOT yet verified against the live Render deployment.** To
   verify: temporarily log the raw `X-Forwarded-For` header once, send a request
   with a forged `X-Forwarded-For: 1.2.3.4`, and confirm the logged chain ends
   with your real address as the last entry (so the chain is `1.2.3.4, <you>`
   and exactly one hop is appended). If Render appends more than one entry, raise
   the count. Never set it above the real number of proxies, or a client can
   pick its own key. If the container is exposed directly, use `false`.
6. Deploy, then work through `release/STAGING-CHECKLIST.md`.

## 5. Promoting to production

Promote the **same image** that passed staging. Do not rebuild: a rebuild is a
different artifact and invalidates the evidence.

1. Confirm the staging checklist passed against that exact `buildId`.
2. Note the currently deployed `buildId` from `/api/version` — that is the
   rollback target.
3. Deploy the image to production.
4. Verify immediately:
   - `/healthz` and `/readyz` return 200.
   - `/api/version` reports the expected `buildId` and `engineHash`.
   - Load the app in a fresh browser profile; the board renders.
   - Run one check, download a backup, restore it.
5. Watch logs and spend for the first hour.

## 6. Rollback

**Rollback is redeploying the previous image tag.** Keep the last known-good tag
recorded; do not rely on being able to rebuild it later.

```
1. Redeploy the previous tag.
2. Confirm /api/version shows the older buildId.
3. Confirm /readyz is ready.
```

### What rollback does not undo

Reverting the server **does not revert anyone's browser storage.** Schemas that
a newer build migrated stay migrated. Before shipping any change that alters a
stored schema:

* Keep an export written by the old build as a fixture.
* Confirm the new build reads it.
* Confirm the old build either reads the new data or **refuses it with a clear
  message** — it must never silently downgrade a migrated database.

At this release no stored schema changes, so a rollback is safe for user data.
The one visible effect: saved simulation batches record the engine identity they
were produced under, and this release changes that identity once (see
`release/RELEASE-NOTES.md`). Affected batches remain readable and exportable;
they cannot be resumed. Nothing is deleted.

## 7. Emergency procedures

| Situation | Action |
| --- | --- |
| Costs spiking, or the API is being abused | Set `SIMULATION_ENABLED=false` and restart. The editor, library, saving and exporting keep working; only simulation requests return a clear 503. |
| Service overloaded but healthy | Lower `SIMULATION_CONCURRENCY`, or lower `RATE_LIMIT_MAX`. Both take effect on restart. |
| Bad release | Roll back to the previous tag (§6). |
| Suspected compromise | Take the service offline, rotate `BASIC_AUTH_PASSWORD` and any host API tokens, then investigate. There is no user database to breach and no user credentials are held. |

`SIMULATION_ENABLED=false` is the first lever for anything cost- or
abuse-related. It is a deliberate design point: the expensive endpoint can be
switched off without taking the product down.

## 8. What is deliberately not automated

* **No auto-deploy.** `autoDeployTrigger: "off"` in `render.yaml` — quoted,
  because unquoted `off` is a YAML boolean and would not mean what it says. A
  push must not reach users without a human deciding.
* **No secrets in the repository.** `render.yaml` marks credentials
  `sync: false`, so they must be set in the host's dashboard.
* **No production database.** Nothing to back up server-side — which is exactly
  why user-facing backup guidance matters (`release/USER-GUIDE-BACKUP.md`).
