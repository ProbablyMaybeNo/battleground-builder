const L = ctx.live, P = ctx.live.page, h = ctx.h;
if (!L.active || L.active.id !== 'M22-03') return { aborted: 'M22-03 not active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest/coords2.mjs?v=r1');
const cal = ctx.vars.cal;
const scr = (x, y) => coords.screenFor(cal, x, y);
const TOK = { dx: 6, dy: -4 }; // tokens render ~6 px right / 4 px up of the ground-cell mapping (height parallax), measured on M22-03-0004-after.png
const sel = () => P.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); return { panel: a?.getAttribute('aria-label') ?? null, selectedUnit: a?.querySelector('section[aria-label="Selected unit"] h3')?.textContent ?? null, labels: [...document.querySelectorAll('.scene-label, [class*="label"]')].map(e => e.textContent.trim()).filter(t => /^(Alpha|Bravo) /.test(t)).slice(0, 4) }; });
const clickPx = async (sx, sy) => { await P.mouse.move(sx, sy, { steps: 12 }); await P.waitForTimeout(350); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(900); };
const out = {};
{ const s = scr(22, 21);
  await L.step('Re-aim at the drawn centre of Bravo Leader\'s token (cell 22,21 mapping + 6 px right, 4 px up for token height) and click', 'Bravo Leader becomes the selected unit', async () => { await clickPx(s.sx + TOK.dx, s.sy + TOK.dy); out.bl = await sel(); });
  L.observe(`Clicked at screen ${s.sx + TOK.dx},${s.sy + TOK.dy}: selected unit ${JSON.stringify(out.bl.selectedUnit)}; canvas labels ${JSON.stringify(out.bl.labels)}.`); }
{ const e = scr(30, 14);
  await L.step('With Bravo Leader selected, click empty ground at board cell 30,14 again', 'The selection clears', async () => { await clickPx(e.sx, e.sy); out.e1 = await sel(); await P.waitForTimeout(800); out.e1w = await sel(); });
  L.observe(`After the empty click: selected unit ${JSON.stringify(out.e1.selectedUnit)}, 800 ms later ${JSON.stringify(out.e1w.selectedUnit)}; canvas labels ${JSON.stringify(out.e1w.labels)}.`); }
// Control: panel closed (unmounts CombatPanel), as in the original D3 diagnosis.
{ const s = scr(28, 21);
  await L.step('Control: click Bravo Scout\'s token (drawn centre), then close the Battle panel with its close button', 'Bravo Scout is selected; the panel closes', async () => {
    await clickPx(s.sx + TOK.dx, s.sy + TOK.dy); out.c0 = await sel();
    await h.ensurePanelClosed('Battle panel'); await P.waitForTimeout(700); out.c1 = await sel();
  });
  L.observe(`Before closing: selected ${JSON.stringify(out.c0.selectedUnit)}, labels ${JSON.stringify(out.c0.labels)}. Panel closed: panel ${JSON.stringify(out.c1.panel)}, canvas labels ${JSON.stringify(out.c1.labels)}.`); }
{ const e = scr(32, 8);
  await L.step('Control, panel closed: click empty ground at board cell 32,8 and wait', 'With CombatPanel unmounted, the selection clears and stays clear', async () => { await clickPx(e.sx, e.sy); out.c2 = await sel(); await P.waitForTimeout(800); out.c2w = await sel(); });
  L.observe(`Panel closed, after the empty click: panel ${JSON.stringify(out.c2.panel)}, canvas labels ${JSON.stringify(out.c2.labels)}; 800 ms later ${JSON.stringify(out.c2w.labels)}.`); }
await L.step('Control: reopen the Battle panel', 'Records which unit, if any, is selected on reopening', async () => { await h.ensurePanel('Battle panel'); await P.waitForTimeout(900); out.c3 = await sel(); });
L.observe(`Reopened: panel ${JSON.stringify(out.c3.panel)}, selected unit ${JSON.stringify(out.c3.selectedUnit)}, canvas labels ${JSON.stringify(out.c3.labels)}.`);
out.errors = L.active.errors;
return out;
