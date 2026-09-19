// M11-04 - Library files: save, export and import.
//
// Source: ContentPanel.tsx "Library files" <details>: Save library -> save() -> "Content
// library saved."; Export JSON -> downloadContent() -> anchor download
// "nexus-content-library.json" (the harness saves every download into the run directory
// as <timestamp>-<name> and logs a 'download' event); Import JSON clicks a hidden
// input[type=file] "Import content JSON" -> importFile -> parseContentJSON ->
// "Validated and imported content library." or an error ("That file is not valid JSON."
// / "$.schema: expected ..."). Clicking Import JSON would open the OS file picker, which
// cannot be driven, so files are set on that input directly with setInputFiles (disclosed).
// Round trip is made non-trivial: export, delete a team, import the export, and the team
// must come back with the whole library identical to the exported one.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const fs = await import('node:fs');
const path = await import('node:path');
const SCRATCH = 'C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/a4d10fc8-6aa3-4486-a186-8d9b1058e052/scratchpad';
const out = { steps: [], preflight: {} };

const doc = () => P.evaluate(async () => new Promise((resolve) => {
  const req = indexedDB.open('nexus.content.v1');
  req.onsuccess = () => { const db = req.result;
    const g = db.transaction('content').objectStore('content').get('library');
    g.onsuccess = () => { db.close(); resolve(g.result ? g.result.document : null); };
    g.onerror = () => { db.close(); resolve(null); }; };
  req.onerror = () => resolve(null);
}));
const names = (d) => d ? { Units: d.profiles.map(x => x.name), Teams: d.teams.map(x => x.name), Equipment: (d.equipment || []).map(x => x.name), Stats: d.stats.map(x => x.name), Factions: (d.factions || []).map(x => x.name) } : null;
const view = () => P.evaluate(() => ({
  counts: Object.fromEntries([...document.querySelectorAll('nav[aria-label="Library categories"] button')].map(b => [(b.childNodes[0]?.textContent ?? '').trim(), Number((b.querySelector('small')?.textContent ?? '').trim())])),
  lists: Object.fromEntries([...document.querySelectorAll('section.library-section')].map(s => [s.getAttribute('aria-labelledby').replace('library-', ''), [...s.querySelectorAll('.compact-library-name')].map(b => (b.textContent || '').trim())])),
  dialog: document.querySelector('dialog.authoring-dialog[open]')?.getAttribute('aria-label') ?? null,
  alerts: [...document.querySelectorAll('aside[id^="workspace-panel-"] p.hazard-note[role="alert"]')].map(p => (p.textContent || '').trim()),
  status: [...document.querySelectorAll('aside[id^="workspace-panel-"] p.hint[role="status"]')].map(p => (p.textContent || '').trim()).filter(t => !/yet\. Use|No matches/.test(t)),
}));
const uiLists = (v) => ({ Units: v.lists.units, Teams: v.lists.teams, Equipment: v.lists.equipment, Stats: v.lists.stats, Factions: v.lists.factions });
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));
const cat = (name) => P.locator('nav[aria-label="Library categories"] button').filter({ hasText: new RegExp('^' + name + '\\b') });
const dlg = () => P.locator('dialog.authoring-dialog[open]');
const dialogButton = (text) => dlg().locator('.button-pair').filter({ has: P.locator('button', { hasText: /^Close$/ }) }).locator('button', { hasText: new RegExp('^' + text + '$') });
const filesDetails = () => P.locator('details.library-files');
const openFiles = async () => { if (!(await filesDetails().evaluate(el => el.open))) { await L.click(filesDetails().locator('summary')); await P.waitForTimeout(300); } };
const filesButton = (text) => filesDetails().locator('button', { hasText: text });
const importInput = () => P.locator('input[aria-label="Import content JSON"]');
const downloads = () => fs.readdirSync(L.directory).filter(f => /-nexus-content-library\.json$/.test(f));

// ---------- pre-flight (no library change) --------------------------------------
const start = await doc();
out.start = names(start);
if (!start || start.profiles.length !== 1 || start.teams.length !== 1 || (start.equipment || []).length !== 0 || start.stats.length !== 3 || (start.factions || []).length !== 2) return { aborted: 'library precondition differs', start: out.start };
await h.ensurePanel('Library panel'); await P.waitForTimeout(500);
const probes = {};
probes.equipmentCat = await h.probe(cat('Equipment'));
probes.teamsCat = await h.probe(cat('Teams'));
probes.filesSummary = await h.probe(filesDetails().locator('summary'));
await openFiles();
probes.saveLibrary = await h.probe(filesButton('Save library'));
probes.exportJSON = await h.probe(filesButton('Export JSON'));
probes.importInput = { count: await importInput().count() };
await L.click(cat('Equipment')); await P.waitForTimeout(400);
probes.newEquipment = await h.probe(P.locator('button[aria-label="New equipment"]'));
await L.click(cat('Teams')); await P.waitForTimeout(400);
probes.deleteTeam = await h.probe(P.locator('button[aria-label="Delete Faction team"]'));
out.preflight.probes = probes;
out.preflight.downloadsBefore = downloads();
if (Object.values(probes).some(v => v.count !== 1 || (v.visible === false)) || JSON.stringify(await doc()) !== JSON.stringify(start)) return { aborted: 'pre-flight failed', preflight: out.preflight };
const MALFORMED = path.join(SCRATCH, 'm1104-malformed.json');
const WRONG_SCHEMA = path.join(SCRATCH, 'm1104-wrong-schema.json');
fs.writeFileSync(MALFORMED, '{ "schema": "nexus.game-library", "stats": [ { "id": "broken" ');
fs.writeFileSync(WRONG_SCHEMA, JSON.stringify({ schema: 'not-a-library', version: 1, name: 'Wrong', stats: [], profiles: [], teams: [] }));

