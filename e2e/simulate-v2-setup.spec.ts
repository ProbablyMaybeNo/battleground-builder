import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { emptyBoard } from '../src/domain/model';
import type { Ruleset } from '../src/simulation/simulateV2/types';

const resultKey = 'bgb.simulate.results.v1';
const ruleset: Ruleset = {
  id: 'test', name: 'Test rules', updatedAt: '2026-12-22T00:00:00Z', winConditions: [],
  mechanics: [
    { id: 'hit', name: 'To Hit', isCore: true, diceCount: 2, diceType: 'd6', rollMode: 'sum',
      target: { kind: 'gte', value: 7 }, modifiers: [{ id: 'bonus', type: 'flat_bonus', label: 'Cover', value: -2 }] },
    { id: 'wound', name: 'To Wound', isCore: false, diceCount: 1, diceType: 'd6', rollMode: 'sum',
      target: { kind: 'gte', value: 3 }, modifiers: [] },
  ],
  units: [
    { id: 'a', team: 'A', count: 3, name: 'Rifleman', moveInches: 6, rangeInches: 18, hp: 3 },
    { id: 'b', team: 'B', count: 3, name: 'Breacher', moveInches: 6, rangeInches: 12, hp: 3 },
  ],
};

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const add = async (page: Page, name: string) => {
  await button(page, '+ Add Next Step').click();
  await button(page, name).click();
};

test.beforeEach(async ({ page }) => {
  const board = emptyBoard(24, 24);
  board.name = 'Outpost / Sector 07';
  board.markers = [
    { id: 'o', type: 'objective', name: 'Objective', x: 11, y: 11, w: 2, d: 2, color: '#eeeeee', notes: '' },
    { id: 't', type: 'terminal', name: 'Terminal', x: 15, y: 15, w: 1, d: 1, color: '#eeeeee', notes: '' },
  ];
  await page.addInitScript(({ board, ruleset }) => {
    sessionStorage.setItem('nexus.board.saved.v1', JSON.stringify(board));
    const key = 'bgb.simulate.rulesets.v1';
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify([ruleset]));
  }, { board, ruleset });
  await page.goto('/#simulate');
});

test('SIM-05 chain, toggle modifiers, reorder with keyboard and remove steps', async ({ page }) => {
  await expect(button(page, 'Run simulations')).toBeDisabled();
  await add(page, 'To Hit');
  await add(page, 'To Wound');
  const items = page.getByRole('listitem');
  await expect(page.getByText('↓ if pass')).toBeVisible();
  await items.first().getByText('+ Mod').click();
  const cover = page.getByRole('checkbox', { name: /Cover/ });
  await expect(cover).toBeChecked();
  await cover.uncheck();
  await cover.press('Escape');
  await expect(items.first().getByText(/Cover/)).toHaveCount(0);
  await button(page, 'Move up step 2').press('Enter');
  await expect(items.first()).toContainText('To Wound');
  await button(page, 'Move down step 1').press('Space');
  await expect(items.first()).toContainText('To Hit');
  await button(page, 'Remove step 2').click();
  await expect(items).toHaveCount(1);
  await expect(page.getByText('↓ if pass')).toHaveCount(0);
  await page.reload();
  await expect(items.first().getByText(/Cover/)).toHaveCount(0);
  await button(page, '+ New Mechanic').click();
  await expect(page.getByLabel('Mechanic name')).toHaveValue('');
  await expect(page.getByLabel('Dice count')).toHaveValue('2');
});

test('SIM-09 compare a modifier, duplicates, min and max, persisted spread', async ({ page }) => {
  await add(page, 'To Hit');
  await page.getByRole('switch').click();
  await page.getByRole('combobox', { name: 'Variable' }).selectOption({ label: 'Step 1 · Cover' });
  await expect(page.getByLabel('Variant A', { exact: true })).toHaveValue('-2');
  await expect(button(page, 'Remove variant B')).toBeDisabled();
  const addVariant = button(page, '+ Add Variant');
  for (let i = 0; i < 3; i++) await addVariant.click();
  await expect(page.getByText('5/5 max')).toBeVisible();
  await expect(addVariant).toBeDisabled();
  await page.getByLabel('Variant E', { exact: true }).fill('-2');
  await expect(page.getByText(/⚠ Same value as A/)).toBeVisible();
  await expect(button(page, 'Run 5 × 100 = 500')).toBeEnabled();
  await page.reload();
  await expect(page.getByText(/⚠ Same value as A/)).toBeVisible();
  await button(page, 'Remove variant D').click();
  await expect(addVariant).toBeEnabled();
  await page.getByRole('switch').click();
  await expect(button(page, 'Run 100')).toBeEnabled();
});

