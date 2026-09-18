// Keeps one visible live-acceptance session (testing/live/session.mjs) open and
// accepts operator code over loopback HTTP, so each interaction can be issued
// and inspected one at a time. Usage:
//   node live-driver.mjs --worktree=<frozen checkout> --packet=<mission md> --config=<json out> [--port=5298]
import http from 'node:http';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { randomBytes } from 'node:crypto';

const opt = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.join('=')]; }));
const WORKTREE = opt.worktree;
const PACKET = opt.packet;
const PORT = Number(opt.port || 5298);
const harness = await import(pathToFileURL(`${WORKTREE}/testing/live/session.mjs`).href);

export function parsePacket(markdown) {
  const batches = [];
  let batch = null, mission = null, field = null;
  for (const raw of markdown.split(/\r?\n/)) {
    const line = raw.trimEnd();
    let m;
    if ((m = line.match(/^## (B\d{2}) — (.+)$/))) { batch = { id: m[1], name: m[2].trim(), missions: [] }; batches.push(batch); mission = null; field = null; continue; }
    if ((m = line.match(/^### (M\d{2}-\d{2}) — (.+)$/))) {
      if (!batch) throw Error(`Mission ${m[1]} is outside a batch`);
      mission = { id: m[1], name: m[2].trim(), tests: '', precondition: '', checks: [] };
      batch.missions.push(mission); field = null; continue;
    }
    if (!mission) continue;
    if ((m = line.match(/^- \*\*(Tests|Precondition|Checks|Status|Result|Related):\*\*\s*(.*)$/))) {
      field = m[1];
      if (field === 'Tests') mission.tests = m[2].trim();
      if (field === 'Precondition') mission.precondition = m[2].trim();
      continue;
    }
    if (field === 'Checks' && (m = line.match(/^\s+\d+\.\s+(.+)$/))) mission.checks.push(m[1].trim());
  }
  return { purpose: 'Full live manual acceptance from the mission packet', batches };
}

const CALIBRATION = { purpose: 'Driver calibration only — synthetic page, no application acceptance', batches: [{ id: 'CAL', name: 'Driver calibration', missions: [{
  id: 'CAL-DRV', name: 'Driver round trip', precondition: 'Synthetic HTML only',
  checks: ['Visible browser loads the synthetic page', 'Cursor travel and click change the visible output', 'Keyboard input, drag and evidence capture work'],
}] }] };

const ctx = { live: null, vars: {} };

function watch(live) {
  const hook = (page) => {
    page.on('framenavigated', (frame) => {
      if (frame !== page.mainFrame()) return;
      live.event('navigation', { url: frame.url(), mission: live.active?.id ?? null });
      if (frame.url() === 'about:blank' && live.active) live.diagnostic('navigation', 'Main frame navigated to about:blank');
    });
    page.on('crash', () => live.diagnostic('page', 'Page crashed'));
    page.on('close', () => live.event('page-closed', { mission: live.active?.id ?? null }));
  };
  live.context.pages().forEach(hook);
  live.context.on('page', hook);
}

async function open(missionPlan, { dwellMs = 900, baseURL = 'http://127.0.0.1:5231' } = {}) {
  if (ctx.live) throw Error('A live session is already open; close it first.');
  harness.validatePlan(missionPlan);
  ctx.live = await harness.startLiveSession({ baseURL, dwellMs, missionPlan });
  watch(ctx.live);
  const missions = missionPlan.batches.reduce((n, b) => n + b.missions.length, 0);
  return { directory: ctx.live.directory, provenance: ctx.live.data.provenance, batches: missionPlan.batches.length, missions };
}

ctx.parsePacket = () => parsePacket(readFileSync(PACKET, 'utf8'));
ctx.startAcceptance = (options) => open(ctx.parsePacket(), options);
ctx.startCalibration = (options) => open(CALIBRATION, options);
ctx.close = async () => {
  if (!ctx.live) return null;
  const directory = ctx.live.directory;
  await ctx.live.close();
  ctx.live = null;
  return directory;
};

const token = randomBytes(18).toString('hex');
writeFileSync(opt.config, JSON.stringify({ port: PORT, token, pid: process.pid, worktree: WORKTREE, packet: PACKET }, null, 2));

const AsyncFunction = (async () => {}).constructor;
let queue = Promise.resolve();
const safe = (value) => { try { return JSON.parse(JSON.stringify(value ?? null)); } catch { return String(value); } };

http.createServer((req, res) => {
  const send = (status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body, null, 1)); };
  if (req.method !== 'POST' || req.url !== '/run' || req.headers['x-token'] !== token) return send(403, { ok: false, error: 'forbidden' });
  let code = '';
  req.on('data', (chunk) => { code += chunk; });
  req.on('end', () => {
    queue = queue.then(async () => {
      try {
        const fn = new AsyncFunction('ctx', 'live', 'page', code);
        send(200, { ok: true, value: safe(await fn(ctx, ctx.live, ctx.live?.page)) });
      } catch (error) {
        send(200, { ok: false, error: String(error?.stack || error) });
      }
    });
  });
}).listen(PORT, '127.0.0.1', () => console.log(`live driver listening on 127.0.0.1:${PORT}`));

const shutdown = async () => { try { await ctx.close(); } finally { process.exit(0); } };
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
