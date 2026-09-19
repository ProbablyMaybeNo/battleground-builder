// Read-only environment probe: a synthetic blob download that does not use app code.
const L = ctx.live, P = L.page;
if (L.active) return { aborted: 'mission active' };
const fs = await import('node:fs');
const before = new Set(fs.readdirSync(L.directory));
const name = 'qa-download-probe-' + Date.now() + '.json';
await P.evaluate((n) => { const url = URL.createObjectURL(new Blob(['{"probe":true}'], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = n; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); }, name);
let alive = true;
try { await P.waitForTimeout(4000); await P.evaluate(() => 1); } catch (e) { alive = String(e).slice(0, 120); }
const saved = fs.readdirSync(L.directory).filter(f => !before.has(f));
return { alive, pages: L.context.pages().length, saved };
