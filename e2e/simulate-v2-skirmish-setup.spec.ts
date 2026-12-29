import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { emptyBoard, sampleBoard } from '../src/domain/model';

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
const panel = (page: Page) => page.getByRole('dialog');
const card = (page: Page, name: string) => panel(page).getByRole('region', { name, exact: true });
const marker = (page: Page, name: string) => page.getByTestId('board-preview').getByRole('button', { name, exact: true });

test.beforeEach(async ({ page }) => {
  const board = emptyBoard(36, 24);
  board.name = 'Relay';
  const base = sampleBoard().markers[0];
  board.markers = (['objective', 'objective', 'terminal', 'terminal'] as const).map((type, i) =>
    ({ ...base, type, id: 'marker-' + i, x: 14 + 3 * i, y: 4 + 5 * i }));
  const seed = await page.addInitScript(board => {
    localStorage.setItem('bgb.simulate.boards.v1', JSON.stringify([
      { id: 'relay', source: 'local', name: board.name, board, savedAt: '2026-12-01T00:00:00Z' },
    ]));
  }, board);
  await page.goto('/#simulate');
  await seed.dispose();
  await button(page, 'Full Skirmish').click();
});

test('switches the rail and runs selector without changing Mechanic Test', async ({ page }) => {
  for (const name of ['3 · Add Mechanics', '4 · Set Up Rosters', '5 · Match Rules']) {
    await expect(page.getByRole('heading', { name })).toBeVisible();
  }
  const matches = page.getByRole('group', { name: 'Matches' });
  await expect(matches.getByRole('button')).toHaveText(['10', '100', '1,000']);
  await expect(button(page, 'Run 100 Matches')).toBeEnabled();
  await button(page, '1,000').click();
  await expect(button(page, 'Run 1,000 Matches')).toBeEnabled();
  await button(page, 'Mechanic Test').click();
  await expect(button(page, 'Run simulations')).toBeEnabled();
  await expect(marker(page, 'O1')).toHaveCount(0);
  await button(page, 'Full Skirmish').click();
  await expect(button(page, '1,000')).toHaveAttribute('aria-pressed', 'true');
});

test('persists bindings including None, validates attacks and opens Edit Ruleset', async ({ page }) => {
  const attack = button(page, 'Attack Roll · 2d6 ≥ 7');
  await expect(attack).toHaveAttribute('title', /Ranged Attack/);
  await expect(page.locator('.sk-roles select')).toHaveCount(1);
  await button(page, 'Remove Attack Roll').click();
  await expect(page.getByRole('alert')).toContainText('ranged or melee attack');
  await expect(button(page, 'Run 100 Matches')).toBeDisabled();
  await button(page, '+ Add Mechanic').click();
  await button(page, 'Attack Roll · Ranged Attack').click();
  await attack.click();
  await page.getByLabel('Role for Attack Roll').selectOption('meleeAttack');
  await page.reload();
  await expect(button(page, 'Full Skirmish')).toHaveAttribute('aria-pressed', 'true');
  await expect(attack).toHaveAttribute('title', /Melee Attack/);
  await expect(page.locator('.sk-binding')).toHaveCount(1);
  await expect(button(page, 'Run 100 Matches')).toBeEnabled();
  await button(page, 'Edit Ruleset').click();
  await expect(panel(page)).toHaveAccessibleName('My Rulesets');
  await expect(page.getByRole('tab', { name: /Mechanics/ })).toHaveAttribute('aria-selected', 'true');
});

