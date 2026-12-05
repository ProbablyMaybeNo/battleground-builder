import { expect, test } from '@playwright/test';
import {SIDE_PANELS,closeFieldGuide,openFieldGuide,panelToggle} from './panels';

for (const width of [1440, 1024]) {
  test(`panel navigation and demo recovery have no browser errors at ${width}`, async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(`page: ${error.message}`));
    page.on('console', message => {
      if (message.type() === 'error') errors.push(`console: ${message.text()}`);
    });
    page.on('response', response => {
      if (response.status() >= 400) errors.push(`HTTP ${response.status()}: ${response.url()}`);
    });
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.locator('canvas')).toBeVisible();

    for (const name of SIDE_PANELS) {
      await panelToggle(page,name).click();
      await expect(page.locator('.side-panel :is(.panel-content, .lib-body)')).toBeVisible();
    }
    // The Field Guide is the Help drawer, not a side panel.
    await openFieldGuide(page);
    await closeFieldGuide(page);
    await page.getByRole('tab',{name:'Battle',exact:true}).click();

    await page.getByText('Demos and saved battles',{exact:true}).click();
    await page.getByRole('button', { name: 'Run demo battle', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Combat controls', exact: true })).toBeVisible();
    await page.getByRole('tab',{name:'Board',exact:true}).click();
    await expect(page.getByRole('button', { name: /^Build(?: B)?$/, exact: true })).toBeDisabled();
    await page.getByRole('tab',{name:'Battle',exact:true}).click();
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await page.reload();
    await page.getByRole('tab',{name:'Battle',exact:true}).click();
    await page.getByText('Demos and saved battles',{exact:true}).click();
    await page.getByRole('button', { name: 'Load saved battle', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Combat controls', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Back to board editor', exact: true }).click();
    await expect(page.getByRole('button', { name: /^Build(?: B)?$/, exact: true })).toBeEnabled();
    await testInfo.attach('browser-health.json', {
      body: JSON.stringify({ errors }), contentType: 'application/json',
    });
    expect(errors, 'console errors, uncaught exceptions and HTTP errors').toEqual([]);
  });
}
