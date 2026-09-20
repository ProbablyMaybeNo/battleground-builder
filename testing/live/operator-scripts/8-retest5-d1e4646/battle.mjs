// Live-battle helpers for B15+. Prefix after lib.mjs.
const bp = () => P.locator('aside[id^="workspace-panel-"]');
const cc = () => bp().locator('section[aria-label="Combat controls"]');
const cs = () => bp().locator('section[aria-label="Battle start"]');
const bstate = () => P.evaluate(() => {
  const a = document.querySelector('aside[id^="workspace-panel-"]'); const c = a?.querySelector('section[aria-label="Combat controls"]');
  const sel = (l) => { const e = c?.querySelector(`select[aria-label="${l}"]`); return e ? { value: e.value, label: e.selectedOptions[0]?.textContent, options: [...e.options].map(o => o.textContent) } : null; };
  const latest = c ? [...c.querySelectorAll('details')].find(d => /^Latest event/.test(d.querySelector('summary')?.textContent ?? '')) : null;
  return {
    brand: document.querySelector('header small')?.textContent ?? null, badge: (document.querySelector('.mode-badge')?.textContent ?? '').trim(),
    panel: a?.getAttribute('aria-label') ?? null,
    header: c?.querySelector('.section-label')?.textContent ?? null,
    liveStatus: c ? [...c.querySelectorAll('.live-status span')].map(s => s.textContent) : null,
    outcome: c?.querySelector('.battle-outcome')?.textContent ?? null,
    unitHint: c?.querySelector('select[aria-label="Active unit"]')?.closest('label')?.nextElementSibling?.textContent ?? null,
    active: sel('Active unit'), target: sel('Target'), weapon: sel('Weapon'),
    latest: latest ? { summary: latest.querySelector('summary').textContent, details: [...latest.querySelectorAll('p')].map(p => p.textContent) } : null,
    messages: c ? [...c.querySelectorAll(':scope > p[role="status"], :scope > p[role="alert"]')].map(p => p.textContent.trim()) : null,
    scores: c ? [...c.querySelectorAll('.live-status-details .property-line')].map(l => l.querySelector('span').textContent + ': ' + l.querySelector('b').textContent) : null,
    buttons: c ? Object.fromEntries([...c.querySelectorAll('button')].map(b => [b.textContent.replace(/\s+\d+(\.\d+)? AP$/, '').trim(), b.disabled ? 'disabled' : 'enabled'])) : null,
    resumeSection: (() => { const r = a?.querySelector('section[aria-label="Resume battle"]'); return r ? { label: r.querySelector('.section-label')?.textContent, hint: r.querySelector('p.hint')?.textContent, messages: [...r.querySelectorAll('[role="status"],[role="alert"]')].map(p => p.textContent.trim()) } : null; })(),
    status: document.querySelector('.status-notice')?.textContent ?? null,
    floating: !!document.querySelector('button.board-exit-floating'),
  };
});
const selectActive = async (re) => { const v = await cc().locator('select[aria-label="Active unit"] option').evaluateAll((o, src) => o.find(x => new RegExp(src).test(x.textContent))?.value ?? null, re); await cc().locator('select[aria-label="Active unit"]').selectOption(v); await P.waitForTimeout(300); return v; };
const selectTarget = async (re) => { const v = await cc().locator('select[aria-label="Target"] option').evaluateAll((o, src) => o.find(x => new RegExp(src).test(x.textContent))?.value ?? null, re); if (v) { await cc().locator('select[aria-label="Target"]').selectOption(v); await P.waitForTimeout(300); } return v; };
const cbtn = (t) => cc().locator('button', { hasText: new RegExp('^\\s*' + t + '(\\s+\\d+(\\.\\d+)? AP)?\\s*$') });
const actWait = async () => { for (let i = 0; i < 40; i++) { await P.waitForTimeout(250); const m = await P.evaluate(() => [...document.querySelectorAll('section[aria-label="Combat controls"] > p[role="status"]')].map(p => p.textContent).join(' ')); if (!/Resolving action/.test(m)) break; } await P.waitForTimeout(300); };
const boardHash = () => P.evaluate(() => { const d = localStorage.getItem('nexus.board.draft.v1') || ''; let h = 0; for (let i = 0; i < d.length; i++) h = (h * 31 + d.charCodeAt(i)) | 0; return h + ':' + d.length; });
const savedRuntime = () => P.evaluate(() => { const k = Object.keys(localStorage).find(x => /^nexus\.battle\.runtime/.test(x) || /^nexus\.combat/.test(x)); return k; });
