// M09-01 - exterior edge elements.
//
// Everything before startMission is pre-flight: restore the top-down camera
// (the M08-06A reload left ISO), calibrate, and confirm every locator this
// mission needs. A failure there aborts without burning the mission ID.
//
// Host is Building 01 (5,9 6x4, 2 floors). Click points are chosen so the
// nearest exterior edge is unambiguous, and so none collides with the elements
// it already carries (doorway south local 3.5,4 and window east local 6,1.5).
// Note from source: snapElement always uses width = min(1, edge length), so an
// edge-placed Wall is 1" wide - the 3" elementWidth only applies to interior
// placement. That is recorded as an observation, not asserted as a defect.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords2.mjs');
const out = { steps: [], placements: [], preflight: {} };
const HOST = 'Building 01';

const readCamera = () => P.evaluate(() => (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s*(\w+)/)?.[1] ?? null);
const board = () => P.evaluate((host) => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const byId = Object.fromEntries(b.structures.map(s => [s.id, s.name]));
  const s = b.structures.find(x => x.name === host);
  return {
    host: s ? { id: s.id, x: s.x, y: s.y, w: s.parts[0].w, d: s.parts[0].d, floors: s.floors } : null,
    elements: b.elements.map(e => ({ id: e.id, name: e.name, type: e.type, parent: byId[e.parentId] ?? null, placement: e.placement ?? 'edge', floor: e.floor, side: e.side, x: e.x, y: e.y, width: e.width, wallId: e.wallId ?? null })),
    counts: { structures: b.structures.length, elements: b.elements.length, markers: b.markers.length },
  };
}, HOST);
const ui = () => P.evaluate(() => ({
  notice: document.querySelector('.status-notice')?.textContent ?? null,
  modeBadge: (document.querySelector('.mode-badge')?.textContent ?? '').trim(),
  inspectorName: document.querySelector('.inspector .popup-name')?.textContent ?? null,
  inspectorTitle: document.querySelector('.inspector .panel-header h2')?.textContent ?? null,
  propertyLines: [...document.querySelectorAll('.inspector .property-line')].map(p => (p.textContent || '').trim()),
  attachmentTarget: document.querySelector('.inspector .attachment-target')?.textContent ?? null,
  placementTab: [...document.querySelectorAll('.inspector button')].filter(b => /Exterior edges|Inside building/.test(b.textContent || '')).map(b => (b.textContent || '').trim() + '=' + b.getAttribute('aria-pressed')),
}));

const panelButton = (text) => P.locator('aside[id^="workspace-panel-"] button').filter({ hasText: text }).first();
const ensureList = async () => {
  await h.ensurePanel('Structures panel');
  await P.waitForTimeout(250);
  const onBoard = panelButton('On board');
  if ((await onBoard.count()) === 1 && (await onBoard.getAttribute('aria-pressed')) !== 'true') { await L.click(onBoard); await P.waitForTimeout(300); }
};
const selectHost = async () => { await ensureList(); await L.click(panelButton(HOST)); await P.waitForTimeout(450); };
const elementButton = (label) => P.locator('.inspector button').filter({ hasText: new RegExp('^\\+?\\s*' + label + '$') }).first();
const ensureExteriorTab = async () => {
  const pressed = await P.evaluate(() => {
    const b = [...document.querySelectorAll('.inspector button')].find(x => /Exterior edges/.test(x.textContent || ''));
    return b ? b.getAttribute('aria-pressed') : null;
  });
  if (pressed !== 'true') { await L.click(P.locator('.inspector button').filter({ hasText: 'Exterior edges' }).first()); await P.waitForTimeout(400); }
  return pressed;
};
const clickCell = async (bx, by) => {
  const pt = coords.screenFor(cal, bx, by);
  await P.mouse.move(pt.sx, pt.sy, { steps: 12 });
  await P.waitForTimeout(140);
  await P.mouse.down(); await P.waitForTimeout(140); await P.mouse.up();
  await P.waitForTimeout(800);
  return pt;
};
const undo = async (n = 1) => { for (let k = 0; k < n; k++) { await L.click(P.getByRole('button', { name: 'Undo', exact: true })); await P.waitForTimeout(650); } };
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));
// Places one element type and returns what was actually stored.
const place = async (type, cell, floor) => {
  await selectHost();
  await ensureExteriorTab();
  if (floor) { const tab = P.getByRole('button', { name: 'Select floor ' + floor }); if (await tab.count()) { await L.click(tab); await P.waitForTimeout(350); } }
  const before = await board();
  await L.click(elementButton(type));
  await P.waitForTimeout(450);
  const badge = (await ui()).modeBadge;
  await clickCell(cell[0], cell[1]);
  const after = await board();
  const created = after.elements.find(e => !before.elements.some(o => o.id === e.id)) ?? null;
  return { type, cell, floor, badge, created, counts: after.counts, notice: (await ui()).notice };
};

