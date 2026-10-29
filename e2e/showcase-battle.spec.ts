import {test, expect} from '@playwright/test';

test('showcase demo steps, runs with real simulation checks, and restores the editor', async ({page}, info) => {
  test.setTimeout(180000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  const original = await page.evaluate(async () => {
    const {useEditor} = await import('/src/state/editor.ts');
    return structuredClone(useEditor.getState().board);
  });
  await page.getByRole('button', {name:'Toggle Battle panel', exact:true}).click();
  await page.getByText('Demos and saved battles', {exact:true}).click();
  await page.getByRole('button', {name:'Run demo battle', exact:true}).click();
  const controls = page.getByRole('region', {name:'Automated players', exact:true});
  await expect(controls).toBeVisible();
  await expect(controls.getByLabel('cyan control', {exact:true})).toHaveValue('automated');
  await controls.getByRole('button', {name:'Step one action', exact:true}).click();
  await expect(controls.getByRole('status')).toContainText('paused · 1 steps');
  await page.waitForTimeout(1200);
  await expect(controls.getByRole('status')).toContainText('paused · 1 steps');
  await page.screenshot({path:info.outputPath('relay-outpost.png')});
  await controls.getByLabel('Automation speed', {exact:true}).selectOption('50');
  await controls.getByRole('button', {name:'Run automation', exact:true}).click();
  await expect(controls.getByRole('status')).toContainText('finished', {timeout:150000});
  const result = await page.evaluate(async () => {
    const {useCombat} = await import('/src/state/combat.ts');
    const runtime = useCombat.getState().runtime!;
    return {status:runtime.status, checks:runtime.checkIndex, units:runtime.setup.units.length};
  });
  expect(result).toMatchObject({status:'finished', units:6});
  expect(result.checks).toBeGreaterThan(0);
  await page.getByRole('button', {name:'Back to board editor', exact:true}).click();
  expect(await page.evaluate(async () => {
    const {useEditor} = await import('/src/state/editor.ts');
    return useEditor.getState().board;
  })).toEqual(original);
  expect(errors).toEqual([]);
});
