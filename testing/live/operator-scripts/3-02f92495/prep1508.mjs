if (L.active) return { aborted: 'active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const out = {};
if (!L.data.batches.flatMap(b => b.missions).some(m => m.id === 'M15-08A')) L.addMission('B15', { id: 'M15-08A', name: 'Terrain and objective actions (re-run of M15-08)', precondition: 'Top down camera restored and recalibrated; fresh QA Squad Team vs Team Bravo setup with QA units beside a terminal, a doorway and the objective.', checks: ['Hack near a terminal resolves a check, and Interact with each door operation changes the door', '"Damage terrain" damages the chosen terrain, and illegal attempts show their refusal messages', 'Capture either scores or gives an actionable reason (record behaviour with and without an Objective chosen)'] });
await h.ensurePanel('Battle panel'); await P.waitForTimeout(600);
const exit = P.locator('button', { hasText: /^Back to board editor$/ });
for (let i = 0; i < await exit.count(); i++) if (await exit.nth(i).isVisible()) { await L.click(exit.nth(i)); await P.waitForTimeout(900); break; }
out.afterExit = await P.evaluate(() => ({ brand: document.querySelector('header small')?.textContent, badge: document.querySelector('.mode-badge')?.textContent?.trim() }));
out.readoutsBefore = await P.evaluate(() => document.querySelector('[aria-label="Board readouts"]')?.textContent);
await h.ensurePanel('Camera panel'); await P.waitForTimeout(500);
await L.click(P.getByRole('button', { name: 'Top down', exact: true })); await P.waitForTimeout(1200);
await h.ensurePanelClosed('Camera panel'); await P.waitForTimeout(500);
out.readouts = await P.evaluate(() => document.querySelector('[aria-label="Board readouts"]')?.textContent);
const res = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
out.check = { ok: res.check.ok, worst: res.check.worstError, samples: res.check.sampleCount, reason: res.check.reason ?? null, results: (res.check.results || []).map(r => [r.requested, r.got]) };
if (!res.cal) return out;
const old = ctx.vars.cal14;
ctx.vars.cal14 = res.cal;
const readCell = async () => { const t = await P.evaluate(() => document.querySelector('.coordinates')?.textContent ?? ''); const m = t.match(/X\s*(\d+)\s*Y\s*(\d+)/); return m ? [Number(m[1]), Number(m[2])] : t.trim().slice(0, 20); };
const targets = [[14, 33], [11, 10], [9, 34], [10, 12], [10, 22], [12, 22], [14, 22], [16, 22]];
out.targets = [];
for (const [x, y] of targets) { const s = coords.screenFor(res.cal, x + 0.5, y + 0.5); await P.mouse.move(s.sx, s.sy, { steps: 4 }); await P.waitForTimeout(90); out.targets.push(`${x},${y} -> ${Math.round(s.sx)},${Math.round(s.sy)} reads ${JSON.stringify(await readCell())}`); }
out.sameAsBefore = old ? ['xCoef', 'yCoef'].every(k => old[k].every((v, i) => Math.abs(v - res.cal[k][i]) < 1e-3)) : null;
return out;
