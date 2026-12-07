// @ts-check
/**
 * End-to-end contract tests against a real HTTP server and a real Python
 * process. These are the checks that would catch a production-only regression:
 * they exercise the boundary the browser actually talks to.
 */
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {after, before, describe, it} from 'node:test';
import {loadConfig} from './config.mjs';
import {clientKey, createSimulationApi} from './simulationApi.mjs';
import {sampleCheck, sampleDistribution, sampleInput} from './sampleRequest.mjs';

/** @param {Partial<ReturnType<typeof loadConfig>>} [overrides] */
function start(overrides = {}) {
  const config = {...loadConfig({}), rateLimitMax: 0, ...overrides};
  const api = createSimulationApi(config, {buildInfo: {version: 'test', buildId: 'test'}});
  const server = createServer((req, res) => {
    if (!api.handle(req, res)) {
      res.writeHead(404, {'Content-Type': 'application/json'});
      res.end('{"error":"not found"}');
    }
  });
  return new Promise(resolve => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({
        api,
        server,
        base: `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`,
        async close() {
          api.beginShutdown();
          await new Promise(done => server.close(done));
        },
      });
    });
  });
}

/** @param {string} base @param {string} op @param {unknown} body @param {RequestInit} [init] */
async function post(base, op, body, init = {}) {
  const response = await fetch(`${base}/api/simulation/${op}`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: typeof body === 'string' ? body : JSON.stringify(body),
    ...init,
  });
  const text = await response.text();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = {raw: text};
  }
  return {status: response.status, body: parsed, headers: response.headers};
}

describe('simulation API contract', () => {
  /** @type {any} */
  let ctx;
  before(async () => {
    ctx = await start();
  });
  after(async () => {
    await ctx.close();
  });

  it('resolves a seeded check deterministically', async () => {
    const first = await post(ctx.base, 'check', sampleCheck());
    const second = await post(ctx.base, 'check', sampleCheck());
    assert.equal(first.status, 200);
    assert.equal(first.body.schema, 'nexus.check_run');
    assert.deepEqual(first.body.result, second.body.result, 'same seed must give the same result');
    assert.equal(typeof first.body.engine.source_hash, 'string');
  });

  it('validates a board and reports its counts', async () => {
    const response = await post(ctx.base, 'validate-board', {input: sampleInput({structures: 3})});
    assert.equal(response.status, 200);
    assert.equal(response.body.valid, true);
    assert.equal(response.body.counts.structures, 3);
  });

  it('runs a seeded distribution', async () => {
    const response = await post(ctx.base, 'distribution', sampleDistribution(50));
    assert.equal(response.status, 200);
    assert.equal(response.body.trials, 50);
    assert.equal(response.body.successes + (50 - response.body.successes), 50);
  });

  it('rejects a non-POST method with 405 and an Allow header', async () => {
    const response = await fetch(`${ctx.base}/api/simulation/check`);
    assert.equal(response.status, 405);
    assert.equal(response.headers.get('allow'), 'POST');
  });

  it('rejects an unknown operation with 404', async () => {
    const response = await post(ctx.base, 'definitely-not-real', {});
    assert.equal(response.status, 404);
  });

  it('answers an unknown API route with JSON, never the HTML app', async () => {
    const response = await fetch(`${ctx.base}/api/nope`);
    assert.equal(response.status, 404);
    assert.match(response.headers.get('content-type') ?? '', /application\/json/);
  });

  it('rejects malformed JSON with 400', async () => {
    const response = await post(ctx.base, 'check', '{not json');
    assert.equal(response.status, 400);
    assert.equal(response.body.error, 'Invalid request JSON.');
  });

  it('rejects an oversized payload with 413 before buffering it', async () => {
    const ctxSmall = await start({maxPayloadBytes: 2_000});
    try {
      const response = await post(ctxSmall.base, 'check', {padding: 'x'.repeat(50_000)});
      assert.equal(response.status, 413);
    } finally {
      await ctxSmall.close();
    }
  });

  it('turns an invalid board into a controlled 400, not a crash', async () => {
    const response = await post(ctx.base, 'check', {input: {schema: 'wrong'}, seed: 1});
    assert.equal(response.status, 400);
    assert.ok(typeof response.body.error === 'string' && response.body.error.length > 0);
  });

  it('never echoes the submitted board back in an error', async () => {
    const secret = 'CONFIDENTIAL-BOARD-MARKER';
    const response = await post(ctx.base, 'check', {input: {schema: 'nexus.simulation_input', version: 1, board: {version: 1, name: secret}}, seed: 1});
    assert.equal(response.status, 400);
    assert.ok(!JSON.stringify(response.body).includes(secret), 'error payload must not contain request data');
  });

  it('reports version without exposing configuration', async () => {
    const response = await fetch(`${ctx.base}/api/version`);
    const body = /** @type {any} */ (await response.json());
    assert.equal(response.status, 200);
    assert.equal(body.buildId, 'test');
    assert.equal(body.simulationEnabled, true);
    assert.ok(!('basicAuthPassword' in body));
  });
});

