import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { emptyBoard, makeStructure, sampleBoard } from '../src/domain/model';

const boardKey = 'nexus.board.saved.v1';
const saved = 'bgb.simulate.boards.v1';
const rulesets = (page: Page) => page.getByRole('button', { name: /^Rulesets/ });
const drawer = (page: Page) => page.getByRole('dialog', { name: 'My Rulesets' });

test('SIM-01 two workspaces, clean redirects and legacy storage preservation', async ({ page }) => {
  const data = {
    'nexus.manual-mechanics.v1': '[]', 'nexus.game-system.v1': '{"kept":true}',
    'nexus.battle.runtime.v1': 'runtime', 'nexus.battle.setup.v1': 'setup',
    'nexus.battle.runtime.v1.previous': 'previous', [boardKey]: JSON.stringify(emptyBoard()),
  };
  await page.addInitScript(values => {
    localStorage.setItem('bgb.ui.last-workspace.v1', '"mechanics"');
    for (const [key, value] of Object.entries(values)) sessionStorage.setItem(key, value);
  }, data);
  await page.goto('/');
  await expect(page).toHaveURL(/#board$/);
  const tabs = page.getByRole('tablist', { name: 'Workspaces' }).getByRole('tab');
  await expect(tabs).toHaveCount(2);
  await expect(tabs.nth(0)).toHaveAccessibleName('Board');
  await expect(tabs.nth(0)).toHaveAttribute('aria-current', 'page');
  await expect(tabs.nth(1)).toHaveAccessibleName('Simulations');
  await expect(rulesets(page)).toHaveAccessibleName('Rulesets');
  await expect(page.locator('.board-layer [data-theme="simulate-v2"]')).toHaveCount(0);
  for (const hash of ['library', 'mechanics', 'battle', 'mechanics/foo', 'library/units/1', 'battle/setup', 'unknown']) {
    await page.evaluate(hash => { location.hash = hash; }, hash);
    await expect(page).toHaveURL(/#simulate$/);
    await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
  }
  await page.goto('/#simulate/report');
  await expect(page).toHaveURL(/#simulate\/report$/);
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
  expect(await page.evaluate(keys => Object.fromEntries(keys.map(k => [k, sessionStorage.getItem(k)])), Object.keys(data))).toEqual(data);
});

test('SIM-02 Mechanic Test is the default and Full Skirmish is switchable', async ({ page }) => {
  await page.goto('/#simulate');
  await expect(page.getByRole('button', { name: 'Mechanic Test' })).toHaveAttribute('aria-pressed', 'true');
  const skirmish = page.getByRole('button', { name: /Full Skirmish/ });
  await expect(skirmish).toBeVisible();
  await expect(skirmish).toBeEnabled();
  await expect(skirmish).toHaveAttribute('aria-pressed', 'false');
  await skirmish.click();
  await expect(skirmish).toHaveAttribute('aria-pressed', 'true');
  const mechanic = page.getByRole('button', { name: 'Mechanic Test' });
  await expect(mechanic).toHaveAttribute('aria-pressed', 'false');
  await mechanic.click();
  await expect(mechanic).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Run simulations' })).toBeEnabled();
});

test('SIM-03 saved board list, keyboard selection and isolated read-only 3D scene', async ({ page }) => {
  const legacy = emptyBoard(24, 18);
  legacy.name = 'Outpost 9';
  const marker = sampleBoard().markers[0];
  legacy.markers = [{ ...marker, x: 3, y: 3 }, { ...marker, id: 'second', x: 14, y: 7 },
    { ...marker, id: 'terminal', type: 'terminal', x: 12, y: 12 }];
  legacy.structures = [makeStructure(legacy, 'building', { x: 10, y: 7, w: 4, d: 4 })];
  const raw = JSON.stringify(legacy);
  await page.addInitScript(({ key, raw }) => sessionStorage.setItem(key, raw), { key: boardKey, raw });
  await page.goto('/#board');
  await page.getByRole('button', { name: 'Toggle Canvas panel' }).click();
  await page.getByLabel('Board name').fill('New board');
  await page.keyboard.press('Tab');
  // In the configured CI run the toolbar is reserved for the separate account save test.
  if (process.env.VITE_SUPABASE_URL) {
    await page.evaluate(async () => (await import('/src/state/editor.ts')).useEditor.getState().save());
  } else {
    await page.getByRole('button', { name: 'Save board', exact: true }).click();
  }
  await page.keyboard.press('Control+a');
  await page.getByRole('tab', { name: 'Simulations' }).click();
  const trigger = page.getByRole('button', { name: /^Saved board:/ });
  await expect(trigger).toHaveAccessibleName(/New board/);
  await trigger.press('ArrowDown');
  const options = page.getByRole('listbox', { name: 'Saved boards' }).getByRole('option');
  await expect(options).toHaveCount(2);
  await expect(options.first()).toHaveAccessibleName('New board · 36" × 36" · 1 obj (O1) · 0 term');
  await expect(options.last()).toHaveAccessibleName('Outpost 9 · 24" × 18" · 2 obj (O1–O2) · 1 term (T1)');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await trigger.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(trigger).toBeFocused();
  await expect(page.getByText('Automated · No manual moves')).toBeVisible();
  const preview = page.getByTestId('board-preview');
  await expect(preview.locator('canvas')).toBeVisible();
  await expect(preview.getByText('24 IN / X')).toBeAttached();
  await expect(preview.getByTestId('token-symbol')).toHaveText(['O1', 'O2', 'T1']);
  const snapshot = () => page.evaluate(async key => {
    const { board, selected, mode, revision, cameraOrientation, cursor } = (await import('/src/state/editor.ts')).useEditor.getState();
    return { board, selected, mode, revision, cameraOrientation, cursor, entries: localStorage.getItem(key) };
  }, saved);
  const before = await snapshot();
  expect(before.board.name).toBe('New board');
  expect(before.selected.length).toBeGreaterThan(0);
  const bounds = (await preview.boundingBox())!;
  const x = bounds.x + bounds.width / 2, y = bounds.y + bounds.height / 2;
  const position = () => preview.getByTestId('token-symbol').first().boundingBox();
  const start = await position();
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 55, y + 40, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => (await position())!.x).toBeGreaterThan(start!.x + 30);
  const panned = await position();
  await page.mouse.wheel(0, -300);
  await expect.poll(async () => (await position())!.y).not.toBe(panned!.y);
  for (const key of ['b', 'p', 'Delete', 'ArrowLeft', 'Escape']) await page.keyboard.press(key);
  await expect(preview.locator('.inspector-leader,.dimension-label,.marquee,.chosen,.cube-actions,.hover-label')).toHaveCount(0);
  await expect(page.locator('.inspector,.canvas-quick-tools,.rail')).toHaveCount(0);
  expect(await snapshot()).toEqual(before);
  expect(await page.evaluate(key => sessionStorage.getItem(key), boardKey)).toBe(raw);
  await trigger.click();
  await options.first().click();
  await expect(preview.getByText('36 IN / X')).toBeAttached();
});

test('SIM-04 empty list opens Board Builder', async ({ page }) => {
  await page.goto('/#simulate');
  await expect(page.getByText('Sample board ·', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Open Board Builder' }).click();
  await expect(page).toHaveURL(/#board$/);
  await expect(page.getByRole('navigation', { name: 'Board tools' })).toBeVisible();
});

test('cold-start Full Skirmish fits all setup steps in the desktop rail', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/#simulate');
  await expect(page.getByText('Sample board ·', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Full Skirmish' }).click();
  const rail = page.locator('.sim-rail');
  const row = rail.getByRole('button', { name: /^Win & Fairness/ });
  await expect(row).toBeInViewport({ ratio: 1 });
  expect(await rail.evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0);
});

async function audit(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.filter(v => v.impact === 'critical' || v.impact === 'serious')
    .map(v => [v.id, v.nodes.map(n => [n.target, n.failureSummary])])).toEqual([]);
}

for (const width of [1280, 390, 320]) {
  test(`SIM-14 accessible shell and private drawer at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
    await page.goto('/#simulate');
    await expect(page.getByRole('heading', { name: 'Simulation setup' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (width <= 768) {
      const nav = page.getByRole('navigation', { name: 'Mobile navigation' });
      await expect(nav).toBeInViewport();
      const targets = nav.locator('button');
      await expect(targets).toHaveCount(3);
      for (const target of await targets.all()) {
        const rect = (await target.boundingBox())!;
        expect(Math.min(rect.width, rect.height)).toBeGreaterThanOrEqual(44);
      }
    }
    await expect(page.getByRole('button', { name: /share|publish|community|public link/i })).toHaveCount(0);
    await audit(page);
    await rulesets(page).click();
    const dialog = drawer(page);
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
    await expect(dialog).toHaveCSS('width', Math.min(width, 1040) + 'px');
    await expect(dialog.getByText('Private only')).toBeVisible();
    const close = dialog.getByRole('button', { name: /Close/ });
    await expect(close).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(dialog.getByRole('button', { name: /New Mechanic/ })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(close).toBeFocused();
    await audit(page);
    await page.keyboard.press('Escape');
    await expect(rulesets(page)).toBeFocused();
    await rulesets(page).click();
    await close.click();
    await expect(rulesets(page)).toBeFocused();
    if (width > 768) {
      await rulesets(page).click();
      await page.mouse.click(50, 300);
      await expect(dialog).toBeHidden();
      await expect(rulesets(page)).toBeFocused();
    }
  });
}

for (const [width, height] of [[1280, 800], [768, 1024], [390, 844], [320, 568]]) {
  test(`sample setup and reports, camera framing and accessibility at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/#simulate');
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    const preview = page.getByTestId('board-preview');
    const checkBoard = async () => {
      await expect(preview.locator('.ruler-label')).toHaveText(['06', '12', '18', '24', '30', '06', '12', '18', '24', '30']);
      await expect.poll(() => preview.evaluate(el => {
        const bounds = el.querySelector('canvas')!.getBoundingClientRect();
        const pill = el.parentElement!.querySelector('.sim-camera')!.getBoundingClientRect();
        return [...el.querySelectorAll('.ruler-label')].every(tick => {
          const r = tick.getBoundingClientRect();
          return r.width > 0 && r.left >= bounds.left && r.right <= bounds.right &&
            r.top >= bounds.top && r.bottom <= bounds.bottom && r.bottom < pill.top;
        });
      })).toBe(true);
      await expect(button('Reset camera view')).toHaveText('100%');
      const small = await page.locator('.sim-workspace *:visible').evaluateAll(nodes => nodes
        .filter(el => [...el.childNodes].some(n => n.nodeType === Node.TEXT_NODE && n.textContent?.trim()) &&
          parseFloat(getComputedStyle(el).fontSize) < 13).map(el => el.outerHTML));
      expect(small).toEqual([]);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([]);
    };
    for (const skirmish of [false, true]) {
      if (skirmish) await button('Full Skirmish').click();
      await checkBoard();
      await button('10').click();
      await button(skirmish ? 'Run 10 Matches' : 'Run 10').click();
      const report = page.locator('aside.sim-report');
      await expect(report).toHaveAttribute('tabindex', '0');
      await expect(report).toHaveAccessibleName(/balance report/i);
      await expect(page.locator('.report-summary button')).toHaveText(['Edit Setup', 'Re-run']);
      if (width >= 1024) expect((await report.boundingBox())!.x).toBeGreaterThanOrEqual(880);
      if (!skirmish) {
        await expect(report.locator('.spread,.inspect-picker')).toHaveCount(0);
        await expect(page.locator('select[aria-label="Inspect on Board"]')).toHaveCount(0);
        await expect(report.locator('tfoot')).toContainText('Net Outcome');
        await expect(report.locator('caption')).toContainText('Step-by-Step Funnel');
      }
      await checkBoard();
      await button('Zoom in').press('Enter');
      await expect(button('Reset camera view')).toHaveText('125%');
      await button('Rotate left').press('Enter');
      await button('Reset camera view').press('Enter');
      await expect(button('Reset camera view')).toHaveText('100%');
      await button('Edit Setup').click();
    }
  });
}

test('a cleared starter sequence stays empty across reload, navigation and mode changes', async ({ page }) => {
  await page.goto('/#simulate');
  const steps = page.locator('.sim-sequence li strong');
  const run = page.getByRole('button', { name: 'Run simulations' });
  await expect(steps).toHaveText(['Attack Roll']);
  await expect(run).toBeEnabled();
  await page.getByRole('button', { name: 'Remove step 1' }).click();
  await expect(run).toBeDisabled();
  await page.reload();
  await expect(run).toBeDisabled();
  await expect(steps).toHaveCount(0);
  await page.goto('/#simulate/report');
  await page.getByRole('button', { name: 'Open Setup' }).click();
  await expect(run).toBeDisabled();
  await expect(steps).toHaveCount(0);
  await page.getByRole('button', { name: 'Full Skirmish' }).click();
  await page.getByRole('button', { name: 'Mechanic Test' }).click();
  await expect(run).toBeDisabled();
  await expect(steps).toHaveCount(0);
});

test('mobile starter setup explains the sample and links to Board Builder', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#simulate');
  await expect(page.getByText('Sample board ·', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Open Board Builder' }).click();
  await expect(page).toHaveURL(/#board$/);
});

test('mechanic test waits for account boards before allowing a run', async ({ page }) => {
  await page.route('**/src/account/useAccountEmail.ts', route => route.fulfill({
    contentType: 'application/javascript', body: "export function useAccountEmail() { return 'player@example.test'; }",
  }));
  await page.route('**/src/state/simulateBoards.ts', route => route.fulfill({
    contentType: 'application/javascript',
    body: `export * from '/src/state/simulateBoards.ts?actual';
      export function accountBoards() {
        return new Promise(resolve => window.addEventListener('boards-ready', () => resolve([]), { once: true }));
      }`,
  }));
  await page.goto('/#simulate');
  const run = page.getByRole('button', { name: 'Run simulations' });
  await expect(run).toBeDisabled();
  await expect(run).toHaveAccessibleDescription('Loading saved boards…');
  await page.evaluate(() => window.dispatchEvent(new Event('boards-ready')));
  await expect(run).toBeEnabled();
});

test('failed default mechanic test names the retry quantity', async ({ page }) => {
  await page.route('**/src/simulation/simulateV2/engine.ts', route => route.fulfill({
    contentType: 'application/javascript',
    body: `export * from '/src/simulation/simulateV2/engine.ts?actual';
      export function runSimulation() { throw Error('Test failure'); }`,
  }));
  await page.goto('/#simulate');
  const run = page.locator('.sim-start');
  await expect(run).toHaveAccessibleName('Run simulations');
  await run.click();
  await expect(run).toHaveAccessibleName('Try again 100');
});
