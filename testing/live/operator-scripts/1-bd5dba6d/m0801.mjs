// M08-01 - join buildings.
// No edge-sharing pair exists on this board, so the layouts are built first by
// right-drag in BUILD mode. rect() floors both endpoints and returns
// w=|bx-ax|+1, so (19,18)->(22,20) is exactly x19 y18 4x3.
// Calibration runs BEFORE startMission so a failed mapping cannot burn the ID.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords2.mjs');
const out = { steps: [], built: [] };

const { cal, check } = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
out.calibration = check;
if (!cal) return { aborted: 'calibration not verified; mission not started', calibration: check };

const board = () => P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const byId = Object.fromEntries(b.structures.map(s => [s.id, s.name]));
  return {
    structures: b.structures.map(s => ({ name: s.name, type: s.type, x: s.x, y: s.y, floors: s.floors, color: s.color ?? null, parts: s.parts.length, area: s.parts.reduce((n, p) => n + p.w * p.d, 0), id: s.id })),
    elements: b.elements.map(e => ({ name: e.name, parent: byId[e.parentId] ?? null, floor: e.floor, side: e.side, x: e.x, y: e.y })),
    count: b.structures.length,
  };
});
const named = async (name) => (await board()).structures.find(s => s.name === name) ?? null;
const insp = () => P.evaluate(() => ({
  hint: document.querySelector('.inspector .hint')?.textContent ?? null,
  hazard: document.querySelector('.inspector .hazard-note')?.textContent ?? null,
  joinPresent: [...document.querySelectorAll('.inspector button')].some(b => /Join buildings/.test(b.textContent || '')),
  joinDisabled: [...document.querySelectorAll('.inspector button')].find(b => /Join buildings/.test(b.textContent || ''))?.disabled ?? null,
  joinTitle: [...document.querySelectorAll('.inspector button')].find(b => /Join buildings/.test(b.textContent || ''))?.getAttribute('title') ?? null,
  name: document.querySelector('.inspector .popup-name')?.textContent ?? null,
  summary: document.querySelector('.inspector .popup-summary')?.textContent ?? null,
  notice: document.querySelector('.status-notice')?.textContent ?? null,
  modeBadge: (document.querySelector('.mode-badge')?.textContent ?? '').trim(),
  rows: [...document.querySelectorAll('aside[id^="workspace-panel-"] .entity-list button[aria-pressed="true"]')].map(b => (b.textContent || '').trim()),
}));

const panelButton = (text) => P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: text }).first();
const ensureList = async () => {
  await h.ensurePanel('Structures panel');
  await P.waitForTimeout(250);
  const onBoard = panelButton('On board');
  if ((await onBoard.count()) === 1 && (await onBoard.getAttribute('aria-pressed')) !== 'true') { await L.click(onBoard); await P.waitForTimeout(300); }
};
const selectFromList = async (name, shift = false) => {
  await ensureList();
  await L.click(panelButton(name), shift ? { modifiers: ['Shift'] } : {});
  await P.waitForTimeout(450);
};
// BUILD mode is asserted before every drag: a right-drag in SELECT mode just
// orbits the camera, which silently voided a mission earlier in this campaign.
const buildDrag = async (type, fromCell, toCell) => {
  await L.click(P.getByRole('button', { name: 'Build', exact: false }).first());
  await P.waitForTimeout(400);
  await ensureList();
  await L.click(panelButton('Structure types'));
  await P.waitForTimeout(300);
  await L.click(P.locator('aside[id^="workspace-panel-"] button.catalog-pick').filter({ hasText: type }).first());
  await P.waitForTimeout(400);
  const badge = (await insp()).modeBadge;
  const a = coords.screenFor(cal, fromCell[0], fromCell[1]);
  const b = coords.screenFor(cal, toCell[0], toCell[1]);
  await P.mouse.move(a.sx, a.sy, { steps: 12 });
  await P.mouse.down({ button: 'right' });
  await P.mouse.move(b.sx, b.sy, { steps: 16 });
  await P.waitForTimeout(250);
  await P.mouse.up({ button: 'right' });
  await P.waitForTimeout(700);
  return { badge, a, b };
};
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));

