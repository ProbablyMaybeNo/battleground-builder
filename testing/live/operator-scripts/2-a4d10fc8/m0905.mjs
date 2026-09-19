// M09-05 - host changes and reload.
//
// Elements store coordinates local to their parent, so "moves with the building"
// cannot be proven from storage alone (the local coordinates simply stay put).
// The instrument for check 1 is therefore the on-screen position of each selected
// element's scene label (Entities.tsx), measured before and after the building
// moves: every label must shift by the building's displacement (about 17.5 px per
// inch in this Top down view), while local coordinates and parent stay unchanged.
//
// Check 2 (editor.ts resize): interior positions scale with the footprint but
// lengths do not, and attached openings re-glue to their wall. The 3 inch interior
// wall therefore fits any width >= 3; width 2 is the smallest resize that must be
// refused with "This resize would push an interior element outside the building."
//
// Check 3: reload, then reselect every Building 01 element through Attached
// elements and compare floor, side and local position with the pre-reload record.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const out = { steps: [], preflight: {} };
const HOST = 'Building 01';
const SUBJECTS = [
  { prefix: 'c8cb7338-', text: ['Access point', 'north'], kind: 'edge access point' },
  { prefix: '10ee5b70-', text: ['Wall', 'north'], kind: 'interior wall' },
  { prefix: '5586db15-', text: ['Doorway', 'north'], kind: 'wall-hosted doorway' },
];

const readCamera = () => P.evaluate(() => (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s*(\w+)/)?.[1] ?? null);
const board = () => P.evaluate((host) => {
  const bd = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const s = bd.structures.find(x => x.name === host);
  return {
    host: s ? { id: s.id, x: s.x, y: s.y, w: s.parts[0].w, d: s.parts[0].d, parts: s.parts.length } : null,
    children: s ? bd.elements.filter(x => x.parentId === s.id).map(x => ({ id: x.id, name: x.name, type: x.type, side: x.side, floor: x.floor, x: x.x, y: x.y, width: x.width, placement: x.placement ?? 'edge', wallId: x.wallId ?? null })) : [],
    counts: { structures: bd.structures.length, elements: bd.elements.length, markers: bd.markers.length },
    others: bd.structures.filter(x => x.name !== host).map(x => ({ name: x.name, type: x.type, x: x.x, y: x.y, parts: x.parts })),
  };
}, HOST);
const ui = () => P.evaluate(() => ({ notice: document.querySelector('.status-notice')?.textContent ?? null, badge: (document.querySelector('.mode-badge')?.textContent ?? '').replace(/\s+/g, ' ').trim() }));
const inspector = () => P.evaluate(() => {
  const ins = document.querySelector('.inspector');
  if (!ins) return null;
  return {
    title: (ins.querySelector('.panel-header h2')?.textContent ?? '').trim(),
    name: ins.querySelector('textarea[aria-label="Name"]')?.value ?? null,
    lines: [...ins.querySelectorAll('.property-line')].map(l => (l.querySelector('span')?.textContent ?? '').trim() + ': ' + (l.querySelector('b')?.textContent ?? '').trim()),
    floorInput: ins.querySelector('input[aria-label="Floor"]')?.value ?? null,
    widthInput: ins.querySelector('input[aria-label="Footprint width"]')?.value ?? null,
    posX: ins.querySelector('input[aria-label="Position X"]')?.value ?? null,
    posY: ins.querySelector('input[aria-label="Position Y"]')?.value ?? null,
  };
});
// Centre of the selected element's scene label (not the structure hover label).
const labelCentre = () => P.evaluate(() => {
  const el = [...document.querySelectorAll('.scene-label')].filter(x => !x.classList.contains('hover-label') && /Floor/.test(x.textContent || ''));
  if (el.length !== 1) return { count: el.length };
  const r = el[0].getBoundingClientRect();
  return { count: 1, text: (el[0].textContent || '').replace(/\s+/g, ' ').trim(), cx: +(r.left + r.width / 2).toFixed(1), cy: +(r.top + r.height / 2).toFixed(1) };
});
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
const openDetails = async (summary) => {
  const details = P.locator('.inspector details').filter({ has: P.locator('summary', { hasText: summary }) }).first();
  if (!(await details.evaluate(el => el.open))) { await L.click(details.locator('summary')); await P.waitForTimeout(350); }
};
const openChild = async (prefix, expectText) => {
  await selectHost();
  const bd = await board();
  const index = bd.children.findIndex(x => x.id.startsWith(prefix));
  await openDetails('Attached elements');
  const row = P.locator('.inspector .entity-list button').nth(index);
  const text = ((await row.textContent()) || '').replace(/\s+/g, ' ').trim();
  if (index < 0 || !expectText.every(t => text.includes(t))) return { index, text, clicked: false };
  await L.click(row);
  await P.waitForTimeout(500);
  return { index, text, clicked: true };
};
const fieldCommit = async (label, value) => {
  const f = P.locator('.inspector').getByLabel(label, { exact: true });
  await L.click(f); await f.fill(value); await P.keyboard.press('Enter'); await P.waitForTimeout(700);
};

