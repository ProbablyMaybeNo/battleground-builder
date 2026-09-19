// M08-06 - mixed history: a long real editing sequence through undo, redo and
// reload.
//
// Eight commits are made in order - build, move, resize, recolour, place a
// marker, build a neighbour, join, delete - then undone all the way back to the
// starting board and redone all the way forward to the final board, with an
// exact signature compared at each end and again after a reload.
// Hazards handled:
//  * move() operates on the CURRENT selection, not on whatever the drag hit, so
//    the structure is clicked to select it before being dragged.
//  * A marquee/move press must start ON the structure to drag it, and BUILD mode
//    right-drags must be preceded by an asserted BUILD badge.
//  * PLACE mode is disarmed straight after the marker, or later clicks would
//    place more markers.
// Calibration runs BEFORE startMission so a failed mapping cannot burn the ID.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords2.mjs');
const out = { steps: [], ops: [] };

// A page reload resets the view to isometric, so restore top-down rather than
// abort. Coordinate work is only valid in TOP. This runs before startMission,
// so a failure here cannot burn the mission ID.
const readCamera = () => P.evaluate(() => (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s*(\w+)/)?.[1] ?? null);
out.cameraBefore = await readCamera();
if (out.cameraBefore !== 'TOP') {
  try { await h.ensurePanel('Camera panel'); await P.waitForTimeout(400); } catch (e) { out.cameraPanelError = String(e && e.message ? e.message : e); }
  const top = P.getByRole('button', { name: 'Top down', exact: true });
  if (await top.count()) { await L.click(top); await P.waitForTimeout(800); }
}
out.cameraAfter = await readCamera();
if (out.cameraAfter !== 'TOP') return { aborted: 'camera is ' + out.cameraAfter + ', not TOP; mission not started', cameraBefore: out.cameraBefore };
const { cal, check } = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
out.calibration = check;
if (!cal) return { aborted: 'calibration not verified; mission not started', calibration: check };

// An exact, order-independent fingerprint of everything the board stores.
const signature = () => P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  return {
    structures: b.structures.map(x => [x.name, x.x, x.y, JSON.stringify(x.parts), x.floors, x.height, x.color ?? '-', x.opacity].join(':')).sort().join('|'),
    elements: b.elements.map(x => [x.name, x.parentId, x.floor, x.side, x.x, x.y].join(':')).sort().join('|'),
    markers: b.markers.map(x => [x.name, x.type, x.x, x.y, x.w, x.d].join(':')).sort().join('|'),
    counts: { structures: b.structures.length, elements: b.elements.length, markers: b.markers.length },
    names: b.structures.map(s => s.name).sort(),
  };
});
const same = (a, c) => a.structures === c.structures && a.elements === c.elements && a.markers === c.markers;
const named = (name) => P.evaluate((n) => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const s = b.structures.find(x => x.name === n);
  return s ? { name: s.name, x: s.x, y: s.y, w: s.parts[0].w, d: s.parts[0].d, parts: s.parts.length, floors: s.floors, color: s.color ?? null } : null;
}, name);
const ui = () => P.evaluate(() => ({
  notice: document.querySelector('.status-notice')?.textContent ?? null,
  modeBadge: (document.querySelector('.mode-badge')?.textContent ?? '').trim(),
  inspector: document.querySelector('.inspector') ? (document.querySelector('.inspector .panel-header h2')?.textContent ?? 'open') : 'none',
}));

const panelButton = (text) => P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: text }).first();
const ensureList = async () => {
  await h.ensurePanel('Structures panel');
  await P.waitForTimeout(250);
  const onBoard = panelButton('On board');
  if ((await onBoard.count()) === 1 && (await onBoard.getAttribute('aria-pressed')) !== 'true') { await L.click(onBoard); await P.waitForTimeout(300); }
};
const selectFromList = async (name) => { await ensureList(); await L.click(panelButton(name)); await P.waitForTimeout(450); };
const setMode = async (name) => { await L.click(P.getByRole('button', { name, exact: false }).first()); await P.waitForTimeout(400); };
const openDimensions = async () => {
  const open = await P.evaluate(() => {
    const d = [...document.querySelectorAll('.inspector details')].find(x => /Dimensions/.test(x.querySelector('summary')?.textContent || ''));
    return d ? d.open : null;
  });
  if (open === false) { await L.click(P.getByText('Dimensions & appearance', { exact: true })); await P.waitForTimeout(300); }
};
const buildDrag = async (fromCell, toCell) => {
  await setMode('Build');
  await ensureList();
  await L.click(panelButton('Structure types'));
  await P.waitForTimeout(300);
  await L.click(P.locator('aside[id^="workspace-panel-"] button.catalog-pick').filter({ hasText: 'Building' }).first());
  await P.waitForTimeout(400);
  const badge = (await ui()).modeBadge;
  const a = coords.screenFor(cal, fromCell[0], fromCell[1]);
  const c = coords.screenFor(cal, toCell[0], toCell[1]);
  await P.mouse.move(a.sx, a.sy, { steps: 12 });
  await P.mouse.down({ button: 'right' });
  await P.mouse.move(c.sx, c.sy, { steps: 16 });
  await P.waitForTimeout(250);
  await P.mouse.up({ button: 'right' });
  await P.waitForTimeout(800);
  await setMode('Select');
  return badge;
};
const undo = async (n) => { for (let k = 0; k < n; k++) { await L.click(P.getByRole('button', { name: 'Undo', exact: true })); await P.waitForTimeout(450); } };
const redo = async (n) => { for (let k = 0; k < n; k++) { await L.click(P.getByRole('button', { name: 'Redo', exact: true })); await P.waitForTimeout(450); } };
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));
const record = (op, detail) => out.ops.push(Object.assign({ op }, detail));

