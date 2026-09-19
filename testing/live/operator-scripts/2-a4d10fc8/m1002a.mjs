// M10-02A - re-run of M10-02 (blocked by a harness has-locator error in the notes step).
// Fix: the Notes <details> is found with a has-locator RELATIVE to the details
// (page.locator('summary', ...)), and that exact locator is pre-flighted.
//
// Source (Inspector.tsx MarkerProperties, Controls.tsx NumberField, editor.ts patchMarker,
// persistence.ts): Position X max = board.width - w, Position Y max = board.depth - d,
// both min 0; NumberField.commit clamps to [min,max] after rounding to the step.
// Objective diameter min 0.25, max min(width - x, depth - y), and patchMarker keeps
// d = w. Zone width min 1 max width - x; Zone depth min 1 max depth - y. Notes is a
// textarea with maxLength 4000 that commits on every change; persistence asserts
// notes <= 4000. Marker color is an <input type=color>: filled, never clicked.
// Markers are chosen from Objects -> On board by board order and confirmed by id
// through their Position fields, because two Terminals and two Points of interest share names.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = { steps: [], preflight: {} };

const markers = () => P.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.draft.v1')).markers.map(m => ({ id: m.id, type: m.type, name: m.name, x: m.x, y: m.y, w: m.w, d: m.d, color: m.color, notes: m.notes })));
const ui = () => P.evaluate(() => {
  const ins = document.querySelector('.inspector');
  const val = (label) => ins?.querySelector(`input[aria-label="${label}"]`)?.value ?? null;
  const attr = (label, a) => ins?.querySelector(`input[aria-label="${label}"]`)?.getAttribute(a) ?? null;
  return {
    notice: document.querySelector('.status-notice')?.textContent ?? null,
    badge: (document.querySelector('.mode-badge')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    inspector: ins ? {
      title: (ins.querySelector('.panel-header h2')?.textContent ?? '').trim(),
      name: ins.querySelector('textarea[aria-label="Name"]')?.value ?? null,
      lines: [...ins.querySelectorAll('.property-line')].map(l => (l.querySelector('span')?.textContent ?? '').trim() + ': ' + (l.querySelector('b')?.textContent ?? '').trim()),
      x: val('Position X'), y: val('Position Y'), xMax: attr('Position X', 'max'), yMax: attr('Position Y', 'max'),
      diameter: val('Objective diameter'), diameterMin: attr('Objective diameter', 'min'), diameterMax: attr('Objective diameter', 'max'),
      zoneW: val('Zone width'), zoneWMax: attr('Zone width', 'max'), zoneD: val('Zone depth'), zoneDMax: attr('Zone depth', 'max'),
      color: val('Marker color'),
      notesLength: ins.querySelector('textarea[aria-label="Marker notes"]')?.value.length ?? null,
      notesMax: ins.querySelector('textarea[aria-label="Marker notes"]')?.getAttribute('maxlength') ?? null,
    } : null,
  };
});
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));
const objectsPanel = () => P.locator('aside[id^="workspace-panel-"]').filter({ has: P.locator('nav[aria-label="Object views"]') });
const openMarker = async (id) => {
  await h.ensurePanel('Objects panel'); await P.waitForTimeout(300);
  const tab = objectsPanel().locator('nav[aria-label="Object views"] button').filter({ hasText: 'On board' });
  if ((await tab.getAttribute('aria-pressed')) !== 'true') { await L.click(tab); await P.waitForTimeout(300); }
  const list = await markers();
  const index = list.findIndex(m => m.id === id);
  const row = objectsPanel().locator('.entity-list button').nth(index);
  const text = ((await row.textContent()) || '').trim();
  if (index < 0 || !text.includes(list[index].name)) return { index, text, ok: false };
  await L.click(row); await P.waitForTimeout(450);
  const i = (await ui()).inspector;
  return { index, text, ok: !!i && i.x === String(list[index].x) && i.y === String(list[index].y) };
};
const commit = async (label, value) => {
  const f = P.locator('.inspector').getByLabel(label, { exact: true });
  await L.click(f); await f.fill(value); await P.keyboard.press('Enter'); await P.waitForTimeout(550);
  const m = (await markers());
  return { typed: value, field: (await P.locator('.inspector').getByLabel(label, { exact: true }).inputValue()), notice: (await ui()).notice, markers: m };
};
const byId = (list, id) => list.find(m => m.id === id) ?? null;
const notesDetails = () => P.locator('.inspector details').filter({ has: P.locator('summary', { hasText: /^Notes$/ }) });

