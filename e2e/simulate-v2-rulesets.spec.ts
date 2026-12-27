import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

const rulesKey = 'bgb.simulate.rulesets.v1';
const button = (root: Locator, name: string | RegExp) => root.getByRole('button', { name, exact: typeof name === 'string' });
const drawer = (page: Page) => page.getByRole('dialog', { name: 'My Rulesets' });
const trigger = (page: Page) => page.getByRole('button', { name: /^Rulesets/ });
const saved = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), rulesKey);

async function open(page: Page) {
  await trigger(page).click();
  const dialog = drawer(page);
  await expect(dialog.getByText('Private only')).toBeVisible();
  await expect(dialog.getByLabel('Active ruleset')).toBeVisible();
  return dialog;
}

async function audit(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .map(v => [v.id, v.nodes.map(n => [n.target, n.failureSummary])])).toEqual([]);
  expect(await drawer(page).evaluate(el => Array.from(el.querySelectorAll('.sim-drawer-body, [role=tabpanel]'))
    .every(node => node.scrollWidth <= node.clientWidth))).toBe(true);
  if (page.viewportSize()!.width <= 768) {
    expect(await drawer(page).locator('button:visible, input:visible, select:visible').evaluateAll(items =>
      items.filter(el => {
        const { width, height } = el.getBoundingClientRect();
        return Math.min(width, height) < 44;
      }).map(el => el.outerHTML))).toEqual([]);
  }
}

async function addModifier(dialog: Locator, name: string, configure?: (form: Locator) => Promise<void>) {
  await button(dialog, '+ Add Modifier').click();
  const form = dialog.getByRole('form', { name: 'Modifier editor' });
  await button(form, name).click();
  if (configure) await configure(form);
  await button(form, 'Add modifier').click();
  await expect(form).toBeHidden();
}

