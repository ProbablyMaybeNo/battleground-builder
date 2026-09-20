const L = ctx.live;
if (!L) return { aborted: 'no session' };
if (L.active) return { aborted: 'mission still active: ' + L.active.id };
L.event('session-close', { reason: 'Round-2 retest of D3, D5, D8 and R1 on 2a7714a complete.' });
const dir = await ctx.close();
return { closed: dir };
