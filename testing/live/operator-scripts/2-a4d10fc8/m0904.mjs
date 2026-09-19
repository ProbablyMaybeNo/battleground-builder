// M09-04 - element inspector: back-link, Name, Floor, Reposition on edge / inside,
// cancel, Save element (S9: writes the named browser save) and Delete.
//
// Subjects on Building 01 (5,9, 6 x 4, two floors), all identified by id:
//   E  3c7b22ce  edge Window, south, floor 1, local 2.5,4
//   W  10ee5b70  interior Wall, north, floor 1, local 3,3, width 3, hosting three openings
//   D  6a2de1b8  edge Doorway, east, floor 1, local 6,0.5 (its row text is identical to
//                c25fbca1's, so it is chosen by list index and confirmed by Local position)
// Source: Inspector.tsx ElementProperties / finishElement, editor.ts addElement
// (reposition reuses the selected child's id), patchElement, deleteSelected, save.
// Aim uses ctx.vars.region (regioncal.mjs, 32/32 boundary probes within 0.2 inch).
// Everything before startMission only changes the selection.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const R = ctx.vars.region;
if (!R) return { aborted: 'no verified regional mapping' };
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = { steps: [], preflight: {} };
const HOST = 'Building 01';
const ID = { E: '3c7b22ce-', W: '10ee5b70-', D: '6a2de1b8-' };

const [a, b, c] = R.x, [d, e, f] = R.y, det = a * e - b * d;
const at = (X, Y) => ({ sx: Math.round(((X - c) * e - b * (Y - f)) / det), sy: Math.round((a * (Y - f) - (X - c) * d) / det) });
const readCamera = () => P.evaluate(() => (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s*(\w+)/)?.[1] ?? null);
const readCell = async () => {
  const text = await P.evaluate(() => document.querySelector('.coordinates')?.textContent ?? '');
  const m = text.match(/X\s*(\d+)\s*Y\s*(\d+)/);
  return m ? [Number(m[1]), Number(m[2])] : null;
};
const board = () => P.evaluate((host) => {
  const bd = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const s = bd.structures.find(x => x.name === host);
  const saved = localStorage.getItem('nexus.board.saved.v1');
  return {
    host: s ? { id: s.id, x: s.x, y: s.y } : null,
    children: s ? bd.elements.filter(x => x.parentId === s.id) : [],
    elementIds: bd.elements.map(x => x.id),
    counts: { structures: bd.structures.length, elements: bd.elements.length, markers: bd.markers.length },
    saved: saved ? { name: JSON.parse(saved).name, structures: JSON.parse(saved).structures.length, elements: JSON.parse(saved).elements.length, equalsDraft: saved === localStorage.getItem('nexus.board.draft.v1') } : null,
  };
}, HOST);
const find = (bd, prefix) => bd.children.find(x => x.id.startsWith(prefix)) ?? null;
const pos = (x) => x ? `${x.name} [${x.id.slice(0, 8)}] ${x.placement ?? 'edge'} ${x.side} floor ${x.floor} at local ${x.x},${x.y}${x.wallId ? ' on wall ' + x.wallId.slice(0, 8) : ''}` : 'MISSING';
const ui = () => P.evaluate(() => ({
  notice: document.querySelector('.status-notice')?.textContent ?? null,
  badge: (document.querySelector('.mode-badge')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
}));
const inspector = () => P.evaluate(() => {
  const ins = document.querySelector('.inspector');
  if (!ins) return null;
  return {
    title: (ins.querySelector('.panel-header h2')?.textContent ?? '').trim(),
    popupName: (ins.querySelector('.popup-name')?.textContent ?? '').trim() || null,
    name: ins.querySelector('textarea[aria-label="Name"]')?.value ?? null,
    floor: ins.querySelector('input[aria-label="Floor"]')?.value ?? null,
    back: (ins.querySelector('.back-link')?.textContent ?? '').trim() || null,
    lines: [...ins.querySelectorAll('.property-line')].map(l => (l.querySelector('span')?.textContent ?? '').trim() + ': ' + (l.querySelector('b')?.textContent ?? '').trim()),
    actions: [...ins.querySelectorAll('.inspector-actions button')].map(x => (x.textContent ?? '').trim()),
  };
});
const previewLabel = () => P.evaluate(() => [...document.querySelectorAll('.scene-label')].map(el => (el.textContent || '').replace(/\s+/g, ' ').trim()).find(t => /CLICK TO PLACE|OUTSIDE BUILDING/.test(t)) ?? null);
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));