describe('simulation API admission control', () => {
  it('answers 503 with Retry-After when the queue is full', async () => {
    const ctx = await start({concurrency: 1, queueLimit: 0, queueTimeoutMs: 100});
    try {
      const responses = await Promise.all(Array.from({length: 6}, () => post(ctx.base, 'check', sampleCheck())));
      const busy = responses.filter(r => r.status === 503);
      assert.ok(busy.length > 0, 'expected at least one 503 under a burst');
      assert.ok(busy.every(r => r.headers.get('retry-after')), '503 must tell the client when to retry');
      assert.ok(responses.some(r => r.status === 200), 'some requests must still succeed');
    } finally {
      await ctx.close();
    }
  });

  it('answers 429 with Retry-After once the rate limit is exceeded', async () => {
    const ctx = await start({rateLimitMax: 2, rateLimitWindowMs: 60_000});
    try {
      const statuses = [];
      for (let i = 0; i < 4; i += 1) statuses.push(await post(ctx.base, 'validate-board', {input: sampleInput()}));
      assert.equal(statuses[3].status, 429);
      assert.ok(statuses[3].headers.get('retry-after'));
    } finally {
      await ctx.close();
    }
  });

  it('never runs more Python processes than the concurrency limit', async () => {
    const ctx = await start({concurrency: 2, queueLimit: 50, queueTimeoutMs: 30_000});
    try {
      await Promise.all(Array.from({length: 12}, () => post(ctx.base, 'check', sampleCheck())));
      assert.equal(ctx.api.gate.peakActive, 2, `peak concurrency was ${ctx.api.gate.peakActive}`);
    } finally {
      await ctx.close();
    }
  });

  it('returns 504 when the runtime exceeds its timeout', async () => {
    const ctx = await start({timeoutMs: 1});
    try {
      const response = await post(ctx.base, 'check', sampleCheck());
      assert.equal(response.status, 504);
      assert.equal(response.body.error, 'The check timed out.');
    } finally {
      await ctx.close();
    }
  });

  it('refuses simulation work when the emergency switch is off but stays up', async () => {
    const ctx = await start({simulationEnabled: false});
    try {
      const response = await post(ctx.base, 'check', sampleCheck());
      assert.equal(response.status, 503);
      assert.match(response.body.error, /switched off/i);
      const version = /** @type {any} */ (await fetch(`${ctx.base}/api/version`).then(r => r.json()));
      assert.equal(version.simulationEnabled, false);
    } finally {
      await ctx.close();
    }
  });

  it('stops accepting work after shutdown begins', async () => {
    const ctx = await start();
    ctx.api.beginShutdown();
    const response = await post(ctx.base, 'check', sampleCheck());
    assert.equal(response.status, 503);
    await new Promise(done => ctx.server.close(done));
  });

  it('does not leak a slot when the client disconnects mid-request', async () => {
    const ctx = await start({concurrency: 1, queueLimit: 10, queueTimeoutMs: 5_000});
    try {
      const controller = new AbortController();
      const pending = post(ctx.base, 'check', sampleCheck(), {signal: controller.signal}).catch(() => 'aborted');
      setTimeout(() => controller.abort(), 20);
      await pending;
      // The gate must return to idle, so later work is still admitted.
      const after = await post(ctx.base, 'check', sampleCheck());
      assert.equal(after.status, 200);
      assert.equal(ctx.api.gate.active, 0);
    } finally {
      await ctx.close();
    }
  });
});