test('roster edits move live tokens, mirror counts and posture, and swap deployment settings', async ({ page }) => {
  const a = page.locator('.sim-position[data-team=A]');
  const b = page.locator('.sim-position[data-team=B]');
  await expect(a).toHaveCount(3);
  await button(page, /^Team A/).click();
  await button(page, 'Balanced Patrol (3)').click();
  await expect(panel(page).getByLabel('Breacher', { exact: true })).toHaveValue('1');
  await button(page, 'Rifle Squad (3)').click();
  // Measure both positions after the dock has resized the board.
  await expect(page.getByText('SPAWN B')).toBeInViewport({ ratio: 1 });
  const before = await a.first().boundingBox();
  await panel(page).getByLabel('Spawn Edge').selectOption('north');
  await expect.poll(async () => (await a.first().boundingBox())!.y).toBeLessThan(before!.y - 10);
  await button(page, 'Increase Spawn Depth (inches)').click();
  await button(page, 'Decrease Rifleman').click();
  await expect(a).toHaveCount(2);
  await button(page, 'Increase Breacher').click();
  await button(page, 'Increase Breacher').click();
  await expect(a.locator('b')).toHaveText(['1', '2', '3', '4']);
  await panel(page).getByLabel('AI Posture').selectOption('defensive');
  await button(page, 'Mirror A → B').click();
  await expect(b).toHaveCount(4);
  await button(page, /^Team B/).click();
  await expect(panel(page)).toHaveCount(1);
  await expect(panel(page).getByLabel('AI Posture')).toHaveValue('defensive');
  await expect(panel(page).getByLabel('Rifleman', { exact: true })).toHaveValue('2');
  await expect(panel(page).getByLabel('Spawn Edge')).toHaveValue('auto');
  await button(page, 'Swap Spawns').click();
  await expect(panel(page).getByLabel('Spawn Edge')).toHaveValue('north');
  await expect(panel(page).getByLabel('Spawn Depth (inches)', { exact: true })).toHaveValue('7');
});

test('Turn & Actions edits include a collapsed Advanced fold', async ({ page }) => {
  await button(page, /^Turn & Actions/).click();
  const drawer = panel(page);
  await drawer.getByRole('combobox', { name: 'Activation', exact: true }).selectOption('initiative');
  await button(page, 'Increase Rounds').click();
  await drawer.getByLabel('Action Budget').selectOption('two_ap');
  await drawer.getByLabel('Allow duplicate actions').check();
  await expect(button(page, /^Turn & Actions/)).toContainText('Initiative Roll · 5 Rounds · 2 AP');
  await expect(drawer.getByRole('combobox', { name: 'First Turn', exact: true })).toBeHidden();
  await drawer.getByText('Advanced').click();
  await drawer.getByRole('combobox', { name: 'First Turn', exact: true }).selectOption('team_b');
  await drawer.getByLabel('Uneven Activations').selectOption('pass_token');
  await drawer.getByLabel('Difficult').fill('mud, rock');
  await page.keyboard.press('Escape');
  await button(page, /^Turn & Actions/).click();
  await drawer.getByText('Advanced').click();
  await expect(drawer.getByLabel('Difficult')).toHaveValue('mud, rock');
  await expect(drawer.getByRole('combobox', { name: 'First Turn', exact: true })).toHaveValue('team_b');
});

test('Objective Rules only offers bulk actions for repeated marker kinds', async ({ page }) => {
  for (const indices of [[0, 1, 2], [0, 2]]) {
    await page.evaluate(indices => {
      const key = 'bgb.simulate.boards.v1';
      const [saved] = JSON.parse(localStorage.getItem(key)!);
      saved.board.markers = indices.map(i => saved.board.markers[i]);
      localStorage.setItem(key, JSON.stringify([saved]));
    }, indices);
    await page.reload();
    await button(page, /^Objectives & VP/).click();
    await expect(panel(page).getByRole('region')).toHaveCount(indices.length);
    await expect(panel(page).locator('.sk-tools')).toHaveCount(indices.length === 2 ? 0 : 1);
    await expect(button(page, 'Apply to all Objectives')).toHaveCount(indices.length === 2 ? 0 : 1);
    await expect(button(page, 'Apply to all Terminals')).toHaveCount(0);
  }
});

