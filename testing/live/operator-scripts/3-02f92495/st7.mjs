const coords = await import('file:///C:/Users/Admin/AppData/Local/Temp/claude/D--AI-Workstation-Battleground-builder/02f92495-899e-49be-a155-e4fc77b77c8d/scratchpad/coords2.mjs?v=1402');
const cal = ctx.vars.cal14;
const cells = [[14, 33], [11, 10], [9, 34], [10, 12], [10, 22], [12, 22], [14, 22], [16, 22], [9.5, 31.5], [14, 31]];
const vp = await P.evaluate(() => ({ w: innerWidth, h: innerHeight, canvas: (() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })(), panel: (() => { const a = document.querySelector('aside[id^="workspace-panel-"]'); if (!a) return null; const r = a.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })() }));
const placed = await bp().evaluate(a => [...a.querySelectorAll('.deployment-roster button')].map(b => b.textContent.trim().replace(/\s+/g, ' ')));
return { vp, placed, map: cells.map(([x, y]) => { const s = coords.screenFor(cal, x, y); return `${x},${y} -> ${Math.round(s.sx)},${Math.round(s.sy)}`; }) };
