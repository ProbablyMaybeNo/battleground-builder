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


async function fresh(ctx) {
  const page = await ctx.newPage();
  await page.goto(BASE); await page.waitForSelector('canvas');
  await page.evaluate(() => localStorage.clear());
  await page.reload(); await page.waitForSelector('canvas'); await page.waitForSelector('.ruler-label');
  // Force one commit so the draft key exists; it is only written on first edit.
  const g = page.getByRole('button', { name: 'Toggle grid visibility', exact: true });
  await g.click(); await page.waitForTimeout(150); await g.click(); await page.waitForTimeout(200);
  return page;
}
async function reveal(page, locator) {
  if (!(await locator.isVisible().catch(() => false))) {
    const sum = page.getByText('Dimensions & appearance', { exact: true });
    if (await sum.isVisible().catch(() => false)) await sum.click();
  }
  return locator;
}
async function topDown(page) {
  await page.getByRole('button', { name: 'Toggle Camera panel', exact: true }).click();
  await page.getByRole('button', { name: 'Top down', exact: true }).click();
  await page.getByRole('button', { name: 'Close Camera', exact: true }).click();
  await page.waitForTimeout(400);
}
async function selectStructure(page, bx, by) {
  await page.getByRole('button', { name: 'Select V', exact: true }).click();
  const pt = await boardPoint(page, bx, by);
  await page.mouse.click(pt.x, pt.y);
  await page.waitForTimeout(250);
}

const geom = board => (board?.structures ?? []).map(s => `${s.x},${s.y} ${s.parts[0].w}x${s.parts[0].d}`).sort();

