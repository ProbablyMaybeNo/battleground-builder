// M08-05 - delete through every route, including children.
//
// Setup builds what the board lacks: an interior wall inside Building 01 with a
// doorway attached to it (wallId), so "deleting a wall removes the openings
// attached to it" is falsifiable. reconcileWallAttachments drops any element
// whose wallId no longer resolves to a wall.
// Hazards handled:
//  * addElement REPOSITIONS instead of adding when a child of the same parent is
//    already selected (editor.ts:49), and placing an element selects it - so the
//    parent is re-selected between the wall and the doorway.
//  * Delete/Backspace are ignored when focus sits in .side-panel/.inspector/.rail
//    (App.tsx:23), so those two routes select their target by CANVAS click.
//  * Canvas targets are kept left of x~1003, where the inspector overlays.
// Calibration runs BEFORE startMission so a failed mapping cannot burn the ID.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords2.mjs');
const out = { steps: [] };
const HOST = 'Building 01';

const cam = await P.evaluate(() => (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s*(\w+)/)?.[1] ?? null);
if (cam !== 'TOP') return { aborted: 'camera is ' + cam + ', not TOP; mission not started' };
const { cal, check } = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
out.calibration = check;
if (!cal) return { aborted: 'calibration not verified; mission not started', calibration: check };

const board = () => P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const byId = Object.fromEntries(b.structures.map(s => [s.id, s.name]));
  return {
    structures: b.structures.map(s => ({ id: s.id, name: s.name, x: s.x, y: s.y })),
    elements: b.elements.map(e => ({ id: e.id, name: e.name, parent: byId[e.parentId] ?? null, parentId: e.parentId, placement: e.placement ?? 'edge', wallId: e.wallId ?? null, floor: e.floor, side: e.side, x: e.x, y: e.y, width: e.width })),
    counts: { structures: b.structures.length, elements: b.elements.length, markers: b.markers.length },
  };
});
const insp = () => P.evaluate(() => ({
  present: !!document.querySelector('.inspector'),
  title: document.querySelector('.inspector .panel-header h2')?.textContent ?? null,
  name: document.querySelector('.inspector .popup-name')?.textContent ?? null,
  entries: [...document.querySelectorAll('.inspector .entity-list button')].map(b => (b.textContent || '').trim()),
  notice: document.querySelector('.status-notice')?.textContent ?? null,
  modeBadge: (document.querySelector('.mode-badge')?.textContent ?? '').trim(),
}));

const panelButton = (text) => P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: text }).first();
const ensureList = async () => {
  await h.ensurePanel('Structures panel');
  await P.waitForTimeout(250);
  const onBoard = panelButton('On board');
  if ((await onBoard.count()) === 1 && (await onBoard.getAttribute('aria-pressed')) !== 'true') { await L.click(onBoard); await P.waitForTimeout(300); }
};
const selectFromList = async (name) => { await ensureList(); await L.click(panelButton(name)); await P.waitForTimeout(450); };
const openDisclosure = async (label) => {
  const open = await P.evaluate((l) => {
    const d = [...document.querySelectorAll('.inspector details')].find(x => new RegExp(l).test(x.querySelector('summary')?.textContent || ''));
    return d ? d.open : null;
  }, label);
  if (open === false) { await L.click(P.locator('.inspector summary').filter({ hasText: label }).first()); await P.waitForTimeout(350); }
};
const clickBoard = async (bx, by) => {
  const pt = coords.screenFor(cal, bx, by);
  await P.mouse.move(pt.sx, pt.sy, { steps: 14 });
  await P.waitForTimeout(150);
  await P.mouse.down(); await P.waitForTimeout(150); await P.mouse.up();
  await P.waitForTimeout(800);
  return pt;
};
const undo = async (n = 1) => { for (let k = 0; k < n; k++) { await L.click(P.getByRole('button', { name: 'Undo', exact: true })); await P.waitForTimeout(700); } };
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));

L.startMission('M08-05');

