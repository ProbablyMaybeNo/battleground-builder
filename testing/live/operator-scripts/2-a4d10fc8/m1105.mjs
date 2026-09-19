// M11-05 - Add test content.
//
// Source: ContentPanel.tsx addExamples(): addTestLibrary appends sample stats, factions,
// equipment, profiles and teams by id (never duplicating); reference mechanics are saved
// only if missing; addTestBoard adds one example structure per MISSING structure kind and
// one example marker per MISSING marker type, committed once through editor.commit with
// "Test board examples added. Undo available."; the panel then reports "Test content
// ready: Team Alpha, Team Bravo, library entries, checks and board objects.". The button
// is disabled while battle.active (deployment begun) with "Return to board editing to add
// examples.".
// Precondition gap, handled as recorded setup: this board already holds every structure
// kind and marker type, so board examples would be a no-op. The board's only Scatter
// ("Scatter 01") and only Loot marker ("Loot QA") are deleted first, so exactly two
// examples must arrive together in one commit.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = { steps: [], preflight: {} };
const SCATTER = '8cb8621f-16e3-4b11-8204-346208024707', LOOT = 'a125ab74-606c-425d-b0c0-ad6af5438c63';

const board = () => P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return { structures: b.structures.map(s => ({ id: s.id, name: s.name, type: s.type })), markers: b.markers.map(m => ({ id: m.id, name: m.name, type: m.type })), elements: b.elements.length, raw: JSON.stringify({ s: b.structures, e: b.elements, m: b.markers }) }; });
const library = () => P.evaluate(async () => new Promise((resolve) => {
  const req = indexedDB.open('nexus.content.v1');
  req.onsuccess = () => { const db = req.result; const g = db.transaction('content').objectStore('content').get('library');
    g.onsuccess = () => { db.close(); const d = g.result.document; resolve({ raw: JSON.stringify(d), stats: d.stats.map(x => x.name), factions: (d.factions || []).map(x => x.name), equipment: (d.equipment || []).map(x => x.name), profiles: d.profiles.map(x => x.name), teams: d.teams.map(x => x.name), ids: [...d.stats, ...(d.factions || []), ...(d.equipment || []), ...d.profiles, ...d.teams].map(x => x.id) }); }; };
}));
const mechanics = () => P.evaluate(async () => new Promise(res => { const r = indexedDB.open('nexus.simulation.v1'); r.onsuccess = () => { const db = r.result; const g = db.transaction('mechanics').objectStore('mechanics').getAll(); g.onsuccess = () => { db.close(); res(g.result.map(x => x.name || x.id)); }; }; }));
const ui = () => P.evaluate(() => {
  const btn = [...document.querySelectorAll('aside[id^="workspace-panel-"] button')].find(b => (b.textContent || '').trim() === 'Add test content');
  return {
    notice: document.querySelector('.status-notice')?.textContent ?? null,
    panelStatus: [...document.querySelectorAll('aside[id^="workspace-panel-"] p.hint[role="status"]')].map(p => (p.textContent || '').trim()).filter(t => !/yet\. Use|No matches/.test(t)),
    alerts: [...document.querySelectorAll('aside[id^="workspace-panel-"] [role="alert"]')].map(p => (p.textContent || '').trim()),
    addButton: btn ? { disabled: btn.disabled } : null,
    battleHint: [...document.querySelectorAll('aside[id^="workspace-panel-"] p.hint')].map(p => (p.textContent || '').trim()).find(t => /Return to board editing/.test(t)) ?? null,
    undo: !document.querySelector('button[aria-label="Undo"]')?.disabled, redo: !document.querySelector('button[aria-label="Redo"]')?.disabled,
    setupNav: !!document.querySelector('nav[aria-label="Battle setup views"]'),
  };
});
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));
const panelBtn = (re) => P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: re });
const openTestContent = async () => {
  await h.ensurePanel('Library panel'); await P.waitForTimeout(600);
  const details = P.locator('aside[id^="workspace-panel-"] details').filter({ has: P.locator('summary', { hasText: /^Test content$/ }) });
  if (!(await details.evaluate(el => el.open))) { await L.click(details.locator('summary')); await P.waitForTimeout(300); }
};
const onBoardRow = async (panel, re) => {
  await h.ensurePanel(panel); await P.waitForTimeout(400);
  const tab = panelBtn(/^On board/).first();
  if ((await tab.count()) && (await tab.getAttribute('aria-pressed')) !== 'true') { await L.click(tab); await P.waitForTimeout(300); }
  return panelBtn(re).first();
};
const diffIds = (a, b) => b.filter(x => !a.some(y => y.id === x.id));

