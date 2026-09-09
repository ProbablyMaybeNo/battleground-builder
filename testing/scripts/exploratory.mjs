#!/usr/bin/env node
/**
 * Exploratory mission driver — headless, screenshots to testing/screenshots/exploratory/.
 *
 *   node testing/scripts/exploratory.mjs X7.2 X7.3 X7.4
 *
 * Headless so it never steals focus from whoever is using the machine.
 * Each run screenshots after every action; the shots are the visual record.
 */
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.QA_BASE_URL ?? 'http://127.0.0.1:5199';
const SHOTS = join(ROOT, 'screenshots', 'exploratory');
mkdirSync(SHOTS, { recursive: true });

const DRAFT = 'nexus.board.draft.v1';
const SAVED = 'nexus.board.saved.v1';

const shot = (page, name) => page.screenshot({ path: join(SHOTS, `${name}.png`), scale: 'css' });
const draft = page => page.evaluate(k => { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; }, DRAFT);

async function boardPoint(page, bx, by, depth = 36, nx = 3) {
  await page.waitForSelector('.ruler-label', { timeout: 15000 });
  return page.locator('.ruler-label').evaluateAll((nodes, { bx, by, depth, nx }) => {
    const at = i => { const r = nodes[i].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
    const a = at(0), b = at(1), c = at(nx);
    const v = (by - depth - 0.85) / (10 - depth - 0.85);
    const u = (bx - 10 + 10.85 * v) / 10;
    return { x: a.x + u * (b.x - a.x) + v * (c.x - a.x), y: a.y + u * (b.y - a.y) + v * (c.y - a.y) };
  }, { bx, by, depth, nx });
}

async function build(page, from, to) {
  await page.getByRole('button', { name: 'Build B', exact: true }).click();
  const a = await boardPoint(page, ...from);
  const b = await boardPoint(page, ...to);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(b.x, b.y, { steps: 12 });
  await page.mouse.up({ button: 'right' });
  await page.waitForTimeout(350);
}

const geom = board => (board?.structures ?? []).map(s => `${s.x},${s.y} ${s.parts[0].w}x${s.parts[0].d}`).sort();

const RUNS = {
  // Save in A, reload B — does B show A's board, or silently mix?
  'X7.2': async ctx => {
    const A = await ctx.newPage(); await A.goto(BASE); await A.waitForSelector('canvas');
    await A.evaluate(() => localStorage.clear()); await A.reload(); await A.waitForSelector('canvas'); await A.waitForSelector('.ruler-label');
    await build(A, [31.5, 5.5], [34.5, 8.5]);
    await A.getByRole('button', { name: 'Save board', exact: true }).click();
    await A.waitForTimeout(300);
    await shot(A, 'X7.2-a-saved');

    const B = await ctx.newPage(); await B.goto(BASE); await B.waitForSelector('canvas');
    await B.waitForTimeout(400);
    await shot(B, 'X7.2-b-loaded');

    const a = geom(await draft(A)), b = geom(await draft(B));
    await A.close(); await B.close();
    return { pass: JSON.stringify(a) === JSON.stringify(b),
      detail: `A=${a.length} structures, B=${b.length}; identical=${JSON.stringify(a) === JSON.stringify(b)}` };
  },

  // New board in A while B still editing — cross contamination?
  'X7.3': async ctx => {
    const A = await ctx.newPage(); await A.goto(BASE); await A.waitForSelector('canvas');
    await A.evaluate(() => localStorage.clear()); await A.reload(); await A.waitForSelector('canvas'); await A.waitForSelector('.ruler-label');
    await build(A, [31.5, 5.5], [34.5, 8.5]);

    const B = await ctx.newPage(); await B.goto(BASE); await B.waitForSelector('canvas');
    await B.waitForTimeout(400);
    const bBefore = geom(await draft(B));

    // A wipes the board entirely.
    await A.getByRole('button', { name: 'Toggle Board panel', exact: true }).click();
    await A.getByRole('button', { name: 'Create blank board', exact: true }).click();
    await A.waitForTimeout(350);
    await shot(A, 'X7.3-a-newboard');
    const afterNew = geom(await draft(A));

    // B, unaware, keeps editing.
    await build(B, [2.5, 2.5], [5.5, 5.5]);
    await shot(B, 'X7.3-b-edited-after-wipe');
    const afterB = geom(await draft(B));

    await A.close(); await B.close();
    // B resurrecting the wiped board is the failure: A's New Board is undone.
    const resurrected = afterB.length > 1;
    return { pass: !resurrected,
      detail: `A wiped to ${afterNew.length}; B then wrote ${afterB.length} structures (B had ${bBefore.length} in memory). Wiped board resurrected=${resurrected}` };
  },

  // Battle running in A, board edited in B — is the battle snapshot corrupted?
  'X7.4': async ctx => {
    const A = await ctx.newPage(); await A.goto(BASE); await A.waitForSelector('canvas');
    await A.evaluate(() => localStorage.clear()); await A.reload(); await A.waitForSelector('canvas'); await A.waitForSelector('.ruler-label');
    await A.getByRole('button', { name: 'Toggle Battle panel', exact: true }).click();
    await A.getByLabel('Demo turn structure', { exact: true }).selectOption('alternating-unit');
    await A.getByRole('button', { name: 'Run demo battle', exact: true }).click();
    await A.waitForTimeout(600);
    await A.getByRole('button', { name: 'Save', exact: true }).click();
    await A.waitForTimeout(300);
    const before = await A.evaluate(() => localStorage.getItem('nexus.battle.runtime.v1'));
    await shot(A, 'X7.4-a-battle');

    const B = await ctx.newPage(); await B.goto(BASE); await B.waitForSelector('canvas');
    await B.waitForTimeout(600);
    await shot(B, 'X7.4-b-loaded');
    const buildLocked = await B.getByRole('button', { name: 'Build B', exact: true }).isDisabled().catch(() => 'unknown');
    const rulers = await B.locator('.ruler-label').count();
    let bEdited = false;
    if (buildLocked === false && rulers >= 4) {
      try { await build(B, [2.5, 2.5], [5.5, 5.5]); bEdited = true; } catch { bEdited = false; }
    }
    await shot(B, 'X7.4-b-after');

    await A.bringToFront();
    await A.waitForTimeout(300);
    const after = await A.evaluate(() => localStorage.getItem('nexus.battle.runtime.v1'));
    await shot(A, 'X7.4-a-after');
    await A.close(); await B.close();
    return { pass: before === after,
      detail: `2nd tab: buildDisabled=${buildLocked}, rulers=${rulers}, edited=${bEdited}; battle runtime ${before === after ? 'unchanged' : 'CHANGED'}` };
  },
};

const wanted = process.argv.slice(2).filter(a => RUNS[a]);
if (!wanted.length) { console.error('usage: exploratory.mjs ' + Object.keys(RUNS).join(' ')); process.exit(2); }

const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const results = [];
for (const id of wanted) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  ctx.on('weberror', e => errors.push(String(e.error())));
  try {
    const r = await RUNS[id](ctx);
    results.push({ id, status: r.pass ? 'PASS' : 'FAIL', detail: r.detail, pageErrors: errors });
  } catch (err) {
    results.push({ id, status: 'BLOCKED', detail: String(err.message).split('\n')[0].slice(0, 160), pageErrors: errors });
  }
  await ctx.close();
}
await browser.close();

writeFileSync(join(ROOT, 'screenshots', 'exploratory', 'last-results.json'), JSON.stringify(results, null, 2));
for (const r of results) console.log(`${r.id}  ${r.status.padEnd(8)} ${r.detail}`);
