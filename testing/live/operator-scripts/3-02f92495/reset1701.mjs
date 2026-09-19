if (L.active) return { aborted: 'mission active' };
const before = await P.evaluate(() => { const v = localStorage.getItem('nexus.manual-mechanics.v1'); return v ? v.length : null; });
await P.evaluate(() => localStorage.removeItem('nexus.manual-mechanics.v1'));
const after = await P.evaluate(() => localStorage.getItem('nexus.manual-mechanics.v1'));
return { removedBytes: before, nowPresent: after !== null };