// ---------- pre-flight (selection only) ---------------------------------------
out.preflight.camera = await readCamera();
if (out.preflight.camera !== 'TOP') return { aborted: 'camera is not TOP', preflight: out.preflight };
const start = await board();
out.start = { host: start.host, counts: start.counts, children: start.children.length };
if (!start.host || start.host.x !== 5 || start.host.y !== 9 || start.host.w !== 6 || start.children.length !== 10) return { aborted: 'host precondition differs', start: out.start };
// Free-space check for the (-1,-1) move against every non-ground structure's rectangles.
const ground = new Set(['woods', 'water', 'road']); // model.ts groundLayer
const target = { x: 4, y: 8, w: 6, d: 4 };
out.preflight.moveBlockers = start.others.filter(o => !ground.has(o.type)).flatMap(o => o.parts.map(p => ({ name: o.name, type: o.type, x: o.x + p.x, y: o.y + p.y, w: p.w, d: p.d })))
  .filter(r => r.x < target.x + target.w && target.x < r.x + r.w && r.y < target.y + target.d && target.y < r.y + r.d);
if (out.preflight.moveBlockers.length) return { aborted: 'move target overlaps a solid structure', preflight: out.preflight };
const kinds = { edge: start.children.some(x => x.placement === 'edge'), interior: start.children.some(x => x.placement === 'interior' && !x.wallId), wallHosted: start.children.some(x => x.wallId) };
out.preflight.kinds = kinds;
if (!Object.values(kinds).every(Boolean)) return { aborted: 'missing an element kind', preflight: out.preflight };
await selectHost();
await openDetails('Dimensions & appearance');
const probes = {};
for (const key of ['Position X', 'Position Y', 'Footprint width']) probes[key] = await h.probe(P.locator('.inspector').getByLabel(key, { exact: true }));
out.preflight.probes = probes;
out.preflight.rows = [];
for (const s of SUBJECTS) {
  const row = await openChild(s.prefix, s.text);
  out.preflight.rows.push({ kind: s.kind, row, label: await labelCentre() });
}
const missing = Object.entries(probes).filter(([, v]) => v.count !== 1 || !v.visible).map(([k]) => k);
if (missing.length || !out.preflight.rows.every(r => r.row.clicked && r.label.count === 1)) return { aborted: 'pre-flight failed', missing, preflight: out.preflight };
if (JSON.stringify((await board()).counts) !== JSON.stringify(start.counts)) return { aborted: 'board changed during pre-flight' };

// ---------- the mission ------------------------------------------------------
L.startMission('M09-05');

// ---- check 1: moving the building carries its elements -----------------------
out.labelsBefore = [];
let r = await L.step('Select an edge, an interior and a wall-hosted element in turn and note where each label sits', 'Each selected element shows its label over Building 01', async () => {
  for (const s of SUBJECTS) { const row = await openChild(s.prefix, s.text); out.labelsBefore.push({ kind: s.kind, row: row.text, label: await labelCentre() }); }
});
L.observe('Selected three Building 01 elements from Attached elements before the move and recorded their label centres on screen: ' + JSON.stringify(out.labelsBefore.map(x => x.kind + ' "' + (x.label.text || '?') + '" at ' + x.label.cx + ',' + x.label.cy)) + '.');
note('Labels before move', r.screenshot, { labels: out.labelsBefore });

