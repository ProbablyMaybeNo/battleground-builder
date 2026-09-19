const b = await P.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.draft.v1')));
const d = await lib();
const bases = d.profiles.filter(p => /^(Alpha|Bravo)/.test(p.name)).map(p => `${p.name}: ${p.baseShape ?? 'circle'} ${p.baseDiameter}${p.baseDepth ? 'x' + p.baseDepth : ''}`);
const teams = d.teams.filter(t => /^Team (Alpha|Bravo)$/.test(t.name)).map(t => t.name + ': ' + t.units.map(u => d.profiles.find(p => p.id === u.profileId)?.name + ' x' + u.quantity).join(', '));
const structs = b.structures.map(s => ({ n: s.name, t: s.type, x: s.x, y: s.y, parts: s.parts.map(p => [s.x + p.x, s.y + p.y, p.w, p.d]) }));
const exitBtns = await P.evaluate(() => [...document.querySelectorAll('button')].map(x => (x.getAttribute('aria-label') || x.textContent || '').trim()).filter(t => /board editor|Back to|Leave/i.test(t)));
return { w: b.width, d: b.depth, snap: b.grid.snap, bases, teams, structs, markers: b.markers.map(m => [m.type, m.x, m.y, m.width ?? m.size ?? null]), exitBtns };
