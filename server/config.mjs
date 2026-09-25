// @ts-check
/**
 * Runtime configuration. Every value has a safe default so the server starts
 * with no environment set; `.env.example` documents the same names.
 */
import {cpus} from 'node:os';

/** @param {NodeJS.ProcessEnv} env @param {string} name @param {number} fallback @param {number} min @param {number} max */
function integer(env, name, fallback, min, max) {
  const raw = env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value) || !Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${name} must be an integer between ${min} and ${max} (received ${JSON.stringify(raw)}).`);
  }
  return value;
}

/** @param {NodeJS.ProcessEnv} env @param {string} name @param {boolean} fallback */
function boolean(env, name, fallback) {
  const raw = env[name];
  if (raw === undefined || raw === '') return fallback;
  if (['1', 'true', 'yes', 'on'].includes(raw.toLowerCase())) return true;
  if (['0', 'false', 'no', 'off'].includes(raw.toLowerCase())) return false;
  throw new Error(`${name} must be a boolean value (received ${JSON.stringify(raw)}).`);
}

/** @param {NodeJS.ProcessEnv} [env] */
export function loadConfig(env = process.env) {
  const cpuCount = Math.max(1, cpus().length);
  return {
    port: integer(env, 'PORT', 8080, 1, 65535),
    host: env.HOST || '0.0.0.0',

    // Each admitted request starts one Python process, so this is the real
    // capacity control. Default leaves a core for the Node event loop.
    concurrency: integer(env, 'SIMULATION_CONCURRENCY', Math.max(1, Math.min(4, cpuCount - 1)), 1, 64),
    queueLimit: integer(env, 'SIMULATION_QUEUE_LIMIT', 64, 0, 10_000),
    queueTimeoutMs: integer(env, 'SIMULATION_QUEUE_TIMEOUT_MS', 10_000, 100, 120_000),
    timeoutMs: integer(env, 'SIMULATION_TIMEOUT_MS', 15_000, 1_000, 120_000),
    maxPayloadBytes: integer(env, 'SIMULATION_MAX_PAYLOAD_BYTES', 6_000_000, 1_000, 32_000_000),

    // Emergency switch: turns off the expensive endpoint without taking the
    // editor offline. The app keeps working for everything that is local.
    simulationEnabled: boolean(env, 'SIMULATION_ENABLED', true),

    // A fairness share, not just abuse protection. Measured: the service does
    // ~68 req/s at concurrency 2, so 1200/min gives one client roughly 30% of
    // capacity. A heavy simulation batch WILL be throttled by this; that is
    // intended, and the client backs off on 429 rather than failing the run.
    rateLimitMax: integer(env, 'RATE_LIMIT_MAX', 1_200, 0, 1_000_000),
    rateLimitWindowMs: integer(env, 'RATE_LIMIT_WINDOW_MS', 60_000, 1_000, 3_600_000),
    trustProxy: boolean(env, 'TRUST_PROXY', true),

    // Only set once the deployment is genuinely HTTPS-only; a wrong value here
    // can make a plain-HTTP staging host unreachable in browsers.
    hsts: boolean(env, 'ENABLE_HSTS', false),
    // Staging gate. Empty means open; set both to require Basic auth.
    basicAuthUser: env.BASIC_AUTH_USER || '',
    basicAuthPassword: env.BASIC_AUTH_PASSWORD || '',

    logLevel: env.LOG_LEVEL || 'info',
    shutdownGraceMs: integer(env, 'SHUTDOWN_GRACE_MS', 15_000, 0, 120_000),
  };
}

/** @typedef {ReturnType<typeof loadConfig>} ServerConfig */
