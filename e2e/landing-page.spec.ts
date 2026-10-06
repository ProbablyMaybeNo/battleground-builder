import {expect,test} from '@playwright/test';

test('public landing page shows the product and app screenshots',async({page})=>{
  await page.goto('/landing/index.html');
  await expect(page.getByRole('heading',{name:/Build boards\./})).toBeVisible();
  await expect(page.getByText(/Private beta in progress/)).toBeVisible();
  const screenshots=page.locator('img[src^="/landing/"]');
  await expect(screenshots).toHaveCount(4);
  for (const screenshot of await screenshots.all()) {
    await screenshot.scrollIntoViewIfNeeded();
    await expect(screenshot).toHaveJSProperty('naturalWidth',1440);
  }
});
