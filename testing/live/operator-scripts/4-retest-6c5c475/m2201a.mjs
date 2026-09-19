const L = ctx.live, P = ctx.live.page, h = ctx.h;
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const lib = () => P.evaluate(async () => new Promise((resolve) => { const req = indexedDB.open('nexus.content.v1'); req.onsuccess = () => { const db = req.result; try { const g = db.transaction('content').objectStore('content').get('library'); g.onsuccess = () => { db.close(); resolve(g.result?.document ?? null); }; g.onerror = () => { db.close(); resolve(null); }; } catch (e) { db.close(); resolve(null); } }; req.onerror = () => resolve(null); }));
const out = {};
L.startMission('M22-01');
await L.step('Open the production app at http://127.0.0.1:5231 in the fresh test profile', 'The editor loads with the sample board', async () => {
  await P.goto('http://127.0.0.1:5231/'); await P.waitForTimeout(2500);
  out.shell = await P.evaluate(() => ({ title: document.title, brand: document.querySelector('header small')?.textContent, ua: navigator.userAgent, board: document.querySelector('header')?.innerText.replace(/\s+/g, ' ').slice(0, 160), keys: Object.keys(localStorage) }));
});
L.observe(`Loaded "${out.shell.title}", brand "${out.shell.brand}". Header: "${out.shell.board}". localStorage keys at start: ${JSON.stringify(out.shell.keys)}. User agent: ${out.shell.ua}.`);
await L.step('Open the Library panel and press "Add test content"', 'The library gains example stats, factions, units, equipment and teams', async () => {
  await h.ensurePanel('Library panel'); await P.waitForTimeout(700);
  await L.click(P.locator('button', { hasText: /^Add test content$/ })); await P.waitForTimeout(1800);
});
const doc = await lib();
out.profiles = doc?.profiles?.map(p => ({ name: p.name, shape: p.baseShape ?? 'circle', d: p.baseDiameter })) ?? null;
out.counts = doc ? { stats: doc.stats?.length, profiles: doc.profiles?.length, teams: doc.teams?.length, equipment: doc.equipment?.length } : null;
out.status = await P.evaluate(() => [...document.querySelectorAll('aside[id^="workspace-panel-"] [role="status"]')].map(p => p.textContent.trim()).filter(Boolean));
L.observe(`Library after Add test content: ${JSON.stringify(out.counts)}; profiles ${JSON.stringify(out.profiles)}; panel status ${JSON.stringify(out.status)}.`);
out.errors = L.active.errors;
return out;
