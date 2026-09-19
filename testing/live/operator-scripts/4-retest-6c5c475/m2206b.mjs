if (!L.active || L.active.id !== 'M22-06') return { aborted: 'M22-06 not active' };
const out = {};
const rs = cs().locator('section[aria-label="Reaction settings"]');
await L.step('Recorded setup: press "Configure reactions"', 'The reaction settings dialog opens', async () => { await L.click(rs.locator('button', { hasText: /^Configure reactions$/ })); await P.waitForTimeout(500); });
out.dialog = await dlg().evaluate(d => ({ title: d.getAttribute('aria-label'), switches: [...d.querySelectorAll('button[role="switch"]')].map(b => b.textContent.trim() + '=' + b.getAttribute('aria-checked')), inputs: [...d.querySelectorAll('input,select')].map(e => (e.getAttribute('aria-label') || '') + '=' + e.value), buttons: [...d.querySelectorAll('button:not([role="switch"])')].map(b => b.textContent.trim()) })).catch(e => 'no dialog: ' + e);
L.observe(`Reaction dialog: ${JSON.stringify(out.dialog)}.`);
return out;