// ---------- pre-flight (selection only) ---------------------------------------
const start = await markers();
const LOOT = start.find(m => m.type === 'loot');
const OBJ = start.find(m => m.type === 'objective' && m.x === 8 && m.y === 30);
const ZONE = start.find(m => m.type === 'deployment' && m.x === 20 && m.y === 30);
const TERM = start.find(m => m.type === 'terminal' && m.x === 13 && m.y === 31);
if (!LOOT || !OBJ || !ZONE || !TERM) return { aborted: 'subjects missing', start };
if ((await ui()).badge !== 'SELECT') return { aborted: 'not in select mode' };
out.preflight.rows = {};
const probes = {};
out.preflight.rows.loot = await openMarker(LOOT.id);
for (const k of ['Position X', 'Position Y', 'Marker color']) probes[k] = await h.probe(P.locator('.inspector').getByLabel(k, { exact: true }));
probes['Name'] = await h.probe(P.locator('.inspector textarea[aria-label="Name"]'));
probes['Notes summary'] = await h.probe(P.locator('.inspector summary').filter({ hasText: /^Notes$/ }));
probes['Notes details'] = await h.probe(notesDetails());
out.preflight.notesOpen = await notesDetails().evaluate(el => el.open);
out.preflight.rows.objective = await openMarker(OBJ.id);
probes['Objective diameter'] = await h.probe(P.locator('.inspector').getByLabel('Objective diameter', { exact: true }));
out.preflight.rows.zone = await openMarker(ZONE.id);
for (const k of ['Zone width', 'Zone depth']) probes[k] = await h.probe(P.locator('.inspector').getByLabel(k, { exact: true }));
out.preflight.rows.terminal = await openMarker(TERM.id);
out.preflight.probes = probes;
if (Object.values(probes).some(v => v.count !== 1 || !v.visible) || !Object.values(out.preflight.rows).every(x => x.ok)) return { aborted: 'pre-flight failed', preflight: out.preflight };
if (JSON.stringify(await markers()) !== JSON.stringify(start)) return { aborted: 'markers changed during pre-flight' };

// ---------- the mission ------------------------------------------------------
L.startMission('M10-02A');

// ---- check 1: Name, Position X/Y with clamping, Marker color -----------------
let r = await L.step('Open the Loot cache from On board and rename it "Loot QA"', 'The new name is stored', async p => {
  out.openLoot = await openMarker(LOOT.id);
  const f = p.locator('.inspector textarea[aria-label="Name"]');
  await L.click(f); await f.fill('Loot QA'); await p.keyboard.press('Enter'); await p.waitForTimeout(550);
});
let u = await ui(), list = await markers();
out.renamed = byId(list, LOOT.id);
L.observe('Opened row ' + JSON.stringify(out.openLoot) + '. Renamed to "Loot QA" with Enter: stored ' + JSON.stringify(out.renamed) + '; inspector ' + JSON.stringify(u.inspector && { name: u.inspector.name, lines: u.inspector.lines }) + '; notice "' + u.notice + '".');
note('Rename', r.screenshot, { marker: out.renamed });

r = await L.step('Set Position X to 18 and Position Y to 33', 'The marker moves to 18,33', async () => {
  out.posX = await commit('Position X', '18');
  out.posY = await commit('Position Y', '33');
});
list = await markers(); u = await ui();
out.moved = byId(list, LOOT.id);
L.observe('Position X 18 -> field "' + out.posX.field + '", Position Y 33 -> field "' + out.posY.field + '": stored ' + JSON.stringify(out.moved && { x: out.moved.x, y: out.moved.y }) + '; field limits X max ' + u.inspector.xMax + ', Y max ' + u.inspector.yMax + '; notice "' + u.notice + '".');
note('Position', r.screenshot, { marker: out.moved, ui: u.inspector });