// ---- setup: an interior wall with an opening attached ----------------------
const start = await board();
out.start = start.counts;
let r = await L.step('Place an interior wall inside the host building', 'A wall element is added on the floor 1 cutaway', async p => {
  await selectFromList(HOST);
  await L.click(p.locator('.inspector button').filter({ hasText: 'Inside building' }).first());
  await p.waitForTimeout(400);
  await L.click(p.locator('.inspector button').filter({ hasText: /^\+?\s*Wall$/ }).first());
  await p.waitForTimeout(500);
  out.badgeWall = (await insp()).modeBadge;
  await clickBoard(8, 11);
});
let b = await board();
let i = await insp();
out.wall = b.elements.find(e => e.placement === 'interior' && e.name === 'Wall') ?? null;
L.observe('Armed interior wall placement (badge "' + out.badgeWall + '") and clicked board cell 8,11 inside ' + HOST + ': the board now holds ' + b.counts.elements + ' elements, including ' + JSON.stringify(out.wall && { name: out.wall.name, placement: out.wall.placement, floor: out.wall.floor, side: out.wall.side, x: out.wall.x, y: out.wall.y, width: out.wall.width }) + '; notice "' + i.notice + '".');
note('Interior wall placed', r.screenshot, { wall: out.wall, ui: i });

r = await L.step('Add a doorway onto that interior wall', 'The opening attaches to the wall', async p => {
  // Re-selecting the parent matters: with the wall still selected, addElement
  // would reposition it rather than add a new element.
  await selectFromList(HOST);
  await L.click(p.locator('.inspector button').filter({ hasText: 'Doorway' }).first());
  await p.waitForTimeout(500);
  out.badgeDoor = (await insp()).modeBadge;
  await clickBoard(8, 11);
});
b = await board();
i = await insp();
out.attachedDoor = b.elements.find(e => e.placement === 'interior' && e.name === 'Doorway') ?? null;
out.setupElements = b.elements.map(e => e.name + '/' + e.placement + '/floor ' + e.floor + (e.wallId ? '/attached' : ''));
L.observe('Armed interior doorway placement (badge "' + out.badgeDoor + '") and clicked the same cell: the doorway is ' + JSON.stringify(out.attachedDoor && { name: out.attachedDoor.name, placement: out.attachedDoor.placement, floor: out.attachedDoor.floor, wallId: out.attachedDoor.wallId, x: out.attachedDoor.x, y: out.attachedDoor.y }) + ', attached to the wall: ' + (!!(out.attachedDoor && out.attachedDoor.wallId && out.wall && out.attachedDoor.wallId === out.wall.id)) + '. ' + HOST + ' now carries ' + b.elements.filter(e => e.parent === HOST).length + ' children: ' + JSON.stringify(out.setupElements) + '; notice "' + i.notice + '".');
note('Doorway attached to wall', r.screenshot, { door: out.attachedDoor, ui: i });

// ---- check 2b: deleting a wall removes its openings -------------------------
const beforeWallDelete = await board();
r = await L.step('Select the interior wall and delete it from the inspector', 'The wall and the opening attached to it both go', async p => {
  await selectFromList(HOST);
  await openDisclosure('Attached elements');
  await L.click(p.locator('.inspector .entity-list button').filter({ hasText: 'Wall' }).first());
  await p.waitForTimeout(600);
  out.wallSelected = await insp();
  await L.click(p.locator('.inspector button').filter({ hasText: /^Delete/ }).first());
  await p.waitForTimeout(900);
});
b = await board();
i = await insp();
out.wallDeleted = {
  wallGone: !b.elements.some(e => e.id === (out.wall || {}).id),
  doorGone: !b.elements.some(e => e.id === (out.attachedDoor || {}).id),
  remaining: b.elements.map(e => e.name + '/' + e.placement),
  counts: b.counts, notice: i.notice, inspectorPresent: i.present,
};
L.observe('Selected the interior wall from the Attached elements list (inspector showed "' + (out.wallSelected.title || out.wallSelected.name) + '") and pressed the inspector Delete: the wall is gone (' + out.wallDeleted.wallGone + ') and so is the doorway that was attached to it (' + out.wallDeleted.doorGone + '), leaving ' + JSON.stringify(out.wallDeleted.remaining) + '; counts ' + JSON.stringify(beforeWallDelete.counts) + ' to ' + JSON.stringify(b.counts) + '; inspector open: ' + i.present + '; notice "' + i.notice + '".');
note('Wall deleted with its opening', r.screenshot, { deleted: out.wallDeleted, ui: i });

