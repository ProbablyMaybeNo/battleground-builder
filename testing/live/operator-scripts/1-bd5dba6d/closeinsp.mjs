const L = ctx.live, P = ctx.live.page, h = ctx.h;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/bd5dba6d-d379-4b65-8283-39bd457c75c8/scratchpad/coords.mjs');
const out = { steps: [] };
// Read the NAME field specifically, not just the first input (which is Opacity).
const state = () => P.evaluate(() => {
  const insp = document.querySelector('.inspector');
  if (!insp) return { inspector: 'none', name: null, closeButton: null, badge: document.querySelector('.mode-badge')?.textContent?.trim() ?? null };
  const labelled = [...insp.querySelectorAll('input')].find(i => (i.getAttribute('aria-label') || '').toLowerCase() === 'name');
  const summary = (insp.textContent || '').replace(/\s+/g, ' ').trim();
  return {
    inspector: 'open',
    name: labelled ? labelled.value : (summary.match(/Structure([A-Za-z0-9 ]+?)TYPE/)?.[1] ?? null),
    closeButton: Boolean([...insp.querySelectorAll('button')].find(b => /^Close /.test(b.getAttribute('aria-label') || ''))),
    badge: document.querySelector('.mode-badge')?.textContent?.trim() ?? null,
  };
});
const target = () => P.evaluate(() => {
  const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1'));
  const s = b.structures.find(x => x.name === 'Building 08');
  return s ? { name: s.name, x: s.x, y: s.y, w: s.parts[0].w, d: s.parts[0].d } : null;
});

const t = await target();
const cal = await coords.calibrate(P);
const pt = cal && t ? coords.screenFor(cal, Math.floor(t.x + t.w / 2), Math.floor(t.y + t.d / 2)) : null;
out.calibration = cal ? await coords.verify(P, cal, 18, 18) : null;

let r = await L.step('Reselect the structure so the inspector is open', 'The inspector opens with its close control present', async p => {
  if (!pt) return;
  await p.mouse.move(pt.sx, pt.sy, { steps: 10 });
  await p.mouse.click(pt.sx, pt.sy);
  await p.waitForTimeout(500);
});
let s = await state();
L.observe('CORRECTION to interaction 6: that step reported no inspector, so the close button was never exercised, and my earlier probe read the Opacity field rather than the Name field. Reselected ' + (t ? t.name : 'structure') + ': inspector ' + s.inspector + ', name "' + s.name + '", close control present: ' + s.closeButton + ', badge "' + s.badge + '".');
out.steps.push({ label: 'Reselect structure', shot: r.screenshot, state: s });

const closeBtn = P.getByRole('button', { name: 'Close Structure', exact: true });
const pf = await h.probe(closeBtn);
out.closeProbe = pf;

r = await L.step('Press Close Structure', 'The inspector closes and the structure is deselected', async p => {
  if (pf.count === 1 && pf.visible) { await L.click(closeBtn); await p.waitForTimeout(500); }
});
s = await state();
L.observe('After pressing Close Structure (probe ' + JSON.stringify(pf) + '): inspector ' + s.inspector + ', badge "' + s.badge + '".');
out.steps.push({ label: 'Close Structure pressed', shot: r.screenshot, state: s });

out.final = s;
out.diagnostics = L.active.errors;
return out;
