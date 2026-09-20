if (L.active) return { aborted: 'mission active: ' + L.active.id };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest3/coords2.mjs?v=r3');
const TOK = { dx: 6, dy: -4 };
const out = {};
const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\\d+ units') });
const roster = () => bp().locator('.deployment-roster button');
const sel = () => P.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); return { brand: document.querySelector('header small')?.textContent, selectedUnit: a?.querySelector('section[aria-label="Selected unit"] h3')?.textContent ?? null, nav: a ? [...a.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim())[0] : null, roster: a ? [...a.querySelectorAll('.deployment-roster button')].map(b => b.querySelector('small')?.textContent).slice(0, 4) : null }; });
const clickPx = async (sx, sy) => { await P.mouse.move(sx, sy, { steps: 12 }); await P.waitForTimeout(350); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(900); };
L.startMission('M24-01');
await L.step('State A (clean page session): reload the page, set the camera to Top down, then begin a setup "QA D3 A" with Team Alpha + Team Bravo and deploy four units', 'A setup with placed units in a session where no battle has been run', async () => {
  await P.reload({ waitUntil: 'load' }); await P.waitForTimeout(3000);
  await h.ensurePanel('Camera panel'); await P.waitForTimeout(400);
  await L.click(P.getByRole('button', { name: 'Top down', exact: true })); await P.waitForTimeout(1200);
  await h.ensurePanelClosed('Camera panel'); await P.waitForTimeout(300);
  out.readouts = await P.evaluate(() => document.querySelector('[aria-label="Board readouts"]')?.textContent);
});
L.observe(`After reload: readouts ${JSON.stringify(out.readouts)}.`);
if (!/CAMERA\s*TOP/.test(out.readouts || '')) return { stop: 'camera', out };
const res = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
if (res.cal) ctx.vars.cal = res.cal;
out.cal = { ok: res.check?.ok, worst: res.check?.worstError };
const scr = (x, y) => coords.screenFor(ctx.vars.cal, x, y);
const T = [[22, 19], [24, 19], [22, 21], [24, 21]];
await L.step('State A: open the Battle panel, begin setup "QA D3 A" and deploy four units at 22,19 / 24,19 / 22,21 / 24,21', 'Deploy · 4/8 with four tokens on the board', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(900);
  for (const n of ['Team Alpha', 'Team Bravo']) { const b = teamBtn(n); if ((await b.count()) === 1 && (await b.getAttribute('aria-pressed')) !== 'true') await press(b); }
  const nm = bp().locator('textarea[aria-label="Battle name"]'); if ((await nm.count()) === 1 && await nm.isVisible()) await setValue(nm, 'QA D3 A');
  out.begin = await press(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(1100);
  for (const [k, [x, y]] of T.entries()) { const i = k < 2 ? k : k + 2; await press(roster().nth(i)); await press(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 10 }); await P.waitForTimeout(280); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(420); }
  out.deployed = await sel();
});
L.observe(`State A setup: begin ${out.begin}; ${JSON.stringify(out.deployed)}.`);
out.A = [];
for (const [tok, empty] of [[{ n: 'Alpha Leader', x: 22, y: 19 }, [32, 8]], [{ n: 'Alpha Trooper', x: 24, y: 19 }, [31, 26]], [{ n: 'Bravo Leader', x: 22, y: 21 }, [30, 14]]]) {
  const r = { token: tok.n, empty };
  await L.step(`State A: click ${tok.n}'s token, then click empty ground at cell ${empty[0]},${empty[1]} and wait`, 'The selection clears and stays clear', async () => {
    const t = scr(tok.x, tok.y); await clickPx(t.sx + TOK.dx, t.sy + TOK.dy); r.afterToken = await sel();
    const e = scr(empty[0], empty[1]); await clickPx(e.sx, e.sy); r.afterEmpty = await sel(); await P.waitForTimeout(800); r.afterWait = await sel();
  });
  L.observe(`State A — ${tok.n} token → ${JSON.stringify(r.afterToken.selectedUnit)}; empty ${empty} → ${JSON.stringify(r.afterEmpty.selectedUnit)}; after 800 ms ${JSON.stringify(r.afterWait.selectedUnit)}.`);
  out.A.push(r);
}
out.errors = L.active.errors;
return out;
