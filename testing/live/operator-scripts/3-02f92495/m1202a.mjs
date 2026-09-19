// M12-02A - re-run of M12-02, which was BLOCKED by an operator error: renaming a slot moves
// it to the END of the slots object, so fixed row indices shift. Each rename now resolves the
// row by reading the current slot names first.
//
// Subject: unit profile "QA Ranger Copy" (base cost 99, tags veteran, no slots, no loadout).
// Source (EquipmentEditor.tsx UnitLoadoutEditor): "Add slot capacity" adds "slot N" with
// capacity 1; each row has a "Slot name" textarea, a "<name> capacity" NumberField and a
// "Remove <name> slot" button. "Add loadout item" appends equipment[0] with quantity 1 and is
// disabled when the library has no equipment; each row has "Loadout item N", "Quantity for
// item N" and "Remove <item> from loadout". The preview shows profileCost and
// profileStatBonuses, or "Unavailable until valid" when either throws.
// Two clauses need conditions the normal flow cannot reach, so both are built through the UI:
//  * no equipment at all: the library is exported, an equipment-free copy of that export is
//    imported, the button is observed, and the original export is imported back.
//  * an invalid loadout: profileCost only throws on a missing equipment reference, so a draft
//    is left holding an item (Close keeps drafts), that equipment is deleted, and the draft is
//    reopened.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const fs = await import('node:fs'); const path = await import('node:path');
const SCRATCH = 'C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/a4d10fc8-6aa3-4486-a186-8d9b1058e052/scratchpad';
const out = { steps: [], preflight: {} };
const SUBJECT = 'QA Ranger Copy';

const lib = () => P.evaluate(async () => new Promise((resolve) => { const req = indexedDB.open('nexus.content.v1'); req.onsuccess = () => { const db = req.result; const g = db.transaction('content').objectStore('content').get('library'); g.onsuccess = () => { db.close(); resolve(g.result.document); }; }; }));
const subject = (d) => d.profiles.find(p => p.name === SUBJECT) ?? null;
const equipName = (d, id) => (d.equipment || []).find(e => e.id === id)?.name ?? '(missing ' + id.slice(0, 8) + ')';
const loadoutOf = (d) => { const p = subject(d); return p ? (p.loadout || []).map(x => equipName(d, x.equipmentId) + ' x' + x.quantity) : null; };
const dlg = () => P.locator('dialog.authoring-dialog[open]');
const dialogButton = (text) => dlg().locator('.button-pair').filter({ has: P.locator('button', { hasText: /^Close$/ }) }).locator('button', { hasText: new RegExp('^' + text + '$') });
const view = () => P.evaluate(() => {
  const d = document.querySelector('dialog.authoring-dialog[open]');
  const preview = d?.querySelector('section[aria-label="Loadout preview"]');
  return {
    dialog: d ? { title: d.getAttribute('aria-label'), alert: d.querySelector('[role="alert"]')?.textContent ?? null } : null,
    slotSummary: d ? ([...d.querySelectorAll('summary')].map(s => (s.textContent || '').trim()).find(t => /^Slot capacities/.test(t)) ?? null) : null,
    loadoutSummary: d ? ([...d.querySelectorAll('summary')].map(s => (s.textContent || '').trim()).find(t => /^Loadout/.test(t)) ?? null) : null,
    slotNames: d ? [...d.querySelectorAll('textarea[aria-label="Slot name"]')].map(t => t.value) : [],
    capacities: d ? [...d.querySelectorAll('input')].filter(i => / capacity$/.test(i.getAttribute('aria-label') || '')).map(i => i.getAttribute('aria-label') + '=' + i.value) : [],
    items: d ? [...d.querySelectorAll('select')].filter(s => /^Loadout item /.test(s.getAttribute('aria-label') || '')).map(s => s.getAttribute('aria-label') + '=' + (s.selectedOptions[0]?.textContent ?? '(none)')) : [],
    quantities: d ? [...d.querySelectorAll('input')].filter(i => /^Quantity for item /.test(i.getAttribute('aria-label') || '')).map(i => i.getAttribute('aria-label') + '=' + i.value) : [],
    addItemDisabled: d ? ([...d.querySelectorAll('button')].find(b => /Add loadout item/.test(b.textContent || ''))?.disabled ?? null) : null,
    loadoutHint: d ? ([...d.querySelectorAll('p.hint')].map(p => (p.textContent || '').trim()).find(t => /No equipment assigned/.test(t)) ?? null) : null,
    preview: preview ? [...preview.querySelectorAll('.property-line')].map(l => (l.querySelector('span')?.textContent ?? '').trim() + ': ' + (l.querySelector('b')?.textContent ?? '').trim()) : null,
    status: [...document.querySelectorAll('aside[id^="workspace-panel-"] p.hint[role="status"]')].map(p => (p.textContent || '').trim()).filter(t => !/yet\. Use|No matches/.test(t)),
    panelAlert: [...document.querySelectorAll('aside[id^="workspace-panel-"] p.hazard-note[role="alert"]')].map(p => (p.textContent || '').trim()),
  };
});
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));
const cat = (name) => P.locator('nav[aria-label="Library categories"] button').filter({ hasText: new RegExp('^' + name + '\\b') });
const openEdit = async (name) => { await L.click(P.locator(`button[aria-label="Edit ${name}"]`)); await P.waitForTimeout(900); };
const openDetails = async (re) => { const d = dlg().locator('details').filter({ has: P.locator('summary', { hasText: re }) }).first(); if (!(await d.evaluate(el => el.open))) { await L.click(d.locator('summary')); await P.waitForTimeout(300); } };
const setValue = async (loc, value) => { await L.click(loc); await loc.fill(String(value)); await P.keyboard.press('Tab'); await P.waitForTimeout(250); };
const save = async () => { await L.click(dialogButton('Save')); await P.waitForTimeout(1000); };
const close = async () => { await L.click(dialogButton('Close')); await P.waitForTimeout(700); };
const filesDetails = () => P.locator('details.library-files');
const openFiles = async () => { await h.ensurePanel('Library panel'); await P.waitForTimeout(400); if (!(await filesDetails().evaluate(el => el.open))) { await L.click(filesDetails().locator('summary')); await P.waitForTimeout(300); } };
const downloads = () => fs.readdirSync(L.directory).filter(f => /-nexus-content-library\.json$/.test(f));