r = await L.step('Undo the wall deletion', 'Both the wall and its opening return', async p => { await undo(1); });
b = await board();
out.wallRestored = {
  counts: b.counts,
  wallBack: b.elements.some(e => e.id === (out.wall || {}).id),
  doorBack: b.elements.some(e => e.id === (out.attachedDoor || {}).id),
  stillAttached: (b.elements.find(e => e.id === (out.attachedDoor || {}).id) || {}).wallId === (out.wall || {}).id,
};
L.observe('Undid the wall deletion: counts ' + JSON.stringify(b.counts) + ', wall restored ' + out.wallRestored.wallBack + ', opening restored ' + out.wallRestored.doorBack + ', still attached to the same wall ' + out.wallRestored.stillAttached + '.');
note('Wall deletion undone', r.screenshot, { restored: out.wallRestored });

// ---- check 2a: deleting a building removes its elements --------------------
const beforeBuildingDelete = await board();
const hostChildren = beforeBuildingDelete.elements.filter(e => e.parent === HOST);
r = await L.step('Delete the whole host building from the inspector', 'The building and every child element go together', async p => {
  await selectFromList(HOST);
  await L.click(p.locator('.inspector button').filter({ hasText: /^Delete/ }).first());
  await p.waitForTimeout(900);
});
b = await board();
i = await insp();
out.buildingDeleted = {
  gone: !b.structures.some(s => s.name === HOST),
  childrenGone: b.elements.filter(e => hostChildren.some(c => c.id === e.id)).length === 0,
  counts: b.counts, notice: i.notice, inspectorPresent: i.present,
};
L.observe('Deleted ' + HOST + ' with its ' + hostChildren.length + ' children ' + JSON.stringify(hostChildren.map(e => e.name + '/' + e.placement)) + ': the structure is gone (' + out.buildingDeleted.gone + ') and none of its elements remain (' + out.buildingDeleted.childrenGone + '); counts ' + JSON.stringify(beforeBuildingDelete.counts) + ' to ' + JSON.stringify(b.counts) + '; inspector open: ' + i.present + '; notice "' + i.notice + '".');
note('Building deleted with children', r.screenshot, { deleted: out.buildingDeleted, ui: i });

r = await L.step('Undo the building deletion', 'The building and all its children return exactly', async p => { await undo(1); });
b = await board();
out.buildingRestored = {
  counts: b.counts,
  back: b.structures.some(s => s.name === HOST),
  children: b.elements.filter(e => e.parent === HOST).map(e => e.name + '/' + e.placement + '/floor ' + e.floor),
  idsMatch: hostChildren.every(c => b.elements.some(e => e.id === c.id)),
};
L.observe('Undid the building deletion: counts ' + JSON.stringify(b.counts) + ', ' + HOST + ' back ' + out.buildingRestored.back + ' with children ' + JSON.stringify(out.buildingRestored.children) + '; every original element id restored: ' + out.buildingRestored.idsMatch + '.');
note('Building deletion undone', r.screenshot, { restored: out.buildingRestored });

L.assess(2, (out.wallDeleted.wallGone && out.wallDeleted.doorGone
  && out.wallDeleted.counts.elements === beforeWallDelete.counts.elements - 2
  && out.wallRestored.wallBack && out.wallRestored.doorBack && out.wallRestored.stillAttached
  && out.buildingDeleted.gone && out.buildingDeleted.childrenGone
  && out.buildingDeleted.counts.elements === beforeBuildingDelete.counts.elements - hostChildren.length
  && out.buildingRestored.back && out.buildingRestored.idsMatch) ? 'PASSED' : 'FAILED',
  'Both cascades were exercised on real geometry. Deleting the interior wall also removed the doorway attached to it - element count fell by 2, from ' + beforeWallDelete.counts.elements + ' to ' + out.wallDeleted.counts.elements + ', leaving ' + JSON.stringify(out.wallDeleted.remaining) + ' - because reconcileWallAttachments drops any opening whose wallId no longer resolves to a wall; undo brought both back with the opening still attached to the same wall (' + out.wallRestored.stillAttached + '). Deleting ' + HOST + ' removed all ' + hostChildren.length + ' of its children with it, taking the element count from ' + beforeBuildingDelete.counts.elements + ' to ' + out.buildingDeleted.counts.elements + ', and undo restored the building with every original element id intact (' + out.buildingRestored.idsMatch + ').');

