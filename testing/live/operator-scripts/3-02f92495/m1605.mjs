// M16-05 - Hazards, environment and terrain links. Reference battle Summed roll-over (whole team, Cyan first):
// Hazard strip 7-8 x 6-8 (enter, damage 1, +1/inch); link "Terminal unlocks door" (hack on demo-terminal, success
// required -> demo-door {locked:false, open:true}). Relay shelter 11-15 x 11-15, Shelter door on its north wall at
// x 13-15. Test fixture (recorded setup): the exported portable battle plus one authored link "QA terminal closes
// door" (interact on demo-terminal -> demo-door {open:false, locked:true}), added to package, rules.phase2 and
// runtime configuration. Source: scenarioTerrain executeTerrainLinks ("Terrain <trigger> links evaluated.",
// "<link>: state on <target>.", refusal "Linked terrain would invalidate a unit position. Move units clear of
// supports or closing doors first."), applyScenarioHazards, TerrainEnvironmentControls.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const fs = await import('node:fs'); const path = await import('node:path');
const SP = 'C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad';
const FIX = SP + '/m1605-fixture.json';
const out = {};
const downloads = () => fs.readdirSync(L.directory).filter(f => /\.json$/.test(f) && !/report\.json$/.test(f));
const saved = async () => { await press(cc().locator('button', { hasText: /^Save$/ })); return P.evaluate(() => { const r = JSON.parse(localStorage.getItem('nexus.battle.runtime.v1') || 'null'); return r ? { door: r.setup?.spatial?.states?.['demo-door'] ?? null, terminal: r.setup?.spatial?.states?.['demo-terminal'] ?? null, units: r.setup.units.map(u => u.profileSnapshot.name + '@' + (u.position ? u.position.x + ',' + u.position.y : 'none') + ' hp' + u.stats.health) } : null; }); };
const terrainAct = async (unitRe, terrainId, button) => { await selectActive(unitRe); await openSummaryIn(cc(), 'Terrain and objective'); await cc().locator('select[aria-label="Terrain"]').selectOption(terrainId); await P.waitForTimeout(200); const st = await press(cc().locator('button', { hasText: new RegExp('^' + button + '( \\d+ AP)?$') })); const s = await bstate(); return { press: st, latest: s.latest?.summary, details: s.latest?.details, msgs: await msgs(), unit: s.unitHint }; };
const envSnap = async () => { for (const t of ['Hazard zones / \\d+', 'Terrain links / \\d+']) { const s = P.locator('section[aria-label="Terrain and environment"] summary').filter({ hasText: new RegExp('^' + t + '$') }); if ((await s.count()) === 1 && await s.isVisible() && !(await s.evaluate(e => e.parentElement.open))) { await L.click(s); await P.waitForTimeout(250); } } return P.evaluate(() => { const s = document.querySelector('section[aria-label="Terrain and environment"]'); return s ? { summaries: [...s.querySelectorAll('summary')].map(x => x.textContent), lines: [...s.querySelectorAll('p.hint')].map(p => p.textContent) } : null; }); };
const pre = await bstate();
if (!['LIVE BATTLE', 'BATTLE SETUP', 'BOARD EDITOR'].includes(pre.brand)) return { aborted: 'precondition', pre: pre.brand };

L.startMission('M16-05');

let r = await L.step('Recorded setup: load the Summed roll-over reference battle; "Export portable battle"; add one authored terrain link to the exported package (and its rules and runtime copies): "QA terminal closes door", interact on the Relay terminal -> Shelter door {open:false, locked:true}; import the edited file with "Import battle"', 'The edited reference battle imports with two terrain links', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(500);
  out.load = await loadRef('Summed roll-over');
  const before = new Set(downloads());
  await openSummaryIn(cc(), 'Battle files and examples'); await openSummaryIn(cc(), 'Portable saves and recovery');
  out.export = await press(cc().locator('button', { hasText: /^Export portable battle$/ })); await P.waitForTimeout(2500);
  out.files = downloads().filter(f => !before.has(f));
  if (out.files.length !== 1) return;
  const b = JSON.parse(fs.readFileSync(path.join(L.directory, out.files[0]), 'utf8'));
  const link = { id: 'qa-close-link', name: 'QA terminal closes door', sourceId: 'demo-terminal', trigger: 'interact', targetId: 'demo-door', requiresSuccess: false, uses: null, cost: 0, effects: [{ type: 'state', targetId: 'demo-door', patch: { open: false, locked: true } }] };
  out.copies = [];
  for (const [label, cfg] of [['package', b.package], ['rules.phase2', b.rules?.phase2], ['runtime.phase2.configuration', b.runtime?.phase2?.configuration], ['runtime.rules.phase2', b.runtime?.rules?.phase2]]) if (cfg?.terrainLinks) { cfg.terrainLinks.push(structuredClone(link)); out.copies.push(label); }
  fs.writeFileSync(FIX, JSON.stringify(b));
  out.pkg = { hazards: b.package.hazards, links: b.package.terrainLinks.map(l => ({ name: l.name, trigger: l.trigger, cost: l.cost, uses: l.uses })), environment: b.package.environment };
  const btn = cc().locator('button', { hasText: /^Import battle$/ });
  if ((await btn.count()) === 1 && await btn.isVisible()) { const [fc] = await Promise.all([P.waitForEvent('filechooser', { timeout: 8000 }), L.click(btn)]); await fc.setFiles(FIX); await P.waitForTimeout(2000); }
  const s = await bstate(); out.imported = { brand: s.brand, live: s.liveStatus, mode: s.scores?.[1], msgs: await msgs() };
});
L.observe(`Load ${JSON.stringify(out.load)}. Export ${out.export}: ${JSON.stringify(out.files)}. Link added to ${JSON.stringify(out.copies)}. Package ${JSON.stringify(out.pkg)}. Imported ${JSON.stringify(out.imported)}.`);
if (!/Battle restored/.test(JSON.stringify(out.imported?.msgs))) return { stop: 'fixture import failed', out };

