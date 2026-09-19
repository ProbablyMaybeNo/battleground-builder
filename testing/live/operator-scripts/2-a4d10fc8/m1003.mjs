// M10-03 - Objects list, duplicate and delete.
//
// Source: Panels.tsx ObjectsPanel keeps its Add / On board tab in component state
// (useState('add')), so it resets whenever the panel unmounts; each On board row
// sets mode select and select([id]) with aria-pressed reflecting the selection.
// editor.ts duplicate() copies selected markers to the first free offset (radius 1,
// east first) as "<name> copy" and selects the copy; deleteSelected removes by id;
// undo() restores the previous board snapshot and clears the selection.
// The delete subject is the Terminal at 13,31 carrying the 4,000-character note from
// M10-02A, so "restores exactly" covers rich content, not just position.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = { steps: [], preflight: {} };

const markers = () => P.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.draft.v1')).markers.map(m => ({ id: m.id, type: m.type, name: m.name, x: m.x, y: m.y, w: m.w, d: m.d, color: m.color, notesLength: m.notes.length, notesHash: [...m.notes].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) })));
const ui = () => P.evaluate(() => {
  const ins = document.querySelector('.inspector');
  const panel = [...document.querySelectorAll('aside[id^="workspace-panel-"]')].find(a => a.querySelector('nav[aria-label="Object views"]'));
  return {
    notice: document.querySelector('.status-notice')?.textContent ?? null,
    badge: (document.querySelector('.mode-badge')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    panelOpen: !!panel,
    tabs: panel ? [...panel.querySelectorAll('nav[aria-label="Object views"] button')].map(b => (b.textContent || '').trim() + '=' + b.getAttribute('aria-pressed')) : null,
    rowsPressed: panel ? [...panel.querySelectorAll('.entity-list button')].map(b => b.getAttribute('aria-pressed')) : null,
    inspector: ins ? {
      title: (ins.querySelector('.panel-header h2')?.textContent ?? '').trim(),
      name: ins.querySelector('textarea[aria-label="Name"]')?.value ?? null,
      x: ins.querySelector('input[aria-label="Position X"]')?.value ?? null,
      y: ins.querySelector('input[aria-label="Position Y"]')?.value ?? null,
    } : null,
    undoEnabled: !document.querySelector('button[aria-label="Undo"]')?.disabled,
  };
});
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));
const objectsPanel = () => P.locator('aside[id^="workspace-panel-"]').filter({ has: P.locator('nav[aria-label="Object views"]') });
const onBoardTab = () => objectsPanel().locator('nav[aria-label="Object views"] button').filter({ hasText: 'On board' });
const showOnBoard = async () => {
  await h.ensurePanel('Objects panel'); await P.waitForTimeout(300);
  if ((await onBoardTab().getAttribute('aria-pressed')) !== 'true') { await L.click(onBoardTab()); await P.waitForTimeout(300); }
};
const row = (i) => objectsPanel().locator('.entity-list button').nth(i);
const selectByIndex = async (i) => { await showOnBoard(); await L.click(row(i)); await P.waitForTimeout(400); };
const commitField = async (label, value) => {
  const f = P.locator('.inspector').getByLabel(label, { exact: true });
  await L.click(f); await f.fill(value); await P.keyboard.press('Enter'); await P.waitForTimeout(500);
};
const sig = (m) => m ? [m.type, m.name, m.x, m.y, m.w, m.d, m.color, m.notesLength, m.notesHash].join('|') : null;