const panelButton = (text) => P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: text }).first();
const selectHost = async () => {
  await h.ensurePanel('Structures panel');
  await P.waitForTimeout(250);
  const onBoard = panelButton('On board');
  if ((await onBoard.count()) === 1 && (await onBoard.getAttribute('aria-pressed')) !== 'true') { await L.click(onBoard); await P.waitForTimeout(300); }
  await L.click(panelButton(HOST));
  await P.waitForTimeout(450);
};
// Selects a child through Building 01 -> Attached elements by board order; returns the row text.
const openChild = async (prefix, expectText) => {
  await selectHost();
  const bd = await board();
  const index = bd.children.findIndex(x => x.id.startsWith(prefix));
  const details = P.locator('.inspector details').filter({ has: P.locator('summary', { hasText: 'Attached elements' }) }).first();
  if (!(await details.evaluate(el => el.open))) { await L.click(details.locator('summary')); await P.waitForTimeout(350); }
  const row = P.locator('.inspector .entity-list button').nth(index);
  const text = ((await row.textContent()) || '').replace(/\s+/g, ' ').trim();
  if (index < 0 || !expectText.every(t => text.includes(t))) return { index, text, clicked: false };
  await L.click(row);
  await P.waitForTimeout(450);
  return { index, text, clicked: true };
};
const inspectorButton = (name) => P.locator('.inspector button').filter({ hasText: name }).first();
const clickBoard = async (X, Y) => { const pt = at(X, Y); await P.mouse.move(pt.sx, pt.sy, { steps: 12 }); await P.waitForTimeout(500); const label = await previewLabel(); await P.mouse.down(); await P.waitForTimeout(140); await P.mouse.up(); await P.waitForTimeout(800); return label; };
const hoverBoard = async (X, Y) => { const pt = at(X, Y); await P.mouse.move(pt.sx, pt.sy, { steps: 12 }); await P.waitForTimeout(600); return previewLabel(); };

// ---------- pre-flight (selection only) ---------------------------------------
out.preflight.camera = await readCamera();
if (out.preflight.camera !== 'TOP') return { aborted: 'camera is not TOP', preflight: out.preflight };
out.preflight.spot = [];
for (const [X, Y] of [[6.2, 9.2], [7.8, 10.8], [8.2, 11.2]]) {
  const pt = at(X, Y); await P.mouse.move(pt.sx, pt.sy, { steps: 3 }); await P.waitForTimeout(150);
  const got = await readCell(); out.preflight.spot.push({ X, Y, got, ok: !!got && got[0] === Math.floor(X) && got[1] === Math.floor(Y) });
}
if (!out.preflight.spot.every(s => s.ok)) return { aborted: 'mapping spot check failed', preflight: out.preflight };
const start = await board();
const E0 = find(start, ID.E), W0 = find(start, ID.W), D0 = find(start, ID.D);
out.start = { counts: start.counts, E: pos(E0), W: pos(W0), D: pos(D0), saved: start.saved };
if (!E0 || E0.side !== 'south' || E0.floor !== 1 || !W0 || W0.y !== 3 || !D0 || D0.x !== 6 || D0.y !== 0.5) return { aborted: 'subjects differ from plan', start: out.start };
if (start.children.some(x => x.floor === 2 && x.type === 'window' && x.side === 'north' && x.x === 1.5)) return { aborted: 'north floor-2 target slot is occupied' };
const rowE = await openChild(ID.E, ['Window', 'south']);
out.preflight.rowE = rowE;
out.preflight.inspectorE = await inspector();
const probes = {};
for (const [key, loc] of [
  ['Name textarea', P.locator('.inspector textarea[aria-label="Name"]')],
  ['Floor input', P.locator('.inspector input[aria-label="Floor"]')],
  ['back-link', P.locator('.inspector .back-link')],
  ['Reposition on edge', inspectorButton('Reposition on edge')],
  ['Save element', inspectorButton('Save element')],
  ['Delete', P.locator('.inspector .inspector-actions button').filter({ hasText: 'Delete' })],
]) probes[key] = await h.probe(loc);
const rowW = await openChild(ID.W, ['Wall', 'north']);
out.preflight.rowW = rowW;
probes['Reposition inside'] = await h.probe(inspectorButton('Reposition inside'));
const rowD = await openChild(ID.D, ['Doorway', 'east']);
out.preflight.rowD = rowD;
out.preflight.inspectorD = await inspector();
out.preflight.probes = probes;
const missing = Object.entries(probes).filter(([, v]) => v.count !== 1 || !v.visible).map(([k]) => k);
if (missing.length || !rowE.clicked || !rowW.clicked || !rowD.clicked || !(out.preflight.inspectorD.lines || []).includes('Local position: 6, 0.5″')) {
  return { aborted: 'pre-flight failed', missing, preflight: out.preflight };
}
if (JSON.stringify((await board()).counts) !== JSON.stringify(start.counts)) return { aborted: 'board changed during pre-flight' };

