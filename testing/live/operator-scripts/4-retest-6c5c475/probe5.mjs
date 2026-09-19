const P = ctx.live.page;
return await P.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); return b.structures.map(s => `${s.name} [${s.type}] at ${s.x},${s.y} size ${s.parts.map(p => (p.x||0)+'+'+p.w+'x'+(p.y||0)+'+'+p.d).join(';')} rot ${s.rotation ?? 0}`); });
