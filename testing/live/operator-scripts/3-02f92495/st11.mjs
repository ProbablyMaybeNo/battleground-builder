const sp = bp().locator('section[aria-label="Spatial gameplay"]');
const n = await sp.count();
if (!n) return { spatial: 'absent', views: await bp().evaluate(a => [...a.querySelectorAll('nav[aria-label="Battle setup views"] button')].map(b => b.textContent.trim())) };
return { text: (await sp.evaluate(s => s.innerText)).slice(0, 2500), selects: await sp.evaluate(s => [...s.querySelectorAll('select')].map(e => e.getAttribute('aria-label') + '=' + (e.selectedOptions[0]?.textContent ?? ''))) };
