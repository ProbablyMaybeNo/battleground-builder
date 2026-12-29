import { expect, test, type Page } from '@playwright/test';

const boardData = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('nexus.board.draft.v1')!));
async function rightClickBoard(page: Page, xFraction: number, yFraction: number) {
  const box = await page.getByTestId('board-canvas').boundingBox();
  if (!box) throw new Error('Board canvas is not visible.');
  await page.mouse.click(box.x + box.width * xFraction, box.y + box.height * yFraction, { button: 'right' });
}

test('pre-built buildings preview and place complete templates with story controls', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Toggle Canvas panel', exact: true }).click();
  await page.getByText('New board · dimensions', { exact: true }).click();
  await page.getByRole('button', { name: 'Create blank board', exact: true }).click();
  await page.getByRole('button', { name: 'Close Board settings', exact: true }).click();
  await page.getByRole('button', { name: 'Toggle Camera panel', exact: true }).click();
  await page.getByRole('button', { name: 'Top down', exact: true }).click();
  await page.getByRole('button', { name: 'Close Camera', exact: true }).click();

  await page.getByRole('button', { name: 'Toggle Structures panel', exact: true }).click();
  await page.getByRole('combobox', { name: 'Pre-built building' }).selectOption('basic');
  await expect(page.getByText('Preview · Right-click to place', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Close Structures', exact: true }).click();
  await rightClickBoard(page, .36, .42);

  let data = await boardData(page);
  expect(data.structures).toHaveLength(1);
  expect(data.structures[0]).toMatchObject({ name: 'Building Basic 01', floors: 1, parts: [{ x: 0, y: 0, w: 6, d: 6 }] });
  expect(data.elements.filter((element: { type: string }) => element.type === 'doorway')).toHaveLength(4);
  expect(data.elements.filter((element: { type: string }) => element.type === 'window')).toHaveLength(8);
  await expect(page.getByText('Right-drag to build · Left-drag to orbit', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Toggle Structures panel', exact: true }).click();
  await page.getByRole('combobox', { name: 'Pre-built building' }).selectOption('l-shape');
  await page.getByRole('spinbutton', { name: 'Stories' }).fill('3');
  await page.getByRole('spinbutton', { name: 'Stories' }).press('Enter');
  await page.getByRole('button', { name: 'Close Structures', exact: true }).click();
  await rightClickBoard(page, .68, .64);
  data = await boardData(page);
  expect(data.structures).toHaveLength(2);
  expect(data.structures[1]).toMatchObject({ floors: 3, height: 9, parts: [{ x: 0, y: 0, w: 8, d: 3 }, { x: 0, y: 3, w: 3, d: 5 }] });
  expect(data.elements.filter((e: { parentId: string; type: string }) => e.parentId === data.structures[1].id && e.type === 'doorway')).toHaveLength(2);
  expect(data.elements.filter((e: { parentId: string; type: string }) => e.parentId === data.structures[1].id && e.type === 'window')).toHaveLength(15);
  const upperDoors = data.elements.filter((e: { floor: number; parentId: string; type: string }) => e.parentId === data.structures[1].id && e.type === 'doorway' && e.floor > 1);
  expect(upperDoors).toHaveLength(0);
  const access = data.elements.filter((e: { floor: number; parentId: string; placement: string; type: string }) => e.parentId === data.structures[1].id && e.type === 'access');
  expect(access.map((e: { floor: number }) => e.floor)).toEqual([1, 2, 3]);
  expect(access.every((e: { x: number; y: number; placement: string }) => e.placement === 'interior' && e.x === access[0].x && e.y === access[0].y)).toBe(true);
});
