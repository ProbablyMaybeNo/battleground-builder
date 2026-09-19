// M09-03 - openings hosted on interior walls.
//
// Host: Building 01 (5,9, 6 x 4, two floors). Its floor-1 interior wall 10ee5b70
// is north-facing, 3 inch long, centred at local 3,3, with the M08-05 doorway
// attached at its centre. For 1 inch openings the wall has three slots, local
// x 2 / 3 / 4 (model.ts interiorElement: offset = round(pointer - centre) clamped
// to +/-(wall - opening)/2; attaches when within 0.85 inch).
//
// Instruments: the stored element (wallId, x, y, side, floor), the scene label
// Entities.tsx renders for a preview or selected element ("SNAPPED TO WALL · Floor
// N"), the element inspector (Inspector.tsx ElementProperties), and the status
// notice. Refusals come from two different guards: addElement's exact-duplicate
// check (same type, floor, x, y, side) and reconcileWallAttachments' same-wall
// overlap check, surfaced by commit's catch.
//
// Aim uses the local mapping measured by localcal0903 (readout flips, +/-0.15 inch
// bracket-verified). Everything before startMission is read-only.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const v = ctx.vars.m0903;
if (!v || !v.local) return { aborted: 'no verified local mapping' };
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = { steps: [] };
const HOST = 'Building 01';

const readCamera = () => P.evaluate(() => (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s*(\w+)/)?.[1] ?? null);
const readCell = async () => {
  const text = await P.evaluate(() => document.querySelector('.coordinates')?.textContent ?? '');
  const m = text.match(/X\s*(\d+)\s*Y\s*(\d+)/);
  return m ? [Number(m[1]), Number(m[2])] : null;
};
const { xline, columns: [A, B] } = v.local;
const syFor = (X, Y) => { const ya = (Y - A.c) / A.a, yb = (Y - B.c) / B.a; return Math.round(ya + (yb - ya) * (X - A.X) / (B.X - A.X)); };
const at = (X, Y) => ({ sx: Math.round((X - xline.c) / xline.a), sy: syFor(X, Y) });
const T = v.targets;

const board = () => P.evaluate((host) => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const s = b.structures.find(x => x.name === host);
  const children = s ? b.elements.filter(e => e.parentId === s.id) : [];
  const wall = children.find(e => e.type === 'wall' && e.placement === 'interior' && e.floor === 1) ?? null;
  return {
    hostId: s ? s.id : null,
    wall,
    children,
    onWall: wall ? children.filter(e => e.wallId === wall.id).map(e => ({ id: e.id, type: e.type, x: e.x, y: e.y, width: e.width })) : [],
    elementIds: b.elements.map(e => e.id),
    counts: { structures: b.structures.length, elements: b.elements.length, markers: b.markers.length },
  };
}, HOST);
const ui = () => P.evaluate(() => ({
  notice: document.querySelector('.status-notice')?.textContent ?? null,
  badge: (document.querySelector('.mode-badge')?.textContent ?? '').trim(),
}));
const labels = () => P.evaluate(() => [...document.querySelectorAll('.scene-label')].map(el => (el.textContent || '').replace(/\s+/g, ' ').trim()));
const previewLabel = async () => (await labels()).find(t => /CLICK TO PLACE|OUTSIDE BUILDING/.test(t)) ?? null;
const inspector = () => P.evaluate(() => {
  const ins = document.querySelector('.inspector');
  if (!ins) return null;
  const lines = [...ins.querySelectorAll('.property-line')].map(l => [(l.querySelector('span')?.textContent ?? '').trim(), (l.querySelector('b')?.textContent ?? '').trim()]);
  const rot = [...ins.querySelectorAll('button')].find(b => /Rotate 90°/.test(b.textContent || ''));
  return {
    name: ins.querySelector('input[aria-label="Name"]')?.value ?? null,
    back: (ins.querySelector('.back-link')?.textContent ?? '').trim() || null,
    lines,
    floorLine: lines.find(([k]) => k === 'Floor')?.[1] ?? null,
    floorInputs: ins.querySelectorAll('input[aria-label="Floor"]').length,
    floorInputValue: ins.querySelector('input[aria-label="Floor"]')?.value ?? null,
    hints: [...ins.querySelectorAll('.hint')].map(x => (x.textContent || '').trim()),
    rotate: rot ? { text: (rot.textContent || '').trim(), disabled: rot.disabled, title: rot.getAttribute('title') } : null,
  };
});
const created = (before, after) => after.children.filter(e => !before.elementIds.includes(e.id));
const fmt = (e) => e ? `${e.type} "${e.name}" at local ${e.x},${e.y}, side ${e.side}, floor ${e.floor}, ${e.width}″, wallId ${e.wallId ?? 'none'}` : 'NOTHING CREATED';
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
const prepareInterior = async () => {
  const interior = P.locator('.inspector button').filter({ hasText: 'Inside building' }).first();
  if ((await interior.getAttribute('aria-pressed')) !== 'true') { await L.click(interior); await P.waitForTimeout(350); }
  const floor1 = P.locator('.inspector').getByRole('button', { name: 'Select floor 1', exact: true });
  if ((await floor1.getAttribute('aria-pressed')) !== 'true') { await L.click(floor1); await P.waitForTimeout(300); }
};
const arm = async (type) => {
  await selectHost();
  await prepareInterior();
  await L.click(P.locator('.inspector button').filter({ hasText: new RegExp('^\\+?\\s*' + type + '$') }).first());
  await P.waitForTimeout(450);
};
const hoverAt = async (X, Y) => { const pt = at(X, Y); await P.mouse.move(pt.sx, pt.sy, { steps: 12 }); await P.waitForTimeout(500); return pt; };
const clickHere = async () => { await P.mouse.down(); await P.waitForTimeout(140); await P.mouse.up(); await P.waitForTimeout(800); };

