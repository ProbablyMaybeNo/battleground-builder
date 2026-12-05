import {openGameSystem,turnAdvancedOn} from './panels';
import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { battleExample } from '../src/simulation/battleExample';
import type { BattleRuntime } from '../src/simulation/battleRuntimeTypes';

async function importExample(page: Page, name = 'batch-11-18.json') {
  await page.goto('/');
  await page.getByRole('tab',{name:'Battle',exact:true}).click();
  await page.getByLabel('Import battle setup', { exact: true }).setInputFiles({
    name,
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(battleExample())),
  });if(await page.getByRole('button',{name:'Review rules',exact:true}).isVisible())await page.getByRole('button',{name:'Review rules',exact:true}).click();
}

async function saveRuntime(page: Page) {
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  return page.evaluate(() => JSON.parse(localStorage.getItem('nexus.battle.runtime.v1')!) as BattleRuntime);
}

test('authors, duplicates, exports and persists the complete advanced package', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await turnAdvancedOn(page);
  await importExample(page);
  await openGameSystem(page, battleExample().content);
  await page.getByRole('button', { name: 'Author actions, effects and advanced rules' }).click();
  const dialog = page.getByRole('dialog', { name: 'Game system and advanced rules' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('The package you save here applies to all new battles.', { exact: true })).toBeVisible();

  // The Library editor offers the deployed setup's starter pools, and a Save without edits stores nothing.
  await dialog.getByRole('button', { name: 'resources', exact: true }).click();
  await expect(dialog.getByLabel('Pool name')).toHaveValue('Cyan command');
  await expect(dialog.getByLabel('Definition', { exact: true }).first().locator('option')).toHaveText(['Cyan command', 'Amber command']);
  await dialog.getByRole('button', { name: 'Save system', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('Nothing was changed, so nothing new was saved.')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('nexus.game-system.v1'))).toBeNull();
  await page.getByRole('button', { name: 'Author actions, effects and advanced rules' }).click();
  await dialog.getByRole('button', { name: 'system', exact: true }).click();

  const packageId = () => dialog.locator('.property-line').filter({ hasText: 'Package ID' }).locator('b');
  const firstId = await packageId().innerText();
  await dialog.getByLabel('Package name').fill('Batch 11-18 acceptance package');
  await dialog.getByRole('button', { name: 'Duplicate package', exact: true }).click();
  await expect(dialog.getByLabel('Package name')).toHaveValue(/acceptance package copy$/);
  expect(await packageId().innerText()).not.toBe(firstId);

  await dialog.getByRole('button', { name: 'actions', exact: true }).click();
  await expect(dialog.getByText('REUSABLE ACTIONS', { exact: true })).toBeVisible();
  await dialog.getByLabel('Action name').fill('Batch support');
  await dialog.getByRole('button', { name: 'statuses', exact: true }).click();
  await expect(dialog.getByText('EXECUTABLE STATUSES', { exact: true })).toBeVisible();
  await dialog.getByLabel('Status name').fill('Batch focus');
  await dialog.getByRole('button', { name: 'sequences', exact: true }).click();
  await expect(dialog.getByText('MULTI-STEP RESOLUTION', { exact: true })).toBeVisible();
  await dialog.getByLabel('Maximum transitions').fill('9');
  await dialog.getByRole('button', { name: 'resources', exact: true }).click();
  await expect(dialog.getByText('SHARED POOLS', { exact: true })).toBeVisible();
  await dialog.getByLabel('Pool name').fill('Shared command');
  await dialog.getByRole('button', { name: 'equipment', exact: true }).click();
  await expect(dialog.getByText('USABLE EQUIPMENT', { exact: true })).toBeVisible();
  await dialog.getByLabel('Charges').fill('4');
  await dialog.getByRole('button', { name: 'interrupts', exact: true }).click();
  await expect(dialog.getByText('REACTION PRIORITY', { exact: true })).toBeVisible();
  await dialog.getByLabel('Priority').fill('21');
  await dialog.getByRole('button', { name: 'areas', exact: true }).click();
  await expect(dialog.getByText('AREA AND MULTIPLE TARGETS', { exact: true })).toBeVisible();
  await dialog.getByLabel('Template size').fill('4');
  await dialog.getByRole('button', { name: 'movement', exact: true }).click();
  await expect(dialog.getByText('ADVANCED AND FORCED MOVEMENT', { exact: true })).toBeVisible();
  await dialog.getByLabel('Maximum distance').fill('13');

  await dialog.getByRole('button', { name: 'system', exact: true }).click();
  const download = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Export', exact: true }).click();
  const exported = await download;
  expect(exported.suggestedFilename()).toMatch(/batch-11-18-acceptance-package-copy\.json/);
  const exportedPath = await exported.path();
  expect(exportedPath).toBeTruthy();
  const exportedBytes = await readFile(exportedPath!);
  expect(JSON.parse(exportedBytes.toString('utf8')).name).toMatch(/acceptance package copy$/);
  await dialog.getByLabel('Package name').fill('Temporary unsaved name');
  const chooser = page.waitForEvent('filechooser');
  await dialog.getByRole('button', { name: 'Import', exact: true }).click();
  await (await chooser).setFiles({name:'reimported-system.json',mimeType:'application/json',buffer:exportedBytes});
  await expect(dialog.getByRole('status')).toContainText('Package imported and validated.');
  await expect(dialog.getByLabel('Package name')).toHaveValue(/acceptance package copy$/);
  await dialog.getByRole('button', { name: 'Save system', exact: true }).click();
  await expect(dialog).toHaveCount(0);

  const savedConfig = await page.evaluate(() => JSON.parse(localStorage.getItem('nexus.game-system.v1')!).package);
  expect(savedConfig.name).toMatch(/acceptance package copy$/);
  expect(savedConfig.revision).toBeGreaterThanOrEqual(2);
  expect(savedConfig.sequences[0].maxTransitions).toBe(9);
  expect(savedConfig.pools[0].name).toBe('Shared command');
  expect(savedConfig.pools.map((pool: { name: string }) => pool.name)).toEqual(['Shared command', 'Amber command']);
  expect(savedConfig.recovery).toHaveLength(8);
  expect(savedConfig.interrupts[0].priority).toBe(21);
  expect(savedConfig.areas['suppressive-fire'].size).toBe(4);
  expect(savedConfig.movement[0].maxDistance).toBe(13);
  await page.getByRole('button', { name: 'Author actions, effects and advanced rules' }).click();
  await expect(page.getByRole('dialog').getByLabel('Package name')).toHaveValue(/acceptance package copy$/);
  expect(errors).toEqual([]);
});

