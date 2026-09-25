// @ts-check
/**
 * Bounded readiness checking.
 *
 * A readiness probe starts a Python process, so it is simulation work and must
 * obey the same limits as simulation requests. Before this was extracted it did
 * not: concurrent probes each spawned an interpreter, so `/readyz` could run
 * more Python processes than `SIMULATION_CONCURRENCY` allows, while simulations
 * were switched off, from unauthenticated callers.
 *
 * Three rules hold here:
 *   1. At most one probe is ever in flight — concurrent callers share it.
 *   2. A probe takes a slot from the same gate as real work, so it cannot
 *      exceed the configured concurrency.
 *   3. It never probes at all when simulation work is switched off, or when the
 *      gate is already saturated — in both cases the answer is knowable without
 *      starting anything.
 */

export const READY_TTL_MS = 10_000;
/** Failures are rechecked sooner: recovery should be noticed quickly. */
export const NOT_READY_TTL_MS = 3_000;
/** A probe waits only briefly for a slot; a busy service is still a live one. */
export const PROBE_SLOT_WAIT_MS = 2_000;

/** @typedef {{ok:boolean, detail:string, probed:boolean}} ReadyState */

/**
 * @param {{
 *   gate: {acquire: (signal?:AbortSignal) => Promise<() => void>},
 *   probe: () => Promise<{status:number}>,
 *   isEnabled: () => boolean,
 *   now?: () => number,
 *   slotWaitMs?: number,
 * }} options
 */
export function createReadiness({gate, probe, isEnabled, now = Date.now, slotWaitMs = PROBE_SLOT_WAIT_MS}) {
  /** @type {{at:number, state:ReadyState}|null} */
  let cached = null;
  /** @type {Promise<ReadyState>|null} */
  let inFlight = null;
  let probeCount = 0;

  /** @param {ReadyState} state */
  function remember(state) {
    cached = {at: now(), state};
    return state;
  }

  function fresh() {
    if (!cached) return null;
    const ttl = cached.state.ok ? READY_TTL_MS : NOT_READY_TTL_MS;
    return now() - cached.at < ttl ? cached.state : null;
  }

  async function runProbe() {
    // Switched off is a configured state, not a fault, and needs no interpreter.
    if (!isEnabled()) return remember({ok: true, detail: 'simulations are switched off; runtime not probed', probed: false});

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), slotWaitMs);
    /** @type {(() => void)|null} */
    let release = null;
    try {
      release = await gate.acquire(controller.signal);
    } catch {
      // No slot free: every slot is running real work, so the runtime is alive.
      return remember({ok: true, detail: 'runtime busy with simulation work; not probed', probed: false});
    } finally {
      clearTimeout(timer);
    }

    try {
      probeCount += 1;
      const result = await probe();
      // 400 is the healthy answer: the interpreter ran and rejected an empty
      // body. 503 means the runtime itself could not be started.
      const ok = result.status === 400 || result.status === 200;
      return remember({ok, detail: ok ? 'python runtime responded' : `python runtime status ${result.status}`, probed: true});
    } catch (error) {
      return remember({ok: false, detail: `probe failed: ${error instanceof Error ? error.message : 'unknown'}`, probed: true});
    } finally {
      release?.();
    }
  }

  return {
    /**
     * @param {{shuttingDown?:boolean}} [options]
     * @returns {Promise<ReadyState>}
     */
    async check({shuttingDown = false} = {}) {
      if (shuttingDown) return {ok: false, detail: 'shutting down', probed: false};
      const current = fresh();
      if (current) return current;
      if (inFlight) return inFlight;
      inFlight = runProbe().finally(() => {
        inFlight = null;
      });
      return inFlight;
    },
    /** Probes actually started. Used by tests to prove the bound holds. */
    probeCount: () => probeCount,
    reset() {
      cached = null;
      inFlight = null;
    },
  };
}
