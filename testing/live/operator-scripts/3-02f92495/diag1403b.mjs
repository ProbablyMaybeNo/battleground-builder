if (L.active) return { aborted: 'active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const cal = ctx.vars.cal14; const scr = (x, y) => coords.screenFor(cal, x, y);
const bp = () => P.locator('aside[id^="workspace-panel-"]');
const sel = () => P.evaluate(() => ({ unit: document.querySelector('section[aria-label="Selected unit"] h3')?.textContent ?? null, rows: [...document.querySelectorAll('.deployment-roster button')].map((b, i) => b.classList.contains('selected') ? i + ':' + b.querySelector('small').textContent : null).filter(Boolean) }));
const out = [];
for (const [name, x, y] of [['Alpha Trooper @12.5,22.5', 12, 22], ['Alpha Scout @16.5,22.5', 16, 22], ['Bravo Scout @20.5,15.5 platform', 20, 15], ['Bravo Trooper @13.5,5.5 water', 13, 5], ['Bravo Trooper @14.5,25.5?', 14, 25]]) {
  await L.click(bp().locator('.deployment-roster button').nth(1)); await P.waitForTimeout(250);
  const s = scr(x, y);
  await P.mouse.move(s.sx, s.sy, { steps: 10 }); await P.waitForTimeout(250);
  await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(500);
  out.push({ target: name, after: await sel() });
}
return out;
