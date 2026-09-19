// Comparison probe (NOT part of the recorded acceptance run): does the resume-setup board switch also happen at 7abdfb7?
import { chromium } from 'file:///D:/AI-Workstation/Battleground-builder-retest-6c5c475/node_modules/playwright/index.mjs';
const URL = process.argv[2] || 'http://127.0.0.1:5232/';
const sig = (pg) => pg.evaluate(() => { const b = JSON.parse(localStorage.getItem('nexus.board.draft.v1') || 'null'); const k = localStorage.getItem('nexus.battle.editor-backup.v1'); const kb = k ? JSON.parse(k) : null; return { draft: b ? `${b.name} ${b.width}x${b.depth} s${b.structures.length}` : null, backup: kb ? `${kb.name} ${kb.width}x${kb.depth}` : null, brand: document.querySelector('header small')?.textContent ?? null }; });
const openSum = async (pg, text) => { const s = pg.locator('aside summary', { hasText: new RegExp('^' + text + '$') }); for (let i = 0; i < await s.count(); i++) { const n = s.nth(i); if (await n.isVisible()) { if (!(await n.evaluate(e => e.parentElement.open))) { await n.click(); await pg.waitForTimeout(300); } return true; } } return false; };
const clickVisible = async (pg, re) => { const b = pg.locator('button', { hasText: re }); for (let i = 0; i < await b.count(); i++) if (await b.nth(i).isVisible()) { await b.nth(i).click(); await pg.waitForTimeout(1200); return true; } return false; };
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const pg = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const out = {};
await pg.goto(URL, { waitUntil: 'load' }); await pg.waitForTimeout(2500);
out.start = await sig(pg);
await pg.locator('button[aria-label="Toggle Battle panel"]').click(); await pg.waitForTimeout(1000);
await openSum(pg, 'Demos and saved battles'); await openSum(pg, 'Portable saves and recovery'); await openSum(pg, 'Reference battles');
const box = pg.locator('label', { hasText: /^Configure both teams for automation$/ }).locator('input[type="checkbox"]');
if (await box.count() && await box.isChecked()) { await box.click(); await pg.waitForTimeout(200); }
await pg.locator('button', { hasText: /^Load Summed roll-over$/ }).click(); await pg.waitForTimeout(2000);
out.inBattle = await sig(pg);
out.left1 = (await clickVisible(pg, /^Back to board editor$/)) ? await sig(pg) : 'no leave button';
await pg.locator('button[aria-label="Toggle Battle panel"]').click().catch(() => {}); await pg.waitForTimeout(800);
const resumed = await clickVisible(pg, /^Resume current setup$/);
out.resumed = resumed ? await sig(pg) : 'no resume button';
out.left2 = (await clickVisible(pg, /^Back to board editor$/)) ? await sig(pg) : 'no leave button';
console.log(JSON.stringify({ url: URL, ...out }, null, 1));
await browser.close();
