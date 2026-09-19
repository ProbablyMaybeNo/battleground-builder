ctx.live.startMission('M07-02');
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords.mjs');
const out = { steps: [] };
const btn = (name) => P.getByRole('button', { name, exact: true });

// Selection is reported by the inspector: a single selection shows "Structure",
// a multi-selection shows an "N selected" panel. Elements must never be included.
const selection = () => P.evaluate(() => {
  const insp = document.querySelector('.inspector');
  const text = insp ? (insp.textContent || '').replace(/\s+/g, ' ').trim() : '';
  const multi = text.match(/(\d+)\s+selected/);
  return {
    inspector: insp ? 'open' : 'none',
    kind: !insp ? 'none' : (multi ? 'multi' : 'single'),
    count: multi ? Number(multi[1]) : (insp ? 1 : 0),
    summary: text.slice(0, 80),
    marquee: Boolean(document.querySelector('[aria-label="Selection box"]')),
    marqueeText: document.querySelector('[aria-label="Selection box"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
    badge: document.querySelector('.mode-badge')?.textContent?.trim() ?? null,
  };
});
const board = () => P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  return { structures: b.structures.length, markers: b.markers.length, elements: b.elements.length };
});
// A rectangle of board cells that contains several structures, for the marquee.
const region = () => P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const inBox = (s, x0, y0, x1, y1) => s.x >= x0 && s.y >= y0 && (s.x + s.parts[0].w) <= x1 && (s.y + s.parts[0].d) <= y1;
  const box = { x0: 3, y0: 2, x1: 22, y1: 13 };
  return {
    box,
    contained: b.structures.filter(s => inBox(s, box.x0, box.y0, box.x1, box.y1)).map(s => s.name),
    totalStructures: b.structures.length,
    totalMarkers: b.markers.length,
  };
});
const note = (label, shot, s, extra) => out.steps.push(Object.assign({ label, shot, selection: s }, extra || {}));

const cal = await coords.calibrate(P);
out.calibration = cal ? await coords.verify(P, cal, 18, 18) : null;
const reg = await region();
out.region = reg;
const b0 = await board();
out.board = b0;

const corner1 = cal ? coords.screenFor(cal, reg.box.x0, reg.box.y0) : null;
const corner2 = cal ? coords.screenFor(cal, reg.box.x1, reg.box.y1) : null;

let r = await L.step('Drag a marquee across several structures', 'The marquee counter appears and the enclosed objects are selected', async p => {
  if (!corner1 || !corner2) return;
  await L.click(btn('Select V'));
  await p.waitForTimeout(250);
  await p.mouse.move(corner1.sx, corner1.sy, { steps: 10 });
  await p.mouse.down();
  await p.mouse.move(corner2.sx, corner2.sy, { steps: 18 });
  await p.waitForTimeout(400);
});
let s = await selection();
L.observe('Mid-marquee over board cells ' + JSON.stringify(reg.box) + ': marquee region present ' + s.marquee + ' reading "' + s.marqueeText + '"; badge "' + s.badge + '".');
note('Marquee in progress', r.screenshot, s);

r = await L.step('Release the marquee', 'The enclosed structures and markers become the selection', async p => {
  await p.mouse.up();
  await p.waitForTimeout(500);
});
s = await selection();
const afterMarquee = s;
L.observe('After releasing the marquee: inspector ' + s.inspector + ' (' + s.kind + '), reported count ' + s.count + '; summary "' + s.summary + '". Structures fully inside the box by stored geometry: ' + JSON.stringify(reg.contained) + '.');
note('Marquee released', r.screenshot, s, { contained: reg.contained });

