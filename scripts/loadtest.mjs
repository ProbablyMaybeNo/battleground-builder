// @ts-check
/**
 * Capacity measurement for the simulation API.
 *
 * Reports sustained throughput, latency percentiles and the status mix under a
 * fixed number of concurrent clients, so quotas can be set from measurement
 * rather than guesswork.
 *
 * Usage: node scripts/loadtest.mjs [--url http://127.0.0.1:8080]
 *          [--clients 8] [--seconds 20] [--op check] [--structures 0]
 */
import {sampleCheck, sampleDistribution, sampleInput} from '../server/sampleRequest.mjs';

/** @param {string} name @param {string} fallback */
function arg(name, fallback) {
  const index = process.argv.indexOf(`--${name}`);
  return index > 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

const url = arg('url', 'http://127.0.0.1:8080');
const clients = Number(arg('clients', '8'));
const seconds = Number(arg('seconds', '20'));
const operation = arg('op', 'check');
const structures = Number(arg('structures', '0'));
const trials = Number(arg('trials', '200'));

const body = JSON.stringify(
  operation === 'distribution' ? sampleDistribution(trials)
    : operation === 'validate-board' ? {input: sampleInput({structures})}
      : sampleCheck({structures}));

const payloadKb = (Buffer.byteLength(body) / 1024).toFixed(1);
/** @type {number[]} */
const latencies = [];
/** @type {Map<number|string, number>} */
const statuses = new Map();
let stop = false;

/** @param {number|string} key */
function record(key) {
  statuses.set(key, (statuses.get(key) ?? 0) + 1);
}

async function client() {
  while (!stop) {
    const started = performance.now();
    try {
      const response = await fetch(`${url}/api/simulation/${operation}`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body,
      });
      await response.arrayBuffer();
      latencies.push(performance.now() - started);
      record(response.status);
    } catch (error) {
      record(`network:${error instanceof Error ? error.message.slice(0, 40) : 'unknown'}`);
    }
  }
}

/** @param {number[]} sorted @param {number} p */
function percentile(sorted, p) {
  if (!sorted.length) return 0;
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
}

const before = await fetch(`${url}/readyz`).then(r => r.json()).catch(() => null);
const started = performance.now();
const workers = Array.from({length: clients}, () => client());
setTimeout(() => {
  stop = true;
}, seconds * 1000);
await Promise.all(workers);
const elapsed = (performance.now() - started) / 1000;
const after = await fetch(`${url}/readyz`).then(r => r.json()).catch(() => null);

const sorted = [...latencies].sort((a, b) => a - b);
const ok = statuses.get(200) ?? 0;
console.log(JSON.stringify({
  target: url,
  operation,
  payloadKb: Number(payloadKb),
  clients,
  elapsedSeconds: Number(elapsed.toFixed(2)),
  requests: latencies.length,
  successPerSecond: Number((ok / elapsed).toFixed(2)),
  totalPerSecond: Number((latencies.length / elapsed).toFixed(2)),
  latencyMs: {
    p50: Number(percentile(sorted, 50).toFixed(1)),
    p90: Number(percentile(sorted, 90).toFixed(1)),
    p99: Number(percentile(sorted, 99).toFixed(1)),
    max: Number((sorted.at(-1) ?? 0).toFixed(1)),
  },
  statuses: Object.fromEntries(statuses),
  serverBefore: before,
  serverAfter: after,
}, null, 2));