r = await L.step('Move Building 01 one inch west and one inch north with Position X = 4 and Position Y = 8', 'The building moves to 4,8', async () => {
  await selectHost();
  await openDetails('Dimensions & appearance');
  await fieldCommit('Position X', '4');
  out.afterX = { ui: await ui(), host: (await board()).host };
  await fieldCommit('Position Y', '8');
});
let bd = await board(), u = await ui();
out.moved = { host: bd.host, counts: bd.counts, notice: u.notice, afterX: out.afterX };
L.observe('Set Position X to 4 (host then ' + JSON.stringify(out.afterX.host) + ', notice "' + out.afterX.ui.notice + '") and Position Y to 8: Building 01 is now ' + JSON.stringify(bd.host) + '; counts ' + JSON.stringify(bd.counts) + '; notice "' + u.notice + '".');
note('Move building', r.screenshot, { moved: out.moved });

out.labelsAfter = [];
r = await L.step('Select the same three elements again and note where each label sits now', 'Each label has moved with the building', async () => {
  for (const s of SUBJECTS) { const row = await openChild(s.prefix, s.text); out.labelsAfter.push({ kind: s.kind, row: row.text, label: await labelCentre() }); }
});
bd = await board();
out.deltas = SUBJECTS.map((s, i) => {
  const b0 = out.labelsBefore[i].label, b1 = out.labelsAfter[i].label;
  return { kind: s.kind, dx: b1.cx != null && b0.cx != null ? +(b1.cx - b0.cx).toFixed(1) : null, dy: b1.cy != null && b0.cy != null ? +(b1.cy - b0.cy).toFixed(1) : null };
});
const localSame = start.children.every(c0 => { const c1 = bd.children.find(x => x.id === c0.id); return c1 && ['side', 'floor', 'x', 'y', 'width', 'placement', 'wallId'].every(k => c1[k] === c0[k]); });
L.observe('Reselected the three elements after the move: label centres now ' + JSON.stringify(out.labelsAfter.map(x => x.kind + ' at ' + x.label.cx + ',' + x.label.cy)) + ', so the screen shifts are ' + JSON.stringify(out.deltas) + '. Every one of the ' + bd.children.length + ' children still belongs to Building 01 with unchanged local floor, side, position, length and wall link: ' + localSame + '.');
note('Labels after move', r.screenshot, { labels: out.labelsAfter, deltas: out.deltas, localSame });

const inRange = (v) => v !== null && v <= -15 && v >= -20;
out.check1 = {
  moved: !!out.moved.host && out.moved.host.x === 4 && out.moved.host.y === 8 && out.moved.counts.elements === start.counts.elements,
  deltas: out.deltas.every(x => inRange(x.dx) && inRange(x.dy)),
  consistent: Math.max(...out.deltas.map(x => x.dx)) - Math.min(...out.deltas.map(x => x.dx)) <= 1.5 && Math.max(...out.deltas.map(x => x.dy)) - Math.min(...out.deltas.map(x => x.dy)) <= 1.5,
  localSame,
  labels: out.labelsAfter.every(x => x.label.count === 1),
};
L.assess(1, Object.values(out.check1).every(Boolean) ? 'PASSED' : 'FAILED',
  'Building 01 moved from 5,9 to ' + (out.moved.host && out.moved.host.x) + ',' + (out.moved.host && out.moved.host.y) + ' through Position X and Y, and all three kinds of attached element moved with it on screen. The selected-element labels for the edge access point, the interior wall and the wall-hosted doorway shifted by ' + JSON.stringify(out.deltas.map(x => x.kind + ' ' + x.dx + ',' + x.dy + ' px')) + '. That is the same displacement for all three, and it matches one inch west and one inch north at this view\'s roughly 17.5 px per inch. In storage all ' + bd.children.length + ' children still reference Building 01 with identical local floor, side, position, length and wall link (' + localSame + '), and the element count is unchanged at ' + out.moved.counts.elements + '. Element coordinates are parent-relative, so the move carries them without rewriting them.');

// ---- check 2: a resize that would push an interior element outside ---------
const beforeResize = await board();
r = await L.step('Type 2 into Building 01\'s Footprint width, narrower than its 3-inch interior wall', 'The resize is refused with a notice and nothing changes', async () => {
  await selectHost();
  await openDetails('Dimensions & appearance');
  out.widthBefore = (await inspector()).widthInput;
  await fieldCommit('Footprint width', '2');
});
bd = await board(); u = await ui();
out.resize = {
  widthBefore: out.widthBefore, widthField: (await inspector()).widthInput, notice: u.notice, host: bd.host,
  unchanged: JSON.stringify(bd.host) === JSON.stringify(beforeResize.host) && JSON.stringify(bd.children) === JSON.stringify(beforeResize.children),
};
L.observe('Footprint width read "' + out.widthBefore + '"; typed 2 and pressed Enter. Notice "' + u.notice + '"; the field now reads "' + out.resize.widthField + '"; Building 01 is ' + JSON.stringify(bd.host) + '; host and all children byte-identical to before: ' + out.resize.unchanged + '.');
note('Resize refused', r.screenshot, { resize: out.resize });

