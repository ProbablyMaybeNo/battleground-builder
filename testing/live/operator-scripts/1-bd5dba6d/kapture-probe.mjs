import { spawn } from 'node:child_process';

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
    let msg;
    try { msg = JSON.parse(line); } catch { console.log('[non-json stdout]', line); continue; }
    if (msg.id != null && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    else console.log('[notification]', line.slice(0, 300));
  }
});
child.stderr.on('data', (d) => process.stderr.write('[stderr] ' + d));

function rpc(method, params, timeoutMs = 30000) {
  const id = nextId++;
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  return new Promise((resolve, reject) => {
    pending.set(id, resolve);
    setTimeout(() => { if (pending.has(id)) { pending.delete(id); reject(new Error(`timeout: ${method}`)); } }, timeoutMs);
  });
}

try {
  const init = await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'kapture-probe', version: '1.0.0' } }, 90000);
  console.log('INITIALIZE:', JSON.stringify(init.result?.serverInfo ?? init.error), 'protocol', init.result?.protocolVersion);
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');

  const tools = await rpc('tools/list', {});
  const list = tools.result?.tools ?? [];
  console.log(`TOOLS (${list.length}):`);
  for (const t of list) {
    const props = Object.keys(t.inputSchema?.properties ?? {});
    const req = t.inputSchema?.required ?? [];
    console.log(`  - ${t.name}(${props.map((p) => (req.includes(p) ? p + '*' : p)).join(', ')})`);
  }

  const resources = await rpc('resources/list', {}).catch((e) => ({ error: e.message }));
  console.log('RESOURCES:', JSON.stringify(resources.result?.resources?.map((r) => r.uri) ?? resources.error));

  if (list.some((t) => t.name === 'list_tabs')) {
    const tabs = await rpc('tools/call', { name: 'list_tabs', arguments: {} });
    console.log('CALL list_tabs:', JSON.stringify(tabs.result ?? tabs.error).slice(0, 1500));
  }
} catch (e) {
  console.log('PROBE ERROR:', e.message);
} finally {
  child.stdin.end();
  setTimeout(() => { spawn('taskkill', ['/pid', String(child.pid), '/T', '/F']); process.exit(0); }, 500);
}