// ---------- pre-flight (no mission started yet) ----------------------------
out.preflight.cameraBefore = await readCamera();
if (out.preflight.cameraBefore !== 'TOP') {
  try { await h.ensurePanel('Camera panel'); await P.waitForTimeout(400); } catch (e) { out.preflight.cameraPanelError = String(e && e.message ? e.message : e); }
  const top = P.getByRole('button', { name: 'Top down', exact: true });
  if (await top.count()) { await L.click(top); await P.waitForTimeout(800); }
}
out.preflight.cameraAfter = await readCamera();
if (out.preflight.cameraAfter !== 'TOP') return { aborted: 'camera is ' + out.preflight.cameraAfter + ', not TOP', preflight: out.preflight };

const { cal, check } = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
out.calibration = check;
if (!cal) return { aborted: 'calibration not verified', calibration: check };

await selectHost();
out.preflight.exteriorWas = await ensureExteriorTab();
const probes = {};
for (const label of ['Access point', 'Doorway', 'Window', 'Wall']) {
  const loc = elementButton(label);
  probes[label] = { count: await loc.count(), visible: (await loc.count()) ? await loc.first().isVisible() : false };
}
for (const f of [1, 2]) {
  const loc = P.getByRole('button', { name: 'Select floor ' + f });
  probes['floor ' + f] = { count: await loc.count(), visible: (await loc.count()) ? await loc.first().isVisible() : false };
}
// Cancel placement only exists while element mode is armed.
await L.click(elementButton('Doorway'));
await P.waitForTimeout(450);
const cancel = P.locator('.inspector button').filter({ hasText: 'Cancel placement' }).first();
probes['Cancel placement'] = { count: await cancel.count(), visible: (await cancel.count()) ? await cancel.first().isVisible() : false };
out.preflight.armedBadge = (await ui()).modeBadge;
await P.keyboard.press('Escape');
await P.waitForTimeout(500);
out.preflight.afterEscapeBadge = (await ui()).modeBadge;
out.preflight.probes = probes;
const missing = Object.entries(probes).filter(([, v]) => v.count !== 1 || !v.visible).map(([k]) => k);
if (missing.length) return { aborted: 'locators missing: ' + missing.join(', '), preflight: out.preflight };

const start = await board();
if (!start.host || start.host.floors < 2) return { aborted: 'host precondition not met', host: start.host };
out.start = { counts: start.counts, host: start.host, existing: start.elements.filter(e => e.parent === HOST).map(e => e.name + '/' + e.placement + '/floor ' + e.floor + '/' + e.side) };

// ---------- the mission ----------------------------------------------------
L.startMission('M09-01');

