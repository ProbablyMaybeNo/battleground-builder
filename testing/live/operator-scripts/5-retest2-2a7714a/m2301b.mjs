if (!L.active || L.active.id !== 'M23-01') return { aborted: 'M23-01 not active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest2/coords2.mjs?v=r2');
const TOK = { dx: 6, dy: -4 };
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
const sel = () => P.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); return { brand: document.querySelector('header small')?.textContent, selectedUnit: a?.querySelector('section[aria-label="Selected unit"] h3')?.textContent ?? null, rosterSelected: a ? [...a.querySelectorAll('.deployment-roster button.selected')].map(b => b.querySelector('span:not(.color-dot)')?.childNodes[0]?.textContent) : null }; });
const clickPx = async (sx, sy) => { await P.mouse.move(sx, sy, { steps: 12 }); await P.waitForTimeout(350); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(900); };
await L.step('Diagnostic: reload the page (which clears the in-memory battle runtime), set the camera to Top down again, then reopen the Battle panel and press "Resume current setup"', 'A setup with no battle run in this page session', async () => {
  await P.reload({ waitUntil: 'load' }); await P.waitForTimeout(3000);
  await h.ensurePanel('Camera panel'); await P.waitForTimeout(400);
  await L.click(P.getByRole('button', { name: 'Top down', exact: true })); await P.waitForTimeout(1200);
  await h.ensurePanelClosed('Camera panel'); await P.waitForTimeout(300);
  out.readouts = await P.evaluate(() => document.querySelector('[aria-label="Board readouts"]')?.textContent);
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const r = await visibleButton(/^Resume current setup$/); if (r) { await L.click(r); await P.waitForTimeout(1300); }
  out.resumed = await sel();
});
L.observe(`After reload: readouts ${JSON.stringify(out.readouts)}; resumed ${JSON.stringify(out.resumed)}.`);
if (!/CAMERA\s*TOP/.test(out.readouts || '') || out.resumed.brand !== 'BATTLE SETUP') return { stop: 'precondition', out };
const res = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
if (res.cal) ctx.vars.cal = res.cal;
out.cal = { ok: res.check?.ok, worst: res.check?.worstError };
const scr = (x, y) => coords.screenFor(ctx.vars.cal, x, y);
out.rounds = [];
for (const [tok, empty] of [[{ n: 'Bravo Scout', x: 28, y: 21 }, [32, 8]], [{ n: 'Alpha Trooper', x: 24, y: 19 }, [31, 26]], [{ n: 'Bravo Leader', x: 22, y: 21 }, [30, 14]]]) {
  const r = { token: tok.n, empty };
  await L.step(`After the reload: click ${tok.n}'s token, then click empty ground at cell ${empty[0]},${empty[1]} and wait`, 'The selection clears and stays clear', async () => {
    const t = scr(tok.x, tok.y); await clickPx(t.sx + TOK.dx, t.sy + TOK.dy); r.afterToken = await sel();
    const e = scr(empty[0], empty[1]); await clickPx(e.sx, e.sy); r.afterEmpty = await sel(); await P.waitForTimeout(800); r.afterWait = await sel();
  });
  L.observe(`${tok.n} token → ${JSON.stringify(r.afterToken.selectedUnit)}; empty ${empty} → ${JSON.stringify(r.afterEmpty.selectedUnit)}; after 800 ms ${JSON.stringify(r.afterWait.selectedUnit)}.`);
  out.rounds.push(r);
}
out.errors = L.active.errors;
return out;
