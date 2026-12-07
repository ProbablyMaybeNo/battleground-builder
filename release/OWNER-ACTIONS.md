# Actions only you can take

Everything that could be done without your accounts, money or authority has been
done. This is what is left, in order. Nothing below was done on your behalf.

Estimated effort for items 1–9: **about two hours**, plus waiting for DNS if you
buy a domain.

---

## Decisions first (no accounts needed) — 20 minutes

### 1. Confirm or change the product name

**Implemented as:** "Battleground Builder" everywhere a user can see. The
in-app brand previously read "NEXUS", an internal codename that matched nothing
else in the project.

**What to do:** Search the name to check nothing obvious conflicts — a UK/EU
trademark search and a plain web search is a reasonable minimum for a free beta.

**If you want a different name:** tell me and I will change it. It appears in
`index.html`, `src/ui/App.tsx`, `src/ui/WorkspacePanelFrame.tsx`,
`src/ui/FieldGuideModal.tsx` and the documents. **Storage keys keep their
`nexus.` prefix whatever you choose** — renaming those would orphan every
existing save, so they stay as an internal detail.

### 2. Choose the software licence

**Currently:** `package.json` says `SEE LICENSE IN LICENSING.md` and the package
is marked private. It previously declared **ISC**, which appears to have been an
accident — there was no licence file and no copyright notice anywhere.

**Decide:** proprietary (all rights reserved), permissive (MIT/Apache-2.0), or
copyleft (AGPL). `LICENSING.md` §1 sets out the consequences.

**Recommendation:** all rights reserved while the business model is open. You
can always open it later; you cannot easily un-open it.

**Related:** hosting the app publicly does **not** require making the repository
public. Those are separate decisions.

### 3. Confirm two licensing facts

- **The vendored simulation core.** `simulation/vendor/sim_core/` came from your
  own `Antigravity/apps/Settlements/test-bench/sim_core`. I verified the files
  hash-match that source, contain no third-party copyright or licence markers,
  and import only the Python standard library. **Confirm it is entirely your own
  work** and did not originate elsewhere.
- **Five unused fonts** were shipping to every visitor (~5.2 MB) although nothing
  referenced them; one was CC BY-SA. They were moved to `design/unused-fonts/`
  and no longer ship. **Confirm you did not intend to use them.**

### 4. Set a monthly spending cap

Pick a number you are willing to lose in a month. The plan suggested $25–75.
Everything else — instance size, concurrency, quotas — follows from it.

**Your number: `__________` per month.**

---

## Accounts and credentials — 45 minutes

### 5. Create the hosting account

`render.yaml` is written for **Render** (Docker support, straightforward). The
container is deliberately portable: Fly.io, Railway or any Docker host works.

1. Sign up at the provider, in **your own name**, with an email you control.
2. **Turn on multi-factor authentication.** Do this before anything else.
3. Record recovery codes somewhere offline.
4. Set a billing alert at 50% and 100% of item 4.
   ⚠ A billing alert is a *notification*. Most hosts keep serving and keep
   charging. `release/OPERATIONS.md` has the response procedure.
5. Connect the Git repository (it can stay private).

**Do not** pass me credentials. I do not need them, and nothing in this
preparation requires them.

### 6. Create the staging service

Use `render.yaml` or create it by hand:

- Runtime: **Docker**, using the repository's `Dockerfile`
- Branch: `release/public-beta-prep`
- Health check path: **`/healthz`** (not `/readyz` — see below)
- Auto-deploy: **off**

Then set these environment variables **in the provider's dashboard**:

