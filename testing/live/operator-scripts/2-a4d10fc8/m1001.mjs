// M10-01 - place every object type.
//
// Source (BoardScene.tsx / editor.ts / Panels.tsx ObjectsPanel):
//  * Place mode: any left press on the board starts a 'place' gesture; release calls
//    addMarker(rect(p,p)) for single markers and addMarker(rect(start,p)) for a
//    deployment zone. rect() floors to the cell and clamps every corner into the
//    board, so a marker is anchored at its top-left cell.
//  * The live preview (.dimension-label "W × D″" + "RELEASE TO PLACE" or
//    "OVERLAP / OUTSIDE BOARD") only exists while the button is held and the pointer
//    moves, so each click holds, nudges one pixel, reads the label, then releases.
//  * Only an objective (diameter 3 by default) can extend past the board, so the
//    refusal is exercised by an objective anchored in the last column.
//  * "Objective diameter" renders only when mode === 'place' && markerType === 'objective'.
// Aim: regionBottom (80/80 probes) and regionEast (24/24 probes), both within 0.2 inch.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const RB = ctx.vars.regionBottom, RE = ctx.vars.regionEast;
if (!RB || !RE) return { aborted: 'regional mappings missing' };
const out = { steps: [], preflight: {} };
const mapper = (R) => { const [a, b, c] = R.x, [d, e, f] = R.y, det = a * e - b * d; return (X, Y) => ({ sx: Math.round(((X - c) * e - b * (Y - f)) / det), sy: Math.round((a * (Y - f) - (X - c) * d) / det) }); };
const atB = mapper(RB), atE = mapper(RE);
const PLAN = [
  { key: 'objective', label: 'Objective', cell: [8, 30], size: [3, 3] },
  { key: 'terminal', label: 'Terminal', cell: [13, 31], size: [1, 1] },
  { key: 'poi', label: 'Point of interest', cell: [15, 31], size: [1, 1] },
  { key: 'loot', label: 'Loot cache', cell: [17, 31], size: [1, 1] },
];
const ZONE = { from: [20, 30], to: [24, 32] };
const EDGE = [35, 13];

