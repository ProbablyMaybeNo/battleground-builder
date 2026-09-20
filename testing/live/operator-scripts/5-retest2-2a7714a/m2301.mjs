if (L.active) return { aborted: 'mission active: ' + L.active.id };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest2/coords2.mjs?v=r2');
const scr = (x, y) => coords.screenFor(ctx.vars.cal, x, y);
const TOK = { dx: 6, dy: -4 };
const out = {};
const visibleButton = async (re) => { const b = P.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) return b.nth(i); return null; };
const sel = () => P.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); return { brand: document.querySelector('header small')?.textContent, panel: a?.getAttribute('aria-label') ?? null, selectedUnit: a?.querySelector('section[aria-label="Selected unit"] h3')?.textContent ?? null, rosterSelected: a ? [...a.querySelectorAll('.deployment-roster button.selected')].map(b => b.querySelector('span:not(.color-dot)')?.childNodes[0]?.textContent) : null }; });
const clickPx = async (sx, sy) => { await P.mouse.move(sx, sy, { steps: 12 }); await P.waitForTimeout(350); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(900); };
const clickCell = async (x, y, token) => { const s = scr(x, y); await clickPx(s.sx + (token ? TOK.dx : 0), s.sy + (token ? TOK.dy : 0)); };
L.startMission('M23-01');
await L.step('Recorded setup: open the Battle panel and press "Resume current setup" (the 8/8 "QA R1 setup")', 'The setup is active with the Battle panel open', async () => {
  await h.ensurePanel('Battle panel'); await P.waitForTimeout(800);
  const r = await visibleButton(/^Resume current setup$/); if (r) { await L.click(r); await P.waitForTimeout(1300); }
  out.resumed = await sel();
});
L.observe(`Resumed: ${JSON.stringify(out.resumed)}.`);
if (out.resumed.brand !== 'BATTLE SETUP') return { stop: 'not in setup', out };
const pairs = [[{ n: 'Bravo Scout', x: 28, y: 21 }, [32, 8]], [{ n: 'Alpha Trooper', x: 24, y: 19 }, [31, 26]], [{ n: 'Bravo Leader', x: 22, y: 21 }, [30, 14]]];
out.rounds = [];
for (const [tok, [ex, ey]] of pairs) {
  const r = { token: tok.n, empty: [ex, ey] };
  await L.step(`Click ${tok.n}'s token at board ${tok.x + 0.5}, ${tok.y + 0.5} (drawn centre)`, `${tok.n} becomes the selected unit`, async () => { await clickCell(tok.x, tok.y, true); r.afterToken = await sel(); });
  L.observe(`After clicking ${tok.n}'s token: selected unit ${JSON.stringify(r.afterToken.selectedUnit)}, roster selection ${JSON.stringify(r.afterToken.rosterSelected)}.`);
  await L.step(`With ${tok.n} selected, click empty ground at board cell ${ex},${ey} and wait 800 ms`, 'The selection clears and stays clear', async () => { await clickCell(ex, ey, false); r.afterEmpty = await sel(); await P.waitForTimeout(800); r.afterWait = await sel(); });
  L.observe(`After the empty-ground click at ${ex},${ey}: selected unit ${JSON.stringify(r.afterEmpty.selectedUnit)}; 800 ms later ${JSON.stringify(r.afterWait.selectedUnit)} (roster ${JSON.stringify(r.afterWait.rosterSelected)}).`);
  out.rounds.push(r);
}
out.errors = L.active.errors;
return out;
