if (L.active) return { aborted: 'active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const out = { brand: await P.evaluate(() => document.querySelector('header small')?.textContent), board: await P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return b.name + ' ' + b.width + 'x' + b.depth; }) };
if (out.brand !== 'BOARD EDITOR') return { aborted: 'not in editor', out };
await h.ensurePanel('Camera panel'); await P.waitForTimeout(400);
await L.click(P.getByRole('button', { name: 'Top down', exact: true })); await P.waitForTimeout(1200);
await h.ensurePanelClosed('Camera panel'); await P.waitForTimeout(400);
out.readouts = await P.evaluate(() => document.querySelector('[aria-label="Board readouts"]')?.textContent);
const res = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
out.cal = { ok: res.check.ok, worst: res.check.worstError };
if (res.cal) { const old = ctx.vars.cal14; out.same = old ? ['xCoef', 'yCoef'].every(k => old[k].every((v, i) => Math.abs(v - res.cal[k][i]) < 1e-3)) : null; ctx.vars.cal14 = res.cal; }
return out;
