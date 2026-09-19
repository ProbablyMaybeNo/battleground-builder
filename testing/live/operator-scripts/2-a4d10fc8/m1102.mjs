// M11-02 - Stats lifecycle and validation.
//
// Source: ContentPanel.tsx saveEditing -> save -> parseContentJSON; a validation error
// becomes FormError (role=alert, tabIndex -1, focused on each attempt) inside the dialog,
// and the dialog stays open with its draft. content.ts parseStat refuses an empty name
// ("$.stats[i].name: expected a non-empty string") and min > max ("$.stats[i]: min must
// be less than or equal to max"). There is NO domain bound at +/-1,000,000: that limit
// exists only as the Minimum/Maximum NumberField min/max, which clamps on blur. The third
// clause of check 2 is therefore expected not to raise an alert; it is exercised exactly
// as written and recorded faithfully (HOLD protocol) rather than assumed.
// remove('stats') refuses a stat referenced by any profile, equipment modifier or weapon
// check, and removes an unused one with no confirmation. A unit profile created after a
// stat stores a value for every stat, so creating one makes the stats "used".
const L = ctx.live, P = ctx.live.page, h = ctx.h;
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = { steps: [], preflight: {} };

const library = () => P.evaluate(async () => new Promise((resolve) => {
  const req = indexedDB.open('nexus.content.v1');
  req.onsuccess = () => { const db = req.result;
    const g = db.transaction('content').objectStore('content').get('library');
    g.onsuccess = () => { db.close(); const d = g.result && g.result.document; resolve(d ? { stats: d.stats.map(s => ({ id: s.id, name: s.name, min: s.min, max: s.max })), profiles: d.profiles.map(p => ({ name: p.name, stats: Object.keys(p.stats) })) } : null); };
    g.onerror = () => { db.close(); resolve({ error: 'read failed' }); }; };
  req.onerror = () => resolve({ error: 'open failed' });
}));
const view = () => P.evaluate(() => {
  const dlg = document.querySelector('dialog.authoring-dialog[open]');
  const section = [...document.querySelectorAll('section.library-section')].find(s => !s.hidden);
  const active = document.activeElement;
  return {
    rows: section ? [...section.querySelectorAll('.compact-library-row')].map(r => (r.querySelector('.compact-library-name')?.textContent ?? '').trim() + ' ' + (r.querySelector('.compact-library-summary')?.textContent ?? '').trim()) : null,
    dialog: dlg ? {
      title: dlg.getAttribute('aria-label'),
      name: dlg.querySelector('textarea[aria-label="Stat name"]')?.value ?? null,
      min: dlg.querySelector('input[aria-label="Minimum"]')?.value ?? null,
      max: dlg.querySelector('input[aria-label="Maximum"]')?.value ?? null,
      alert: dlg.querySelector('[role="alert"]')?.textContent ?? null,
      alertFocused: !!active && active.getAttribute('role') === 'alert' && dlg.contains(active),
    } : null,
    panelAlert: [...document.querySelectorAll('aside[id^="workspace-panel-"] p.hazard-note[role="alert"]')].map(p => (p.textContent || '').trim()),
    status: [...document.querySelectorAll('aside[id^="workspace-panel-"] p.hint[role="status"]')].map(p => (p.textContent || '').trim()).filter(t => !/yet\. Use|No matches/.test(t)),
  };
});
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));
const cat = (name) => P.locator('nav[aria-label="Library categories"] button').filter({ hasText: new RegExp('^' + name + '\\b') });
const dlg = () => P.locator('dialog.authoring-dialog[open]');
const dialogButton = (text) => dlg().locator('.button-pair').filter({ has: P.locator('button', { hasText: /^Close$/ }) }).locator('button', { hasText: new RegExp('^' + text + '$') });
const setText = async (label, value) => { const f = dlg().locator(`textarea[aria-label="${label}"]`); await L.click(f); await f.fill(value); await P.keyboard.press('Tab'); await P.waitForTimeout(150); };
const setNumber = async (label, value) => { const f = dlg().locator(`input[aria-label="${label}"]`); await L.click(f); await f.fill(String(value)); await P.keyboard.press('Tab'); await P.waitForTimeout(200); };
const saveDialog = async () => { await L.click(dialogButton('Save')); await P.waitForTimeout(900); };
const dialogs = [];
const onDialog = (d) => { dialogs.push(d.type() + ': ' + d.message()); d.dismiss().catch(() => {}); };