test('plays authored support and hacking, inspects resources, and reloads equipment', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await importExample(page);
  await page.getByRole('button', { name: 'Start battle', exact: true }).click();
  let runtime = await saveRuntime(page);
  const actor = runtime.setup.units.find(unit => unit.teamId === runtime.teamOrder[runtime.turnIndex])!;
  const enemy = runtime.setup.units.find(unit => unit.teamId !== actor.teamId)!;
  await page.getByLabel('Active unit', { exact: true }).selectOption(actor.id);
  await page.getByLabel('Target', { exact: true }).selectOption(enemy.id);
  await expect(page.getByRole('region', { name: 'Shared resource pools' })).toBeVisible();
  await expect(page.getByText(/SHARED RESOURCES/)).toBeVisible();
  await page.locator('summary').filter({ hasText: 'Full resource ledger' }).click();
  await expect(page.getByLabel('Full resource ledger')).toContainText(/pools_initialized|Initialized/i);
  await page.screenshot({path:'verification/batch11-18-resource-ledger.png'});

  await page.locator('summary').filter({ hasText: 'Equipment and ammunition' }).click();
  await page.getByLabel('Equipment instance', { exact: true }).selectOption(`${actor.id}:service-rifle`);
  const before = (await saveRuntime(page)).milestone!.equipment.instances[`${actor.id}:service-rifle`];
  await page.getByRole('button', { name: 'Use item', exact: true }).click();
  runtime = await saveRuntime(page);
  expect(runtime.milestone!.equipment.instances[before.id].magazine).toBe((before.magazine ?? 0) - 1);
  // Reload is an AP action; cycle the turn through the other team so the
  // selected actor receives a fresh activation budget.
  await page.getByRole('button', { name: 'End turn', exact: true }).click();
  await page.getByRole('button', { name: 'End turn', exact: true }).click();
  await page.getByLabel('Active unit', { exact: true }).selectOption(actor.id);
  await page.getByLabel('Equipment instance', { exact: true }).selectOption(`${actor.id}:service-rifle`);
  await page.getByRole('button', { name: 'Reload', exact: true }).click();
  runtime = await saveRuntime(page);
  expect(runtime.milestone!.equipment.instances[before.id].magazine).toBe(3);

  await page.getByLabel('Authored action', { exact: true }).selectOption('override');
  await page.getByLabel('Authored action target', { exact: true }).selectOption('terrain:demo-terminal');
  await page.getByRole('button', { name: 'Execute Override', exact: true }).click();
  runtime = await saveRuntime(page);
  expect(runtime.milestone?.logs.join(' ')).toMatch(/Override|hacking|action/i);
  await page.getByRole('button', { name: 'End turn', exact: true }).click();
  await page.getByRole('button', { name: 'End turn', exact: true }).click();
  await page.getByLabel('Active unit', { exact: true }).selectOption(actor.id);
  await page.getByLabel('Authored action', { exact: true }).selectOption('support');
  await page.getByRole('button', { name: 'Execute Support', exact: true }).click();
  await expect.poll(async () => (await saveRuntime(page)).milestone?.statuses.statuses.length ?? 0).toBeGreaterThan(0);

  await page.locator('summary').filter({ hasText: 'Resolution sequence and morale' }).click();
  await page.getByRole('button', { name: 'Start sequence against selected target', exact: true }).click();
  await expect(page.getByText(/Pending step:/)).toBeVisible();
  const pending = await saveRuntime(page);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  const paused = await saveRuntime(page);
  await page.reload();
  await page.getByRole('tab',{name:'Battle',exact:true}).click();
  await page.getByText('Demos and saved battles',{exact:true}).click();await page.getByRole('button', { name: 'Load saved battle', exact: true }).click();
  expect(await saveRuntime(page)).toEqual(paused);
  expect(pending.milestone?.sequence?.currentStepId).toBeTruthy();
  await page.getByRole('button', { name: 'Resume', exact: true }).click();
  await page.getByLabel('Active unit', { exact: true }).selectOption(paused.milestone!.sequenceActorId!);
  await page.locator('summary').filter({ hasText: 'Resolution sequence and morale' }).click();
  await expect(page.getByText(/Pending step:/)).toBeVisible();
  const recordDie = async (value:string) => {
    const input=page.getByLabel(/Manual dice \(/);
    await input.fill(value);
    await input.press('Enter');
    await page.getByRole('button',{name:'Record dice without reroll',exact:true}).click();
  };
  await recordDie('6');
  await page.getByLabel('Step outcome').selectOption('success');
  await page.getByRole('button',{name:'Resolve current step',exact:true}).click();
  await expect(page.getByText(/Pending step: defense/)).toBeVisible();
  await recordDie('4');
  await page.getByLabel('Step outcome').selectOption('failure');
  await page.getByRole('button',{name:'Resolve current step',exact:true}).click();
  await expect(page.getByText(/Pending step: injury/)).toBeVisible();
  await recordDie('5');
  await page.getByLabel('Step outcome').selectOption('success');
  await page.getByLabel('Damage result').fill('2');
  await page.getByLabel('Damage result').press('Enter');
  await page.getByRole('button',{name:'Resolve current step',exact:true}).click();
  runtime=await saveRuntime(page);
  expect(runtime.milestone?.sequence?.status).toBe('complete');
  await page.getByRole('button',{name:'Trigger morale',exact:true}).click();
  await page.getByRole('button',{name:'Fail morale',exact:true}).click();
  await page.getByRole('button',{name:'Complete retreat',exact:true}).click();
  await page.getByRole('button',{name:'Rally',exact:true}).click();
  runtime=await saveRuntime(page);
  expect(runtime.milestone?.morale[actor.id].condition).toBe('steady');
  expect(errors).toEqual([]);
});
