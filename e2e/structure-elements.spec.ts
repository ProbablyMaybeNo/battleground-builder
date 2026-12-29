import { test, expect } from '@playwright/test';
import { emptyBoard, makeStructure } from '../src/domain/model';

test('repeat-place openings, shorten a wall, and populate suggested openings', async ({ page }) => {
  const board = emptyBoard();
  const structure = makeStructure(board, 'building', { x: 2, y: 2, w: 10, d: 10 });
  board.structures.push(structure);
  await page.goto('/');
  await page.getByRole('button', { name: 'Toggle Canvas panel', exact: true }).click();
  await page.getByLabel('Import board file').setInputFiles({ name: 'structure.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(board)) });
  await page.getByRole('button', { name: 'Close Board settings', exact: true }).click();
  await page.getByRole('button', { name: 'Toggle Camera panel', exact: true }).click();
  await page.getByRole('button', { name: 'Top down', exact: true }).click();
  await page.getByRole('button', { name: 'Close Camera', exact: true }).click();
  await page.mouse.click(540, 250);
  const current = () => page.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.draft.v1')!));

  await page.getByRole('button', { name: 'Window', exact: true }).click();
  await page.mouse.click(530, 242);
  await page.mouse.click(600, 242);
  expect((await current()).elements).toHaveLength(2);
  await expect(page.getByRole('button', { name: 'Finish placing', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Finish placing', exact: true }).click();

  await page.getByRole('button', { name: 'Add Elements', exact: true }).click();
  expect((await current()).elements.length).toBeGreaterThan(2);
  const count = (await current()).elements.length;
  await page.getByRole('button', { name: 'Add Elements', exact: true }).click();
  expect((await current()).elements).toHaveLength(count);

  await page.getByRole('button', { name: 'Inside building', exact: true }).click();
  await page.getByRole('button', { name: 'Wall', exact: true }).click();
  await page.getByRole('combobox', { name: 'Wall length mode' }).selectOption('custom');
  await page.getByRole('spinbutton', { name: 'Wall length', exact: true }).fill('3');
  await page.mouse.click(565, 278);
  const walls = (await current()).elements.filter((e: { type: string }) => e.type === 'wall');
  expect(walls).toHaveLength(1);
  expect(walls[0].width).toBe(3);
  expect(walls[0].autoLength).toBe(false);
});
