const L = ctx.live; const a = L.active;
if (!a) return { active: null };
return { id: a.id, interactions: a.interactions.map(x => ({ n: x.number, action: x.action?.slice(0, 80), error: x.error ? String(x.error).slice(0, 200) : null, observed: x.observed ? x.observed.slice(0, 5000) : null })), errors: a.errors };