test('rail and live markers open Objective Rules, focus cards and copy settings by kind', async ({ page }) => {
  const row = button(page, /^Objectives & VP/);
  await row.click();
  await expect(row).toHaveAttribute('aria-expanded', 'true');
  await expect(panel(page)).toHaveAccessibleName('Objective Rules');
  await expect(panel(page).getByRole('region')).toHaveCount(4);
  await page.keyboard.press('Escape');
  await marker(page, 'O1').click();
  await expect(marker(page, 'O1')).toHaveAttribute('data-selected', 'true');
  await expect(card(page, 'O1')).toBeFocused();
  await card(page, 'O1').getByLabel('Trigger').selectOption('outnumber');
  await card(page, 'O1').getByLabel('VP', { exact: true }).fill('7');
  await button(page, 'Apply to all Objectives').click();
  await expect(card(page, 'O2').getByLabel('Trigger')).toHaveValue('outnumber');
  await expect(card(page, 'O2').getByLabel('VP', { exact: true })).toHaveValue('7');
  await marker(page, 'T1').click();
  await expect(card(page, 'T1')).toBeFocused();
  await marker(page, 'T2').click();
  await expect(marker(page, 'O1')).toHaveAttribute('data-selected', 'false');
  await expect(card(page, 'T2')).toBeFocused();
  await expect(card(page, 'T2')).toBeInViewport();
  await card(page, 'T2').getByLabel('Roll').selectOption({ index: 1 });
  await card(page, 'T2').getByLabel('Timing').selectOption('each_round');
  await card(page, 'T2').getByLabel('Range (inches)', { exact: true }).fill('8');
  await button(page, 'Apply to all Terminals').click();
  await expect(card(page, 'T1').getByLabel('Roll').locator('option:checked')).toHaveText('Attack Roll');
  await expect(card(page, 'T1').getByLabel('Timing')).toHaveValue('each_round');
  await expect(card(page, 'T1').getByLabel('Range (inches)', { exact: true })).toHaveValue('8');
  await page.keyboard.press('Escape');
  await expect(marker(page, 'T2')).toBeFocused();
  await row.click();
  await expect.poll(() => panel(page).evaluate(el => el.scrollTop)).toBe(0);
});

test('Win & Fairness applies and saves presets, and persists batch fairness and seed', async ({ page }) => {
  await button(page, /^Win & Fairness/).click();
  const drawer = panel(page);
  const preset = drawer.getByRole('combobox', { name: 'Preset', exact: true });
  await preset.selectOption('annihilation');
  await expect(button(page, /^Turn & Actions/)).toContainText('5 Rounds · 2 AP');
  await expect(button(page, /^Objectives & VP/)).toContainText('O1 +0');
  await button(page, 'Increase Kill VP').click();
  await drawer.getByLabel('Tie-breaker').selectOption('draw');
  await drawer.getByLabel('Auto-swap sides').uncheck();
  await drawer.getByLabel('Seed').fill('293');
  await drawer.getByLabel('Preset name').fill('Elimination');
  await button(page, 'Save as preset').click();
  await expect(preset.locator('option:checked')).toHaveText('Elimination');
  await preset.selectOption('hold-hack');
  await expect(button(page, /^Objectives & VP/)).toContainText('O1 +1');
  await page.reload();
  await button(page, /^Win & Fairness/).click();
  await preset.selectOption({ label: 'Elimination' });
  await expect(drawer.getByLabel('Kill VP', { exact: true })).toHaveValue('2');
  await expect(drawer.getByLabel('Tie-breaker')).toHaveValue('draw');
  await expect(drawer.getByLabel('Auto-swap sides')).not.toBeChecked();
  await expect(drawer.getByLabel('Seed')).toHaveValue('293');
});

test('10 matches reach a persistent skirmish report with re-run and edit setup', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await button(page, '10').click();
  await button(page, 'Run 10 Matches').click();
  await expect(page).toHaveURL(/#simulate\/report$/);
  const heading = page.getByRole('heading', { name: 'Full Skirmish · 10 matches' });
  await expect(heading).toBeVisible();
  await page.getByText('Per-marker breakdown').click();
  await expect(page.getByText(/Avg VP/)).toHaveCount(2);
  const scores = await page.locator('.sk-scores strong').allTextContents();
  expect(scores.map(text => Number(text.match(/\d+/)?.[0])).reduce((a, b) => a + b, 0)).toBe(10);
  await page.reload();
  await expect(heading).toBeVisible();
  const resultId = () => page.evaluate(() => JSON.parse(localStorage.getItem('bgb.simulate.results.v1')!).last.id);
  const first = await resultId();
  await button(page, 'Re-run').click();
  await expect.poll(resultId).not.toBe(first);
  await button(page, 'Edit Setup').click();
  await expect(button(page, 'Run 10 Matches')).toBeEnabled();
  expect(errors).toEqual([]);
});

