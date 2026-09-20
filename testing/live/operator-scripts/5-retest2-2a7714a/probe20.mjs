const P = ctx.live.page;
const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest2/coords2.mjs?v=r2');
const cal = ctx.vars.cal;
const roster = await P.evaluate(() => [...document.querySelectorAll('.deployment-roster button')].map(b => b.querySelector('small')?.textContent).slice(0, 3));
const pts = {};
for (const [x, y] of [[22, 19], [24, 19], [31, 26], [30, 14]]) { const s = coords.screenFor(cal, x, y); pts[`${x},${y}`] = { s, el: await P.evaluate(([sx, sy]) => { const e = document.elementFromPoint(sx, sy); return e ? e.tagName : null; }, [s.sx, s.sy]) }; }
const verify = await coords.calibrateVerified(P, [[10, 10], [20, 20], [28, 12]], 1).then(r => ({ ok: r.check?.ok, worst: r.check?.worstError })).catch(e => String(e));
return { roster, pts, verify };