const readCamera = () => P.evaluate(() => (document.querySelector('[aria-label="Board readouts"]')?.textContent ?? '').match(/CAMERA\s*(\w+)/)?.[1] ?? null);
const readCell = async () => {
  const text = await P.evaluate(() => document.querySelector('.coordinates')?.textContent ?? '');
  const m = text.match(/X\s*(\d+)\s*Y\s*(\d+)/);
  return m ? [Number(m[1]), Number(m[2])] : null;
};
const markers = () => P.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.draft.v1')).markers.map(m => ({ id: m.id, type: m.type, name: m.name, x: m.x, y: m.y, w: m.w, d: m.d, color: m.color })));
const state = () => P.evaluate(() => {
  const panel = [...document.querySelectorAll('aside[id^="workspace-panel-"]')].find(a => a.querySelector('nav[aria-label="Object views"]'));
  const counts = panel ? Object.fromEntries([...panel.querySelectorAll('button.catalog-pick')].map(b => [(b.querySelector('div')?.childNodes[0]?.textContent ?? '').trim(), (b.querySelector('.count')?.textContent ?? '').trim()])) : null;
  const pressed = panel ? [...panel.querySelectorAll('button.catalog-pick')].filter(b => b.getAttribute('aria-pressed') === 'true').map(b => (b.querySelector('div')?.childNodes[0]?.textContent ?? '').trim()) : null;
  const tabs = panel ? [...panel.querySelectorAll('nav[aria-label="Object views"] button')].map(b => (b.textContent || '').trim() + '=' + b.getAttribute('aria-pressed')) : null;
  return {
    panelOpen: !!panel,
    counts, pressed, tabs,
    diameterField: panel ? [...panel.querySelectorAll('input[aria-label="Objective diameter"]')].map(i => i.value) : null,
    badge: (document.querySelector('.mode-badge')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    notice: document.querySelector('.status-notice')?.textContent ?? null,
    objects: ((document.querySelector('.statusbar')?.textContent ?? '').match(/(\d+)\s*OBJECTS/) || [])[1] ?? null,
    label: [...document.querySelectorAll('.dimension-label')].map(x => (x.textContent || '').replace(/\s+/g, ' ').trim())[0] ?? null,
  };
});
const note = (label, shot, extra) => out.steps.push(Object.assign({ label, shot }, extra || {}));
const objectsPanel = () => P.locator('aside[id^="workspace-panel-"]').filter({ has: P.locator('nav[aria-label="Object views"]') });
const pick = (label) => objectsPanel().locator('button.catalog-pick').filter({ hasText: label }).first();
const ensureAddTab = async () => {
  const add = objectsPanel().locator('nav[aria-label="Object views"] button').filter({ hasText: /^Add$/ });
  if ((await add.getAttribute('aria-pressed')) !== 'true') { await L.click(add); await P.waitForTimeout(300); }
};
// Hold, nudge one pixel so the preview renders, read it, release.
const press = async (pt, to) => {
  await P.mouse.move(pt.sx, pt.sy, { steps: 12 });
  await P.waitForTimeout(250);
  await P.mouse.down();
  const end = to ?? { sx: pt.sx + 1, sy: pt.sy };
  await P.mouse.move(end.sx, end.sy, { steps: to ? 16 : 2 });
  await P.waitForTimeout(450);
  const label = (await state()).label;
  await P.mouse.up();
  await P.waitForTimeout(700);
  return label;
};
const diff = (before, after) => after.filter(m => !before.some(b => b.id === m.id));

// ---------- pre-flight (read-only) --------------------------------------------
out.preflight.camera = await readCamera();
if (out.preflight.camera !== 'TOP') return { aborted: 'camera is not TOP' };
let s0 = await state();
if (s0.badge !== 'SELECT') return { aborted: 'mode is ' + s0.badge };
out.preflight.spot = [];
for (const [map, X, Y] of [[atB, 8.5, 30.5], [atB, 24.5, 32.5], [atB, 13.5, 31.5], [atE, 35.5, 13.5]]) {
  const pt = map(X, Y); await P.mouse.move(pt.sx, pt.sy, { steps: 3 }); await P.waitForTimeout(150);
  const got = await readCell(); out.preflight.spot.push({ X, Y, got, ok: !!got && got[0] === Math.floor(X) && got[1] === Math.floor(Y) });
}
if (!out.preflight.spot.every(x => x.ok)) return { aborted: 'mapping spot check failed', preflight: out.preflight };
const start = await markers();
const occupied = await P.evaluate((cells) => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const hit = (x, y) => b.structures.some(s => s.parts.some(p => x >= s.x + p.x && x < s.x + p.x + p.w && y >= s.y + p.y && y < s.y + p.y + p.d)) || b.markers.some(m => x >= m.x && x < m.x + m.w && y >= m.y && y < m.y + m.d);
  return cells.filter(([x, y]) => hit(x, y));
}, [...PLAN.flatMap(p => { const c = []; for (let dx = 0; dx < p.size[0]; dx++) for (let dy = 0; dy < p.size[1]; dy++) c.push([p.cell[0] + dx, p.cell[1] + dy]); return c; }),
    ...(() => { const c = []; for (let x = ZONE.from[0]; x <= ZONE.to[0]; x++) for (let y = ZONE.from[1]; y <= ZONE.to[1]; y++) c.push([x, y]); return c; })()]);
if (occupied.length) return { aborted: 'target cells occupied', occupied };
await h.ensurePanel('Objects panel'); await P.waitForTimeout(350);
await ensureAddTab();
const probes = {};
for (const p of [...PLAN, { label: 'Deployment zone' }]) probes[p.label] = await h.probe(pick(p.label));
probes['toolbar Select'] = await h.probe(P.locator('button[title="Select (V)"]'));
out.preflight.probes = probes;
if (Object.values(probes).some(v => v.count !== 1 || !v.visible)) return { aborted: 'catalog locators missing', probes };
out.preflight.state = await state();

// ---------- the mission ------------------------------------------------------
L.startMission('M10-01');

let r = await L.step('Open Objects on the Add view in Select mode', 'The catalog lists five object types with counts, and Objective diameter is hidden', async () => {
  await h.ensurePanel('Objects panel'); await P.waitForTimeout(300);
  await ensureAddTab();
});
const sSelect = await state();
out.fieldBySituation = [{ situation: 'Select mode', field: sSelect.diameterField }];
L.observe('Objects panel open on Add (tabs ' + JSON.stringify(sSelect.tabs) + '), badge "' + sSelect.badge + '". Catalog counts ' + JSON.stringify(sSelect.counts) + '; status bar ' + sSelect.objects + ' objects; Objective diameter fields present: ' + sSelect.diameterField.length + '.');
note('Objects panel', r.screenshot, { state: sSelect });

