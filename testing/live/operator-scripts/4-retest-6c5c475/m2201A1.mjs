const L = ctx.live, P = ctx.live.page, h = ctx.h;
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const lib = () => P.evaluate(async () => new Promise((resolve) => { const req = indexedDB.open('nexus.content.v1'); req.onsuccess = () => { const db = req.result; try { const g = db.transaction('content').objectStore('content').get('library'); g.onsuccess = () => { db.close(); resolve(g.result?.document ?? null); }; g.onerror = () => { db.close(); resolve(null); }; } catch (e) { db.close(); resolve(null); } }; req.onerror = () => resolve(null); }));
const out = {};
const summary = P.locator('aside[aria-label="Game library"] details > summary', { hasText: /^Test content$/ });
const add = P.locator('aside[aria-label="Game library"] button', { hasText: /^Add test content$/ });
out.pre = { summary: await h.probe(summary), add: await add.count() };
if (out.pre.summary.count !== 1 || !out.pre.summary.visible || out.pre.add !== 1) return { aborted: 'locators', out };
L.startMission('M22-01A');
await L.step('In the Game library panel, open the "Test content" disclosure', 'The disclosure opens and shows "Add test content"', async () => {
  await L.click(summary); await P.waitForTimeout(500);
});
out.addVisible = await add.isVisible(); out.addEnabled = await add.isEnabled();
L.observe(`"Test content" opened; "Add test content" visible ${out.addVisible}, enabled ${out.addEnabled}.`);
if (!out.addVisible || !out.addEnabled) return { stop: 'add not usable', out };
await L.step('Press "Add test content"', 'The library gains example stats, factions, units, equipment and teams', async () => {
  await L.click(add); await P.waitForTimeout(1800);
});
const doc = await lib();
out.profiles = doc?.profiles?.map(p => ({ name: p.name, shape: p.baseShape ?? 'circle', d: p.baseDiameter })) ?? null;
out.counts = doc ? { stats: doc.stats?.length, factions: doc.factions?.length, profiles: doc.profiles?.length, teams: doc.teams?.length, equipment: doc.equipment?.length } : null;
out.status = await P.evaluate(() => [...document.querySelectorAll('aside[id^="workspace-panel-"] [role="status"]')].map(p => p.textContent.trim()).filter(Boolean));
L.observe(`Library after Add test content: ${JSON.stringify(out.counts)}; profiles ${JSON.stringify(out.profiles)}; panel status ${JSON.stringify(out.status)}.`);
out.errors = L.active.errors;
return out;