L.startMission('M08-06');
const original = await signature();
out.original = original.counts;

// ---- 1. build ---------------------------------------------------------------
let r = await L.step('Build a new building in clear space', 'A building is created where it was drawn', async p => {
  out.badgeBuild = await buildDrag([5, 22], [7, 24]);
});
let s = await named('Building 11');
let u = await ui();
record('build', { result: s, notice: u.notice });
L.observe('Built with a right-drag in BUILD mode (badge "' + out.badgeBuild + '") from cell 5,22 to 7,24: ' + JSON.stringify(s) + '; notice "' + u.notice + '".');
note('Built', r.screenshot, { state: s, ui: u });
const SUBJECT = s ? s.name : 'Building 11';

// ---- 2. move ----------------------------------------------------------------
const beforeMove = await named(SUBJECT);
r = await L.step('Drag the new building one inch down the board', 'It moves to the dropped position', async p => {
  const centre = coords.screenFor(cal, Math.floor(beforeMove.x) + 1, Math.floor(beforeMove.y) + 1);
  // move() acts on the current selection, so select it before dragging.
  await p.mouse.move(centre.sx, centre.sy, { steps: 10 });
  await p.mouse.down(); await p.waitForTimeout(120); await p.mouse.up();
  await p.waitForTimeout(500);
  const target = coords.screenFor(cal, Math.floor(beforeMove.x) + 1, Math.floor(beforeMove.y) + 2);
  await p.mouse.move(centre.sx, centre.sy, { steps: 8 });
  await p.mouse.down();
  await p.mouse.move(target.sx, target.sy, { steps: 16 });
  await p.waitForTimeout(250);
  await p.mouse.up();
  await p.waitForTimeout(800);
});
s = await named(SUBJECT);
u = await ui();
record('move', { from: beforeMove, to: s, notice: u.notice });
L.observe('Dragged ' + SUBJECT + ' from x ' + beforeMove.x + ', y ' + beforeMove.y + ' one inch down: it now sits at x ' + s.x + ', y ' + s.y + '; notice "' + u.notice + '".');
note('Moved', r.screenshot, { state: s, ui: u });

// ---- 3. resize --------------------------------------------------------------
const beforeResize = await named(SUBJECT);
r = await L.step('Widen the building through the inspector', 'The footprint width changes', async p => {
  await selectFromList(SUBJECT);
  await openDimensions();
  const f = p.getByLabel('Footprint width');
  await L.click(f); await f.fill('4'); await p.keyboard.press('Enter');
  await p.waitForTimeout(600);
});
s = await named(SUBJECT);
u = await ui();
record('resize', { from: beforeResize, to: s, notice: u.notice });
L.observe('Set Footprint width to 4: ' + SUBJECT + ' is now ' + s.w + ' x ' + s.d + ' at x ' + s.x + ', y ' + s.y + '; notice "' + u.notice + '".');
note('Resized', r.screenshot, { state: s, ui: u });

// ---- 4. recolour ------------------------------------------------------------
r = await L.step('Give the building a custom colour', 'The stored colour changes', async p => {
  const c = p.locator('.inspector input[aria-label="Structure color"]').first();
  const box = await c.boundingBox();
  if (box) await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 10 });
  await c.fill('#ff5500');
  await c.dispatchEvent('change');
  await p.waitForTimeout(700);
});
s = await named(SUBJECT);
u = await ui();
record('recolour', { to: s, notice: u.notice });
L.observe('Set a custom Structure color: ' + SUBJECT + ' now stores ' + JSON.stringify(s.color) + '; notice "' + u.notice + '".');
note('Recoloured', r.screenshot, { state: s, ui: u });

