// Mechanics-lab helpers for B13 missions. Prefix after lib.mjs.
const idb = (store) => P.evaluate(async (store) => new Promise((resolve) => { const r = indexedDB.open('nexus.simulation.v1'); r.onsuccess = () => { const db = r.result; const q = db.transaction(store).objectStore(store).getAll(); q.onsuccess = () => { db.close(); resolve(q.result); }; }; }), store);
const mechanics = () => idb('mechanics');
const runs = () => idb('runs');
const mdlg = () => P.locator('dialog.authoring-dialog[open]');
const mview = (name) => mdlg().locator('nav[aria-label="Mechanic views"] button', { hasText: new RegExp('^' + name + '$') });
const mbtn = (text) => mdlg().locator('button', { hasText: new RegExp('^\\s*' + text + '\\s*$') });
const mechPanel = () => P.locator('section[aria-label="Mechanics library"]');
const mechState = () => P.evaluate(() => {
  const d = document.querySelector('dialog.authoring-dialog[open]');
  const lib = document.querySelector('section[aria-label="Mechanics library"]');
  const vis = (el) => !!el && !el.closest('[hidden]') && el.getClientRects().length > 0;
  const res = (root) => { const s = root?.querySelector('section[aria-label="Check result"]'); return s && vis(s) ? { head: s.querySelector('h3')?.textContent, label: s.querySelector('.section-label')?.textContent, lines: [...s.querySelectorAll(':scope > .property-line')].map(l => l.querySelector('span').textContent + ': ' + l.querySelector('b').textContent), hints: [...s.querySelectorAll('p.hint')].map(p => p.textContent.trim()) } : null; };
  return {
    dialog: d ? {
      title: d.getAttribute('aria-label'),
      views: [...d.querySelectorAll('nav[aria-label="Mechanic views"] button')].map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')),
      status: [...d.querySelectorAll('.authoring-actions [role="status"]')].map(p => p.textContent.trim()),
      alert: d.querySelector('[role="alert"]')?.textContent ?? null,
      alertFocused: !!d.querySelector('[role="alert"]') && document.activeElement === d.querySelector('[role="alert"]'),
      result: res(d),
      distribution: (() => { const s = d.querySelector('[aria-label="Dice distribution result"]'); return s ? { lines: [...s.querySelectorAll('.property-line')].map(l => l.querySelector('span').textContent + ': ' + l.querySelector('b').textContent), rows: s.querySelectorAll('tbody tr').length } : null; })(),
    } : null,
    library: lib && !lib.hidden ? {
      entries: [...lib.querySelectorAll('.mechanic-library-toggle')].map(b => b.querySelector('strong')?.textContent + ' | ' + b.querySelector('small')?.textContent),
      resume: [...lib.querySelectorAll('button')].some(b => b.textContent.trim() === 'Resume draft'),
      status: [...lib.querySelectorAll('[role="status"]')].map(p => p.textContent.trim()),
      alert: [...lib.querySelectorAll('[role="alert"]')].map(p => p.textContent.trim()),
      empty: lib.querySelector('.empty-state')?.textContent ?? null,
    } : null,
    panelResult: res(document.querySelector('aside[id^="workspace-panel-"]')),
  };
});