// ---------- pre-flight (no library change) --------------------------------------
const start = await library();
out.start = start;
if (!start || JSON.stringify(start.stats.map(s => s.name)) !== '["Search alpha","Search beta"]' || start.profiles.length) return { aborted: 'library precondition differs', start };
await h.ensurePanel('Library panel'); await P.waitForTimeout(500);
const probes = {};
probes.statsCat = await h.probe(cat('Stats'));
probes.unitsCat = await h.probe(cat('Units'));
await L.click(cat('Stats')); await P.waitForTimeout(400);
probes.newStat = await h.probe(P.locator('button[aria-label="New Stat"]'));
probes.deleteBeta = await h.probe(P.locator('button[aria-label="Delete Search beta"]'));
probes.deleteAlpha = await h.probe(P.locator('button[aria-label="Delete Search alpha"]'));
await L.click(cat('Units')); await P.waitForTimeout(400);
probes.newUnit = await h.probe(P.locator('button[aria-label="New Unit"]'));
// The New Unit dialog is deliberately not opened here: closing it would keep a draft whose
// stat values reference "Search beta", which this mission deletes before creating the unit.
await L.click(cat('Stats')); await P.waitForTimeout(400);
await L.click(P.locator('button[aria-label="New Stat"]')); await P.waitForTimeout(600);
for (const k of ['Stat name']) probes[k] = await h.probe(dlg().locator(`textarea[aria-label="${k}"]`));
for (const k of ['Minimum', 'Maximum']) probes[k] = await h.probe(dlg().locator(`input[aria-label="${k}"]`));
probes.statSave = await h.probe(dialogButton('Save'));
probes.statClose = await h.probe(dialogButton('Close'));
if (probes.statClose.count === 1) { await L.click(dialogButton('Close')); await P.waitForTimeout(600); }
out.preflight.probes = probes;
out.preflight.after = { view: await view(), library: await library() };
if (Object.values(probes).some(v => v.count !== 1 || !v.visible) || out.preflight.after.view.dialog || JSON.stringify(out.preflight.after.library) !== JSON.stringify(start)) return { aborted: 'pre-flight failed', preflight: out.preflight };

// ---------- the mission ------------------------------------------------------
L.startMission('M11-02');

// ---- check 1: create Health 0-20, then edit its name and range ------------------
let r = await L.step('In Stats press New Stat, enter "Health" with Minimum 0 and Maximum 20, and Save', 'Health 0–20 is created', async () => {
  await L.click(P.locator('button[aria-label="New Stat"]')); await P.waitForTimeout(600);
  out.newTitle = (await view()).dialog?.title ?? null;
  await setText('Stat name', 'Health'); await setNumber('Minimum', 0); await setNumber('Maximum', 20);
  await saveDialog();
});
let v = await view(), lib = await library();
out.created = lib.stats.find(s => s.name === 'Health') ?? null;
L.observe('Dialog "' + out.newTitle + '" saved: dialog open afterwards ' + JSON.stringify(v.dialog) + '; Stats rows ' + JSON.stringify(v.rows) + '; stored ' + JSON.stringify(out.created) + '; status ' + JSON.stringify(v.status) + '.');
note('Create Health', r.screenshot, { created: out.created, rows: v.rows });

r = await L.step('Edit Health: rename it "Vitality" and set Minimum 1 and Maximum 25, then Save', 'The same stat now reads Vitality 1–25', async () => {
  await L.click(P.locator('button[aria-label="Edit Health"]')); await P.waitForTimeout(600);
  out.editOpened = (await view()).dialog;
  await setText('Stat name', 'Vitality'); await setNumber('Minimum', 1); await setNumber('Maximum', 25);
  await saveDialog();
});
v = await view(); lib = await library();
out.edited = out.created ? lib.stats.find(s => s.id === out.created.id) ?? null : null;
L.observe('Edit dialog opened as ' + JSON.stringify(out.editOpened) + '. After Save: stat with the same id is ' + JSON.stringify(out.edited) + '; rows ' + JSON.stringify(v.rows) + '; stat count ' + lib.stats.length + '.');
note('Edit Health', r.screenshot, { edited: out.edited, rows: v.rows });

L.assess(1, (!!out.created && out.created.min === 0 && out.created.max === 20 && out.newTitle === 'New Stat'
  && !!out.edited && out.edited.name === 'Vitality' && out.edited.min === 1 && out.edited.max === 25 && out.editOpened && out.editOpened.title === 'Edit Stat'
  && out.editOpened.name === 'Health' && lib.stats.length === 3 && v.rows.includes('Vitality 1–25')) ? 'PASSED' : 'FAILED',
  'New Stat opened "' + out.newTitle + '" and saved "Health" with range ' + (out.created && out.created.min + '–' + out.created.max) + '. Edit opened "' + (out.editOpened && out.editOpened.title) + '" pre-filled with ' + JSON.stringify(out.editOpened && { name: out.editOpened.name, min: out.editOpened.min, max: out.editOpened.max }) + '. Renaming to "Vitality" with range 1–25 updated the same stat id in place: stored ' + JSON.stringify(out.edited) + ', row "Vitality 1–25", and the stat count stayed at ' + lib.stats.length + '.');

