import { test, expect } from '@playwright/test';
import { emptyBoard } from '../src/domain/model';

test('board ruler labels follow the six-inch major grid on both axes', async ({ page }) => {
  await page.addInitScript(board => sessionStorage.setItem('nexus.board.draft.v1', JSON.stringify(board)), emptyBoard());
  await page.goto('/');
  await expect(page.locator('.ruler-label')).toHaveText(['06', '12', '18', '24', '30', '06', '12', '18', '24', '30']);
});
