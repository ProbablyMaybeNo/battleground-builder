if (!L.active || L.active.id !== 'M24-01') return { aborted: 'M24-01 not active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest3/coords2.mjs?v=r3');
const scr = (x, y) => coords.screenFor(ctx.vars.cal, x, y);
const TOK = { dx: 6, dy: -4 };
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
const roster = () => bp().locator('.deployment-roster button');
const sel = () => P.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); const c = document.querySelector('section[aria-label="Combat controls"]'); return { brand: document.querySelector('header small')?.textContent, selectedUnit: a?.querySelector('section[aria-label="Selected unit"] h3')?.textContent ?? null, activeUnit: c?.querySelector('select[aria-label="Active unit"]')?.selectedOptions[0]?.textContent ?? null, nav: a ? [...a.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim())[0] : null }; });
const clickPx = async (sx, sy) => { await P.mouse.move(sx, sy, { steps: 12 }); await P.waitForTimeout(350); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(900); };
const T = [[26, 19], [28, 19], [26, 21], [28, 21]];
await L.step('State B: deploy the remaining four units, press "Start battle", and check the live selection — a unit is active, and clicking a different unit\'s token switches to it', 'A live battle runs and live selection behaves as before', async () => {
  for (const [k, [x, y]] of T.entries()) { const i = k < 2 ? k + 2 : k + 4; await press(roster().nth(i)); await press(bp().locator('section[aria-label="Selected unit"] button', { hasText: /Arm placement/ })); const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 10 }); await P.waitForTimeout(280); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(420); }
  out.deployed = await sel();
  await press(bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ }));
  out.start = await press(cs().locator('button', { hasText: /^Start battle$/ })); await P.waitForTimeout(1600);
  out.liveStart = await sel();
  const s = scr(22, 19); await clickPx(s.sx + TOK.dx, s.sy - 0 + TOK.dy);
  out.liveAfterToken = await sel();
});
L.observe(`Deployed ${JSON.stringify(out.deployed.nav)}; Start ${out.start} → ${JSON.stringify(out.liveStart)}; after clicking Alpha Leader's token in the live battle ${JSON.stringify(out.liveAfterToken)}.`);
await L.step('State B: press "Back to board editor" to leave the live battle, then reopen the Battle panel and press "Resume current setup"', 'The setup is active again in a session where a battle has been run and left', async () => {
  const back = await visibleButton(/^Back to board editor$/); if (back) { await L.click(back); await P.waitForTimeout(1300); }
  out.left = await sel();
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const r = await visibleButton(/^Resume current setup$/); if (r) { await L.click(r); await P.waitForTimeout(1300); }
  out.resumed = await sel();
});
L.observe(`After leaving the battle: ${JSON.stringify(out.left)}; after Resume current setup: ${JSON.stringify(out.resumed)}.`);
out.B = [];
for (const [tok, empty] of [[{ n: 'Bravo Scout', x: 28, y: 21 }, [32, 8]], [{ n: 'Alpha Trooper', x: 24, y: 19 }, [31, 26]], [{ n: 'Bravo Leader', x: 22, y: 21 }, [30, 14]]]) {
  const r = { token: tok.n, empty };
  await L.step(`State B (a battle has been run and left): click ${tok.n}'s token, then click empty ground at cell ${empty[0]},${empty[1]} and wait`, 'The selection clears and stays clear', async () => {
    const t = scr(tok.x, tok.y); await clickPx(t.sx + TOK.dx, t.sy + TOK.dy); r.afterToken = await sel();
    const e = scr(empty[0], empty[1]); await clickPx(e.sx, e.sy); r.afterEmpty = await sel(); await P.waitForTimeout(800); r.afterWait = await sel();
  });
  L.observe(`State B — ${tok.n} token → ${JSON.stringify(r.afterToken.selectedUnit)}; empty ${empty} → ${JSON.stringify(r.afterEmpty.selectedUnit)}; after 800 ms ${JSON.stringify(r.afterWait.selectedUnit)}.`);
  out.B.push(r);
}
out.errors = L.active.errors;
return out;
