// M08-06A - mixed history (re-run of the blocked M08-06).
//
// What went wrong the first time: the script looked the newly built structure
// up by an assumed name. makeStructure names by count+1, and because M08-01's
// join retired "Building 09", the new build reused the live name "Building 10".
// Fixes here:
//  * the new structure is found by ID DIFFERENCE, never by name;
//  * it is renamed once, up front, so every later selection is unambiguous even
//    though duplicate names exist on this board;
//  * undo and redo are driven by SIGNATURE MATCHING with a cap, so no commit
//    count has to be assumed, and a disabled button ends the loop safely.
// Calibration and the camera fix run BEFORE startMission so neither can burn
// the mission ID.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords2.mjs');
const out = { steps: [], ops: [] };
const SUBJECT = 'History subject';

const readCamera = () => P.evaluate(() => (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s*(\w+)/)?.[1] ?? null);
out.cameraBefore = await readCamera();
if (out.cameraBefore !== 'TOP') {
  try { await h.ensurePanel('Camera panel'); await P.waitForTimeout(400); } catch (e) { out.cameraPanelError = String(e && e.message ? e.message : e); }
  const top = P.getByRole('button', { name: 'Top down', exact: true });
  if (await top.count()) { await L.click(top); await P.waitForTimeout(800); }
}
out.cameraAfter = await readCamera();
if (out.cameraAfter !== 'TOP') return { aborted: 'camera is ' + out.cameraAfter + ', not TOP; mission not started' };
const { cal, check } = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
out.calibration = check;
if (!cal) return { aborted: 'calibration not verified; mission not started', calibration: check };