r = await L.step('Type 99 into Position X and -4 into Position Y', 'Both positions clamp inside the board', async () => {
  out.clampX = await commit('Position X', '99');
  out.clampY = await commit('Position Y', '-4');
});
list = await markers(); u = await ui();
out.clamped = byId(list, LOOT.id);
L.observe('Typed 99 into Position X (field settled on "' + out.clampX.field + '") and -4 into Position Y (field "' + out.clampY.field + '"): stored ' + JSON.stringify(out.clamped && { x: out.clamped.x, y: out.clamped.y, w: out.clamped.w, d: out.clamped.d }) + ' on a 36 x 36 board; notice "' + u.notice + '".');
note('Position clamp', r.screenshot, { marker: out.clamped });

r = await L.step('Set Marker color to #33ccff', 'The stored colour changes', async p => {
  out.colorBefore = byId(await markers(), LOOT.id).color;
  await p.locator('.inspector').getByLabel('Marker color', { exact: true }).fill('#33ccff');
  await p.waitForTimeout(600);
});
list = await markers(); u = await ui();
out.colored = byId(list, LOOT.id);
out.rowDot = await objectsPanel().locator('.entity-list button').nth(list.findIndex(m => m.id === LOOT.id)).locator('.color-dot').evaluate(el => getComputedStyle(el).backgroundColor).catch(() => null);
L.observe('Filled the Marker color input with #33ccff (was ' + out.colorBefore + '): stored colour ' + (out.colored && out.colored.color) + ', field "' + u.inspector.color + '", On board colour dot ' + out.rowDot + '; notice "' + u.notice + '".');
note('Colour', r.screenshot, { marker: out.colored, dot: out.rowDot });

out.check1 = {
  name: !!out.renamed && out.renamed.name === 'Loot QA',
  move: !!out.moved && out.moved.x === 18 && out.moved.y === 33,
  clamp: !!out.clamped && out.clamped.x === 35 && out.clamped.y === 0 && out.clampX.field === '35' && out.clampY.field === '0',
  color: !!out.colored && out.colored.color === '#33ccff' && u.inspector.color === '#33ccff' && out.colorBefore !== '#33ccff',
};
L.assess(1, Object.values(out.check1).every(Boolean) ? 'PASSED' : 'FAILED',
  'Name applied: the Loot cache is stored as "' + (out.renamed && out.renamed.name) + '". Position X and Y applied: 18 and 33 moved it to ' + (out.moved && out.moved.x) + ',' + (out.moved && out.moved.y) + '. Positions clamp inside the board. Typing 99 into Position X settled the field on "' + out.clampX.field + '" and stored x ' + (out.clamped && out.clamped.x) + ', which is 36 minus the 1-inch marker width. Typing -4 into Position Y settled on "' + out.clampY.field + '" and stored y ' + (out.clamped && out.clamped.y) + '. Marker color applied: filling #33ccff changed the stored colour from ' + out.colorBefore + ' to ' + (out.colored && out.colored.color) + ', and the On board colour dot now renders ' + out.rowDot + '.');

// ---- check 2: Objective diameter and Zone width/depth within limits ----------
r = await L.step('Open the Objective and set Objective diameter to 5, 10, 0.1, then back to 3', 'Valid values apply, and values beyond the limits clamp to 6 and 0.25', async () => {
  out.openObj = await openMarker(OBJ.id);
  out.diaLimits = (await ui()).inspector;
  out.dia = [];
  for (const v of ['5', '10', '0.1', '3']) { const c = await commit('Objective diameter', v); const m = byId(c.markers, OBJ.id); out.dia.push({ typed: v, field: c.field, w: m.w, d: m.d }); }
});
L.observe('Opened row ' + JSON.stringify(out.openObj) + ' (Objective at 8,30; diameter field min ' + out.diaLimits.diameterMin + ', max ' + out.diaLimits.diameterMax + '). Diameter entries -> ' + JSON.stringify(out.dia) + '.');
note('Objective diameter', r.screenshot, { dia: out.dia, limits: out.diaLimits });

