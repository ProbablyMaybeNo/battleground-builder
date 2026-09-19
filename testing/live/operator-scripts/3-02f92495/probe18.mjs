const L = ctx.live;
const ms = L.data.batches.flatMap(b => b.missions.map(m => ({ b: b.id, id: m.id, status: m.status })));
const counts = ms.reduce((a, m) => { a[m.status] = (a[m.status] || 0) + 1; return a; }, {});
return { provenance: L.data.provenance, startedAt: L.data.startedAt, batches: L.data.batches.length, missions: ms.length, counts, notRun: ms.filter(m => m.status === 'NOT RUN').map(m => m.id), failed: ms.filter(m => m.status === 'FAILED').map(m => m.id), blocked: ms.filter(m => m.status === 'BLOCKED').map(m => m.id), ua: await ctx.live.page.evaluate(() => navigator.userAgent) };
