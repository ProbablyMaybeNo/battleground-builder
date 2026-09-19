const L = ctx.live;
if (!L) return { aborted: 'no session' };
if (L.active) return { aborted: 'mission still active: ' + L.active.id };
L.event('session-close', { reason: 'D1–D15 retest complete on 6c5c475; all 20 missions recorded.' });
const dir = await ctx.close();
return { closed: dir };
