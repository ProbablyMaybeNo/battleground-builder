const L = ctx.live, P = ctx.live.page, h = ctx.h;
if (L.active) return { aborted: 'mission active: ' + L.active.id };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest/coords2.mjs?v=r1');
const cal = ctx.vars.cal; if (!cal) return { aborted: 'no calibration' };
const scr = (x, y) => coords.screenFor(cal, x, y);
const sel = () => P.evaluate(() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); return { selectedUnit: a?.querySelector('section[aria-label="Selected unit"] h3')?.textContent ?? null, rosterSelected: a ? [...a.querySelectorAll('.deployment-roster button.selected')].map(b => b.querySelector('span:not(.color-dot)')?.childNodes[0]?.textContent) : null, brand: document.querySelector('header small')?.textContent, panel: a?.getAttribute('aria-label') ?? null, readout: document.querySelector('.statusbar')?.innerText?.match(/X\s*[\d.–-]+\s*Y\s*[\d.–-]+/)?.[0] ?? null }; });
const clickAt = async (x, y) => { const s = scr(x, y); await P.mouse.move(s.sx, s.sy, { steps: 12 }); await P.waitForTimeout(350); await P.mouse.down(); await P.waitForTimeout(60); await P.mouse.up(); await P.waitForTimeout(900); return s; };
const out = { pre: await sel() };
if (out.pre.brand !== 'BATTLE SETUP' || out.pre.panel !== 'Battle setup') return { aborted: 'not in setup with panel open', out };
L.startMission('M22-03');
const pairs = [[{ n: 'Bravo Scout', x: 28, y: 21 }, [32, 8]], [{ n: 'Alpha Trooper', x: 24, y: 19 }, [31, 26]], [{ n: 'Bravo Leader', x: 22, y: 21 }, [30, 14]]];
out.rounds = [];
for (const [tok, [ex, ey]] of pairs) {
  const r = { token: tok.n };
  await L.step(`Click ${tok.n}'s token at board ${tok.x + 0.5}, ${tok.y + 0.5}`, `${tok.n} becomes the selected unit`, async () => { await clickAt(tok.x, tok.y); r.afterToken = await sel(); });
  L.observe(`After clicking ${tok.n}'s token: selected unit ${JSON.stringify(r.afterToken.selectedUnit)}, roster selection ${JSON.stringify(r.afterToken.rosterSelected)}.`);
  await L.step(`With ${tok.n} selected, click empty ground at board cell ${ex},${ey} and wait`, 'The selection clears and stays clear', async () => { await clickAt(ex, ey); r.afterEmpty = await sel(); await P.waitForTimeout(800); r.afterWait = await sel(); });
  L.observe(`After the empty-ground click at ${ex},${ey}: selected unit ${JSON.stringify(r.afterEmpty.selectedUnit)}, roster selection ${JSON.stringify(r.afterEmpty.rosterSelected)}; 800 ms later ${JSON.stringify(r.afterWait.selectedUnit)} / ${JSON.stringify(r.afterWait.rosterSelected)}.`);
  out.rounds.push(r);
}
out.errors = L.active.errors;
return out;
