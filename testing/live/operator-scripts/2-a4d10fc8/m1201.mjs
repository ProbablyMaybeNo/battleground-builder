// M12-01 - Unit profiles: every profile field, token appearance, duplicate.
//
// Source: ContentPanel.tsx UnitsEditor + EquipmentEditor.tsx UnitLoadoutEditor.
//  * Fields: textarea "Profile name"; select "Unit faction"; one NumberField per stat
//    (label = stat name, min/max = the stat's range); input "Unit tags" (comma list,
//    de-duplicated); NumberField "Base point cost".
//  * Token appearance <details>: select "Base shape" (circle|rectangle; choosing circle sets
//    baseDepth undefined); NumberField "Base diameter" (circle) / "Base width" + "Base depth"
//    (rectangle); "Silhouette height"; "Facing" (min 0 max 359, stored % 360); color input
//    "Token color".
//  * The Units row summary is `${baseCost} pts`; selecting the row opens a "<name> details"
//    region showing Base cost and each stat value, with Duplicate. Faction and tags are not
//    part of that summary, so they are verified by reopening the Edit dialog.
//  * duplicate('units') clones the selected profile as "<name> Copy", persists it and opens
//    the Edit dialog on the copy.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = { steps: [], preflight: {} };
const NAME = 'QA Ranger';

const lib = () => P.evaluate(async () => new Promise((resolve) => {
  const req = indexedDB.open('nexus.content.v1');
  req.onsuccess = () => { const db = req.result; const g = db.transaction('content').objectStore('content').get('library');
    g.onsuccess = () => { db.close(); resolve(g.result.document); }; };
}));
const profile = (d, name) => d.profiles.find(p => p.name === name) ?? null;
const statId = (d, name) => d.stats.find(s => s.name === name).id;
const factionName = (d, id) => (d.factions || []).find(f => f.id === id)?.name ?? null;
const view = () => P.evaluate((name) => {
  const section = document.querySelector('section.library-section[aria-labelledby="library-units"]');
  const rows = section ? [...section.querySelectorAll('.compact-library-row')].map(r => ({ name: (r.querySelector('.compact-library-name')?.textContent ?? '').trim(), summary: (r.querySelector('.compact-library-summary')?.textContent ?? '').trim(), pressed: r.querySelector('.compact-library-name')?.getAttribute('aria-pressed') })) : [];
  const preview = section?.querySelector('section.library-preview');
  const dlg = document.querySelector('dialog.authoring-dialog[open]');
  const val = (l) => dlg?.querySelector(`[aria-label="${l}"]`)?.value ?? null;
  return {
    rows, preview: preview ? { label: preview.getAttribute('aria-label'), lines: [...preview.querySelectorAll('.property-line')].map(l => (l.querySelector('span')?.textContent ?? '').trim() + ': ' + (l.querySelector('b')?.textContent ?? '').trim()) } : null,
    dialog: dlg ? { title: dlg.getAttribute('aria-label'), name: val('Profile name'), faction: dlg.querySelector('select[aria-label="Unit faction"]')?.selectedOptions[0]?.textContent ?? null, tags: val('Unit tags'), cost: val('Base point cost'), shape: val('Base shape'), diameter: val('Base diameter'), width: val('Base width'), depth: val('Base depth'), silhouette: val('Silhouette height'), facing: val('Facing'), color: val('Token color'), health: val('Health'), armor: val('Armor'), move: val('Move'), alert: dlg.querySelector('[role="alert"]')?.textContent ?? null } : null,
    status: [...document.querySelectorAll('aside[id^="workspace-panel-"] p.hint[role="status"]')].map(p => (p.textContent || '').trim()).filter(t => !/yet\. Use|No matches/.test(t)),
  };
}, NAME);
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));
const cat = (name) => P.locator('nav[aria-label="Library categories"] button').filter({ hasText: new RegExp('^' + name + '\\b') });
const dlg = () => P.locator('dialog.authoring-dialog[open]');
const dialogButton = (text) => dlg().locator('.button-pair').filter({ has: P.locator('button', { hasText: /^Close$/ }) }).locator('button', { hasText: new RegExp('^' + text + '$') });
const fill = async (selector, value) => { const f = dlg().locator(selector); await L.click(f); await f.fill(String(value)); await P.keyboard.press('Tab'); await P.waitForTimeout(200); };
const tokenOpen = async () => { const d = dlg().locator('details').filter({ has: P.locator('summary', { hasText: /^Token appearance$/ }) }); if (!(await d.evaluate(el => el.open))) { await L.click(d.locator('summary')); await P.waitForTimeout(300); } };
const save = async () => { await L.click(dialogButton('Save')); await P.waitForTimeout(1000); };
const openEdit = async (name) => { await L.click(P.locator(`button[aria-label="Edit ${name}"]`)); await P.waitForTimeout(800); };

