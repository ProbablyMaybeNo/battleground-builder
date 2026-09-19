// M21-09 - Battle setup import and rules review. Source: BattlePanel.tsx "Saved setups & files" (select "Saved battle", Restore saved
// setup, Export -> <name>.json, Import -> input "Import battle setup" -> importFile: parseBattleSetup, record renamed "Imported battle"
// (same id replaces the saved entry), restore() -> "Saved setup restored."; errors -> role=alert); deploy view "Deployment complete. Review
// rules to start." + "Review rules" -> Rules & play; "Battle setup sequence" = BattleSetupGuide shown only when the library has no teams.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const fs = await import('node:fs'); const path = await import('node:path');
const SP = 'C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad';
const out = {};
const gv = async (loc) => (await loc.count()) === 1 && await loc.isVisible() && await loc.isEnabled();
const gBtn = async (loc) => { if (!(await gv(loc))) return 'unavailable (count ' + (await loc.count()) + ')'; await L.click(loc); await P.waitForTimeout(450); return 'pressed'; };
const gOpt = async (loc, want) => { if (!(await gv(loc))) return 'unavailable'; const opts = await loc.evaluate(e => [...e.options].map(o => ({ v: o.value, t: o.textContent }))); const o = opts.find(x => want(x)); if (!o) return 'no matching option in ' + JSON.stringify(opts.map(x => x.t)); await loc.selectOption(o.v); await P.waitForTimeout(350); return 'chosen ' + o.t; };
const openSum = async (scope, test) => { const loc = scope.locator('summary'); const k = await loc.count(); for (let i = 0; i < k; i++) { const s = loc.nth(i); const t = ((await s.textContent()) ?? '').trim(); if (test(t) && await s.isVisible()) { if (!(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(300); } return t; } } return null; };
const downloads = () => fs.readdirSync(L.directory).filter(f => /\.json$/.test(f) && !/report\.json$/.test(f));
const view = () => P.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); const nav = a?.querySelector('nav[aria-label="Battle setup views"]'); return { brand: document.querySelector('header small')?.textContent, nav: nav ? [...nav.querySelectorAll('button')].map(b => b.textContent.trim() + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')) : null, hint: a?.querySelector('div:not([hidden]) > p.hint b')?.parentElement?.textContent?.trim() ?? null, rulesVisible: !!a?.querySelector('section[aria-label="Battle start"]') && a.querySelector('section[aria-label="Battle start"]').getClientRects().length > 0, roster: [...(a?.querySelectorAll('.deployment-roster button') ?? [])].map(b => b.textContent.trim().replace(/\s+/g, ' ')), status: [...(a?.querySelectorAll('p[role="status"], p.hint[role="status"]') ?? [])].map(p => p.textContent.trim()).filter(Boolean), alert: [...(a?.querySelectorAll('[role="alert"]') ?? [])].map(p => p.textContent.trim()) }; });
const pre = await P.evaluate(() => document.querySelector('header small')?.textContent);
if (!['LIVE BATTLE', 'BOARD EDITOR', 'BATTLE SETUP'].includes(pre)) return { aborted: 'precondition', pre };

L.startMission('M21-09');

const c1 = {};
await L.step('Back to board editor; Battle panel > "Saved setups & files": choose "Designer Area Battle" and Export; Import a malformed file and read the message and the saved setups; then Import the exported file and read the restored setup', '"Import battle setup" restores an exported setup and refuses a malformed file', async () => {
  const back = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(1000); break; }
  c1.left = (await view()).brand;
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  c1.files = await openSum(bp(), t => t === 'Saved setups & files');
  c1.choose = await gOpt(bp().locator('select[aria-label="Saved battle"]'), o => o.t === 'Designer Area Battle');
  const before = new Set(downloads());
  const files = bp().locator('details').filter({ has: P.locator('summary', { hasText: /^Saved setups & files$/ }) });
  c1.export = await gBtn(files.locator('button', { hasText: /^Export$/ }));
  await P.waitForTimeout(1500);
  c1.file = downloads().find(f => !before.has(f)) ?? null;
  if (c1.file) { const j = JSON.parse(fs.readFileSync(path.join(L.directory, c1.file), 'utf8')); c1.fileInfo = { keys: Object.keys(j).slice(0, 12), board: j.board?.name + ' ' + j.board?.width + 'x' + j.board?.depth, units: (j.units ?? []).map(u => u.profileSnapshot?.name + '@' + (u.position ? u.position.x + ',' + u.position.y : 'reserve')), teams: j.teamIds?.length }; }
  const bad = SP + '/m2109-malformed-setup.json'; fs.writeFileSync(bad, '{ "schema": "nexus.battle_setup", "units": [ ');
  const inp = files.locator('input[aria-label="Import battle setup"]');
  c1.inputs = await inp.count();
  if (c1.inputs === 1) { await inp.setInputFiles(bad); await P.waitForTimeout(1200); }
  c1.afterBad = await view();
  c1.savedAfterBad = await P.evaluate(() => JSON.parse(localStorage.getItem('nexus.battle.setups.v1') || '[]').map(s => s.name + ' (' + s.units.filter(u => u.position).length + '/' + s.units.length + ')'));
  const inp2 = files.locator('input[aria-label="Import battle setup"]'); c1.inputs2 = await inp2.count();
  if (c1.file && c1.inputs2 === 1) { await inp2.setInputFiles(path.join(L.directory, c1.file)); await P.waitForTimeout(1500); }
  c1.afterImport = await view();
  c1.saved = await P.evaluate(() => JSON.parse(localStorage.getItem('nexus.battle.setups.v1') || '[]').map(s => s.name + ' (' + s.units.filter(u => u.position).length + '/' + s.units.length + ')'));
});
L.observe(`Left battle -> ${c1.left}; "Saved setups & files" ${c1.files}; ${c1.choose}; Export ${c1.export} -> ${c1.file} ${JSON.stringify(c1.fileInfo)}. Malformed import (input ${c1.inputs}): ${JSON.stringify(c1.afterBad)}; saved setups ${JSON.stringify(c1.savedAfterBad)}. Valid import (input ${c1.inputs2}): ${JSON.stringify(c1.afterImport)}; saved setups ${JSON.stringify(c1.saved)}.`);

const c2 = {};
await L.step('In the restored setup\'s Deploy view read the hint and press "Review rules"; then press "Deploy · 2/2" to go back. Then open http://localhost:5231 (a separate origin whose library has no teams), open the Battle panel and read the "Battle setup sequence" guide; press its library button', '"Review rules" and the "Battle setup sequence" navigation move between the setup steps', async () => {
  const deployBtn = bp().locator('nav[aria-label="Battle setup views"] button').first();
  if ((await gv(deployBtn)) && (await deployBtn.getAttribute('aria-pressed')) !== 'true') { await L.click(deployBtn); await P.waitForTimeout(400); }
  c2.deploy = await view();
  c2.review = await gBtn(bp().locator('button', { hasText: /^Review rules$/ }));
  c2.rules = await view();
  c2.back = await gBtn(bp().locator('nav[aria-label="Battle setup views"] button').first());
  c2.deployAgain = await view();
  const p2 = await P.context().newPage(); await p2.goto('http://localhost:5231/', { waitUntil: 'load' }); await p2.waitForTimeout(2500);
  const rail = p2.locator('button[aria-label="Toggle Battle panel"]'); if ((await rail.count()) === 1) { await rail.click(); await p2.waitForTimeout(1200); }
  c2.guide = await p2.evaluate(() => { const g = document.querySelector('section[aria-label="Battle setup sequence"]'); return g ? { text: g.innerText.replace(/\s+/g, ' ').trim(), buttons: [...g.querySelectorAll('button')].map(b => b.textContent.trim()) } : null; });
  c2.libraryCounts = await p2.evaluate(() => document.querySelector('aside[id^="workspace-panel-"]')?.innerText.replace(/\s+/g, ' ').slice(0, 160) ?? null);
  const gb = p2.locator('section[aria-label="Battle setup sequence"] button');
  if ((await gb.count()) === 1 && await gb.isVisible()) { await gb.click(); await p2.waitForTimeout(900); c2.afterGuide = await p2.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); return a ? { panel: a.getAttribute('aria-label'), text: a.innerText.replace(/\s+/g, ' ').slice(0, 160) } : null; }); }
  await p2.screenshot({ path: path.join(L.directory, 'M21-09-setup-guide.png') });
  await p2.close();
});
L.observe(`Deploy view ${JSON.stringify(c2.deploy)}. Review rules ${c2.review} -> ${JSON.stringify(c2.rules)}. Deploy nav ${c2.back} -> ${JSON.stringify(c2.deployAgain)}. Empty-library origin: guide ${JSON.stringify(c2.guide)}; Battle panel text "${c2.libraryCounts}"; after pressing the guide button ${JSON.stringify(c2.afterGuide)}; screenshot M21-09-setup-guide.png.`);

out.c1 = c1; out.c2 = c2;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