// ---- 5. place a marker ------------------------------------------------------
const beforeMarker = await signature();
r = await L.step('Place a board object', 'A marker is added to the board', async p => {
  await h.ensurePanel('Objects panel');
  await p.waitForTimeout(400);
  await L.click(p.locator('aside[id^="workspace-panel-"] button').filter({ hasText: 'Add' }).first());
  await p.waitForTimeout(300);
  await L.click(p.locator('aside[id^="workspace-panel-"] button.object-row').filter({ hasText: 'Point of interest' }).first());
  await p.waitForTimeout(400);
  out.badgePlace = (await ui()).modeBadge;
  const pt = coords.screenFor(cal, 16, 24);
  await p.mouse.move(pt.sx, pt.sy, { steps: 12 });
  await p.waitForTimeout(150);
  await p.mouse.down(); await p.waitForTimeout(150); await p.mouse.up();
  await p.waitForTimeout(800);
  await setMode('Select');
});
let sig = await signature();
u = await ui();
record('marker', { counts: sig.counts, notice: u.notice });
L.observe('Placed a Point of interest at cell 16,24 (badge "' + out.badgePlace + '"): markers went from ' + beforeMarker.counts.markers + ' to ' + sig.counts.markers + '; mode is back to "' + u.modeBadge + '"; notice "' + u.notice + '".');
note('Marker placed', r.screenshot, { counts: sig.counts, ui: u });

// ---- 6 and 7. build a neighbour, then join ---------------------------------
const host = await named(SUBJECT);
r = await L.step('Build a neighbour sharing an edge, then join the two', 'The buildings merge into one structure', async p => {
  out.badgeBuild2 = await buildDrag([Math.ceil(host.x + host.w), Math.floor(host.y)], [Math.ceil(host.x + host.w) + 2, Math.floor(host.y) + 2]);
  const neighbour = await P.evaluate((known) => {
    const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
    const s = b.structures.filter(x => x.type === 'building' && !known.includes(x.name)).pop();
    return s ? s.name : null;
  }, original.names.concat([SUBJECT]));
  out.neighbour = neighbour;
  if (neighbour) {
    await selectFromList(SUBJECT);
    await selectFromList(neighbour, true);
    await ensureList();
    await L.click(panelButton(neighbour), { modifiers: ['Shift'] });
    await p.waitForTimeout(400);
    const join = p.locator('.inspector button').filter({ hasText: 'Join buildings' }).first();
    out.joinDisabled = await join.isDisabled().catch(() => null);
    if (out.joinDisabled === false) { await L.click(join); await p.waitForTimeout(900); }
  }
});
sig = await signature();
u = await ui();
const joined = await named(SUBJECT);
record('join', { survivor: joined, neighbour: out.neighbour, counts: sig.counts, notice: u.notice });
L.observe('Built neighbour "' + out.neighbour + '" (badge "' + out.badgeBuild2 + '") sharing an edge with ' + SUBJECT + ', then joined: Join enabled ' + (out.joinDisabled === false) + '; the survivor is ' + JSON.stringify(joined) + '; structures now ' + sig.counts.structures + '; notice "' + u.notice + '".');
note('Joined', r.screenshot, { state: joined, ui: u });

// ---- 8. delete --------------------------------------------------------------
const beforeDelete = await signature();
r = await L.step('Delete the joined building', 'It is removed from the board', async p => {
  await selectFromList(SUBJECT);
  await L.click(p.locator('.inspector button').filter({ hasText: /^Delete/ }).first());
  await p.waitForTimeout(900);
});
sig = await signature();
u = await ui();
record('delete', { counts: sig.counts, notice: u.notice, gone: !sig.names.includes(SUBJECT) });
L.observe('Deleted ' + SUBJECT + ': structures went from ' + beforeDelete.counts.structures + ' to ' + sig.counts.structures + ' and the name is gone (' + !sig.names.includes(SUBJECT) + '); notice "' + u.notice + '".');
note('Deleted', r.screenshot, { counts: sig.counts, ui: u });

const finalBoard = await signature();
out.finalCounts = finalBoard.counts;
out.commits = out.ops.length;