// ---------- pre-flight --------------------------------------------------------
const d0 = await lib();
const s0 = subject(d0);
if (!s0 || s0.baseCost !== 99 || Object.keys(s0.slots || {}).length || (s0.loadout || []).length || (d0.equipment || []).length !== 4) return { aborted: 'precondition differs', subject: s0 && { slots: s0.slots, loadout: s0.loadout, baseCost: s0.baseCost } };
await h.ensurePanel('Library panel'); await P.waitForTimeout(500);
await L.click(cat('Units')); await P.waitForTimeout(400);
const probes = { edit: await h.probe(P.locator(`button[aria-label="Edit ${SUBJECT}"]`)) };
await openEdit(SUBJECT);
await openDetails(/^Slot capacities/);
probes.addSlot = await h.probe(dlg().locator('button', { hasText: 'Add slot capacity' }));
probes.addItem = await h.probe(dlg().locator('button', { hasText: 'Add loadout item' }));
probes.preview = await h.probe(dlg().locator('section[aria-label="Loadout preview"]'));
probes.close = await h.probe(dialogButton('Close'));
out.preflight.before = await view();
await close();
await L.click(cat('Equipment')); await P.waitForTimeout(400);
probes.newEquipment = await h.probe(P.locator('button[aria-label="New equipment"]'));
await L.click(cat('Units')); await P.waitForTimeout(300);
out.preflight.probes = probes;
if (Object.values(probes).some(v => v.count !== 1 || !v.visible) || JSON.stringify(await lib()) !== JSON.stringify(d0)) return { aborted: 'pre-flight failed', preflight: out.preflight };

// ---------- the mission ------------------------------------------------------
L.startMission('M12-02A');

