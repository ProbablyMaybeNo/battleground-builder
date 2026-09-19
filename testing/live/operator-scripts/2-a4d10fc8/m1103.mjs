// M11-03 - Factions lifecycle.
//
// Source: ContentPanel.tsx FactionsEditor (textarea "Faction name", input[type=color]
// "Faction color"), remove('factions') refuses when any profile.factionId or
// team.factionId references it with "This faction is used by a unit or team. Remove
// those references first." (panel role=alert), and otherwise removes it; a successful
// removal goes through persistDraft, which clears the alert. The unused delete is
// therefore run between the two refused deletes so the second alert is provably fresh.
// A team with an empty roster is valid (content.ts parseTeam), so a team reference can
// be built without units.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = { steps: [], preflight: {} };

const library = () => P.evaluate(async () => new Promise((resolve) => {
  const req = indexedDB.open('nexus.content.v1');
  req.onsuccess = () => { const db = req.result;
    const g = db.transaction('content').objectStore('content').get('library');
    g.onsuccess = () => { db.close(); const d = g.result && g.result.document; resolve(d ? { factions: (d.factions || []).map(f => ({ id: f.id, name: f.name, color: f.color })), profiles: d.profiles.map(p => ({ name: p.name, factionId: p.factionId ?? null })), teams: d.teams.map(t => ({ name: t.name, factionId: t.factionId ?? null, units: t.units.length })) } : null); };
    g.onerror = () => { db.close(); resolve({ error: 'read failed' }); }; };
  req.onerror = () => resolve({ error: 'open failed' });
}));
const view = () => P.evaluate(() => {
  const dlg = document.querySelector('dialog.authoring-dialog[open]');
  const section = [...document.querySelectorAll('section.library-section')].find(s => !s.hidden);
  return {
    rows: section ? [...section.querySelectorAll('.compact-library-row')].map(r => (r.querySelector('.compact-library-name')?.textContent ?? '').trim() + ' ' + (r.querySelector('.compact-library-summary')?.textContent ?? '').trim()) : null,
    dialog: dlg ? { title: dlg.getAttribute('aria-label'), name: dlg.querySelector('textarea[aria-label="Faction name"]')?.value ?? null, color: dlg.querySelector('input[aria-label="Faction color"]')?.value ?? null, alert: dlg.querySelector('[role="alert"]')?.textContent ?? null } : null,
    panelAlert: [...document.querySelectorAll('aside[id^="workspace-panel-"] p.hazard-note[role="alert"]')].map(p => (p.textContent || '').trim()),
    status: [...document.querySelectorAll('aside[id^="workspace-panel-"] p.hint[role="status"]')].map(p => (p.textContent || '').trim()).filter(t => !/yet\. Use|No matches/.test(t)),
  };
});
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));
const cat = (name) => P.locator('nav[aria-label="Library categories"] button').filter({ hasText: new RegExp('^' + name + '\\b') });
const dlg = () => P.locator('dialog.authoring-dialog[open]');
const dialogButton = (text) => dlg().locator('.button-pair').filter({ has: P.locator('button', { hasText: /^Close$/ }) }).locator('button', { hasText: new RegExp('^' + text + '$') });
const setText = async (label, value) => { const f = dlg().locator(`textarea[aria-label="${label}"]`); await L.click(f); await f.fill(value); await P.keyboard.press('Tab'); await P.waitForTimeout(150); };
const saveDialog = async () => { await L.click(dialogButton('Save')); await P.waitForTimeout(900); };
const faction = async (name, color) => {
  await L.click(P.locator('button[aria-label="New Faction"]')); await P.waitForTimeout(600);
  await setText('Faction name', name);
  await dlg().locator('input[aria-label="Faction color"]').fill(color); await P.waitForTimeout(200);
  await saveDialog();
};

// ---------- pre-flight (no library change) --------------------------------------
const start = await library();
out.start = start;
if (!start || start.factions.length || start.teams.length || JSON.stringify(start.profiles.map(p => p.name)) !== '["Stat user"]') return { aborted: 'library precondition differs', start };
await h.ensurePanel('Library panel'); await P.waitForTimeout(500);
const probes = {};
for (const c of ['Factions', 'Units', 'Teams']) probes[c] = await h.probe(cat(c));
await L.click(cat('Factions')); await P.waitForTimeout(400);
probes.newFaction = await h.probe(P.locator('button[aria-label="New Faction"]'));
await L.click(cat('Teams')); await P.waitForTimeout(400);
probes.newTeam = await h.probe(P.locator('button[aria-label="New Team"]'));
await L.click(cat('Units')); await P.waitForTimeout(400);
probes.editStatUser = await h.probe(P.locator('button[aria-label="Edit Stat user"]'));
await L.click(cat('Factions')); await P.waitForTimeout(400);
// The faction dialog is safe to open and close: its closed draft is reused by the first New Faction.
await L.click(P.locator('button[aria-label="New Faction"]')); await P.waitForTimeout(600);
probes.factionName = await h.probe(dlg().locator('textarea[aria-label="Faction name"]'));
probes.factionColor = await h.probe(dlg().locator('input[aria-label="Faction color"]'));
probes.save = await h.probe(dialogButton('Save'));
probes.close = await h.probe(dialogButton('Close'));
if (probes.close.count === 1) { await L.click(dialogButton('Close')); await P.waitForTimeout(600); }
out.preflight.probes = probes;
out.preflight.after = { dialog: (await view()).dialog, library: await library() };
if (Object.values(probes).some(v => v.count !== 1 || !v.visible) || out.preflight.after.dialog || JSON.stringify(out.preflight.after.library) !== JSON.stringify(start)) return { aborted: 'pre-flight failed', preflight: out.preflight };

