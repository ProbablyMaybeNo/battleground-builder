# Measured capacity

All figures below were **measured**, not estimated, unless a row says
"estimate". Reproduce any of them with `scripts/loadtest.mjs`.

Measurements were taken on the development workstation (Windows 11, Docker
Desktop). **They establish the shape of the cost, not the numbers a rented
instance will produce.** Re-measure on the purchased tier before setting quotas.

## The shape of the cost

Each accepted API request starts a **fresh Python process**. Measured on this
machine:

| Component | Time |
| --- | --- |
| Bare interpreter start (`python3 -c pass`) | 54–69 ms |
| Interpreter start + import the bridge and engine | 74–80 ms |
| The dice resolution itself | ~1 ms |

**About 70% of the server's CPU per request is interpreter startup, not
simulation.** That single fact drives everything below, and it is the strongest
argument for follow-up F2 (a persistent worker pool).

## Measured throughput

Operation `check`, 0.6 KB payload, all requests successful.

| Environment | Concurrency | Clients | Throughput | p50 | p90 | p99 |
| --- | --- | --- | --- | --- | --- | --- |
| Host, Windows, Python 3.13 | 4 | 8 | **37.7 req/s** | 208 ms | 235 ms | 271 ms |
| Container, `--cpus 0.5`, `--memory 512m` | 2 | 4 | **15.6 req/s** | 224 ms | 306 ms | 313 ms |
| Container, unrestricted CPU, rate limit off | 2 | 8 | **68.1 req/s** | 117 ms | — | 132 ms |

Docker Desktop's `--cpus` is not a hard guarantee, so treat the constrained row
as indicative rather than exact.

### The rate limit binds before the CPU does

Measured on the release image with defaults: a single client is cut off at
**exactly 1,200 successful requests per minute**, after which every further
request is a 429. Raw capacity at the same concurrency is ~68 req/s (~4,080/min).

So the default gives one client roughly **30% of the service's capacity**. This
is a fairness policy, not only abuse protection, and it is worth being precise
about: an earlier draft of this document claimed the limit sat above anything one
browser could drive. Measurement disproved that, and the comments in
`server/config.mjs` and `.env.example` were corrected to match.

A large simulation batch **will** hit this limit. Because the client honours
`Retry-After`, the batch slows down rather than failing — behaviour that did not
exist before this release. If you would rather one user could saturate the
service, raise `RATE_LIMIT_MAX`.

## Behaviour under overload

80 concurrent clients against the 0.5-CPU container for 20 s:

| Outcome | Count |
| --- | --- |
| 200 OK | 70 |
| 429 rate limited | 66,653 |
| 503 queue full | 214 |
| Errors, crashes, timeouts | **0** |

* Rejections were served at **3,344 req/s with a p50 of 13 ms** — refusing work
  is roughly 20× cheaper than doing it, which is what keeps the service standing.
* Peak concurrent Python processes: **2**. Never exceeded the configured limit.
* Peak queue depth: 64, exactly the configured bound.
* `/readyz` stayed healthy throughout, and the service recovered immediately.

The service degrades by refusing work, not by falling over. That is the
intended behaviour and it is verified by `server/simulationApi.test.mjs`.

## The load pattern that actually matters

This is the most important line in this document.

**Every automated battle step in a simulation run makes its own API request.**
`runWorker.ts` → `advanceSimulationRun` → `resolveBattleCheck` → HTTP POST. A
batch may have up to 100 seeds and up to 4 browser workers.

So a single user running one large batch can generate **thousands of requests**.
A 100-seed batch where each battle takes 50 steps is 5,000 requests:

| Environment | Time for one 5,000-request batch |
| --- | --- |
| Host (37.7 req/s) | ~2.2 minutes |
| 0.5-CPU container (15.6 req/s) | ~5.3 minutes |
| With a persistent worker pool (estimate, F2) | under 1 minute |

One enthusiastic user can therefore saturate a small instance for minutes.
Consequences already handled:

* The **concurrency gate** bounds real work regardless of request rate.
* The **client backs off** on 429/503 and honours `Retry-After`, so a busy
  service slows a batch down instead of failing it. Before this change a single
  429 failed the run outright.
* The **rate limit default is 1,200/min**, which one browser running a large
  batch *will* reach. It caps a single client at roughly 30% of the service's
  capacity, so one user cannot monopolise it. The batch slows; it does not fail.

## Recommended starting configuration

For a small free beta on a 0.5–1 CPU / 512 MB instance:

| Setting | Value | Why |
| --- | --- | --- |
| `SIMULATION_CONCURRENCY` | `2` | Keeps a core for the event loop; measured peak respected |
| `SIMULATION_QUEUE_LIMIT` | `64` | Absorbs a burst; beyond it, fast 503 |
| `SIMULATION_QUEUE_TIMEOUT_MS` | `10000` | Client retries rather than holding a socket |
| `SIMULATION_TIMEOUT_MS` | `15000` | Unchanged from the original bridge |
| `RATE_LIMIT_MAX` | `1200` per 60 s | ~30% of capacity per client — a fairness share; a big batch will be throttled and will back off |

**Concurrent users this supports is not a number I can give you honestly.** It
depends entirely on how many run simulation batches rather than just editing
boards. Editing, saving and exporting cost the server nothing beyond static
files. A rough guide from the measurements:

* Board editing only: hundreds of concurrent users; the limit is bandwidth.
* Occasional checks: tens of concurrent users comfortably.
* Several users running large batches at once: the queue will be busy on one
  small instance. **Measure this on the real tier before widening access.**

## First load

| Asset | Raw | Brotli |
| --- | --- | --- |
| Main bundle | 888 KB | 250 KB |
| Three.js | 743 KB | 151 KB |
| React | 190 KB | 60 KB |
| CSS | 96 KB | 19 KB |
| Worker | 298 KB | — |

Precompressed at build time and served with `Cache-Control: immutable`, so a
repeat visit re-downloads nothing. Roughly **500 KB compressed** on a cold load.

Removing the five unused fonts from `public/` took about 5.2 MB out of every
deployment (see `LICENSING.md`).

⚠ **Not measured:** first-load time on a real connection and a modest laptop
GPU. Do this on staging, on the supported devices, before publishing a
performance claim.

## Reproducing these measurements

```bash
# Throughput
node scripts/loadtest.mjs --url http://127.0.0.1:8080 --clients 8 --seconds 20 --op check

# Overload behaviour
node scripts/loadtest.mjs --url http://127.0.0.1:8080 --clients 80 --seconds 20 --op check

# Larger payloads
node scripts/loadtest.mjs --url http://127.0.0.1:8080 --op validate-board --structures 200
```

The script reports throughput, latency percentiles, the status mix, and the
server's own gate statistics before and after the run.
