import {expect, test, type Locator, type Page, type Response} from '@playwright/test';

const shots = 'test-results/b2-m13';

function distributionResponse(page: Page): Promise<Response> {
 return page.waitForResponse(response => response.url().includes('/api/simulation/distribution') && response.ok());
}

async function shot(page: Page, name: string) {
 await page.screenshot({path: `${shots}/${name}.png`});
}

test('estimated odds clear when the mechanic, seed, or sample size changes', async ({page}) => {
 await page.goto('/');
 await page.getByRole('button', {name: 'Toggle Mechanics panel', exact: true}).click();
 await page.getByRole('button', {name: 'New mechanic', exact: true}).click();
 const dialog = page.getByRole('dialog', {name: 'New mechanic'});
 const views = dialog.getByRole('navigation', {name: 'Mechanic views'});
 const estimate = dialog.getByRole('button', {name: 'Estimate success chance', exact: true});
 const odds = dialog.getByRole('region', {name: 'Dice distribution'});
 const summary = dialog.getByLabel('Current rule summary');

 await views.getByRole('button', {name: 'Test', exact: true}).click();
 let pending = distributionResponse(page);
 await estimate.click();
 await pending;
 await expect(odds).toContainText('Success chance (estimate):');
 await expect(odds).toContainText('of 1000 runs passed');
 await expect(odds).toContainText('Exact chance for this simple one-die check: 50.0%.');
 await expect(odds).toContainText('Computed for 1d6 >= 4 · exact chance 50.0% · seed 42 · 1000 runs.');
 const firstSample = await visibleOdds(odds);
 await odds.scrollIntoViewIfNeeded();
 await shot(page, 'odds-shown');

 pending = distributionResponse(page);
 await estimate.click();
 await pending;
 await expect(odds).toContainText(firstSample.chance);
 await expect(odds).toContainText(firstSample.rule);

 await views.getByRole('button', {name: 'Definition', exact: true}).click();
 await dialog.getByLabel('Mechanic name', {exact: true}).fill('Renamed check');
 await dialog.getByLabel('Mechanic name', {exact: true}).press('Tab');
 await views.getByRole('button', {name: 'Test', exact: true}).click();
 await expect(summary).toContainText('Renamed check');
 await expect(odds).toContainText(firstSample.chance);
 await expect(odds).toContainText(firstSample.rule);

 await dialog.locator('details.mechanic-test-settings > summary').click();
 await commitNumber(dialog, 'Random seed', '99');
 await expect(odds).toHaveCount(0);
 await expect(dialog.getByText('ESTIMATED ODDS', {exact: true})).toHaveCount(0);

 await commitNumber(dialog, 'Random seed', '42');
 await expect(odds).toHaveCount(0);
 pending = distributionResponse(page);
 await estimate.click();
 await pending;
 await expect(odds).toContainText(firstSample.chance);
 await expect(odds).toContainText(firstSample.rule);

 await commitNumber(dialog, 'Distribution trials', '200');
 await expect(odds).toHaveCount(0);
 await expect(dialog.getByText('ESTIMATED ODDS', {exact: true})).toHaveCount(0);
 await commitNumber(dialog, 'Distribution trials', '1000');
 pending = distributionResponse(page);
 await estimate.click();
 await pending;
 await expect(odds).toContainText(firstSample.chance);
 await expect(odds).toContainText(firstSample.rule);

 await views.getByRole('button', {name: 'Definition', exact: true}).click();
 await commitNumber(dialog, 'Dice count', '3');
 await dialog.getByLabel('Combine dice').selectOption('keep_lowest');
 await commitNumber(dialog, 'Fixed bonus or penalty', '7');
 await expect(summary).toContainText('3d6 + 7 >= 4');
 await views.getByRole('button', {name: 'Test', exact: true}).click();
 await expect(odds).toHaveCount(0);
 await expect(dialog.getByText('ESTIMATED ODDS', {exact: true})).toHaveCount(0);
 await expect(summary).toContainText('3d6 + 7 >= 4');
 await estimate.scrollIntoViewIfNeeded();
 await shot(page, 'odds-cleared');

 await dialog.getByRole('button', {name: 'Try one roll', exact: true}).click();
 const roll = dialog.getByRole('region', {name: 'Check result'});
 await expect(roll).toContainText(/SUCCESS|FAILURE/);
 await expect(odds).toHaveCount(0);

 pending = distributionResponse(page);
 await estimate.click();
 await pending;
 await expect(odds).toContainText('Success chance (estimate): 100.0%');
 await expect(odds).toContainText('1000 of 1000 runs passed');
 await expect(odds).toContainText('Computed for keep lowest · 3d6 + 7 >= 4 · seed 42 · 1000 runs.');
 await expect(odds).not.toContainText('50.0%');
 await odds.scrollIntoViewIfNeeded();
 await shot(page, 'odds-recomputed');
});

async function visibleOdds(odds: Locator) {
 const text = await odds.innerText();
 const chance = text.match(/Success chance \(estimate\): [^\n]+/)?.[0];
 const rule = text.match(/Computed for [^\n]+/)?.[0];
 if (!chance || !rule) throw new Error(`Estimated odds did not include a sample and rule snapshot.\n${text}`);
 return {chance, rule};
}

async function commitNumber(dialog: Locator, label: string, value: string) {
 const field = dialog.getByLabel(label, {exact: true});
 await field.fill(value);
 await field.press('Tab');
}
