if (L.active) return { aborted: 'active' };
const tab = await L.context.newPage();
await tab.goto('http://localhost:5231/'); await tab.waitForTimeout(2500);
const info = await tab.evaluate(async () => ({
  url: location.href, rail: [...document.querySelectorAll('.rail button')].map(b => `${b.getAttribute('aria-label')}=${b.getAttribute('aria-expanded')}`),
  overlays: [...document.querySelectorAll('.first-run-card, dialog[open], [role="dialog"]')].map(e => e.className + ':' + (e.textContent || '').trim().slice(0, 120)),
  board: (() => { try { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return b ? { s: b.structures.length, m: b.markers.length } : null; } catch { return 'err'; } })(),
  keys: Object.keys(localStorage),
  dbs: (await indexedDB.databases()).map(d => d.name),
}));
const btn = tab.getByRole('button', { name: 'Toggle Mechanics panel', exact: true });
let empty = null;
if (await btn.count()) { await btn.click(); await tab.waitForTimeout(1200); empty = await tab.evaluate(() => ({ empty: document.querySelector('section[aria-label="Mechanics library"] .empty-state')?.textContent ?? null, entries: document.querySelectorAll('.mechanic-library-toggle').length })); }
await tab.close();
return { info, empty, mainUrl: P.url(), pages: L.context.pages().length };