// ---------- pre-flight --------------------------------------------------------
const d0 = await lib();
if (profile(d0, NAME) || !['Health', 'Armor', 'Move'].every(n => d0.stats.some(s => s.name === n)) || !d0.factions.some(f => f.name === 'Alpha')) return { aborted: 'precondition differs' };
await h.ensurePanel('Library panel'); await P.waitForTimeout(600);
await L.click(cat('Units')); await P.waitForTimeout(400);
const probes = { newUnit: await h.probe(P.locator('button[aria-label="New Unit"]')) };
await L.click(P.locator('button[aria-label="New Unit"]')); await P.waitForTimeout(800);
for (const s of ['textarea[aria-label="Profile name"]', 'select[aria-label="Unit faction"]', 'input[aria-label="Health"]', 'input[aria-label="Armor"]', 'input[aria-label="Move"]', 'input[aria-label="Unit tags"]', 'input[aria-label="Base point cost"]']) probes[s] = await h.probe(dlg().locator(s));
await tokenOpen();
for (const s of ['select[aria-label="Base shape"]', 'input[aria-label="Base diameter"]', 'input[aria-label="Silhouette height"]', 'input[aria-label="Facing"]', 'input[aria-label="Token color"]']) probes[s] = await h.probe(dlg().locator(s));
probes.save = await h.probe(dialogButton('Save')); probes.close = await h.probe(dialogButton('Close'));
if (probes.close.count === 1) { await L.click(dialogButton('Close')); await P.waitForTimeout(600); }
out.preflight.probes = probes;
if (Object.values(probes).some(v => v.count !== 1 || !v.visible) || JSON.stringify(await lib()) !== JSON.stringify(d0) || (await view()).dialog) return { aborted: 'pre-flight failed', preflight: out.preflight };

// ---------- the mission ------------------------------------------------------
L.startMission('M12-01');

// ---- check 1: name, faction, stats, tags, base cost ------------------------------
let r = await L.step('New Unit: name "QA Ranger", faction Alpha, Health 7, Armor 2, Move 5, tags "scout, infantry, scout", base cost 15, then Save', 'The profile saves with every field, and its row shows the cost', async () => {
  await L.click(P.locator('button[aria-label="New Unit"]')); await P.waitForTimeout(800);
  await fill('textarea[aria-label="Profile name"]', NAME);
  await dlg().locator('select[aria-label="Unit faction"]').selectOption({ label: 'Alpha' }); await P.waitForTimeout(200);
  await fill('input[aria-label="Health"]', 7); await fill('input[aria-label="Armor"]', 2); await fill('input[aria-label="Move"]', 5);
  await fill('input[aria-label="Unit tags"]', 'scout, infantry, scout');
  await fill('input[aria-label="Base point cost"]', 15);
  await save();
});
let d = await lib(), v = await view();
out.saved = profile(d, NAME);
out.savedView = v;
L.observe('Saved: dialog open ' + JSON.stringify(v.dialog) + '; status ' + JSON.stringify(v.status) + '; stored ' + JSON.stringify(out.saved && { name: out.saved.name, faction: factionName(d, out.saved.factionId), health: out.saved.stats[statId(d, 'Health')], armor: out.saved.stats[statId(d, 'Armor')], move: out.saved.stats[statId(d, 'Move')], tags: out.saved.tags, baseCost: out.saved.baseCost }) + '; row ' + JSON.stringify(v.rows.find(x => x.name === NAME)) + '.');
note('Create profile', r.screenshot, { saved: out.saved });