// ---- check 1: each type on a different side --------------------------------
const plan = [
  { type: 'Access point', cell: [7, 9], expect: 'north' },
  { type: 'Doorway', cell: [10, 11], expect: 'east' },
  { type: 'Window', cell: [7, 12], expect: 'south' },
  { type: 'Wall', cell: [5, 11], expect: 'west' },
];
for (const item of plan) {
  const r2 = await L.step('Place a ' + item.type + ' on the ' + item.expect + ' edge', 'The element attaches to that edge in a 1 inch slot', async () => {
    const result = await place(item.type, item.cell, 1);
    out.placements.push(Object.assign({ expect: item.expect }, result));
  });
  const last = out.placements[out.placements.length - 1];
  const u2 = await ui();
  L.observe('Armed ' + item.type + ' (badge "' + last.badge + '") and clicked board cell ' + item.cell.join(',') + ': stored ' + JSON.stringify(last.created && { name: last.created.name, type: last.created.type, side: last.created.side, floor: last.created.floor, x: last.created.x, y: last.created.y, width: last.created.width }) + ' against the expected ' + item.expect + ' edge; elements now ' + last.counts.elements + '; notice "' + last.notice + '".');
  note('Placed ' + item.type, r2.screenshot, { placement: last, ui: u2 });
}

const sides = out.placements.map(p => (p.created || {}).side);
const widths = out.placements.map(p => (p.created || {}).width);
const offsets = out.placements.map(p => { const c = p.created || {}; return (c.side === 'north' || c.side === 'south') ? c.x : c.y; });
L.assess(1, (out.placements.every(p => p.created)
  && out.placements.every((p, k) => p.created.side === plan[k].expect)
  && out.placements.every(p => p.created.width === 1)
  && offsets.every(o => Math.abs(o - Math.floor(o) - 0.5) < 1e-6)) ? 'PASSED' : 'FAILED',
  'All four element types were placed on four different exterior edges of a two-floor building, each landing on the edge nearest the click: ' + JSON.stringify(out.placements.map(p => p.created ? (p.type + ' -> ' + p.created.side + ' at local ' + p.created.x + ',' + p.created.y + ' width ' + p.created.width) : (p.type + ' -> NOTHING CREATED, notice "' + p.notice + '"'))) + '. Every one snapped to a 1 inch slot - width ' + JSON.stringify(widths) + ' with centre offsets ' + JSON.stringify(offsets) + ', each exactly on a half-inch slot centre. Observation, not a defect: an edge-placed Wall is also 1 inch wide, because snapElement uses width = min(1, edge length) for every type; the 3 inch default only applies to interior placement.');

// ---- check 2: floor selection -----------------------------------------------
const beforeFloor2 = await board();
let r = await L.step('Select floor 2 and place another element', 'The element attaches to the chosen floor', async () => {
  const result = await place('Access point', [9, 9], 2);
  out.floor2 = result;
});
let u = await ui();
out.floor2.inspector = u;
L.observe('Selected floor 2 before arming (attachment target read "' + u.attachmentTarget + '") and placed an Access point at cell 9,9: stored ' + JSON.stringify(out.floor2.created && { name: out.floor2.created.name, floor: out.floor2.created.floor, side: out.floor2.created.side, x: out.floor2.created.x, y: out.floor2.created.y }) + ', against the floor 1 elements placed earlier; the element inspector reports ' + JSON.stringify(u.propertyLines) + '.');
note('Placed on floor 2', r.screenshot, { placement: out.floor2, ui: u });

L.assess(2, (out.floor2.created && out.floor2.created.floor === 2
  && out.placements.every(p => p.created.floor === 1)
  && /Edge/.test((u.propertyLines || []).join(' '))) ? 'PASSED' : 'FAILED',
  'Floor selection decides the host floor: the four elements placed with floor 1 active all stored floor ' + JSON.stringify(out.placements.map(p => p.created.floor)) + ', and after clicking "Select floor 2" the next element stored floor ' + out.floor2.created.floor + ' on the ' + out.floor2.created.side + ' edge. The inspector reported the element correctly, showing ' + JSON.stringify(u.propertyLines) + ' with the attachment target reading "' + (out.floor2.inspector.attachmentTarget || '') + '".');

// ---- check 3: corner and far clicks, then cancelling -----------------------
const beforeCorner = await board();
r = await L.step('Click a corner of the building while placing', 'The element snaps to whichever edge is nearest', async () => {
  const result = await place('Doorway', [5, 9], 1);
  out.corner = result;
});
u = await ui();
L.observe('With a Doorway armed, clicked the north-west corner cell 5,9: it snapped to the ' + (out.corner.created || {}).side + ' edge at local ' + (out.corner.created || {}).x + ',' + (out.corner.created || {}).y + ' rather than being refused; notice "' + out.corner.notice + '".');
note('Corner click', r.screenshot, { placement: out.corner, ui: u });