// ---------- pre-flight (read-only) -------------------------------------------
out.preflight = { camera: await readCamera() };
if (out.preflight.camera !== 'TOP') return { aborted: 'camera is not TOP', preflight: out.preflight };
out.preflight.spot = [];
for (const [X, Y] of [[8.85, 12.15], [9.15, 11.85]]) {
  const pt = at(X, Y); await P.mouse.move(pt.sx, pt.sy, { steps: 3 }); await P.waitForTimeout(150);
  const got = await readCell();
  out.preflight.spot.push({ X, Y, got, ok: !!got && got[0] === Math.floor(X) && got[1] === Math.floor(Y) });
}
if (!out.preflight.spot.every(s => s.ok)) return { aborted: 'mapping spot check failed', preflight: out.preflight };
const start = await board();
out.start = { counts: start.counts, wall: start.wall, onWall: start.onWall };
if (!start.wall || start.wall.side !== 'north' || start.wall.width !== 3 || start.onWall.length !== 1 || start.onWall[0].x !== 3) {
  return { aborted: 'wall precondition differs', start: out.start };
}

// ---------- the mission ------------------------------------------------------
L.startMission('M09-03');

// ---- check 1: openings near the wall snap to it and attach -------------------
let before = await board();
let r = await L.step('Arm a Window inside Building 01 and click just east of the doorway on the interior wall', 'The preview reads SNAPPED TO WALL and the window attaches to the wall', async () => {
  await arm('Window');
  out.windowArmed = await ui();
  await hoverAt(...T.eastSlot);
  out.windowPreview = await previewLabel();
  await clickHere();
});
let after = await board();
let u = await ui();
out.window = created(before, after)[0] ?? null;
out.windowPlacedLabel = (await labels()).find(t => /SNAPPED TO WALL/.test(t) && !/CLICK TO PLACE/.test(t)) ?? null;
L.observe('Armed a Window from the Building 01 inspector (badge "' + out.windowArmed.badge + '") and pointed at board ' + T.eastSlot.join(',') + ', 1.2 inch east of the wall centre and 0.1 inch off its line: the preview label read "' + out.windowPreview + '". Clicking created ' + fmt(out.window) + '; wall id is ' + start.wall.id + '. Elements ' + before.counts.elements + ' -> ' + after.counts.elements + '; notice "' + u.notice + '"; badge "' + u.badge + '"; placed-element label "' + out.windowPlacedLabel + '".');
note('Window on wall', r.screenshot, { window: out.window, preview: out.windowPreview, ui: u });

