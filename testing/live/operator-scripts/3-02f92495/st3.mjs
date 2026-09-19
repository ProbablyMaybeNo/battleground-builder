const m = L.active; const last = m.interactions.at(-1);
return { active: m.id, n: m.interactions.length, lastObserved: last.observed, lastErr: last.error ?? null, brand: await P.evaluate(() => document.querySelector('header small')?.textContent) };