const c2 = {};
r = await L.step('Open the Terrain and environment lists ("Hazard zones", "Terrain links") and compare them with the imported package', 'The environment summary and both lists match the package', async () => { c2.env = await envSnap(); });
L.observe(`Terrain and environment: ${JSON.stringify(c2.env)}. Package: ${JSON.stringify(out.pkg)}.`);

const c1 = {};
r = await L.step('Scout #1 (Cyan, 5 / 7, HP 3) moves to 7.5 / 7, onto the Hazard strip', 'Entering the Hazard strip applies 1 damage, logged with hazard details', async () => {
  await selectActive('^Scout #1 '); c1.before = (await bstate()).unitHint;
  c1.move = await moveTo(7.5, 7);
  c1.p2 = await P.evaluate(() => { const sc = document.querySelector('section[aria-label="Scenario, terrain and objectives"]'); const d = [...(sc?.querySelectorAll('details') ?? [])].find(x => /Phase 2 event log/.test(x.querySelector('summary')?.textContent ?? '')); return d ? d.textContent.replace(/\s+/g, ' ').slice(-400) : null; });
});
L.observe(`Before "${c1.before}". Move ${JSON.stringify(c1.move)}. Phase 2 log tail: ${JSON.stringify(c1.p2)}.`);

const c3 = {};
r = await L.step('Scout #1 (beside the Relay terminal) Hacks the terminal with combat Rolls "6, 6"; clear the Rolls field; Save and read the door state', 'The successful hack applies "Terminal unlocks door" and opens the Shelter door', async () => {
  await selectActive('^Scout #1 '); await openSummaryIn(cc(), 'Manual dice entry');
  await setValue(cc().locator('input[aria-label="Rolls"]'), '6, 6');
  c3.hack = await terrainAct('^Scout #1 ', 'demo-terminal', 'Hack');
  await setValue(cc().locator('input[aria-label="Rolls"]'), '');
  c3.saved = await saved();
});
L.observe(`Hack ${JSON.stringify(c3.hack)}. Saved states ${JSON.stringify(c3.saved)}.`);

r = await L.step('Scout #1 moves into the open doorway (14 / 11.5); Scout #2 enters from reserve (Attempt automatic reserve entry) and moves to 5 / 7 beside the terminal; Scout #2 Interacts with the Relay terminal (triggering "QA terminal closes door")', 'Closing the door on Scout #1 is refused with the invalidating-link message and nothing changes', async () => {
  await selectActive('^Scout #1 '); c3.doorway = await moveTo(14, 11.5);
  c3.reserve = await press(P.locator('section[aria-label="Reserve reinforcements"] button', { hasText: /^Attempt automatic reserve entry$/ }));
  await selectActive('^Scout #2 '); c3.move2 = await moveTo(5, 7);
  c3.interact = await terrainAct('^Scout #2 ', 'demo-terminal', 'Interact');
  c3.savedAfter = await saved();
});
L.observe(`Doorway move ${JSON.stringify(c3.doorway)}. Reserve ${c3.reserve}; Scout #2 move ${JSON.stringify(c3.move2)}. Interact ${JSON.stringify(c3.interact)}. Saved ${JSON.stringify(c3.savedAfter)}.`);

r = await L.step('Control: Scout #1 steps out of the doorway to 14 / 9.5; Scout #2 Interacts with the Relay terminal again; Save and read the door state', 'With nobody in the doorway the authored link applies and closes the door', async () => {
  await selectActive('^Scout #1 '); c3.out = await moveTo(14, 9.5);
  c3.interact2 = await terrainAct('^Scout #2 ', 'demo-terminal', 'Interact');
  c3.savedFinal = await saved();
});
L.observe(`Step out ${JSON.stringify(c3.out)}. Interact ${JSON.stringify(c3.interact2)}. Saved ${JSON.stringify(c3.savedFinal)}.`);

out.c1 = c1; out.c2 = c2; out.c3 = c3;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
