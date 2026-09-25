// @ts-check
/**
 * Regression tests for the readiness bypass.
 *
 * The defect: `/readyz` started Python outside the admission controls, so
 * concurrent probes each spawned an interpreter — eight were observed with
 * SIMULATION_CONCURRENCY=1, while simulations were disabled, from an
 * unauthenticated caller.
 */
import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {Gate} from './admission.mjs';
import {createReadiness, NOT_READY_TTL_MS, READY_TTL_MS} from './readiness.mjs';

/** A probe that records how many run at once and how many ran in total. */
function countingProbe({status = 400, delayMs = 20} = {}) {
  const state = {active: 0, peak: 0, total: 0};
  return {
    state,
    probe: async () => {
      state.active += 1;
      state.total += 1;
      state.peak = Math.max(state.peak, state.active);
      await new Promise(resolve => setTimeout(resolve, delayMs));
      state.active -= 1;
      return {status};
    },
  };
}

function clock(start = 0) {
  const value = {t: start};
  /** @param {number} ms */
  const advance = ms => {
    value.t += ms;
  };
  return {now: () => value.t, advance};
}

describe('readiness is bounded', () => {
  it('collapses concurrent probes into a single interpreter run', async () => {
    const {state, probe} = countingProbe();
    const readiness = createReadiness({gate: new Gate({concurrency: 1, queueLimit: 10, queueTimeoutMs: 1000}), probe, isEnabled: () => true});

    const results = await Promise.all(Array.from({length: 8}, () => readiness.check()));

    assert.equal(state.total, 1, `8 concurrent probes started ${state.total} Python processes; expected 1`);
    assert.equal(state.peak, 1);
    assert.ok(results.every(r => r.ok));
  });

  it('never exceeds the configured concurrency even across separate waves', async () => {
    const {state, probe} = countingProbe({delayMs: 10});
    const time = clock();
    const readiness = createReadiness({gate: new Gate({concurrency: 1, queueLimit: 10, queueTimeoutMs: 1000}), probe, isEnabled: () => true, now: time.now});

    for (let wave = 0; wave < 4; wave += 1) {
      await Promise.all(Array.from({length: 6}, () => readiness.check()));
      time.advance(READY_TTL_MS + 1);
    }

    assert.equal(state.peak, 1, `peak concurrent probes was ${state.peak}`);
    assert.equal(state.total, 4, 'one probe per cache window');
  });

  it('does not start Python at all when simulations are switched off', async () => {
    const {state, probe} = countingProbe();
    const readiness = createReadiness({gate: new Gate({concurrency: 4, queueLimit: 10, queueTimeoutMs: 1000}), probe, isEnabled: () => false});

    const results = await Promise.all(Array.from({length: 5}, () => readiness.check()));

    assert.equal(state.total, 0, 'a disabled service must not spawn an interpreter');
    assert.ok(results.every(r => r.ok && !r.probed));
    assert.match(results[0].detail, /switched off/);
  });

  it('takes a slot from the same gate as real work', async () => {
    const gate = new Gate({concurrency: 1, queueLimit: 10, queueTimeoutMs: 5000});
    const {state, probe} = countingProbe({delayMs: 30});
    const readiness = createReadiness({gate, probe, isEnabled: () => true});

    const held = await gate.acquire(); // Simulate a real request occupying the only slot.
    const pending = readiness.check();
    await new Promise(resolve => setTimeout(resolve, 10));
    assert.equal(state.total, 0, 'the probe must wait for a slot rather than bypassing the gate');
    held();

    const result = await pending;
    assert.ok(result.ok);
  });

  it('reports a saturated gate as alive without queueing behind it', async () => {
    const gate = new Gate({concurrency: 1, queueLimit: 10, queueTimeoutMs: 5000});
    const {state, probe} = countingProbe();
    const readiness = createReadiness({gate, probe, isEnabled: () => true, slotWaitMs: 20});

    const held = await gate.acquire();
    const result = await readiness.check();
    held();

    assert.equal(result.ok, true, 'a busy service is still a ready service');
    assert.equal(result.probed, false);
    assert.match(result.detail, /busy/);
    assert.equal(state.total, 0);
  });

  it('caches a healthy answer and rechecks after the window', async () => {
    const {state, probe} = countingProbe();
    const time = clock();
    const readiness = createReadiness({gate: new Gate({concurrency: 2, queueLimit: 10, queueTimeoutMs: 1000}), probe, isEnabled: () => true, now: time.now});

    await readiness.check();
    time.advance(READY_TTL_MS - 1);
    await readiness.check();
    assert.equal(state.total, 1, 'a fresh result must be reused');

    time.advance(2);
    await readiness.check();
    assert.equal(state.total, 2, 'a stale result must be rechecked');
  });

  it('rechecks a failure sooner than a success', async () => {
    const {state, probe} = countingProbe({status: 503});
    const time = clock();
    const readiness = createReadiness({gate: new Gate({concurrency: 2, queueLimit: 10, queueTimeoutMs: 1000}), probe, isEnabled: () => true, now: time.now});

    const first = await readiness.check();
    assert.equal(first.ok, false);
    assert.match(first.detail, /503/);

    time.advance(NOT_READY_TTL_MS + 1);
    await readiness.check();
    assert.equal(state.total, 2);
    assert.ok(NOT_READY_TTL_MS < READY_TTL_MS);
  });

  it('reports not ready while shutting down, without probing', async () => {
    const {state, probe} = countingProbe();
    const readiness = createReadiness({gate: new Gate({concurrency: 2, queueLimit: 10, queueTimeoutMs: 1000}), probe, isEnabled: () => true});

    const result = await readiness.check({shuttingDown: true});

    assert.equal(result.ok, false);
    assert.match(result.detail, /shutting down/);
    assert.equal(state.total, 0);
  });

  it('releases its slot even when the probe throws', async () => {
    const gate = new Gate({concurrency: 1, queueLimit: 10, queueTimeoutMs: 1000});
    const readiness = createReadiness({gate, probe: async () => {
      throw new Error('interpreter exploded');
    }, isEnabled: () => true});

    const result = await readiness.check();

    assert.equal(result.ok, false);
    assert.match(result.detail, /interpreter exploded/);
    assert.equal(gate.active, 0, 'a failed probe must not leak its slot');
  });
});
