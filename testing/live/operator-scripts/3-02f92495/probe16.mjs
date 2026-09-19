const doc = await lib(); const t = doc.teams.find(x => x.name === 'Designer Red');
return { keys: Object.keys(t), team: JSON.stringify(t).slice(0, 600), brand: await P.evaluate(() => document.querySelector('header small')?.textContent) };
