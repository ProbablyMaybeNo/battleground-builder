import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { emptyBoard, sampleBoard } from '../src/domain/model';
import type { SkirmishRun } from '../src/simulation/simulateV2/types';

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
const latest = (page: Page): Promise<SkirmishRun> =>
  page.evaluate(() => JSON.parse(localStorage.getItem('bgb.simulate.results.v1')!).last);
const pct = (rate: number) => Number((100 * rate).toFixed(1)) + '%';

test.use({ viewport: { width: 1280, height: 800 } });

test.beforeEach(async ({ page }) => {
  const board = emptyBoard(36, 24);
  board.name = 'Relay';
  board.markers = (['objective', 'terminal'] as const).map((type, i) =>
    ({ ...sampleBoard().markers[0], type, id: 'marker-' + i, x: 14 + 6 * i, y: 5 + 10 * i }));
  await page.addInitScript(board => {
    if (localStorage.getItem('bgb.simulate.rulesets.v1')) return;
    localStorage.setItem('bgb.simulate.boards.v1', JSON.stringify([
      { id: 'relay', source: 'local', name: board.name, board, savedAt: '2026-12-01T00:00:00Z' },
    ]));
  }, board);
  await page.goto('/#simulate');
  await button(page, 'Full Skirmish').click();
  await button(page, '10').click();
  await button(page, 'Run 10 Matches').click();
  await expect(page.getByRole('heading', { name: 'Full Skirmish · 10 matches' })).toBeVisible();
  await expect(page.getByTestId('board-preview').locator('.sim-position')).toHaveCount(6);
});

test('compares both teams, draws, Wilson intervals, pace, bias and marker scoring', async ({ page }) => {
  const { skirmish: s, callout } = await latest(page);
  const report = page.getByRole('complementary', { name: 'Balance report' });
  await expect(report.getByRole('heading', { name: 'Win rate' })).toBeVisible();
  const rows = report.locator('.sk-outcome');
  for (const [i, team] of (['A', 'B'] as const).entries()) {
    await expect(rows.nth(i)).toContainText(`Team ${team} win · ${s[`team${team}Wins`]}/10`);
    await expect(rows.nth(i).locator('b')).toHaveText(pct(s[`team${team}WinRate`]));
    await expect(rows.nth(i)).toContainText('95% CI ' + s[`team${team}WinRateCi95`].map(pct).join('–'));
  }
  await expect(rows.last()).toContainText(`Draw · ${s.draws}/10`);
  await expect(rows.last().locator('b')).toHaveText(pct(s.drawRate));
  await expect(report.locator('.sk-pace')).toContainText('Avg rounds ' + s.avgRounds);
  await expect(report.locator('.sk-pace')).toContainText('Wipeout rate ' + pct(s.wipeoutRate));
  await expect(report).toHaveAttribute('tabindex', '0');
  await expect(page.locator('.report-summary button')).toHaveText(['Edit Setup', 'Re-run']);
  await expect(report.locator('details[open]')).toHaveCount(0);
  for (const summary of await report.locator('summary').all()) await summary.click();
  const bias = report.locator('.sk-bias');
  await expect(bias).toContainText('Side-swap bias check');
  await expect(bias.locator('dd')).toHaveText(['On · Paired', pct(s.sideBias.normalTeamAWinRate),
    pct(s.sideBias.swappedTeamAWinRate), (s.sideBias.delta > 0 ? '+' : '') + Math.round(s.sideBias.delta * 100) + ' pp',
    pct(s.sideBias.firstTurnWinRate)]);
  const vp = report.getByRole('table', { name: 'Average victory points' });
  await expect(vp.locator('tbody th')).toHaveText(['Avg Total VP', 'Avg Objective VP', 'Avg Kill VP']);
  await expect(vp.locator('td')).toHaveText([s.avgTeamAVp, s.avgTeamBVp, s.avgTeamAObjectiveVp,
    s.avgTeamBObjectiveVp, s.avgTeamAKillVp, s.avgTeamBKillVp].map(String));
  const markers = report.getByRole('table', { name: 'Per-marker breakdown' });
  for (const [i, m] of s.perMarker.entries()) {
    await expect(markers.locator('tbody tr').nth(i).locator('th,td')).toHaveText([i ? 'T1' : 'O1', i ? 'Terminal' : 'Objective',
      String(m.avgTeamAVp), String(m.avgTeamBVp), String(m.contestedRounds)]);
  }
  await expect(markers.locator('tbody tr')).toHaveCount(2);
  await expect(bias.locator('p')).toHaveCount(0);
  const warning = callout.match(/(Team [AB]’s starting area|Possible) .*/)?.[0];
  if (warning) await expect(report.locator('.balance-callout p')).toHaveText(warning);
  else await expect(report.locator('.balance-callout p')).toContainText(/led by|equally often/);
  expect(callout).toMatch(/95% CIs.*overlap.*Wipeouts.*VP/);
});