// ---------- pre-flight --------------------------------------------------------
const b0 = await board(), lib0 = await library(), mech0 = await mechanics();
out.start = { structures: b0.structures.length, markers: b0.markers.length, scatter: b0.structures.filter(s => s.type === 'scatter').map(s => s.name), loot: b0.markers.filter(m => m.type === 'loot').map(m => m.name), library: { stats: lib0.stats.length, factions: lib0.factions.length, equipment: lib0.equipment.length, profiles: lib0.profiles.length, teams: lib0.teams }, mechanics: mech0.length };
if (!b0.structures.some(s => s.id === SCATTER) || b0.structures.filter(s => s.type === 'scatter').length !== 1 || !b0.markers.some(m => m.id === LOOT) || b0.markers.filter(m => m.type === 'loot').length !== 1 || lib0.teams.includes('Team Alpha')) return { aborted: 'precondition differs', start: out.start };
if ((await ui()).undo) return { aborted: 'undo history is not empty' };
const probes = {};
probes.scatterRow = await h.probe(await onBoardRow('Structures panel', /^Scatter 01/));
probes.lootRow = await h.probe(await onBoardRow('Objects panel', /^Loot QA/));
await openTestContent();
probes.addTestContent = await h.probe(panelBtn(/^Add test content$/));
probes.undo = await h.probe(P.locator('button[aria-label="Undo"]'));
probes.redo = await h.probe(P.locator('button[aria-label="Redo"]'));
await h.ensurePanel('Battle panel'); await P.waitForTimeout(700);
probes.beginSetup = await h.probe(panelBtn(/^Begin setup$/));
probes.backToEditor = await h.probe(panelBtn(/^Back to board editor$/));
out.preflight.probes = probes;
if (Object.values(probes).some(v => v.count !== 1 || !v.visible) || (await board()).raw !== b0.raw) return { aborted: 'pre-flight failed', preflight: out.preflight };

// ---------- the mission ------------------------------------------------------
L.startMission('M11-05');

let r = await L.step('Setup: delete Scatter 01 and the Loot QA marker, the board\'s only scatter and only loot cache', 'The board now lacks one structure kind and one marker type', async p => {
  await L.click(await onBoardRow('Structures panel', /^Scatter 01/)); await p.waitForTimeout(400);
  await L.click(p.locator('.inspector .inspector-actions button').filter({ hasText: 'Delete' })); await p.waitForTimeout(600);
  await L.click(await onBoardRow('Objects panel', /^Loot QA/)); await p.waitForTimeout(400);
  await L.click(p.locator('.inspector .inspector-actions button').filter({ hasText: 'Delete' })); await p.waitForTimeout(600);
});
const b1 = await board();
out.setup = { scatterGone: !b1.structures.some(s => s.type === 'scatter'), lootGone: !b1.markers.some(m => m.type === 'loot'), structures: b1.structures.length, markers: b1.markers.length };
L.observe('Deleted both: structures ' + b0.structures.length + ' -> ' + b1.structures.length + ', markers ' + b0.markers.length + ' -> ' + b1.markers.length + '; no scatter left: ' + out.setup.scatterGone + '; no loot cache left: ' + out.setup.lootGone + '.');
note('Setup gaps', r.screenshot, out.setup);

r = await L.step('Open Library > Test content and press Add test content', 'Teams, library entries, checks and two board examples are added with the ready notice', async p => {
  await openTestContent();
  await L.click(panelBtn(/^Add test content$/)); await p.waitForTimeout(3500);
});
const b2 = await board(), lib2 = await library(), mech2 = await mechanics(); let u = await ui();
out.add = {
  panelStatus: u.panelStatus, notice: u.notice, alerts: u.alerts,
  teamsAdded: lib2.teams.filter(t => !lib0.teams.includes(t)),
  added: { stats: lib2.stats.filter(x => !lib0.stats.includes(x)), factions: lib2.factions.filter(x => !lib0.factions.includes(x)), equipment: lib2.equipment.filter(x => !lib0.equipment.includes(x)), profiles: lib2.profiles.filter(x => !lib0.profiles.includes(x)) },
  mechanics: mech2,
  newStructures: diffIds(b1.structures, b2.structures), newMarkers: diffIds(b1.markers, b2.markers),
  existingKept: lib0.ids.every(id => lib2.ids.includes(id)),
};
L.observe('Add test content: panel status ' + JSON.stringify(u.panelStatus) + ', editor notice "' + u.notice + '", alerts ' + JSON.stringify(u.alerts) + '. Library added teams ' + JSON.stringify(out.add.teamsAdded) + ', and by category ' + JSON.stringify(out.add.added) + '; existing entries kept: ' + out.add.existingKept + '. Saved checks now ' + JSON.stringify(mech2) + ' (were ' + mech0.length + '). Board examples added: structures ' + JSON.stringify(out.add.newStructures) + ', markers ' + JSON.stringify(out.add.newMarkers) + '.');
note('Add test content', r.screenshot, out.add);

