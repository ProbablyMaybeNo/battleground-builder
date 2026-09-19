if (!L.active || L.active.id !== 'M22-05A') return { aborted: 'M22-05A not active' };
const out = {};
const tab = bp().locator('nav[aria-label="Battle setup views"] button', { hasText: /Rules & play/ });
await L.step('Open "Rules & play" with the setup at 8/8 but "2 to check"', 'The rules view shows Start battle', async () => { out.tab = await press(tab); });
const start = cs().locator('button', { hasText: /^Start battle$/ });
out.start = await h.probe(start);
out.startTitle = (await start.count()) ? await start.getAttribute('title') : null;
out.hints = await cs().evaluate(s => [...s.querySelectorAll('[role="alert"], [role="status"], p.hint')].map(p => p.textContent.trim()).filter(Boolean).slice(0, 8));
L.observe(`Rules view ${out.tab}. Start battle ${JSON.stringify(out.start)}, title ${JSON.stringify(out.startTitle)}; messages ${JSON.stringify(out.hints)}.`);
await L.step('Press "Start battle" (or record that it is disabled)', 'Start either begins the battle or refuses with the named units', async () => {
  out.press = await press(start); await P.waitForTimeout(1200);
  out.after = await P.evaluate(() => ({ brand: document.querySelector('header small')?.textContent, msgs: [...document.querySelectorAll('section[aria-label="Battle start"] [role="alert"], section[aria-label="Battle start"] [role="status"]')].map(p => p.textContent.trim()), status: document.querySelector('.status-notice')?.textContent }));
});
L.observe(`Start battle: ${out.press}; after ${JSON.stringify(out.after)}.`);
out.errors = L.active.errors;
return out;
