import { test, expect } from '../support/nexus';
import { emptyBoard, makeStructure, snapElement, markerColors, uid, type Board } from '../../src/domain/model';

/** A board exercising every collection the format has to carry. */
function populated(): Board {
  const board = emptyBoard(36, 36);
  board.name = 'Persistence subject';
  const a = makeStructure(board, 'building', { x: 5, y: 5, w: 6, d: 6 });
  a.name = 'Relay station';
  a.floors = 2;
  a.height = 6;
  a.color = '#b088cc';
  a.opacity = 0.6;
  const b = makeStructure(board, 'barrier', { x: 20, y: 5, w: 4, d: 1 });
  const c = makeStructure(board, 'woods', { x: 20, y: 20, w: 4, d: 4 });
  board.structures.push(a, b, c);
  board.elements.push(snapElement(a, 3, 6, 'doorway'), snapElement(a, 6, 3, 'window', 2));
  board.markers.push(
    { id: uid(), name: 'Uplink', type: 'objective', x: 14, y: 14, w: 3, d: 3, color: markerColors.objective, notes: 'Primary' },
    { id: uid(), name: 'Landing', type: 'deployment', x: 26, y: 26, w: 6, d: 4, color: markerColors.deployment, notes: '' },
  );
  return board;
}

test('[PER-001] Save board, reload the page, board is identical', async ({ nexus, page }) => {
  await nexus.seedBoard(populated());
  await nexus.open();

  const before = await nexus.draft();
  expect(before.structures, 'fixture loaded').toHaveLength(3);
  expect(before.elements).toHaveLength(2);
  expect(before.markers).toHaveLength(2);

  await page.getByRole('button', { name: 'Save board', exact: true }).click();
  await expect(page.getByRole('status')).toContainText(/saved/i);

  await page.reload();
  await expect(page.locator('canvas')).toBeVisible();
  expect(await nexus.draft(), 'the board after reload is identical to the board before it').toEqual(before);

  // Explicit browser save must be restorable after the draft is discarded.
  await nexus.openPanel('Board');
  if(!(await page.getByRole('button',{name:'Create blank board',exact:true}).isVisible()))await page.getByText('New board · dimensions',{exact:true}).click();
  await page.getByRole('button', { name: 'Create blank board', exact: true }).click();
  const cleared = await nexus.draft();
  expect(cleared.structures, 'new board clears the draft').toHaveLength(0);
  expect(cleared.markers).toHaveLength(0);

  await page.getByText('Board files', { exact: true }).click();
  await page.getByRole('button', { name: 'Load browser save', exact: true }).click();
  expect(await nexus.draft(), 'the browser save restores the board exactly').toEqual(before);

  nexus.expectNoPageErrors();
});

test('[PER-002] Export JSON, start a new board, import, board is identical', async ({ nexus, page }, testInfo) => {
  await nexus.seedBoard(populated());
  await nexus.open();

  const before = await nexus.draft();

  await nexus.openPanel('Board');
  await page.getByText('Board files', { exact: true }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export JSON', exact: true }).click();
  const download = await downloadPromise;
  const exported = testInfo.outputPath('exported-board.json');
  await download.saveAs(exported);
  expect(download.suggestedFilename(), 'export uses the documented file naming').toMatch(/\.nexus\.json$/);

  if(!(await page.getByRole('button',{name:'Create blank board',exact:true}).isVisible()))await page.getByText('New board · dimensions',{exact:true}).click();
  await page.getByRole('button', { name: 'Create blank board', exact: true }).click();
  expect((await nexus.draft()).structures, 'board cleared before import').toHaveLength(0);

  await page.getByLabel('Import board file').setInputFiles(exported);
  await expect(page.getByRole('status')).toContainText(/loaded/i);

  await expect.poll(() => nexus.draft(), { message: 'the imported board matches the exported board exactly' })
    .toEqual(before);

  // And the round-tripped board must itself survive a reload.
  await page.reload();
  await expect(page.locator('canvas')).toBeVisible();
  expect(await nexus.draft(), 'the imported board revalidates on reload').toEqual(before);

  nexus.expectNoPageErrors();
});

test('[PER-003] Malformed and out-of-spec board JSON is rejected with a readable error', async ({ nexus, page }) => {
  await nexus.seedBoard(populated());
  await nexus.open();

  const before = await nexus.draft();
  await nexus.openPanel('Board');

  const valid = populated();

  const badVersion = { ...structuredClone(valid), version: 2 };

  // A building whose height contradicts its floor count — the model's own invariant.
  const badHeight = structuredClone(valid);
  badHeight.structures[0].floors = 2;
  badHeight.structures[0].height = 5;

  // Two structures occupying the same cells.
  const overlapping = structuredClone(valid);
  overlapping.structures[1] = { ...overlapping.structures[1], x: 5, y: 5, parts: [{ x: 0, y: 0, w: 4, d: 4 }] };

  // Two objects sharing an id.
  const duplicateIds = structuredClone(valid);
  duplicateIds.markers[1].id = duplicateIds.markers[0].id;

  // A dimension outside the documented 4-120 inch range.
  const badDimensions = { ...structuredClone(valid), width: 500 };

  const cases: [string, string][] = [
    ['not JSON at all', 'this is definitely not json {'],
    ['an unsupported version', JSON.stringify(badVersion)],
    ['a building height contradicting its floors', JSON.stringify(badHeight)],
    ['overlapping structures', JSON.stringify(overlapping)],
    ['duplicate object ids', JSON.stringify(duplicateIds)],
    ['out-of-range board dimensions', JSON.stringify(badDimensions)],
  ];

  for (const [label, body] of cases) {
    await page.getByLabel('Import board file').setInputFiles({
      name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from(body),
    });

    const status = page.getByRole('status');
    await expect(status, `${label} produces a message`).not.toHaveText('');
    await expect(status, `${label} is not reported as a successful load`).not.toContainText(/board loaded/i);

    expect(await nexus.draft(), `${label} leaves the current board untouched`).toEqual(before);
  }

  // A valid file must still be accepted after all those refusals.
  await page.getByLabel('Import board file').setInputFiles({
    name: 'good.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(valid)),
  });
  await expect(page.getByRole('status')).toContainText(/loaded/i);
  expect((await nexus.draft()).structures, 'a valid board is still importable afterwards').toHaveLength(3);

  nexus.expectNoPageErrors();
});
