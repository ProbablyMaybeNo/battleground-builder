const o = {};
o.export = await cc().locator('button', { hasText: /^Export$/ }).count();
o.save = await cc().locator('button', { hasText: /^Save$/ }).count();
o.bfe = await cc().locator('summary', { hasText: /^Battle files and examples$/ }).count();
o.psr = await cc().locator('summary', { hasText: /^Portable saves and recovery$/ }).count();
for (const t of ['Save portable battle', 'Load portable battle', 'Recover previous portable save', 'Export portable battle', 'Export scenario template']) o[t] = await cc().locator('button', { hasText: new RegExp('^' + t + '$') }).count();
return o;
