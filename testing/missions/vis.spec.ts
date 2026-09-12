import { test, expect, Nexus } from '../support/nexus';
import { emptyBoard, makeStructure, type Board } from '../../src/domain/model';

/**
 * Render missions.
 *
 * Every other mission asserts on persisted data, which proves the application
 * recorded the right thing and proves nothing about what a user can see. These
 * read the pixels actually painted at known board coordinates.
 *
 * They are differential, not reference-image based: each asks "did the render
 * change here, and only here", so GPU bloom variance cannot make them flaky.
 */

test('[VIS-001] A structure is actually drawn at the board coordinates it was placed at', async ({ nexus, page }) => {
  await nexus.seedBoard(emptyBoard(36, 36));
  await nexus.open();
  await nexus.topDown();

  // The outline is the visible geometry in this display mode; the dark fill
  // can average to nearly the same colour as the empty grid underneath it.
  const insideBefore = await nexus.samplePatch(2, 5);
  const outsideBefore = await nexus.samplePatch(28, 28);

  await nexus.setMode('Build B');
  await nexus.dragBoard([2.5, 2.5], [7.5, 7.5]);

  const board = await nexus.draft();
  expect(board.structures, 'the structure was recorded').toHaveLength(1);
  expect(board.structures[0], 'footprint covers board cells 2..8')
    .toMatchObject({ x: 2, y: 2, parts: [{ x: 0, y: 0, w: 6, d: 6 }] });

  const insideAfter = await nexus.samplePatch(2, 5);
  const outsideAfter = await nexus.samplePatch(28, 28);

  // The load-bearing assertion: something is visibly drawn on the
  // footprint. A structure stored correctly but rendered nowhere fails here.
  Nexus.expectRenderChanged(insideBefore, insideAfter,
    'the structure outline is visibly rendered at its footprint edge (2,5)');

  // ...and nothing is drawn where it should not be.
  Nexus.expectRenderUnchanged(outsideBefore, outsideAfter,
    'no geometry appears outside the footprint at board (28,28)');

  // Deleting it must remove it from the render, not just from the data.
  await nexus.setMode('Select V');
  await nexus.clickBoard(5, 5);
  await expect(page.getByRole('button', { name: 'Close Structure', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();

  expect((await nexus.draft()).structures, 'the structure was removed from the model').toHaveLength(0);

  const insideDeleted = await nexus.samplePatch(2, 5);
  Nexus.expectRenderUnchanged(insideBefore, insideDeleted,
    'the deleted structure leaves no ghost geometry behind at board (2,5)');

  nexus.expectNoPageErrors();
});

test('[VIS-002] A structure colour change is actually visible on the board', async ({ nexus, page }) => {
  const board: Board = emptyBoard(36, 36);
  const s = makeStructure(board, 'building', { x: 5, y: 5, w: 8, d: 8 });
  s.name = 'Render subject';
  board.structures.push(s);
  await nexus.seedBoard(board);

  await nexus.open();
  await nexus.topDown();
  await nexus.setMode('Select V');

  const before = await nexus.samplePatch(9, 9);

  await nexus.clickBoard(9, 9);
  await expect(page.getByRole('button', { name: 'Close Structure', exact: true })).toBeVisible();
  await (await nexus.colorField()).fill('#ff2f6d');

  expect((await nexus.draft()).structures[0].color, 'the colour was recorded').toBe('#ff2f6d');

  const after = await nexus.samplePatch(9, 9);
  Nexus.expectRenderChanged(before, after, 'the new colour is visibly applied on the board', 15);

  // Structures render as dark fills with coloured edges, so the patch never
  // becomes literally red-dominant. What must be true is that the hue shifted
  // toward red relative to the cyan default: red gains more than green or blue.
  const shift = { r: after.r - before.r, g: after.g - before.g, b: after.b - before.b };
  expect(shift.r, `red gained more than green (${JSON.stringify(shift)})`).toBeGreaterThan(shift.g);
  expect(shift.r, `red gained more than blue (${JSON.stringify(shift)})`).toBeGreaterThan(shift.b);

  nexus.expectNoPageErrors();
});

test('[VIS-003] A placed marker is actually drawn on the board', async ({ nexus, page }) => {
  await nexus.seedBoard(emptyBoard(36, 36));
  await nexus.open();
  await nexus.topDown();

  const before = await nexus.samplePatch(18.5, 18.5);

  await nexus.setMode('Place P');
  await page.getByRole('button', { name: /^Objective 3 inch circle/ }).click();
  await nexus.clickBoard(18.5, 18.5);

  const markers = (await nexus.draft()).markers;
  expect(markers, 'the marker was recorded').toHaveLength(1);
  expect(markers[0].type).toBe('objective');

  const after = await nexus.samplePatch(18.5, 18.5);
  Nexus.expectRenderChanged(before, after, 'the objective marker is visibly drawn where it was placed');

  nexus.expectNoPageErrors();
});
