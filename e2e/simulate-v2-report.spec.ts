import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { emptyBoard, makeStructure } from '../src/domain/model';
import type { Ruleset, SequenceSetup, SimulationRunResult } from '../src/simulation/simulateV2/types';
import { spreadFor, variables } from '../src/simulation/simulateV2/variants';

const board = emptyBoard(24, 24);
board.name = 'Outpost 9';
board.markers = [
  { id: 'o', type: 'objective', name: 'Objective', x: 11, y: 5, w: 2, d: 2, color: '#88c0d0', notes: '' },
  { id: 't', type: 'terminal', name: 'Terminal', x: 14, y: 17, w: 2, d: 2, color: '#88c0d0', notes: '' },
];
board.structures = [makeStructure(board, 'wall', { x: 6, y: 12, w: 4, d: 1 })];
const rules: Ruleset = {
  id: 'test', name: 'Test rules', updatedAt: '2026-12-22T00:00:00Z', winConditions: [],
  mechanics: [
    { id: 'hit', name: 'To Hit', isCore: true, diceCount: 1, diceType: 'd20', rollMode: 'sum',
      target: { kind: 'gte', value: 10 }, modifiers: [] },
    { id: 'wound', name: 'To Wound', isCore: false, diceCount: 2, diceType: 'd6', rollMode: 'sum',
      target: { kind: 'gte', value: 8 }, modifiers: [] },
  ],
  units: (['A', 'B'] as const).map(team => ({
    id: team, name: team === 'A' ? 'Rifleman' : 'Breacher', team, count: 3, moveInches: 6, rangeInches: 18, hp: 2,
  })),
};
const setup: SequenceSetup = {
  mode: 'mechanic_test', boardRef: { source: 'local', id: 'outpost' }, rulesetId: rules.id,
  testUnits: rules.units, runsPerVariant: 100, spread: spreadFor(variables(rules.mechanics)[0], [10, 11, 12, 13, 14]),
  sequence: rules.mechanics.map(m => ({ mechanicId: m.id, activeModifierIds: [], onPass: m.isCore ? 'next' : 'stop' })),
};
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const readResult = (page: Page): Promise<SimulationRunResult> =>
  page.evaluate(() => JSON.parse(localStorage.getItem('bgb.simulate.results.v1')!).last);

test.beforeEach(async ({ page }) => {
  await page.addInitScript(({ board, rules, setup }) => {
    if (localStorage.getItem('bgb.simulate.rulesets.v1')) return;
    localStorage.setItem('bgb.simulate.boards.v1', JSON.stringify([
      { ...setup.boardRef, board, name: board.name, savedAt: rules.updatedAt },
    ]));
    localStorage.setItem('bgb.simulate.rulesets.v1', JSON.stringify([rules]));
    localStorage.setItem('bgb.simulate.setup.v1', JSON.stringify(setup));
  }, { board, rules, setup });
});

async function run(page: Page) {
  await button(page, 'Run 5 × 100 = 500').click();
  await expect(page).toHaveURL(/#simulate\/report$/);
  await expect(page.locator('.report-status')).toHaveText(/done · 500 runs/i);
  await expect(page.getByTestId('board-preview').locator('.sim-position')).toHaveCount(6);
}

test('SIM-12 spread, inspected funnel, four heatmaps, snapshot, CSV, re-run and tweak', async ({ page }) => {
  await page.goto('/#simulate/report');
  await button(page, 'Open Setup').click();
  await run(page);
  const result = await readResult(page);
  await expect(page.locator('.spread-bar')).toHaveCount(5);
  const bar = page.getByRole('button', { name: /^Inspect Variant B \(11\), net outcome/ });
  await bar.click();
  await expect(bar).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'B 11')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.funnel caption')).toContainText('Variant B (11)');
  await expect(page.getByText('Inspecting: Variant B (11)')).toBeVisible();
  await expect(page.locator('.replay-bar')).toContainText('Variant B (11)');
  await expect(page.locator('.balance-callout')).toContainText(result.callout);
  const picker = button(page, 'C 12');
  await picker.click();
  await expect(picker).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Inspecting: Variant C (12)')).toBeVisible();
  await expect(page.locator('.spread [aria-current=true]')).toContainText('C (12)');
  await expect(page.locator('.funnel caption')).toContainText('Variant C (12)');
  await expect(page.locator('.funnel tbody tr')).toHaveCount(2);
  await expect(page.locator('.replay-bar')).toContainText('Variant C (12)');
  await expect(page.locator('.balance-callout')).toContainText(result.callout);
  const canvas = page.getByTestId('board-preview').locator('canvas');
  const kills = await canvas.screenshot();
  for (const name of ['Hits', 'Movement', 'Objectives', 'Kills']) {
    const pill = button(page, name === 'Kills' ? 'Heatmap: Kills' : name);
    await pill.click();
    await expect(pill).toHaveAttribute('aria-pressed', 'true');
    if (name === 'Movement') await expect.poll(async () => (await canvas.screenshot()).equals(kills)).toBe(false);
    const map = result.variants[2].heatmap.find(h => h.layer === name.toLowerCase())!;
    await expect(page.locator('.heatmap-count')).toHaveText(name + ' · ' + map.cells.reduce((n, c) => n + c.count, 0));
  }
  await button(page, 'Save Snapshot').click();
  await expect(page.getByText('✓ Snapshot saved')).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('bgb.simulate.snapshots.v1')!)))
    .toEqual([{ ...result, savedAt: expect.any(String) }]);
  const download = page.waitForEvent('download');
  await button(page, 'Export CSV').click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^balance-report-.*\.csv$/);
  const csv = await readFile(await file.path(), 'utf8');
  expect(csv.split('\r\n')).toHaveLength(12);
  expect(csv).toContain(',C,12,100,');
  expect(csv).toContain(',2,To Wound,');
  await button(page, 'Re-run').click();
  await expect.poll(async () => (await readResult(page)).id).not.toBe(result.id);
  await button(page, 'Tweak Variants').click();
  await expect(page.locator('.sim-compare')).toBeFocused();
});

