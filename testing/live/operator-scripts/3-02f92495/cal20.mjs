const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const ui = await P.evaluate(() => ({ readouts: document.querySelector('[aria-label="Board readouts"]')?.textContent, badge: document.querySelector('.mode-badge')?.textContent?.trim(), panel: document.querySelector('aside[id^="workspace-panel-"]')?.getAttribute('aria-label') ?? null }));
const res = await coords.calibrateVerified(P, [[4, 4], [12, 12], [20, 20]], 1);
const out = { ui, ok: res.check?.ok, worst: res.check?.worstError, samples: res.check?.sampleCount, results: (res.check?.results || []).map(r => [r.requested, r.got, r.point]) };
if (res.cal && res.check.ok) { ctx.vars.cal20 = res.cal; out.stored = true; }
return out;
