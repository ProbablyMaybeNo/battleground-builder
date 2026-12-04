// @ts-check
/**
 * Bounded execution of simulation/bridge.py.
 *
 * This is the only place a Python process is started. The Vite plugin and the
 * production server both call `runBridge`, so development and production share
 * one implementation and one set of limits.
 */
import {spawn} from 'node:child_process';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
export const BRIDGE_PATH = resolve(here, '..', 'simulation', 'bridge.py');

/** Matches the limit enforced by bridge.py's own stdin read. */
export const MAX_PAYLOAD_BYTES = 6_000_000;
export const MAX_OUTPUT_BYTES = 6_000_000;
export const DEFAULT_TIMEOUT_MS = 15_000;

export const OPERATIONS = /** @type {const} */ (['check', 'validate-board', 'experiment', 'distribution']);

/** @typedef {{status:number, body:unknown}} BridgeResponse */

/** Live children, so shutdown never leaves an orphaned interpreter behind. */
const running = new Set();

/**
 * Resolve the interpreter. NEXUS_PYTHON stays the documented override so existing
 * local setups keep working; containers set it to the image's absolute path.
 * Windows keeps the py launcher (`py -3.13`). Every other platform uses `python3`.
 * The Vitest bridge tests (src/testing/bridgeRequest.ts) import this function so
 * they cannot drift onto a Windows-only launcher.
 * @param {NodeJS.ProcessEnv} [env]
 */
export function pythonCommand(env = process.env) {
  if (env.NEXUS_PYTHON) return {command: env.NEXUS_PYTHON, args: /** @type {string[]} */ ([])};
  return process.platform === 'win32' ? {command: 'py', args: ['-3.13']} : {command: 'python3', args: /** @type {string[]} */ ([])};
}

/**
 * Run one bridge operation. Never rejects: every failure maps to a status the
 * client already understands, and the child is always terminated.
 * @param {{operation:string, body:unknown, timeoutMs?:number, signal?:AbortSignal, env?:NodeJS.ProcessEnv}} request
 * @returns {Promise<BridgeResponse>}
 */
export function runBridge({operation, body, timeoutMs = DEFAULT_TIMEOUT_MS, signal, env = process.env}) {
  return new Promise(settle => {
    if (!OPERATIONS.includes(/** @type {never} */ (operation))) {
      settle({status: 404, body: {error: 'Unknown simulation operation.'}});
      return;
    }
    if (signal?.aborted) {
      settle({status: 499, body: {error: 'Client closed the request.'}});
      return;
    }
    const {command, args} = pythonCommand(env);
    let child;
    try {
      child = spawn(command, [...args, BRIDGE_PATH], {stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true});
    } catch {
      settle({status: 503, body: {error: 'Python simulation runtime unavailable. Install Python 3.13 or set NEXUS_PYTHON.'}});
      return;
    }
    running.add(child);

    let output = '';
    let done = false;
    /** @param {number} status @param {unknown} value */
    const finish = (status, value) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      running.delete(child);
      kill(child);
      settle({status, body: value});
    };
    const onAbort = () => finish(499, {error: 'Client closed the request.'});
    const timer = setTimeout(() => finish(504, {error: 'The check timed out.'}), timeoutMs);
    signal?.addEventListener('abort', onAbort, {once: true});

    child.stdout.on('data', chunk => {
      output += chunk;
      if (output.length > MAX_OUTPUT_BYTES) finish(500, {error: 'Simulation output exceeded the limit.'});
    });
    // stderr is drained but never forwarded: it can echo board data into logs.
    child.stderr.on('data', () => {});
    child.stdin.on('error', () => {});
    child.on('error', () => finish(503, {error: 'Python simulation runtime unavailable. Install Python 3.13 or set NEXUS_PYTHON.'}));
    child.on('close', code => {
      if (done) return;
      let result;
      try {
        result = JSON.parse(output);
      } catch {
        finish(500, {error: code ? 'The simulation runtime stopped unexpectedly.' : 'Invalid simulation response.'});
        return;
      }
      finish(result.ok ? 200 : 400, result.ok ? result.data : {error: result.error});
    });

    try {
      child.stdin.end(JSON.stringify({operation, body}));
    } catch {
      finish(500, {error: 'The simulation runtime stopped unexpectedly.'});
    }
  });
}

/**
 * SIGTERM first; SIGKILL if the interpreter ignores it.
 * @param {import('node:child_process').ChildProcess} child
 */
function kill(child) {
  if (child.exitCode !== null || child.signalCode) return;
  child.kill('SIGTERM');
  const hard = setTimeout(() => {
    if (child.exitCode === null && !child.signalCode) child.kill('SIGKILL');
  }, 2000);
  hard.unref?.();
  child.once('close', () => clearTimeout(hard));
}

/** Terminate every live child. Used by graceful shutdown. */
export function killAllBridgeProcesses() {
  for (const child of running) kill(child);
  running.clear();
}

export function activeBridgeProcesses() {
  return running.size;
}