const signature = () => P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  return {
    structures: b.structures.map(x => [x.name, x.x, x.y, JSON.stringify(x.parts), x.floors, x.height, x.color ?? '-', x.opacity].join(':')).sort().join('|'),
    elements: b.elements.map(x => [x.name, x.parentId, x.floor, x.side, x.x, x.y].join(':')).sort().join('|'),
    markers: b.markers.map(x => [x.name, x.type, x.x, x.y, x.w, x.d].join(':')).sort().join('|'),
    counts: { structures: b.structures.length, elements: b.elements.length, markers: b.markers.length },
    ids: b.structures.map(s => s.id),
    names: b.structures.map(s => s.name).sort(),
  };
});
const same = (a, c) => a.structures === c.structures && a.elements === c.elements && a.markers === c.markers;
const byId = (id) => P.evaluate((i) => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const s = b.structures.find(x => x.id === i);
  return s ? { id: s.id, name: s.name, x: s.x, y: s.y, w: s.parts[0].w, d: s.parts[0].d, parts: s.parts.length, floors: s.floors, color: s.color ?? null } : null;
}, id);
const ui = () => P.evaluate(() => ({
  notice: document.querySelector('.status-notice')?.textContent ?? null,
  modeBadge: (document.querySelector('.mode-badge')?.textContent ?? '').trim(),
  inspectorName: document.querySelector('.inspector .popup-name')?.textContent ?? null,
  inspectorTitle: document.querySelector('.inspector .panel-header h2')?.textContent ?? null,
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
const clickCell = async (bx, by, opts = {}) => {
  const pt = coords.screenFor(cal, bx, by);
  await P.mouse.move(pt.sx, pt.sy, { steps: 12 });
  await P.waitForTimeout(120);
  if (opts.shift) await P.keyboard.down('Shift');
  await P.mouse.down(); await P.waitForTimeout(140); await P.mouse.up();
  if (opts.shift) await P.keyboard.up('Shift');
  await P.waitForTimeout(600);
  return pt;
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
// Signature-driven history walk: no commit count is assumed, and a disabled
// button ends the loop rather than hanging on it.
const walkHistory = async (which, target, cap = 25) => {
  const button = P.getByRole('button', { name: which, exact: true });
  let presses = 0, matched = false;
  for (let k = 0; k < cap; k++) {
    if (same(await signature(), target)) { matched = true; break; }
    if (await button.isDisabled().catch(() => true)) break;
    await L.click(button);
    presses += 1;
    await P.waitForTimeout(420);
  }
  if (!matched) matched = same(await signature(), target);
  return { presses, matched };
};
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));

L.startMission('M08-06A');
const original = await signature();
out.original = original.counts;

// ---- 1. build, then rename so later selections are unambiguous -------------
let r = await L.step('Build a new building in clear space and give it a unique name', 'A building is created and renamed', async p => {
  out.badgeBuild = await buildDrag([5, 22], [7, 24]);
  const afterBuild = await signature();
  out.newId = afterBuild.ids.find(id => !original.ids.includes(id)) ?? null;
  out.createdAs = out.newId ? (await byId(out.newId)).name : null;
  if (out.newId) {
    await clickCell(6, 23);
    out.selectedAfterClick = (await ui()).inspectorName;
    await openDimensions();
    const nameField = p.getByLabel('Name');
    await L.click(nameField); await nameField.fill(SUBJECT); await p.keyboard.press('Enter');
    await p.waitForTimeout(600);
  }
});
let s = out.newId ? await byId(out.newId) : null;
let u = await ui();
out.ops.push({ op: 'build', result: s, createdAs: out.createdAs, notice: u.notice });
L.observe('Built with a right-drag in BUILD mode (badge "' + out.badgeBuild + '") from cell 5,22 to 7,24. The application named it "' + out.createdAs + '" - already the name of another structure on this board, because makeStructure numbers by count and the earlier join retired an ordinal - so it is tracked by id ' + out.newId + ' and renamed to "' + SUBJECT + '". It now reads ' + JSON.stringify(s) + '; notice "' + u.notice + '".');
note('Built and renamed', r.screenshot, { state: s, ui: u });

// ---- 2. move ----------------------------------------------------------------
const beforeMove = await byId(out.newId);
r = await L.step('Drag the new building one inch down the board', 'It moves to the dropped position', async p => {
  await clickCell(Math.floor(beforeMove.x) + 1, Math.floor(beforeMove.y) + 1);
  const from = coords.screenFor(cal, Math.floor(beforeMove.x) + 1, Math.floor(beforeMove.y) + 1);
  const to = coords.screenFor(cal, Math.floor(beforeMove.x) + 1, Math.floor(beforeMove.y) + 2);
  await p.mouse.move(from.sx, from.sy, { steps: 8 });
  await p.mouse.down();
  await p.mouse.move(to.sx, to.sy, { steps: 16 });
  await p.waitForTimeout(250);
  await p.mouse.up();
  await p.waitForTimeout(800);
});
s = await byId(out.newId);
u = await ui();
out.ops.push({ op: 'move', from: beforeMove, to: s, notice: u.notice });
L.observe('Dragged ' + SUBJECT + ' from x ' + beforeMove.x + ', y ' + beforeMove.y + ' one inch down: it now sits at x ' + s.x + ', y ' + s.y + '; notice "' + u.notice + '".');
note('Moved', r.screenshot, { state: s, ui: u });

// ---- 3. resize --------------------------------------------------------------
const beforeResize = await byId(out.newId);
r = await L.step('Widen the building through the inspector', 'The footprint width changes', async p => {
  await selectFromList(SUBJECT);
  await openDimensions();
  const f = p.getByLabel('Footprint width');
  await L.click(f); await f.fill('4'); await p.keyboard.press('Enter');
  await p.waitForTimeout(700);
});
s = await byId(out.newId);
u = await ui();
out.ops.push({ op: 'resize', from: beforeResize, to: s, notice: u.notice });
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
s = await byId(out.newId);
u = await ui();
out.ops.push({ op: 'recolour', to: s, notice: u.notice });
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
  await clickCell(16, 24);
  await setMode('Select');
});
let sig = await signature();
u = await ui();
out.ops.push({ op: 'marker', counts: sig.counts, notice: u.notice });
L.observe('Placed a Point of interest at cell 16,24 (badge "' + out.badgePlace + '"): markers went from ' + beforeMarker.counts.markers + ' to ' + sig.counts.markers + '; mode is back to "' + u.modeBadge + '"; notice "' + u.notice + '".');
note('Marker placed', r.screenshot, { counts: sig.counts, ui: u });

// ---- 6 and 7. build a neighbour sharing an edge, then join ------------------
const host = await byId(out.newId);
const beforeNeighbour = await signature();
r = await L.step('Build a neighbour sharing an edge, then join the two', 'The buildings merge into one structure', async p => {
  out.badgeBuild2 = await buildDrag([Math.ceil(host.x + host.w), Math.floor(host.y)], [Math.ceil(host.x + host.w) + 2, Math.floor(host.y) + 2]);
  const afterNeighbour = await signature();
  out.neighbourId = afterNeighbour.ids.find(id => !beforeNeighbour.ids.includes(id)) ?? null;
  out.neighbour = out.neighbourId ? await byId(out.neighbourId) : null;
  if (out.neighbourId) {
    await selectFromList(SUBJECT);
    // Shift-clicking the neighbour on the canvas adds it by identity, which is
    // safer than the panel list while duplicate names exist.
    await clickCell(Math.floor(out.neighbour.x) + 1, Math.floor(out.neighbour.y) + 1, { shift: true });
    out.joinSelection = (await ui()).inspectorTitle;
    const join = p.locator('.inspector button').filter({ hasText: 'Join buildings' }).first();
    out.joinDisabled = await join.isDisabled().catch(() => null);
    if (out.joinDisabled === false) { await L.click(join); await p.waitForTimeout(900); }
  }
});
sig = await signature();
u = await ui();
const joined = await byId(out.newId);
out.ops.push({ op: 'join', survivor: joined, neighbour: out.neighbour, counts: sig.counts, notice: u.notice });
L.observe('Built a neighbour at ' + JSON.stringify(out.neighbour && { name: out.neighbour.name, x: out.neighbour.x, y: out.neighbour.y, w: out.neighbour.w, d: out.neighbour.d }) + ' (badge "' + out.badgeBuild2 + '") sharing an edge with ' + SUBJECT + ', selected both (' + out.joinSelection + ') and joined: Join was enabled (' + (out.joinDisabled === false) + '). The survivor is ' + JSON.stringify(joined) + '; structures now ' + sig.counts.structures + '; notice "' + u.notice + '".');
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
out.ops.push({ op: 'delete', counts: sig.counts, notice: u.notice, gone: !sig.names.includes(SUBJECT) });
L.observe('Deleted ' + SUBJECT + ': structures went from ' + beforeDelete.counts.structures + ' to ' + sig.counts.structures + ' and the name is gone (' + !sig.names.includes(SUBJECT) + '); notice "' + u.notice + '".');
note('Deleted', r.screenshot, { counts: sig.counts, ui: u });

