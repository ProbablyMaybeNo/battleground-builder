const L = ctx.live; const m = L.data.batches.flatMap(b => b.missions).find(x => x.id === 'M19-05');
return { keys: Object.keys(m), checkKeys: m.checks ? Object.keys(m.checks[0] ?? {}) : null, assessKeys: m.assessments ? JSON.stringify(m.assessments).slice(0, 300) : null, c3: JSON.stringify(m.checks?.[2] ?? m.assessments?.[2] ?? null).slice(0, 200) };
