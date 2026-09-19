const o = {};
for (const l of ['cyan control', 'amber control', 'Automation speed', 'Automation step limit', 'Automation round limit']) o[l] = await P.locator(`[aria-label="${l}"]`).count();
o.teams = await P.locator('section[aria-label="Automated players"] fieldset.automation-team').count();
o.behaviourSummaries = await P.locator('section[aria-label="Automated players"] summary', { hasText: /^Behaviour settings$/ }).count();
o.buttons = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Automated players"] button')].map(b => b.textContent.trim() + ':' + (b.disabled ? 'disabled' : 'enabled')));
o.speedOptions = await P.locator('[aria-label="Automation speed"]').evaluate(e => [...e.options].map(o => o.value + '=' + o.textContent));
o.limits = await P.evaluate(() => ({ step: document.querySelector('[aria-label="Automation step limit"]')?.value, round: document.querySelector('[aria-label="Automation round limit"]')?.value }));
return o;