r = await L.step('Select the QA Ranger row to show its details, then reopen Edit to read back faction and tags', 'The row summary and details show cost and stat values; Edit shows the saved faction and tags', async () => {
  // A row click toggles selection, and saving already selects the new profile: click only if not pressed.
  const nameBtn = P.locator('section.library-section[aria-labelledby="library-units"] .compact-library-name').filter({ hasText: new RegExp('^' + NAME + '$') });
  out.pressedBeforeClick = await nameBtn.getAttribute('aria-pressed');
  if (out.pressedBeforeClick !== 'true') { await L.click(nameBtn); await P.waitForTimeout(500); } else { const box = await nameBtn.boundingBox(); if (box) await P.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 12 }); }
  out.detailsView = await view();
  await openEdit(NAME);
  out.reopened = (await view()).dialog;
  await L.click(dialogButton('Close')); await P.waitForTimeout(600);
});
out.row = out.detailsView.rows.find(x => x.name === NAME);
L.observe('Row ' + JSON.stringify(out.row) + ' (already selected by the save: ' + (out.pressedBeforeClick === 'true') + '); details region ' + JSON.stringify(out.detailsView.preview) + '. Reopened Edit showed ' + JSON.stringify(out.reopened) + '.');
note('Row summary and read-back', r.screenshot, { row: out.row, preview: out.detailsView.preview, reopened: out.reopened });

const sv = out.saved;
out.check1 = {
  stored: !!sv && factionName(d, sv.factionId) === 'Alpha' && sv.stats[statId(d, 'Health')] === 7 && sv.stats[statId(d, 'Armor')] === 2 && sv.stats[statId(d, 'Move')] === 5 && JSON.stringify(sv.tags) === '["scout","infantry"]' && sv.baseCost === 15,
  row: !!out.row && out.row.summary === '15 pts',
  details: !!out.detailsView.preview && out.detailsView.preview.label === NAME + ' details' && ['Base cost: 15 pts', 'Health: 7', 'Armor: 2', 'Move: 5'].every(x => out.detailsView.preview.lines.includes(x)),
  readBack: !!out.reopened && out.reopened.name === NAME && out.reopened.faction === 'Alpha' && out.reopened.tags === 'scout, infantry' && out.reopened.cost === '15' && out.reopened.health === '7',
};
L.assess(1, Object.values(out.check1).every(Boolean) ? 'PASSED' : 'FAILED',
  'Every field saved. Stored profile "' + (sv && sv.name) + '": faction ' + (sv && factionName(d, sv.factionId)) + ', Health ' + (sv && sv.stats[statId(d, 'Health')]) + ', Armor ' + (sv && sv.stats[statId(d, 'Armor')]) + ', Move ' + (sv && sv.stats[statId(d, 'Move')]) + ', tags ' + JSON.stringify(sv && sv.tags) + ' (the typed "scout, infantry, scout" was de-duplicated), base cost ' + (sv && sv.baseCost) + '. The row summary reads "' + (out.row && out.row.summary) + '", and selecting the row opened "' + (out.detailsView.preview && out.detailsView.preview.label) + '" with ' + JSON.stringify(out.detailsView.preview && out.detailsView.preview.lines.filter(x => /Base cost|Health|Armor|Move/.test(x))) + '. By design the row summary and details show only base cost and stat values, never faction or tags, so those two were read back by reopening Edit: faction "' + (out.reopened && out.reopened.faction) + '", tags "' + (out.reopened && out.reopened.tags) + '".');