// ---- check 1: slot capacities add, rename, save and remove ----------------------
let r = await L.step('Edit QA Ranger Copy: add three slot capacities, name them body, hand and spare, set 2, 3 and 1, then Save', 'Three slots save with their capacities', async () => {
  await openEdit(SUBJECT);
  await openDetails(/^Slot capacities/);
  for (let i = 0; i < 3; i++) { await L.click(dlg().locator('button', { hasText: 'Add slot capacity' })); await P.waitForTimeout(400); }
  out.afterAdd = await view();
  // Renaming moves a slot to the end of the object, so resolve the row for each rename.
  out.renames = [];
  for (const [from, to] of [['slot 1', 'body'], ['slot 2', 'hand'], ['slot 3', 'spare']]) {
    const names = (await view()).slotNames;
    const index = names.indexOf(from);
    out.renames.push({ from, to, index, names });
    if (index >= 0) await setValue(dlg().locator('textarea[aria-label="Slot name"]').nth(index), to);
  }
  out.renamedNames = (await view()).slotNames;
  for (const [name, capacity] of [['body', 2], ['hand', 3], ['spare', 1]]) await setValue(dlg().locator(`input[aria-label="${name} capacity"]`), capacity);
  out.beforeSlotSave = await view();
  await save();
});
let d = await lib(), v = await view();
out.slots = subject(d).slots;
L.observe('Three presses of Add slot capacity created ' + JSON.stringify(out.afterAdd.slotNames) + ' with ' + JSON.stringify(out.afterAdd.capacities) + '. After renaming and setting capacities the dialog showed ' + JSON.stringify(out.beforeSlotSave.slotNames) + ' / ' + JSON.stringify(out.beforeSlotSave.capacities) + ' (summary "' + out.beforeSlotSave.slotSummary + '"). Saved slots: ' + JSON.stringify(out.slots) + '; status ' + JSON.stringify(v.status) + '.');
note('Add slots', r.screenshot, { slots: out.slots });

r = await L.step('Edit again and remove the spare slot, then Save', 'Only body and hand remain', async () => {
  await openEdit(SUBJECT);
  await openDetails(/^Slot capacities/);
  await L.click(dlg().locator('button[aria-label="Remove spare slot"]')); await P.waitForTimeout(500);
  out.afterRemove = await view();
  await save();
});
d = await lib(); v = await view();
out.slotsAfterRemove = subject(d).slots;
L.observe('After removing the spare row the dialog showed ' + JSON.stringify(out.afterRemove.slotNames) + ' / ' + JSON.stringify(out.afterRemove.capacities) + ' (summary "' + out.afterRemove.slotSummary + '"). Saved slots: ' + JSON.stringify(out.slotsAfterRemove) + '.');
note('Remove slot', r.screenshot, { slots: out.slotsAfterRemove });

const sameSlots = (a, b) => JSON.stringify(Object.entries(a || {}).sort()) === JSON.stringify(Object.entries(b).sort());
L.assess(1, (sameSlots(out.slots, { body: 2, hand: 3, spare: 1 }) && sameSlots(out.slotsAfterRemove, { body: 2, hand: 3 })
  && out.afterAdd.slotNames.length === 3 && out.afterRemove.slotNames.length === 2) ? 'PASSED' : 'FAILED',
  'Slot capacities add, save and remove. Renaming moves a row to the end of the list, so each rename resolved its row first: ' + JSON.stringify(out.renames.map(x => x.from + ' -> ' + x.to + ' at index ' + x.index)) + ', ending as ' + JSON.stringify(out.renamedNames) + '. Three presses of Add slot capacity created rows ' + JSON.stringify(out.afterAdd.slotNames) + ', each at capacity 1. Renaming them to body, hand and spare and setting 2, 3 and 1 stored exactly ' + JSON.stringify(out.slots) + ', so each capacity number saved. Removing the spare row left ' + JSON.stringify(out.afterRemove.slotNames) + ' in the dialog and stored ' + JSON.stringify(out.slotsAfterRemove) + '. The details summary tracked the count, reading "' + out.afterRemove.slotSummary + '".');

