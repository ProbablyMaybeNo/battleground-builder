import { test, expect, type Page } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import os from 'node:os';
import { battleExample } from '../src/simulation/battleExample';
import { emptyBoard, makeStructure } from '../src/domain/model';
import { setupFromTeams } from '../src/simulation/deployment';
import { defaultSpatialConfig } from '../src/simulation/spatialGeometry';
import { defaultMilestoneConfiguration } from '../src/simulation/milestoneDefinitions';
import { defaultPhase2Configuration } from '../src/simulation/phase2Completion';
import { referenceMechanics } from '../src/simulation/mechanics';
import { defaultBattleRules, startBattle } from '../src/simulation/battleRuntime';

const objectiveSetup = () => {
  const setup = battleExample();
  const objective = setup.board.markers.find(marker => marker.id === 'demo-objective')!;
  objective.x = 4;
  objective.y = 6;
  objective.w = 4;
  objective.d = 4;
  return setup;
};

function authoredPackage(kind: 'summed-roll-over' | 'success-pool' | 'opposed-roll-under', setup: ReturnType<typeof battleExample>) {
  const refs = referenceMechanics();
  const [attack, hacking] = kind === 'summed-roll-over' ? [refs[0], refs[0]] : kind === 'success-pool' ? [refs[1], refs[1]] : [refs[2], refs[3]];
  const packageValue = defaultMilestoneConfiguration(setup, structuredClone(attack), structuredClone(hacking));
  packageValue.name = `Phase 2 ${kind}`;
  packageValue.system.name = packageValue.name;
  packageValue.phase2 = defaultPhase2Configuration(setup, packageValue.system.id, packageValue.system.revision);
  packageValue.phase2.name = packageValue.name;
  return packageValue;
}

async function importSetup(page: Page, setup: ReturnType<typeof battleExample>) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Toggle Battle panel' }).click();
  await page.getByLabel('Import battle setup', { exact: true }).setInputFiles({ name: 'phase2-setup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(setup)) });
}

async function importPackageThroughAuthoring(page: Page, value: unknown) {
  await page.getByRole('button', { name: 'Author actions, effects and advanced rules' }).click();
  const dialog = page.getByRole('dialog', { name: 'Game system and advanced rules' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'scenario / terrain', exact: true }).click();
  await expect(dialog.getByText('LINKED TERRAIN / SCENARIO / OBJECTIVES', { exact: true })).toBeVisible();
  await expect(dialog.getByLabel('Phase 2 package (structured JSON)', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'system', exact: true }).click();
  const chooser = page.waitForEvent('filechooser');
  await dialog.getByRole('button', { name: 'Import', exact: true }).click();
  await (await chooser).setFiles({ name: 'phase2-system.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(value)) });
  await expect(dialog.getByRole('status')).toContainText('Package imported and validated.');
  await dialog.getByRole('button', { name: 'Save system', exact: true }).click();
  await expect(dialog).toHaveCount(0);
}

test('authors and plays the three reference systems through the Phase 2 browser matrix', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const kind of ['summed-roll-over', 'success-pool', 'opposed-roll-under'] as const) {
    const setup = objectiveSetup();
    await importSetup(page, setup);
    await importPackageThroughAuthoring(page, authoredPackage(kind, setup));
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('nexus.manual-mechanics.v1')!));
    expect(saved.name).toBe(`Phase 2 ${kind}`);
    expect(saved.phase2.objectives[0].kind).toBe('capture');
    const authoredRules = defaultBattleRules(setup);
    authoredRules.healthStatId = 'health';
    authoredRules.milestone = saved;
    authoredRules.phase2 = saved.phase2;
    const authoredRuntime = startBattle(setup, authoredRules, 42);
    expect(authoredRuntime.phase2?.configuration.name).toBe(`Phase 2 ${kind}`);
    await page.getByLabel('Import battle', { exact: true }).setInputFiles({ name: `${kind}.json`, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(authoredRuntime)) });
    const phase = page.getByRole('region', { name: 'Scenario, terrain and objectives' });
    await expect(phase).toBeVisible();
    await expect(phase).toContainText(`Phase 2 ${kind}`);
    await page.getByLabel('Active unit', { exact: true }).selectOption(setup.units[0].id);
    await phase.getByRole('button', { name: 'capture objective', exact: true }).click();
    await expect(phase.getByText('1 points', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    const runtime = await page.evaluate(() => JSON.parse(localStorage.getItem('nexus.battle.runtime.v1')!));
    expect(runtime.phase2.score.cyan).toBe(1);
    expect(runtime.status).toBe('finished');
    await page.getByRole('button', { name: 'Return to editor', exact: true }).click();
    expect(errors).toEqual([]);
  }
});