test('switches all four heatmaps and the compact mobile picker', async ({ page }) => {
  const { skirmish } = await latest(page);
  const controls = page.getByRole('group', { name: 'Heatmap layer' });
  const canvas = page.getByTestId('board-preview').locator('canvas');
  const kills = await canvas.screenshot();
  for (const name of ['Hits', 'Movement', 'Objectives', 'Kills']) {
    const layer = controls.getByRole('button', { name: name === 'Kills' ? 'Heatmap: Kills' : name });
    await layer.click();
    await expect(layer).toHaveAttribute('aria-pressed', 'true');
    await expect(controls.locator('[aria-pressed=true]')).toHaveCount(1);
    const map = skirmish.heatmap.find(h => h.layer === name.toLowerCase())!;
    await expect(page.locator('.heatmap-count')).toHaveText(name + ' · ' + map.cells.reduce((n, c) => n + c.count, 0));
    if (name === 'Movement') await expect.poll(async () => (await canvas.screenshot()).equals(kills)).toBe(false);
  }
  await page.setViewportSize({ width: 320, height: 568 });
  const picker = page.getByRole('combobox', { name: 'Heatmap layer' });
  await picker.selectOption('movement');
  await expect(page.locator('.heatmap-count')).toContainText('Movement');
  expect(await page.locator('.balance-workspace,.sim-report').evaluateAll(items =>
    items.every(e => e.scrollWidth <= e.clientWidth))).toBe(true);
});

test('plays, steps, scrubs and resets samples while dragging only moves the camera', async ({ page }) => {
  const replay = page.getByRole('region', { name: 'Replay', exact: true });
  const preview = page.getByTestId('board-preview');
  const timeline = replay.getByRole('slider', { name: 'Replay timeline' });
  const samples = replay.getByRole('combobox', { name: 'Replay sample' });
  await expect(samples.locator('option')).toHaveText(['Sample 1', 'Sample 2', 'Sample 3', 'Sample 4', 'Sample 5']);
  const unit = preview.locator('.sim-position b').first();
  const marker = preview.getByTestId('token-symbol').first();
  await expect(marker).toBeVisible();
  await expect(unit).toHaveCSS('pointer-events', 'none');
  const saved = () => page.evaluate(() => localStorage.getItem('bgb.simulate.boards.v1'));
  const original = await saved(), result = await latest(page);
  await button(page, 'Zoom in').click();
  await expect(button(page, 'Reset camera view')).toHaveText('125%');
  await preview.press('0');
  await expect(button(page, 'Reset camera view')).toHaveText('100%');
  const start = (await unit.boundingBox())!, anchor = (await marker.boundingBox())!;
  await page.mouse.move(start.x + 8, start.y + 8);
  await page.mouse.down();
  await page.mouse.move(start.x + 48, start.y + 28, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => (await unit.boundingBox())!.x).toBeGreaterThan(start.x + 20);
  const moved = (await unit.boundingBox())!, target = (await marker.boundingBox())!;
  expect(Math.abs((moved.x - start.x) - (target.x - anchor.x))).toBeLessThan(2);
  expect(Math.abs((moved.y - start.y) - (target.y - anchor.y))).toBeLessThan(2);
  await expect(preview.locator('.sk-marker,[draggable=true],.transform-controls')).toHaveCount(0);
  await expect(button(page, 'Step Back')).toBeDisabled();
  await button(page, 'Step Forward').click();
  await expect(timeline).toHaveValue('1');
  await expect(replay).toContainText(/Round 1 of .*move/);
  await expect.poll(async () => (await unit.boundingBox())!.x).toBeGreaterThan(moved.x + 10);
  await button(page, 'Step Back').click();
  await expect(timeline).toHaveValue('0');
  await button(page, 'Play').click();
  await expect(replay).toContainText(/Round [1-9] of/);
  await button(page, 'Pause').click();
  await timeline.press('End');
  await expect(timeline).toHaveValue(String(result.skirmish.samples[0].turns));
  await expect(button(page, 'Step Forward')).toBeDisabled();
  await button(page, 'Reset').click();
  await expect(timeline).toHaveValue('0');
  await button(page, 'Step Forward').click();
  await button(page, 'Play').click();
  await samples.selectOption({ label: 'Sample 2' });
  await expect(timeline).toHaveValue('0');
  await expect(button(page, 'Play')).toBeEnabled();
  await expect(replay).toContainText('Deployment');
  await expect(page.getByText('Match 2 · Swapped')).toBeVisible();
  await expect.poll(async () => (await unit.boundingBox())!.x).toBeGreaterThan(moved.x + 200);
  expect(await saved()).toEqual(original);
  expect(await latest(page)).toEqual(result);
});

