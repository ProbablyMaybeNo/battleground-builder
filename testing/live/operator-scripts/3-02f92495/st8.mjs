const out = {};
out.coordEl = await P.evaluate(() => { const e = document.querySelector('.coordinates'); return e ? e.textContent : 'no .coordinates'; });
await P.mouse.move(800, 400, { steps: 3 }); await P.waitForTimeout(150);
out.at800 = await P.evaluate(() => document.querySelector('.coordinates')?.textContent ?? null);
out.brand = (await bstate()).brand; out.badge = await P.evaluate(() => document.querySelector('.mode-badge')?.textContent?.trim());
out.statusbar = await P.evaluate(() => document.querySelector('footer, .status-bar')?.textContent?.slice(0, 200) ?? null);
return out;
