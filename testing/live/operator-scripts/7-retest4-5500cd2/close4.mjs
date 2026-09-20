const L = ctx.live;
if (!L) return { aborted: 'no session' };
if (L.active) return { aborted: 'mission still active: ' + L.active.id };
L.event('session-close', { reason: 'Round-4 retest (R2, with D16, D10 and R1 guards) on 5500cd2 complete.' });
return { closed: await ctx.close() };
