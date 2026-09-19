const b = JSON.parse(await P.evaluate(() => localStorage.getItem('nexus.board.draft.v1')));
const occ = new Set();
for (const s of b.structures) for (const p of s.parts) for (let x = Math.floor(s.x + p.x) - 1; x < Math.ceil(s.x + p.x + p.w) + 1; x++) for (let y = Math.floor(s.y + p.y) - 1; y < Math.ceil(s.y + p.y + p.d) + 1; y++) occ.add(x + ',' + y);
const rows = [];
for (let y = 0; y < b.depth; y++) { let r = ''; for (let x = 0; x < b.width; x++) r += occ.has(x + ',' + y) ? '#' : '.'; rows.push(String(y).padStart(2) + ' ' + r); }
return { name: b.name, size: b.width + 'x' + b.depth, structures: b.structures.map(s => s.name + '@' + s.x + ',' + s.y + ' ' + s.parts.map(p => (s.x + p.x) + ',' + (s.y + p.y) + ' ' + p.w + 'x' + p.d).join('+') + ' ' + s.type), map: rows };