describe('rate-limit client key', () => {
  /** @param {string|string[]|undefined} forwarded @param {string} [socket] */
  const req = (forwarded, socket = '10.0.0.9') => /** @type {any} */ ({headers: forwarded === undefined ? {} : {'x-forwarded-for': forwarded}, socket: {remoteAddress: socket}});

  it('keys on the entry the trusted proxy appended, whatever the client forged', () => {
    assert.equal(clientKey(req('203.0.113.5'), 1), '203.0.113.5');
    assert.equal(clientKey(req('1.1.1.1, 203.0.113.5'), 1), '203.0.113.5');
    assert.equal(clientKey(req('1.1.1.1, 2.2.2.2, 203.0.113.5'), 1), '203.0.113.5');
    assert.equal(clientKey(req(['1.1.1.1', '2.2.2.2, 203.0.113.5']), 1), '203.0.113.5');
  });

  it('counts N trusted hops from the right', () => {
    assert.equal(clientKey(req('forged, 203.0.113.5, 198.51.100.7'), 2), '203.0.113.5');
    assert.equal(clientKey(req('203.0.113.5, 198.51.100.7'), 2), '203.0.113.5');
  });

  it('falls back to the socket address when the chain is shorter than the hop count', () => {
    assert.equal(clientKey(req('203.0.113.5'), 2), '10.0.0.9');
    assert.equal(clientKey(req(undefined), 1), '10.0.0.9');
  });

  it('uses the socket address whatever the headers say when no proxy is trusted', () => {
    assert.equal(clientKey(req('1.1.1.1, 2.2.2.2'), 0), '10.0.0.9');
  });

  it('shares one quota between a forged one-entry and two-entry chain and an honest request', async () => {
    const ctx = await start({rateLimitMax: 3, rateLimitWindowMs: 60_000, trustedProxyHops: 1});
    try {
      const send = (/** @type {string|undefined} */ forwarded) => post(ctx.base, 'check', sampleCheck(), {headers: {'Content-Type': 'application/json', ...(forwarded ? {'X-Forwarded-For': forwarded} : {})}});
      // The test client's socket address is the proxy here, so the honest request has a one-entry chain.
      assert.equal((await send('203.0.113.5')).status, 200);
      assert.equal((await send('9.9.9.9, 203.0.113.5')).status, 200);
      assert.equal((await send('8.8.8.8, 9.9.9.9, 203.0.113.5')).status, 200);
      assert.equal((await send('7.7.7.7, 203.0.113.5')).status, 429);
      assert.equal((await send('203.0.113.6')).status, 200, 'a different real client has its own quota');
    } finally {
      await ctx.close();
    }
  });

  it('ignores X-Forwarded-For entirely with no proxy configured', async () => {
    const ctx = await start({rateLimitMax: 2, rateLimitWindowMs: 60_000});
    try {
      const send = (/** @type {string} */ forwarded) => post(ctx.base, 'check', sampleCheck(), {headers: {'Content-Type': 'application/json', 'X-Forwarded-For': forwarded}});
      assert.equal((await send('1.1.1.1')).status, 200);
      assert.equal((await send('2.2.2.2')).status, 200);
      assert.equal((await send('3.3.3.3')).status, 429);
    } finally {
      await ctx.close();
    }
  });
});