r = await L.step('Open the Deployment zone and set Zone width to 8, 40, 0 and Zone depth to 4, 20, then restore 5 x 3', 'Valid sizes apply, and sizes beyond the limits clamp to the board edge or to 1', async () => {
  out.openZone = await openMarker(ZONE.id);
  out.zoneLimits = (await ui()).inspector;
  out.zone = [];
  for (const [label, v] of [['Zone width', '8'], ['Zone width', '40'], ['Zone width', '0'], ['Zone depth', '4'], ['Zone depth', '20'], ['Zone width', '5'], ['Zone depth', '3']]) {
    const c = await commit(label, v); const m = byId(c.markers, ZONE.id); out.zone.push({ label, typed: v, field: c.field, w: m.w, d: m.d });
  }
});
L.observe('Opened row ' + JSON.stringify(out.openZone) + ' (zone at 20,30; width max ' + out.zoneLimits.zoneWMax + ', depth max ' + out.zoneLimits.zoneDMax + '). Entries -> ' + JSON.stringify(out.zone) + '.');
note('Zone size', r.screenshot, { zone: out.zone, limits: out.zoneLimits });

const dia = (t) => out.dia.find(x => x.typed === t);
const zn = (l, t) => out.zone.find(x => x.label === l && x.typed === t);
out.check2 = {
  dia5: dia('5').w === 5 && dia('5').d === 5,
  diaMax: dia('10').w === 6 && dia('10').d === 6 && dia('10').field === '6',
  diaMin: dia('0.1').w === 0.25 && dia('0.1').d === 0.25,
  diaRestore: dia('3').w === 3 && dia('3').d === 3,
  zoneW: zn('Zone width', '8').w === 8 && zn('Zone width', '40').w === 16 && zn('Zone width', '0').w === 1,
  zoneD: zn('Zone depth', '4').d === 4 && zn('Zone depth', '20').d === 6,
  zoneRestore: zn('Zone depth', '3').w === 5 && zn('Zone depth', '3').d === 3,
};
L.assess(2, Object.values(out.check2).every(Boolean) ? 'PASSED' : 'FAILED',
  'Objective diameter applies within its limits and keeps the objective circular. For the objective at 8,30 the field declares min ' + out.diaLimits.diameterMin + ' and max ' + out.diaLimits.diameterMax + ', which is min(36 - 8, 36 - 30). Typing 5 stored ' + dia('5').w + ' x ' + dia('5').d + '; 10 clamped to ' + dia('10').w + ' x ' + dia('10').d + '; 0.1 clamped to ' + dia('0.1').w + ' x ' + dia('0.1').d + '; 3 restored ' + dia('3').w + ' x ' + dia('3').d + '. Width and depth moved together every time. Zone width and depth apply within theirs. For the zone at 20,30 the width max is ' + out.zoneLimits.zoneWMax + ' and the depth max ' + out.zoneLimits.zoneDMax + ', both minimum 1. Width 8 stored ' + zn('Zone width', '8').w + ', 40 clamped to ' + zn('Zone width', '40').w + ', and 0 clamped to ' + zn('Zone width', '0').w + '. Depth 4 stored ' + zn('Zone depth', '4').d + ', and 20 clamped to ' + zn('Zone depth', '20').d + '. The zone was then restored to ' + zn('Zone depth', '3').w + ' x ' + zn('Zone depth', '3').d + '.');

