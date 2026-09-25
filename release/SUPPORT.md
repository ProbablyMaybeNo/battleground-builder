# Support

How problems get reported and handled during the beta. ⚠ Items marked need an
owner decision before launch.

## Reporting a problem

⚠ **[OWNER: choose a channel and set `SUPPORT_CONTACT` at build time.]**

The **Data** panel shows the build version and links to a report channel when
`SUPPORT_CONTACT` is configured. Until it is, the panel offers **Copy build
details** instead, so a tester can paste the version into whatever channel you
have.

Options, roughly in order of effort:

| Channel | Good for | Cost |
| --- | --- | --- |
| An email address | Smallest setup; works immediately | Domain email or a free mailbox |
| A GitHub issue tracker (public repo, or a separate issues-only repo) | Structured, searchable; testers can see duplicates | Free; makes reports public |
| A form (Google Forms, Tally) | No account needed to report | Free |
| A Discord or forum thread | Community feel; good for a small cohort | Free; harder to track |

For a 5–10 person beta, an email address or a shared thread is enough.

## What to ask a reporter for

Keep it short or people will not do it.

1. **The version** — Data panel → About this build. Identifies the exact build.
2. **What they were doing**, in one or two sentences.
3. **What happened** versus what they expected.
4. **Browser and operating system.**
5. **Whether it happens again** on reload.

### What not to ask for by default

Do not ask for a backup file or an export unless the problem cannot be
reproduced without it. Those contain the person's work. If you do need one, ask
explicitly, say what you will do with it and delete it afterwards.

There are no server-side user records to look up. A report is all you get, which
is why the version identifier matters.

## Triage

| Priority | Examples | Response |
| --- | --- | --- |
| **P0 — data loss or security** | Work lost, save silently failing, anything exposing one user's data to another | Stop other work. Consider `SIMULATION_ENABLED=false` or rollback. Tell affected users. |
| **P1 — core workflow blocked** | Cannot create a board, cannot start a battle, checks always fail | Fix or roll back the same day. Publish a workaround. |
| **P2 — a feature is broken** | One mechanic mis-resolves, an export fails for one case | Next release. Record it in known limitations. |
| **P3 — cosmetic or minor** | Layout, wording, a small usability annoyance | Batch it. |

A simulation producing a result someone disagrees with is **not** automatically
a bug. Check the configured mechanic first: the engine resolves what it was
given. It becomes a bug when the same seed and the same mechanic give different
results.

## Known limitations to publish

State these up front. They are not defects.

* **Work is stored in your browser only.** No account, no server copy, no
  recovery. Back up (`release/USER-GUIDE-BACKUP.md`).
* **Desktop browsers only.** Tested on Chrome and Edge. Firefox and Safari are
  not yet part of the tested matrix. Phones and tablets are not supported: the
  interface expects a mouse or trackpad and a large window.
* **Checks and simulations need a connection.** Editing, saving and exporting do
  not.
* **Large simulation batches take minutes** and are limited by a shared service.
  A busy service slows them down; it does not fail them.
* **Simulation results are not balance proofs.** They are the output of the
  rules you configured.
* **Automated play is policy-driven**, not learning AI.
* **No multiplayer and no sharing between users.**
* **Beta.** Features may change.

## Response expectations

⚠ **[OWNER: decide and publish, then meet it.]** For a small free beta,
"we read everything and usually reply within a few days" is honest and
achievable. Do not promise faster than you will deliver.

## Incident communication

If something goes materially wrong — data loss, a security issue, an outage over
a few hours:

1. Say what happened, plainly, without minimising it.
2. Say who is affected and how they can tell.
3. Say what to do now (for example: restore from a backup).
4. Say what you are doing about it.
5. Follow up when it is resolved.

For a data-loss incident, be specific about whether backups taken before a given
date are still good.

## Who responds

⚠ **[OWNER: name yourself, and name who covers when you are unavailable.]** With
no cover, say so honestly in the beta welcome — testers accept "one person,
evenings and weekends" when they are told in advance.
