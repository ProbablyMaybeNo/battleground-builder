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

/**
 * TRUST_PROXY: how many proxy hops in front of the server to trust for
 * X-Forwarded-For. `false`/`0` (the default) = none, use the socket address;
 * `true` = 1 hop; an integer = that many hops.
 * @param {NodeJS.ProcessEnv} env
 */
function proxyHops(env) {
  const raw = env.TRUST_PROXY?.trim().toLowerCase();
  if (raw === undefined || raw === '' || raw === 'false' || raw === '0') return 0;
  if (raw === 'true') return 1;
  if (/^[1-9]\d?$/.test(raw)) return Number(raw);
  throw new Error(`TRUST_PROXY must be false, true or a hop count from 0 to 99 (received ${JSON.stringify(env.TRUST_PROXY)}).`);
}

/** The shortest staging password worth calling one. */
export const MIN_PASSWORD_LENGTH = 12;

/**
 * Who may reach the site.
 *
 * Being open must be a decision, never the result of a missing secret. So
 * `ACCESS_MODE=protected` refuses to start unless both credentials are present
 * and the password is long enough, and a half-configured gate is always an
 * error rather than silently open.
 *
 * @param {NodeJS.ProcessEnv} env
 */
function access(env) {
  const user = env.BASIC_AUTH_USER ?? '';
  const password = env.BASIC_AUTH_PASSWORD ?? '';
  const declared = (env.ACCESS_MODE ?? '').trim().toLowerCase();
  if (declared && declared !== 'protected' && declared !== 'public') {
    throw new Error(`ACCESS_MODE must be "protected" or "public" (received ${JSON.stringify(env.ACCESS_MODE)}).`);
  }

  // Partial credentials are always a misconfiguration, whatever the mode.
  if (Boolean(user) !== Boolean(password)) {
    throw new Error('BASIC_AUTH_USER and BASIC_AUTH_PASSWORD must be set together. Refusing to start with a half-configured access gate: set both, or neither with ACCESS_MODE=public.');
  }

  if (declared === 'protected') {
    if (!user || !password) {
      throw new Error('ACCESS_MODE=protected requires BASIC_AUTH_USER and BASIC_AUTH_PASSWORD. Set them in the host\'s secret store — never in the repository.');
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      throw new Error(`BASIC_AUTH_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters. Generate one with: openssl rand -base64 24`);
    }
    return {accessMode: /** @type {'protected'|'public'} */ ('protected'), basicAuthUser: user, basicAuthPassword: password, accessWarning: ''};
  }

  if (declared === 'public') {
    return {
      accessMode: /** @type {'protected'|'public'} */ ('public'),
      basicAuthUser: '',
      basicAuthPassword: '',
      accessWarning: user ? 'ACCESS_MODE=public: the configured credentials are ignored and the site is open.' : '',
    };
  }

  // Undeclared. Credentials present means protected; otherwise open, loudly.
  if (user && password) {
    if (password.length < MIN_PASSWORD_LENGTH) {
      throw new Error(`BASIC_AUTH_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters. Generate one with: openssl rand -base64 24`);
    }
    return {accessMode: /** @type {'protected'|'public'} */ ('protected'), basicAuthUser: user, basicAuthPassword: password, accessWarning: ''};
  }
  return {
    accessMode: /** @type {'protected'|'public'} */ ('public'),
    basicAuthUser: '',
    basicAuthPassword: '',
    accessWarning: 'ACCESS_MODE is not set and no credentials are configured: this server is answering every request without authentication. Set ACCESS_MODE=protected with credentials for staging, or ACCESS_MODE=public to confirm this is intended.',
  };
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
    trustedProxyHops: proxyHops(env),

    // Only set once the deployment is genuinely HTTPS-only; a wrong value here
    // can make a plain-HTTP staging host unreachable in browsers.
    hsts: boolean(env, 'ENABLE_HSTS', false),
    ...access(env),

    logLevel: env.LOG_LEVEL || 'info',
    shutdownGraceMs: integer(env, 'SHUTDOWN_GRACE_MS', 15_000, 0, 120_000),
  };
}

/** @typedef {ReturnType<typeof loadConfig>} ServerConfig */
