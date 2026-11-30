// @ts-check
/**
 * The simulation HTTP boundary, shared by the Vite dev/preview plugin and the
 * production server. Keeping one implementation is what makes "it worked in
 * development" mean anything about the deployed service.
 */
import {Gate, RateLimiter} from './admission.mjs';
import {OPERATIONS, runBridge} from './simulationRuntime.mjs';

const API_PREFIX = '/api/';
const SIMULATION_PREFIX = '/api/simulation/';

/**
 * Distribution results have carried both `engineHash` and `enginehash`.
 * Copy whichever spelling is present onto the other so a client that reads
 * only one of them still sees the resolution fingerprint. If they disagree,
 * `engineHash` is the one that stands.
 * @param {unknown} body
 */
export function alignEngineIdentity(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return body;
  const record = /** @type {Record<string, unknown>} */ (body);
  const camel = record.engineHash;
  const lower = record.enginehash;
  const canonical = typeof camel === 'string' && camel ? camel : typeof lower === 'string' && lower ? lower : '';
  if (!canonical) return body;
  record.engineHash = canonical;
  record.enginehash = canonical;
  return record;
}

/**
 * @param {import('node:http').IncomingMessage} req
 * @param {boolean} trustProxy
 */
export function clientKey(req, trustProxy) {
  if (trustProxy) {
    const forwarded = req.headers['x-forwarded-for'];
    const first = Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0];
    if (first?.trim()) return first.trim();
  }
  return req.socket.remoteAddress ?? 'unknown';
}

/**
 * @param {import('./config.mjs').ServerConfig} config
 * @param {{buildInfo?:Record<string,unknown>, log?:(entry:Record<string,unknown>)=>void}} [options]
 */