out.placed = [];
for (const p of PLAN) {
  const before = await markers(), sBefore = await state();
  let armed = null, label = null;
  r = await L.step('Choose ' + p.label + ' and click board cell ' + p.cell.join(','), 'A ' + p.label + ' is placed there and its counts go up by one', async () => {
    await L.click(pick(p.label)); await P.waitForTimeout(400);
    armed = await state();
    label = await press(atB(p.cell[0] + 0.5, p.cell[1] + 0.5));
  });
  const after = await markers(), sAfter = await state();
  const made = diff(before, after);
  out.fieldBySituation.push({ situation: 'Place + ' + p.label, field: armed.diameterField });
  const rec = { key: p.key, armed: { badge: armed.badge, pressed: armed.pressed, field: armed.diameterField }, label, made, notice: sAfter.notice,
    countBefore: sBefore.counts[p.label], countAfter: sAfter.counts[p.label], tabs: sAfter.tabs, objectsBefore: sBefore.objects, objectsAfter: sAfter.objects };
  out.placed.push(rec);
  L.observe('Chose ' + p.label + ': badge "' + armed.badge + '", catalog pressed ' + JSON.stringify(armed.pressed) + ', Objective diameter fields ' + JSON.stringify(armed.diameterField) + '. Held at cell ' + p.cell.join(',') + ': preview "' + label + '". Released: created ' + JSON.stringify(made) + '; notice "' + sAfter.notice + '"; ' + p.label + ' count ' + rec.countBefore + ' -> ' + rec.countAfter + '; tabs ' + JSON.stringify(sAfter.tabs) + '; status objects ' + rec.objectsBefore + ' -> ' + rec.objectsAfter + '.');
  note('Place ' + p.key, r.screenshot, rec);
}
const pad = (n) => String(n).padStart(2, '0');
out.check1 = PLAN.map((p, i) => {
  const rec = out.placed[i], m = rec.made[0];
  return { key: p.key, ok: rec.made.length === 1 && m.type === p.key && m.x === p.cell[0] && m.y === p.cell[1] && m.w === p.size[0] && m.d === p.size[1]
    && rec.countAfter === pad(Number(rec.countBefore) + 1) && Number(rec.objectsAfter) === Number(rec.objectsBefore) + 1 && rec.notice === m.name + ' placed' };
});
const tabsNow = (await state()).tabs;
L.assess(1, out.check1.every(x => x.ok) && tabsNow.some(t => t.startsWith('On board ' + (start.length + 4))) ? 'PASSED' : 'FAILED',
  'All four single-click object types placed where they were clicked, each with its counts going up by exactly one. ' + out.placed.map(x => { const m = x.made[0]; return m ? m.name + ' at ' + m.x + ',' + m.y + ' (' + m.w + ' × ' + m.d + '), preview "' + x.label + '", notice "' + x.notice + '", catalog count ' + x.countBefore + ' -> ' + x.countAfter + ', status bar objects ' + x.objectsBefore + ' -> ' + x.objectsAfter : x.key + ': NOTHING CREATED, notice "' + x.notice + '"'; }).join('; ') + '. The objective takes its default 3-inch diameter, anchored at the clicked cell. The On board tab now reads ' + JSON.stringify(tabsNow.find(t => t.startsWith('On board'))) + ', up from ' + start.length + '.');

// ---- check 2: deployment zone by drag, and when Objective diameter shows -------
let before = await markers(), sBefore = await state();
let zoneArmed = null;
r = await L.step('Choose Deployment zone and left-drag from cell ' + ZONE.from.join(',') + ' to ' + ZONE.to.join(','), 'A labelled preview shows the size during the drag and the zone is placed with that size', async () => {
  await L.click(pick('Deployment zone')); await P.waitForTimeout(400);
  zoneArmed = await state();
  out.zoneLabel = await press(atB(ZONE.from[0] + 0.5, ZONE.from[1] + 0.5), atB(ZONE.to[0] + 0.5, ZONE.to[1] + 0.5));
});
let after = await markers(), sAfter = await state();
out.zone = { made: diff(before, after), notice: sAfter.notice, armed: zoneArmed, countBefore: sBefore.counts['Deployment zone'], countAfter: sAfter.counts['Deployment zone'] };
out.fieldBySituation.push({ situation: 'Place + Deployment zone', field: zoneArmed.diameterField });
L.observe('Chose Deployment zone: badge "' + zoneArmed.badge + '", Objective diameter fields ' + JSON.stringify(zoneArmed.diameterField) + '. Mid-drag preview label "' + out.zoneLabel + '". Released: created ' + JSON.stringify(out.zone.made) + '; notice "' + sAfter.notice + '"; count ' + out.zone.countBefore + ' -> ' + out.zone.countAfter + '.');
note('Deployment zone', r.screenshot, out.zone);