r = await L.step('Shift-click one selected structure to remove it', 'The selection count drops by one', async p => {
  const t = await p.evaluate((name) => {
    const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
    const s2 = b.structures.find(x => x.name === name);
    return s2 ? { x: Math.floor(s2.x + s2.parts[0].w / 2), y: Math.floor(s2.y + s2.parts[0].d / 2) } : null;
  }, reg.contained[0] ?? '');
  if (!t || !cal) return;
  const pt = coords.screenFor(cal, t.x, t.y);
  await p.keyboard.down('Shift');
  await p.mouse.move(pt.sx, pt.sy, { steps: 10 });
  await p.mouse.click(pt.sx, pt.sy);
  await p.keyboard.up('Shift');
  await p.waitForTimeout(500);
});
s = await selection();
L.observe('After Shift-clicking "' + (reg.contained[0] ?? 'none') + '": selection is ' + s.kind + ' with count ' + s.count + ' (was ' + afterMarquee.count + '); summary "' + s.summary + '".');
note('Shift-click toggles off', r.screenshot, s);

r = await L.step('Shift-click the same structure again to add it back', 'The selection count returns', async p => {
  const t = await p.evaluate((name) => {
    const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
    const s2 = b.structures.find(x => x.name === name);
    return s2 ? { x: Math.floor(s2.x + s2.parts[0].w / 2), y: Math.floor(s2.y + s2.parts[0].d / 2) } : null;
  }, reg.contained[0] ?? '');
  if (!t || !cal) return;
  const pt = coords.screenFor(cal, t.x, t.y);
  await p.keyboard.down('Shift');
  await p.mouse.move(pt.sx, pt.sy, { steps: 10 });
  await p.mouse.click(pt.sx, pt.sy);
  await p.keyboard.up('Shift');
  await p.waitForTimeout(500);
});
s = await selection();
L.observe('After Shift-clicking it again: selection ' + s.kind + ' with count ' + s.count + '; summary "' + s.summary + '".');
note('Shift-click toggles on', r.screenshot, s);

r = await L.step('Press Ctrl+A to select everything', 'Every structure and marker is selected, and elements are excluded', async p => {
  await p.mouse.move(760, 500, { steps: 8 });
  await p.mouse.click(760, 500);
  await p.waitForTimeout(200);
  await p.keyboard.press('Control+a');
  await p.waitForTimeout(600);
});
s = await selection();
const b1 = await board();
L.observe('After Ctrl+A: selection ' + s.kind + ' reporting ' + s.count + '; the board holds ' + b1.structures + ' structures, ' + b1.markers + ' markers and ' + b1.elements + ' attached elements, so structures plus markers is ' + (b1.structures + b1.markers) + '; summary "' + s.summary + '".');
note('Select all', r.screenshot, s, { board: b1, structuresPlusMarkers: b1.structures + b1.markers });

r = await L.step('Click empty board to clear the selection', 'Nothing remains selected', async p => {
  const empty = await p.evaluate(() => {
    const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
    const cells = new Set();
    for (const st of b.structures) for (const part of st.parts || []) {
      for (let x = Math.floor(st.x + part.x); x < Math.ceil(st.x + part.x + part.w); x++)
        for (let y = Math.floor(st.y + part.y); y < Math.ceil(st.y + part.y + part.d); y++) cells.add(x + ',' + y);
    }
    for (let x = 1; x < b.width - 1; x++) for (let y = 1; y < b.depth - 1; y++) {
      let ok = true;
      for (let dx = -1; dx <= 1 && ok; dx++) for (let dy = -1; dy <= 1 && ok; dy++) if (cells.has((x + dx) + ',' + (y + dy))) ok = false;
      if (ok) return { x, y };
    }
    return null;
  });
  if (!empty || !cal) return;
  const pt = coords.screenFor(cal, empty.x, empty.y);
  await p.mouse.move(pt.sx, pt.sy, { steps: 12 });
  await p.mouse.click(pt.sx, pt.sy);
  await p.waitForTimeout(500);
});
s = await selection();
L.observe('After clicking empty board: inspector ' + s.inspector + ', selection kind ' + s.kind + '.');
note('Clear selection', r.screenshot, s);

out.final = s;
out.diagnostics = L.active.errors;
return out;