// ---- check 2: token appearance -------------------------------------------------
r = await L.step('Edit QA Ranger: Token appearance Rectangle 2 x 1.5, silhouette 2.5, facing 400 then -5 then 90, colour #ff8800, and Save', 'Rectangle width and depth, silhouette, clamped facing and colour save', async () => {
  await openEdit(NAME);
  await tokenOpen();
  await dlg().locator('select[aria-label="Base shape"]').selectOption('rectangle'); await P.waitForTimeout(300);
  out.rectFields = await view();
  await fill('input[aria-label="Base width"]', 2); await fill('input[aria-label="Base depth"]', 1.5);
  await fill('input[aria-label="Silhouette height"]', 2.5);
  await fill('input[aria-label="Facing"]', 400); out.facingHigh = (await view()).dialog.facing;
  await fill('input[aria-label="Facing"]', -5); out.facingLow = (await view()).dialog.facing;
  await fill('input[aria-label="Facing"]', 90);
  await dlg().locator('input[aria-label="Token color"]').fill('#ff8800'); await P.waitForTimeout(200);
  await save();
});
d = await lib(); v = await view();
out.rect = profile(d, NAME);
L.observe('Choosing Rectangle showed fields ' + JSON.stringify(out.rectFields.dialog && { width: out.rectFields.dialog.width, depth: out.rectFields.dialog.depth, diameter: out.rectFields.dialog.diameter }) + '. Facing 400 settled on "' + out.facingHigh + '", -5 settled on "' + out.facingLow + '". Saved (dialog ' + JSON.stringify(v.dialog) + '): ' + JSON.stringify(out.rect && { baseShape: out.rect.baseShape, baseDiameter: out.rect.baseDiameter, baseDepth: out.rect.baseDepth, silhouette: out.rect.silhouette, facing: out.rect.facing, color: out.rect.color }) + '.');
note('Rectangle token', r.screenshot, { rect: out.rect });

r = await L.step('Edit QA Ranger again, switch Base shape back to Circle with diameter 1.25, and Save', 'Circle diameter saves and the depth is cleared', async () => {
  await openEdit(NAME);
  await tokenOpen();
  await dlg().locator('select[aria-label="Base shape"]').selectOption('circle'); await P.waitForTimeout(300);
  out.circleFields = (await view()).dialog;
  await fill('input[aria-label="Base diameter"]', 1.25);
  await save();
});
d = await lib(); v = await view();
out.circle = profile(d, NAME);
L.observe('Switching to Circle showed ' + JSON.stringify(out.circleFields && { diameter: out.circleFields.diameter, width: out.circleFields.width, depth: out.circleFields.depth }) + '. Saved: ' + JSON.stringify(out.circle && { baseShape: out.circle.baseShape, baseDiameter: out.circle.baseDiameter, baseDepth: out.circle.baseDepth ?? '(absent)', hasDepthKey: Object.prototype.hasOwnProperty.call(out.circle, 'baseDepth'), silhouette: out.circle.silhouette, facing: out.circle.facing, color: out.circle.color }) + '.');
note('Back to circle', r.screenshot, { circle: out.circle });

out.check2 = {
  rect: !!out.rect && out.rect.baseShape === 'rectangle' && out.rect.baseDiameter === 2 && out.rect.baseDepth === 1.5 && out.rect.silhouette === 2.5 && out.rect.facing === 90 && out.rect.color === '#ff8800',
  rectFields: !!out.rectFields.dialog && out.rectFields.dialog.width !== null && out.rectFields.dialog.depth !== null && out.rectFields.dialog.diameter === null,
  facingLimits: out.facingHigh === '359' && out.facingLow === '0',
  circle: !!out.circle && out.circle.baseShape === 'circle' && out.circle.baseDiameter === 1.25 && out.circle.baseDepth === undefined && !!out.circleFields && out.circleFields.depth === null && out.circleFields.diameter !== null,
};
L.assess(2, Object.values(out.check2).every(Boolean) ? 'PASSED' : 'FAILED',
  'Token appearance saves every field. Choosing Rectangle replaced "Base diameter" with "Base width" and "Base depth". Width 2, depth 1.5, silhouette 2.5, facing 90 and colour #ff8800 were stored as ' + JSON.stringify(out.rect && { baseShape: out.rect.baseShape, baseDiameter: out.rect.baseDiameter, baseDepth: out.rect.baseDepth, silhouette: out.rect.silhouette, facing: out.rect.facing, color: out.rect.color }) + '. Facing is limited to 0-359: typing 400 settled on "' + out.facingHigh + '" and typing -5 on "' + out.facingLow + '". Switching back to Circle removed the Base depth field, and saving with diameter 1.25 stored ' + JSON.stringify(out.circle && { baseShape: out.circle.baseShape, baseDiameter: out.circle.baseDiameter }) + ' with baseDepth cleared (key present: ' + (out.circle && Object.prototype.hasOwnProperty.call(out.circle, 'baseDepth')) + ').');