| Variable | Value | Why |
| --- | --- | --- |
| `ACCESS_MODE` | `protected` | Already in `render.yaml`. The service **refuses to start** without valid credentials, so a missing secret takes staging down instead of opening it |
| `BASIC_AUTH_USER` | a name you pick | Gates staging |
| `BASIC_AUTH_PASSWORD` | `openssl rand -base64 24` | Gates staging; under 12 characters is rejected |
| `SIMULATION_CONCURRENCY` | `2` | Tune after measuring (item 10) |
| `SIMULATION_QUEUE_LIMIT` | `32` | |
| `RATE_LIMIT_MAX` | `1200` | Below ~900 throttles one legitimate user |
| `TRUST_PROXY` | `true` | 1 trusted hop (Render's load balancer); not yet verified live, see `DEPLOYMENT.md` |
| `ENABLE_HSTS` | `true` | Only because staging is HTTPS-only |
| `LOG_LEVEL` | `info` | |

**Health check must be `/healthz`, not `/readyz`.** `/readyz` starts a Python
process to prove the engine works; pointing a restart-on-failure probe at it
would turn a broken engine into a restart loop. `/readyz` is for your alerting.

### 7. How to give me a secret, if that ever becomes necessary

It should not. Nothing outstanding requires one.

If it ever does: **never put a secret in the repository, in a file you send me,
or in a chat message.** Set it in the provider's dashboard yourself and tell me
only the *variable name*. If a credential is ever exposed, rotate it rather than
deleting the message.

`.gitignore` covers `.env` and `.env.*`. `render.yaml` marks both credentials
`sync: false`, so they cannot be committed by accident.

### 8. Set a support contact

Pick a channel — an email address is enough for a beta — and set
`SUPPORT_CONTACT` as a service environment variable in the dashboard. Render
turns it into a Docker build argument and the Dockerfile accepts it (it did not
before; that was a gap between the documents and the build). The app then shows a
**Report a problem** link in the Data panel. Until it is set, users get **Copy
build details** instead, which still works.

`release/SUPPORT.md` compares the options and includes the triage process.

### 9. Approve the privacy notice and terms

Both are drafted from what the code actually does:
`release/PRIVACY-DRAFT.md` and `release/TERMS-DRAFT.md`.

**You must fill one gap yourself:** what your hosting provider logs and for how
long. The drafts state honestly that the application logs nothing of your board
data; they do **not** guess at the platform's retention, and you should not
publish them until that section is real.

⚠ Have both reviewed by a qualified adviser if your users are in the UK or EU.
Neither document claims compliance with anything, deliberately.

---

## Qualification — a few hours, spread out

### 10. Deploy to staging and work through the checklist

`release/STAGING-CHECKLIST.md` — every item, on the exact build you intend to
ship, with the `buildId` recorded at the top.

**Section G matters most.** The capacity numbers in `release/CAPACITY.md` were
measured on this workstation, not on rented hardware. Re-measure on the tier you
bought and set `SIMULATION_CONCURRENCY` from the result:

```bash
node scripts/loadtest.mjs --url https://your-staging-url --clients 8 --seconds 30 --op check
```

Send me the output and I will recommend the settings.

### 11. Use it yourself, as a new user

Open staging in a browser profile that has never seen the app. Do not use your
knowledge of how it works. Follow the Field Guide.

Then: **download a backup, clear site data, restore it.** If that fails for you,
it will fail for everyone, and it is the one thing standing between a user and
losing everything.

### 12. Recruit 5–10 testers

Tell them plainly: it is a beta, work lives in their browser, and they must take
backups. `release/USER-GUIDE-BACKUP.md` can be sent as-is.

Watch at least two of them start without coaching. Where they hesitate is the
onboarding problem — that is the point of the exercise.

### 13. Decide about a domain

Not required: the provider gives you a URL. But **the address is part of the
data**, because browser storage is per-origin. Moving from a provider URL to
your own domain later means every tester must export and re-import.

**If you want a custom domain, buy it before the beta, not after.**

---

## Launch — your call

### 14. Authorise public release

Only after the staging checklist passes and the beta has run long enough to mean
something (suggest a week of real use).

To open access: remove `BASIC_AUTH_USER` and `BASIC_AUTH_PASSWORD` from the
production service and restart. That is the whole change — which is why it must
be a deliberate act and not a side effect of a deploy.

### 15. Before you announce

- [ ] Public URL loads in a fresh browser.
- [ ] A full backup downloads and restores.
- [ ] `/api/version` reports the build you approved.
- [ ] Monitoring alerts somewhere you read.
- [ ] Privacy notice and terms published.
- [ ] You know who responds to an incident when you are unavailable.
- [ ] The previous image tag is recorded for rollback.

---

## What I am waiting on

Nothing technical. The work is at **prepared for deployment**. The next
milestone, **verified on staging**, needs item 6; **approved for public
release** needs item 14.

Give me a staging URL and credentials you control, and I can run the automated
parts of the checklist against it. Give me your load-test output and I will
recommend the tuning. Tell me the name, licence and support contact and I will
apply them.