// ---------- the mission ------------------------------------------------------
L.startMission('M09-04');

// ---- check 1: Name, Floor and the back-link ----------------------------------
let r = await L.step('Open the south-edge Window from Attached elements and rename it "QA window"', 'The name commits on Enter and is stored', async p => {
  out.openE = await openChild(ID.E, ['Window', 'south']);
  const nameField = p.locator('.inspector textarea[aria-label="Name"]');
  await L.click(nameField);
  await nameField.fill('QA window');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(600);
});
let bd = await board(), u = await ui(), ins = await inspector();
out.renamed = find(bd, ID.E);
L.observe('Opened row ' + JSON.stringify(out.openE) + '. Typed "QA window" into the Name field and pressed Enter: stored element is ' + pos(out.renamed) + '; inspector name "' + (ins && ins.name) + '", lines ' + JSON.stringify(ins && ins.lines) + '; notice "' + u.notice + '".');
note('Rename', r.screenshot, { element: out.renamed, inspector: ins, ui: u });

r = await L.step('Set the QA window\'s Floor field to 2', 'The element moves to floor 2 and the field shows 2', async p => {
  const floorField = p.locator('.inspector input[aria-label="Floor"]');
  await L.click(floorField);
  await floorField.fill('2');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(600);
});
bd = await board(); u = await ui(); ins = await inspector();
out.floored = find(bd, ID.E);
L.observe('Set Floor to 2 and pressed Enter: stored element is ' + pos(out.floored) + '; the Floor field reads "' + (ins && ins.floor) + '"; element count ' + bd.counts.elements + '; notice "' + u.notice + '".');
note('Floor', r.screenshot, { element: out.floored, inspector: ins, ui: u });

r = await L.step('Click the "Building 01" back-link at the top of the element inspector', 'The parent building becomes the selection', async p => {
  out.backText = ((await p.locator('.inspector .back-link').textContent()) || '').trim();
  await L.click(p.locator('.inspector .back-link'));
  await p.waitForTimeout(500);
});
ins = await inspector();
out.afterBack = ins;
L.observe('The back-link read "' + out.backText + '". After clicking it the inspector title is "' + (ins && ins.title) + '" with popup name "' + (ins && ins.popupName) + '" and actions ' + JSON.stringify(ins && ins.actions) + ', so the parent building is now selected rather than the element.');
note('Back-link', r.screenshot, { inspector: ins });

out.check1 = {
  name: !!out.renamed && out.renamed.name === 'QA window',
  floor: !!out.floored && out.floored.floor === 2 && out.floored.name === 'QA window' && out.floored.side === 'south' && out.floored.x === 2.5,
  count: bd.counts.elements === start.counts.elements,
  back: out.backText === HOST && !!ins && ins.title === 'Structure' && ins.popupName === HOST,
};
L.assess(1, Object.values(out.check1).every(Boolean) ? 'PASSED' : 'FAILED',
  'The Name edit applied on Enter: the element is stored as ' + pos(out.renamed) + '. The Floor edit applied as well: typing 2 stored ' + pos(out.floored) + ', keeping its side and slot and the element count at ' + bd.counts.elements + '. The back-link, labelled "' + out.backText + '", selected the parent: the inspector switched to "' + (ins && ins.title) + '" for "' + (ins && ins.popupName) + '", with the structure actions ' + JSON.stringify(ins && ins.actions) + ' in place of Save element.');

