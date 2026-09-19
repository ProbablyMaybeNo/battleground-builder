const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords2.mjs');
const out = { steps: [] };
const selection = () => P.evaluate(() => {
  const insp = document.querySelector('.inspector');
  const text = insp ? (insp.textContent || '').replace(/\s+/g, ' ').trim() : '';
  const m = text.match(/(\d+)\s+objects selected/);
  const single = text.match(/Structure([A-Za-z0-9 \/]+?)TYPE/);
  // Search broadly for the live marquee counter while the drag is held.
  const boxNode = [...document.querySelectorAll('div,span,section')].find(n => {
    const t = (n.textContent || '').replace(/\s+/g, ' ').trim();
    return /^\d+ selected( · ADD)?$/.test(t);
  });
  return {
    inspector: insp ? 'open' : 'none',
    count: m ? Number(m[1]) : (insp ? 1 : 0),
    single: m ? null : (single ? single[1].trim() : null),
    marqueeText: boxNode ? boxNode.textContent.replace(/\s+/g, ' ').trim() : null,
    ariaBox: document.querySelectorAll('[aria-label="Selection box"]').length,
  };
});
const positions = () => P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  return b.structures.map(s => s.name + '@' + s.x + ',' + s.y).sort().join('|');
});
const note = (label, shot, s, extra) => out.steps.push(Object.assign({ label, shot, selection: s }, extra || {}));

const { cal, check } = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
out.calibration = check;
if (!cal) { out.aborted = 'calibration not verified'; return out; }

const before = await positions();
const region = { x0: 0, y0: 4, x1: 22, y1: 13 };
const contained = await P.evaluate((box) => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  return b.structures.filter(x => x.x >= box.x0 && x.y >= box.y0 && (x.x + x.parts[0].w) <= box.x1 && (x.y + x.parts[0].d) <= box.y1).map(x => x.name);
}, region);
out.contained = contained;
const c1 = coords.screenFor(cal, region.x0, region.y0);
const c2 = coords.screenFor(cal, region.x1, region.y1);

let r = await L.step('Drag a marquee starting on empty board at cell 0,4', 'A selection box is drawn with its live counter', async p => {
  await p.keyboard.press('Escape');
  await p.waitForTimeout(250);
  await p.mouse.move(c1.sx, c1.sy, { steps: 10 });
  await p.mouse.down();
  await p.mouse.move(c2.sx, c2.sy, { steps: 20 });
  await p.waitForTimeout(500);
});
let s = await selection();
L.observe('CORRECTION: the previous marquee began at cell 3,2, which sits inside Building 06 (x 0, y 0, 5 x 4), so the drag picked that structure up instead of drawing a box - my error, and no structure was displaced. Restarting from the verified-empty cell 0,4: mid-drag counter reads "' + s.marqueeText + '", aria selection box nodes ' + s.ariaBox + ', inspector ' + s.inspector + '.');
note('Marquee from empty cell', r.screenshot, s, { c1, c2 });

r = await L.step('Release the marquee', 'The enclosed structures become the selection', async p => {
  await p.mouse.up();
  await p.waitForTimeout(700);
});
s = await selection();
const afterMarquee = s;
const after = await positions();
L.observe('After release: inspector reports ' + s.count + ' objects selected; stored geometry says ' + contained.length + ' structures sit fully inside the box (' + contained.join(', ') + '). Structure positions unchanged by the drag: ' + (after === before) + '.');
note('Marquee released', r.screenshot, s, { contained, positionsUnchanged: after === before });

const centreOf = async (name) => {
  const t = await P.evaluate((n) => {
    const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
    const s2 = b.structures.find(x => x.name === n);
    return s2 ? { x: Math.floor(s2.x + s2.parts[0].w / 2), y: Math.floor(s2.y + s2.parts[0].d / 2) } : null;
  }, name);
  return t ? coords.screenFor(cal, t.x, t.y) : null;
};
const target = contained[0] ?? null;

r = await L.step('Shift-click one selected structure to remove it', 'The count drops by one', async p => {
  const pt = target ? await centreOf(target) : null;
  if (!pt) return;
  await p.keyboard.down('Shift');
  await p.mouse.move(pt.sx, pt.sy, { steps: 10 });
  await p.mouse.click(pt.sx, pt.sy);
  await p.keyboard.up('Shift');
  await p.waitForTimeout(600);
});
s = await selection();
L.observe('Shift-clicked "' + target + '": now ' + s.count + ' selected (was ' + afterMarquee.count + ').');
note('Shift-click removes', r.screenshot, s);

r = await L.step('Shift-click the same structure again to add it back', 'The count returns', async p => {
  const pt = target ? await centreOf(target) : null;
  if (!pt) return;
  await p.keyboard.down('Shift');
  await p.mouse.move(pt.sx, pt.sy, { steps: 10 });
  await p.mouse.click(pt.sx, pt.sy);
  await p.keyboard.up('Shift');
  await p.waitForTimeout(600);
});
s = await selection();
L.observe('Shift-clicked it again: now ' + s.count + ' selected.');
note('Shift-click restores', r.screenshot, s);

out.final = s;
out.positionsUnchanged = (await positions()) === before;
out.diagnostics = L.active.errors;
return out;
