# QA testing suite

Independent QA layer for the Battleground Builder. Built and operated by the QA
agent; the development agent owns `src/`, `e2e/` and `simulation/`.

**QA does not modify application code.** It tests, documents failures with
evidence, and verifies fixes.

## Running

```bash
node testing/scripts/run.mjs --tier smoke      # ~6 CRITICAL missions, fastest confidence check
node testing/scripts/run.mjs --tier core       # board editor, persistence, history
node testing/scripts/run.mjs --tier full       # every mission + the inherited suites
node testing/scripts/run.mjs --missions STR-002,PER-001
node testing/scripts/run.mjs --missions MAP-012 --retest
```

| Flag | Effect |
| --- | --- |
| `--tier smoke\|core\|full` | Which regression tier to run. Default `core`. |
| `--missions ID,ID` | Run exactly these mission IDs, ignoring the tier. |
| `--retest` | Marks the run as a retest. Only a failure on a retest counts against the three-strike budget. |
| `--fresh-server` | Kill anything on the target port first. |
| `--no-inherited` | Skip the inherited Vitest/Python/e2e suites in the `full` tier. |
| `--reuse-shared` | Test whatever is already serving port 5173 instead of QA's own server. |

### Server isolation

QA starts its own dev server on **port 5199**. The machine is shared with a
development agent that runs its own Vite server and its own Playwright suite;
reusing that server would make provenance unprovable and killing it would
destroy work in progress. Because QA starts the server it tests, the build under
test is provably the current working tree.

`--reuse-shared` targets 5173 instead, and every report says which mode was used.

**`--tier full` runs the inherited `e2e/` suite, which writes screenshots into
`verification/`.** Do not run it while the development agent is running its own
Playwright suite — both write the same files.

## Layout

```
TEST_PLAN.md      scope, architecture, approved decisions
TEST_REGISTRY.md  generated mission index — do not edit by hand
registry.json     THE source of truth for missions
config.json       ports, transports, loop-safety settings
missions/         executable specs, one file per system
support/nexus.ts  shared fixture: evidence capture, board<->screen mapping
regression/       generated tier definitions
reports/          RUN-XXXX.md and RUN-XXXX.json — never overwritten, never deleted
screenshots/      failure evidence per run
logs/             events.jsonl, outbox.jsonl, dev-server logs
state/            attempts.json (three-strike ledger), last-run.json
scripts/          runner, reporting, events, transports, relay
```

After editing `registry.json`, run `node testing/scripts/generate-docs.mjs` to
regenerate `TEST_REGISTRY.md` and the tier files.

## Mission IDs

Permanent. A mission is never renumbered, and a retired mission keeps its ID
rather than freeing it for reuse, so run history stays comparable across
commits. A mission listed in the registry that produces no result is reported
**BLOCKED**, never omitted — absence of a result is not evidence of correctness.

## Communication

Events (`TEST_RUNNING`, `TEST_RUN_COMPLETE`, `BLOCKED`,
`HUMAN_REVIEW_REQUIRED`, `READY_FOR_RETEST`, `FIX_RUNNING`, `TEST_REQUEST`) are
written to `logs/events.jsonl` and handed to the transports enabled in
`config.json`. The engine never knows which are active.

Slack target: **#battleground-builder-testing** (`C0C0HM38FLN`), where the
ChatGPT Builder agent also sits. In `queue` mode messages accumulate in
`logs/outbox.jsonl`:

```bash
node testing/scripts/relay.mjs              # show what is pending
node testing/scripts/relay.mjs --mark-sent  # after posting
```

Set `SLACK_BOT_TOKEN` and switch the transport to `direct` to have the runner
post for itself with no agent in the loop.

## Loop safety

`state/attempts.json` counts consecutive failed retests per mission. Three
unsuccessful fix/retest cycles raise `HUMAN_REVIEW_REQUIRED`, and the runner
stops auto-retesting that mission until the flag is cleared there deliberately.

## Principles

- Tests are never weakened to make the application pass.
- Expected behaviour is never changed to turn a failure green.
- The application is never silently repaired during testing.
- Previous reports are never deleted or overwritten.
- `OBSERVED FAILURE` and `POSSIBLE CAUSE` stay separate; no root cause is
  claimed without evidence gathered in that run.
- Retries are disabled, so a flaky mission is recorded as a failure rather than
  quietly re-run until it passes.