// ---- check 2 (add) + check 3 (valid preview) ------------------------------------
r = await L.step('Edit QA Ranger Copy: add two loadout items, Light armor x2 and Training rifle x3, read the preview, then Save', 'Both items save with their quantities and the preview totals them', async () => {
  await openEdit(SUBJECT);
  await openDetails(/^Loadout/);
  await L.click(dlg().locator('button', { hasText: 'Add loadout item' })); await P.waitForTimeout(500);
  out.firstItem = await view();
  await dlg().locator('select[aria-label="Loadout item 1"]').selectOption({ label: 'Light armor · armor' }); await P.waitForTimeout(300);
  await setValue(dlg().locator('input[aria-label="Quantity for item 1"]'), 2);
  await L.click(dlg().locator('button', { hasText: 'Add loadout item' })); await P.waitForTimeout(500);
  await dlg().locator('select[aria-label="Loadout item 2"]').selectOption({ label: 'Training rifle · weapon' }); await P.waitForTimeout(300);
  await setValue(dlg().locator('input[aria-label="Quantity for item 2"]'), 3);
  out.beforeItemSave = await view();
  await save();
});
d = await lib(); v = await view();
out.loadout = loadoutOf(d);
L.observe('First Add loadout item inserted ' + JSON.stringify(out.firstItem.items) + ' at ' + JSON.stringify(out.firstItem.quantities) + '. After choosing both items the dialog showed ' + JSON.stringify(out.beforeItemSave.items) + ' / ' + JSON.stringify(out.beforeItemSave.quantities) + ' with preview ' + JSON.stringify(out.beforeItemSave.preview) + ' (summary "' + out.beforeItemSave.loadoutSummary + '"). Saved loadout: ' + JSON.stringify(out.loadout) + '; status ' + JSON.stringify(v.status) + '.');
note('Add loadout items', r.screenshot, { loadout: out.loadout, preview: out.beforeItemSave.preview });

r = await L.step('Edit again and remove Training rifle from the loadout, then Save', 'Only Light armor remains and the preview drops by its cost', async () => {
  await openEdit(SUBJECT);
  await openDetails(/^Loadout/);
  await L.click(dlg().locator('button[aria-label="Remove Training rifle from loadout"]')); await P.waitForTimeout(500);
  out.afterItemRemove = await view();
  await save();
});
d = await lib();
out.loadoutAfterRemove = loadoutOf(d);
L.observe('After removing the rifle row the dialog showed ' + JSON.stringify(out.afterItemRemove.items) + ' / ' + JSON.stringify(out.afterItemRemove.quantities) + ' with preview ' + JSON.stringify(out.afterItemRemove.preview) + '. Saved loadout: ' + JSON.stringify(out.loadoutAfterRemove) + '.');
note('Remove loadout item', r.screenshot, { loadout: out.loadoutAfterRemove, preview: out.afterItemRemove.preview });

// ---- check 2 (disabled with no equipment): export, import a stripped copy, restore ----
const beforeExport = new Set(downloads());
r = await L.step('Export the library, then import a copy of that export with every equipment item and loadout removed', 'The library temporarily has no equipment', async () => {
  await openFiles();
  await L.click(filesDetails().locator('button', { hasText: 'Export JSON' })); await P.waitForTimeout(2500);
  const made = downloads().filter(f => !beforeExport.has(f));
  out.exportFile = made.length ? path.join(L.directory, made[0]) : null;
  if (!out.exportFile) return;
  const original = JSON.parse(fs.readFileSync(out.exportFile, 'utf8'));
  const stripped = { ...original, equipment: [], profiles: original.profiles.map(p => ({ ...p, loadout: [] })) };
  out.strippedFile = path.join(SCRATCH, 'm1202-no-equipment.json');
  fs.writeFileSync(out.strippedFile, JSON.stringify(stripped, null, 2));
  await P.locator('input[aria-label="Import content JSON"]').setInputFiles(out.strippedFile); await P.waitForTimeout(1800);
});
d = await lib(); v = await view();
out.stripped = { equipment: (d.equipment || []).length, status: v.status, alerts: v.panelAlert, exportFile: out.exportFile && path.basename(out.exportFile) };
L.observe('Exported ' + out.stripped.exportFile + ' and imported an equipment-free copy: the library now holds ' + out.stripped.equipment + ' equipment items; status ' + JSON.stringify(v.status) + '; alerts ' + JSON.stringify(v.panelAlert) + '.');
note('Strip equipment', r.screenshot, out.stripped);

