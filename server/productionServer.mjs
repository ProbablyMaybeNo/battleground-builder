// @ts-check
/**
 * Production HTTP server: built frontend plus the simulation API on one origin.
 *
 * Vite's dev and preview servers are explicitly not production servers, so this
 * process — not `vite preview` — is what a deployment runs.
 */
import {createReadStream} from 'node:fs';
import {readFile, stat} from 'node:fs/promises';
import {createServer} from 'node:http';
import {dirname, join, normalize, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {timingSafeEqual} from 'node:crypto';
import {loadConfig} from './config.mjs';
import {createSimulationApi} from './simulationApi.mjs';
import {killAllBridgeProcesses, runBridge} from './simulationRuntime.mjs';
import {createReadiness} from './readiness.mjs';
import {createAccountDeleteHandler} from './accountDelete.mjs';
import {createBillingHandlers} from './billing.mjs';
import {isPublicSiteRequest, publicSitePage} from './publicSiteAccess.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(here, '..');
const DIST = process.env.STATIC_ROOT ? resolve(process.env.STATIC_ROOT) : join(ROOT, 'dist');

const TYPES = new Map(Object.entries({
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
}));

/**
 * Self-hosted assets only. `style-src` keeps 'unsafe-inline' because the bundler
 * injects styles at runtime; scripts do not get the same allowance. `blob:`
 * covers bundled workers and any canvas snapshot the editor creates.
 */
const supabaseOrigin = (() => {
  try { return new URL(process.env.VITE_SUPABASE_URL ?? '').origin; } catch { return ''; }
})();
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${supabaseOrigin ? ` ${supabaseOrigin}` : ''}`,
  "worker-src 'self' blob:",
  "child-src 'self' blob:",
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ');

const config = loadConfig();
const buildInfo = await loadBuildInfo();

/** Structured, single-line logs. Request bodies are never included. */
/** @param {Record<string,unknown>} entry */
const log = entry => {
  if (config.logLevel === 'silent') return;
  process.stdout.write(`${JSON.stringify({time: new Date().toISOString(), ...entry})}\n`);
};

const api = createSimulationApi(config, {buildInfo, log});
const billing = createBillingHandlers();
const deleteAccount = createAccountDeleteHandler({deletionBlocked: billing.deletionBlocked});

async function loadBuildInfo() {
  const fallback = {
    name: 'battleground-builder',
    version: process.env.APP_VERSION ?? '0.0.0-dev',
    commit: process.env.GIT_COMMIT ?? 'unknown',
    engineHash: process.env.ENGINE_HASH ?? 'unknown',
    builtAt: process.env.BUILD_TIME ?? null,
  };
  try {
    return {...fallback, ...JSON.parse(await readFile(join(DIST, 'build-info.json'), 'utf8')), startedAt: new Date().toISOString()};
  } catch {
    return {...fallback, startedAt: new Date().toISOString()};
  }
}

/** @param {import('node:http').ServerResponse} res */
function securityHeaders(res) {
  res.setHeader('Content-Security-Policy', CSP);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=(), payment=(), usb=(), interest-cohort=()');
  if (config.hsts) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
}

/** Constant-time comparison so staging credentials cannot be probed by timing. */
/** @param {string} a @param {string} b */
function sameSecret(a, b) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

/** @param {import('node:http').IncomingMessage} req */
function authorised(req) {
  if (config.accessMode !== 'protected') return true;
  const header = req.headers.authorization ?? '';
  if (!header.startsWith('Basic ')) return false;
  const [user, ...rest] = Buffer.from(header.slice(6), 'base64').toString('utf8').split(':');
  return sameSecret(user ?? '', config.basicAuthUser) && sameSecret(rest.join(':'), config.basicAuthPassword);
}

/**
 * Resolve a URL path inside dist, refusing traversal and encoded separators.
 * @param {string} urlPath
 */
function safePath(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath.split('?')[0]);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;
  const relative = normalize(decoded).replace(/^([/\\])+/, '');
  const target = resolve(DIST, relative);
  if (target !== DIST && !target.startsWith(DIST + sep)) return null;
  return target;
}

/**
 * Prefer a precompressed sibling when the client accepts it.
 * @param {string} path @param {string} accept
 */
async function pickEncoding(path, accept) {
  if (/(^|,)\s*br\b/.test(accept)) {
    const file = await describe(`${path}.br`);
    if (file) return {file, encoding: 'br', path: `${path}.br`};
  }
  if (/(^|,)\s*gzip\b/.test(accept)) {
    const file = await describe(`${path}.gz`);
    if (file) return {file, encoding: 'gzip', path: `${path}.gz`};
  }
  const file = await describe(path);
  return file ? {file, encoding: null, path} : null;
}

/** @param {string} path */
async function describe(path) {
  try {
    const info = await stat(path);
    return info.isFile() ? info : null;
  } catch {
    return null;
  }
}

/**
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 */
async function serveStatic(req, res) {
  const urlPath = (req.url ?? '/').split('?')[0];
  const resolved = safePath(urlPath === '/' ? '/index.html' : urlPath);
  if (!resolved) {
    plain(res, 400, 'Bad request');
    return;
  }

  const extension = resolved.slice(resolved.lastIndexOf('.'));
  const known = TYPES.has(extension);
  let target = resolved;
  let type = TYPES.get(extension) ?? 'application/octet-stream';
  let immutable = urlPath.startsWith('/assets/');

  let chosen = known ? await pickEncoding(target, String(req.headers['accept-encoding'] ?? '')) : null;
  if (!chosen) {
    // Unknown deep link: the single-page app resolves the route itself. Files
    // that look like assets get a real 404 instead of an HTML body.
    if (known && extension !== '.html') {
      plain(res, 404, 'Not found');
      return;
    }
    target = join(DIST, 'index.html');
    type = 'text/html; charset=utf-8';
    immutable = false;
    chosen = await pickEncoding(target, String(req.headers['accept-encoding'] ?? ''));
    if (!chosen) {
      plain(res, 404, 'Not found');
      return;
    }
  }

  const etag = `W/"${chosen.file.size.toString(16)}-${chosen.file.mtimeMs.toString(16)}"`;
  /** @type {Record<string,string>} */
  const headers = {
    'Content-Type': type,
    'Content-Length': String(chosen.file.size),
    'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
    ETag: etag,
    Vary: 'Accept-Encoding',
  };
  if (chosen.encoding) headers['Content-Encoding'] = chosen.encoding;

  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, {ETag: etag, 'Cache-Control': headers['Cache-Control'], Vary: 'Accept-Encoding'});
    res.end();
    return;
  }
  res.writeHead(200, headers);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  const stream = createReadStream(chosen.path);
  stream.on('error', () => res.destroy());
  res.on('close', () => stream.destroy());
  stream.pipe(res);
}

/** @param {import('node:http').ServerResponse} res @param {number} status @param {string} message */
/** @param {import('node:http').ServerResponse} res */
function unauthorised(res) {
  if (res.writableEnded) return;
  res.writeHead(401, {'WWW-Authenticate': 'Basic realm="Battleground Builder", charset="UTF-8"', 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store'});
  res.end('Authentication required.');
}

/** @param {import('node:http').ServerResponse} res @param {number} status @param {string} message */
function plain(res, status, message) {
  if (res.writableEnded) return;
  res.writeHead(status, {'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store'});
  res.end(message);
}

/** @param {import('node:http').ServerResponse} res @param {number} status @param {unknown} body @param {Record<string,string>} [headers] */
function json(res, status, body, headers) {
  if (res.writableEnded) return;
  res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers});
  res.end(JSON.stringify(body));
}

/**
 * Readiness shares the simulation gate, so a probe counts against the same
 * concurrency limit as real work and concurrent probes collapse into one.
 */
const readiness = createReadiness({
  gate: api.gate,
  probe: () => runBridge({operation: 'validate-board', body: {}, timeoutMs: Math.min(config.timeoutMs, 10_000)}),
  isEnabled: () => config.simulationEnabled,
});

let shuttingDown = false;

const server = createServer(async (req, res) => {
  const path = (req.url ?? '/').split('?')[0];
  try {
    securityHeaders(res);

    if (path === '/healthz') {
      json(res, shuttingDown ? 503 : 200, {status: shuttingDown ? 'shutting-down' : 'ok', uptimeSeconds: Math.round(process.uptime())});
      return;
    }
    // /readyz starts Python, so it is not a free endpoint and sits behind the
    // access gate. Platform health checks should point at /healthz.
    if (path === '/readyz' && !authorised(req)) {
      unauthorised(res);
      return;
    }
    if (path === '/readyz') {
      const state = await readiness.check({shuttingDown});
      json(res, state.ok ? 200 : 503, {status: state.ok ? 'ready' : 'not-ready', detail: state.detail, probed: state.probed, ...api.stats()});
      return;
    }

    // Stripe cannot send our browser-facing Basic Auth credentials. This one
    // endpoint is public but accepts only signed Stripe events.
    if (path === '/api/billing/webhook') {
      await billing.webhook(req,res);
      return;
    }

    // Serve a small, isolated public marketing site on the apex/www domains.
    // Its HTML and /landing assets do not expose the editor's JavaScript bundle.
    if (isPublicSiteRequest(req.headers.host, path, req.method)) {
      const page = publicSitePage(path);
      if (page) {
        const originalUrl = req.url;
        req.url = `/landing/${page}`;
        try { await serveStatic(req, res); }
        finally { req.url = originalUrl; }
      } else {
        await serveStatic(req, res);
      }
      return;
    }

    if (!authorised(req)) {
      unauthorised(res);
      return;
    }

    if (path === '/api/account/delete') {
      await deleteAccount(req, res);
      return;
    }

    if (path === '/api/billing/checkout') { await billing.checkout(req,res); return; }
    if (path === '/api/billing/portal') { await billing.portal(req,res); return; }

    if (api.handle(req, res)) return;

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      plain(res, 405, 'Method not allowed');
      return;
    }
    await serveStatic(req, res);
  } catch (error) {
    // Never surface an internal message or stack to the client.
    log({event: 'error', path, message: error instanceof Error ? error.message : 'unknown'});
    if (!res.headersSent) json(res, 500, {error: 'The server could not complete that request.'});
    else res.destroy();
  }
});

server.headersTimeout = 20_000;
server.requestTimeout = Math.max(30_000, config.timeoutMs + 15_000);
server.keepAliveTimeout = 65_000;

server.listen(config.port, config.host, () => {
  log({event: 'listening', port: config.port, host: config.host, accessMode: config.accessMode, concurrency: config.concurrency, queueLimit: config.queueLimit, simulationEnabled: config.simulationEnabled, staticRoot: DIST, ...buildInfo});
  if (config.accessWarning) log({event: 'access-warning', message: config.accessWarning});
  if (buildInfo.commit === 'unknown') log({event: 'build-warning', message: 'This build carries no commit identity. Pass GIT_COMMIT (or build on a platform that sets RENDER_GIT_COMMIT) so support can identify the release.'});
});

/** Stop taking work, let in-flight requests finish, then exit. */
/** @param {string} signal */
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  log({event: 'shutdown', signal});
  api.beginShutdown();
  server.close(() => {
    killAllBridgeProcesses();
    process.exit(0);
  });
  const force = setTimeout(() => {
    killAllBridgeProcesses();
    process.exit(0);
  }, config.shutdownGraceMs);
  force.unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', reason => log({event: 'unhandled-rejection', message: reason instanceof Error ? reason.message : String(reason)}));