// ---------- pre-flight (selection only) ---------------------------------------
const start = await markers();
out.start = start.map(m => m.name + '@' + m.x + ',' + m.y);
const POI = start.find(m => m.type === 'poi' && m.x === 15 && m.y === 31);
const TERM = start.find(m => m.type === 'terminal' && m.x === 13 && m.y === 31 && m.notesLength === 4000);
if (start.length !== 7 || !POI || !TERM) return { aborted: 'marker precondition differs', start: out.start };
if ((await ui()).badge !== 'SELECT') return { aborted: 'not in select mode' };
await showOnBoard();
const probes = { rows: { count: await objectsPanel().locator('.entity-list button').count() } };
await selectByIndex(start.findIndex(m => m.id === POI.id));
out.preflight.poiInspector = (await ui()).inspector;
probes.duplicate = await h.probe(P.locator('.inspector .inspector-actions button').filter({ hasText: 'Duplicate' }));
probes.delete = await h.probe(P.locator('.inspector .inspector-actions button').filter({ hasText: 'Delete' }));
probes.undo = await h.probe(P.locator('button[aria-label="Undo"]'));
probes.objectsToggle = await h.probe(P.getByRole('button', { name: 'Toggle Objects panel', exact: true }));
out.preflight.probes = probes;
if (probes.rows.count !== 7 || ['duplicate', 'delete', 'undo', 'objectsToggle'].some(k => probes[k].count !== 1 || !probes[k].visible)
  || !out.preflight.poiInspector || out.preflight.poiInspector.x !== '15' || out.preflight.poiInspector.y !== '31') return { aborted: 'pre-flight failed', preflight: out.preflight };
if (JSON.stringify(await markers()) !== JSON.stringify(start)) return { aborted: 'markers changed during pre-flight' };

// ---------- the mission ------------------------------------------------------
L.startMission('M10-03');

// ---- check 1: the list selects each marker; the view resets to Add ------------
out.selections = [];
let r = await L.step('Open Objects > On board and select each of the seven markers in turn', 'Each row selects its own marker and is the only row marked pressed', async () => {
  for (let i = 0; i < start.length; i++) {
    await selectByIndex(i);
    const u = await ui();
    out.selections.push({ i, expected: start[i].name + '@' + start[i].x + ',' + start[i].y, inspector: u.inspector && (u.inspector.name + '@' + u.inspector.x + ',' + u.inspector.y), title: u.inspector && u.inspector.title, pressed: u.rowsPressed, badge: u.badge });
  }
});
out.selections.forEach(s => { s.ok = s.inspector === s.expected && s.title === 'Board object' && s.pressed.filter(p => p === 'true').length === 1 && s.pressed[s.i] === 'true' && s.badge === 'SELECT'; });
L.observe('Selected all seven rows in board order: ' + JSON.stringify(out.selections.map(s => s.i + ': expected ' + s.expected + ', inspector "' + s.title + '" ' + s.inspector + ', pressed row ' + s.pressed.indexOf('true') + ' of ' + s.pressed.length + ' -> ' + (s.ok ? 'OK' : 'MISMATCH'))) + '.');
note('List selects each marker', r.screenshot, { selections: out.selections });

r = await L.step('Close the Objects panel from the rail and open it again', 'The panel reopens on the Add view', async () => {
  out.tabsBeforeClose = (await ui()).tabs;
  await h.ensurePanelClosed('Objects panel'); await P.waitForTimeout(400);
  out.closed = (await ui()).panelOpen;
  await h.ensurePanel('Objects panel'); await P.waitForTimeout(400);
});
out.tabsReopened = (await ui()).tabs;
L.observe('Tabs before closing ' + JSON.stringify(out.tabsBeforeClose) + '; panel open after the rail toggle: ' + out.closed + '; tabs after reopening ' + JSON.stringify(out.tabsReopened) + '.');
note('Reopen resets to Add', r.screenshot, { before: out.tabsBeforeClose, after: out.tabsReopened });

L.assess(1, (out.selections.length === 7 && out.selections.every(s => s.ok) && out.tabsBeforeClose.some(t => /^On board.*=true$/.test(t))
  && out.closed === false && out.tabsReopened.some(t => t === 'Add=true') && out.tabsReopened.some(t => /^On board.*=false$/.test(t))) ? 'PASSED' : 'FAILED',
  'Every one of the seven On board rows selected its own marker. The inspector opened "Board object" with the matching name and position each time, the clicked row was the only one with aria-pressed=true, and the editor stayed in SELECT: ' + JSON.stringify(out.selections.map(s => s.expected + (s.ok ? ' OK' : ' MISMATCH'))) + '. The view resets when the panel reopens. With On board active (' + JSON.stringify(out.tabsBeforeClose) + '), closing the panel from the rail and reopening it showed ' + JSON.stringify(out.tabsReopened) + ', back on Add.');

