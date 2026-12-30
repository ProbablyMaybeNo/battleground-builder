import { test, expect } from '@playwright/test';
test('board dimensions follow history while settings remain open', async ({page}) => {
  await page.goto('/');
  await page.getByRole('button',{name:'Toggle Canvas panel',exact:true}).click();await page.getByText('New board · dimensions',{exact:true}).click();
  for(const [name,value] of [['Width','48'],['Depth','24']]) {
    await page.getByRole('spinbutton',{name,exact:true}).fill(value); await page.keyboard.press('Tab');
  }
  await page.getByRole('button',{name:'Create blank board',exact:true}).click();
  await page.keyboard.press('Control+z');
  await expect(page.getByRole('spinbutton',{name:'Width',exact:true})).toHaveValue('36');
  await expect(page.getByRole('spinbutton',{name:'Depth',exact:true})).toHaveValue('36');
});
test('undo during footprint drawing cancels the pending edit', async ({page:p}) => {
  await p.goto('/');
  await p.getByRole('button',{name:'Toggle Canvas panel',exact:true}).click();await p.getByText('New board · dimensions',{exact:true}).click();
  await p.getByRole('button',{name:'Create blank board',exact:true}).click();
  await p.getByRole('button',{name:'Close Board settings',exact:true}).click();
  await p.getByRole('button',{name:'Toggle Camera panel',exact:true}).click();
  await p.getByRole('button',{name:'Top down',exact:true}).click();
  await p.getByRole('button',{name:'Close Camera',exact:true}).click();
  await p.getByRole('button',{name:'Toggle grid visibility',exact:true}).click();
  await p.getByRole('button',{name:'Build B',exact:true}).click();
  await p.mouse.move(486,198); await p.mouse.down({button:'right'}); await p.mouse.move(574,321,{steps:8});
  await p.keyboard.press('Control+z');
  const before = await p.evaluate(()=>localStorage.getItem('nexus.board.draft.v1'));
  await p.mouse.up({button:'right'});
  expect(await p.evaluate(()=>localStorage.getItem('nexus.board.draft.v1'))).toBe(before);
});

test('lost pointer capture cancels a footprint and the next drag still works',async({page:p})=>{
 await p.goto('/');await p.getByRole('button',{name:'Toggle Canvas panel',exact:true}).click();await p.getByText('New board · dimensions',{exact:true}).click();await p.getByRole('button',{name:'Create blank board',exact:true}).click();await p.getByRole('button',{name:'Close Board settings',exact:true}).click();
 await p.getByRole('button',{name:'Toggle Camera panel',exact:true}).click();await p.getByRole('button',{name:'Top down',exact:true}).click();await p.getByRole('button',{name:'Close Camera',exact:true}).click();await p.getByRole('button',{name:'Build B',exact:true}).click();
 await p.mouse.move(496,198);await p.mouse.down({button:'right'});await p.mouse.move(584,321,{steps:8});
 await p.locator('canvas').evaluate(canvas=>{for(let id=0;id<10;id++)if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);});
 await p.mouse.move(585,321);await p.mouse.up({button:'right'});
 expect(await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.board.draft.v1')!).structures)).toHaveLength(0);
 await p.mouse.move(496,198);await p.mouse.down({button:'right'});await p.mouse.move(584,321,{steps:8});await p.mouse.up({button:'right'});
 expect(await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.board.draft.v1')!).structures)).toHaveLength(1);
});

test('mode shortcuts work while a workspace panel owns focus', async ({page:p}) => {
 await p.goto('/');
 await p.getByRole('button',{name:'Toggle Canvas panel',exact:true}).click();
 await p.keyboard.press('b'); await expect(p.getByRole('button',{name:'Build B',exact:true})).toHaveAttribute('aria-pressed','true');
 await p.keyboard.press('p'); await expect(p.getByRole('button',{name:'Place P',exact:true})).toHaveAttribute('aria-pressed','true');
 await p.keyboard.press('v'); await expect(p.getByRole('button',{name:'Select V',exact:true})).toHaveAttribute('aria-pressed','true');
});

test('releasing a footprint outside the canvas cancels the gesture', async ({page:p}) => {
 await p.goto('/');
 await p.getByRole('button',{name:'Toggle Canvas panel',exact:true}).click();
 await p.getByText('New board · dimensions',{exact:true}).click();
 await p.getByRole('button',{name:'Create blank board',exact:true}).click();
 await p.getByRole('button',{name:'Close Board settings',exact:true}).click();
 await p.getByRole('button',{name:'Build B',exact:true}).click();
 const rect=await p.locator('canvas').evaluate((canvas)=>{const r=canvas.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom};});
 await p.mouse.move(rect.left+80,rect.top+80); await p.mouse.down({button:'right'});
 await p.mouse.move(rect.right+40,rect.bottom+40,{steps:5}); await p.mouse.up({button:'right'});
 expect(await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.board.draft.v1')!).structures)).toHaveLength(0);
});