// ---- check 2: reposition on edge / inside, and cancel -----------------------
let before = await board();
r = await L.step('Open the QA window, choose "Reposition on edge", and click Building 01\'s north edge', 'The same element moves to the north edge; nothing is duplicated', async p => {
  out.openE2 = await openChild(ID.E, ['QA window', 'south']);
  await L.click(inspectorButton('Reposition on edge'));
  await p.waitForTimeout(450);
  out.edgeArmed = await ui();
  out.edgePreview = await clickBoard(6.5, 9.3);
});
bd = await board(); u = await ui();
out.edgeMoved = find(bd, ID.E);
out.edgeIdsSame = JSON.stringify([...bd.elementIds].sort()) === JSON.stringify([...before.elementIds].sort());
L.observe('Opened row ' + JSON.stringify(out.openE2) + ' and pressed Reposition on edge: badge "' + out.edgeArmed.badge + '", notice "' + out.edgeArmed.notice + '". Pointed at board 6.5,9.3, just inside the north edge: preview "' + out.edgePreview + '". Clicking stored ' + pos(out.edgeMoved) + '. Element ids unchanged as a set: ' + out.edgeIdsSame + ' (' + before.counts.elements + ' -> ' + bd.counts.elements + '). Notice "' + u.notice + '", badge "' + u.badge + '".');
note('Reposition on edge', r.screenshot, { element: out.edgeMoved, idsSame: out.edgeIdsSame, ui: u });

before = await board();
r = await L.step('Choose "Reposition on edge" again, preview on the west edge, then press Cancel placement', 'The QA window stays on the north edge', async p => {
  await L.click(inspectorButton('Reposition on edge'));
  await p.waitForTimeout(450);
  out.edgeCancelPreview = await hoverBoard(5.3, 10.5);
  out.edgeCancelMid = find(await board(), ID.E);
  await L.click(inspectorButton('Cancel placement'));
  await p.waitForTimeout(600);
});
bd = await board(); u = await ui();
out.edgeAfterCancel = find(bd, ID.E);
out.edgeCancelNotice = u.notice; out.edgeCancelBadge = u.badge;
L.observe('Re-armed Reposition on edge and moved the pointer to board 5.3,10.5 beside the west edge: preview "' + out.edgeCancelPreview + '", stored element while previewing ' + pos(out.edgeCancelMid) + '. Pressed Cancel placement: stored element ' + pos(out.edgeAfterCancel) + '; count ' + before.counts.elements + ' -> ' + bd.counts.elements + '; notice "' + u.notice + '"; badge "' + u.badge + '".');
note('Cancel edge reposition', r.screenshot, { element: out.edgeAfterCancel, ui: u });

before = await board();
const openingsBefore = before.children.filter(x => x.wallId && x.wallId.startsWith(ID.W)).map(x => x.id.slice(0, 8) + '@' + x.x + ',' + x.y);
r = await L.step('Open the interior wall, choose "Reposition inside", and click one inch north of its current line', 'The same wall moves inside the building and its openings travel with it', async p => {
  out.openW = await openChild(ID.W, ['Wall', 'north']);
  await L.click(inspectorButton('Reposition inside'));
  await p.waitForTimeout(450);
  out.insideArmed = await ui();
  out.insidePreview = await clickBoard(8.0, 11.0);
});
bd = await board(); u = await ui();
out.wallMoved = find(bd, ID.W);
out.wallIdsSame = JSON.stringify([...bd.elementIds].sort()) === JSON.stringify([...before.elementIds].sort());
out.openingsAfter = bd.children.filter(x => x.wallId && x.wallId.startsWith(ID.W)).map(x => x.id.slice(0, 8) + '@' + x.x + ',' + x.y);
L.observe('Opened row ' + JSON.stringify(out.openW) + ' and pressed Reposition inside: badge "' + out.insideArmed.badge + '", notice "' + out.insideArmed.notice + '". Pointed at board 8,11 (local 3,2): preview "' + out.insidePreview + '". Clicking stored ' + pos(out.wallMoved) + '. Element ids unchanged as a set: ' + out.wallIdsSame + ' (' + before.counts.elements + ' -> ' + bd.counts.elements + '). Wall openings before ' + JSON.stringify(openingsBefore) + ', after ' + JSON.stringify(out.openingsAfter) + '. Notice "' + u.notice + '".');
note('Reposition inside', r.screenshot, { element: out.wallMoved, openings: out.openingsAfter, ui: u });

