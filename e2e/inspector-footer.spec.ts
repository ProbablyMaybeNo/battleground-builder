import { test, expect } from '@playwright/test';
import { emptyBoard, makeStructure } from '../src/domain/model';

test('structure inspector actions stay readable at desktop and laptop widths', async ({ page }) => {
  const board = emptyBoard();
  board.structures.push(makeStructure(board, 'building', { x: 2, y: 2, w: 10, d: 10 }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Toggle Canvas panel', exact: true }).click();
  await page.getByLabel('Import board file').setInputFiles({ name: 'structure.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(board)) });
  await page.getByRole('button', { name: 'Close Board settings', exact: true }).click();
  await page.getByRole('button', { name: 'Toggle Camera panel', exact: true }).click();
  await page.getByRole('button', { name: 'Top down', exact: true }).click();
  await page.getByRole('button', { name: 'Close Camera', exact: true }).click();
  await page.mouse.click(540, 250);
  await page.getByRole('button', { name: 'Wall', exact: true }).click();

  for (const [width, height] of [[1440, 900], [1024, 768]]) {
    await page.setViewportSize({ width, height });
    const finish = page.getByRole('button', { name: 'Finish placing', exact: true });
    const duplicate = page.getByRole('button', { name: 'Duplicate', exact: true });
    const remove = page.getByRole('button', { name: 'Delete', exact: true });
    const [a, b, c] = await Promise.all([finish.boundingBox(), duplicate.boundingBox(), remove.boundingBox()]);
    expect(a && b && c).toBeTruthy();
    expect(a!.width).toBeGreaterThan(b!.width * 1.8);
    expect(b!.y).toBeGreaterThan(a!.y + a!.height - 1);
    expect(c!.y).toBe(b!.y);
    expect(c!.x).toBeGreaterThan(b!.x + b!.width - 1);
    for (const button of [finish, duplicate, remove]) {
      await expect(button).toBeVisible();
      expect(await button.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)).toBe(true);
    }
    if (width === 1024) await page.screenshot({ path: 'test-results/inspector-footer-1024.png' });
  }
});
