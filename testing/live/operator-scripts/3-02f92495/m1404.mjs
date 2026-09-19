// M14-04 - Setup files and leaving setup, on "QA Battle One".
// Source (BattlePanel.tsx, BattleExit.tsx, state/battle.ts): Save setup writes nexus.battle.setups.v1
// (and nexus.battle.setup.v1); the saved list, Restore, Export of a saved record and Import live in
// the inactive panel's "Saved setups & files"; Import parses the file, stores it as "Imported
// battle" (same id replaces the entry) and restores it; "Back to board editor" calls stop()
// (message "Battle paused. Resume to continue deployment.") and closes the panel; "Resume current
// setup" resumes the in-memory setup.
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const fs = await import('node:fs'); const path = await import('node:path');
const SCRATCH = 'C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad';
const out = {};
const bp = () => P.locator('aside[id^="workspace-panel-"]');
const roster = () => bp().locator('.deployment-roster button');
const unitSec = () => bp().locator('section[aria-label="Selected unit"]');
const state = () => P.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); return {
  panel: a?.getAttribute('aria-label') ?? null, brand: document.querySelector('header small')?.textContent ?? null,
  nav: a ? [...a.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim())[0] ?? null : null,
  roster: a ? [...a.querySelectorAll('.deployment-roster button')].map(b => b.querySelector('small')?.textContent) : null,
  panelStatus: a ? [...a.querySelectorAll('[role="status"]')].map(p => p.textContent.trim()).filter(Boolean) : null,
  panelHints: a ? [...a.querySelectorAll('p.hint')].map(p => p.textContent.trim()).filter(t => /paus|Resume|restored|saved|Imported|resumed/i.test(t)) : null,
  alerts: [...document.querySelectorAll('[role="alert"]')].map(p => p.textContent.trim()),
  resumeBtn: !!(a && [...a.querySelectorAll('button')].some(b => b.textContent.trim() === 'Resume current setup')),
  savedOptions: a ? [...(a.querySelector('select[aria-label="Saved battle"]')?.options ?? [])].map(o => o.textContent) : null,
  status: document.querySelector('.status-notice')?.textContent ?? null, statusTitle: document.querySelector('.status-notice')?.getAttribute('title') ?? null,
  pausedTextAnywhere: document.body.innerText.includes('Battle paused. Resume to continue deployment.'),
  pausedInTitle: [...document.querySelectorAll('[title]')].some(e => e.getAttribute('title').includes('Battle paused')) }; });
const savedList = () => P.evaluate(() => { const s = JSON.parse(localStorage.getItem('nexus.battle.setups.v1') || '[]'); return s.map(r => ({ id: r.id.slice(0, 8), name: r.name, savedAt: r.savedAt, placed: r.units.filter(u => u.position).length, units: r.units.map(u => u.profileSnapshot.name + '@' + (u.position ? u.position.x + ',' + u.position.y : 'reserve')) })); });
const toReserve = async (i) => { await L.click(roster().nth(i)); await P.waitForTimeout(300); await L.click(unitSec().locator('button', { hasText: /Return to reserve/ })); await P.waitForTimeout(400); };
const setupFiles = async () => { const d = bp().locator('details').filter({ has: P.locator('summary', { hasText: /^Setup files$/ }) }); if (!(await d.evaluate(e => e.open))) { await L.click(d.locator('summary')); await P.waitForTimeout(250); } return d; };
const savedFiles = async () => { const d = bp().locator('details').filter({ has: P.locator('summary', { hasText: /^Saved setups/ }) }); if (!(await d.evaluate(e => e.open))) { await L.click(d.locator('summary')); await P.waitForTimeout(250); } return d; };
const leave = async () => { await L.click(P.locator('button', { hasText: /^Back to board editor$/ }).first()); await P.waitForTimeout(800); };
const openBattle = async () => { await h.ensurePanel('Battle panel'); await P.waitForTimeout(700); };
const downloads = () => fs.readdirSync(L.directory).filter(f => /\.json$/.test(f) && !/report\.json$/.test(f));
await openBattle();
const pre = await state();
if (pre.nav !== 'Deploy · 8/8' || !/Bravo Leader · Placed · 10.5, 5.5/.test(pre.roster[4]) || !/Bravo Trooper · Placed · 13.5, 5.5/.test(pre.roster[5])) return { aborted: 'precondition', pre };

L.startMission('M14-04');

