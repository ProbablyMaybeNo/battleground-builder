import { spawn } from 'node:child_process';
import http from 'node:http';

const PAGE = `<!doctype html><html><head><title>Probe Retest</title></head><body>
<input id="name" value="">
<button id="btn" type="button" onclick="this.textContent='clicked:'+document.getElementById('name').value">Click</button>
<button id="fetch" type="button" onclick="fetch('/api/probe').then(r=>r.text()).then(t=>console.log('fetched', t))">Fetch</button>
<button id="dlg" type="button" onclick="console.log('confirm returned', confirm('kapture probe?'))">Dialog</button>
</body></html>`;

const server = http.createServer((req, res) => {
  if (req.url.startsWith('/api')) { res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"probe":true,"pad":"' + 'x'.repeat(64) + '"}'); return; }
  res.writeHead(200, { 'content-type': 'text/html' });
  res.end(PAGE);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const child = spawn('cmd', ['/c', 'npx', '-y', 'kapture-mcp@latest', 'bridge'], { stdio: ['pipe', 'pipe', 'pipe'] });
const pending = new Map();
let buf = '';
let nextId = 1;
child.stdout.on('data', (chunk) => {
  buf += chunk.toString();
  let nl;
  while ((nl = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, nl).trim();
    buf = buf.slice(nl + 1);
    if (!line) continue;
    try { const msg = JSON.parse(line); if (msg.id != null && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); } } catch {}
  }
});
child.stderr.on('data', (d) => process.stderr.write('[stderr] ' + d));

function rpc(method, params, timeoutMs = 30000) {
  const id = nextId++;
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  return new Promise((resolve) => {
    pending.set(id, resolve);
    setTimeout(() => { if (pending.has(id)) { pending.delete(id); resolve({ error: { message: `timeout after ${timeoutMs}ms` } }); } }, timeoutMs);
  });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const text = (res) => (res.result?.content ?? []).map((c) => (c.type === 'text' ? c.text : `[${c.type}]`)).join(' ');
const strip = (s) => s.replace(/"(url|title|domSize|fullPageDimensions|viewportDimensions|scrollPosition|pageVisibility)"\s*:\s*(\{[^}]*\}|"[^"]*"|[\w.]+),?\s*/g, '');

async function call(name, args, timeoutMs, show = 1500) {
  const res = await rpc('tools/call', { name, arguments: args }, timeoutMs);
  const detail = res.error ? `RPC ERROR ${res.error.message}` : text(res);
  let body; try { body = JSON.parse(detail); } catch {}
  const ok = !res.error && !res.result?.isError && body?.success !== false && !body?.error;
  console.log(`\n${ok ? 'PASS' : 'FAIL'}  ${name} ${JSON.stringify(args).slice(0, 160)}\n  ${strip(detail).replace(/\s+/g, ' ').slice(0, show)}`);
  return { ok, detail, body };
}

let tabId;
try {
  await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'kapture-retest', version: '1.0.0' } }, 90000);
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');

  const nt = await call('new_tab', { browser: 'chrome' }, 60000, 200);
  tabId = nt.body?.tabId;
  if (!tabId) throw new Error('no tab connected');
  await call('navigate', { tabId, url: `${base}/` }, 30000, 200);

  await call('compose', { tabId, script: 'fill?selector=%23name&value=tom%20%26%20jerry\nclick?selector=%23btn\nwait?t=300' }, 30000);
  await call('dom', { tabId, selector: '#btn' }, 15000, 600);

  await call('network_monitor', { tabId, enabled: true }, 15000, 200);
  await call('click', { tabId, selector: '#fetch' }, 15000, 200);
  await sleep(1500);
  const nr = await call('network_requests', { tabId, limit: 20 }, 15000, 1200);
  const reqs = nr.body?.requests ?? [];
  const probe = reqs.find((r) => String(r.url).includes('/api/probe')) ?? reqs[0];
  await call('network_body', { tabId, requestId: String(probe?.requestId ?? probe?.id ?? 'missing'), maxBytes: 1024 }, 15000, 800);
  await call('network_monitor', { tabId, enabled: false }, 15000, 200);

  await call('click', { tabId, selector: '#dlg' }, 15000, 600);
  await call('dialog', { tabId, accept: true }, 15000, 600);
  await call('console_logs', { tabId, limit: 5 }, 15000, 800);
} catch (e) {
  console.log('RETEST ERROR:', e.message);
} finally {
  if (tabId) {
    await rpc('tools/call', { name: 'dialog', arguments: { tabId, accept: false } }, 5000);
    await call('close', { tabId }, 15000, 200);
  }
  child.stdin.end();
  server.close();
  setTimeout(() => { spawn('taskkill', ['/pid', String(child.pid), '/T', '/F']); process.exit(0); }, 500);
}
