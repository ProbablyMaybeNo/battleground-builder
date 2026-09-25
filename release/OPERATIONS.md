# Running the service

Day-to-day operation, monitoring, and what to do when something goes wrong.

## Endpoints

| Path | Purpose | Notes |
| --- | --- | --- |
| `/healthz` | Liveness | 200 while the process is up; 503 while shutting down. Point the host's health check here. |
| `/readyz` | Readiness | Actually starts Python and checks it answers. Also reports live gate statistics. Result cached 10 s so probing is not itself load. |
| `/api/version` | Build identity | `buildId`, `commit`, `engineHash`, whether simulations are enabled. Safe to expose: no configuration or secret. |
| `/licenses.txt` | Third-party notices | Required by the font licence. |

Use `/healthz` for the platform health check, never `/readyz` — a failing Python
runtime should raise an alert, not cause a restart loop.

## Logs

One JSON object per line on stdout. Nothing else is written.

```json
{"time":"2026-09-25T07:01:38.305Z","event":"simulation","operation":"check","status":200,"ms":34,"active":1,"queued":0}
```

**Request bodies are never logged.** API requests carry board and scene data,
which is the user's work, so:

* No request body, at any log level.
* Python `stderr` is drained and discarded — it can echo input.
* Errors log a message, never a payload or a stack, and never return one to the
  client. `server/simulationApi.test.mjs` asserts that a board marker submitted
  in a bad request does not appear in the response.

⚠ **Your host's own logging is separate.** Before publishing a privacy notice,
check what the platform records (URLs, IPs, headers) and for how long. The
application's behaviour is only half the answer.

### What to watch

| Field | Meaning | Act when |
| --- | --- | --- |
| `status` 429 | Rate limit refused a client | Sustained → someone is hammering it, or the limit is too low for real use |
| `status` 503 + `note:"busy"` | Queue full | Frequent → raise concurrency if CPU allows, or the instance is too small |
| `status` 504 | A simulation hit the timeout | Repeated → something pathological is being submitted |
| `status` 503 + `note:"disabled"` | Kill switch is on | Expected only when you turned it on |
| `queued` | Requests waiting | Persistently high → under-provisioned |
| `ms` | Server time per request | Baseline ~30 ms warm, ~100 ms cold; see `release/CAPACITY.md` |

## Monitoring to set up (owner)

The application exposes what is needed; wiring alerts needs your account.

1. **Uptime check** on `/healthz`, every 1–5 minutes, alerting to somewhere you
   actually read. A free external checker is enough for a beta.
2. **Readiness check** on `/readyz` every 15 minutes. A ready failure means
   Python is broken — the editor still works but nothing can be simulated.
3. **Billing alert** at 50% and 100% of the monthly cap you set. A billing alert
   is a notification, not a hard cap: most hosts keep serving and keep charging.
4. **Log search** for `"status":503` and `"status":429`.
5. **Named incident owner**, including who responds when you are unavailable.

## Cost control

Costs rise with simulation use, not with visitors. Levers in order of
bluntness:

1. **`SIMULATION_CONCURRENCY`** — the number of Python processes. Lower it and
   the service does less work per second. Users see slower batches, not errors,
   because the client waits on `Retry-After`.
2. **`RATE_LIMIT_MAX`** — bounds one client's request rate. Lowering it below
   about 900/min starts throttling a single legitimate batch.
3. **`SIMULATION_ENABLED=false`** — the emergency stop. All simulation requests
   return a clear 503; the editor, game library, saving, exporting and the
   backup tools keep working. **Use this first** in a cost or abuse incident:
   it is instant, reversible, and does not take the product down.

Restart after changing any of them.

## Incident playbook

### Spend is climbing

1. Check logs for one client dominating (`429` concentrated on one address).
2. If abuse: lower `RATE_LIMIT_MAX`, restart.
3. If genuine load: decide whether to pay for it or reduce
   `SIMULATION_CONCURRENCY`.
4. If out of control: `SIMULATION_ENABLED=false`, restart, then post a notice.
   The app tells users simulations are off and that their work is unaffected.

### The service is down

1. `/healthz` failing → check the platform's status and the container logs.
2. Starts then dies → check the logs for a configuration error. Invalid values
   fail loudly at startup by design.
3. If a recent deploy caused it, roll back (`release/DEPLOYMENT.md` §6).
4. Users lose checks and simulations. Editing, saving and exporting are local
   and keep working — say so.

### Simulations fail but the site loads

`/readyz` reports which half is broken. `"python runtime status 503"` means the
interpreter is missing or unstartable — almost always a bad image or a wrong
`NEXUS_PYTHON`. Roll back to the previous image.

### Suspected abuse of the API

The endpoint is unauthenticated by design for a free beta. It is bounded, not
free: payload capped at 6 MB, complexity capped by the engine's own validation,
concurrency capped, queue capped, rate capped, and every request killed at 15 s.

If it is being abused beyond that, in order: lower the rate limit → turn on
Basic auth (`BASIC_AUTH_USER`/`BASIC_AUTH_PASSWORD`) to gate the whole site →
`SIMULATION_ENABLED=false`.

## Routine maintenance

* **Dependencies**: `npm audit --omit=dev` before each release. Zero
  vulnerabilities at this one.
* **Base image**: rebuild periodically for Node and Python security updates.
  Rebuilding changes `buildId` but not behaviour — still run the release checks.
* **Recovery rehearsal**: restore a backup file into a fresh browser profile
  occasionally. A backup nobody has restored is a guess.
* **Keep the previous image tag.** Rollback is redeploying it.

## Deliberate limitations

* **No server-side backup of user work, because there is none to back up.** All
  user data lives in the browser. `release/USER-GUIDE-BACKUP.md` is the recovery
  plan, and it depends on users following it.
* **No account system**, so no password resets, no account recovery, and no way
  to identify a user from a support request beyond what they tell you.
* **No analytics.** Nothing tracks usage. If you add any, the privacy notice
  must change with it.
