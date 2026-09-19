// Shared library helpers for B12 missions. Evaluated as a prefix of each operator script.
const L = ctx.live, P = ctx.live.page, h = ctx.h;
const lib = () => P.evaluate(async () => new Promise((resolve) => { const req = indexedDB.open('nexus.content.v1'); req.onsuccess = () => { const db = req.result; const g = db.transaction('content').objectStore('content').get('library'); g.onsuccess = () => { db.close(); resolve(g.result.document); }; }; }));
const dlg = () => P.locator('dialog.authoring-dialog[open]');
const dialogButton = (text) => dlg().locator('.button-pair').filter({ has: P.locator('button', { hasText: /^Close$/ }) }).locator('button', { hasText: new RegExp('^' + text + '$') });
const cat = (name) => P.locator('nav[aria-label="Library categories"] button').filter({ hasText: new RegExp('^' + name + '\\b') });
const openEdit = async (name) => { await L.click(P.locator(`button[aria-label="Edit ${name}"]`)); await P.waitForTimeout(900); };
const openDetails = async (re) => { const d = dlg().locator('details').filter({ has: P.locator('summary', { hasText: re }) }).first(); if (!(await d.evaluate(el => el.open))) { await L.click(d.locator('summary')); await P.waitForTimeout(300); } };
const setValue = async (loc, value) => { await L.click(loc); await loc.fill(String(value)); await P.keyboard.press('Tab'); await P.waitForTimeout(250); };
const save = async () => { await L.click(dialogButton('Save')); await P.waitForTimeout(1000); };
const close = async () => { await L.click(dialogButton('Close')); await P.waitForTimeout(700); };
const panelState = () => P.evaluate(() => ({
  dialog: (() => { const d = document.querySelector('dialog.authoring-dialog[open]'); return d ? { title: d.getAttribute('aria-label'), alert: d.querySelector('[role="alert"]')?.textContent ?? null, focused: document.activeElement === d.querySelector('[role="alert"]') } : null; })(),
  status: [...document.querySelectorAll('aside[id^="workspace-panel-"] p.hint[role="status"], aside[id^="workspace-panel-"] [role="status"]')].map(p => (p.textContent || '').trim()).filter(t => t && !/yet\. Use|No matches/.test(t)),
  panelAlert: [...document.querySelectorAll('aside[id^="workspace-panel-"] p.hazard-note[role="alert"]')].map(p => (p.textContent || '').trim()),
  rows: [...document.querySelectorAll('section.library-section:not([hidden]) .compact-library-row')].map(r => (r.querySelector('.compact-library-name')?.textContent ?? '') + ' | ' + (r.querySelector('.compact-library-summary')?.textContent ?? '')),
  preview: (() => { const s = document.querySelector('section.library-section:not([hidden]) section.library-preview'); return s ? [s.querySelector('h4')?.textContent ?? '', ...[...s.querySelectorAll('.property-line')].map(l => (l.querySelector('span')?.textContent ?? '').trim() + ': ' + (l.querySelector('b')?.textContent ?? '').trim())] : null; })(),
}));
return await P.evaluate(() => { const d = JSON.parse(localStorage.getItem('nexus.board.draft.v1')); const s = JSON.parse(localStorage.getItem('nexus.board.saved.v1') || 'null'); const ids = b => b.structures.map(x => x.id).sort().join(','); return { draft: d.name + ' s' + d.structures.length + ' m' + d.markers.length, saved: s ? s.name + ' s' + s.structures.length + ' m' + s.markers.length : null, sameIds: !!s && ids(d) === ids(s), woods02: d.structures.some(x => x.name === 'Woods 02'), backup: !!localStorage.getItem('nexus.battle.editor-backup.v1'), system: localStorage.getItem('nexus.manual-mechanics.v1') !== null }; });