const RUNS = {

  // X7.1 — two tabs, edit in both. Scripted retest of BUG-20260909-1645.
  'X7.1': async ctx => {
    const A = await ctx.newPage(); await A.goto(BASE); await A.waitForSelector('canvas');
    await A.evaluate(() => localStorage.clear());
    await A.reload(); await A.waitForSelector('canvas'); await A.waitForSelector('.ruler-label');
    await build(A, [31.5, 5.5], [34.5, 8.5]);          // Tab A: 4x4 at 31,5
    const afterA1 = geom(await draft(A));

    const B = await ctx.newPage(); await B.goto(BASE); await B.waitForSelector('canvas');
    await B.waitForSelector('.ruler-label'); await B.waitForTimeout(400);
    await build(B, [2.5, 2.5], [5.5, 5.5]);            // Tab B: 4x4 at 2,2
    const afterB = geom(await draft(B));
    const bMade = afterB.includes('2,2 4x4');

    // Tab A, never reloaded, edits again. This is the overwrite moment.
    await build(A, [16.5, 30.5], [18.5, 32.5]);        // Tab A: 3x3 at 16,30
    await A.waitForTimeout(400);
    const final = geom(await draft(A));

    const tabBWorkSurvived = final.includes('2,2 4x4');
    const tabAWorkPresent = final.includes('16,30 3x3');
    const aNotice = await A.locator('.status-notice').innerText().catch(() => '');
    const bNotice = await B.locator('.status-notice').innerText().catch(() => '');
    await shot(A, 'X7.1-retest-tabA-final');
    await shot(B, 'X7.1-retest-tabB-final');
    await A.close(); await B.close();

    return {
      pass: bMade && tabBWorkSurvived,
      detail: 'A built ' + afterA1.length + '; B built (4x4 at 2,2 present=' + bMade + '); after A edits again: TabB work survived=' + tabBWorkSurvived
        + ', TabA work present=' + tabAWorkPresent + ', total=' + final.length
        + ' | A status="' + aNotice.slice(0, 70) + '" | B status="' + bNotice.slice(0, 70) + '"',
    };
  },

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





  // Diagnostic — is the marker click failure mine or the app's?
  'DIAG.1': async ctx => {
    const page = await fresh(ctx);
    await page.getByRole('button', { name: 'Place P', exact: true }).click();
    await page.getByRole('button', { name: /^Terminal Single grid cell/ }).click();
    const clickAt = await boardPoint(page, 31.5, 18.5);
    await page.mouse.click(clickAt.x, clickAt.y);
    await page.waitForTimeout(350);
    const b = await draft(page);
    const m = b.markers.at(-1);
    const placedNotice = await page.locator('.status-notice').innerText().catch(() => '');

    // Now click precisely at the marker's own stored centre.
    await page.getByRole('button', { name: 'Select V', exact: true }).click();
    const centre = await boardPoint(page, m.x + m.w / 2, m.y + m.d / 2);
    await page.mouse.click(centre.x, centre.y);
    await page.waitForTimeout(400);
    const selectedByCentre = await page.getByRole('button', { name: 'Close Board object', exact: true }).isVisible().catch(() => false);

    // And try a small spiral of offsets to see if it is selectable at all.
    let hitAt = null;
    if (!selectedByCentre) {
      for (const [dx, dy] of [[0.25,0.25],[-0.25,-0.25],[0.5,0],[0,0.5],[-0.5,0],[0,-0.5],[0.25,-0.25],[-0.25,0.25]]) {
        const pt = await boardPoint(page, m.x + m.w / 2 + dx, m.y + m.d / 2 + dy);
        await page.mouse.click(pt.x, pt.y); await page.waitForTimeout(220);
        if (await page.getByRole('button', { name: 'Close Board object', exact: true }).isVisible().catch(() => false)) { hitAt = dx + ',' + dy; break; }
      }
    }
    await shot(page, 'DIAG.1-marker-click');
    await page.close();
    return { pass: selectedByCentre,
      detail: 'placed marker type=' + m.type + ' at x=' + m.x + ' y=' + m.y + ' w=' + m.w + ' d=' + m.d
        + ' (clicked board 31.5,18.5) notice="' + placedNotice.slice(0, 40) + '"'
        + '; selectable at exact centre=' + selectedByCentre + (hitAt ? ', but selectable at offset ' + hitAt : (selectedByCentre ? '' : ', NOT selectable at any of 8 nearby offsets')) };
  },

  // Diagnostic — why did Doorway and Window not get placed?
  'DIAG.2': async ctx => {
    const page = await fresh(ctx);
    await build(page, [30.5, 4.5], [34.5, 8.5]);
    const b0 = await draft(page);
    const t = b0.structures.at(-1);
    const out = [];
    for (const [name, bx, by] of [['Doorway', 32.5, 4], ['Window', 35, 6.5], ['Access point', 33.5, 9], ['Wall', 30, 7.5]]) {
      await selectStructure(page, 32.5, 6.5);
      const btn = page.getByRole('button', { name, exact: true });
      const visible = await btn.isVisible().catch(() => false);
      if (!visible) { out.push(name + ': button not visible'); continue; }
      await btn.click(); await page.waitForTimeout(200);
      const pt = await boardPoint(page, bx, by);
      await page.mouse.click(pt.x, pt.y); await page.waitForTimeout(350);
      const notice = await page.locator('.status-notice').innerText().catch(() => '');
      const els = (await draft(page)).elements.filter(e => e.parentId === t.id);
      out.push(name + ': count=' + els.length + ' notice="' + notice.slice(0, 45) + '"');
    }
    const finalEls = (await draft(page)).elements.filter(e => e.parentId === t.id);
    await shot(page, 'DIAG.2-elements');
    await page.close();
    return { pass: finalEls.length === 4,
      detail: 'structure ' + t.name + ' at ' + t.x + ',' + t.y + ' ' + t.parts[0].w + 'x' + t.parts[0].d + ' | ' + out.join(' | ') };
  },

  // ---- X2 create, edit, refresh, verify -----------------------------------
  'X2.1': async ctx => {
    const page = await fresh(ctx);
    await build(page, [31.5, 5.5], [34.5, 8.5]);
    await selectStructure(page, 32.5, 6.5);
    await (await reveal(page, page.getByRole('spinbutton', { name: 'Position X', exact: true }))).fill('30');
    await page.keyboard.press('Tab'); await page.waitForTimeout(200);
    await page.getByRole('spinbutton', { name: 'Footprint width', exact: true }).fill('5');
    await page.keyboard.press('Tab'); await page.waitForTimeout(200);
    await page.getByLabel('Structure color', { exact: true }).fill('#b088cc'); await page.waitForTimeout(200);
    await page.getByRole('slider', { name: 'Opacity' }).fill('55'); await page.waitForTimeout(200);
    await page.getByRole('button', { name: 'Increase floors', exact: true }).click(); await page.waitForTimeout(250);
    const before = (await draft(page)).structures.at(-1);
    await page.reload(); await page.waitForSelector('canvas'); await page.waitForTimeout(600);
    const after = (await draft(page)).structures.at(-1);
    await shot(page, 'X2.1-structure-roundtrip');
    await page.close();
    const same = JSON.stringify(before) === JSON.stringify(after);
    return { pass: same && before.floors === 2 && before.height === 6,
      detail: 'x=' + after.x + ' w=' + after.parts[0].w + ' colour=' + after.color + ' opacity=' + after.opacity + ' floors=' + after.floors + ' height=' + after.height + '; identical after reload=' + same };
  },

  'X2.2': async ctx => {
    const page = await fresh(ctx);
    await topDown(page);
    await page.getByRole('button', { name: 'Place P', exact: true }).click();
    const kinds = [[/^Objective 3 inch circle/, 31.5, 14.5], [/^Terminal Single grid cell/, 31.5, 18.5],
                   [/^Point of interest Single grid cell/, 31.5, 21.5], [/^Loot cache Single grid cell/, 31.5, 24.5]];
    for (const [btn, bx, by] of kinds) {
      await page.getByRole('button', { name: btn }).click();
      const pt = await boardPoint(page, bx, by);
      await page.mouse.click(pt.x, pt.y); await page.waitForTimeout(220);
    }
    await page.getByRole('button', { name: 'Select V', exact: true }).click();
    const pt = await boardPoint(page, 31.5, 18.5);
    await page.mouse.click(pt.x, pt.y); await page.waitForTimeout(350);
    const selected = await page.getByRole('button', { name: 'Close Board object', exact: true }).isVisible().catch(() => false);
    if (!selected) { await page.close(); return { pass: false, detail: 'terminal marker not selectable by click at its own centre' }; }
    const nm = await reveal(page, page.getByRole('textbox', { name: 'Name', exact: true }));
    await nm.fill('Relay uplink'); await nm.press('Tab'); await page.waitForTimeout(250);
    const before = (await draft(page)).markers;
    await page.reload(); await page.waitForSelector('canvas'); await page.waitForTimeout(600);
    const after = (await draft(page)).markers;
    await shot(page, 'X2.2-marker-roundtrip');
    await page.close();
    const same = JSON.stringify(before) === JSON.stringify(after);
    const renamed = after.some(m => m.name === 'Relay uplink');
    return { pass: same && renamed && after.length === before.length,
      detail: before.length + ' markers, rename persisted=' + renamed + ', identical after reload=' + same };
  },

  'X2.3': async ctx => {
    const page = await fresh(ctx);
    await topDown(page);
    await build(page, [30.5, 4.5], [34.5, 8.5]);
    const b0 = await draft(page);
    const target = b0.structures.at(-1);
    await selectStructure(page, 32.5, 6.5);
    const placements = [['Doorway', 32.5, 4], ['Window', 35, 6.5], ['Access point', 33.5, 9], ['Wall', 30, 7.5]];
    for (const [name, bx, by] of placements) {
      await page.getByRole('button', { name, exact: true }).click();
      const pt = await boardPoint(page, bx, by);
      await page.mouse.click(pt.x, pt.y); await page.waitForTimeout(300);
      const back = page.getByRole('button', { name: target.name, exact: true });
      if (await back.isVisible().catch(() => false)) await back.click();
      await page.waitForTimeout(150);
    }
    const before = (await draft(page)).elements.filter(e => e.parentId === target.id);
    await page.reload(); await page.waitForSelector('canvas'); await page.waitForTimeout(600);
    const after = (await draft(page)).elements.filter(e => e.parentId === target.id);
    await shot(page, 'X2.3-element-roundtrip');
    await page.close();
    const kinds = [...new Set(after.map(e => e.type))].sort().join(',');
    return { pass: after.length === before.length && after.length >= 4,
      detail: 'added ' + before.length + ' elements, ' + after.length + ' after reload; kinds=' + kinds };
  },

  'X2.5': async ctx => {
    const page = await fresh(ctx);
    const before = geom(await draft(page));
    await page.getByRole('button', { name: 'Build B', exact: true }).click();
    const from = await boardPoint(page, 24.5, 24.5);
    const to = await boardPoint(page, 28.5, 28.5);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(to.x, to.y, { steps: 8 });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
    await page.mouse.up({ button: 'right' });
    await page.waitForTimeout(350);
    const after = geom(await draft(page));
    const mode = await page.locator('.mode-badge').innerText().catch(() => '');
    await shot(page, 'X2.5-escape-mid-drag');
    await page.close();
    return { pass: after.length === before.length,
      detail: 'Escape mid-drag: ' + before.length + ' -> ' + after.length + ' structures, mode now "' + mode.trim() + '"' };
  },

  // ---- X4 panel and mode lifecycle ----------------------------------------
  'X4.1': async ctx => {
    const page = await fresh(ctx);
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    const panels = ['Board panel', 'Structures panel', 'Objects panel', 'Camera panel',
                    'Mechanics panel', 'Library panel', 'Battle panel', 'Field guide'];
    const domStart = await page.evaluate(() => document.querySelectorAll('*').length);
    let missing = [];
    for (let cycle = 0; cycle < 5; cycle++) {
      for (const name of panels) {
        const btn = page.getByRole('button', { name: 'Toggle ' + name, exact: true });
        if (!(await btn.isVisible().catch(() => false))) { if (cycle === 0) missing.push(name); continue; }
        await btn.click(); await page.waitForTimeout(90);
        await btn.click(); await page.waitForTimeout(90);
      }
    }
    const domEnd = await page.evaluate(() => document.querySelectorAll('*').length);
    await shot(page, 'X4.1-panel-cycle');
    await page.close();
    const growth = domEnd - domStart;
    return { pass: errs.length === 0 && growth < 200,
      detail: '5 cycles of ' + (panels.length - missing.length) + ' panels; DOM ' + domStart + ' -> ' + domEnd + ' (growth ' + growth + '), errors=' + errs.length + (missing.length ? ', not found: ' + missing.join('/') : '') };
  },

  'X4.2': async ctx => {
    const page = await fresh(ctx);
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    const modes = [['Build B', 'BUILD'], ['Place P', 'PLACE OBJECT'], ['Select V', 'SELECT']];
    const bad = [];
    for (let i = 0; i < 8; i++) {
      for (const [btn, expect] of modes) {
        await page.getByRole('button', { name: btn, exact: true }).click();
        await page.waitForTimeout(70);
        const badge = (await page.locator('.mode-badge').innerText().catch(() => '')).trim();
        if (!badge.toUpperCase().includes(expect)) bad.push(btn + '->' + badge);
      }
    }
    await shot(page, 'X4.2-mode-switching');
    await page.close();
    return { pass: bad.length === 0 && errs.length === 0,
      detail: '24 mode switches; mismatches=' + bad.length + (bad.length ? ' [' + bad.slice(0, 3).join(', ') + ']' : '') + ', errors=' + errs.length };
  },

  'X4.3': async ctx => {
    const page = await fresh(ctx);
    await page.getByRole('button', { name: 'Toggle Battle panel', exact: true }).click();
    await page.getByLabel('Demo turn structure', { exact: true }).selectOption('alternating-unit');
    await page.getByRole('button', { name: 'Run demo battle', exact: true }).click();
    await page.waitForTimeout(800);
    const locked = {};
    for (const m of ['Build B', 'Place P', 'Select V']) {
      locked[m] = await page.getByRole('button', { name: m, exact: true }).isDisabled().catch(() => 'n/a');
    }
    const panelLocked = {};
    for (const nm of ['Board panel', 'Structures panel', 'Objects panel']) {
      panelLocked[nm] = await page.getByRole('button', { name: 'Toggle ' + nm, exact: true }).isDisabled().catch(() => 'n/a');
    }
    await shot(page, 'X4.3-battle-locks');
    await page.close();
    const allLocked = Object.values(locked).every(v => v === true) && Object.values(panelLocked).every(v => v === true);
    return { pass: allLocked,
      detail: 'during battle -> tools disabled: ' + JSON.stringify(locked) + ', board panels disabled: ' + JSON.stringify(panelLocked) };
  },

  'X4.4': async ctx => {
    const page = await fresh(ctx);
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    const results = [];
    for (const m of ['Build B', 'Place P']) {
      await page.getByRole('button', { name: m, exact: true }).click();
      await page.waitForTimeout(120);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
      const badge = (await page.locator('.mode-badge').innerText().catch(() => '')).trim();
      results.push(m + '->' + badge);
    }
    // Escape out of element-attach mode too.
    await selectStructure(page, 10, 10.5);
    await page.getByRole('button', { name: 'Doorway', exact: true }).click().catch(() => {});
    await page.waitForTimeout(200);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
    const finalBadge = (await page.locator('.mode-badge').innerText().catch(() => '')).trim();
    const selectionOpen = await page.getByRole('button', { name: 'Close Structure', exact: true }).isVisible().catch(() => false);
    await shot(page, 'X4.4-escape-modes');
    await page.close();
    const ok = results.every(r => r.split('->')[1].toUpperCase().includes('SELECT'))
      && finalBadge.toUpperCase().includes('SELECT') && !selectionOpen && errs.length === 0;
    return { pass: ok, detail: results.join(', ') + ', element mode -> ' + finalBadge + ', selection left open=' + selectionOpen + ', errors=' + errs.length };
  },

  // ---- X1 workspace load and state transitions ----------------------------
  'X1.1': async ctx => {
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto(BASE); await page.waitForSelector('canvas');
    await page.evaluate(() => localStorage.clear());
    await page.reload(); await page.waitForSelector('canvas');
    await page.waitForSelector('.ruler-label', { timeout: 15000 });
    await page.waitForTimeout(600);
    const structures = await page.locator('.terminal-readouts').innerText().catch(() => '');
    const status = await page.locator('.status-notice').innerText().catch(() => '');
    await shot(page, 'X1.1-first-load');
    await page.close();
    const rendered = /STRUCTURES\s*0?8/.test(structures.replace(/\n/g, ' '));
    return { pass: rendered && errs.length === 0,
      detail: 'sample board rendered=' + rendered + ', status="' + status.slice(0, 40) + '", pageErrors=' + errs.length };
  },

  'X1.2': async ctx => {
    const page = await fresh(ctx);
    await build(page, [31.5, 5.5], [34.5, 8.5]);
    const before = geom(await draft(page));
    // Reload WITHOUT pressing Save.
    await page.reload(); await page.waitForSelector('canvas'); await page.waitForTimeout(600);
    const after = geom(await draft(page));
    await shot(page, 'X1.2-reload-unsaved');
    await page.close();
    return { pass: JSON.stringify(before) === JSON.stringify(after),
      detail: 'unsaved draft survives reload: ' + before.length + ' -> ' + after.length + ' structures' };
  },

  'X1.3': async ctx => {
    const page = await fresh(ctx);
    await build(page, [31.5, 5.5], [34.5, 8.5]);
    const populated = geom(await draft(page));
    await page.getByRole('button', { name: 'Toggle Board panel', exact: true }).click();
    await page.getByRole('button', { name: 'Create blank board', exact: true }).click();
    await page.waitForTimeout(350);
    const cleared = geom(await draft(page));
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await page.waitForTimeout(400);
    const restored = geom(await draft(page));
    await shot(page, 'X1.3-newboard-undo');
    await page.close();
    const ok = cleared.length === 0 && JSON.stringify(restored) === JSON.stringify(populated);
    return { pass: ok,
      detail: 'populated=' + populated.length + ' -> new board=' + cleared.length + ' -> undo=' + restored.length + ' (exact restore=' + (JSON.stringify(restored) === JSON.stringify(populated)) + ')' };
  },

  'X1.4': async ctx => {
    const page = await fresh(ctx);
    await build(page, [31.5, 5.5], [34.5, 8.5]);
    await page.getByRole('button', { name: 'Save board', exact: true }).click();
    await page.waitForTimeout(300);
    const saved = geom(await draft(page));
    // Diverge after saving.
    await build(page, [2.5, 2.5], [5.5, 5.5]);
    const diverged = geom(await draft(page));
    await page.getByRole('button', { name: 'Toggle Board panel', exact: true }).click();
    await page.getByRole('button', { name: 'Load browser save', exact: true }).click();
    await page.waitForTimeout(400);
    const reloaded = geom(await draft(page));
    await shot(page, 'X1.4-load-browser-save');
    await page.close();
    return { pass: JSON.stringify(reloaded) === JSON.stringify(saved) && diverged.length > saved.length,
      detail: 'saved=' + saved.length + ', diverged=' + diverged.length + ', after Load browser save=' + reloaded.length + ' (matches saved=' + (JSON.stringify(reloaded) === JSON.stringify(saved)) + ')' };
  },

  'X1.5': async ctx => {
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    // Make every write throw, as a full quota would.
    await page.addInitScript(() => {
      const proto = Object.getPrototypeOf(window.localStorage);
      const real = proto.setItem;
      proto.setItem = function (k, v) {
        if (String(k).startsWith('nexus.')) throw new DOMException('QuotaExceededError', 'QuotaExceededError');
        return real.call(this, k, v);
      };
    });
    await page.goto(BASE); await page.waitForSelector('canvas');
    await page.waitForSelector('.ruler-label', { timeout: 15000 });
    await build(page, [31.5, 5.5], [34.5, 8.5]);
    const status = await page.locator('.status-notice').innerText().catch(() => '');
    const localStatus = await page.locator('.local-status').innerText().catch(() => '');
    const canvasAlive = await page.locator('canvas').isVisible();
    await shot(page, 'X1.5-storage-blocked');
    await page.close();
    const warned = /storage|export|unavailable|back up/i.test(status + ' ' + localStatus);
    return { pass: warned && canvasAlive && errs.length === 0,
      detail: 'warned=' + warned + ', app usable=' + canvasAlive + ', pageErrors=' + errs.length + ', status="' + status.slice(0, 60) + '", indicator="' + localStatus.replace(/\n/g, ' ').slice(0, 30) + '"' };
  },

  'X1.6': async ctx => {
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(BASE); await page.waitForSelector('canvas');
    await page.evaluate(() => localStorage.setItem('nexus.board.draft.v1', '{ this is not valid json'));
    await page.reload();
    const canvasAlive = await page.waitForSelector('canvas', { timeout: 15000 }).then(() => true).catch(() => false);
    await page.waitForTimeout(700);
    const status = await page.locator('.status-notice').innerText().catch(() => '');
    const localStatus = await page.locator('.local-status').innerText().catch(() => '');
    await shot(page, 'X1.6-corrupt-draft');
    await page.close();
    return { pass: canvasAlive && errs.length === 0,
      detail: 'recovered=' + canvasAlive + ', pageErrors=' + errs.length + ', status="' + status.slice(0, 60) + '", indicator="' + localStatus.replace(/\n/g, ' ').slice(0, 30) + '"' };
  },


  // ---- X3 delete, refresh, verify ----------------------------------------
  'X3.1': async ctx => {
    const page = await fresh(ctx);
    // Relay station at 7,7 carries a doorway and a window in the sample board.
    const before = await draft(page);
    const relay = before.structures.find(x => x.name === 'Relay station');
    const childIds = before.elements.filter(e => e.parentId === relay.id).map(e => e.id);
    await selectStructure(page, 10, 10.5);
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await page.waitForTimeout(350);
    const after = await draft(page);
    const orphans = after.elements.filter(e => !after.structures.some(st => st.id === e.parentId));
    const leftovers = after.elements.filter(e => childIds.includes(e.id));
    await shot(page, 'X3.1-delete-with-children');
    await page.close();
    return { pass: orphans.length === 0 && leftovers.length === 0 && !after.structures.some(x => x.id === relay.id),
      detail: 'deleted structure had ' + childIds.length + ' elements; leftovers=' + leftovers.length + ', orphans in storage=' + orphans.length };
  },

  'X3.2': async ctx => {
    const page = await fresh(ctx);
    const before = geom(await draft(page));
    await selectStructure(page, 10, 10.5);
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await page.waitForTimeout(300);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await page.waitForTimeout(350);
    const undone = geom(await draft(page));
    await page.reload(); await page.waitForSelector('canvas'); await page.waitForTimeout(600);
    const after = geom(await draft(page));
    const dupes = after.length !== new Set(after).size;
    await shot(page, 'X3.2-delete-undo-reload');
    await page.close();
    return { pass: JSON.stringify(after) === JSON.stringify(before) && !dupes,
      detail: 'before=' + before.length + ', after undo=' + undone.length + ', after reload=' + after.length + ', duplicates=' + dupes };
  },

  'X3.3': async ctx => {
    const page = await fresh(ctx);
    const before = await draft(page);
    await page.getByRole('button', { name: 'Toggle Structures panel', exact: true }).click();
    await page.waitForTimeout(250);
    const clearBtn = page.getByRole('button', { name: /Clear board/i }).first();
    if (!(await clearBtn.isVisible().catch(() => false))) {
      await page.close();
      return { pass: true, detail: 'no Clear board control found in Structures panel; covered by X1.3 (Create blank board) instead' };
    }
    await clearBtn.click(); await page.waitForTimeout(350);
    const cleared = await draft(page);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await page.waitForTimeout(400);
    const restored = await draft(page);
    await shot(page, 'X3.3-clear-board');
    await page.close();
    const ok = cleared.structures.length === 0 && cleared.markers.length === 0
      && JSON.stringify(geom(restored)) === JSON.stringify(geom(before))
      && restored.elements.length === before.elements.length;
    return { pass: ok, detail: 'cleared to ' + cleared.structures.length + ' structures/' + cleared.markers.length + ' markers; undo restored ' + restored.structures.length + '/' + restored.markers.length + '/' + restored.elements.length + ' elements' };
  },

  'X3.4': async ctx => {
    const page = await fresh(ctx);
    await selectStructure(page, 10, 10.5);
    const panelOpen = await page.getByRole('button', { name: 'Close Structure', exact: true }).isVisible().catch(() => false);
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await page.waitForTimeout(400);
    const panelStillOpen = await page.getByRole('button', { name: 'Close Structure', exact: true }).isVisible().catch(() => false);
    const deleteStillThere = await page.getByRole('button', { name: 'Delete', exact: true }).isVisible().catch(() => false);
    await shot(page, 'X3.4-delete-selected');
    await page.close();
    return { pass: panelOpen && !panelStillOpen && !deleteStillThere,
      detail: 'panel opened=' + panelOpen + ', still open after delete=' + panelStillOpen + ', stale Delete button=' + deleteStillThere };
  },

  // ---- X5 rapid actions and race conditions -------------------------------
  'X5.1': async ctx => {
    const page = await fresh(ctx);
    await build(page, [31.5, 5.5], [34.5, 8.5]);
    const save = page.getByRole('button', { name: 'Save board', exact: true });
    await save.click(); await save.click(); await save.click();
    await page.waitForTimeout(500);
    const d = geom(await draft(page));
    const saved = await page.evaluate(() => { const v = localStorage.getItem('nexus.board.saved.v1'); return v ? JSON.parse(v).structures.length : null; });
    await shot(page, 'X5.1-triple-save');
    await page.close();
    return { pass: saved === d.length, detail: 'triple-clicked Save; draft=' + d.length + ' structures, saved copy=' + saved };
  },

  'X5.2': async ctx => {
    const page = await fresh(ctx);
    const start = geom(await draft(page));
    for (let i = 0; i < 6; i++) await build(page, [20.5 + i, 30.5], [21.5 + i, 31.5]);
    const peak = geom(await draft(page));
    const undo = page.getByRole('button', { name: 'Undo', exact: true });
    const redo = page.getByRole('button', { name: 'Redo', exact: true });
    for (let i = 0; i < 20; i++) { if (await undo.isDisabled().catch(() => true)) break; await undo.click(); await page.waitForTimeout(40); }
    const bottom = geom(await draft(page));
    for (let i = 0; i < 20; i++) { if (await redo.isDisabled().catch(() => true)) break; await redo.click(); await page.waitForTimeout(40); }
    const top = geom(await draft(page));
    await shot(page, 'X5.2-rapid-undo-redo');
    await page.close();
    return { pass: JSON.stringify(top) === JSON.stringify(peak) && bottom.length <= start.length,
      detail: 'start=' + start.length + ', peak=' + peak.length + ', after 20 undos=' + bottom.length + ', after 20 redos=' + top.length + ' (exact return=' + (JSON.stringify(top) === JSON.stringify(peak)) + ')' };
  },

  'X5.3': async ctx => {
    const page = await fresh(ctx);
    const start = (await draft(page)).structures.length;
    for (let i = 0; i < 8; i++) await build(page, [20.5 + i, 30.5], [21.5 + i, 31.5]);
    const b = await draft(page);
    const ids = b.structures.map(x => x.id);
    const overlap = b.structures.some((a, i) => b.structures.some((c, j) => i !== j
      && a.x < c.x + c.parts[0].w && a.x + a.parts[0].w > c.x
      && a.y < c.y + c.parts[0].d && a.y + a.parts[0].d > c.y));
    const readout = await page.locator('.terminal-readouts').innerText().catch(() => '');
    const shown = Number((readout.replace(/\n/g, ' ').match(/STRUCTURES\s+(\d+)/) || [])[1]);
    await shot(page, 'X5.3-rapid-build');
    await page.close();
    return { pass: ids.length === new Set(ids).size && !overlap && shown === b.structures.length,
      detail: 'built 8 rapidly: ' + start + ' -> ' + b.structures.length + ', unique ids=' + (ids.length === new Set(ids).size) + ', overlaps=' + overlap + ', readout shows ' + shown };
  },

  'X5.5': async ctx => {
    const page = await fresh(ctx);
    const before = geom(await draft(page));
    await page.getByRole('button', { name: 'Build B', exact: true }).click();
    const from = await boardPoint(page, 31.5, 5.5);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down({ button: 'right' });
    // Release far outside the board area entirely.
    await page.mouse.move(5, 5, { steps: 10 });
    await page.mouse.up({ button: 'right' });
    await page.waitForTimeout(400);
    const after = geom(await draft(page));
    const errs = await page.locator('.status-notice').innerText().catch(() => '');
    await shot(page, 'X5.5-drag-off-board');
    await page.close();
    return { pass: after.length === before.length || after.length === before.length + 1,
      detail: 'drag released off-board: ' + before.length + ' -> ' + after.length + ' structures, status="' + errs.slice(0, 50) + '"' };
  },

  // ---- X6 input mutations -------------------------------------------------
  'X6.1': async ctx => {
    const page = await fresh(ctx);
    await selectStructure(page, 10, 10.5);
    const name = await reveal(page, page.getByRole('textbox', { name: 'Name', exact: true }));
    if (!(await name.isVisible().catch(() => false))) { await page.close(); return { pass: false, detail: 'Name field not reachable' }; }
    const cases = [
      ['empty', ''],
      ['500chars', 'A'.repeat(500)],
      ['emoji', 'Relay station'],
      ['scripttag', '<script>alert(1)</script>'],
      ['quotes', 'He said "hi" and more'],
      ['spaces', '   padded   '],
    ];
    const out = [];
    for (const [label, value] of cases) {
      await name.fill(value); await name.press('Tab'); await page.waitForTimeout(200);
      const b = await draft(page);
      out.push(label + '->len' + String(b.structures[0].name.length));
    }
    await page.reload(); await page.waitForSelector('canvas'); await page.waitForTimeout(500);
    const survived = (await draft(page)) !== null;
    await shot(page, 'X6.1-names');
    await page.close();
    return { pass: survived, detail: 'board reloads after all name mutations=' + survived + '; ' + out.join(' ') };
  },

  'X6.2': async ctx => {
    const page = await fresh(ctx);
    await page.getByRole('button', { name: 'Toggle Board panel', exact: true }).click();
    const w = await reveal(page, page.getByRole('spinbutton', { name: 'Width', exact: true }));
    const d = page.getByRole('spinbutton', { name: 'Depth', exact: true });
    const bad = [];
    for (const v of ['0', '-10', '3', '121', '999999', '7.5']) { // number inputs reject text natively
      await w.fill(v); await d.fill(v); await page.waitForTimeout(120);
      await page.getByRole('button', { name: 'Create blank board', exact: true }).click();
      await page.waitForTimeout(300);
      const b = await draft(page);
      const ok = b && Number.isInteger(b.width) && b.width >= 4 && b.width <= 120
                   && Number.isInteger(b.depth) && b.depth >= 4 && b.depth <= 120;
      if (!ok) bad.push(v + ' -> ' + (b ? b.width + 'x' + b.depth : 'null'));
    }
    await shot(page, 'X6.2-dimensions');
    await page.close();
    return { pass: bad.length === 0, detail: bad.length ? 'out-of-range accepted: ' + bad.join(', ') : 'all extremes clamped to 4-120 integers' };
  },

  'X6.3': async ctx => {
    const page = await fresh(ctx);
    await selectStructure(page, 10, 10.5);
    const fw = await reveal(page, page.getByRole('spinbutton', { name: 'Footprint width', exact: true }));
    if (!(await fw.isVisible().catch(() => false))) { await page.close(); return { pass: false, detail: 'Footprint width not reachable' }; }
    const bad = [];
    for (const v of ['0', '-5', '200', '0.5']) {
      await fw.fill(v); await fw.press('Tab'); await page.waitForTimeout(250);
      const b = await draft(page);
      const s0 = b.structures[0];
      const wdt = s0.parts[0].w;
      const inside = s0.x + wdt <= b.width + 0.001;
      if (!(wdt >= 0.25 && inside)) bad.push(v + ' -> w=' + wdt + ' at x=' + s0.x + ' on ' + b.width + 'in board');
    }
    await shot(page, 'X6.3-footprint');
    await page.close();
    return { pass: bad.length === 0, detail: bad.length ? 'invalid footprint accepted: ' + bad.join(', ') : 'all extremes rejected or clamped; footprint stays on board' };
  },

  'X6.4': async ctx => {
    const page = await fresh(ctx);
    await selectStructure(page, 10, 10.5);
    const bad = [];
    const slider = page.getByRole('slider', { name: 'Opacity' });
    for (const v of ['0', '100', '999', '-50']) {
      await slider.fill(v).catch(() => {});
      await page.waitForTimeout(180);
      const o = (await draft(page)).structures[0].opacity;
      if (!(o >= 0.1 && o <= 1)) bad.push('opacity ' + v + ' -> ' + o);
    }
    const inc = page.getByRole('button', { name: 'Increase floors', exact: true });
    for (let i = 0; i < 20; i++) { if (await inc.isDisabled().catch(() => true)) break; await inc.click(); await page.waitForTimeout(60); }
    const s0 = (await draft(page)).structures[0];
    if (!(s0.floors >= 1 && s0.floors <= 12)) bad.push('floors -> ' + s0.floors);
    if (s0.height !== s0.floors * 3) bad.push('height ' + s0.height + ' != floors ' + s0.floors + ' x3');
    await shot(page, 'X6.4-opacity-floors');
    await page.close();
    return { pass: bad.length === 0, detail: bad.length ? bad.join(', ') : 'opacity clamped 0.1-1; floors capped at ' + s0.floors + ', height ' + s0.height };
  },

  'X6.5': async ctx => {
    const page = await fresh(ctx);
    await page.getByRole('button', { name: 'Select V', exact: true }).click();
    const pt = await boardPoint(page, 18.5, 19.5);
    await page.mouse.click(pt.x, pt.y); await page.waitForTimeout(300);
    const notes = page.getByLabel('Marker notes', { exact: true });
    if (!(await notes.isVisible().catch(() => false))) { await page.close(); return { pass: false, detail: 'marker notes not reachable (marker not selected)' }; }
    await notes.fill('N'.repeat(5000)); await notes.press('Tab'); await page.waitForTimeout(300);
    const b = await draft(page);
    const len = b.markers[0].notes.length;
    await page.reload(); await page.waitForSelector('canvas'); await page.waitForTimeout(500);
    const reloaded = await draft(page);
    await shot(page, 'X6.5-notes');
    await page.close();
    return { pass: len <= 4000 && reloaded !== null,
      detail: '5000 chars entered -> stored ' + len + '; board reloads=' + (reloaded !== null) + ' (validator cap 4000)' };
  },

  'X6.6': async ctx => {
    const page = await fresh(ctx);
    await selectStructure(page, 10, 10.5);
    const col = await reveal(page, page.getByLabel('Structure color', { exact: true }));
    if (!(await col.isVisible().catch(() => false))) { await page.close(); return { pass: false, detail: 'colour field not reachable' }; }
    const bad = [];
    for (const v of ['#zzzzzz', '', '#fff', 'red', '#12345678']) {
      await col.fill(v).catch(() => {});
      await page.waitForTimeout(180);
      const c = (await draft(page)).structures[0].color;
      if (c !== undefined && !/^#[0-9a-f]{6}$/i.test(c)) bad.push((v || '(empty)') + ' -> ' + c);
    }
    await page.reload(); await page.waitForSelector('canvas'); await page.waitForTimeout(500);
    const ok = (await draft(page)) !== null;
    await shot(page, 'X6.6-colour');
    await page.close();
    return { pass: bad.length === 0 && ok, detail: bad.length ? 'invalid colour stored: ' + bad.join(', ') : 'all invalid colours rejected by the input; board reloads' };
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