before = await board();
r = await L.step('Arm a Doorway and click just west of the existing doorway on the same wall', 'The preview reads SNAPPED TO WALL and the doorway attaches to the wall', async () => {
  await arm('Doorway');
  out.doorArmed = await ui();
  await hoverAt(...T.westSlot);
  out.doorPreview = await previewLabel();
  await clickHere();
});
after = await board();
u = await ui();
out.door = created(before, after)[0] ?? null;
out.doorPlacedLabel = (await labels()).find(t => /SNAPPED TO WALL/.test(t) && !/CLICK TO PLACE/.test(t)) ?? null;
L.observe('Armed a Doorway (badge "' + out.doorArmed.badge + '") and pointed at board ' + T.westSlot.join(',') + ', 1.2 inch west of the wall centre: the preview label read "' + out.doorPreview + '". Clicking created ' + fmt(out.door) + '. Elements ' + before.counts.elements + ' -> ' + after.counts.elements + '; the wall now carries ' + JSON.stringify(after.onWall.map(e => e.type + '@' + e.x)) + '; notice "' + u.notice + '"; placed-element label "' + out.doorPlacedLabel + '".');
note('Doorway on wall', r.screenshot, { door: out.door, preview: out.doorPreview, onWall: after.onWall, ui: u });

const attached = (e, x) => !!e && e.wallId === start.wall.id && e.x === x && e.y === start.wall.y && e.side === start.wall.side && e.floor === start.wall.floor && e.placement === 'interior';
out.check1 = {
  window: attached(out.window, 4) && out.window.type === 'window',
  door: attached(out.door, 2) && out.door.type === 'doorway',
  previews: /SNAPPED TO WALL/.test(out.windowPreview || '') && /SNAPPED TO WALL/.test(out.doorPreview || ''),
  placedLabels: /SNAPPED TO WALL/.test(out.windowPlacedLabel || '') && /SNAPPED TO WALL/.test(out.doorPlacedLabel || ''),
  onWall: after.onWall.length === 3,
};
L.assess(1, Object.values(out.check1).every(Boolean) ? 'PASSED' : 'FAILED',
  'Both opening types attach to the interior wall. A Window pointed 1.2 inch east of the wall centre previewed as "' + out.windowPreview + '" and stored as ' + fmt(out.window) + '. A Doorway pointed 1.2 inch west previewed as "' + out.doorPreview + '" and stored as ' + fmt(out.door) + '. The wall id is ' + start.wall.id + ', so both carry the stored link, and both sit exactly on the wall line (local y ' + start.wall.y + ', side ' + start.wall.side + ') in the one-inch slots either side of the M08-05 doorway. After placement each selected element still labels itself "SNAPPED TO WALL": "' + out.windowPlacedLabel + '" and "' + out.doorPlacedLabel + '". The wall now hosts ' + after.onWall.length + ' openings: ' + JSON.stringify(after.onWall.map(e => e.type + ' at x ' + e.x)) + '.');

// ---- check 2: attached element inspector vs an unattached interior element ----
r = await L.step('Inspect the attached Doorway and hover its Rotate 90° button', 'Floor reads "1 · follows wall" and Rotate 90° is disabled with its tooltip', async p => {
  out.attachedInspector = await inspector();
  const rot = p.locator('.inspector button').filter({ hasText: 'Rotate 90°' }).first();
  if (await rot.count()) { const box = await rot.boundingBox(); if (box) { await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 12 }); await p.waitForTimeout(1200); } }
});
const ai = out.attachedInspector;
L.observe('With the new Doorway selected the element inspector shows name "' + (ai && ai.name) + '", back-link "' + (ai && ai.back) + '", property lines ' + JSON.stringify(ai && ai.lines) + ', hints ' + JSON.stringify(ai && ai.hints) + '. Editable Floor inputs: ' + (ai && ai.floorInputs) + '. Rotate button: ' + JSON.stringify(ai && ai.rotate) + '. The pointer was held over the disabled button; a native title tooltip is drawn by the browser outside the page, so the screenshot cannot show it and the title attribute is the evidence.');
note('Attached doorway inspector', r.screenshot, { inspector: ai });

