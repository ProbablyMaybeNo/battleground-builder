if (!L.active || L.active.id !== 'M22-05A') return { aborted: 'M22-05A not active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest/coords2.mjs?v=r1');
const cal = ctx.vars.cal; const scr = (x, y) => coords.screenFor(cal, x, y);
const out = { placed: [] };
const roster = () => bp().locator('.deployment-roster button');
const state = () => P.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); const rd = a?.querySelector('details[aria-label="Deployment readiness"]'); return { nav: [...a.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim())[0], readiness: rd?.querySelector('summary')?.textContent?.trim() ?? null, items: rd ? [...rd.querySelectorAll('li, p')].map(l => l.textContent.trim()).filter(Boolean) : null, roster: [...a.querySelectorAll('.deployment-roster button')].map(b => b.querySelector('span:not(.color-dot)')?.childNodes[0]?.textContent + ' / ' + b.querySelector('small')?.textContent), ghost: document.querySelector('[data-testid="unit-placement-preview"]')?.textContent ?? null, status: document.querySelector('.status-notice')?.textContent ?? null }; });
const hover = async (x, y) => { const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(400); };
const click = async () => { await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(600); };
const PLAN = [[0, 31, 23, 'water (31.5, 23.5)'], [1, 22, 19, 'open ground'], [2, 24, 19, 'open ground'], [3, 28, 17, 'Operations building corner (base 1.3 in, 0.707 in from the corner)'], [4, 22, 21, 'open ground'], [5, 24, 21, 'open ground'], [6, 26, 21, 'open ground'], [7, 28, 21, 'open ground']];
for (const [i, x, y, what] of PLAN) {
  const r = { i, cell: [x, y], what };
  await L.step(`Roster entry ${i + 1}: select it, press "Arm placement", hover board cell ${x},${y} (${what}), read the ghost, and click`, 'The ghost label shows whether the position is accepted; a click deploys it or is refused with a reason', async () => {
    r.sel = await press(roster().nth(i)); r.arm = await press(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ }));
    await hover(x, y); r.ghost = (await state()).ghost;
    await click(); const s = await state(); r.entry = s.roster[i]; r.nav = s.nav; r.status = s.status; r.readiness = s.readiness;
  });
  L.observe(`Entry ${i + 1} (${what}): select ${r.sel}, arm ${r.arm}; ghost at ${x},${y} "${r.ghost}"; after click "${r.entry}", ${r.nav}, status "${r.status}", readiness "${r.readiness}".`);
  out.placed.push(r);
}
await L.step('Open "Deployment readiness" and read every item', 'Readiness lists any unit whose position the battle would refuse, by unit name', async () => { await openSummaryIn(bp(), 'Deployment readiness.*'); await P.waitForTimeout(300); out.final = await state(); });
L.observe(`Readiness: "${out.final.readiness}"; items ${JSON.stringify(out.final.items)}; nav ${out.final.nav}; roster ${JSON.stringify(out.final.roster)}.`);
out.errors = L.active.errors;
return out;