// ---- check 2: refusals with a focused alert, draft kept -------------------------
const beforeRefusals = await library();
r = await L.step('Press New Stat, clear the name, and Save', 'Refused with a focused alert; the dialog and draft stay', async () => {
  await L.click(P.locator('button[aria-label="New Stat"]')); await P.waitForTimeout(600);
  await setText('Stat name', ''); await saveDialog();
});
v = await view(); lib = await library();
out.emptyName = { dialog: v.dialog, unchanged: JSON.stringify(lib) === JSON.stringify(beforeRefusals) };
L.observe('Saved with an empty name: dialog ' + JSON.stringify(v.dialog) + '; library unchanged: ' + out.emptyName.unchanged + '.');
note('Empty name refused', r.screenshot, out.emptyName);

r = await L.step('In the same dialog enter "Range test" with Minimum 10 and Maximum 5, and Save', 'Refused with a focused alert; the invalid values stay for correction', async () => {
  await setText('Stat name', 'Range test'); await setNumber('Minimum', 10); await setNumber('Maximum', 5); await saveDialog();
});
v = await view(); lib = await library();
out.minMax = { dialog: v.dialog, unchanged: JSON.stringify(lib) === JSON.stringify(beforeRefusals) };
L.observe('Saved with Minimum 10 and Maximum 5: dialog ' + JSON.stringify(v.dialog) + '; library unchanged: ' + out.minMax.unchanged + '.');
note('Min greater than max refused', r.screenshot, out.minMax);

r = await L.step('In the same dialog type -5000000 into Minimum and 5000000 into Maximum, then Save', 'A value past ±1,000,000 is refused with a focused alert and the draft is kept', async () => {
  await setNumber('Minimum', -5000000);
  out.minField = (await view()).dialog?.min ?? null;
  await setNumber('Maximum', 5000000);
  out.maxField = (await view()).dialog?.max ?? null;
  out.alertBeforeSave = (await view()).dialog?.alert ?? null;
  await saveDialog();
});
v = await view(); lib = await library();
out.bounds = { minField: out.minField, maxField: out.maxField, alertBeforeSave: out.alertBeforeSave, dialogAfter: v.dialog, stored: lib.stats.find(s => s.name === 'Range test') ?? null, unchanged: JSON.stringify(lib) === JSON.stringify(beforeRefusals), status: v.status };
L.observe('Typed -5000000 into Minimum: the field settled on "' + out.minField + '". Typed 5000000 into Maximum: the field settled on "' + out.maxField + '". The alert still on screen before saving was the earlier one: "' + out.alertBeforeSave + '". After Save: dialog ' + JSON.stringify(v.dialog) + '; stored "Range test" ' + JSON.stringify(out.bounds.stored) + '; library unchanged: ' + out.bounds.unchanged + '; status ' + JSON.stringify(v.status) + '.');
note('Values past one million', r.screenshot, out.bounds);

const alertOk = (d, re) => !!d && re.test(d.alert || '') && d.alertFocused === true;
out.check2 = {
  emptyName: alertOk(out.emptyName.dialog, /name: expected a non-empty string/) && out.emptyName.dialog.title === 'New Stat' && out.emptyName.dialog.name === '' && out.emptyName.unchanged,
  minMax: alertOk(out.minMax.dialog, /min must be less than or equal to max/) && out.minMax.dialog.name === 'Range test' && out.minMax.dialog.min === '10' && out.minMax.dialog.max === '5' && out.minMax.unchanged,
  beyondMillion: !!out.bounds.dialogAfter && /1,?000,?000|range|limit/i.test(out.bounds.dialogAfter.alert || '') && out.bounds.dialogAfter.alertFocused && out.bounds.unchanged,
};
const clampedAndSaved = !out.bounds.dialogAfter && out.bounds.minField === '-1000000' && out.bounds.maxField === '1000000' && !!out.bounds.stored && out.bounds.stored.min === -1000000 && out.bounds.stored.max === 1000000;
L.assess(2, Object.values(out.check2).every(Boolean) ? 'PASSED' : 'FAILED',
  'Empty name: Save was refused with the focused alert "' + (out.emptyName.dialog && out.emptyName.dialog.alert) + '" (focused ' + (out.emptyName.dialog && out.emptyName.dialog.alertFocused) + '). The "New Stat" dialog stayed open with the draft, and the library was unchanged. Minimum greater than maximum: Save was refused with the focused alert "' + (out.minMax.dialog && out.minMax.dialog.alert) + '" (focused ' + (out.minMax.dialog && out.minMax.dialog.alertFocused) + '). The dialog kept "Range test", 10 and 5 for correction, and the library was unchanged. Value past ±1,000,000: ' + (clampedAndSaved
    ? 'NOT refused with an alert. Typing -5000000 and 5000000 clamped the fields to "' + out.bounds.minField + '" and "' + out.bounds.maxField + '" as soon as focus left them. The draft was then valid, so Save closed the dialog and stored "Range test" at -1000000 to 1000000. ⚠️ HOLD, plan mismatch suspected, not attributed to the app: content.ts has no ±1,000,000 rule. The limit exists only as the Minimum/Maximum fields\' declared min/max, which NumberField enforces by clamping, so no out-of-range value can reach validation through the UI. The check wording assumed an alert. Two of the three refusal clauses behave as written, and the third does not, so this check is recorded FAILED pending clearance.'
    : 'observed ' + JSON.stringify(out.bounds) + '.'));

