import { test, expect } from '../support/nexus';
import { emptyBoard } from '../../src/domain/model';

test('[MRK-001] Place all five marker kinds including a multi-cell deployment zone', async ({ nexus, page }) => {
  await nexus.seedBoard(emptyBoard(36, 36));
  await nexus.open();
  await nexus.topDown();
  await nexus.setMode('Place P');

  const singles: [string, RegExp, number, number][] = [
    ['objective', /^Objective 3 inch circle/, 8, 8],
    ['terminal', /^Terminal Single grid cell/, 14, 8],
    ['poi', /^Point of interest Single grid cell/, 20, 8],
    ['loot', /^Loot cache Single grid cell/, 26, 8],
  ];

  for (const [type, button, x, y] of singles) {
    await page.getByRole('button', { name: button }).click();
    await nexus.clickBoard(x, y);
    const board = await nexus.draft();
    expect(board.markers.at(-1)!.type, `${type} placed`).toBe(type);
  }

  await page.getByRole('button', { name: /^Deployment zone Drag an area/ }).click();
  await nexus.dragBoard([6.5, 20.5], [13.5, 25.5], 'left');

  const board = await nexus.draft();
  expect(board.markers, 'five markers placed').toHaveLength(5);
  expect(board.markers.map(m => m.type), 'all five kinds, in placement order')
    .toEqual(['objective', 'terminal', 'poi', 'loot', 'deployment']);
  expect(new Set(board.markers.map(m => m.id)).size, 'marker ids are unique').toBe(5);

  const objective = board.markers[0];
  expect(objective.w, 'objective is square, as the model requires').toBe(objective.d);
  expect(objective.w, 'objective uses the 3 inch diameter').toBe(3);

  const zone = board.markers[4];
  expect(zone.w, 'deployment zone spans more than one cell').toBeGreaterThan(1);
  expect(zone.d).toBeGreaterThan(1);
  expect(zone.x + zone.w, 'deployment zone stays inside the board').toBeLessThanOrEqual(36);
  expect(zone.y + zone.d).toBeLessThanOrEqual(36);

  for (const m of board.markers) {
    expect(m.x, `${m.type} x is on the board`).toBeGreaterThanOrEqual(0);
    expect(m.y, `${m.type} y is on the board`).toBeGreaterThanOrEqual(0);
    expect(m.color, `${m.type} has a colour`).toMatch(/^#[0-9a-f]{6}$/i);
  }

  // Edit and remove a marker through its contextual panel.
  await nexus.setMode('Select V');
  await nexus.clickBoard(14.5, 8.5);
  await expect(page.getByRole('textbox', { name: 'Name', exact: true })).toHaveValue('Terminal');

  await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Relay terminal');
  await page.getByRole('textbox', { name: 'Name', exact: true }).press('Tab');
  expect((await nexus.draft()).markers[1].name, 'rename persists').toBe('Relay terminal');

  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  expect((await nexus.draft()).markers, 'delete removes one marker').toHaveLength(4);

  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  const restored = await nexus.draft();
  expect(restored.markers, 'undo restores the marker').toHaveLength(5);
  expect(restored.markers[1].name, 'undo restores it with its edited name').toBe('Relay terminal');

  await page.reload();
  await expect(page.locator('canvas')).toBeVisible();
  expect((await nexus.draft()).markers, 'markers survive reload').toHaveLength(5);

  nexus.expectNoPageErrors();
});