test('desktop dock, keyboard focus restoration and accessible setup and dialog', async ({ page }) => {
  async function audit() {
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(v => [v.id, v.nodes.map(n => [n.target, n.failureSummary])])).toEqual([]);
  }
  await expect(marker(page, 'T1')).toBeVisible();
  await audit();
  const opener = button(page, /^Team A/);
  await opener.press('Enter');
  await expect(panel(page)).toHaveCSS('width', '360px');
  await expect(panel(page)).toHaveAttribute('aria-modal', 'false');
  const rail = (await page.locator('.sim-rail').boundingBox())!;
  expect((await panel(page).boundingBox())!.x).toBe(rail.x + rail.width);
  const preview = (await page.locator('.sim-preview').boundingBox())!;
  expect(preview.x).toBe(rail.x + rail.width + 360);
  for (const team of ['A', 'B']) await expect(page.getByText('SPAWN ' + team)).toBeInViewport({ ratio: 1 });
  await expect(button(page, /Close Team A/)).toBeFocused();
  await audit();
  await page.keyboard.press('Escape');
  await expect(panel(page)).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test('cancellation keeps completed matches and exposes a partial report', async ({ page }) => {
  await button(page, '1,000').click();
  await button(page, 'Run 1,000 Matches').click();
  await expect(page.getByRole('progressbar')).toBeVisible();
  await expect(page.locator('.sim-live')).toHaveText(/Running [1-9]\d* of 1000/);
  await button(page, 'Cancel').click();
  await button(page, /View partial report/).click();
  await expect(page.getByText(/Partial report \(\d+\/1000\)/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Partial report \(\d+\/1000\)/)).toBeVisible();
});

test('unsupported rules are explained in setup and can be fixed', async ({ page }) => {
  await page.evaluate(() => {
    const key = 'bgb.simulate.rulesets.v1';
    const rules = JSON.parse(localStorage.getItem(key)!);
    rules[0].mechanics[0].target = { kind: 'lte_stat', statId: 'UnknownAttribute' };
    localStorage.setItem(key, JSON.stringify(rules));
  });
  await page.reload();
  await button(page, 'Run 100 Matches').click();
  await expect(page.getByRole('alert')).toContainText('Unknown stat “UnknownAttribute”');
  await expect(button(page, 'Edit Ruleset')).toBeEnabled();
  await expect(page).toHaveURL(/#simulate$/);
});

test('camera shortcuts and drag gestures preserve marker clicks and the saved board', async ({ page }) => {
  const preview = page.getByTestId('board-preview');
  const reset = button(page, 'Reset camera view');
  const objective = marker(page, 'O1');
  await expect(objective).toBeVisible();
  const original = await page.evaluate(() => localStorage.getItem('bgb.simulate.boards.v1'));
  await preview.press('=');
  await expect(reset).toHaveText('125%');
  await button(page, 'Zoom out').click();
  await expect(reset).toHaveText('100%');
  const start = (await objective.boundingBox())!;
  await preview.press(']');
  await expect.poll(async () => Math.abs((await objective.boundingBox())!.x - start.x)).toBeGreaterThan(10);
  await reset.click();
  await expect.poll(async () => (await objective.boundingBox())!.x).toBeCloseTo(start.x);
  await page.mouse.move(start.x + 12, start.y + 12);
  await page.mouse.down();
  await page.mouse.move(start.x + 52, start.y + 22, { steps: 5 });
  await page.mouse.up();
  await expect(panel(page)).toHaveCount(0);
  await expect.poll(async () => (await objective.boundingBox())!.x).toBeGreaterThan(start.x + 25);
  await preview.press('0');
  await objective.click();
  await expect(card(page, 'O1')).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem('bgb.simulate.boards.v1'))).toBe(original);
});

test('Rulesets applies a win preset to the current markers and shows the active preset', async ({ page }) => {
  await button(page, 'Rulesets').click();
  await expect(page.locator('.sim-rulesets')).toHaveAttribute('aria-current', 'page');
  await page.getByRole('tab', { name: /Win Conditions/ }).click();
  await button(page, 'Use Annihilation').click();
  await expect(card(page, 'Annihilation').getByText('Active')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('tab', { name: 'Simulations' })).toHaveAttribute('aria-current', 'page');
  await expect(button(page, /^Turn & Actions/)).toContainText('5 Rounds · 2 AP');
  await expect(button(page, /^Objectives & VP/)).toContainText('O1 +0');
});
