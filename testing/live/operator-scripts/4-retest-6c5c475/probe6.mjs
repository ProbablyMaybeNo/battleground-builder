const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/retest/coords2.mjs?v=r1');
const cal = ctx.vars.cal;
const pts = [[28, 21], [32, 8], [24, 19], [31, 26], [22, 21], [30, 14], [22, 19]];
const P = ctx.live.page;
const res = [];
for (const [x, y] of pts) { const s = coords.screenFor(cal, x, y); const el = await P.evaluate(([sx, sy]) => { const e = document.elementFromPoint(sx, sy); return e ? e.tagName + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '') : null; }, [s.sx, s.sy]); res.push({ cell: [x, y], s, el }); }
return res;