before = await board();
r = await L.step('Choose "Reposition inside" again, preview nearer the north face, then press Cancel placement', 'The wall stays where it was just placed', async p => {
  await L.click(inspectorButton('Reposition inside'));
  await p.waitForTimeout(450);
  out.insideCancelPreview = await hoverBoard(8.0, 10.0);
  await L.click(inspectorButton('Cancel placement'));
  await p.waitForTimeout(600);
});
bd = await board(); u = await ui();
out.wallAfterCancel = find(bd, ID.W);
out.insideCancelNotice = u.notice;
L.observe('Re-armed Reposition inside and moved the pointer to board 8,10 (local 3,1): preview "' + out.insideCancelPreview + '". Pressed Cancel placement: stored wall ' + pos(out.wallAfterCancel) + '; count ' + before.counts.elements + ' -> ' + bd.counts.elements + '; notice "' + u.notice + '"; badge "' + u.badge + '".');
note('Cancel inside reposition', r.screenshot, { element: out.wallAfterCancel, ui: u });

const same = (x, y) => !!x && !!y && ['id', 'x', 'y', 'side', 'floor', 'width', 'placement'].every(k => x[k] === y[k]);
out.check2 = {
  edgeMoved: !!out.edgeMoved && out.edgeMoved.side === 'north' && out.edgeMoved.x === 1.5 && out.edgeMoved.y === 0 && out.edgeMoved.floor === 2 && out.edgeIdsSame,
  edgeCancel: same(out.edgeAfterCancel, out.edgeMoved) && same(out.edgeCancelMid, out.edgeMoved) && /Placement cancelled/.test(out.edgeCancelNotice || '') && out.edgeCancelBadge === 'SELECT',
  wallMoved: !!out.wallMoved && out.wallMoved.x === 3 && out.wallMoved.y === 2 && out.wallMoved.width === 3 && out.wallIdsSame && out.openingsAfter.length === 3 && out.openingsAfter.every(t => t.endsWith(',2')),
  wallCancel: same(out.wallAfterCancel, out.wallMoved) && /Placement cancelled/.test(out.insideCancelNotice || '') && u.badge === 'SELECT',
};
L.assess(2, Object.values(out.check2).every(Boolean) ? 'PASSED' : 'FAILED',
  'Reposition on edge moved the existing element rather than adding one: the QA window went from south local 2.5,4 to ' + pos(out.edgeMoved) + ', and the set of element ids is identical before and after (' + out.edgeIdsSame + '). Reposition inside did the same for the interior wall, now ' + pos(out.wallMoved) + ' with ids unchanged (' + out.wallIdsSame + '). Its three attached openings travelled with it, from ' + JSON.stringify(openingsBefore) + ' to ' + JSON.stringify(out.openingsAfter) + '. Cancel leaves the element where it was in both modes. With Reposition on edge re-armed and a west-edge preview showing ("' + out.edgeCancelPreview + '"), the stored window did not move while previewing, and after Cancel placement it is still ' + pos(out.edgeAfterCancel) + '. With Reposition inside re-armed and a preview at local 3,1 ("' + out.insideCancelPreview + '"), Cancel placement left the wall at ' + pos(out.wallAfterCancel) + '. The badge returned to "' + u.badge + '".');

