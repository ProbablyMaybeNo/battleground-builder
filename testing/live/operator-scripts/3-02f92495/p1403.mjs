const b = await P.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.draft.v1')));
const d = await lib();
const pick = (n) => { const s = b.structures.find(x => x.name === n); return s && { type: s.type, x: s.x, y: s.y, height: s.height, floors: s.floors, parts: s.parts, base: s.base ?? s.elevation ?? null }; };
const al = d.profiles.find(p => p.name === 'Alpha Leader');
return { p1: pick('Platform 01'), p2: pick('Platform 02'), woods: pick('Woods 01'), water: pick('Rivers / lakes 01'), road: pick('Roads 01'), alphaLeader: Object.fromEntries(d.stats.map(s => [s.name, al.stats[s.id]])), facing: al.facing ?? null, keys: Object.keys(b.structures[0]) };