// ---------- the mission ------------------------------------------------------
L.startMission('M11-04');

let r = await L.step('Setup: in Equipment create "File test gear" so every category has an entry', 'Units, Teams, Equipment, Stats and Factions each hold at least one item', async () => {
  await L.click(cat('Equipment')); await P.waitForTimeout(400);
  await L.click(P.locator('button[aria-label="New equipment"]')); await P.waitForTimeout(700);
  const f = dlg().locator('textarea[aria-label="Item name"]'); await L.click(f); await f.fill('File test gear'); await P.keyboard.press('Tab');
  await L.click(dialogButton('Save')); await P.waitForTimeout(900);
});
let v = await view(), d = await doc();
L.observe('Setup equipment saved: category counts ' + JSON.stringify(v.counts) + '; stored names ' + JSON.stringify(names(d)) + '; dialog ' + v.dialog + '; status ' + JSON.stringify(v.status) + '.');
note('Setup equipment', r.screenshot, { counts: v.counts });

// ---- check 1: Save library confirms and survives a reload ------------------------
r = await L.step('Open Library files and press Save library', 'The save is confirmed', async () => {
  await openFiles();
  await L.click(filesButton('Save library')); await P.waitForTimeout(900);
});
v = await view();
out.saved = { status: v.status, alerts: v.alerts, doc: await doc() };
L.observe('Save library: status ' + JSON.stringify(v.status) + ', alerts ' + JSON.stringify(v.alerts) + '.');
note('Save library', r.screenshot, { status: v.status });

r = await L.step('Reload the page and reopen the Library', 'Every library entry is still there', async p => {
  await p.reload(); await p.waitForTimeout(3000);
  await h.ensurePanel('Library panel'); await p.waitForTimeout(900);
});
v = await view(); d = await doc();
out.reload = { counts: v.counts, ui: uiLists(v), stored: names(d), identical: JSON.stringify(d) === JSON.stringify(out.saved.doc) };
L.observe('After reload: counts ' + JSON.stringify(v.counts) + '; lists ' + JSON.stringify(out.reload.ui) + '; stored document byte-identical to the one saved: ' + out.reload.identical + '.');
note('Reload', r.screenshot, out.reload);

L.assess(1, (out.saved.status.includes('Content library saved.') && out.saved.alerts.length === 0 && out.reload.identical
  && JSON.stringify(out.reload.ui) === JSON.stringify(out.reload.stored) && Object.values(out.reload.counts).every(n => n >= 1)) ? 'PASSED' : 'FAILED',
  'Save library confirmed with "Content library saved." and no alert. After a full page reload the Library reopened with every entry: counts ' + JSON.stringify(out.reload.counts) + ', lists ' + JSON.stringify(out.reload.ui) + '. Those lists match the stored document, which is byte-identical to the one present when Save was pressed (' + out.reload.identical + ').');

// ---- check 2: Export JSON downloads the library, matching the lists -------------------
const beforeExport = new Set(downloads());
r = await L.step('Open Library files and press Export JSON', 'nexus-content-library.json downloads', async () => {
  await openFiles();
  await L.click(filesButton('Export JSON')); await P.waitForTimeout(2500);
});
v = await view(); d = await doc();
const newFiles = downloads().filter(f => !beforeExport.has(f));
out.exportFile = newFiles.length ? path.join(L.directory, newFiles[0]) : null;
let exported = null, parseError = null;
try { exported = out.exportFile ? JSON.parse(fs.readFileSync(out.exportFile, 'utf8')) : null; } catch (e) { parseError = String(e); }
out.export = { files: newFiles, status: v.status, exportedNames: names(exported), uiLists: uiLists(v), identicalToStored: !!exported && JSON.stringify(exported) === JSON.stringify(d), parseError, bytes: out.exportFile ? fs.statSync(out.exportFile).size : 0 };
L.observe('Export JSON: new download(s) ' + JSON.stringify(newFiles) + ' (' + out.export.bytes + ' bytes); status ' + JSON.stringify(v.status) + '. File contents by category ' + JSON.stringify(out.export.exportedNames) + '; on-screen lists ' + JSON.stringify(out.export.uiLists) + '; file equals the stored library document: ' + out.export.identicalToStored + (parseError ? '; parse error ' + parseError : '') + '.');
note('Export', r.screenshot, out.export);