test('SIM-12 stopping a re-run retains partial data, even after reload without the board', async ({ page }) => {
  await page.goto('/#simulate');
  await run(page);
  const complete = await readResult(page);
  await button(page, 'Edit Setup').click();
  await button(page, '1,000').click();
  await page.goto('/#simulate/report');
  await button(page, 'Re-run').click();
  await expect(page.getByRole('progressbar')).toBeVisible();
  await expect(page.locator('.sim-live')).toHaveText(/Running [1-9]\d* of 5000/);
  await button(page, 'Cancel').click();
  await expect(page.locator('.report-status')).toHaveText(/Stopped at \d+\/5000/);
  expect((await readResult(page)).id).toBe(complete.id);
  await page.evaluate(() => localStorage.removeItem('bgb.simulate.boards.v1'));
  await page.reload();
  await expect(page.locator('.report-status')).toHaveText(/Stopped at \d+\/5000/);
  await expect(page.getByText(/Showing the original board dimensions/)).toBeVisible();
  await expect(page.getByTestId('board-preview').getByText('24 IN / X')).toBeAttached();
});

test('SIM-13 replay steps, pauses, ends and restarts, while drag only pans', async ({ page }) => {
  await page.goto('/#simulate');
  await run(page);
  const bar = page.getByRole('region', { name: 'Replay' });
  const preview = page.getByTestId('board-preview');
  const unit = preview.locator('.sim-position b').first();
  const marker = preview.getByTestId('token-symbol').first();
  await expect(bar).toContainText('Read-only replay');
  await expect(button(page, '◀ Step')).toBeDisabled();
  await expect(unit).toHaveCSS('pointer-events', 'none');
  await expect(marker).toBeVisible();
  const before = await readResult(page);
  const saved = () => page.evaluate(() => localStorage.getItem('bgb.simulate.boards.v1'));
  const original = await saved();
  const start = (await unit.boundingBox())!, anchor = (await marker.boundingBox())!;
  await page.mouse.move(start.x + 8, start.y + 8);
  await page.mouse.down();
  await page.mouse.move(start.x + 48, start.y + 28, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => (await unit.boundingBox())!.x).toBeGreaterThan(start.x + 20);
  const moved = (await unit.boundingBox())!, target = (await marker.boundingBox())!;
  expect(Math.abs((moved.x - start.x) - (target.x - anchor.x))).toBeLessThan(2);
  expect(Math.abs((moved.y - start.y) - (target.y - anchor.y))).toBeLessThan(2);
  expect(await saved()).toEqual(original);
  expect(await readResult(page)).toEqual(before);
  await button(page, 'Step ▶').click();
  await expect(bar).toContainText('Turn 1 of');
  await button(page, '◀ Step').click();
  await expect(bar).toContainText('Turn 0 of');
  await button(page, 'Play').click();
  await expect(bar).toContainText(/Turn [1-9] of/);
  await button(page, 'Pause').click();
  await expect(preview.locator('[draggable=true],.dimension-label,.chosen,.marquee,.cube-actions,.inspector-leader,.transform-controls')).toHaveCount(0);
  const max = before.variants[0].samples[0].turns;
  await button(page, 'Play').click();
  await expect(bar).toContainText(`Turn ${max} of ${max}`, { timeout: 10000 });
  await expect(button(page, 'Step ▶')).toBeDisabled();
  await button(page, 'Play').click();
  await expect(bar).toContainText('Turn 0 of');
});

