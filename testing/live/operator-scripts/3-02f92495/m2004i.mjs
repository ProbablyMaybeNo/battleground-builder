// M20-04 continuation after interaction 14. Interaction 12's Capture was not pressed: the button sits in the collapsed
// "Terrain and objective" section (press() returned "hidden"). The saved battle (Red's turn, Designer Striker at 14.5, 9.5 beside the
// Objective) is loaded, the section opened, and Capture pressed for the Points-to-win-1 victory; then save/reload/load and the
// editor integrity check with the team roster read from team.units.
if (!L.active || L.active.id !== 'M20-04' || L.active.interactions.length !== 14) return { aborted: 'M20-04 not at interaction 14', n: L.active?.interactions?.length };
const out = {};
const brand = () => P.evaluate(() => document.querySelector('header small')?.textContent ?? null);
const gv = async (loc) => (await loc.count()) === 1 && await loc.isVisible() && await loc.isEnabled();
const gOpt = async (loc, want) => { if (!(await gv(loc))) return 'unavailable'; const opts = await loc.evaluate(e => [...e.options].map(o => ({ v: o.value, t: o.textContent }))); const o = opts.find(x => want(x)); if (!o) return 'no matching option in ' + JSON.stringify(opts.map(x => x.t)); await loc.selectOption(o.v); await P.waitForTimeout(300); return 'chosen ' + o.t; };

const c9 = {};
await L.step('Battle panel > Demos and saved battles > Load saved battle (Designer Battle, Red to act); Active unit Designer Striker; open "Terrain and objective" and press Capture; read the outcome', 'The battle reaches the custom victory (Points to win 1 by capturing the Objective)', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
  const sum = bp().locator('details.battle-utilities > summary', { hasText: /^Demos and saved battles$/ });
  if ((await sum.count()) === 1 && await sum.isVisible() && !(await sum.evaluate(e => e.parentElement.open))) { await L.click(sum); await P.waitForTimeout(400); }
  c9.load = await press(bp().locator('details.battle-utilities button', { hasText: /^Load saved battle$/ })); await P.waitForTimeout(1500);
  const s0 = await bstate(); c9.loaded = { brand: s0.brand, header: s0.header, live: s0.liveStatus, scores: s0.scores?.[0], unit: s0.unitHint, msgs: s0.messages };
  c9.actor = await gOpt(cc().locator('select[aria-label="Active unit"]'), o => o.t.startsWith('Designer Striker'));
  c9.section = await openSummaryIn(cc(), 'Terrain and objective');
  c9.captureState = (await bstate()).buttons?.['Capture'] ?? null;
  c9.capture = await press(cbtn('Capture'));
  c9.after = await battleSummary(); c9.latest = await latestEvent();
});
L.observe(`Load saved battle ${c9.load}: ${JSON.stringify(c9.loaded)}. Actor ${c9.actor}; "Terrain and objective" opened ${c9.section}; Capture ${c9.captureState} -> ${c9.capture}. After: ${JSON.stringify(c9.after)}; latest ${JSON.stringify(c9.latest)}.`);

const c10 = {};
await L.step('Press Save; reload the page; Demos and saved battles > Load saved battle; read the battle', 'The finished custom battle survives save and reload', async () => {
  c10.r = await saveReloadLoad();
});
L.observe(`Save/reload/load ${JSON.stringify(c10.r)}.`);

const c11 = {};
await L.step('Back to board editor; read the editor board, the Structures panel, the content library (stat, profiles, team rosters) and the saved mechanic', 'Return to the editor; the authored board and library content are intact', async () => {
  const back = P.locator('button', { hasText: /^Back to board editor$/ });
  for (let i = 0; i < await back.count(); i++) if (await back.nth(i).isVisible()) { await L.click(back.nth(i)); await P.waitForTimeout(1000); break; }
  c11.brand = await brand();
  c11.board = await P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return { name: b.name, width: b.width, depth: b.depth, structures: b.structures.map(s => s.id.slice(0, 8) + ' ' + s.name + ' ' + s.x + ',' + s.y + ' ' + s.parts.map(p => p.w + 'x' + p.d).join('+')), markers: b.markers.map(m => m.id.slice(0, 8) + ' ' + m.name + ' ' + m.type + ' ' + m.x + ',' + m.y + ' ' + m.w + 'x' + m.d) }; });
  c11.readouts = await P.evaluate(() => document.querySelector('[aria-label="Board readouts"]')?.textContent ?? null);
  c11.backup = await P.evaluate(() => !!localStorage.getItem('nexus.battle.editor-backup.v1'));
  await h.ensurePanel('Structures panel'); await P.waitForTimeout(500);
  c11.structuresPanel = await P.evaluate(() => [...document.querySelectorAll('aside[id^="workspace-panel-"] button')].map(b => b.textContent.trim()).filter(t => /^On board/.test(t)));
  const doc = await lib(); const stat = doc.stats.find(s => s.name === 'Designer Vigour');
  c11.library = { stat: stat ? stat.name + ' ' + stat.min + '–' + stat.max : null, profiles: doc.profiles.filter(p => /^Designer /.test(p.name)).map(p => p.name + ' vigour ' + (stat ? p.stats[stat.id] : '?')), teams: doc.teams.filter(t => /^Designer /.test(t.name)).map(t => t.name + ': ' + (t.units ?? []).map(r => (doc.profiles.find(p => p.id === r.profileId)?.name ?? r.profileId) + ' x' + r.quantity).join(', ')) };
  c11.mechanic = await P.evaluate(() => new Promise((resolve) => { const r = indexedDB.open('nexus.simulation.v1'); r.onsuccess = () => { const db = r.result; const q = db.transaction('mechanics').objectStore('mechanics').getAll(); q.onsuccess = () => { db.close(); const m = q.result.map(x => x.value ?? x).find(x => x.name === 'Designer check'); resolve(m ? m.name + ' ' + m.count + 'd' + m.sides + ' ' + m.mode + ' ' + m.goal + ' ' + m.target : null); }; }; }));
});
c11.intact = !!c11.board && c11.board.width === 24 && c11.board.structures.length === 2 && ['deb85020', '68abdfc3'].every(id => c11.board.structures.some(s => s.startsWith(id))) && c11.board.markers.length === 1 && c11.board.markers[0].startsWith('cca40edb');
L.observe(`Brand ${c11.brand}; editor board ${JSON.stringify(c11.board)} (authored ids and geometry present: ${c11.intact}); readouts "${c11.readouts}"; backup pending ${c11.backup}; Structures panel ${JSON.stringify(c11.structuresPanel)}. Library ${JSON.stringify(c11.library)}. Mechanic "${c11.mechanic}".`);

out.c9 = c9; out.c10 = c10; out.c11 = c11;
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null }));
return out;