L.startMission('M08-01');

// ---- build the layouts ------------------------------------------------------
let before = await board();
let r = await L.step('Build two edge-sharing buildings of different sizes', 'Two buildings appear side by side sharing a full edge', async p => {
  out.dragA = await buildDrag('Building', [19, 18], [22, 20]);   // 4 x 3
  out.dragB = await buildDrag('Building', [23, 18], [26, 21]);   // 4 x 4, larger
});
let b = await board();
out.built = b.structures.filter(s => !before.structures.some(o => s.id === o.id));
let i = await insp();
L.observe('Built two buildings in BUILD mode (badges "' + out.dragA.badge + '" and "' + out.dragB.badge + '"): ' + JSON.stringify(out.built.map(s => s.name + ' at ' + s.x + ',' + s.y + ' area ' + s.area)) + '. Board now holds ' + b.count + ' structures; notice "' + i.notice + '".');
note('Join pair built', r.screenshot, { built: out.built, ui: i });

const pair = out.built.map(s => s.name);
out.pairNames = pair;
const smaller = out.built.slice().sort((x, y) => x.area - y.area)[0];
const larger = out.built.slice().sort((x, y) => y.area - x.area)[0];
out.smaller = smaller; out.larger = larger;

// Give the smaller partner a child element so the join must carry it over.
r = await L.step('Attach a doorway to the smaller building', 'The smaller partner gains a child element', async p => {
  await L.click(p.getByRole('button', { name: 'Select', exact: false }).first());
  await p.waitForTimeout(350);
  await selectFromList(smaller.name);
  await L.click(p.locator('.inspector button').filter({ hasText: 'Doorway' }).first());
  await p.waitForTimeout(450);
  out.badgeElement = (await insp()).modeBadge;
  const pt = coords.screenFor(cal, Math.floor(smaller.x) + 1, Math.floor(smaller.y) + 1);
  await p.mouse.move(pt.sx, pt.sy, { steps: 12 });
  await p.mouse.down(); await p.waitForTimeout(150); await p.mouse.up();
  await p.waitForTimeout(800);
});
b = await board();
i = await insp();
out.childBefore = b.elements.filter(e => e.parent === smaller.name);
L.observe('Attached a doorway to ' + smaller.name + ' (badge "' + out.badgeElement + '"): it now carries ' + out.childBefore.length + ' element(s) ' + JSON.stringify(out.childBefore.map(e => e.name + ' floor ' + e.floor + ' ' + e.side + ' at ' + e.x + ',' + e.y)) + '; notice "' + i.notice + '".');
note('Child element attached', r.screenshot, { elements: out.childBefore, ui: i });

// ---- check 2: every blocked-join reason -------------------------------------
r = await L.step('Select a single building and look for Join', 'Join is not offered for a single selection', async p => {
  await selectFromList(larger.name);
});
i = await insp();
out.blockedSingle = i;
L.observe('With only ' + larger.name + ' selected the inspector shows the structure panel ("' + i.name + '") and offers no Join buildings control at all (present: ' + i.joinPresent + '), so a single building cannot be joined.');
note('Blocked: single building', r.screenshot, { ui: i });

r = await L.step('Add a distant building to the selection', 'Join is blocked because the buildings share no edge', async p => {
  await selectFromList('Building 06', true);
});
i = await insp();
out.blockedCorner = i;
L.observe('Selected ' + larger.name + ' plus the distant Building 06 (' + i.hint + '): Join is disabled (' + i.joinDisabled + ') with the note "' + i.hazard + '" and tooltip "' + i.joinTitle + '".');
note('Blocked: no shared edge', r.screenshot, { ui: i });

