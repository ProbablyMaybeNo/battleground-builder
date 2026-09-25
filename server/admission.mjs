// @ts-check
/**
 * Admission control for the simulation API.
 *
 * Every accepted request starts a Python process, so the server — not the
 * browser — decides how many may run. The editor's own worker setting is a
 * convenience; it is not a control on a public endpoint.
 */

/**
 * Bounded concurrency with a bounded, time-limited waiting queue.
 * Rejects rather than growing without limit, so overload stays a fast 503.
 */
export class Gate {
  /** @param {{concurrency:number, queueLimit:number, queueTimeoutMs:number}} options */
  constructor({concurrency, queueLimit, queueTimeoutMs}) {
    this.concurrency = Math.max(1, concurrency);
    this.queueLimit = Math.max(0, queueLimit);
    this.queueTimeoutMs = queueTimeoutMs;
    this.active = 0;
    /** @type {{resolve:(release:()=>void)=>void, reject:(error:Error)=>void, timer:NodeJS.Timeout, signal?:AbortSignal, onAbort:()=>void}[]} */
    this.waiting = [];
    this.peakActive = 0;
    this.peakQueued = 0;
    this.rejected = 0;
    this.admitted = 0;
  }

  get queued() {
    return this.waiting.length;
  }

  /**
   * Resolves with a release function once a slot is free.
   * @param {AbortSignal} [signal]
   * @returns {Promise<() => void>}
   */
  acquire(signal) {
    if (signal?.aborted) return Promise.reject(abortError());
    if (this.active < this.concurrency) return Promise.resolve(this.#take());
    if (this.waiting.length >= this.queueLimit) {
      this.rejected += 1;
      return Promise.reject(busyError());
    }
    return new Promise((resolve, reject) => {
      /** @type {any} */
      const entry = {resolve, reject};
      entry.timer = setTimeout(() => {
        this.#drop(entry);
        this.rejected += 1;
        reject(busyError());
      }, this.queueTimeoutMs);
      entry.onAbort = () => {
        clearTimeout(entry.timer);
        this.#drop(entry);
        reject(abortError());
      };
      entry.signal = signal;
      signal?.addEventListener('abort', entry.onAbort, {once: true});
      this.waiting.push(entry);
      this.peakQueued = Math.max(this.peakQueued, this.waiting.length);
    });
  }

  #take() {
    this.active += 1;
    this.admitted += 1;
    this.peakActive = Math.max(this.peakActive, this.active);
    let released = false;
    return () => {
      if (released) return;
      released = true;
      this.active -= 1;
      this.#pump();
    };
  }

  #pump() {
    while (this.active < this.concurrency && this.waiting.length) {
      const entry = this.waiting.shift();
      if (!entry) return;
      clearTimeout(entry.timer);
      entry.signal?.removeEventListener('abort', entry.onAbort);
      entry.resolve(this.#take());
    }
  }

  /** @param {any} entry */
  #drop(entry) {
    const index = this.waiting.indexOf(entry);
    if (index >= 0) this.waiting.splice(index, 1);
  }

  /** Fail every waiter so shutdown does not hang on queued work. */
  drain() {
    for (const entry of this.waiting.splice(0)) {
      clearTimeout(entry.timer);
      entry.signal?.removeEventListener('abort', entry.onAbort);
      entry.reject(busyError());
    }
  }

  stats() {
    return {active: this.active, queued: this.waiting.length, peakActive: this.peakActive, peakQueued: this.peakQueued, admitted: this.admitted, rejected: this.rejected};
  }
}

export function busyError() {
  const error = new Error('The simulation service is busy. Wait a moment and try again.');
  /** @type {any} */ (error).code = 'BUSY';
  return error;
}

export function abortError() {
  const error = new Error('Client closed the request.');
  /** @type {any} */ (error).code = 'ABORTED';
  return error;
}

/**
 * Fixed-window request counter keyed by client. Holds at most `maxClients`
 * entries so a spray of forged addresses cannot grow memory without limit.
 */
export class RateLimiter {
  /** @param {{max:number, windowMs:number, maxClients?:number}} options */
  constructor({max, windowMs, maxClients = 10_000}) {
    this.max = max;
    this.windowMs = windowMs;
    this.maxClients = maxClients;
    /** @type {Map<string,{count:number, reset:number}>} */
    this.clients = new Map();
  }

  /**
   * @param {string} key
   * @param {number} [now]
   * @returns {{allowed:boolean, remaining:number, retryAfterSeconds:number}}
   */
  take(key, now = Date.now()) {
    if (this.max <= 0) return {allowed: true, remaining: Number.MAX_SAFE_INTEGER, retryAfterSeconds: 0};
    let entry = this.clients.get(key);
    if (!entry || entry.reset <= now) {
      entry = {count: 0, reset: now + this.windowMs};
      // Insertion order is age order, so the oldest entry is the first key.
      if (this.clients.size >= this.maxClients) {
        const oldest = this.clients.keys().next();
        if (!oldest.done) this.clients.delete(oldest.value);
      }
      this.clients.set(key, entry);
    }
    entry.count += 1;
    const retryAfterSeconds = Math.max(1, Math.ceil((entry.reset - now) / 1000));
    return {allowed: entry.count <= this.max, remaining: Math.max(0, this.max - entry.count), retryAfterSeconds};
  }

  sweep(now = Date.now()) {
    for (const [key, entry] of this.clients) if (entry.reset <= now) this.clients.delete(key);
  }
}
