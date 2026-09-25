# Proposed staging deployment — for approval

**Nothing here has been done.** Creating these services is billable and needs
the account owner. This is the exact action being proposed, so it can be
approved, amended or refused as a single decision.

## What is proposed

| | |
| --- | --- |
| **Services created** | **1** — `battleground-builder-staging` only |
| **Provider** | Render (the container is portable; Fly.io or Railway would work) |
| **Runtime** | Docker, from this repository's `Dockerfile` |
| **Plan** | `0.5c-512mb` — 0.5 vCPU, 512 MB |
| **Region** | `frankfurt` |
| **Branch** | `release/public-beta-prep` |
| **Auto-deploy** | **off** — every deploy is a deliberate action |
| **Health check** | `/healthz` |
| **Access** | **Password-protected.** `ACCESS_MODE=protected`; the service refuses to start without credentials |
| **Public access** | **None.** Not proposed, not configured |
| **Custom domain** | **None.** The provider's own URL only |
| **Database / add-ons** | **None** |

The blueprint's second service (`battleground-builder`, production) is **not**
part of this proposal. Do not deploy it yet. It exists in `render.yaml` so the
production configuration is reviewable, and it is also gated.

## Cost

⚠ **Estimate, not a quote.** Confirm against Render's live pricing at checkout;
prices were not verified during this preparation.

| Item | Expected |
| --- | --- |
| One `0.5c-512mb` web service | Render's smallest paid instance tier, billed monthly |
| Bandwidth | Negligible at staging volumes — one tester, ~500 KB per cold load |
| Everything else | £0 — no database, no add-ons, no domain |

A free instance type also exists. It sleeps when idle and has less CPU, which
would make the capacity numbers meaningless and the first request after a sleep
very slow. For qualification, the paid instance is the honest choice; for simply
looking at the app, free is adequate.

**This stays within any sensible monthly cap.** Set the billing alert first
(`release/OWNER-ACTIONS.md` item 4).

## Access protection

The gate was rewritten because it previously failed open. Verified on the real
image:

| Configuration | Result |
| --- | --- |
| `ACCESS_MODE=protected`, no credentials | **refuses to start**, exit 1 |
| Username set, password missing | **refuses to start**, exit 1 |
| Password shorter than 12 characters | **refuses to start**, exit 1 |
| Correct credentials | starts; `/` returns 401 without them, 200 with them |

Every surface is gated — the page, assets, `/api/*`, `/build-info.json`,
`/licenses.txt`, deep links and `/readyz`. The single exemption is `/healthz`,
which returns only `{status, uptimeSeconds}`, starts no process and touches no
storage; the platform's health check has to reach it.

**A missing secret therefore takes staging down rather than opening it.**

## What you enter, and where

Only in Render's dashboard. Never in the repository, never in a message.

| Variable | Value |
| --- | --- |
| `BASIC_AUTH_USER` | any name you pick |
| `BASIC_AUTH_PASSWORD` | `openssl rand -base64 24` |
| `SUPPORT_CONTACT` | optional; a `mailto:` or URL. Baked into the bundle, so not a secret |

Everything else comes from `render.yaml`.

## After it is up

1. I run the automated parts of `release/STAGING-CHECKLIST.md` against the URL
   if you give me the credentials **through the dashboard-owned channel you
   prefer** — or you run them yourself; the commands are in the checklist.
2. Re-measure capacity on the real instance (§G). The figures in
   `release/CAPACITY.md` are from this workstation and are not a prediction for
   rented hardware.
3. You use it as a new user and confirm a backup round trip.

## What is explicitly not proposed

* No production service.
* No public access, and no removal of the password.
* No custom domain and no DNS change.
* No database, cache or paid add-on.
* No announcement, no testers invited.
* No merge to `main` and no push of this branch.

Opening the beta later is a separate, deliberate change: set `ACCESS_MODE` to
`public` and remove the credentials. It cannot happen by accident, because a
missing secret now fails closed.
