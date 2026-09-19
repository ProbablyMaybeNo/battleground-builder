if (L.active) return { aborted: 'active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const cal = ctx.vars.cal14; const scr = (x, y) => coords.screenFor(cal, x, y);
const bp = () => P.locator('aside[id^="workspace-panel-"]');
const sel = () => P.evaluate(() => ({ unit: document.querySelector('section[aria-label="Selected unit"] h3')?.textContent ?? null, rows: [...document.querySelectorAll('.deployment-roster button')].map((b, i) => b.classList.contains('selected') ? i : null).filter(x => x !== null), label: document.querySelector('[data-testid="selected-unit-label"]')?.textContent ?? null }));
const out = [];
for (const [x, y] of [[16, 25], [18, 25], [16, 25], [20, 21], [25, 33], [30, 12]]) {
  await L.click(bp().locator('.deployment-roster button').nth(3)); await P.waitForTimeout(300);
  const before = await sel();
  const s = scr(x, y);
  await P.mouse.move(s.sx, s.sy, { steps: 10 }); await P.waitForTimeout(250);
  await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(500);
  out.push({ cell: [x, y], screen: s, before: before.unit, after: await sel() });
}
return out;
