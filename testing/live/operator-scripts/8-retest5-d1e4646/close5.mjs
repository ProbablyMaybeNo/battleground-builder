const L = ctx.live;
if (!L) return { aborted: 'no session' };
if (L.active) return { aborted: 'mission still active: ' + L.active.id };
L.event('session-close', { reason: 'Round-5 retest (D16, with R2, D10 and R1 guards) on d1e4646 complete. 4 missions, all PASSED.' });
return { closed: await ctx.close() };