// ---- check 3: notes to the 4000-character cap and across a reload ------------
const BODY = (() => { let s = ''; for (let i = 1; s.length < 3990; i++) s += 'QA note ' + String(i).padStart(4, '0') + '. '; return s.slice(0, 3990); })();
const TYPED = '01234567890123456789';
const EXPECT = BODY + TYPED.slice(0, 10);
r = await L.step('Open the Terminal at 13,31, expand Notes, paste 3,990 characters, then type 20 more', 'Typing stops at the 4000-character cap and the stored note holds exactly 4000 characters', async p => {
  out.openTerm = await openMarker(TERM.id);
  const summary = p.locator('.inspector summary').filter({ hasText: /^Notes$/ });
  if (!(await notesDetails().evaluate(el => el.open))) { await L.click(summary); await p.waitForTimeout(300); }
  const area = p.locator('.inspector textarea[aria-label="Marker notes"]');
  await L.click(area);
  await area.fill(BODY);
  await p.waitForTimeout(500);
  out.afterPaste = (await area.inputValue()).length;
  await p.keyboard.press('Control+End');
  await p.keyboard.type(TYPED, { delay: 40 });
  await p.waitForTimeout(800);
  out.fieldValue = await area.inputValue();
});
list = await markers(); u = await ui();
out.stored = byId(list, TERM.id);
out.notes = { afterPaste: out.afterPaste, fieldLength: out.fieldValue.length, storedLength: out.stored ? out.stored.notes.length : null, storedMatches: !!out.stored && out.stored.notes === EXPECT, maxlength: u.inspector && u.inspector.notesMax, tail: out.fieldValue.slice(-24) };
L.observe('Opened row ' + JSON.stringify(out.openTerm) + ' and expanded Notes (maxlength ' + out.notes.maxlength + '). After pasting 3,990 characters the field held ' + out.afterPaste + '. Typing the 20 characters "' + TYPED + '" left the field at ' + out.notes.fieldLength + ' characters, ending "' + out.notes.tail + '", so only the first 10 were accepted. Stored notes length ' + out.notes.storedLength + ', equal to paste + first 10 typed characters: ' + out.notes.storedMatches + '. Notice "' + u.notice + '".');
note('Notes cap', r.screenshot, { notes: out.notes });

r = await L.step('Reload the page, then reopen the Terminal and its Notes', 'The 4000-character note survives the reload unchanged', async p => {
  await p.reload(); await p.waitForTimeout(3000);
  out.afterReloadStored = byId(await markers(), TERM.id);
  out.reopen = await openMarker(TERM.id);
  const summary = p.locator('.inspector summary').filter({ hasText: /^Notes$/ });
  if (!(await notesDetails().evaluate(el => el.open))) { await L.click(summary); await p.waitForTimeout(300); }
  out.afterReloadField = await p.locator('.inspector textarea[aria-label="Marker notes"]').inputValue();
});
out.reload = {
  storedLength: out.afterReloadStored ? out.afterReloadStored.notes.length : null,
  storedMatches: !!out.afterReloadStored && out.afterReloadStored.notes === EXPECT,
  fieldLength: out.afterReloadField.length, fieldMatches: out.afterReloadField === EXPECT,
  others: (await markers()).map(m => ({ name: m.name, x: m.x, y: m.y, w: m.w, d: m.d, color: m.color })),
};
L.observe('After the reload the stored Terminal note is ' + out.reload.storedLength + ' characters (identical to before: ' + out.reload.storedMatches + '). Reopened row ' + JSON.stringify(out.reopen) + ': the Notes field shows ' + out.reload.fieldLength + ' characters, identical: ' + out.reload.fieldMatches + '. Marker set after reload: ' + JSON.stringify(out.reload.others) + '.');
note('Notes after reload', r.screenshot, { reload: out.reload });

L.assess(3, (out.notes.maxlength === '4000' && out.notes.afterPaste === 3990 && out.notes.fieldLength === 4000 && out.notes.storedLength === 4000 && out.notes.storedMatches
  && out.reload.storedMatches && out.reload.fieldMatches && out.reload.fieldLength === 4000) ? 'PASSED' : 'FAILED',
  'Marker notes accept text up to the cap and no further. The field declares maxlength ' + out.notes.maxlength + '. A 3,990-character paste was accepted in full (' + out.notes.afterPaste + '). Typing 20 more characters on the keyboard stopped at exactly ' + out.notes.fieldLength + ': only the first 10 were accepted, and the field ends "' + out.notes.tail + '". The stored note is ' + out.notes.storedLength + ' characters and byte-identical to the paste plus those 10 characters (' + out.notes.storedMatches + '). After a full page reload the stored note is still ' + out.reload.storedLength + ' characters and identical (' + out.reload.storedMatches + '), and the reopened Notes field shows the same ' + out.reload.fieldLength + ' characters (' + out.reload.fieldMatches + ').');

out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