const finalBoard = await signature();
out.finalCounts = finalBoard.counts;
const op = (n) => out.ops.find(o => o.op === n) || {};

L.assess(1, (op('build').result && op('move').to.y !== op('move').from.y
  && op('resize').to.w !== op('resize').from.w
  && op('recolour').to.color === '#ff5500'
  && op('marker').counts.markers === beforeMarker.counts.markers + 1
  && op('join').survivor && op('join').survivor.parts === 2
  && op('delete').gone) ? 'PASSED' : 'FAILED',
  'Seven operations were applied in sequence, each visibly and each landing in stored state. Build: a right-drag in BUILD mode created a 3 x 3 building, which the application named "' + op('build').createdAs + '" and which was renamed "' + SUBJECT + '" so later selections stay unambiguous. Move: a canvas drag took it from y ' + op('move').from.y + ' to y ' + op('move').to.y + '. Resize: the inspector took its width from ' + op('resize').from.w + ' to ' + op('resize').to.w + '. Recolour: it stored ' + JSON.stringify(op('recolour').to.color) + '. Marker: a Point of interest took the marker count from ' + beforeMarker.counts.markers + ' to ' + op('marker').counts.markers + '. Join: a neighbour built sharing its edge merged into a single ' + op('join').survivor.parts + '-part structure. Delete: that structure was removed, taking the board to ' + op('delete').counts.structures + ' structures.');

// ---- check 2: undo all the way back, redo all the way forward --------------
r = await L.step('Undo the whole sequence', 'The board returns to exactly its starting state', async p => {
  out.undoWalk = await walkHistory('Undo', original);
});
const afterUndo = await signature();
u = await ui();
out.undoBack = { matches: same(afterUndo, original), presses: out.undoWalk.presses, counts: afterUndo.counts, notice: u.notice };
L.observe('Pressed Undo ' + out.undoWalk.presses + ' times: the board signature ' + (out.undoBack.matches ? 'matches' : 'does NOT match') + ' the state recorded before the first edit, at ' + JSON.stringify(afterUndo.counts) + ' against ' + JSON.stringify(original.counts) + '; notice "' + u.notice + '".');
note('Undone to original', r.screenshot, { undo: out.undoBack });

r = await L.step('Redo the whole sequence', 'The board returns to exactly its edited state', async p => {
  out.redoWalk = await walkHistory('Redo', finalBoard);
});
const afterRedo = await signature();
u = await ui();
out.redoForward = { matches: same(afterRedo, finalBoard), presses: out.redoWalk.presses, counts: afterRedo.counts, notice: u.notice };
L.observe('Pressed Redo ' + out.redoWalk.presses + ' times: the board signature ' + (out.redoForward.matches ? 'matches' : 'does NOT match') + ' the final edited board, at ' + JSON.stringify(afterRedo.counts) + ' against ' + JSON.stringify(finalBoard.counts) + '; notice "' + u.notice + '".');
note('Redone to final', r.screenshot, { redo: out.redoForward });

L.assess(2, (out.undoBack.matches && out.redoForward.matches && out.undoWalk.presses > 0 && out.redoWalk.presses > 0) ? 'PASSED' : 'FAILED',
  'Undo was pressed ' + out.undoWalk.presses + ' times and the board signature returned to exactly the state captured before the first edit - every structure name, position, footprint, floor count, height, colour and opacity, every element and every marker identical, at ' + JSON.stringify(out.undoBack.counts) + '. Redo was then pressed ' + out.redoWalk.presses + ' times and the signature returned to exactly the final edited board at ' + JSON.stringify(out.redoForward.counts) + '. Neither count was assumed: each walk pressed the button until the signature matched, so the history is proven to step cleanly in both directions across a mixed sequence of build, rename, move, resize, recolour, marker placement, a second build, join and delete.');

// ---- check 3: the final board survives a reload ----------------------------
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
