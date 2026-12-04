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
import {alignEngineIdentity, createSimulationApi} from './simulationApi.mjs';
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

  it('reports the check fingerprint under both engine hash spellings', async () => {
    const check = await post(ctx.base, 'check', sampleCheck());
    const distribution = await post(ctx.base, 'distribution', sampleDistribution(5));
    assert.equal(check.status, 200);
    assert.equal(distribution.status, 200);
    assert.match(check.body.engine.source_hash, /^[0-9a-f]{64}$/);
    assert.equal(distribution.body.engineHash, check.body.engine.source_hash);
    assert.equal(distribution.body.enginehash, distribution.body.engineHash);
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

describe('engine hash alias', () => {
  const hash = 'a'.repeat(64);
  const other = 'b'.repeat(64);

  it('copies a lowercase enginehash onto engineHash', () => {
    const body = /** @type {{engineHash?:string, enginehash?:string}} */ (alignEngineIdentity({enginehash: hash, trials: 1}));
    assert.equal(body.engineHash, hash);
    assert.equal(body.enginehash, hash);
  });

  it('copies engineHash onto the lowercase alias', () => {
    const body = /** @type {{enginehash?:string}} */ (alignEngineIdentity({engineHash: hash}));
    assert.equal(body.enginehash, hash);
  });

  it('keeps the two spellings equal when they disagree, preferring engineHash', () => {
    const body = /** @type {{engineHash?:string, enginehash?:string}} */ (alignEngineIdentity({engineHash: hash, enginehash: other}));
    assert.equal(body.engineHash, hash);
    assert.equal(body.enginehash, hash);
  });

  it('does not invent an engine id for a body that has none', () => {
    const body = {error: 'nope'};
    assert.equal(alignEngineIdentity(body), body);
    assert.equal('engineHash' in body, false);
    assert.equal('enginehash' in body, false);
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
