import { test, expect, BATTLE_SETUP_KEY } from '../support/nexus';
import { emptyBoard, makeStructure } from '../../src/domain/model';
import { createDefaultLibrary } from '../../src/simulation/content';

test('[DEP-001] Deploy units from the content library into the battle setup', async ({ nexus, page }) => {
  const board = emptyBoard(36, 36);
  board.name = 'Deployment subject';
  board.structures.push(
    makeStructure(board, 'building', { x: 6, y: 8, w: 6, d: 6 }),   // blocks x 6..12, y 8..14
    makeStructure(board, 'platform', { x: 22, y: 8, w: 6, d: 6 }),  // elevated surface
  );
  await nexus.seedBoard(board);

  const library = createDefaultLibrary();
  library.stats = [{ id: 'speed', name: 'Speed', min: 0, max: 10 }];
  library.profiles = [{ id: 'scout', name: 'Scout', stats: { speed: 4 }, baseDiameter: 1, silhouette: 1.5, color: '#68e8ee' }];
  library.teams = [
    { id: 'blue', name: 'Blue team', units: [{ profileId: 'scout', quantity: 2 }] },
    { id: 'red', name: 'Red team', units: [{ profileId: 'scout', quantity: 1 }] },
  ];

  await nexus.open();

  await nexus.openPanel('Library');
  await page.getByLabel('Import content JSON').setInputFiles({
    name: 'library.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(library)),
  });
  await expect(page.getByText('Validated and imported content library.'), 'library imported').toBeVisible();

  await nexus.topDown();
  await nexus.openPanel('Battle');
  await page.getByLabel('Battle name').fill('QA deployment trial');
  await page.getByLabel('Battle name').press('Tab');
  await page.getByRole('button', { name: 'Begin setup', exact: true }).click();

  // Board editing must be locked while a battle setup is in progress.
  await expect(page.getByRole('button', { name: 'Build B', exact: true }), 'build mode is locked during setup')
    .toBeDisabled();

  const boardBefore = await nexus.draft();

  // A cell occupied by a building must refuse deployment.
  await page.getByRole('button', { name: /Scout/ }).first().click();
  await page.getByRole('button', { name: 'Arm placement', exact: true }).click();

  const blocked = await nexus.boardPoint(8.5, 10.5);
  await page.mouse.move(blocked.x, blocked.y);
  await expect(page.getByTestId('unit-placement-preview'), 'a blocked cell refuses deployment')
    .not.toContainText('CLICK TO DEPLOY');

  // Free ground accepts it.
  const free = await nexus.boardPoint(18.5, 18.5);
  await page.mouse.move(free.x, free.y);
  await expect(page.getByTestId('unit-placement-preview'), 'free ground accepts deployment').toContainText('CLICK TO DEPLOY');
  await page.mouse.click(free.x, free.y);
  await expect(page.getByTestId('selected-unit-label')).toContainText('Scout');

  // A per-unit stat edit must not write back into the shared library profile.
  await page.getByText('Facing, stats & equipment',{exact:true}).click();await page.getByLabel('Speed', { exact: true }).fill('9');
  await page.getByLabel('Speed', { exact: true }).press('Tab');
  await page.getByRole('button', { name: /Scout/ }).nth(1).click();
  await expect(page.getByLabel('Speed', { exact: true }), 'the second unit keeps the profile value').toHaveValue('4');

  // The same cell cannot take a second unit.
  await page.getByRole('button', { name: 'Arm placement', exact: true }).click();
  await page.mouse.move(free.x, free.y);
  await expect(page.getByTestId('unit-placement-preview'), 'an occupied cell refuses a second unit').toContainText(/overlap/i);

  // Deploying onto a platform must record the elevation.
  const platform = await nexus.boardPoint(24.5, 10.5);
  await page.mouse.move(platform.x, platform.y);
  await expect(page.getByTestId('unit-placement-preview')).toContainText('CLICK TO DEPLOY');
  await page.mouse.click(platform.x, platform.y);

  await page.getByText('Setup files',{exact:true}).click();await page.getByRole('button', { name: 'Save setup', exact: true }).click();

  const saved = await nexus.storage<{
    units: { position: { x: number; y: number; z: number } | null; stats: Record<string, number> }[];
    content: { profiles: { stats: Record<string, number> }[] };
  }>(BATTLE_SETUP_KEY);

  expect(saved.units[0].stats.speed, 'the edited unit keeps its own value').toBe(9);
  expect(saved.units[1].stats.speed, 'the second unit is unaffected').toBe(4);
  expect(saved.content.profiles[0].stats.speed, 'the library profile is not mutated by a unit edit').toBe(4);
  expect(saved.units[0].position, 'the ground unit is on the ground').toMatchObject({ x: 18.5, y: 18.5, z: 0 });
  expect(saved.units[1].position!.z, 'the platform unit is elevated').toBeGreaterThan(0);

  expect(await nexus.draft(), 'deployment does not modify the board itself').toEqual(boardBefore);

  // Setup must survive a reload.
  await page.reload();
  await expect(page.locator('canvas')).toBeVisible();
  await nexus.openPanel('Battle');
  await page.getByRole('button', { name: 'Resume current setup', exact: true }).click();

  await expect(page.getByText('QA deployment trial', { exact: true }), 'the named setup is restored').toBeVisible();
  await expect(page.getByRole('button', { name: /Scout/ }), 'all three units are restored').toHaveCount(3);
  await page.getByRole('button', { name: /Scout/ }).first().click();
  await expect(page.getByLabel('Speed', { exact: true }), 'the per-unit edit survives reload').toHaveValue('9');

  nexus.expectNoPageErrors();
});