// ---- check 3: duplicate is independent ----------------------------------------
const before = profile(await lib(), NAME);
r = await L.step('Select QA Ranger and press Duplicate in its details', 'A "QA Ranger Copy" is created and opened for editing', async () => {
  const nameBtn = P.locator('section.library-section[aria-labelledby="library-units"] .compact-library-name').filter({ hasText: new RegExp('^' + NAME + '$') });
  if ((await nameBtn.getAttribute('aria-pressed')) !== 'true') { await L.click(nameBtn); await P.waitForTimeout(400); }
  await L.click(P.locator('section.library-section[aria-labelledby="library-units"] section.library-preview button').filter({ hasText: 'Duplicate' })); await P.waitForTimeout(900);
});
d = await lib(); v = await view();
out.copy = profile(d, NAME + ' Copy');
out.dupDialog = v.dialog;
L.observe('Duplicate: stored copy ' + JSON.stringify(out.copy && { id: out.copy.id, name: out.copy.name, baseCost: out.copy.baseCost, factionId: out.copy.factionId, tags: out.copy.tags }) + ' (original id ' + (before && before.id) + '); dialog opened ' + JSON.stringify(v.dialog && { title: v.dialog.title, name: v.dialog.name }) + '; status ' + JSON.stringify(v.status) + '.');
note('Duplicate', r.screenshot, { copy: out.copy, dialog: v.dialog });

r = await L.step('In the copy\'s Edit dialog set base cost 99, Health 3 and tags "veteran", then Save', 'Only the copy changes', async () => {
  await fill('input[aria-label="Base point cost"]', 99); await fill('input[aria-label="Health"]', 3); await fill('input[aria-label="Unit tags"]', 'veteran');
  await save();
});
d = await lib(); v = await view();
out.copyEdited = profile(d, NAME + ' Copy'); out.originalAfter = profile(d, NAME);
L.observe('Saved copy: ' + JSON.stringify(out.copyEdited && { baseCost: out.copyEdited.baseCost, health: out.copyEdited.stats[statId(d, 'Health')], tags: out.copyEdited.tags }) + '; original now ' + JSON.stringify(out.originalAfter && { baseCost: out.originalAfter.baseCost, health: out.originalAfter.stats[statId(d, 'Health')], tags: out.originalAfter.tags }) + ', identical to before the duplicate: ' + (JSON.stringify(out.originalAfter) === JSON.stringify(before)) + '; rows ' + JSON.stringify(v.rows.filter(x => x.name.startsWith(NAME))) + '.');
note('Edit copy', r.screenshot, { copy: out.copyEdited, original: out.originalAfter });

L.assess(3, (!!out.copy && out.copy.id !== before.id && out.dupDialog && out.dupDialog.title === 'Edit Unit' && out.dupDialog.name === NAME + ' Copy'
  && !!out.copyEdited && out.copyEdited.baseCost === 99 && out.copyEdited.stats[statId(d, 'Health')] === 3 && JSON.stringify(out.copyEdited.tags) === '["veteran"]'
  && JSON.stringify(out.originalAfter) === JSON.stringify(before)) ? 'PASSED' : 'FAILED',
  'Duplicate created "' + (out.copy && out.copy.name) + '" with its own id and opened it in "' + (out.dupDialog && out.dupDialog.title) + '". Changing the copy\'s base cost to 99, Health to 3 and tags to "veteran" stored ' + JSON.stringify(out.copyEdited && { baseCost: out.copyEdited.baseCost, tags: out.copyEdited.tags }) + ' on the copy only. The original QA Ranger is byte-identical to its state before duplication (' + (JSON.stringify(out.originalAfter) === JSON.stringify(before)) + '), still at 15 pts with Health 7 and tags scout, infantry.');

out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