test('loads an earlier snapshot after reload without its board and deletes it with a backup', async ({ page }) => {
  const first = await latest(page);
  await button(page, 'Save Snapshot').click();
  await expect(page.getByText('✓ Snapshot saved')).toBeVisible();
  await button(page, 'Re-run').click();
  await expect.poll(async () => (await latest(page)).id).not.toBe(first.id);
  const current = await latest(page);
  await page.evaluate(() => localStorage.removeItem('bgb.simulate.boards.v1'));
  await page.reload();
  await page.locator('.sk-snapshots summary').click();
  await button(page, 'Load snapshot Relay · 10 matches').click();
  await expect(page.getByText('Viewing snapshot')).toBeVisible();
  await expect(page.getByText(/Showing the original board dimensions/)).toBeVisible();
  await expect(page.getByTestId('board-preview').getByText('36 IN / X')).toBeAttached();
  await expect(button(page, 'Re-run')).toBeDisabled();
  const download = page.waitForEvent('download');
  await button(page, 'Export CSV').click();
  expect((await readFile(await (await download).path(), 'utf8')).split('\r\n')[1].split(',')[0]).toBe(first.id);
  expect(await latest(page)).toEqual(current);
  await page.locator('.sk-snapshots summary').click();
  await button(page, 'Delete snapshot Relay · 10 matches').click();
  await expect(page.getByText('Viewing snapshot')).toBeHidden();
  await page.reload();
  await expect(button(page, /Load snapshot/)).toHaveCount(0);
  const stored = await page.evaluate(() => ['bgb.simulate.snapshots.v1', 'bgb.simulate.snapshots.v1.previous']
    .map(key => JSON.parse(localStorage.getItem(key)!)));
  expect(stored[0]).toEqual([]);
  expect(stored[1]).toEqual([expect.objectContaining({ ...first, snapshotName: 'Relay · 10 matches' })]);
});

test('downloads ten per-match CSV rows including run metadata', async ({ page }) => {
  const result = await latest(page);
  const download = page.waitForEvent('download');
  await button(page, 'Export CSV').click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^skirmish-report-.*\.csv$/);
  const [header, ...rows] = (await readFile(await file.path(), 'utf8')).trimEnd().split('\r\n');
  expect(header).toBe('run_id,completed_at,board,width_in,depth_in,seed,completed,total,match_index,swapped_sides,first_team,winner,ended_by,rounds_played,team_a_vp,team_b_vp,team_a_objective_vp,team_b_objective_vp,team_a_kill_vp,team_b_kill_vp,team_a_surviving,team_b_surviving,team_a_damage,team_b_damage');
  expect(rows).toHaveLength(10);
  rows.forEach((row, i) => {
    const fields = row.split(',');
    expect(fields).toHaveLength(24);
    expect(fields.slice(0, 9)).toEqual([result.id, result.completedAt, 'Relay', '36', '24', '42', '10', '10', String(i)]);
    expect(fields[11]).toBe(result.skirmish.records[i].winner);
  });
});

test('passes desktop axe checks, re-runs and returns to the editable setup', async ({ page }) => {
  const first = await latest(page);
  await button(page, 'Save Snapshot').click();
  expect(await page.locator('.sim-report').evaluate(el => el.scrollHeight <= el.clientHeight)).toBe(true);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(v => [v.id, v.nodes.map(n => [n.target, n.failureSummary])])).toEqual([]);
  await button(page, 'Re-run').click();
  await expect.poll(async () => (await latest(page)).id).not.toBe(first.id);
  await button(page, 'Edit Setup').click();
  await expect(button(page, 'Full Skirmish')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Run 10 Matches')).toBeEnabled();
});