for (const [width, height] of [[1280, 800], [390, 844], [320, 568]]) {
  test.describe(width + 'px', () => {
    test.use({ viewport: { width, height } });
    test.beforeEach(async ({ page }) => { await page.goto('/#simulate'); });

    test('Rulesets reopens at the top after scrolling past the no-core hint', async ({ page }) => {
      const dialog = await open(page);
      await button(dialog, '★ Core Mechanic').click();
      await button(dialog, 'Save').click();
      await expect(dialog.getByText('No core mechanic. New mechanics start from defaults.', { exact: true })).toBeVisible();
      await button(dialog, '+ Add Modifier').click();
      const body = dialog.locator('.sim-drawer-body');
      await body.evaluate(el => { el.scrollTop = el.scrollHeight; });
      expect(await body.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
      await button(dialog, 'Close My Rulesets').click();
      await open(page);
      await expect.poll(() => body.evaluate(el => el.scrollTop)).toBe(0);
      await expect(dialog.getByLabel('Active ruleset')).toBeInViewport();
    });

    test('SIM-06 private drawer, one Core and inherited dice, target and modifiers', async ({ page }) => {
      if (width < 768) await expect(page.getByRole('navigation', { name: 'Mobile navigation' }).getByText('Rulesets')).toBeVisible();
      const dialog = await open(page);
      await expect(dialog.locator('a,button').filter({ hasText: /share|publish|community|public.link/i })).toHaveCount(0);
      await expect(button(dialog, /share|publish|community|public.link/i)).toHaveCount(0);
      const create = button(dialog, /New Mechanic/);
      await create.click();
      await dialog.getByLabel('Mechanic name').fill('To Hit');
      await dialog.getByLabel('Dice count').fill('1');
      await dialog.getByLabel('Dice type').selectOption('d20');
      await dialog.getByLabel('Roll mode').selectOption('keep_highest');
      await dialog.getByLabel('Target value').fill('13');
      await addModifier(dialog, 'Re-roll');
      const core = button(dialog, '★ Core Mechanic');
      await core.click();
      await expect(core).toHaveAttribute('aria-pressed', 'true');
      await button(dialog, 'Save').click();
      await expect(button(dialog, '✓ Saved')).toBeVisible();
      await expect(dialog.getByText('★ Core', { exact: true })).toHaveCount(1);
      await expect(dialog.getByText('To Hit', { exact: true }).locator('..')).toContainText('★ Core');
      await create.click();
      await expect(dialog.getByLabel('Mechanic name')).toHaveValue('');
      await expect(dialog.getByLabel('Dice count')).toHaveValue('1');
      await expect(dialog.getByLabel('Dice type')).toHaveValue('d20');
      await expect(dialog.getByLabel('Roll mode')).toHaveValue('keep_highest');
      await expect(dialog.getByLabel('Target (optional)')).toHaveValue('gte');
      await expect(dialog.getByLabel('Target value')).toHaveValue('13');
      await expect(button(dialog, 'Edit modifier Re-roll 1s')).toBeVisible();
      await expect(core).toHaveAttribute('aria-pressed', 'false');
      await button(dialog, 'Edit').first().click();
      await expect(dialog.getByLabel('Mechanic name')).toHaveValue('Attack Roll');
    });

    test('SIM-07 modifier chips, conditional triggers, save, reload, edit and remove', async ({ page }) => {
      const dialog = await open(page);
      await addModifier(dialog, 'Flat +/−', async form => {
        await form.getByLabel('Bonus').fill('-2');
        await form.getByLabel('Label (optional)').fill('Cover');
        await form.getByLabel('Board trigger').selectOption('near_terrain');
        await form.getByLabel('Terrain tag').fill('wall');
      });
      await addModifier(dialog, 'Extra dice', async form => {
        await form.getByLabel('Keep').selectOption('lowest');
        await form.getByLabel('Board trigger').selectOption('range_gt');
        await form.getByLabel('Range (inches)').fill('18');
      });
      await addModifier(dialog, 'Advantage / disadvantage');
      await addModifier(dialog, 'Re-roll');
      await addModifier(dialog, 'Exploding dice');
      await addModifier(dialog, 'Target shift');
      await addModifier(dialog, 'Auto-pass / fail');
      await button(dialog, 'Save').click();
      await page.reload();
      await open(page);
      const mods = (await saved(page))[0].mechanics[0].modifiers;
      expect(mods).toMatchObject([
        { type: 'flat_bonus', label: 'Cover', value: -2, trigger: { kind: 'near_terrain', tag: 'wall', withinInches: 1 } },
        { type: 'extra_dice', keep: 'lowest', trigger: { kind: 'range_gt', inches: 18 } },
        { type: 'advantage', keep: 'highest' }, { type: 'reroll', condition: 'ones' },
        { type: 'exploding', on: 'max' }, { type: 'target_shift', delta: -1 },
        { type: 'auto_pass_fail', outcome: 'pass', onNatural: 6 },
      ]);
      await expect(button(dialog, /Remove modifier/)).toHaveCount(7);
      await expect(dialog.getByText('Near wall ≤ 1"')).toBeVisible();
      await expect(dialog.getByText('Range > 18"')).toBeVisible();
      await button(dialog, /Edit modifier Cover/).click();
      await dialog.getByLabel('Bonus', { exact: true }).fill('-1');
      await button(dialog, 'Update modifier').click();
      await button(dialog, /Remove modifier Re-roll/).click();
      await button(dialog, 'Save').click();
      await expect(button(dialog, /Remove modifier/)).toHaveCount(6);
      const updated = (await saved(page))[0].mechanics[0].modifiers;
      expect(updated[0]).toMatchObject({ id: mods[0].id, value: -1 });
      expect(updated).toHaveLength(6);
    });

    test('SIM-08 numbered teams, presets and Test → setup rail', async ({ page }) => {
      const dialog = await open(page);
      await dialog.getByRole('tab', { name: /Units & Gear/ }).click();
      for (const [team, unit] of [['A', 'Rifleman'], ['B', 'Breacher']]) {
        const roster = dialog.getByRole('region', { name: 'Team ' + team });
        await expect(roster.getByText('3× ' + unit)).toBeVisible();
        await expect(roster.getByRole('group', { name: 'Unit tokens' }).locator('span')).toHaveText(['1', '2', '3']);
      }
      await dialog.getByRole('tab', { name: /Win Conditions/ }).click();
      await expect(dialog.getByText(/Phase 2/i)).toHaveCount(0);
      await expect(dialog.getByText(/Full Skirmish/)).toBeVisible();
      await dialog.getByRole('tab', { name: /Mechanics/ }).click();
      await button(dialog, 'Test →').click();
      await expect(dialog).toBeHidden();
      const steps = page.getByRole('region', { name: '3 · Test Sequence' }).getByRole('listitem');
      await expect(steps).toBeInViewport();
      await expect(steps.getByText('Attack Roll')).toBeVisible();
      await expect(steps.getByText('2d6 sum ≥ 7')).toBeVisible();
      await open(page);
      await button(dialog, 'Test →').click();
      await page.reload();
      await expect(steps).toHaveCount(2);
    });

    test('SIM-06..08 keyboard navigation, focus return and axe on each tab and modifier menu', async ({ page }) => {
      const dialog = await open(page);
      await audit(page);
      await button(dialog, '+ Add Modifier').click();
      await button(dialog, 'Flat +/−').click();
      await dialog.getByLabel('Board trigger').selectOption('near_terrain');
      await audit(page);
      await dialog.getByRole('tab', { name: /Mechanics/ }).press('ArrowRight');
      await expect(dialog.getByRole('tab', { name: /Units & Gear/ })).toBeFocused();
      await audit(page);
      await page.keyboard.press('ArrowRight');
      await expect(dialog.getByRole('tab', { name: /Win Conditions/ })).toBeFocused();
      await audit(page);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(trigger(page)).toBeFocused();
    });
  });
}

test('ruleset creation, empty defaults, confirmation, undo and roster editing', async ({ page }) => {
  await page.goto('/#board');
  const dialog = await open(page);
  await button(dialog, '+ New Ruleset').click();
  await page.getByLabel('Ruleset name').fill('Skirmish');
  await page.getByRole('button', { name: 'Create ruleset' }).click();
  await expect(dialog.getByText(/No mechanics yet/)).toBeVisible();
  await button(dialog, /New Mechanic/).click();
  await expect(dialog.getByLabel('Dice count')).toHaveValue('1');
  await expect(dialog.getByLabel('Target (optional)')).toHaveValue('none');
  await dialog.getByLabel('Mechanic name').fill('Defend');
  await button(dialog, 'Save').click();
  await button(dialog, 'Delete ruleset').click();
  await page.getByRole('dialog', { name: /Delete “Skirmish”/ }).getByRole('button', { name: 'Delete' }).click();
  await expect(dialog.getByText('Attack Roll', { exact: true })).toBeVisible();
  await button(dialog, 'Undo').click();
  await expect(dialog.getByText('Defend', { exact: true })).toBeVisible();
  await dialog.getByRole('tab', { name: /Units & Gear/ }).click();
  await button(dialog, 'Edit').first().click();
  await dialog.getByLabel('Unit name').fill('Scout');
  await dialog.getByLabel('Count', { exact: true }).fill('2');
  await button(dialog, 'Save unit').click();
  await expect(dialog.getByText('2× Scout')).toBeVisible();
  await dialog.getByRole('tab', { name: /Mechanics/ }).click();
  await button(dialog, 'Test →').click();
  await expect(page).toHaveURL(/#simulate$/);
  await expect(page.getByRole('listitem').getByText('Defend')).toBeVisible();
});