// ---- recorded setup + check 1 (save) + check 2 (export) ---------------------------------
const c = {};
const before = new Set(downloads());
let r = await L.step('Recorded setup: return Bravo Leader to reserve (7/8). Then Setup files > Save setup, and Setup files > Export', 'The partial setup saves to the browser and downloads as JSON', async () => {
  await toReserve(4);
  c.partial = await state();
  const d = await setupFiles();
  await L.click(d.locator('button', { hasText: /Save setup/ })); await P.waitForTimeout(600);
  c.afterSave = await state(); c.saved = await savedList();
  await L.click(d.locator('button', { hasText: /^\s*Export\s*$/ })); await P.waitForTimeout(2500);
  c.files = downloads().filter(f => !before.has(f));
});
c.exportFile = c.files.find(f => /qa-battle-one\.json$/.test(f)) ?? null;
c.exported = c.exportFile ? JSON.parse(fs.readFileSync(path.join(L.directory, c.exportFile), 'utf8')) : null;
c.exportSummary = c.exported && { keys: Object.keys(c.exported), placed: c.exported.units.filter(u => u.position).length, units: c.exported.units.length, teams: c.exported.teamIds.length };
L.observe(`Partial: ${c.partial.nav}, Bravo Leader "${c.partial.roster[4]}". Save status ${JSON.stringify(c.afterSave.panelStatus)}; saved list ${JSON.stringify(c.saved.map(s => ({ name: s.name, placed: s.placed, savedAt: s.savedAt })))}. Export produced ${JSON.stringify(c.files)}: ${JSON.stringify(c.exportSummary)}.`);

r = await L.step('Change the setup without saving: return Bravo Trooper (13.5, 5.5) to reserve (6/8), then press "Back to board editor"', 'The setup pauses; record where "Battle paused. Resume to continue deployment." appears', async () => {
  await toReserve(5);
  c.unsaved = await state();
  await leave();
  c.left = await state();
  await openBattle();
  c.inactivePanel = await state();
});
L.observe(`Unsaved change: ${c.unsaved.nav}. After Back to board editor: brand "${c.left.brand}", panel ${JSON.stringify(c.left.panel)}, status bar "${c.left.status}" (title "${c.left.statusTitle}"), "Battle paused…" text anywhere on the page: ${c.left.pausedTextAnywhere}, in any title: ${c.left.pausedInTitle}. Reopened Battle panel: Resume current setup ${c.inactivePanel.resumeBtn}, statuses ${JSON.stringify(c.inactivePanel.panelStatus)}, "Battle paused…" anywhere: ${c.inactivePanel.pausedTextAnywhere}.`);

r = await L.step('Press "Resume current setup"', 'The paused setup returns exactly as it was left, including the unsaved change', async () => {
  await L.click(bp().locator('button', { hasText: /^Resume current setup$/ })); await P.waitForTimeout(900);
  c.resumed = await state();
});
L.observe(`Resumed: brand "${c.resumed.brand}", ${c.resumed.nav}, Bravo Leader "${c.resumed.roster[4]}", Bravo Trooper "${c.resumed.roster[5]}", statuses ${JSON.stringify(c.resumed.panelStatus)}, hints ${JSON.stringify(c.resumed.panelHints)}.`);

const shown = c.left.pausedTextAnywhere || c.inactivePanel.pausedTextAnywhere || c.left.pausedInTitle;
L.assess(3, shown && c.inactivePanel.resumeBtn && c.resumed.nav === 'Deploy · 6/8' && /Reserve$/.test(c.resumed.roster[5]) ? 'PASSED' : 'FAILED',
  `"Back to board editor" paused the setup: the toolbar returned to "${c.left.brand}" and the panel closed. The message "Battle paused. Resume to continue deployment." was ${shown ? 'shown' : 'NOT shown anywhere'}. Straight after leaving, the status bar read "${c.left.status}" (title "${c.left.statusTitle}"); the message appeared in the page text: ${c.left.pausedTextAnywhere}, in any title: ${c.left.pausedInTitle}. The reopened Battle panel contained it: ${c.inactivePanel.pausedTextAnywhere}, and offered "Resume current setup": ${c.inactivePanel.resumeBtn}. "Resume current setup" restores it: the setup returned as "${c.resumed.nav}", with the unsaved change intact (Bravo Trooper "${c.resumed.roster[5]}") and the status ${JSON.stringify(c.resumed.panelStatus)}.`);

// ---- check 1 (restore) ------------------------------------------------------------------
r = await L.step('Back to board editor, open Battle > Saved setups & files, choose "QA Battle One" and press "Restore saved setup"', 'The saved 7/8 deployment returns, undoing the unsaved change', async () => {
  await leave(); await openBattle();
  const d = await savedFiles();
  c.listed = (await state()).savedOptions;
  await d.locator('select[aria-label="Saved battle"]').selectOption({ label: 'QA Battle One' }); await P.waitForTimeout(250);
  await L.click(d.locator('button', { hasText: /Restore saved setup/ })); await P.waitForTimeout(1000);
  c.restored = await state();
});
L.observe(`Saved battle options ${JSON.stringify(c.listed)}. After restore: brand "${c.restored.brand}", ${c.restored.nav}, Bravo Leader "${c.restored.roster?.[4]}", Bravo Trooper "${c.restored.roster?.[5]}", statuses ${JSON.stringify(c.restored.panelStatus)}.`);
const savedQA = c.saved.find(s => s.name === 'QA Battle One');
L.assess(1, (savedQA && savedQA.placed === 7 && /Battle setup saved with its board and live unit state\./.test(c.afterSave.panelStatus.join(' ')) && c.listed.includes('QA Battle One')
  && c.restored.nav === 'Deploy · 7/8' && /Placed · 13.5, 5.5/.test(c.restored.roster[5]) && /Reserve$/.test(c.restored.roster[4]) && c.restored.panelStatus.includes('Saved setup restored.')) ? 'PASSED' : 'FAILED',
  `Save setup lists the setup under Saved setups. It showed "Battle setup saved with its board and live unit state." and stored ${JSON.stringify(savedQA && { name: savedQA.name, placed: savedQA.placed, savedAt: savedQA.savedAt })}. The inactive panel's "Saved battle" list offered ${JSON.stringify(c.listed)}. Restore saved setup returns its deployment. After an unsaved change (Bravo Trooper sent to reserve, 6/8), restoring "QA Battle One" gave "${c.restored.nav}", with Bravo Trooper back at "${c.restored.roster[5]}" and Bravo Leader still "${c.restored.roster[4]}", and the status ${JSON.stringify(c.restored.panelStatus)}.`);

