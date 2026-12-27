import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { emptyBoard, sampleBoard } from '../src/domain/model';

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
const drawers = [
  { row: /^Team A/, name: 'Team A · Set Up Roster' },
  { row: /^Team B/, name: 'Team B · Set Up Roster' },
  { row: /^Turn & Actions/, name: 'Turn & Actions' },
  { row: /^Objectives & VP/, name: 'Objective Rules' },
  { row: /^Win & Fairness/, name: 'Win & Fairness' },
];

async function audit(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa', 'best-practice']).analyze();
  expect(violations.map(v => [v.id, v.nodes.map(n => [n.target, n.failureSummary])])).toEqual([]);
}

async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 25 && !await target.evaluate(el => el.matches(':focus')); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
  await expect(target).toBeInViewport();
}

async function checkLayout(page: Page, root: Locator, containers: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  // The app shell clips overflow, so check nested scrollers and cards independently.
  expect(await root.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  const overflow = await root.locator(containers).evaluateAll(nodes => nodes
    .filter(el => el.scrollWidth > el.clientWidth).map(el => [el.className, el.scrollWidth, el.clientWidth]));
  expect(overflow).toEqual([]);
  if (page.viewportSize()!.width >= 1024) return;
  const controls = root.locator('button:visible, input:visible, select:visible, summary:visible, label:visible');
  const issues = await controls.evaluateAll(nodes => nodes.flatMap(el => {
    const { width, height, left, right } = el.getBoundingClientRect();
    const font = parseFloat(getComputedStyle(el).fontSize);
    // Projected board markers have fractional translations in the 3D preview.
    if (Number(height.toFixed(3)) >= 44 && Number(width.toFixed(3)) >= 44 && left >= 0 && right <= innerWidth &&
        (!el.matches('input,select') || font >= 16)) return [];
    return [{ control: el.getAttribute('aria-label') || el.textContent || el.outerHTML, width, height, left, right, font }];
  }));
  expect(issues).toEqual([]);
}

async function openSetup(page: Page) {
  const board = emptyBoard(36, 24);
  board.name = 'Relay';
  const base = sampleBoard().markers[0];
  board.markers = (['objective', 'objective', 'terminal', 'terminal'] as const).map((type, i) =>
    ({ ...base, type, id: 'marker-' + i, x: 6 + 7 * i, y: i % 2 ? 16 : 5 }));
  await page.addInitScript(board => {
    localStorage.setItem('bgb.simulate.boards.v1', JSON.stringify([
      { id: 'relay', source: 'local', name: board.name, board, savedAt: '2026-12-01T00:00:00Z' },
    ]));
  }, board);
  await page.goto('/#simulate');
  await button(page, 'Full Skirmish').press('Enter');
  await expect(page.locator('.sk-marker')).toHaveCount(4);
  await page.evaluate(() => document.fonts.ready);
}

for (const viewport of [{ width: 390, height: 844 }, { width: 320, height: 568 }, { width: 1280, height: 800 }]) {
  const mobile = viewport.width < 1024;
  test.describe(`${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport });
    test.beforeEach(async ({ page }) => openSetup(page));

    test('setup, keyboard navigation and all five drawers', async ({ page }) => {
      const workspace = page.locator('.sim-workspace');
      const run = button(page, 'Run 100 Matches');
      await expect(run).toBeEnabled();
      await expect(run).toBeInViewport({ ratio: 1 });
      const footer = (await page.locator('.sim-run').boundingBox())!;
      const bottom = mobile ? (await page.locator('.sim-bottom').boundingBox())!.y : viewport.height;
      expect(footer.y + footer.height).toBeLessThanOrEqual(bottom);
      if (!mobile) expect(await page.locator('.sim-rail').evaluate(el => el.scrollHeight <= el.clientHeight)).toBe(true);
      await checkLayout(page, workspace, '.sim-setup-content, .sim-rail, .sim-run, .sk-roles, .sk-matchup, .sk-rules');
      await audit(page);

      for (const { row, name } of drawers) await test.step(name, async () => {
        const opener = button(page, row);
        await tabTo(page, opener);
        await page.keyboard.press('Enter');
        const drawer = page.getByRole('dialog', { name, exact: true });
        const close = button(page, 'Close ' + name);
        await expect(close).toBeFocused();
        await expect(drawer).toHaveAttribute('aria-modal', String(mobile));
        await drawer.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
        const box = (await drawer.boundingBox())!;
        if (mobile) {
          expect(box.x).toBe(0);
          expect(box.width).toBe(viewport.width);
          expect(box.y).toBeGreaterThan(44);
          expect(box.y + box.height).toBeCloseTo(bottom);
          await page.keyboard.press('Shift+Tab');
          await expect(drawer.locator('.sk-fields :focus')).toHaveCount(1);
          await page.keyboard.press('Tab');
          await expect(close).toBeFocused();
        } else {
          const rail = (await page.locator('.sim-rail').boundingBox())!;
          expect(box.x).toBe(rail.x + rail.width);
          expect(box.width).toBe(360);
          await expect(page.locator('dialog:modal')).toHaveCount(0);
        }
        await page.keyboard.press('Tab');
        await expect(drawer.locator('.sk-fields :focus')).toHaveCount(1);
        if (name === 'Turn & Actions') {
          await tabTo(page, button(page, 'Decrease Rounds'));
          for (let i = 0; i < 3; i++) await page.keyboard.press('Enter');
          await expect(drawer.getByRole('spinbutton', { name: 'Rounds' })).toBeFocused();
          await tabTo(page, drawer.locator('summary'));
          await page.keyboard.press('Enter');
          await expect(drawer.getByLabel('Difficult')).toBeVisible();
        }
        await checkLayout(page, drawer, '.sk-fields, .sk-stepper, header');
        await audit(page);
        const scrolled = await drawer.evaluate(el => { el.scrollTop = el.scrollHeight; return el.scrollTop; });
        if (name === 'Objective Rules' || name === 'Turn & Actions') expect(scrolled).toBeGreaterThan(0);
        await page.keyboard.press('Escape');
        await expect(drawer).toHaveCount(0);
        await expect(opener).toBeFocused();
        await page.keyboard.press('Space');
        await expect(close).toBeFocused();
        await expect(drawer).toHaveJSProperty('scrollTop', 0);
        await close.click();
        await expect(opener).toBeFocused();
        if (mobile) {
          await opener.click();
          await expect(close).toBeFocused();
          await page.mouse.click(viewport.width / 2, 24);
          await expect(drawer).toHaveCount(0);
          await expect(opener).toBeFocused();
        }
      });

      const last = button(page, /^Win & Fairness/);
      await last.scrollIntoViewIfNeeded();
      const section = (await last.boundingBox())!;
      expect(section.y + section.height).toBeLessThanOrEqual(footer.y);
      expect(await page.locator('.sim-run').boundingBox()).toEqual(footer);
      await expect(run).toBeInViewport({ ratio: 1 });
      if (mobile) {
        await page.keyboard.press('Tab');
        await expect(button(page, '10')).toBeFocused();
      }
      const marker = button(page, 'T2');
      await marker.press('Enter');
      const card = page.getByRole('region', { name: 'T2' });
      await expect(card).toBeFocused();
      await expect(card).toBeInViewport();
      await page.keyboard.press('Tab');
      await expect(card.getByLabel('Trigger')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(marker).toBeFocused();
    });

    test('Win Conditions list, preset editor and tie-breaker keyboard focus', async ({ page }) => {
      const rulesets = button(page, /^Rulesets/);
      await rulesets.press('Enter');
      const drawer = page.getByRole('dialog', { name: 'My Rulesets' });
      await tabTo(page, drawer.getByRole('tab', { name: /Mechanics/ }));
      await page.keyboard.press('End');
      await expect(drawer.getByRole('tab', { name: /Win Conditions/ })).toBeFocused();
      const containers = '.sim-drawer-body, .sim-tabs, [role=tabpanel]:visible, .sk-preset, .sk-preset-form, .sim-fields:visible';
      await checkLayout(page, drawer, containers);
      await audit(page);
      const edit = button(page, 'Edit Hold & Hack');
      await tabTo(page, edit);
      await page.keyboard.press('Enter');
      await expect(drawer.getByLabel('Preset name')).toBeFocused();
      await tabTo(page, button(page, 'Move Surviving HP up'));
      await page.keyboard.press('Enter');
      await expect(button(page, 'Move Surviving HP down')).toBeFocused();
      await checkLayout(page, drawer, containers);
      await audit(page);
      await tabTo(page, button(page, 'Cancel'));
      await page.keyboard.press('Enter');
      await button(page, 'Discard changes').press('Enter');
      await expect(edit).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(rulesets).toBeFocused();
    });

    test('10-match report, heatmap, replay, snapshots and export', async ({ page }) => {
      await button(page, '10').press('Enter');
      await button(page, 'Run 10 Matches').press('Enter');
      const report = page.locator('.sk-report');
      await expect(report.getByRole('heading', { name: 'Full Skirmish · 10 matches' })).toBeFocused();
      await expect(report.locator('.sk-scores')).toBeInViewport();
      await tabTo(page, button(page, 'Save Snapshot'));
      await page.keyboard.press('Enter');
      await expect(report.getByRole('group', { name: 'Skirmish snapshots' })).toBeVisible();
      await page.keyboard.press('Tab');
      await expect(button(page, 'Export CSV')).toBeFocused();
      const download = page.waitForEvent('download');
      await page.keyboard.press('Enter');
      expect((await download).suggestedFilename()).toMatch(/^skirmish-report-.*\.csv$/);
      if (mobile) {
        await tabTo(page, report.getByRole('combobox', { name: 'Heatmap layer' }));
        await expect(report.getByRole('combobox', { name: 'Heatmap layer' })).toBeFocused();
        await page.keyboard.press('ArrowDown');
      } else {
        await tabTo(page, button(page, 'Hits'));
        await page.keyboard.press('Enter');
      }
      await expect(report.locator('.heatmap-count')).toContainText('Hits');
      await tabTo(page, report.getByRole('slider', { name: 'Replay timeline' }));
      await page.keyboard.press('ArrowRight');
      await expect(report.getByRole('slider')).toHaveValue('1');
      await button(page, 'Step Back').press('Enter');
      await expect(report.getByRole('slider')).toBeFocused();
      await expect(report.getByRole('slider')).toHaveValue('0');
      await tabTo(page, report.locator('.sk-snapshots summary'));
      await page.keyboard.press('Enter');
      await tabTo(page, button(page, /^Load snapshot/));
      const parts = '.sk-report, .report-summary, .heatmap-controls, .sk-replay, .sim-report, .report-card, .report-line, .sk-markers';
      await checkLayout(page, page.locator('.sim-workspace'), parts);
      await audit(page);
      await page.keyboard.press('Enter');
      await expect(button(page, 'Close snapshot')).toBeVisible();
      await checkLayout(page, page.locator('.sim-workspace'), parts);
      await button(page, 'Edit Setup').press('Enter');
      await expect(page.getByRole('heading', { name: 'Simulation setup' })).toBeFocused();
    });
  });
}