// ---- check 1: the three deletion routes, and the inspector closing ---------
const beforeKey = await board();
const b07 = beforeKey.structures.find(s => s.name === 'Building 07');
r = await L.step('Select a building on the canvas and press Delete', 'The Delete key removes it and the inspector closes', async p => {
  await clickBoard(Math.floor(b07.x) + 1, Math.floor(b07.y) + 1);
  out.canvasSelected = await insp();
  await p.keyboard.press('Delete');
  await p.waitForTimeout(900);
});
b = await board();
i = await insp();
out.deleteKey = {
  selectedName: out.canvasSelected.name, gone: !b.structures.some(s => s.name === 'Building 07'),
  counts: b.counts, notice: i.notice, inspectorPresent: i.present,
};
L.observe('Clicked Building 07 on the canvas (inspector showed "' + out.canvasSelected.name + '", so canvas focus holds the selection) and pressed Delete: the building is gone (' + out.deleteKey.gone + '); counts ' + JSON.stringify(beforeKey.counts) + ' to ' + JSON.stringify(b.counts) + '; inspector open: ' + i.present + '; notice "' + i.notice + '".');
note('Delete key from canvas focus', r.screenshot, { deleted: out.deleteKey, ui: i });

r = await L.step('Undo the Delete key removal', 'Building 07 returns', async p => { await undo(1); });
b = await board();
out.deleteKeyUndone = { counts: b.counts, back: b.structures.some(s => s.name === 'Building 07') };
L.observe('Undid the Delete key removal: counts ' + JSON.stringify(b.counts) + ', Building 07 back ' + out.deleteKeyUndone.back + '.');
note('Delete key undone', r.screenshot, { restored: out.deleteKeyUndone });

const beforeBackspace = await board();
const b02 = beforeBackspace.structures.find(s => s.name === 'Building 02');
r = await L.step('Select another building on the canvas and press Backspace', 'The Backspace key removes it and the inspector closes', async p => {
  await clickBoard(Math.floor(b02.x) + 2, Math.floor(b02.y) + 1);
  out.canvasSelected2 = await insp();
  await p.keyboard.press('Backspace');
  await p.waitForTimeout(900);
});
b = await board();
i = await insp();
out.backspace = {
  selectedName: out.canvasSelected2.name, gone: !b.structures.some(s => s.name === 'Building 02'),
  counts: b.counts, notice: i.notice, inspectorPresent: i.present,
};
L.observe('Clicked Building 02 on the canvas (inspector showed "' + out.canvasSelected2.name + '") and pressed Backspace: the building is gone (' + out.backspace.gone + '); counts ' + JSON.stringify(beforeBackspace.counts) + ' to ' + JSON.stringify(b.counts) + '; inspector open: ' + i.present + '; notice "' + i.notice + '".');
note('Backspace from canvas focus', r.screenshot, { deleted: out.backspace, ui: i });

r = await L.step('Undo the Backspace removal', 'Building 02 returns', async p => { await undo(1); });
b = await board();
out.backspaceUndone = { counts: b.counts, back: b.structures.some(s => s.name === 'Building 02') };
L.observe('Undid the Backspace removal: counts ' + JSON.stringify(b.counts) + ', Building 02 back ' + out.backspaceUndone.back + '.');
note('Backspace undone', r.screenshot, { restored: out.backspaceUndone });

