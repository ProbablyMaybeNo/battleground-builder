import {openGameSystem,returnToBattleRules,turnAdvancedOn} from './panels';
import {defaultBattleRules,startBattle} from '../src/simulation/battleRuntime';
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
  await turnAdvancedOn(page);
  await page.goto('/');
  await page.getByRole('tab',{name:'Battle',exact:true}).click();
  await page.getByLabel('Import battle setup', { exact: true }).setInputFiles({ name: 'phase2-setup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(setup)) });if(await page.getByRole('button',{name:'Review rules',exact:true}).isVisible())await page.getByRole('button',{name:'Review rules',exact:true}).click();
}

async function importPackageThroughAuthoring(page: Page, value: unknown) {
  await openGameSystem(page);
  await page.getByRole('button', { name: 'Author actions, effects and advanced rules' }).click();
  const dialog = page.getByRole('dialog', { name: 'Game system and advanced rules' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'scenario / terrain', exact: true }).click();
  await expect(dialog.getByText('LINKED TERRAIN / SCENARIO / OBJECTIVES', { exact: true })).toBeVisible();
  await dialog.locator('summary').filter({hasText:'Phase 2 package (structured JSON)'}).click();
  await expect(dialog.getByLabel('Phase 2 package (structured JSON)', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'system', exact: true }).click();
  const chooser = page.waitForEvent('filechooser');
  await dialog.getByRole('button', { name: 'Import', exact: true }).click();
  await (await chooser).setFiles({ name: 'phase2-system.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(value)) });
  await expect(dialog.getByRole('status')).toContainText('Package imported and validated.');
  await dialog.getByRole('button', { name: 'Save system', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await returnToBattleRules(page);
  await expect(dialog).toHaveCount(0);
}

test('authors and plays the three reference systems through the Phase 2 browser matrix', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const kind of ['summed-roll-over', 'success-pool', 'opposed-roll-under'] as const) {
    const setup = objectiveSetup();
    await importSetup(page, setup);
    await importPackageThroughAuthoring(page, authoredPackage(kind, setup));
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('nexus.game-system.v1')!).package);
    expect(saved.name).toBe(`Phase 2 ${kind}`);
    expect(saved.phase2.objectives[0].kind).toBe('capture');
    await page.getByLabel('Seed', { exact: true }).fill('42');
    await page.getByRole('button', { name: 'Start battle', exact: true }).click();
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
    await page.screenshot({ path: `verification/phase2-reference-${kind}.png`, fullPage: true });
    await page.getByRole('button', { name: 'Back to board editor', exact: true }).click();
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

test('captures fresh 50-unit/25-structure and 100-unit/100-structure browser performance evidence', async ({ page }, info) => {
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
    await writeFile(info.outputPath(workload.file), JSON.stringify(evidence, null, 2), 'utf8');
    expect(evidence.medianMs).toBeLessThanOrEqual(workload.structures===25?33:50);
    expect(evidence.p95Ms).toBeLessThanOrEqual(100);
    expect(Math.max(...frames)).toBeLessThanOrEqual(200);
  }
});

test('sustained 50-unit manual movement keeps input work bounded and saves exact state',async({page},info)=>{
 test.setTimeout(120000);const setup=performanceSetup(25,25),rules=defaultBattleRules(setup);rules.actionsPerUnit=40;rules.phase2=defaultPhase2Configuration(setup);rules.phase2.victory.threshold=100;const runtime=startBattle(setup,rules,42);
 await page.goto('/');await page.getByRole('tab',{name:'Battle',exact:true}).click();await page.getByLabel('Import battle',{exact:true}).setInputFiles({name:'sustained.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(runtime))});await page.getByLabel('Active unit',{exact:true}).selectOption(setup.units[0].id);
 await page.getByLabel('Destination Y',{exact:true}).fill('56');await page.getByLabel('Destination Y',{exact:true}).press('Tab');
 await page.evaluate(()=>{const timings:number[]=[],inputs:number[]=[];Object.assign(window,{phase2LongTasks:timings,phase3InputDurations:inputs});new PerformanceObserver(list=>inputs.push(...list.getEntries().map(e=>e.duration))).observe({type:'event',durationThreshold:16} as PerformanceObserverInit);new PerformanceObserver(list=>timings.push(...list.getEntries().map(e=>e.duration))).observe({type:'longtask'});});
 for(let index=0;index<20;index++){const x=page.getByLabel('Destination X',{exact:true});await x.fill(index%2?'56':'55');await x.press('Tab');await page.getByRole('button',{name:'Preview move',exact:true}).click();await page.getByRole('button',{name:'Commit move',exact:true}).click();}
 await page.getByRole('button',{name:'Save',exact:true}).click();const result=await page.evaluate(()=>({longTasks:(window as unknown as {phase2LongTasks:number[]}).phase2LongTasks,inputDurations:(window as unknown as {phase3InputDurations:number[]}).phase3InputDurations,saved:JSON.parse(localStorage.getItem('nexus.battle.runtime.v1')!)}));
 expect(result.saved.actions[setup.units[0].id]).toBe(20);expect(result.saved.setup.units[0].position).toEqual({x:56,y:56,z:0});await writeFile(info.outputPath('sustained-input.json'),JSON.stringify({actions:20,units:50,structures:25,inputDurations:result.inputDurations,inputP95Ms:[...(result.inputDurations??[])].sort((a,b)=>a-b)[Math.floor((result.inputDurations?.length??0)*.95)]??0,longTasks:result.longTasks,maxLongTaskMs:Math.max(0,...result.longTasks)},null,2));expect(Math.max(0,...result.longTasks)).toBeLessThanOrEqual(200);
});