L.assess(1, (out.add.panelStatus.includes('Test content ready: Team Alpha, Team Bravo, library entries, checks and board objects.') && out.add.alerts.length === 0
  && out.add.teamsAdded.includes('Team Alpha') && out.add.teamsAdded.includes('Team Bravo') && out.add.added.stats.length > 0 && out.add.added.factions.length > 0
  && out.add.added.equipment.length > 0 && out.add.added.profiles.length > 0 && out.add.existingKept && mech2.length > mech0.length
  && out.add.newStructures.length === 1 && out.add.newStructures[0].type === 'scatter' && out.add.newMarkers.length === 1 && out.add.newMarkers[0].type === 'loot') ? 'PASSED' : 'FAILED',
  'Add test content reported "' + out.add.panelStatus.find(t => /Test content ready/.test(t)) + '" with no alert. The library gained Team Alpha and Team Bravo plus stats ' + JSON.stringify(out.add.added.stats) + ', factions ' + JSON.stringify(out.add.added.factions) + ', equipment ' + JSON.stringify(out.add.added.equipment) + ' and profiles ' + JSON.stringify(out.add.added.profiles) + ', and every pre-existing entry was kept (' + out.add.existingKept + '). Saved checks went from ' + mech0.length + ' to ' + mech2.length + '. On the board it filled exactly the two gaps made in setup: ' + JSON.stringify(out.add.newStructures.map(s => s.name)) + ' and ' + JSON.stringify(out.add.newMarkers.map(m => m.name)) + ', with the editor notice "' + out.add.notice + '".');

// ---- check 2: one undoable commit ------------------------------------------------
r = await L.step('Press Undo once, then Redo once', 'One Undo removes both board examples together, and one Redo restores both', async p => {
  await L.click(p.locator('button[aria-label="Undo"]')); await p.waitForTimeout(700);
  out.afterUndo = await board(); out.undoUi = await ui();
  await L.click(p.locator('button[aria-label="Redo"]')); await p.waitForTimeout(700);
});
const b3 = await board(); u = await ui();
out.history = {
  undoRestoresSetupBoard: out.afterUndo.raw === b1.raw, undoRemovedStructures: diffIds(out.afterUndo.structures, b2.structures).map(s => s.name), undoRemovedMarkers: diffIds(out.afterUndo.markers, b2.markers).map(m => m.name),
  undoNotice: out.undoUi.notice, redoRestoresExamples: b3.raw === b2.raw, redoNotice: u.notice, libraryUntouched: (await library()).raw === lib2.raw,
};
L.observe('One Undo (notice "' + out.history.undoNotice + '") removed structures ' + JSON.stringify(out.history.undoRemovedStructures) + ' and markers ' + JSON.stringify(out.history.undoRemovedMarkers) + ' together, returning the board exactly to its post-setup state: ' + out.history.undoRestoresSetupBoard + '. One Redo (notice "' + out.history.redoNotice + '") restored the board exactly to the state with both examples: ' + out.history.redoRestoresExamples + '. The library is untouched by board history: ' + out.history.libraryUntouched + '.');
note('Undo and redo', r.screenshot, out.history);

L.assess(2, (out.history.undoRestoresSetupBoard && out.history.undoRemovedStructures.length === 1 && out.history.undoRemovedMarkers.length === 1 && out.history.redoRestoresExamples) ? 'PASSED' : 'FAILED',
  'The board examples arrive as a single undoable commit. One Undo removed both the example structure ' + JSON.stringify(out.history.undoRemovedStructures) + ' and the example marker ' + JSON.stringify(out.history.undoRemovedMarkers) + ' at once, leaving the board byte-identical to its state just before Add test content (' + out.history.undoRestoresSetupBoard + '). One Redo brought both back, byte-identical to the state straight after (' + out.history.redoRestoresExamples + '). The library, which is not part of board history, was unaffected (' + out.history.libraryUntouched + ').');