L.assess(1, (out.ops.length === 7
  && out.ops[0].result && out.ops[1].to && out.ops[1].to.y !== out.ops[1].from.y
  && out.ops[2].to.w !== out.ops[2].from.w
  && out.ops[3].to.color === '#ff5500'
  && out.ops[4].counts.markers === beforeMarker.counts.markers + 1
  && out.ops[5].survivor && out.ops[5].survivor.parts === 2
  && out.ops[6].gone) ? 'PASSED' : 'FAILED',
  'Seven operations were applied in sequence, each visibly and each landing in stored state. Build: a right-drag in BUILD mode created ' + JSON.stringify(out.ops[0].result) + '. Move: a canvas drag took it from y ' + out.ops[1].from.y + ' to y ' + out.ops[1].to.y + '. Resize: the inspector took its width from ' + out.ops[2].from.w + ' to ' + out.ops[2].to.w + '. Recolour: it stored ' + JSON.stringify(out.ops[3].to.color) + '. Marker: a Point of interest took the marker count from ' + beforeMarker.counts.markers + ' to ' + out.ops[4].counts.markers + '. Join: a neighbour was built sharing an edge and the two merged into a single ' + out.ops[5].survivor.parts + '-part structure named "' + out.ops[5].survivor.name + '". Delete: that structure was removed, taking the board to ' + out.ops[6].counts.structures + ' structures.');

// ---- check 2: undo all the way back, redo all the way forward ---------------
r = await L.step('Undo the whole sequence', 'The board returns to exactly its starting state', async p => {
  await undo(out.commits + 1);
});
const afterUndo = await signature();
u = await ui();
out.undoBack = { matches: same(afterUndo, original), counts: afterUndo.counts, notice: u.notice };
L.observe('Undid the whole sequence: the board signature ' + (out.undoBack.matches ? 'matches' : 'does NOT match') + ' the state recorded before the first edit, at ' + JSON.stringify(afterUndo.counts) + ' against ' + JSON.stringify(original.counts) + '; notice "' + u.notice + '".');
note('Undone to original', r.screenshot, { undo: out.undoBack });

r = await L.step('Redo the whole sequence', 'The board returns to exactly its edited state', async p => {
  await redo(out.commits + 1);
});
const afterRedo = await signature();
u = await ui();
out.redoForward = { matches: same(afterRedo, finalBoard), counts: afterRedo.counts, notice: u.notice };
L.observe('Redid the whole sequence: the board signature ' + (out.redoForward.matches ? 'matches' : 'does NOT match') + ' the final edited board, at ' + JSON.stringify(afterRedo.counts) + ' against ' + JSON.stringify(finalBoard.counts) + '; notice "' + u.notice + '".');
note('Redone to final', r.screenshot, { redo: out.redoForward });

L.assess(2, (out.undoBack.matches && out.redoForward.matches) ? 'PASSED' : 'FAILED',
  'Undo was pressed ' + (out.commits + 1) + ' times and the board signature returned to exactly the state captured before the first edit - every structure name, position, footprint, floor count, height, colour and opacity, every element and every marker identical, at ' + JSON.stringify(out.undoBack.counts) + '. Redo was then pressed the same number of times and the signature returned to exactly the final edited board at ' + JSON.stringify(out.redoForward.counts) + ', so the history walks cleanly in both directions across a mixed sequence of build, move, resize, recolour, marker placement, join and delete.');

// ---- check 3: the final board survives a reload -----------------------------
r = await L.step('Reload the workspace', 'The final board and its names come back intact', async p => {
  await p.reload({ waitUntil: 'load' });
  await p.waitForSelector('[aria-label="Board readouts"]', { timeout: 20000 });
  await p.waitForTimeout(1500);
});
const afterReload = await signature();
u = await ui();
out.reload = {
  matches: same(afterReload, finalBoard),
  counts: afterReload.counts,
  namesMatch: JSON.stringify(afterReload.names) === JSON.stringify(finalBoard.names),
  notice: u.notice,
};
L.observe('Reloaded the workspace: the restored board ' + (out.reload.matches ? 'matches' : 'does NOT match') + ' the final edited board exactly, at ' + JSON.stringify(afterReload.counts) + ', with the structure name list identical (' + out.reload.namesMatch + '); notice "' + u.notice + '".');
note('Reloaded', r.screenshot, { reload: out.reload });

L.assess(3, (out.reload.matches && out.reload.namesMatch) ? 'PASSED' : 'FAILED',
  'After a full page reload the board was rebuilt from local storage and its signature matched the final edited board exactly - identical geometry for every structure, identical elements and markers, and an identical sorted list of structure names (' + out.reload.namesMatch + ') at ' + JSON.stringify(out.reload.counts) + '. Nothing was lost, duplicated or renamed by the round trip through storage.');

out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label, error: x.error ?? null, observed: !!x.observed }));
return out;