r = await L.step('Open New Unit and look at Add loadout item with no equipment in the library', 'The button is disabled and the loadout is empty', async () => {
  await L.click(cat('Units')); await P.waitForTimeout(400);
  await L.click(P.locator('button[aria-label="New Unit"]')); await P.waitForTimeout(900);
  await openDetails(/^Loadout/);
  out.noEquipment = await view();
  await close();
});
L.observe('With no equipment in the library the New Unit dialog showed Add loadout item disabled: ' + (out.noEquipment.addItemDisabled) + ', hint "' + out.noEquipment.loadoutHint + '", items ' + JSON.stringify(out.noEquipment.items) + ', preview ' + JSON.stringify(out.noEquipment.preview) + '.');
note('Add loadout item disabled', r.screenshot, { noEquipment: out.noEquipment });

r = await L.step('Import the exported library again to restore it', 'Equipment and the saved loadout come back', async () => {
  await openFiles();
  await P.locator('input[aria-label="Import content JSON"]').setInputFiles(out.exportFile); await P.waitForTimeout(1800);
});
d = await lib(); v = await view();
const exported = JSON.parse(fs.readFileSync(out.exportFile, 'utf8'));
out.restored = { equipment: (d.equipment || []).length, loadout: loadoutOf(d), identicalToExport: JSON.stringify(d) === JSON.stringify(exported), status: v.status };
L.observe('Re-imported the export: equipment ' + out.restored.equipment + ', subject loadout ' + JSON.stringify(out.restored.loadout) + ', library byte-identical to the export: ' + out.restored.identicalToExport + '; status ' + JSON.stringify(v.status) + '.');
note('Restore library', r.screenshot, out.restored);

L.assess(2, (JSON.stringify(out.loadout) === '["Light armor x2","Training rifle x3"]' && JSON.stringify(out.loadoutAfterRemove) === '["Light armor x2"]'
  && out.firstItem.items.length === 1 && out.afterItemRemove.items.length === 1
  && out.noEquipment.addItemDisabled === true && out.noEquipment.loadoutHint === 'No equipment assigned to this unit.'
  && out.restored.identicalToExport) ? 'PASSED' : 'FAILED',
  'Loadout items add with quantity and remove. The first Add loadout item inserted the library\'s first item, and after choosing Light armor x2 and Training rifle x3 the profile stored ' + JSON.stringify(out.loadout) + '. Removing the rifle row stored ' + JSON.stringify(out.loadoutAfterRemove) + '. "Add loadout item" is disabled when no equipment exists: the library was exported, an equipment-free copy of that export was imported (equipment ' + out.stripped.equipment + '), and the New Unit dialog then showed the button disabled (' + out.noEquipment.addItemDisabled + ') with "' + out.noEquipment.loadoutHint + '". Importing the export again restored the library byte-identically (' + out.restored.identicalToExport + ') with its equipment and the saved loadout ' + JSON.stringify(out.restored.loadout) + '.');

// ---- check 3: preview totals, and "Unavailable until valid" -------------------------
r = await L.step('Create equipment "Loadout probe", add it to QA Ranger Copy\'s loadout, and Close the dialog without saving', 'The draft holds an item that is not saved on the profile', async () => {
  await L.click(cat('Equipment')); await P.waitForTimeout(400);
  await L.click(P.locator('button[aria-label="New equipment"]')); await P.waitForTimeout(800);
  const f = dlg().locator('textarea[aria-label="Item name"]'); await L.click(f); await f.fill('Loadout probe'); await P.keyboard.press('Tab');
  await save();
  await L.click(cat('Units')); await P.waitForTimeout(400);
  await openEdit(SUBJECT);
  await openDetails(/^Loadout/);
  await L.click(dlg().locator('button', { hasText: 'Add loadout item' })); await P.waitForTimeout(500);
  await dlg().locator('select[aria-label="Loadout item 2"]').selectOption({ label: 'Loadout probe · equipment' }); await P.waitForTimeout(300);
  out.withProbe = await view();
  await close();
});
d = await lib();
out.probeDraft = { storedLoadout: loadoutOf(d), preview: out.withProbe.preview, items: out.withProbe.items };
L.observe('Created equipment "Loadout probe" and added it as a second loadout row: dialog items ' + JSON.stringify(out.withProbe.items) + ', preview ' + JSON.stringify(out.withProbe.preview) + '. Closed without saving, so the stored loadout is still ' + JSON.stringify(out.probeDraft.storedLoadout) + ' while the draft keeps the row.');
note('Draft with probe item', r.screenshot, out.probeDraft);

