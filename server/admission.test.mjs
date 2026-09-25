// @ts-check
import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {Gate, RateLimiter} from './admission.mjs';

describe('Gate', () => {
  it('admits up to the concurrency limit without queueing', async () => {
    const gate = new Gate({concurrency: 2, queueLimit: 4, queueTimeoutMs: 1000});
    const a = await gate.acquire();
    const b = await gate.acquire();
    assert.equal(gate.active, 2);
    assert.equal(gate.queued, 0);
    a();
    b();
    assert.equal(gate.active, 0);
  });

  it('queues beyond the limit and releases in order', async () => {
    const gate = new Gate({concurrency: 1, queueLimit: 4, queueTimeoutMs: 1000});
    const first = await gate.acquire();
    /** @type {string[]} */
    const order = [];
    const second = gate.acquire().then(release => {
      order.push('second');
      return release;
    });
    const third = gate.acquire().then(release => {
      order.push('third');
      return release;
    });
    assert.equal(gate.queued, 2);
    first();
    (await second)();
    (await third)();
    assert.deepEqual(order, ['second', 'third']);
  });

  it('rejects with BUSY once the queue is full rather than growing', async () => {
    const gate = new Gate({concurrency: 1, queueLimit: 1, queueTimeoutMs: 1000});
    const held = await gate.acquire();
    const queued = gate.acquire();
    await assert.rejects(gate.acquire(), error => /** @type {any} */ (error).code === 'BUSY');
    held();
    (await queued)();
  });

  it('times out a waiter instead of holding a connection open forever', async () => {
    const gate = new Gate({concurrency: 1, queueLimit: 4, queueTimeoutMs: 30});
    const held = await gate.acquire();
    await assert.rejects(gate.acquire(), error => /** @type {any} */ (error).code === 'BUSY');
    assert.equal(gate.queued, 0, 'timed-out waiter must leave the queue');
    held();
  });

  it('drops a waiter whose client disconnected', async () => {
    const gate = new Gate({concurrency: 1, queueLimit: 4, queueTimeoutMs: 5000});
    const held = await gate.acquire();
    const controller = new AbortController();
    const pending = gate.acquire(controller.signal);
    assert.equal(gate.queued, 1);
    controller.abort();
    await assert.rejects(pending, error => /** @type {any} */ (error).code === 'ABORTED');
    assert.equal(gate.queued, 0);
    held();
  });

  it('refuses immediately when the signal is already aborted', async () => {
    const gate = new Gate({concurrency: 4, queueLimit: 4, queueTimeoutMs: 1000});
    await assert.rejects(gate.acquire(AbortSignal.abort()), error => /** @type {any} */ (error).code === 'ABORTED');
    assert.equal(gate.active, 0, 'an aborted request must not consume a slot');
  });

  it('never exceeds the concurrency limit under a burst', async () => {
    const gate = new Gate({concurrency: 3, queueLimit: 100, queueTimeoutMs: 5000});
    let peak = 0;
    await Promise.all(Array.from({length: 40}, async () => {
      const release = await gate.acquire();
      peak = Math.max(peak, gate.active);
      await new Promise(resolve => setTimeout(resolve, 5));
      release();
    }));
    assert.equal(peak, 3);
    assert.equal(gate.active, 0);
  });

  it('releases only once even if called twice', async () => {
    const gate = new Gate({concurrency: 1, queueLimit: 1, queueTimeoutMs: 1000});
    const release = await gate.acquire();
    release();
    release();
    assert.equal(gate.active, 0);
  });

  it('fails queued waiters on drain so shutdown cannot hang', async () => {
    const gate = new Gate({concurrency: 1, queueLimit: 4, queueTimeoutMs: 60_000});
    const held = await gate.acquire();
    const pending = gate.acquire();
    gate.drain();
    await assert.rejects(pending, error => /** @type {any} */ (error).code === 'BUSY');
    held();
  });
});

describe('RateLimiter', () => {
  it('allows up to max then refuses within the window', () => {
    const limiter = new RateLimiter({max: 3, windowMs: 1000});
    const results = [1, 2, 3, 4].map(() => limiter.take('a', 0).allowed);
    assert.deepEqual(results, [true, true, true, false]);
  });

  it('starts a fresh window after it expires', () => {
    const limiter = new RateLimiter({max: 1, windowMs: 1000});
    assert.equal(limiter.take('a', 0).allowed, true);
    assert.equal(limiter.take('a', 500).allowed, false);
    assert.equal(limiter.take('a', 1001).allowed, true);
  });

  it('keeps clients independent', () => {
    const limiter = new RateLimiter({max: 1, windowMs: 1000});
    assert.equal(limiter.take('a', 0).allowed, true);
    assert.equal(limiter.take('b', 0).allowed, true);
  });

  it('reports a usable Retry-After', () => {
    const limiter = new RateLimiter({max: 1, windowMs: 5000});
    limiter.take('a', 0);
    assert.equal(limiter.take('a', 0).retryAfterSeconds, 5);
  });

  it('is disabled by a max of zero', () => {
    const limiter = new RateLimiter({max: 0, windowMs: 1000});
    for (let i = 0; i < 100; i += 1) assert.equal(limiter.take('a', 0).allowed, true);
  });

  it('bounds memory when many distinct clients appear', () => {
    const limiter = new RateLimiter({max: 5, windowMs: 60_000, maxClients: 10});
    for (let i = 0; i < 500; i += 1) limiter.take(`client-${i}`, 0);
    assert.ok(limiter.clients.size <= 10, `expected <=10 tracked clients, got ${limiter.clients.size}`);
  });

  it('sweeps expired entries', () => {
    const limiter = new RateLimiter({max: 5, windowMs: 100});
    limiter.take('a', 0);
    limiter.sweep(1000);
    assert.equal(limiter.clients.size, 0);
  });
});