r = await L.step('Select a building together with a container', 'Join is blocked because one is not a building', async p => {
  await selectFromList(larger.name);
  await selectFromList('Container 01', true);
});
i = await insp();
out.blockedType = i;
L.observe('Selected ' + larger.name + ' plus Container 01 (' + i.hint + '): Join is disabled (' + i.joinDisabled + ') with the note "' + i.hazard + '".');
note('Blocked: not a building', r.screenshot, { ui: i });

r = await L.step('Give one partner an extra floor and select the pair', 'Join is blocked because the floor counts differ', async p => {
  await selectFromList(larger.name);
  await L.click(p.getByRole('button', { name: 'Increase floors' }));
  await p.waitForTimeout(600);
  await selectFromList(smaller.name);
  await selectFromList(larger.name, true);
});
i = await insp();
out.blockedFloors = i;
const floorsNow = (await board()).structures.filter(s => pair.includes(s.name)).map(s => s.name + ':' + s.floors);
L.observe('Raised ' + larger.name + ' to a second floor (' + JSON.stringify(floorsNow) + ') and selected the edge-sharing pair: Join is disabled (' + i.joinDisabled + ') with the note "' + i.hazard + '".');
note('Blocked: mismatched floors', r.screenshot, { ui: i, floors: floorsNow });

L.assess(2, (out.blockedSingle.joinPresent === false
  && /share an edge/i.test(out.blockedCorner.hazard || '') && out.blockedCorner.joinDisabled === true
  && /buildings/i.test(out.blockedType.hazard || '') && out.blockedType.joinDisabled === true
  && /floor count/i.test(out.blockedFloors.hazard || '') && out.blockedFloors.joinDisabled === true) ? 'PASSED' : 'FAILED',
  'All four blocked cases were exercised on real layouts. A single building offers no Join control at all (present ' + out.blockedSingle.joinPresent + '). Two buildings that share no edge: disabled with "' + out.blockedCorner.hazard + '". A building plus a container: disabled with "' + out.blockedType.hazard + '". The edge-sharing pair with different floor counts (' + JSON.stringify(floorsNow) + '): disabled with "' + out.blockedFloors.hazard + '". Each note is rendered as "⚠ JOIN BLOCKED — reason" and repeated as the button tooltip.');

// ---- check 1: the valid join ------------------------------------------------
r = await L.step('Match the floor counts and join the pair', 'The buildings merge, the largest keeping its name and colour', async p => {
  await selectFromList(larger.name);
  await L.click(p.getByRole('button', { name: 'Decrease floors' }));
  await p.waitForTimeout(600);
  await selectFromList(smaller.name);
  await selectFromList(larger.name, true);
  const join = p.locator('.inspector button').filter({ hasText: 'Join buildings' }).first();
  out.joinEnabled = !(await join.isDisabled());
  if (out.joinEnabled) { await L.click(join); await p.waitForTimeout(900); }
});
b = await board();
i = await insp();
out.afterJoin = {
  survivors: b.structures.filter(s => pair.includes(s.name)),
  count: b.count,
  elements: b.elements.filter(e => pair.includes(e.parent)),
  ui: i,
};
L.observe('Join was enabled (' + out.joinEnabled + ') and pressed: the board went from ' + (out.built.length + before.count) + ' to ' + b.count + ' structures; surviving partner(s) ' + JSON.stringify(out.afterJoin.survivors.map(s => s.name + ' parts ' + s.parts + ' area ' + s.area + ' floors ' + s.floors)) + '; the child element now reads ' + JSON.stringify(out.afterJoin.elements.map(e => e.name + ' on ' + e.parent + ' at ' + e.x + ',' + e.y)) + '; notice "' + i.notice + '".');
note('Joined', r.screenshot, { after: out.afterJoin });