r = await L.step('Delete the Loadout probe equipment, then reopen Edit QA Ranger Copy', 'The kept draft now references missing equipment and the preview reports it', async () => {
  await L.click(cat('Equipment')); await P.waitForTimeout(400);
  await L.click(P.locator('button[aria-label="Delete Loadout probe"]')); await P.waitForTimeout(800);
  out.afterDelete = await view();
  await L.click(cat('Units')); await P.waitForTimeout(400);
  await openEdit(SUBJECT);
  await openDetails(/^Loadout/);
  out.invalid = await view();
});
L.observe('Deleted the Loadout probe equipment (panel alerts ' + JSON.stringify(out.afterDelete.panelAlert) + ', status ' + JSON.stringify(out.afterDelete.status) + '). Reopening the kept draft shows items ' + JSON.stringify(out.invalid.items) + ' and preview ' + JSON.stringify(out.invalid.preview) + '.');
note('Invalid loadout preview', r.screenshot, { invalid: out.invalid });

r = await L.step('Remove the missing item from the loadout and Save', 'The preview returns to a number and the profile saves', async () => {
  out.removeLabels = await dlg().locator('button[aria-label*="from loadout"]').evaluateAll(list => list.map(b => b.getAttribute('aria-label')));
  await L.click(dlg().locator('button[aria-label*="from loadout"]').nth(1)); await P.waitForTimeout(500);
  out.afterFix = await view();
  await save();
});
d = await lib(); v = await view();
out.final = { loadout: loadoutOf(d), preview: out.afterFix.preview, dialog: v.dialog, status: v.status };
L.observe('Remove buttons available: ' + JSON.stringify(out.removeLabels) + '. After removing the missing row the preview read ' + JSON.stringify(out.afterFix.preview) + '; saving stored loadout ' + JSON.stringify(out.final.loadout) + ' (dialog ' + JSON.stringify(v.dialog) + ', status ' + JSON.stringify(v.status) + ').');
note('Fixed loadout', r.screenshot, out.final);

const line = (lines, key) => (lines || []).find(x => x.startsWith(key + ': ')) ?? null;
out.check3 = {
  totals: line(out.beforeItemSave.preview, 'Total points') === 'Total points: 124' && line(out.beforeItemSave.preview, 'Stat bonuses') === 'Stat bonuses: Armor +2',
  afterRemove: line(out.afterItemRemove.preview, 'Total points') === 'Total points: 109',
  unavailable: line(out.invalid.preview, 'Total points') === 'Total points: Unavailable until valid',
  recovered: line(out.afterFix.preview, 'Total points') === 'Total points: 109' && JSON.stringify(out.final.loadout) === '["Light armor x2"]',
};
L.assess(3, Object.values(out.check3).every(Boolean) ? 'PASSED' : 'FAILED',
  'The Loadout preview totals points and stat bonuses. With base cost 99 plus Light armor x2 and Training rifle x3 at 5 points each it read ' + JSON.stringify(out.beforeItemSave.preview) + ', which is 99 + 10 + 15 = 124, and the bonuses line summed Light armor\'s Armor +1 across quantity 2. After the rifle was removed it read ' + JSON.stringify(out.afterItemRemove.preview) + '. It reports "Unavailable until valid" for an invalid loadout: a draft holding the "Loadout probe" item was kept by Close, that equipment was then deleted, and reopening the draft showed ' + JSON.stringify(out.invalid.preview) + ' with the row still listed as ' + JSON.stringify(out.invalid.items) + '. Removing the missing row restored ' + JSON.stringify(out.afterFix.preview) + ' and the profile saved with ' + JSON.stringify(out.final.loadout) + '.');

out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