L.assess(2, (out.resize.notice === 'This resize would push an interior element outside the building.' && out.resize.unchanged && out.resize.widthField === '6') ? 'PASSED' : 'FAILED',
  'Narrowing Building 01 from ' + out.widthBefore + ' to 2 inches was refused with the notice "' + out.resize.notice + '". The footprint stayed ' + (out.resize.host && out.resize.host.w) + ' x ' + (out.resize.host && out.resize.host.d) + ', the width field reverted to "' + out.resize.widthField + '", and the host and every child element are byte-identical to before (' + out.resize.unchanged + '). Two is the right place to be refused: resize scales interior positions but not element lengths, so the 3-inch interior wall still fits any width of 3 or more and cannot fit in 2.');

// ---- check 3: reload, then reselect every element --------------------------
const record = await board();
r = await L.step('Reload the page', 'The board returns from local storage with every element', async p => {
  await p.reload();
  await p.waitForTimeout(3000);
});
bd = await board();
const sameSet = JSON.stringify(bd.children.map(x => x.id).sort()) === JSON.stringify(record.children.map(x => x.id).sort());
L.observe('Reloaded: Building 01 is ' + JSON.stringify(bd.host) + ' with ' + bd.children.length + ' children (same id set as before the reload: ' + sameSet + '); counts ' + JSON.stringify(bd.counts) + '; camera ' + (await readCamera()) + '.');
note('Reload', r.screenshot, { host: bd.host, sameSet });

const sideText = (x) => x.placement === 'interior' ? 'Interior orientation: ' + (x.side === 'north' || x.side === 'south' ? '0°' : '90°') : 'Edge: ' + x.side;
out.reselect = [];
for (const c0 of record.children) {
  r = await L.step('Reselect "' + c0.name + '" (' + c0.placement + ', floor ' + c0.floor + ', ' + c0.side + ') from Attached elements', 'It opens with its original floor, side and position', async () => {
    const row = await openChild(c0.id.slice(0, 9), [c0.name]);
    const ins = await inspector();
    out.reselect.push({ id: c0.id.slice(0, 8), row, ins, expected: { floor: c0.floor, side: c0.side, x: c0.x, y: c0.y, placement: c0.placement, wallId: c0.wallId } });
  });
  const got = out.reselect.at(-1);
  const ins = got.ins || { lines: [] };
  const floorShown = c0.wallId ? ins.lines.includes('Floor: ' + c0.floor + ' · follows wall') : ins.floorInput === String(c0.floor);
  got.ok = got.row.clicked && got.row.text.includes('Floor ' + c0.floor + ' · ' + c0.side) && ins.name === c0.name && floorShown
    && ins.lines.includes(sideText(c0)) && ins.lines.includes('Local position: ' + c0.x + ', ' + c0.y + '″');
  L.observe('Row "' + got.row.text + '" (clicked ' + got.row.clicked + ') opened "' + ins.name + '" with ' + JSON.stringify(ins.lines) + (c0.wallId ? '' : ' and Floor field "' + ins.floorInput + '"') + '. Expected floor ' + c0.floor + ', ' + sideText(c0) + ', local ' + c0.x + ',' + c0.y + ': match ' + got.ok + '.');
  note('Reselect ' + c0.id.slice(0, 8), r.screenshot, { ok: got.ok });
}
const allOk = out.reselect.length === record.children.length && out.reselect.every(x => x.ok);
L.assess(3, (sameSet && allOk) ? 'PASSED' : 'FAILED',
  'After a full page reload Building 01 came back with the same ' + bd.children.length + ' element ids (' + sameSet + '). Every one of them was reselected through Attached elements and opened on its original floor and side: ' + JSON.stringify(out.reselect.map(x => x.id + ' ' + x.row.text + ' ' + (x.ok ? 'OK' : 'MISMATCH'))) + '. For each element the list row, the inspector name, the floor (editable field, or "N · follows wall" for wall-hosted openings), the edge side or interior orientation, and the local position all matched the record taken before the reload. The set covers edge elements on both floors, the interior wall, and the three openings hosted on it.');

out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
