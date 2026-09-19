if (ctx.live?.active) return { aborted: 'mission active: ' + ctx.live.active.id };
const dir = ctx.live.directory;
const counts = ctx.live.data.batches.flatMap(b => b.missions).reduce((a, m) => { a[m.status] = (a[m.status] || 0) + 1; return a; }, {});
await ctx.close();
return { closed: true, dir, counts };
