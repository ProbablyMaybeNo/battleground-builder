if (L.active) return { aborted: 'active' };
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const out = {};
// 1. pause the leftover M14-01 setup (Faction team + Team Alpha) via the Battle panel's exit button
await h.ensurePanel('Battle panel'); await P.waitForTimeout(600);
const exit = P.locator('button', { hasText: /^Back to board editor$/ });
out.exitCount = await exit.count();
if (out.exitCount) { await L.click(exit.first()); await P.waitForTimeout(900); }
out.afterExit = await P.evaluate(() => ({ brand: document.querySelector('header small')?.textContent, badge: document.querySelector('.mode-badge')?.textContent?.trim(), panel: document.querySelector('aside[id^="workspace-panel-"]')?.getAttribute('aria-label') ?? null }));
// 2. top-down camera
await h.ensurePanel('Camera panel'); await P.waitForTimeout(500);
await L.click(P.getByRole('button', { name: 'Top down', exact: true })); await P.waitForTimeout(1200);
await h.ensurePanelClosed('Camera panel'); await P.waitForTimeout(500);
out.readouts = await P.evaluate(() => document.querySelector('[aria-label="Board readouts"]')?.textContent);
// 3. calibrate
const res = await coords.calibrateVerified(P, [[8, 8], [18, 18], [26, 26]], 1);
out.check = res.check;
if (!res.cal) return out;
ctx.vars.cal14 = res.cal;
const readCell = async () => { const t = await P.evaluate(() => document.querySelector('.coordinates')?.textContent ?? ''); const m = t.match(/X\s*(\d+)\s*Y\s*(\d+)/); return m ? [Number(m[1]), Number(m[2])] : t.trim().slice(0, 20); };
const targets = { A1: [6, 22], A2: [8, 22], A3: [10, 22], A4: [12, 22], B1: [6, 25], B2: [8, 25], B3: [10, 25], B4: [12, 25], bld: [7, 10], plat: [20, 15], woods: [20, 5], off: [37, 12] };
out.targets = {};
for (const [k, [x, y]] of Object.entries(targets)) { const s = coords.screenFor(res.cal, x, y); await P.mouse.move(s.sx, s.sy, { steps: 4 }); await P.waitForTimeout(90); out.targets[k] = { want: [x, y], screen: s, read: await readCell() }; }
ctx.vars.targets14 = out.targets;
return out;
