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
  await expect(page.getByRole('link',{name:/ENTER THE WORKSPACE/})).toHaveAttribute('href','https://app.battlegroundbuilder.com/?account=sign-in');
  await expect(page.getByRole('link',{name:/Explore the board editor/})).toHaveAttribute('href','https://app.battlegroundbuilder.com/?account=sign-in');
});

test('sign-in deep link opens the account sign-in form',async({page})=>{
  await page.goto('/?account=sign-in');
  await expect(page.getByRole('dialog',{name:'Sign in'})).toBeVisible();
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByText(/Google sign-in is not set up yet/)).toBeVisible();
});