// ---------- the mission ------------------------------------------------------
L.startMission('M11-03');

// ---- check 1: create with name and colour, then edit both ------------------------
let r = await L.step('In Factions press New Faction, name it "Red Legion" with colour #cc2222, and Save', 'The faction is saved with that name and colour', async () => { await faction('Red Legion', '#cc2222'); });
let v = await view(), lib = await library();
out.created = lib.factions.find(f => f.name === 'Red Legion') ?? null;
L.observe('Saved: stored ' + JSON.stringify(out.created) + '; rows ' + JSON.stringify(v.rows) + '; dialog ' + JSON.stringify(v.dialog) + '; status ' + JSON.stringify(v.status) + '.');
note('Create faction', r.screenshot, { created: out.created, rows: v.rows });

r = await L.step('Edit Red Legion: rename it "Crimson Legion", set colour #aa1144, and Save', 'The same faction changes name and colour', async () => {
  await L.click(P.locator('button[aria-label="Edit Red Legion"]')); await P.waitForTimeout(600);
  out.editOpened = (await view()).dialog;
  await setText('Faction name', 'Crimson Legion');
  await dlg().locator('input[aria-label="Faction color"]').fill('#aa1144'); await P.waitForTimeout(200);
  await saveDialog();
});
v = await view(); lib = await library();
out.edited = out.created ? lib.factions.find(f => f.id === out.created.id) ?? null : null;
L.observe('Edit dialog opened as ' + JSON.stringify(out.editOpened) + '. After Save the same id is ' + JSON.stringify(out.edited) + '; rows ' + JSON.stringify(v.rows) + '; faction count ' + lib.factions.length + '.');
note('Edit faction', r.screenshot, { edited: out.edited, rows: v.rows });

L.assess(1, (!!out.created && out.created.color === '#cc2222' && !!out.editOpened && out.editOpened.title === 'Edit Faction' && out.editOpened.name === 'Red Legion' && out.editOpened.color === '#cc2222'
  && !!out.edited && out.edited.name === 'Crimson Legion' && out.edited.color === '#aa1144' && lib.factions.length === 1 && v.rows.includes('Crimson Legion #aa1144')) ? 'PASSED' : 'FAILED',
  'New Faction saved "Red Legion" with colour ' + (out.created && out.created.color) + '. Edit opened "' + (out.editOpened && out.editOpened.title) + '" pre-filled with ' + JSON.stringify(out.editOpened && { name: out.editOpened.name, color: out.editOpened.color }) + '. Changing both fields updated the same faction id in place to ' + JSON.stringify(out.edited) + ', shown as the row "Crimson Legion #aa1144", with the faction count still ' + lib.factions.length + '.');

// ---- setup for checks 2 and 3 ----------------------------------------------------
r = await L.step('Setup: create factions "Blue Order" (#2255cc) and "Green Watch" (#22aa55)', 'Three factions exist', async () => { await faction('Blue Order', '#2255cc'); await faction('Green Watch', '#22aa55'); });
v = await view(); lib = await library();
L.observe('Setup factions saved: stored ' + JSON.stringify(lib.factions.map(f => f.name + ' ' + f.color)) + '; rows ' + JSON.stringify(v.rows) + '.');
note('Setup factions', r.screenshot, { factions: lib.factions });