function performanceSetup(unitsPerTeam: number, structureCount: number) {
  const board = emptyBoard(structureCount >= 100 ? 120 : 72, structureCount >= 100 ? 120 : 72);
  board.name = `${unitsPerTeam * 2} unit ${structureCount} structure performance sector`;
  const side = Math.ceil(Math.sqrt(structureCount));
  const stride = structureCount >= 100 ? 10 : 12;
  for (let index = 0; index < structureCount; index++) {
    const x = 2 + (index % side) * stride;
    const y = 2 + Math.floor(index / side) * stride;
    const structure = makeStructure(board, 'container', { x, y, w: 4, d: 4 });
    board.structures.push(structure);
  }
  const source = battleExample();
  source.content.teams[0].units[0].quantity = unitsPerTeam;
  source.content.teams[1].units[0].quantity = unitsPerTeam;
  const setup = setupFromTeams(board, source.content, ['cyan', 'amber']);
  const gridSide = Math.ceil(Math.sqrt(unitsPerTeam * 2));
  const start = structureCount >= 100 ? 100 : 56;
  const spacing = 1.8;
  setup.units.forEach((unit, index) => {
    unit.position = { x: start + (index % gridSide) * spacing, y: start + Math.floor(index / gridSide) * spacing, z: 0 };
  });
  setup.spatial = defaultSpatialConfig(board);
  return setup;
}

async function captureFrames(page: Page) {
  return page.evaluate(() => new Promise<number[]>(resolve => {
    const frames: number[] = [];
    let previous = performance.now();
    const next = (now: number) => {
      frames.push(now - previous);
      previous = now;
      if (frames.length < 130) requestAnimationFrame(next); else resolve(frames.slice(10));
    };
    requestAnimationFrame(next);
  }));
}

test('captures fresh 50-unit/25-structure and 100-unit/100-structure browser performance evidence', async ({ page }) => {
  test.setTimeout(120000);
  for (const workload of [{ units: 25, structures: 25, file: 'phase2-performance-50u-25s.json' }, { units: 50, structures: 100, file: 'phase2-performance-100u-100s.json' }]) {
    const setup = performanceSetup(workload.units, workload.structures);
    await importSetup(page, setup);
    await expect(page.getByRole('button', { name: 'Start battle', exact: true })).toBeVisible();
    const frames = await captureFrames(page);
    const ordered = [...frames].sort((a, b) => a - b);
    const median = ordered[Math.floor(ordered.length / 2)];
    const p95 = ordered[Math.floor(ordered.length * 0.95)];
    const evidence = { workload: { units: workload.units * 2, structures: workload.structures }, sampleFrames: frames.length, medianMs: Number(median.toFixed(2)), p95Ms: Number(p95.toFixed(2)), blockingThresholdMs: 200, browser: 'Chrome via Playwright', host: `${os.platform()} ${os.arch()} ${os.cpus()[0]?.model ?? 'unknown'}`, capturedAt: new Date().toISOString() };
    await writeFile(`verification/${workload.file}`, JSON.stringify(evidence, null, 2), 'utf8');
    expect(evidence.medianMs).toBeLessThanOrEqual(50);
    expect(evidence.p95Ms).toBeLessThanOrEqual(100);
    expect(Math.max(...frames)).toBeLessThanOrEqual(200);
  }
});
