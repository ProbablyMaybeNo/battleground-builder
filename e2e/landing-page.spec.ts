import {expect,test} from '@playwright/test';

test('public landing page shows the product and app screenshots',async({page})=>{
  await page.goto('/landing/index.html');
  await expect(page.getByRole('heading',{name:/Build boards\./})).toBeVisible();
  await expect(page.getByText(/Explore every feature for free/)).toBeVisible();
  const screenshots=page.locator('img[src^="/landing/"]');
  await expect(screenshots).toHaveCount(4);
  for (const screenshot of await screenshots.all()) {
    await screenshot.scrollIntoViewIfNeeded();
    await expect(screenshot).toHaveJSProperty('naturalWidth',1440);
  }
});

test('sign-in deep link opens the account sign-in form',async({page})=>{
  await page.goto('/?account=sign-in');
  await expect(page.getByRole('dialog',{name:'Sign in'})).toBeVisible();
  await expect(page.getByLabel('Email')).toBeVisible();
});