// ---- check 3: no duplicates on a second click ------------------------------------
r = await L.step('Press Add test content a second time', 'Nothing is duplicated', async p => {
  await openTestContent();
  await L.click(panelBtn(/^Add test content$/)); await p.waitForTimeout(3500);
});
const b4 = await board(), lib4 = await library(), mech4 = await mechanics(); u = await ui();
out.again = { libraryIdentical: lib4.raw === lib2.raw, boardIdentical: b4.raw === b2.raw, mechanicsSame: JSON.stringify(mech4) === JSON.stringify(mech2), teams: lib4.teams, uniqueIds: new Set(lib4.ids).size === lib4.ids.length, panelStatus: u.panelStatus, undoTop: u.notice };
L.observe('Second press: panel status ' + JSON.stringify(u.panelStatus) + '; library identical to after the first press: ' + out.again.libraryIdentical + ' (teams ' + JSON.stringify(lib4.teams) + ', all ids unique: ' + out.again.uniqueIds + '); board identical: ' + out.again.boardIdentical + '; saved checks unchanged: ' + out.again.mechanicsSame + '.');
note('Second press', r.screenshot, out.again);

// Mid-mission locator probe (not a recorded interaction): Battle team rows exist only now.
await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
const teamRow = (name) => P.locator('aside[id^="workspace-panel-"] .entity-list button').filter({ hasText: new RegExp('^' + name) });
out.battleProbes = { alpha: await h.probe(teamRow('Team Alpha')), bravo: await h.probe(teamRow('Team Bravo')), faction: await h.probe(teamRow('Faction team')) };
if (Object.values(out.battleProbes).some(v => v.count !== 1 || !v.visible)) { out.paused = 'battle team rows not found; mission left IN PROGRESS for a continuation'; return out; }

r = await L.step('In Battle choose only Team Alpha and Team Bravo, press Begin setup, then open Library > Test content', 'While the battle setup is active, Add test content is disabled with its hint', async p => {
  for (const [name, want] of [['Faction team', 'false'], ['Team Alpha', 'true'], ['Team Bravo', 'true']]) {
    const row = teamRow(name);
    if ((await row.getAttribute('aria-pressed')) !== want) { await L.click(row); await p.waitForTimeout(300); }
  }
  out.teamsChosen = await P.evaluate(() => [...document.querySelectorAll('aside[id^="workspace-panel-"] .entity-list button[aria-pressed="true"]')].map(b => (b.textContent || '').trim()));
  await L.click(panelBtn(/^Begin setup$/)); await p.waitForTimeout(1500);
  out.afterBegin = await ui();
  await openTestContent();
});
u = await ui();
out.during = { teamsChosen: out.teamsChosen, setupNav: out.afterBegin.setupNav, button: u.addButton, hint: u.battleHint };
L.observe('Chose teams ' + JSON.stringify(out.teamsChosen) + ' and pressed Begin setup: battle setup views shown ' + out.afterBegin.setupNav + ', panel status ' + JSON.stringify(out.afterBegin.panelStatus) + '. In Library > Test content: Add test content ' + JSON.stringify(u.addButton) + ', hint "' + u.battleHint + '".');
note('Disabled during battle', r.screenshot, out.during);

r = await L.step('Leave the battle with Back to board editor and look at Test content again', 'Board editing resumes and Add test content is enabled again', async p => {
  await h.ensurePanel('Battle panel'); await p.waitForTimeout(700);
  await L.click(panelBtn(/^Back to board editor$/)); await p.waitForTimeout(900);
  out.afterLeave = await ui();
  await openTestContent();
});
u = await ui();
out.after = { button: u.addButton, hint: u.battleHint, notice: out.afterLeave.notice };
L.observe('Pressed Back to board editor (editor notice "' + out.afterLeave.notice + '"). In Library > Test content: Add test content ' + JSON.stringify(u.addButton) + ', battle hint present: ' + !!u.battleHint + '.');
note('Enabled after leaving', r.screenshot, out.after);

L.assess(3, (out.again.libraryIdentical && out.again.boardIdentical && out.again.mechanicsSame && out.again.uniqueIds
  && out.during.setupNav && out.during.button && out.during.button.disabled === true && out.during.hint === 'Return to board editing to add examples.'
  && out.after.button && out.after.button.disabled === false && !out.after.hint) ? 'PASSED' : 'FAILED',
  'Clicking again adds no duplicates. The second press left the library byte-identical, with one Team Alpha, one Team Bravo and all ids unique (' + out.again.uniqueIds + '), and it also left the board byte-identical and the saved checks unchanged (' + out.again.libraryIdentical + ', ' + out.again.boardIdentical + ', ' + out.again.mechanicsSame + '). During a battle the button is disabled. After Team Alpha and Team Bravo were chosen and Begin setup opened the deployment views, Library > Test content showed Add test content disabled, with "' + out.during.hint + '". After Back to board editor the button was enabled again and the hint was gone.');

out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