export function createSimulationApi(config, options = {}) {
  const gate = new Gate({concurrency: config.concurrency, queueLimit: config.queueLimit, queueTimeoutMs: config.queueTimeoutMs});
  const limiter = new RateLimiter({max: config.rateLimitMax, windowMs: config.rateLimitWindowMs});
  const log = options.log ?? (() => {});
  const sweep = setInterval(() => limiter.sweep(), Math.min(config.rateLimitWindowMs, 60_000));
  sweep.unref?.();
  let closing = false;

  /** @param {import('node:http').ServerResponse} res @param {number} status @param {unknown} body @param {Record<string,string>} [headers] */
  const send = (res, status, body, headers) => {
    if (res.writableEnded) return;
    res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers});
    res.end(JSON.stringify(body));
  };

  /**
   * Handles anything under /api/. Returns false when the path is not ours, so
   * the caller can serve the app instead.
   * @param {import('node:http').IncomingMessage} req
   * @param {import('node:http').ServerResponse} res
   * @returns {boolean}
   */
  function handle(req, res) {
    const path = (req.url ?? '').split('?')[0];
    if (!path.startsWith(API_PREFIX)) return false;

    if (path === '/api/version') {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        send(res, 405, {error: 'Use GET for version requests.'}, {Allow: 'GET, HEAD'});
        return true;
      }
      send(res, 200, {...options.buildInfo, simulationEnabled: config.simulationEnabled && !closing});
      return true;
    }

    if (!path.startsWith(SIMULATION_PREFIX)) {
      // An unknown API route must never fall through to the HTML app.
      send(res, 404, {error: 'Unknown API route.'});
      return true;
    }

    void runSimulation(req, res, path);
    return true;
  }

  /**
   * @param {import('node:http').IncomingMessage} req
   * @param {import('node:http').ServerResponse} res
   * @param {string} path
   */
  async function runSimulation(req, res, path) {
    const started = Date.now();
    const operation = path.slice(SIMULATION_PREFIX.length);
    /** @param {number} status @param {string} [note] */
    const done = (status, note) => log({event: 'simulation', operation, status, ms: Date.now() - started, note, active: gate.active, queued: gate.queued});

    if (req.method !== 'POST') {
      send(res, 405, {error: 'Use POST for simulation requests.'}, {Allow: 'POST'});
      done(405);
      return;
    }
    if (closing) {
      send(res, 503, {error: 'The simulation service is restarting. Try again shortly.'}, {'Retry-After': '10'});
      done(503, 'closing');
      return;
    }
    if (!config.simulationEnabled) {
      send(res, 503, {error: 'Simulations are temporarily switched off. Editing, saving and exporting still work.'}, {'Retry-After': '300'});
      done(503, 'disabled');
      return;
    }
    if (!OPERATIONS.includes(/** @type {never} */ (operation))) {
      send(res, 404, {error: 'Unknown simulation operation.'});
      done(404);
      return;
    }

    const quota = limiter.take(clientKey(req, config.trustProxy));
    if (!quota.allowed) {
      send(res, 429, {error: 'Too many simulation requests from this connection. Wait a moment and try again.'}, {'Retry-After': String(quota.retryAfterSeconds)});
      done(429);
      return;
    }

    let body;
    try {
      body = JSON.parse(await readBody(req, config.maxPayloadBytes));
    } catch (error) {
      const code = /** @type {any} */ (error)?.code;
      if (code === 'TOO_LARGE') {
        // Close after replying: the rest of the upload is never read.
        res.once('finish', () => req.destroy());
        send(res, 413, {error: 'Board exceeds the simulation input limit.'}, {Connection: 'close'});
        done(413);
        return;
      }
      if (code === 'ABORTED') {
        done(499, 'client-closed');
        return;
      }
      send(res, 400, {error: 'Invalid request JSON.'});
      done(400);
      return;
    }

    const controller = new AbortController();
    const onClose = () => controller.abort();
    res.on('close', onClose);

    let release;
    try {
      release = await gate.acquire(controller.signal);
    } catch (error) {
      res.off('close', onClose);
      if (/** @type {any} */ (error)?.code === 'ABORTED') {
        done(499, 'client-closed');
        return;
      }
      send(res, 503, {error: 'The simulation service is busy. Wait a moment and try again.'}, {'Retry-After': '5'});
      done(503, 'busy');
      return;
    }

    try {
      const result = await runBridge({operation, body, timeoutMs: config.timeoutMs, signal: controller.signal});
      if (result.status === 499) {
        done(499, 'client-closed');
        return;
      }
      send(res, result.status, alignEngineIdentity(result.body));
      done(result.status);
    } finally {
      release();
      res.off('close', onClose);
    }
  }

  return {
    handle,
    stats: () => ({...gate.stats(), simulationEnabled: config.simulationEnabled && !closing}),
    /** Stop accepting work and release anything queued. */
    beginShutdown() {
      closing = true;
      clearInterval(sweep);
      gate.drain();
    },
    gate,
  };
}

/**
 * Reads at most `limit` bytes. Rejects with code TOO_LARGE before buffering
 * more, so an oversized upload cannot be used to exhaust memory.
 * @param {import('node:http').IncomingMessage} req
 * @param {number} limit
 * @returns {Promise<string>}
 */
export function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    /** @type {Buffer[]} */
    const chunks = [];
    let size = 0;
    let settled = false;
    /** @param {string} code */
    const fail = code => {
      if (settled) return;
      settled = true;
      const error = new Error(code);
      /** @type {any} */ (error).code = code;
      reject(error);
    };
    req.on('data', chunk => {
      if (settled) return;
      size += chunk.length;
      if (size > limit) {
        // Stop the upload but leave the socket alive: destroying it here would
        // race the 413 and the client would see a dropped connection instead.
        req.pause();
        fail('TOO_LARGE');
        return;
      }
      chunks.push(chunk);
    });
    req.on('aborted', () => fail('ABORTED'));
    req.on('error', () => fail('ABORTED'));
    req.on('end', () => {
      if (settled) return;
      settled = true;
      resolve(Buffer.concat(chunks).toString('utf8'));
    });
  });
}