const z = out.zone.made[0];
const expectW = ZONE.to[0] - ZONE.from[0] + 1, expectD = ZONE.to[1] - ZONE.from[1] + 1;
const fieldOnlyForObjective = out.fieldBySituation.every(x => x.situation === 'Place + Objective' ? (x.field.length === 1 && x.field[0] === '3') : x.field.length === 0);
L.assess(2, (out.zone.made.length === 1 && z.type === 'deployment' && z.x === ZONE.from[0] && z.y === ZONE.from[1] && z.w === expectW && z.d === expectD
  && new RegExp('^' + expectW + ' × ' + expectD + '″\\s*RELEASE TO PLACE').test(out.zoneLabel || '') && fieldOnlyForObjective) ? 'PASSED' : 'FAILED',
  'A left-drag from cell ' + ZONE.from.join(',') + ' to ' + ZONE.to.join(',') + ' showed the live label "' + out.zoneLabel + '" and placed ' + (z ? z.name + ' at ' + z.x + ',' + z.y + ' measuring ' + z.w + ' × ' + z.d : 'NOTHING') + ', matching the label, with notice "' + out.zone.notice + '" and its count ' + out.zone.countBefore + ' -> ' + out.zone.countAfter + '. "Objective diameter" appeared only in Place mode with Objective chosen: ' + JSON.stringify(out.fieldBySituation.map(x => x.situation + ': ' + (x.field.length ? 'shown (' + x.field.join(',') + ')' : 'hidden'))) + '.');

// ---- check 3: an objective that would extend past the board -------------------
before = await markers(); sBefore = await state();
let edgeArmed = null;
r = await L.step('Choose Objective and click the last column at cell ' + EDGE.join(','), 'The 3-inch objective would cross the board edge, so it is refused with a notice', async () => {
  await L.click(pick('Objective')); await P.waitForTimeout(400);
  edgeArmed = await state();
  out.edgeLabel = await press(atE(EDGE[0] + 0.5, EDGE[1] + 0.5));
});
after = await markers(); sAfter = await state();
out.edge = { made: diff(before, after), notice: sAfter.notice, armedNotice: edgeArmed.notice, label: out.edgeLabel, countBefore: sBefore.counts['Objective'], countAfter: sAfter.counts['Objective'] };
L.observe('Chose Objective (badge "' + edgeArmed.badge + '", diameter field ' + JSON.stringify(edgeArmed.diameterField) + ') and held at cell ' + EDGE.join(',') + ': preview "' + out.edgeLabel + '". Released: created ' + out.edge.made.length + ' markers; notice before "' + out.edge.armedNotice + '", after "' + out.edge.notice + '"; Objective count ' + out.edge.countBefore + ' -> ' + out.edge.countAfter + '.');
note('Edge objective refused', r.screenshot, out.edge);

r = await L.step('Press the toolbar Select button to leave Place mode', 'The editor returns to Select mode with nothing else placed', async () => {
  await L.click(P.locator('button[title="Select (V)"]'));
  await P.waitForTimeout(500);
});
after = await markers(); sAfter = await state();
out.exit = { badge: sAfter.badge, total: after.length, added: after.length - start.length };
L.observe('Pressed the toolbar Select button: badge "' + sAfter.badge + '"; the board holds ' + after.length + ' markers, ' + out.exit.added + ' more than the ' + start.length + ' at the start.');
note('Exit place mode', r.screenshot, out.exit);

L.assess(3, (out.edge.made.length === 0 && out.edge.notice === 'Keep markers inside the board.' && out.edge.armedNotice !== out.edge.notice
  && /OUTSIDE BOARD/.test(out.edge.label || '') && out.edge.countAfter === out.edge.countBefore && out.exit.added === 5 && out.exit.badge === 'SELECT') ? 'PASSED' : 'FAILED',
  'An Objective anchored in the last column (cell ' + EDGE.join(',') + ') would span 3 inches past a 36-inch board. Its preview warned "' + out.edge.label + '", and releasing it was refused with "' + out.edge.notice + '", replacing the earlier notice "' + out.edge.armedNotice + '". No marker was created and the Objective count stayed ' + out.edge.countAfter + '. Leaving Place mode returned the badge to "' + out.exit.badge + '" with exactly the ' + out.exit.added + ' markers this mission placed.');

out.diagnostics = L.active.errors;
out.interactions = L.active.interactions.map(x => ({ n: x.number, label: x.label, error: x.error ?? null, observed: !!x.observed }));
out.assessments = Object.entries(L.active.assessments).map(([k, v]) => (Number(k) + 1) + ':' + v.status);
return out;
