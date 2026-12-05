import { expect, test, type Locator, type Page, type TestInfo } from '@playwright/test';

async function openSeededLibrary(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/');
  await page.getByRole('button', { name: 'Toggle Library panel', exact: true }).click();
  await page.locator('summary').filter({ hasText: 'Test content' }).click();
  await page.getByRole('button', { name: 'Add test content', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Edit Health', exact: true })).toBeVisible();
  return errors;
}

function category(page: Page, name: string) {
  return page.getByRole('navigation', { name: 'Library categories' }).getByRole('button', { name: new RegExp(`^${name}\\b`) });
}

function section(page: Page, label: string) {
  return page.locator(`section[aria-labelledby="library-${label.toLowerCase()}"]:not([hidden])`);
}

async function expectListed(sectionRoot: Locator, visible: string[], absent: string[]) {
  for (const name of visible) await expect(sectionRoot.getByRole('button', { name, exact: true })).toBeVisible();
  for (const name of absent) await expect(sectionRoot.getByRole('button', { name, exact: true })).toHaveCount(0);
}

/** Parent TextField value, which is what the library list filters on. The input's own value can be ahead of it until blur. */
async function committedField(field: Locator, label: string) {
  return field.evaluate((node, expectedLabel) => {
    const key = Object.keys(node).find(name => name.startsWith('__reactFiber$'));
    if (!key) return null;
    let fiber = (node as unknown as Record<string, { return?: unknown; memoizedProps?: { label?: string; value?: unknown; live?: boolean; onChange?: unknown } }>)[key];
    for (let depth = 0; fiber && depth < 15; depth += 1) {
      const props = fiber.memoizedProps;
      if (props && props.label === expectedLabel && typeof props.onChange === 'function') {
        return { value: String(props.value ?? ''), live: props.live === true };
      }
      fiber = fiber.return as typeof fiber;
    }
    return null;
  }, label);
}

async function shootLibrary(page: Page, testInfo: TestInfo, filename: string) {
  await page.locator('.panel-content').evaluate(element => { element.scrollTop = 0; });
  await page.locator('.side-panel').screenshot({ path: testInfo.outputPath(filename) });
}

test('library search filters on each keystroke before blur, including a cleared query', async ({ page }, testInfo) => {
  const errors = await openSeededLibrary(page);
  await category(page, 'Units').click();
  const units = section(page, 'Units');
  const search = page.getByLabel('Search library', { exact: true });
  await expect(units.locator('.compact-library-row')).toHaveCount(6);

  await search.click();
  await search.pressSequentially('Br', { delay: 40 });
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('Br');
  await expectListed(units, ['Bravo Leader', 'Bravo Trooper', 'Bravo Scout'], ['Alpha Leader', 'Alpha Trooper', 'Alpha Scout']);
  expect(await committedField(search, 'Search library')).toEqual({ value: 'Br', live: true });
  await shootLibrary(page, testInfo, 'b1-m8-mid-typing.png');

  await search.pressSequentially('avo', { delay: 40 });
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('Bravo');
  await expectListed(units, ['Bravo Leader', 'Bravo Trooper', 'Bravo Scout'], ['Alpha Leader', 'Alpha Trooper', 'Alpha Scout']);
  await expect(units.locator('.compact-library-row')).toHaveCount(3);

  await search.press('Control+A');
  await search.pressSequentially('Alpha', { delay: 40 });
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('Alpha');
  await expectListed(units, ['Alpha Leader', 'Alpha Trooper', 'Alpha Scout'], ['Bravo Leader', 'Bravo Trooper', 'Bravo Scout']);

  await search.press('Control+A');
  await search.press('Backspace');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('');
  await expect(units.locator('.compact-library-row')).toHaveCount(6);
  await expectListed(units, ['Alpha Leader', 'Bravo Leader'], []);
  await shootLibrary(page, testInfo, 'b1-m8-query-cleared.png');

  await search.pressSequentially('zzz', { delay: 40 });
  await expect(search).toBeFocused();
  await expect(units).toContainText('No matches. Clear the search to see all items.');
  await expect(units.locator('.compact-library-row')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('each library category keeps its own query and filters before blur', async ({ page }) => {
  await openSeededLibrary(page);
  const search = page.getByLabel('Search library', { exact: true });

  await category(page, 'Units').click();
  await search.click();
  await search.pressSequentially('Bravo', { delay: 20 });
  await expect(search).toBeFocused();
  await expectListed(section(page, 'Units'), ['Bravo Leader'], ['Alpha Leader']);

  await category(page, 'Teams').click();
  await expect(search).toHaveValue('');
  await expectListed(section(page, 'Teams'), ['Team Alpha', 'Team Bravo'], []);
  await search.click();
  await search.pressSequentially('Alpha', { delay: 20 });
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('Alpha');
  await expectListed(section(page, 'Teams'), ['Team Alpha'], ['Team Bravo']);

  await category(page, 'Units').click();
  await expect(search).toHaveValue('Bravo');
  await expectListed(section(page, 'Units'), ['Bravo Leader', 'Bravo Trooper', 'Bravo Scout'], ['Alpha Leader', 'Alpha Trooper', 'Alpha Scout']);

  await category(page, 'Equipment').click();
  await expect(search).toHaveValue('');
  await search.click();
  await search.pressSequentially('rifle', { delay: 20 });
  await expect(search).toBeFocused();
  await expectListed(section(page, 'Equipment'), ['Training rifle'], ['Light armor', 'Field kit']);

  await category(page, 'Stats').click();
  await expect(search).toHaveValue('');
  await search.click();
  await search.pressSequentially('arm', { delay: 20 });
  await expect(search).toBeFocused();
  await expectListed(section(page, 'Stats'), ['Armor'], ['Health', 'Move']);

  await category(page, 'Factions').click();
  await expect(search).toHaveValue('');
  await search.click();
  await search.pressSequentially('bra', { delay: 20 });
  await expect(search).toBeFocused();
  await expectListed(section(page, 'Factions'), ['Bravo'], ['Alpha']);
  await search.press('Control+A');
  await search.press('Backspace');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('');
  await expectListed(section(page, 'Factions'), ['Alpha', 'Bravo'], []);

  await category(page, 'Equipment').click();
  await expect(search).toHaveValue('rifle');
  await expectListed(section(page, 'Equipment'), ['Training rifle'], ['Light armor']);
  await category(page, 'Stats').click();
  await expect(search).toHaveValue('arm');
  await expectListed(section(page, 'Stats'), ['Armor'], ['Health']);
  await category(page, 'Teams').click();
  await expect(search).toHaveValue('Alpha');
  await expectListed(section(page, 'Teams'), ['Team Alpha'], ['Team Bravo']);
});

test('profile and stat names still commit on Enter or blur, not on each keystroke', async ({ page }) => {
  await openSeededLibrary(page);
  await category(page, 'Units').click();
  await page.getByRole('button', { name: 'Edit Alpha Scout', exact: true }).click();
  const unitDialog = page.getByRole('dialog', { name: 'Edit Unit' });
  const profileName = unitDialog.getByLabel('Profile name', { exact: true });
  await profileName.click();
  await profileName.press('Control+A');
  await profileName.pressSequentially('Alpha Scout Renamed');
  await expect(profileName).toBeFocused();
  await expect(profileName).toHaveValue('Alpha Scout Renamed');
  expect(await committedField(profileName, 'Profile name')).toEqual({ value: 'Alpha Scout', live: false });
  await expect(page.locator('.compact-library-name', { hasText: /^Alpha Scout$/ })).toHaveCount(1);

  await profileName.press('Enter');
  await expect(profileName).not.toBeFocused();
  expect(await committedField(profileName, 'Profile name')).toEqual({ value: 'Alpha Scout Renamed', live: false });
  await unitDialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(unitDialog).toHaveCount(0);
  await expectListed(section(page, 'Units'), ['Alpha Scout Renamed'], ['Alpha Scout']);

  await category(page, 'Stats').click();
  await page.getByRole('button', { name: 'Edit Health', exact: true }).click();
  const statDialog = page.getByRole('dialog', { name: 'Edit Stat' });
  const statName = statDialog.getByLabel('Stat name', { exact: true });
  await statName.click();
  await statName.press('Control+A');
  await statName.pressSequentially('Vitality');
  await expect(statName).toBeFocused();
  await expect(statName).toHaveValue('Vitality');
  expect(await committedField(statName, 'Stat name')).toEqual({ value: 'Health', live: false });

  await statName.press('Tab');
  expect(await committedField(statName, 'Stat name')).toEqual({ value: 'Vitality', live: false });
  await statDialog.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(statDialog).toHaveCount(0);
  await expectListed(section(page, 'Stats'), ['Health'], ['Vitality']);
});