// ---- check 2 (import) -------------------------------------------------------------------
fs.writeFileSync(path.join(SCRATCH, 'm1404-malformed.json'), '{"schema":"nexus.battle.setup","units":[');
fs.writeFileSync(path.join(SCRATCH, 'm1404-wrong.json'), JSON.stringify({ hello: 'world' }));
r = await L.step('Back to board editor; in Saved setups & files import the exported qa-battle-one.json, then leave again and import a truncated JSON file and a JSON file that is not a setup', 'The exported file imports and restores; the two bad files are refused with a message', async () => {
  await leave(); await openBattle(); await savedFiles();
  await P.locator('input[aria-label="Import battle setup"]').setInputFiles(path.join(L.directory, c.exportFile)); await P.waitForTimeout(1200);
  c.imported = await state(); c.savedAfterImport = await savedList();
  await leave(); await openBattle(); await savedFiles();
  await P.locator('input[aria-label="Import battle setup"]').setInputFiles(path.join(SCRATCH, 'm1404-malformed.json')); await P.waitForTimeout(900);
  c.bad1 = await state();
  await P.locator('input[aria-label="Import battle setup"]').setInputFiles(path.join(SCRATCH, 'm1404-wrong.json')); await P.waitForTimeout(900);
  c.bad2 = await state();
  await L.click(bp().locator('button', { hasText: /^Resume current setup$/ })); await P.waitForTimeout(900);
  c.final = await state();
});
L.observe(`Import of ${c.exportFile}: brand "${c.imported.brand}", ${c.imported.nav}, statuses ${JSON.stringify(c.imported.panelStatus)}; saved list ${JSON.stringify(c.savedAfterImport.map(s => ({ id: s.id, name: s.name, placed: s.placed })))}. Truncated JSON: brand "${c.bad1.brand}", alerts ${JSON.stringify(c.bad1.alerts)}. Non-setup JSON: alerts ${JSON.stringify(c.bad2.alerts)}. Resumed afterwards: ${c.final.nav}.`);
L.assess(2, (c.exportFile && c.exportSummary.placed === 7 && c.exportSummary.units === 8 && c.imported.nav === 'Deploy · 7/8' && c.savedAfterImport.some(s => s.name === 'Imported battle' && s.placed === 7)
  && c.bad1.alerts.some(a => /not valid JSON/.test(a)) && c.bad1.brand === 'BOARD EDITOR' && c.bad2.alerts.length > 0 && c.bad2.brand === 'BOARD EDITOR') ? 'PASSED' : 'FAILED',
  `Export downloads the setup JSON: ${c.exportFile} holds ${JSON.stringify(c.exportSummary)}, the partial 7-of-8 deployment. Import accepts it: loading that file restored it straight away ("${c.imported.nav}", ${JSON.stringify(c.imported.panelStatus)}). The saved list now reads ${JSON.stringify(c.savedAfterImport.map(s => s.name))}. Import refuses a malformed file with a message. A truncated JSON file showed ${JSON.stringify(c.bad1.alerts)} and a JSON file that is not a setup showed ${JSON.stringify(c.bad2.alerts)}; both times the panel stayed in the board editor with nothing restored. Observation: importing a file with the same setup id replaces the saved entry, so "QA Battle One" is now listed as "Imported battle".`);

out.c = { partial: c.partial.nav, afterSave: c.afterSave.panelStatus, saved: c.saved, files: c.files, exportSummary: c.exportSummary, unsaved: c.unsaved.nav, left: { brand: c.left.brand, panel: c.left.panel, status: c.left.status, title: c.left.statusTitle, paused: c.left.pausedTextAnywhere, inTitle: c.left.pausedInTitle }, inactive: { resume: c.inactivePanel.resumeBtn, status: c.inactivePanel.panelStatus, paused: c.inactivePanel.pausedTextAnywhere, hints: c.inactivePanel.panelHints }, resumed: [c.resumed.nav, c.resumed.roster?.[5], c.resumed.panelStatus], listed: c.listed, restored: [c.restored.nav, c.restored.roster?.[4], c.restored.roster?.[5], c.restored.panelStatus], imported: [c.imported.nav, c.imported.panelStatus], savedAfterImport: c.savedAfterImport.map(s => s.name + ':' + s.placed), bad1: c.bad1.alerts, bad2: c.bad2.alerts, final: c.final.nav };
out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
