if (!L.active || L.active.id !== 'M23-01') return { aborted: 'M23-01 not active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest2/coords2.mjs?v=r2');
const TOK = { dx: 6, dy: -4 };
const out = {};
const sel = () => P.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); return { brand: document.querySelector('header small')?.textContent, selectedUnit: a?.querySelector('section[aria-label="Selected unit"] h3')?.textContent ?? null, nav: a ? [...a.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim())[0] : null }; });
const clickPx = async (sx, sy) => { await P.mouse.move(sx, sy, { steps: 12 }); await P.waitForTimeout(350); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(900); };
const teamBtn = (n) => bp().locator('.entity-list button').filter({ hasText: new RegExp('^' + n + '\d+ units') });
const roster = () => bp().locator('.deployment-roster button');
const res0 = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
if (res0.cal) ctx.vars.cal = res0.cal;
out.cal = { ok: res0.check?.ok, worst: res0.check?.worstError };
const scr = (x, y) => coords.screenFor(ctx.vars.cal, x, y);
await L.step('Diagnostic (clean page session, no battle run since the reload): begin a fresh setup "QA D3 clean" with Team Alpha + Team Bravo and deploy two units at 22,19 and 24,19', 'A setup with two placed units', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  for (const n of ['Team Alpha', 'Team Bravo']) { const b = teamBtn(n); if ((await b.count()) === 1 && (await b.getAttribute('aria-pressed')) !== 'true') await press(b); }
  const nm = bp().locator('textarea[aria-label="Battle name"]'); if ((await nm.count()) === 1 && await nm.isVisible()) await setValue(nm, 'QA D3 clean');
  out.begin = await press(bp().locator('button', { hasText: /^Begin setup$/ })); await P.waitForTimeout(1100);
  for (const [i, x, y] of [[0, 22, 19], [1, 24, 19]]) { await press(roster().nth(i)); await press(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 10 }); await P.waitForTimeout(300); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(500); }
  out.setup = await sel();
});
L.observe(`Fresh setup: begin ${out.begin}; ${JSON.stringify(out.setup)}.`);
out.rounds = [];
for (const [tok, empty] of [[{ n: 'Alpha Trooper', x: 24, y: 19 }, [31, 26]], [{ n: 'Alpha Leader', x: 22, y: 19 }, [30, 14]]]) {
  const r = { token: tok.n, empty };
  await L.step(`Clean session: click ${tok.n}'s token, then click empty ground at cell ${empty[0]},${empty[1]} and wait`, 'The selection clears and stays clear', async () => {
    const t = scr(tok.x, tok.y); await clickPx(t.sx + TOK.dx, t.sy + TOK.dy); r.afterToken = await sel();
    const e = scr(empty[0], empty[1]); await clickPx(e.sx, e.sy); r.afterEmpty = await sel(); await P.waitForTimeout(800); r.afterWait = await sel();
  });
  L.observe(`${tok.n} token → ${JSON.stringify(r.afterToken.selectedUnit)}; empty ${empty} → ${JSON.stringify(r.afterEmpty.selectedUnit)}; after 800 ms ${JSON.stringify(r.afterWait.selectedUnit)}.`);
  out.rounds.push(r);
}
out.errors = L.active.errors;
return out;