// ---- check 2: Duplicate is independent; Delete removes one --------------------
let before = await markers();
r = await L.step('Select the Point of interest at 15,31 and press Duplicate', 'A "Point of interest copy" is created nearby and selected', async p => {
  await selectByIndex(before.findIndex(m => m.id === POI.id));
  await L.click(p.locator('.inspector .inspector-actions button').filter({ hasText: 'Duplicate' }));
  await p.waitForTimeout(600);
});
let after = await markers(), u = await ui();
out.copy = after.find(m => !before.some(b => b.id === m.id)) ?? null;
out.dupNotice = u.notice;
L.observe('Pressed Duplicate on the Point of interest: new marker ' + JSON.stringify(out.copy && { name: out.copy.name, x: out.copy.x, y: out.copy.y, w: out.copy.w, d: out.copy.d, color: out.copy.color }) + '; markers ' + before.length + ' -> ' + after.length + '; inspector now ' + JSON.stringify(u.inspector) + '; notice "' + u.notice + '".');
note('Duplicate', r.screenshot, { copy: out.copy, ui: u });

r = await L.step('Rename the copy "POI copy edited" and set its Position Y to 34', 'Only the copy changes; the original stays at 15,31', async p => {
  const f = p.locator('.inspector textarea[aria-label="Name"]');
  await L.click(f); await f.fill('POI copy edited'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  await commitField('Position Y', '34');
});
after = await markers();
out.copyEdited = out.copy ? after.find(m => m.id === out.copy.id) : null;
out.poiAfterEdit = after.find(m => m.id === POI.id);
L.observe('Copy now ' + JSON.stringify(out.copyEdited && { name: out.copyEdited.name, x: out.copyEdited.x, y: out.copyEdited.y }) + '; original ' + JSON.stringify(out.poiAfterEdit && { name: out.poiAfterEdit.name, x: out.poiAfterEdit.x, y: out.poiAfterEdit.y }) + ', signature unchanged: ' + (sig(out.poiAfterEdit) === sig(POI)) + '.');
note('Edit copy', r.screenshot, { copy: out.copyEdited, original: out.poiAfterEdit });

before = await markers();
r = await L.step('Select the Terminal at 13,31, which carries a 4,000-character note, and press Delete', 'Only that Terminal is removed', async p => {
  await selectByIndex(before.findIndex(m => m.id === TERM.id));
  out.deleteTarget = (await ui()).inspector;
  if (out.deleteTarget && out.deleteTarget.x === '13' && out.deleteTarget.y === '31') {
    await L.click(p.locator('.inspector .inspector-actions button').filter({ hasText: 'Delete' }));
    await p.waitForTimeout(600);
    out.deleteClicked = true;
  }
});
after = await markers(); u = await ui();
out.del = { clicked: !!out.deleteClicked, removed: before.filter(m => !after.some(a => a.id === m.id)).map(m => m.name + '@' + m.x + ',' + m.y), added: after.filter(m => !before.some(b => b.id === m.id)).length, count: before.length + ' -> ' + after.length, notice: u.notice, inspectorOpen: !!u.inspector, othersSame: before.filter(m => m.id !== TERM.id).every(m => sig(after.find(a => a.id === m.id)) === sig(m)) };
L.observe('The inspector confirmed ' + JSON.stringify(out.deleteTarget) + ' before Delete was pressed (' + out.del.clicked + '). Removed ' + JSON.stringify(out.del.removed) + ', added ' + out.del.added + ', markers ' + out.del.count + '; every other marker unchanged: ' + out.del.othersSame + '; inspector open: ' + out.del.inspectorOpen + '; notice "' + u.notice + '".');
note('Delete', r.screenshot, { del: out.del });

out.check2 = {
  copy: !!out.copy && out.copy.name === 'Point of interest copy' && out.copy.type === 'poi' && out.copy.id !== POI.id && out.copy.x === 16 && out.copy.y === 31 && /duplicated/.test(out.dupNotice || ''),
  independent: !!out.copyEdited && out.copyEdited.name === 'POI copy edited' && out.copyEdited.y === 34 && sig(out.poiAfterEdit) === sig(POI),
  deleteOne: out.del.clicked && out.del.removed.length === 1 && out.del.removed[0] === 'Terminal@13,31' && out.del.added === 0 && out.del.othersSame && !out.del.inspectorOpen,
};
L.assess(2, Object.values(out.check2).every(Boolean) ? 'PASSED' : 'FAILED',
  'Duplicate created a separate marker: "' + (out.copy && out.copy.name) + '" with its own id at ' + (out.copy && out.copy.x) + ',' + (out.copy && out.copy.y) + ', one inch east of the original, with the notice "' + out.dupNotice + '". It is independent. Renaming it "POI copy edited" and moving it to y 34 changed only the copy (now ' + (out.copyEdited && out.copyEdited.name + ' at ' + out.copyEdited.x + ',' + out.copyEdited.y) + '), and the original Point of interest is unchanged at 15,31 with the same name, size and colour. Delete removed exactly one marker, the Terminal at 13,31 (' + JSON.stringify(out.del.removed) + ', markers ' + out.del.count + '), after its inspector confirmed the position. It added nothing, left every other marker unchanged, closed the inspector, and reported "' + out.del.notice + '".');

// ---- check 3: Undo restores the deleted marker exactly once --------------------
const afterDelete = await markers();
r = await L.step('Press Undo once', 'The deleted Terminal returns exactly once, note included', async p => {
  await L.click(p.locator('button[aria-label="Undo"]'));
  await p.waitForTimeout(700);
});
after = await markers(); u = await ui();
out.undo = {
  count: afterDelete.length + ' -> ' + after.length,
  termCount: after.filter(m => m.id === TERM.id).length,
  termSame: sig(after.find(m => m.id === TERM.id)) === sig(TERM),
  sameAsBeforeDelete: JSON.stringify(after) === JSON.stringify(before),
  notice: u.notice,
};
L.observe('Pressed Undo once: markers ' + out.undo.count + '; Terminal id present ' + out.undo.termCount + ' time(s); its type, name, position, size, colour and 4,000-character note identical to the original: ' + out.undo.termSame + '; whole marker list identical to just before the delete: ' + out.undo.sameAsBeforeDelete + '; notice "' + u.notice + '".');
note('Undo', r.screenshot, { undo: out.undo });

r = await L.step('Reload the page and recount the markers', 'The restored Terminal persists once with no duplicates', async p => {
  await p.reload(); await p.waitForTimeout(3000);
});
after = await markers();
out.reload = {
  count: after.length, uniqueIds: new Set(after.map(m => m.id)).size,
  termCount: after.filter(m => m.id === TERM.id).length, termSame: sig(after.find(m => m.id === TERM.id)) === sig(TERM),
  terminalsAt1331: after.filter(m => m.type === 'terminal' && m.x === 13 && m.y === 31).length,
  list: after.map(m => m.name + '@' + m.x + ',' + m.y),
};
L.observe('After a reload the board holds ' + out.reload.count + ' markers with ' + out.reload.uniqueIds + ' unique ids; the restored Terminal id appears ' + out.reload.termCount + ' time(s), identical including its note: ' + out.reload.termSame + '; Terminals at 13,31: ' + out.reload.terminalsAt1331 + '. Markers: ' + JSON.stringify(out.reload.list) + '.');
note('Reload', r.screenshot, { reload: out.reload });

L.assess(3, (out.undo.termCount === 1 && out.undo.termSame && out.undo.sameAsBeforeDelete && out.undo.notice === 'Undone'
  && out.reload.count === 8 && out.reload.uniqueIds === 8 && out.reload.termCount === 1 && out.reload.termSame && out.reload.terminalsAt1331 === 1) ? 'PASSED' : 'FAILED',
  'A single Undo restored the deleted Terminal exactly once. Markers went ' + out.undo.count + ', the Terminal id appears ' + out.undo.termCount + ' time, and its type, name, position, size, colour and full 4,000-character note are identical to before the delete (' + out.undo.termSame + '). The whole marker list matches the state just before Delete (' + out.undo.sameAsBeforeDelete + '), and the notice read "' + out.undo.notice + '". After a full page reload the board still holds ' + out.reload.count + ' markers with ' + out.reload.uniqueIds + ' unique ids, the Terminal appears once (' + out.reload.terminalsAt1331 + ' at 13,31), and its content is unchanged, so the restore persisted without duplicating anything.');

out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
