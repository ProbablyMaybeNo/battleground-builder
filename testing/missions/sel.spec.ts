import { test, expect } from '../support/nexus';
import { emptyBoard, makeStructure, markerColors, uid, type Board } from '../../src/domain/model';

function populated(): Board {
  const board = emptyBoard(36, 36);
  const s = makeStructure(board, 'building', { x: 5, y: 5, w: 6, d: 6 });
  s.name = 'Relay station';
  board.structures.push(s);
  board.markers.push({
    id: uid(), name: 'Uplink', type: 'terminal',
    x: 20, y: 20, w: 1, d: 1, color: markerColors.terminal, notes: '',
  });
  return board;
}

test('[SEL-001] Selection works across structures and markers and empty space deselects', async ({ nexus, page }) => {
  await nexus.seedBoard(populated());
  await nexus.open();
  await nexus.topDown();
  await nexus.setMode('Select V');

  const structurePanel = page.getByRole('button', { name: 'Close Structure', exact: true });
  const markerPanel = page.getByRole('button', { name: 'Close Board object', exact: true });

  await expect(structurePanel, 'nothing is selected initially').toHaveCount(0);
  await expect(markerPanel).toHaveCount(0);

  // Structure selection opens the structure panel.
  await nexus.clickBoard(8, 8);
  await expect(structurePanel, 'clicking a structure opens its contextual panel').toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Name', exact: true })).toHaveValue('Relay station');
  await expect(markerPanel, 'the marker panel is not also open').toHaveCount(0);

  // Marker selection switches the panel rather than stacking it.
  await nexus.clickBoard(20.5, 20.5);
  await expect(markerPanel, 'clicking a marker opens the board object panel').toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Name', exact: true })).toHaveValue('Uplink');
  await expect(structurePanel, 'the structure panel closes when a marker is selected').toHaveCount(0);

  // Empty board space clears the selection.
  await nexus.clickBoard(30, 30);
  await expect(markerPanel, 'clicking empty space closes the contextual panel').toHaveCount(0);
  await expect(structurePanel).toHaveCount(0);

  // Selection must not have modified anything.
  const board = await nexus.draft();
  expect(board.structures, 'selection does not add or remove structures').toHaveLength(1);
  expect(board.markers, 'selection does not add or remove markers').toHaveLength(1);
  expect(board.structures[0].name).toBe('Relay station');
  expect(board.markers[0].name).toBe('Uplink');

  // Select-all reaches both object families.
  await page.keyboard.press('Control+a');
  await expect(page.getByRole('button', { name: 'Close 2 selected', exact: true }), 'select all covers both object kinds')
    .toBeVisible();

  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Close 2 selected', exact: true }), 'Escape clears the selection')
    .toHaveCount(0);

  nexus.expectNoPageErrors();
});