test('SIM-10 numbered read-only spawns, non-unit symbols and Units & Gear shortcut', async ({ page }) => {
  const rail = page.getByRole('complementary', { name: 'Simulation setup' });
  const preview = page.getByTestId('board-preview');
  for (const [team, unit] of [['A', 'Rifleman'], ['B', 'Breacher']]) {
    await expect(rail.getByText('3× ' + unit)).toBeVisible();
    await expect(preview.getByText('SPAWN ' + team)).toBeVisible();
    const tokens = preview.locator(`.sim-position[data-team=${team}] b`);
    await expect(tokens).toHaveText(['1', '2', '3']);
    await expect(tokens.first()).toHaveCSS('pointer-events', 'none');
  }
  await expect(preview.getByTestId('token-symbol')).toHaveText(['O1', 'T1']);
  await expect(preview.locator('[draggable=true],.dimension-label,.chosen')).toHaveCount(0);
  await button(page, 'Edit in Ruleset').click();
  await expect(page.getByRole('tab', { name: /Units & Gear/ })).toHaveAttribute('aria-selected', 'true');
});

test('SIM-11 progress, deterministic report across reload, cancellation preserves the last result', async ({ page }) => {
  await add(page, 'To Hit');
  await add(page, 'To Wound');
  await button(page, '10').click();
  // Observe even a single-batch run without relying on a minimum animation duration.
  await page.evaluate(() => {
    const log: string[] = [];
    new MutationObserver(() => {
      const live = document.querySelector('.sim-live[aria-live=polite]');
      if (live && document.querySelector('[role=progressbar]')) log.push(live.textContent ?? '');
      document.body.dataset.observed = log.join(' ');
    }).observe(document.querySelector('.sim-workspace')!, { childList: true, subtree: true });
  });
  await button(page, 'Run 10').click();
  await expect(page).toHaveURL(/#simulate\/report$/);
  await expect(page.locator('body')).toHaveAttribute('data-observed', /Running 0 of 10/);
  await expect(page.locator('.sim-live')).toHaveText('Simulation complete. 10 runs.');
  await expect(page.locator('tbody tr')).toHaveCount(2);
  const read = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)!).last, resultKey);
  const first = await read();
  expect(first.variants[0].runs).toBe(10);
  expect(first.variants[0].attempts).toBeGreaterThan(0);
  const report = await page.locator('.sim-report').innerText();
  await page.reload();
  await expect(page.locator('.sim-report')).toHaveText(report, { useInnerText: true });
  await button(page, 'Back to Setup').click();
  await button(page, 'Run 10').click();
  await expect(page).toHaveURL(/#simulate\/report$/);
  const second = await read();
  expect(second.variants).toEqual(first.variants);
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key + '.previous')!).last.id, resultKey)).toBe(first.id);
  await button(page, 'Back to Setup').click();
  await button(page, '1,000').click();
  await page.getByRole('switch').click();
  for (let i = 0; i < 3; i++) await button(page, '+ Add Variant').click();
  const run = button(page, 'Run 5 × 1,000 = 5,000');
  await run.click();
  await expect(page.getByRole('progressbar')).toBeVisible();
  await expect(page.getByRole('switch')).toBeDisabled();
  await expect(page.locator('.sim-live')).toHaveText(/Running [1-9]\d* of 5000/);
  await button(page, 'Cancel').click();
  await expect(page.locator('.sim-live')).toHaveText('Simulation cancelled.');
  await expect(page.getByRole('switch')).toBeEnabled();
  await expect(run).toBeEnabled();
  await expect(page).toHaveURL(/#simulate$/);
  expect(await read()).toEqual(second);
});

for (const width of [1280, 390, 320]) {
  test(`populated setup accessibility at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : width === 390 ? 844 : 800 });
    await add(page, 'To Hit');
    await add(page, 'To Wound');
    await page.getByRole('switch').click();
    for (let i = 0; i < 3; i++) await button(page, '+ Add Variant').click();
    await expect(page.getByText('SPAWN A')).toBeVisible();
    expect(await page.evaluate(() => document.querySelector('.sim-rail')!.scrollWidth <= document.querySelector('.sim-rail')!.clientWidth)).toBe(true);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.filter(v => ['critical', 'serious'].includes(v.impact ?? ''))
      .map(v => [v.id, v.nodes.map(n => [n.target, n.failureSummary])])).toEqual([]);
  });
}

test('320px setup fits the saved board name', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const name = page.locator('.sim-board-slot strong');
  await expect(name).toHaveText('Outpost / Sector 07');
  await page.evaluate(() => document.fonts.ready);
  expect(await name.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