async function responsive(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.locator('.sim-setup-content:visible,.sim-drawer-body:visible,.balance-workspace:visible,.sim-report:visible')
    .evaluateAll(items => items.filter(e => e.scrollWidth > e.clientWidth).map(e => e.className))).toEqual([]);
  if (page.viewportSize()!.width >= 1024) return;
  expect(await page.locator('a:visible,button:visible,input:visible,select:visible,[role=option]:visible')
    .evaluateAll(items => items.filter(e => {
      const { width, height } = e.getBoundingClientRect();
      return Math.min(width, height) < 44 || (e.matches('input,select') && parseFloat(getComputedStyle(e).fontSize) < 16);
    }).map(e => [e.outerHTML, e.getBoundingClientRect().toJSON()]))).toEqual([]);
}

async function audit(page: Page) {
  await responsive(page);
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .map(v => [v.id, v.nodes.map(n => [n.target, n.failureSummary])])).toEqual([]);
}

for (const [width, height] of [[1280, 800], [390, 844], [320, 568]]) {
  test(`SIM-14 / SIM-15 layout, targets and axe at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/#simulate');
    await expect(page.getByText('SPAWN A')).toBeVisible();
    if (width < 1024) {
      await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeInViewport();
      await expect(button(page, 'Setup')).toHaveAttribute('aria-pressed', 'true');
      await expect(button(page, 'Report')).toBeInViewport();
    }
    await audit(page);
    const trigger = page.getByRole('button', { name: /Saved board: Outpost 9/ });
    await trigger.press('ArrowDown');
    await expect(page.getByRole('listbox')).toBeFocused();
    await audit(page);
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await page.getByRole('button', { name: /^Rulesets/ }).click();
    const drawer = page.getByRole('dialog', { name: 'My Rulesets' });
    await expect(drawer).toBeVisible();
    await drawer.evaluate(async el => { await Promise.all(el.getAnimations().map(a => a.finished)); });
    await audit(page);
    if (width < 1024) await button(page, 'Edit').first().click();
    await button(page, '+ Add Modifier').click();
    await expect(drawer.getByRole('form', { name: 'Modifier editor' })).toBeVisible();
    await audit(page);
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await run(page);
    await audit(page);
    if (width < 1024) {
      const layer = page.getByRole('combobox', { name: 'Heatmap layer' });
      await layer.selectOption('movement');
      await expect(layer.locator('option:checked')).toHaveText('Movement');
      expect(await layer.evaluate(el => {
        const context = document.createElement('canvas').getContext('2d')!;
        context.font = getComputedStyle(el).font;
        return context.measureText('Movement').width + 32 <= el.clientWidth;
      })).toBe(true);
      expect(await page.locator('.spread button > span[title]').evaluateAll(labels =>
        labels.map(label => label.scrollWidth <= label.clientWidth && label.scrollHeight <= label.clientHeight))).toEqual([true, true, true, true, true]);
      await page.locator('.spread button').nth(1).click();
      await expect(page.getByRole('combobox', { name: 'Inspect on Board' })).toHaveValue('B');
      await page.getByRole('combobox', { name: 'Inspect on Board' }).selectOption('C');
      await expect(page.locator('.replay-bar')).toContainText('Variant C (12)');
      await button(page, 'Setup').click();
      await expect(button(page, 'Report')).toHaveAttribute('aria-pressed', 'false');
      await button(page, 'Report').click();
      await expect(button(page, 'Report')).toHaveAttribute('aria-pressed', 'true');
    }
  });
}

test('SIM-15 keyboard navigation from workspace tabs to run and report', async ({ page }) => {
  await page.goto('/#board');
  await page.getByRole('tab', { name: 'Board' }).press('ArrowRight');
  await expect(page.locator('.sim-rail')).toBeVisible();
  const start = button(page, 'Run 5 × 100 = 500');
  for (let i = 0; i < 60 && !await start.evaluate(e => e === document.activeElement); i++) await page.keyboard.press('Tab');
  await expect(start).toBeFocused();
  await expect(start).toHaveCSS('outline-width', '2px');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Balance Report' })).toBeFocused();
  await page.keyboard.press('Tab');
  for (const bar of await page.locator('.spread button').all()) {
    await expect(bar).toBeFocused();
    await expect(bar).toHaveCSS('outline-width', '2px');
    await page.keyboard.press('Tab');
  }
  await expect(button(page, 'A 10')).toBeFocused();
  await expect(button(page, 'A 10')).toHaveCSS('outline-width', '2px');
});

test('re-run uses the current board after the report board is removed', async ({ page }) => {
  await page.goto('/#simulate');
  await run(page);
  await page.evaluate(() => localStorage.removeItem('bgb.simulate.boards.v1'));
  await page.reload();
  await expect(page.getByText(/Showing the original board dimensions/)).toBeVisible();
  await button(page, 'Re-run').click();
  await expect.poll(async () => (await readResult(page)).setup.boardRef).toEqual({ id: 'outpost', source: 'sample' });
});