// ---- check 3: delete unused immediately; used stat refused -----------------------
r = await L.step('Delete the unused stat "Search beta" with its trash button', 'It disappears immediately with no confirmation', async () => {
  P.on('dialog', onDialog);
  await L.click(P.locator('button[aria-label="Delete Search beta"]')); await P.waitForTimeout(900);
  P.off('dialog', onDialog);
});
v = await view(); lib = await library();
out.unused = { rows: v.rows, stored: lib.stats.map(s => s.name), nativeDialogs: [...dialogs], modal: v.dialog, status: v.status, alerts: v.panelAlert };
L.observe('Pressed Delete Search beta: rows now ' + JSON.stringify(v.rows) + '; stored stats ' + JSON.stringify(out.unused.stored) + '; native dialogs raised ' + JSON.stringify(out.unused.nativeDialogs) + '; authoring dialog ' + JSON.stringify(v.dialog) + '; status ' + JSON.stringify(v.status) + '; alerts ' + JSON.stringify(v.panelAlert) + '.');
note('Delete unused stat', r.screenshot, out.unused);

r = await L.step('Setup: in Units create a profile "Stat user", which stores a value for every stat', 'A unit profile now references the stats', async () => {
  await L.click(cat('Units')); await P.waitForTimeout(400);
  await L.click(P.locator('button[aria-label="New Unit"]')); await P.waitForTimeout(700);
  await setText('Profile name', 'Stat user');
  await saveDialog();
});
v = await view(); lib = await library();
out.profile = { rows: v.rows, profiles: lib.profiles, statIds: lib.stats.map(s => s.id), dialog: v.dialog };
L.observe('Created unit profile: rows ' + JSON.stringify(v.rows) + '; stored profiles ' + JSON.stringify(lib.profiles.map(p => p.name + ' with ' + p.stats.length + ' stat values')) + ' against ' + lib.stats.length + ' stats; dialog ' + JSON.stringify(v.dialog) + '.');
note('Setup profile', r.screenshot, out.profile);

r = await L.step('Back in Stats, try to delete "Search alpha", which the profile now uses', 'The delete is refused with the reason', async () => {
  await L.click(cat('Stats')); await P.waitForTimeout(400);
  await L.click(P.locator('button[aria-label="Delete Search alpha"]')); await P.waitForTimeout(900);
});
v = await view(); lib = await library();
out.used = { rows: v.rows, stored: lib.stats.map(s => s.name), alerts: v.panelAlert };
L.observe('Pressed Delete Search alpha: rows ' + JSON.stringify(v.rows) + '; stored stats ' + JSON.stringify(out.used.stored) + '; alert ' + JSON.stringify(v.panelAlert) + '.');
note('Delete used stat refused', r.screenshot, out.used);

L.assess(3, (!out.unused.stored.includes('Search beta') && !out.unused.rows.some(x => x.startsWith('Search beta')) && out.unused.nativeDialogs.length === 0 && !out.unused.modal
  && out.profile.profiles.some(p => p.name === 'Stat user' && out.profile.statIds.every(id => p.stats.includes(id)))
  && out.used.stored.includes('Search alpha') && out.used.alerts.includes('This stat is used by a profile, equipment item, or weapon check. Remove those references first.')) ? 'PASSED' : 'FAILED',
  'Deleting the unused stat "Search beta" removed it immediately. As the check asked to record, there was no confirmation: no native dialog, no authoring dialog, and it was gone from both the list and storage at once (' + JSON.stringify(out.unused.stored) + ', status ' + JSON.stringify(out.unused.status) + '). A unit profile "Stat user" was then created as recorded setup; it stores a value for every stat. Trying to delete "Search alpha", now referenced by that profile, was refused with the alert "' + (out.used.alerts[0] || 'NONE') + '", and the stat remains (' + JSON.stringify(out.used.stored) + ').');

out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