L.assess(2, (newFiles.length === 1 && /-nexus-content-library\.json$/.test(newFiles[0]) && !!exported && JSON.stringify(out.export.exportedNames) === JSON.stringify(out.export.uiLists)
  && out.export.identicalToStored && out.export.status.includes('Content library exported.')) ? 'PASSED' : 'FAILED',
  'Export JSON downloaded exactly one file, saved by the harness as "' + newFiles[0] + '" (download name nexus-content-library.json, ' + out.export.bytes + ' bytes), with notice ' + JSON.stringify(out.export.status) + '. Its contents match the lists: ' + JSON.stringify(out.export.exportedNames) + ' against the on-screen ' + JSON.stringify(out.export.uiLists) + '. It is also byte-for-byte the stored library document (' + out.export.identicalToStored + ').');

// ---- check 3: import round trip; malformed files refused -----------------------------
r = await L.step('Delete the team "Faction team" so the library differs from the export', 'The team is removed', async () => {
  await L.click(cat('Teams')); await P.waitForTimeout(400);
  await L.click(P.locator('button[aria-label="Delete Faction team"]')); await P.waitForTimeout(900);
});
d = await doc(); v = await view();
out.diverged = { teams: d.teams.map(t => t.name), status: v.status };
L.observe('Deleted Faction team: stored teams ' + JSON.stringify(out.diverged.teams) + '; status ' + JSON.stringify(v.status) + '.');
note('Diverge', r.screenshot, out.diverged);

r = await L.step('Import the exported file through the Import content JSON file input', 'The library returns to exactly the exported content, team included', async () => {
  await openFiles();
  await importInput().setInputFiles(out.exportFile); await P.waitForTimeout(1500);
});
d = await doc(); v = await view();
out.roundTrip = { status: v.status, alerts: v.alerts, teams: d.teams.map(t => t.name), identicalToExport: !!exported && JSON.stringify(d) === JSON.stringify(exported), ui: uiLists(v) };
L.observe('Imported ' + path.basename(out.exportFile || 'NONE') + ' (set directly on the hidden file input, because the Import JSON button opens the OS file picker): status ' + JSON.stringify(v.status) + '; alerts ' + JSON.stringify(v.alerts) + '; teams ' + JSON.stringify(out.roundTrip.teams) + '; stored library identical to the export: ' + out.roundTrip.identicalToExport + '; lists ' + JSON.stringify(out.roundTrip.ui) + '.');
note('Import round trip', r.screenshot, out.roundTrip);

const beforeBad = await doc();
r = await L.step('Import a malformed file that is not valid JSON', 'The file is refused and the library does not change', async () => {
  await importInput().setInputFiles(MALFORMED); await P.waitForTimeout(1500);
});
d = await doc(); v = await view();
out.malformed = { alerts: v.alerts, unchanged: JSON.stringify(d) === JSON.stringify(beforeBad), ui: uiLists(v) };
L.observe('Imported m1104-malformed.json (truncated JSON): alerts ' + JSON.stringify(v.alerts) + '; stored library unchanged: ' + out.malformed.unchanged + '; lists ' + JSON.stringify(out.malformed.ui) + '.');
note('Malformed refused', r.screenshot, out.malformed);

r = await L.step('Import a well-formed JSON file with the wrong schema', 'The file is refused and the library does not change', async () => {
  await importInput().setInputFiles(WRONG_SCHEMA); await P.waitForTimeout(1500);
});
d = await doc(); v = await view();
out.wrongSchema = { alerts: v.alerts, unchanged: JSON.stringify(d) === JSON.stringify(beforeBad), ui: uiLists(v) };
L.observe('Imported m1104-wrong-schema.json: alerts ' + JSON.stringify(v.alerts) + '; stored library unchanged: ' + out.wrongSchema.unchanged + '.');
note('Wrong schema refused', r.screenshot, out.wrongSchema);

L.assess(3, (out.diverged.teams.length === 0 && out.roundTrip.identicalToExport && out.roundTrip.teams.includes('Faction team') && out.roundTrip.status.includes('Validated and imported content library.')
  && out.malformed.alerts.includes('That file is not valid JSON.') && out.malformed.unchanged
  && out.wrongSchema.alerts.some(a => /schema/.test(a)) && out.wrongSchema.unchanged) ? 'PASSED' : 'FAILED',
  'Import round-trips. After the team was deleted (teams ' + JSON.stringify(out.diverged.teams) + '), importing the exported file reported ' + JSON.stringify(out.roundTrip.status) + ' and brought "Faction team" back. The stored library is now byte-identical to the export (' + out.roundTrip.identicalToExport + '). Malformed files are refused without changing anything. Truncated JSON gave the alert ' + JSON.stringify(out.malformed.alerts) + ' with the library unchanged (' + out.malformed.unchanged + '), and well-formed JSON with the wrong schema gave ' + JSON.stringify(out.wrongSchema.alerts) + ', also unchanged (' + out.wrongSchema.unchanged + '). Files were set directly on the hidden "Import content JSON" input, because the visible Import JSON button opens the OS file picker, which the harness cannot drive.');

out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
