import { spawn } from 'node:child_process';
import http from 'node:http';

const PAGE = (title) => `<!doctype html><html><head><title>${title}</title></head><body style="height:3000px">
<h1 id="h">${title}</h1>
<form id="form" onsubmit="event.preventDefault();console.log('submitted', document.getElementById('name').value)">
  <input id="name" name="name" value="">
  <select id="sel"><option value="a">A</option><option value="b">B</option></select>
  <button id="btn" type="button" onclick="console.log('clicked');this.textContent='clicked'">Click</button>
  <button id="dlg" type="button" onclick="setTimeout(()=>{const r=confirm('probe?');console.log('confirm', r)},50)">Dialog</button>
</form>
<script>
  console.log('page loaded ${title}');
  setInterval(()=>console.log('tick'), 400);
  document.getElementById('h').addEventListener('mouseover',()=>console.log('hovered'));
</script></body></html>`;

const server = http.createServer((req, res) => {
  if (req.url.startsWith('/api')) { res.writeHead(200, { 'content-type': 'application/json' }); res.end('{"probe":true}'); return; }
  res.writeHead(200, { 'content-type': 'text/html' });
  res.end(PAGE(req.url === '/two' ? 'Probe Two' : 'Probe One'));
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
const results = [];
const text = (res) => (res.result?.content ?? []).map((c) => (c.type === 'text' ? c.text : `[${c.type} ${c.mimeType ?? ''} ${(c.data ?? '').length}b]`)).join(' ');

async function call(name, args, timeoutMs) {
  const res = await rpc('tools/call', { name, arguments: args }, timeoutMs);
  const ok = !res.error && !res.result?.isError;
  const detail = res.error ? res.error.message : text(res);
  results.push({ name, ok, detail: detail.replace(/\s+/g, ' ').slice(0, 220) });
  return { ok, res, detail };
}

try {
  await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'kapture-exercise', version: '1.0.0' } }, 90000);
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
  const { result } = await rpc('tools/list', {});
  const byName = Object.fromEntries(result.tools.map((t) => [t.name, t]));
  for (const n of ['new_tab', 'compose', 'dialog', 'watch_console', 'network_monitor', 'screenshot']) {
    console.log(`SCHEMA ${n}: ${byName[n].description?.replace(/\s+/g, ' ').slice(0, 400)} | ${JSON.stringify(byName[n].inputSchema?.properties)}`);
  }

  await call('list_tabs', {});
  const nt = await call('new_tab', {}, 60000);
  let tabId = nt.detail.match(/"tabId"\s*:\s*"?([\w-]+)"?/)?.[1];
  for (let i = 0; !tabId && i < 20; i++) {
    await sleep(1000);
    const lt = await rpc('tools/call', { name: 'list_tabs', arguments: {} });
    tabId = text(lt).match(/"tabId"\s*:\s*"?([\w-]+)"?/)?.[1];
  }
  console.log('TAB ID:', tabId ?? '(none connected)');
  if (!tabId) throw new Error('no tab connected — cannot exercise tab tools');

  await call('tab_detail', { tabId });
  await call('navigate', { tabId, url: `${base}/one` }, 30000);
  await call('navigate', { tabId, url: `${base}/two` }, 30000);
  await call('back', { tabId }, 30000);
  await call('forward', { tabId }, 30000);
  await call('back', { tabId }, 30000);
  await sleep(800);
  await call('elements', { tabId, selector: 'input, select, button' });
  await call('dom', { tabId, selector: '#form' });
  await call('elementsFromPoint', { tabId, x: 20, y: 20 });
  await call('focus', { tabId, selector: '#name' });
  await call('blur', { tabId, selector: '#name' });
  await call('fill', { tabId, selector: '#name', value: 'hello' });
  await call('clear', { tabId, selector: '#name' });
  await call('type', { tabId, selector: '#name', text: 'abc' });
  await call('insertText', { tabId, selector: '#name', text: 'xyz' });
  await call('keypress', { tabId, selector: '#name', key: 'Enter' });
  await call('select', { tabId, selector: '#sel', value: 'b' });
  await call('hover', { tabId, selector: '#h' });
  await call('click', { tabId, selector: '#btn' });
  await call('scroll', { tabId, x: 0, y: 400 });
  await call('screenshot', { tabId, scale: 0.3 }, 30000);
  await call('console_logs', { tabId, limit: 10 });
  await call('watch_console', { tabId, timeout: 1500 }, 15000);
  await call('network_monitor', { tabId, enabled: true }, 15000);
  await call('compose', { tabId, script: `fetch('${base}/api/probe').then(r=>r.text()).then(t=>console.log('fetched',t))` }, 20000);
  await sleep(1500);
  const nr = await call('network_requests', { tabId, limit: 20 });
  const reqId = nr.detail.match(/"requestId"\s*:\s*"?([\w.-]+)"?/)?.[1];
  await call('network_body', { tabId, requestId: reqId ?? 'missing', maxBytes: 200 });
  await call('network_monitor', { tabId, enabled: false }, 15000);
  await call('click', { tabId, selector: '#dlg' });
  await sleep(600);
  await call('dialog', { tabId, accept: true }, 15000);
  await call('reload', { tabId }, 30000);
  await call('show', { tabId });
  await call('close', { tabId }, 15000);
} catch (e) {
  console.log('EXERCISE ERROR:', e.message);
} finally {
  const seen = new Set(results.map((r) => r.name));
  console.log(`\nRESULTS (${seen.size} distinct tools called):`);
  for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name.padEnd(18)} ${r.detail}`);
  child.stdin.end();
  server.close();
  setTimeout(() => { spawn('taskkill', ['/pid', String(child.pid), '/T', '/F']); process.exit(0); }, 500);
}