r = await L.step('Undo the corner placement and click far outside the building', 'A distant click still snaps to the nearest edge', async () => {
  await undo(1);
  const result = await place('Doorway', [15, 11], 1);
  out.far = result;
});
u = await ui();
L.observe('After undoing the corner element, armed a Doorway and clicked cell 15,11, four inches clear of the building: it snapped to the ' + (out.far.created || {}).side + ' edge at local ' + (out.far.created || {}).x + ',' + (out.far.created || {}).y + ', so a far click still attaches to the nearest edge rather than being ignored; notice "' + out.far.notice + '".');
note('Far click', r.screenshot, { placement: out.far, ui: u });

const beforeCancel = await board();
r = await L.step('Undo the far placement, arm an element and press Cancel placement', 'Nothing is created and element mode ends', async p => {
  await undo(1);
  await selectHost();
  await ensureExteriorTab();
  await L.click(elementButton('Window'));
  await p.waitForTimeout(450);
  out.cancelArmedBadge = (await ui()).modeBadge;
  await L.click(p.locator('.inspector button').filter({ hasText: 'Cancel placement' }).first());
  await p.waitForTimeout(700);
});
let b = await board();
u = await ui();
out.cancelled = { created: b.elements.filter(e => !beforeCancel.elements.some(o => o.id === e.id)).length, counts: b.counts, badge: u.modeBadge, notice: u.notice };
L.observe('Armed a Window (badge "' + out.cancelArmedBadge + '") and pressed Cancel placement: ' + out.cancelled.created + ' element(s) were created, the mode badge is back to "' + u.modeBadge + '" and the element count is ' + b.counts.elements + '; notice "' + u.notice + '".');
note('Cancel placement', r.screenshot, { cancelled: out.cancelled, ui: u });

const beforeEsc = await board();
r = await L.step('Arm an element again and press Escape', 'Escape also exits without creating anything', async p => {
  await selectHost();
  await ensureExteriorTab();
  await L.click(elementButton('Wall'));
  await p.waitForTimeout(450);
  out.escArmedBadge = (await ui()).modeBadge;
  await p.keyboard.press('Escape');
  await p.waitForTimeout(700);
});
b = await board();
u = await ui();
out.escaped = { created: b.elements.filter(e => !beforeEsc.elements.some(o => o.id === e.id)).length, counts: b.counts, badge: u.modeBadge, notice: u.notice };
L.observe('Armed a Wall (badge "' + out.escArmedBadge + '") and pressed Escape: ' + out.escaped.created + ' element(s) were created, the mode badge is back to "' + u.modeBadge + '" and the element count is ' + b.counts.elements + '.');
note('Escape cancels', r.screenshot, { escaped: out.escaped, ui: u });

L.assess(3, (out.corner.created && out.far.created
  && out.cancelled.created === 0 && out.cancelled.badge.startsWith('SELECT')
  && out.escaped.created === 0 && out.escaped.badge.startsWith('SELECT')) ? 'PASSED' : 'FAILED',
  'Corner and distant clicks both snap rather than fail: a click on the north-west corner cell attached to the ' + out.corner.created.side + ' edge at local ' + out.corner.created.x + ',' + out.corner.created.y + ', and a click four inches clear of the building attached to the ' + out.far.created.side + ' edge at local ' + out.far.created.x + ',' + out.far.created.y + ' - recorded as an observation of how snapElement picks the nearest edge, not as a defect. Both exits work: with an element armed ("' + out.cancelArmedBadge + '"), pressing Cancel placement created nothing and returned the badge to "' + out.cancelled.badge + '"; with another armed ("' + out.escArmedBadge + '"), Escape created nothing and returned the badge to "' + out.escaped.badge + '".');

out.diagnostics = L.active.errors;
out.final = await board();
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label, error: x.error ?? null, observed: !!x.observed }));
return out;