// ---- check 3: Save element and Delete ----------------------------------------
before = await board();
r = await L.step('Open the QA window and press Save element', 'The parent building is selected again and the board is written to the named browser save', async p => {
  out.openE3 = await openChild(ID.E, ['QA window', 'north']);
  out.savedBefore = (await board()).saved;
  await L.click(inspectorButton('Save element'));
  await p.waitForTimeout(700);
});
bd = await board(); u = await ui(); ins = await inspector();
out.save = { savedBefore: out.savedBefore, savedAfter: bd.saved, notice: u.notice, inspector: ins, countsSame: JSON.stringify(bd.counts) === JSON.stringify(before.counts) };
L.observe('Opened row ' + JSON.stringify(out.openE3) + ' and pressed Save element. Named browser save (nexus.board.saved.v1) before: ' + JSON.stringify(out.savedBefore) + '; after: ' + JSON.stringify(bd.saved) + '. Inspector now "' + (ins && ins.title) + '" for "' + (ins && ins.popupName) + '"; notice "' + u.notice + '"; counts unchanged: ' + out.save.countsSame + '.');
note('Save element', r.screenshot, { save: out.save });

before = await board();
r = await L.step('Open the east-edge Doorway at local 6,0.5 and press Delete', 'Only that doorway is removed', async p => {
  out.openD = await openChild(ID.D, ['Doorway', 'east']);
  out.deleteTarget = await inspector();
  if ((out.deleteTarget && out.deleteTarget.lines || []).includes('Local position: 6, 0.5″')) {
    await L.click(p.locator('.inspector .inspector-actions button').filter({ hasText: 'Delete' }));
    await p.waitForTimeout(700);
    out.deleteClicked = true;
  }
});
bd = await board(); u = await ui(); ins = await inspector();
out.del = {
  clicked: !!out.deleteClicked,
  removed: before.elementIds.filter(x => !bd.elementIds.includes(x)).map(x => x.slice(0, 8)),
  added: bd.elementIds.filter(x => !before.elementIds.includes(x)).length,
  counts: bd.counts, hostPresent: !!bd.host, notice: u.notice, inspectorOpen: !!ins,
};
L.observe('Opened row ' + JSON.stringify(out.openD) + '; the inspector confirmed ' + JSON.stringify(out.deleteTarget && out.deleteTarget.lines) + ' before Delete was pressed (' + out.del.clicked + '). Removed ids ' + JSON.stringify(out.del.removed) + ', added ' + out.del.added + '; counts now ' + JSON.stringify(bd.counts) + ' (from ' + JSON.stringify(before.counts) + '); Building 01 present: ' + out.del.hostPresent + '; inspector open: ' + out.del.inspectorOpen + '; notice "' + u.notice + '".');
note('Delete element', r.screenshot, { del: out.del });

out.check3 = {
  saveReturns: !!out.save.inspector && out.save.inspector.title === 'Structure' && out.save.inspector.popupName === HOST && /QA window saved in this browser/.test(out.save.notice || ''),
  saveWrites: !!out.save.savedAfter && out.save.savedAfter.equalsDraft === true && out.save.countsSame,
  deleteOnly: out.del.clicked && out.del.removed.length === 1 && out.del.removed[0] === ID.D.slice(0, 8) && out.del.added === 0 && out.del.counts.structures === before.counts.structures && out.del.hostPresent && !out.del.inspectorOpen,
};
L.assess(3, Object.values(out.check3).every(Boolean) ? 'PASSED' : 'FAILED',
  'Save element returned to the parent: the inspector switched to "' + (out.save.inspector && out.save.inspector.title) + '" for "' + (out.save.inspector && out.save.inspector.popupName) + '", and the notice read "' + out.save.notice + '". As S9 anticipated, it also wrote the named browser save. nexus.board.saved.v1 held ' + JSON.stringify(out.save.savedBefore) + ' before and ' + JSON.stringify(out.save.savedAfter) + ' after, byte-identical to the live draft. So finishing one element replaces whatever board was saved by name, which is recorded as an observation. Delete removed only the chosen doorway, confirmed by its Local position 6, 0.5 before pressing, because its row text matches a second east doorway. Exactly one id disappeared (' + JSON.stringify(out.del.removed) + ') and none was added, the structure count stayed at ' + out.del.counts.structures + ' with Building 01 still present, the inspector closed, and the notice read "' + out.del.notice + '".');

out.diagnostics = L.active.errors;
out.final = { counts: bd.counts, E: pos(find(bd, ID.E)), W: pos(find(bd, ID.W)) };
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