const ids = Object.fromEntries(lib.factions.map(f => [f.name, f.id]));
r = await L.step('Setup: give unit profile "Stat user" the Crimson Legion faction, and create team "Faction team" with the Blue Order faction', 'Crimson Legion is used by a unit and Blue Order by a team', async () => {
  await L.click(cat('Units')); await P.waitForTimeout(400);
  await L.click(P.locator('button[aria-label="Edit Stat user"]')); await P.waitForTimeout(700);
  await dlg().locator('select[aria-label="Unit faction"]').selectOption({ label: 'Crimson Legion' }); await P.waitForTimeout(200);
  await saveDialog();
  out.afterUnit = (await view()).dialog;
  await L.click(cat('Teams')); await P.waitForTimeout(400);
  await L.click(P.locator('button[aria-label="New Team"]')); await P.waitForTimeout(700);
  await setText('Team name', 'Faction team');
  await dlg().locator('select[aria-label="Team faction"]').selectOption({ label: 'Blue Order' }); await P.waitForTimeout(200);
  await saveDialog();
  out.afterTeam = (await view()).dialog;
});
lib = await library();
out.refs = { profiles: lib.profiles, teams: lib.teams, dialogs: [out.afterUnit, out.afterTeam] };
L.observe('References stored: profiles ' + JSON.stringify(lib.profiles) + ', teams ' + JSON.stringify(lib.teams) + ' (Crimson Legion id ' + ids['Crimson Legion'] + ', Blue Order id ' + ids['Blue Order'] + '); dialogs left open ' + JSON.stringify(out.refs.dialogs) + '.');
note('Setup references', r.screenshot, out.refs);

// ---- check 2 (unit reference), check 3, check 2 (team reference) ---------------------
r = await L.step('In Factions try to delete Crimson Legion, which the unit profile uses', 'Refused with the reason', async () => {
  await L.click(cat('Factions')); await P.waitForTimeout(400);
  await L.click(P.locator('button[aria-label="Delete Crimson Legion"]')); await P.waitForTimeout(800);
});
v = await view(); lib = await library();
out.unitRef = { alerts: v.panelAlert, stored: lib.factions.map(f => f.name) };
L.observe('Delete Crimson Legion: alert ' + JSON.stringify(v.panelAlert) + '; factions still stored ' + JSON.stringify(out.unitRef.stored) + '.');
note('Unit-referenced refused', r.screenshot, out.unitRef);

r = await L.step('Delete Green Watch, which nothing uses', 'It is removed', async () => {
  await L.click(P.locator('button[aria-label="Delete Green Watch"]')); await P.waitForTimeout(800);
});
v = await view(); lib = await library();
out.unused = { alerts: v.panelAlert, stored: lib.factions.map(f => f.name), rows: v.rows, status: v.status };
L.observe('Delete Green Watch: factions stored ' + JSON.stringify(out.unused.stored) + '; rows ' + JSON.stringify(v.rows) + '; status ' + JSON.stringify(v.status) + '; alerts now ' + JSON.stringify(v.panelAlert) + ' (the earlier refusal alert is cleared by a successful change).');
note('Unused faction deleted', r.screenshot, out.unused);

L.assess(3, (!out.unused.stored.includes('Green Watch') && !out.unused.rows.some(x => x.startsWith('Green Watch')) && out.unused.stored.length === 2 && out.unused.status.includes('Template removed.')) ? 'PASSED' : 'FAILED',
  'The unused faction "Green Watch" deleted: it left both the list and storage (factions now ' + JSON.stringify(out.unused.stored) + '), and the notice read ' + JSON.stringify(out.unused.status) + '. The successful change also cleared the earlier refusal alert (alerts now ' + JSON.stringify(out.unused.alerts) + ').');

r = await L.step('Try to delete Blue Order, which the team uses', 'Refused with the reason', async () => {
  await L.click(P.locator('button[aria-label="Delete Blue Order"]')); await P.waitForTimeout(800);
});
v = await view(); lib = await library();
out.teamRef = { alerts: v.panelAlert, stored: lib.factions.map(f => f.name) };
L.observe('Delete Blue Order: alert ' + JSON.stringify(v.panelAlert) + ' (fresh: the alert list was ' + JSON.stringify(out.unused.alerts) + ' just before); factions still stored ' + JSON.stringify(out.teamRef.stored) + '.');
note('Team-referenced refused', r.screenshot, out.teamRef);

const reason = 'This faction is used by a unit or team. Remove those references first.';
L.assess(2, (out.refs.profiles.some(p => p.name === 'Stat user' && p.factionId === ids['Crimson Legion']) && out.refs.teams.some(t => t.name === 'Faction team' && t.factionId === ids['Blue Order'])
  && out.unitRef.alerts.includes(reason) && out.unitRef.stored.includes('Crimson Legion')
  && out.unused.alerts.length === 0 && out.teamRef.alerts.includes(reason) && out.teamRef.stored.includes('Blue Order')) ? 'PASSED' : 'FAILED',
  'Both kinds of reference block deletion with the reason. With unit profile "Stat user" set to Crimson Legion, deleting Crimson Legion was refused with "' + (out.unitRef.alerts[0] || 'NONE') + '", and the faction stayed stored. With team "Faction team" set to Blue Order, deleting Blue Order was refused with the same reason, and it stayed stored as well. That alert was freshly raised: the list of alerts was empty just before, after the successful Green Watch deletion.');

out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