r = await L.step('Open the unattached interior wall from Attached elements for comparison', 'The wall has an editable Floor field and an enabled Rotate 90° with no tooltip', async p => {
  await selectHost();
  const now = await board();
  const index = now.children.findIndex(e => e.id === start.wall.id);
  const details = p.locator('.inspector details').filter({ has: p.locator('summary', { hasText: 'Attached elements' }) }).first();
  if (!(await details.evaluate(d => d.open))) { await L.click(details.locator('summary')); await p.waitForTimeout(350); }
  const row = p.locator('.inspector .entity-list button').nth(index);
  out.wallRowText = (await row.textContent() || '').replace(/\s+/g, ' ').trim();
  if (/Wall/.test(out.wallRowText) && /north/.test(out.wallRowText)) { await L.click(row); await p.waitForTimeout(500); }
  out.wallInspector = await inspector();
});
const wi = out.wallInspector;
L.observe('Selected the interior wall through Building 01 -> Attached elements (row "' + out.wallRowText + '"). Its inspector shows name "' + (wi && wi.name) + '", property lines ' + JSON.stringify(wi && wi.lines) + ', hints ' + JSON.stringify(wi && wi.hints) + ', editable Floor inputs ' + (wi && wi.floorInputs) + ' (value ' + (wi && wi.floorInputValue) + '), Rotate button ' + JSON.stringify(wi && wi.rotate) + '.');
note('Unattached wall inspector', r.screenshot, { inspector: wi });

out.check2 = {
  followsWall: !!ai && ai.floorLine === '1 · follows wall',
  noFloorInput: !!ai && ai.floorInputs === 0,
  attachHint: !!ai && ai.hints.some(t => /Attached to interior wall/.test(t)),
  rotateDisabled: !!ai && !!ai.rotate && ai.rotate.disabled === true,
  tooltip: !!ai && !!ai.rotate && ai.rotate.title === 'Orientation follows the attached wall',
  contrastFloor: !!wi && wi.floorInputs === 1 && wi.floorLine === null,
  contrastRotate: !!wi && !!wi.rotate && wi.rotate.disabled === false && !wi.rotate.title,
};
L.assess(2, Object.values(out.check2).every(Boolean) ? 'PASSED' : 'FAILED',
  'The attached Doorway\'s inspector shows Floor as the read-only line "' + (ai && ai.floorLine) + '" with ' + (ai && ai.floorInputs) + ' editable Floor inputs, carries the hint ' + JSON.stringify(ai && ai.hints.find(t => /Attached/.test(t))) + ', and renders Rotate 90° as ' + JSON.stringify(ai && ai.rotate) + ': disabled, with the tooltip text "' + (ai && ai.rotate && ai.rotate.title) + '". The comparison proves those are consequences of the wall link rather than of interior placement in general: the unattached interior wall on the same floor shows an editable Floor field (' + (wi && wi.floorInputs) + ' input, value ' + (wi && wi.floorInputValue) + ', no "follows wall" line) and Rotate 90° ' + JSON.stringify(wi && wi.rotate) + '. The tooltip was checked through the title attribute, because the browser draws native tooltips outside the page where a screenshot cannot capture them.');

// ---- check 3: overlap and duplicate refusals ---------------------------------
before = await board();
r = await L.step('Arm a Window, set Element length to 2, and click where it would overlap the openings on the wall', 'The 2″ window is refused because openings on one wall must not overlap', async p => {
  await arm('Window');
  const f = p.locator('.inspector').getByLabel('Element length');
  await L.click(f); await f.fill('2'); await p.keyboard.press('Tab');
  await p.waitForTimeout(450);
  out.wideArmedNotice = (await ui()).notice;
  await hoverAt(...T.wide);
  out.widePreview = await previewLabel();
  await clickHere();
});
after = await board();
u = await ui();
out.wide = { created: created(before, after).length, notice: u.notice, armedNotice: out.wideArmedNotice, preview: out.widePreview, badge: u.badge, onWall: after.onWall.length };
L.observe('Armed a Window, set Element length to 2 and pointed at board ' + T.wide.join(',') + ': the preview read "' + out.widePreview + '" (a 2 inch opening clamps to offset 0.5, spanning local x 2.5-4.5 across the doorway at 3 and the window at 4). The notice before clicking was "' + out.wideArmedNotice + '". Clicking created ' + out.wide.created + ' elements (count ' + before.counts.elements + ' -> ' + after.counts.elements + '), notice now "' + u.notice + '", badge "' + u.badge + '", wall still hosts ' + after.onWall.length + ' openings.');
note('2 inch overlap refused', r.screenshot, { wide: out.wide });

