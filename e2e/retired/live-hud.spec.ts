import { openLoad } from './panels';
import { test, expect, type Page } from '@playwright/test';

async function project(page: Page, point: number[]) {
  return page.evaluate(async (p) => {
    const { _roots } = await import('/node_modules/.vite/deps/@react-three_fiber.js');
    const root = _roots.get(document.querySelector('canvas')).store.getState();
    const v = root.camera.position.clone().set(...p).project(root.camera);
    const r = root.gl.domElement.getBoundingClientRect();
    return { x: r.left + (v.x + 1) * r.width / 2, y: r.top + (1 - v.y) * r.height / 2 };
  }, point);
}

async function startDemo(page: Page) {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Battle', exact: true }).click();
  await openLoad(page, 'demos');
  await page.getByRole('button', { name: 'Run demo battle', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Combat controls', exact: true })).toBeVisible();
}

test('end turn and the main actions stay on screen at 1280 and 800', async ({ page }) => {
  await startDemo(page);
  for (const width of [1280, 800]) {
    await page.setViewportSize({ width, height: 800 });
    for (const name of ['End turn', 'Move', 'Ranged attack']) {
      const box = await page.getByRole('button', { name, exact: true }).boundingBox();
      expect(box, name).toBeTruthy();
      expect(box!.y).toBeGreaterThanOrEqual(0);
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.y + box!.height).toBeLessThanOrEqual(800);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
    }
  }
});

test('move is a board pick then confirm, and end turn hands off to the other team', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await startDemo(page);
  await expect.poll(async () => page.evaluate(async () => {
    const { useBattle } = await import('/src/state/battle.ts');
    return useBattle.getState().selectedId;
  })).toBeTruthy();
  await page.getByRole('button', { name: 'Move', exact: true }).click();
  const point = await project(page, [6, 0.2, 10]);
  await page.mouse.click(point.x, point.y);
  const confirm = page.getByRole('button', { name: 'Confirm', exact: true });
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await expect.poll(async () => page.evaluate(async () => {
    const { useCombat } = await import('/src/state/combat.ts');
    const position = useCombat.getState().runtime!.setup.units[0].position;
    return position ? Math.hypot(position.x - 6, position.y - 10) : 99;
  })).toBeLessThan(1.25);
  await page.getByRole('button', { name: 'End turn', exact: true }).click();
  await expect(page.getByTestId('active-team')).toContainText('Amber Raiders');
  await expect(page.getByTestId('unit-card-team')).toHaveText('Amber Raiders');
});

test('a disabled action shows a reason, the log hides ids, and danger actions are confirmed', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await startDemo(page);
  const active = page.getByLabel('Active unit', { exact: true });
  const enemy = await active.locator('option', { hasText: 'Raider' }).first().getAttribute('value');
  await active.selectOption(enemy!);
  await expect(page.getByTestId('action-reason')).toContainText(/not this unit/);
  const feed = page.getByRole('complementary', { name: 'Live battle feed' });
  await expect(feed).not.toContainText(/[0-9a-f]{8}-[0-9a-f]{4}-/);
  await expect(feed).not.toContainText(/\.team\b/);
  const end = await page.getByRole('button', { name: 'End turn', exact: true }).boundingBox();
  await page.getByText('Battle menu', { exact: true }).click();
  const danger = page.getByRole('button', { name: 'End battle', exact: true });
  const dangerBox = await danger.boundingBox();
  expect(Math.abs((dangerBox?.y ?? 0) - (end?.y ?? 0))).toBeGreaterThan(40);
  await danger.click();
  await expect(page.getByRole('dialog', { name: 'End this battle now?' })).toBeVisible();
  await page.getByRole('button', { name: 'Keep playing', exact: true }).click();
  await expect(page.getByRole('button', { name: 'End turn', exact: true })).toBeVisible();
});

test('side tabs reach the log and the more pane, and teams differ without colour', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await startDemo(page);
  await expect(page.locator('.unit-ring-solid').first()).toBeVisible();
  await expect(page.locator('.unit-ring-dashed').first()).toBeVisible();
  await expect(page.getByTestId('unit-number').first()).toBeVisible();
  await page.getByRole('tab', { name: 'More', exact: true }).click();
  await expect(page.getByText('Automated players', { exact: true })).toBeVisible();
  await page.screenshot({ path: 'verification/m5/hud-more-1440x900.png', animations: 'disabled' });
  await page.getByRole('tab', { name: 'Log', exact: true }).click();
  await page.getByText(/Full event log/).click();
  await expect(page.getByRole('region', { name: 'Battle events', exact: true })).toBeVisible();
  await page.screenshot({ path: 'verification/m5/hud-1440x900.png', animations: 'disabled' });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.screenshot({ path: 'verification/m5/hud-1280x800.png', animations: 'disabled' });
  await page.locator('.board-canvas').evaluate(element => { (element as HTMLElement).style.filter = 'grayscale(1)'; });
  await page.screenshot({ path: 'verification/m5/hud-greyscale.png', animations: 'disabled' });
});

test('a saved runtime resumes in the HUD', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    const { showcaseBattle } = await import('/src/simulation/showcaseBattle.ts');
    localStorage.setItem('nexus.battle.runtime.v1', JSON.stringify(showcaseBattle()));
  });
  await page.reload();
  await page.getByRole('tab', { name: 'Battle', exact: true }).click();
  await page.getByRole('button', { name: 'Resume saved battle', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Combat controls', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'End turn', exact: true })).toBeVisible();
  await expect(page.getByTestId('active-team')).toContainText('Cyan Wardens');
});

test('a live battle stays available as a simulation source', async ({page}) => {
  await startDemo(page);
  const snapshot = () => page.evaluate(async () => {
    const {useCombat}=await import('/src/state/combat.ts');
    const runtime=useCombat.getState().runtime;
    return [runtime?.id,runtime?.round,runtime?.events.length];
  });
  const before=await snapshot();
  await page.getByText('Battle menu',{exact:true}).click();
  await page.getByRole('button',{name:'Load or simulate',exact:true}).click();
  await expect(page).toHaveURL(/#battle\/load\/batches$/);
  await page.getByText('Create a batch',{exact:true}).click();
  await expect(page.getByRole('button',{name:'Save new batch',exact:true})).toBeEnabled();
  expect(await snapshot()).toEqual(before);
  await page.getByRole('button',{name:'Back to live battle',exact:true}).click();
  await expect(page.getByRole('region',{name:'Combat controls',exact:true})).toBeVisible();
  expect(await snapshot()).toEqual(before);
});

test('the compact battle keeps Reset view and the rail controls clickable', async ({page}) => {
  await page.setViewportSize({width:760,height:900});
  await startDemo(page);
  await page.getByRole('button',{name:'Reset to isometric view',exact:true}).click({trial:true});
  for (const width of [760,960,1050,1279]) {
    await page.setViewportSize({width,height:900});
    for (const control of [
      page.getByRole('button',{name:/^(Expand|Collapse) battle side panel$/}),
      page.getByRole('tab',{name:'More',exact:true}),
    ]) {
      const box=await control.boundingBox();
      expect(box!.x+box!.width+4).toBeLessThanOrEqual(width);
    }
  }
});
