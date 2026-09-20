const L = ctx.live;
if (!L) return { aborted: 'no session' };
if (L.active) return { aborted: 'mission still active: ' + L.active.id };
L.event('session-close', { reason: 'Round-3 retest (D3, D4, D16, plus D10 and R1 guards) on 0895d33 complete.' });
return { closed: await ctx.close() };