L.assess(1, (out.wallDeleted.inspectorPresent === false && out.buildingDeleted.inspectorPresent === false
  && out.deleteKey.gone && out.deleteKey.inspectorPresent === false && /deleted/i.test(out.deleteKey.notice || '')
  && out.backspace.gone && out.backspace.inspectorPresent === false && /deleted/i.test(out.backspace.notice || '')
  && out.deleteKeyUndone.back && out.backspaceUndone.back) ? 'PASSED' : 'FAILED',
  'All three routes removed the selection and closed the inspector each time. The inspector Delete button removed the interior wall and, separately, the whole host building, leaving the inspector closed on both occasions. From canvas focus - the selection made by clicking the structure itself, which is what puts focus outside the panels - the Delete key removed Building 07 with the notice "' + out.deleteKey.notice + '" and the Backspace key removed Building 02 with the notice "' + out.backspace.notice + '", the inspector closing in both cases. Each removal was undone and the structure returned.');

// ---- check 3: undo restores exactly once, and a reload shows no duplicates --
const beforeReload = await board();
r = await L.step('Reload the workspace and re-read the board', 'Everything restored survives the reload with no duplicates', async p => {
  await p.reload({ waitUntil: 'load' });
  await p.waitForSelector('[aria-label="Board readouts"]', { timeout: 20000 });
  await p.waitForTimeout(1500);
});
b = await board();
i = await insp();
const dupIds = (list) => { const seen = new Set(), dups = []; for (const o of list) { if (seen.has(o.id)) dups.push(o.id); seen.add(o.id); } return dups; };
const nameCounts = b.structures.reduce((m, s) => Object.assign(m, { [s.name]: (m[s.name] || 0) + 1 }), {});
out.afterReload = {
  counts: b.counts,
  matchesBefore: b.counts.structures === beforeReload.counts.structures && b.counts.elements === beforeReload.counts.elements && b.counts.markers === beforeReload.counts.markers,
  duplicateStructureIds: dupIds(b.structures),
  duplicateElementIds: dupIds(b.elements),
  repeatedNames: Object.entries(nameCounts).filter(([, n]) => n > 1).map(([k, n]) => k + ' x' + n),
  hostChildren: b.elements.filter(e => e.parent === HOST).map(e => e.name + '/' + e.placement + '/floor ' + e.floor),
  notice: i.notice,
};
L.observe('Reloaded after all deletions had been undone: counts ' + JSON.stringify(b.counts) + ' against ' + JSON.stringify(beforeReload.counts) + ' before the reload (match: ' + out.afterReload.matchesBefore + '). Duplicate structure ids ' + JSON.stringify(out.afterReload.duplicateStructureIds) + ', duplicate element ids ' + JSON.stringify(out.afterReload.duplicateElementIds) + ', repeated structure names ' + JSON.stringify(out.afterReload.repeatedNames) + '. ' + HOST + ' still carries ' + JSON.stringify(out.afterReload.hostChildren) + '.');
note('Reloaded after undos', r.screenshot, { afterReload: out.afterReload, ui: i });

L.assess(3, (out.afterReload.matchesBefore
  && out.afterReload.duplicateStructureIds.length === 0
  && out.afterReload.duplicateElementIds.length === 0
  && out.wallRestored.wallBack && out.buildingRestored.back
  && out.deleteKeyUndone.back && out.backspaceUndone.back) ? 'PASSED' : 'FAILED',
  'Every one of the four deletions in this mission was undone exactly once and restored its target: the interior wall with its attached opening, the host building with all its children and their original ids, Building 07 and Building 02. After a page reload the board came back from local storage identical to the pre-reload state (' + JSON.stringify(out.afterReload.counts) + ' against ' + JSON.stringify(beforeReload.counts) + '), with no duplicate structure ids, no duplicate element ids ' + JSON.stringify(out.afterReload.duplicateElementIds) + ', and ' + HOST + ' still carrying exactly ' + JSON.stringify(out.afterReload.hostChildren) + ' - so undo restored each object once rather than twice.');

out.diagnostics = L.active.errors;
out.final = (await board()).counts;
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label, error: x.error ?? null, observed: !!x.observed }));
return out;