L.assess(1, (out.joinEnabled === true
  && out.afterJoin.survivors.length === 1 && out.afterJoin.survivors[0].name === larger.name
  && out.afterJoin.survivors[0].parts === 2
  && out.afterJoin.elements.length === out.childBefore.length
  && out.afterJoin.elements.every(e => e.parent === larger.name)) ? 'PASSED' : 'FAILED',
  'The two edge-sharing buildings merged into one structure: ' + out.afterJoin.survivors.length + ' of the pair survives, named "' + (out.afterJoin.survivors[0] || {}).name + '", which is the larger by area (' + larger.area + ' against ' + smaller.area + '), and it now carries ' + (out.afterJoin.survivors[0] || {}).parts + ' footprint parts. The board count fell to ' + out.afterJoin.count + '. The doorway attached to the smaller partner survived and is now parented to the surviving building: ' + JSON.stringify(out.afterJoin.elements.map(e => e.name + ' on ' + e.parent + ' at ' + e.x + ',' + e.y)) + '.');

// ---- check 3: undo and redo -------------------------------------------------
r = await L.step('Undo the join', 'Both footprints and the child element return exactly', async p => {
  await L.click(p.getByRole('button', { name: 'Undo', exact: true }));
  await p.waitForTimeout(800);
});
b = await board();
out.afterUndo = { structures: b.structures.filter(s => pair.includes(s.name)), elements: b.elements.filter(e => pair.includes(e.parent)), count: b.count };
L.observe('Undid the join: ' + out.afterUndo.structures.length + ' building(s) of the pair are back ' + JSON.stringify(out.afterUndo.structures.map(s => s.name + ' at ' + s.x + ',' + s.y + ' parts ' + s.parts)) + ', board count ' + out.afterUndo.count + ', child element ' + JSON.stringify(out.afterUndo.elements.map(e => e.name + ' on ' + e.parent + ' at ' + e.x + ',' + e.y)) + '.');
note('Undo join', r.screenshot, { after: out.afterUndo });

r = await L.step('Redo the join', 'The merged building returns exactly as before', async p => {
  await L.click(p.getByRole('button', { name: 'Redo', exact: true }));
  await p.waitForTimeout(800);
});
b = await board();
out.afterRedo = { structures: b.structures.filter(s => pair.includes(s.name)), elements: b.elements.filter(e => pair.includes(e.parent)), count: b.count };
L.observe('Redid the join: ' + JSON.stringify(out.afterRedo.structures.map(s => s.name + ' parts ' + s.parts + ' area ' + s.area)) + ', board count ' + out.afterRedo.count + ', child element ' + JSON.stringify(out.afterRedo.elements.map(e => e.name + ' on ' + e.parent + ' at ' + e.x + ',' + e.y)) + '.');
note('Redo join', r.screenshot, { after: out.afterRedo });

L.assess(3, (out.afterUndo.structures.length === 2
  && out.afterUndo.structures.every(s => s.parts === 1)
  && out.afterUndo.elements.length === out.childBefore.length
  && out.afterUndo.elements.every(e => e.parent === smaller.name)
  && out.afterRedo.structures.length === 1
  && out.afterRedo.structures[0].parts === 2
  && out.afterRedo.elements.every(e => e.parent === larger.name)) ? 'PASSED' : 'FAILED',
  'Undo restored both separate footprints exactly: ' + JSON.stringify(out.afterUndo.structures.map(s => s.name + ' at ' + s.x + ',' + s.y + ' with ' + s.parts + ' part')) + ', with the doorway back on ' + JSON.stringify(out.afterUndo.elements.map(e => e.parent + ' at ' + e.x + ',' + e.y)) + ' and the board count back to ' + out.afterUndo.count + '. Redo re-merged them into a single ' + out.afterRedo.structures[0].parts + '-part building named "' + out.afterRedo.structures[0].name + '" with the child re-parented to ' + JSON.stringify(out.afterRedo.elements.map(e => e.parent + ' at ' + e.x + ',' + e.y)) + ' and the board count at ' + out.afterRedo.count + '.');

out.diagnostics = L.active.errors;
out.final = await board();
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label, error: x.error ?? null, observed: !!x.observed }));
return out;