before = await board();
r = await L.step('Arm a 1″ Window and click on the wall centre, where the doorway already is', 'A different opening type at the same spot is refused as an overlap', async () => {
  await P.keyboard.press('Escape'); await P.waitForTimeout(400);
  await arm('Window');
  out.centreArmedNotice = (await ui()).notice;
  await hoverAt(...T.centre);
  out.centrePreview = await previewLabel();
  await clickHere();
});
after = await board();
u = await ui();
out.centre = { created: created(before, after).length, notice: u.notice, armedNotice: out.centreArmedNotice, preview: out.centrePreview, badge: u.badge };
L.observe('Escaped the 2 inch window, re-armed a Window (length back to 1: notice "' + out.centreArmedNotice + '") and pointed at the wall centre, board ' + T.centre.join(',') + ': preview "' + out.centrePreview + '". Clicking created ' + out.centre.created + ' elements (count ' + before.counts.elements + ' -> ' + after.counts.elements + '), notice "' + u.notice + '", badge "' + u.badge + '".');
note('Window over doorway refused', r.screenshot, { centre: out.centre });

before = await board();
r = await L.step('Arm a Window and click the east slot the first Window already occupies', 'An identical opening at the same position is refused as a duplicate', async () => {
  await P.keyboard.press('Escape'); await P.waitForTimeout(400);
  await arm('Window');
  out.dupArmedNotice = (await ui()).notice;
  await hoverAt(...T.eastSlot);
  out.dupPreview = await previewLabel();
  await clickHere();
});
after = await board();
u = await ui();
out.dup = { created: created(before, after).length, notice: u.notice, armedNotice: out.dupArmedNotice, preview: out.dupPreview, badge: u.badge };
L.observe('Re-armed a Window (notice "' + out.dupArmedNotice + '") and pointed at board ' + T.eastSlot.join(',') + ', the slot the check-1 Window holds: preview "' + out.dupPreview + '". Clicking created ' + out.dup.created + ' elements (count ' + before.counts.elements + ' -> ' + after.counts.elements + '), notice "' + u.notice + '", badge "' + u.badge + '".');
note('Duplicate refused', r.screenshot, { dup: out.dup });

r = await L.step('Press Escape to leave element placement', 'Placement ends and the board holds only the two openings added in check 1', async () => {
  await P.keyboard.press('Escape'); await P.waitForTimeout(600);
});
after = await board();
u = await ui();
out.exit = { badge: u.badge, counts: after.counts, onWall: after.onWall, addedOverall: after.counts.elements - start.counts.elements };
L.observe('Pressed Escape: badge "' + u.badge + '". The board holds ' + after.counts.elements + ' elements, ' + out.exit.addedOverall + ' more than the ' + start.counts.elements + ' at the start, and the wall hosts ' + JSON.stringify(after.onWall.map(e => e.type + '@' + e.x + ' ' + e.width + '″')) + '.');
note('Exit', r.screenshot, { exit: out.exit });

const fresh = (o) => o.armedNotice !== o.notice;
out.check3 = {
  wide: out.wide.created === 0 && /must not overlap/.test(out.wide.notice || '') && fresh(out.wide) && /SNAPPED TO WALL/.test(out.wide.preview || '') && /2″/.test(out.wide.preview || ''),
  centre: out.centre.created === 0 && /must not overlap/.test(out.centre.notice || '') && fresh(out.centre) && /SNAPPED TO WALL/.test(out.centre.preview || ''),
  duplicate: out.dup.created === 0 && /already exists at that position/.test(out.dup.notice || '') && fresh(out.dup),
  nothingElse: out.exit.addedOverall === 2 && out.exit.onWall.length === 3 && out.exit.badge === 'SELECT',
};
L.assess(3, Object.values(out.check3).every(Boolean) ? 'PASSED' : 'FAILED',
  'Both refusal guards fire with readable notices and neither creates anything. Partial overlap: a 2 inch Window previewed as "' + out.wide.preview + '", snapped to offset 0.5 across the doorway and the window, and was refused with "' + out.wide.notice + '", created ' + out.wide.created + '. Full overlap by a different type: a 1 inch Window at the wall centre, over the doorway, previewed "' + out.centre.preview + '" and was refused with "' + out.centre.notice + '", created ' + out.centre.created + '. It is not treated as a duplicate, because the duplicate guard compares type. Exact duplicate: a Window on the slot the check-1 Window holds was refused with "' + out.dup.notice + '", created ' + out.dup.created + '. Each notice replaced the arming prompt shown just before its click ("' + out.dup.armedNotice + '"), so none is a stale message. After Escape (badge "' + out.exit.badge + '") the board holds exactly the two openings added in check 1: ' + out.exit.addedOverall + ' net new elements, and the wall hosts ' + out.exit.onWall.length + '.');

out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, a]) => (Number(k) + 1) + ':' + a.status);
return out;
