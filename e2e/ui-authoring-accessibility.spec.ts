import {test,expect} from '@playwright/test';

test('all Library editors announce failed saves, keep drafts and recover without changing the board',async({page})=>{
  await page.setViewportSize({width:768,height:600});await page.goto('/');
  const board=await page.evaluate(()=>localStorage.getItem('nexus.board.draft.v1'));
  await page.getByRole('tab',{name:'Library',exact:true}).click();
  for(const [kind,label] of [['Stat','Stat name'],['Faction','Faction name'],['Unit','Profile name'],['Team','Team name'],['equipment','Item name']]){
    await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:new RegExp('^'+(kind==='equipment'?'Equipment':kind+'s'))}).click();
    const trigger=page.getByRole('button',{name:`New ${kind}`,exact:true});await trigger.click();
    const dialog=page.getByRole('dialog');await expect(dialog).toBeVisible();
    const field=dialog.getByLabel(label,{exact:true});await field.fill('');await field.press('Tab');
    await dialog.getByRole('button',{name:'Save',exact:true}).click();
    const error=dialog.getByRole('alert');await expect(error).toBeVisible();await expect(error).toBeFocused();
    await dialog.getByRole('button',{name:'Save',exact:true}).click();await expect(error).toBeFocused();
    expect(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
    await field.fill(`Verified ${kind}`);await field.press('Tab');
    if(kind==='Stat'){
      await dialog.getByLabel('Minimum',{exact:true}).fill('12');await dialog.getByLabel('Minimum',{exact:true}).press('Tab');
      await dialog.getByRole('button',{name:'Save',exact:true}).click();await expect(error).toBeFocused();
      await dialog.getByLabel('Maximum',{exact:true}).fill('20');await dialog.getByLabel('Maximum',{exact:true}).press('Tab');
    }
    await dialog.getByRole('button',{name:'Save',exact:true}).click();await expect(dialog).toHaveCount(0);await expect(trigger).toBeFocused();
    await expect(page.getByRole('button',{name:`Verified ${kind}`,exact:true})).toBeVisible();
  }
  expect(await page.evaluate(()=>localStorage.getItem('nexus.board.draft.v1'))).toBe(board);
});

test('Library dialogs retain drafts, isolate shortcuts and wrap focus at a narrow viewport',async({page})=>{
  await page.setViewportSize({width:600,height:600});await page.goto('/');
  await page.getByRole('tab',{name:'Library',exact:true}).click();
  for(const [kind,label] of [['Stat','Stat name'],['Faction','Faction name'],['Unit','Profile name'],['Team','Team name'],['equipment','Item name']]){
    await page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:new RegExp('^'+(kind==='equipment'?'Equipment':kind+'s'))}).click();
    const trigger=page.getByRole('button',{name:`New ${kind}`,exact:true});await trigger.click();
    const dialog=page.getByRole('dialog');const close=dialog.locator('.authoring-header button');
    await dialog.getByLabel(label,{exact:true}).fill(`Draft ${kind}`);await dialog.getByLabel(label,{exact:true}).press('Tab');
    await close.focus();await page.keyboard.press('Shift+Tab');expect(await dialog.evaluate(e=>e.contains(document.activeElement))).toBe(true);
    await page.keyboard.press('Tab');await expect(close).toBeFocused();await page.keyboard.press('b');
    expect(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
    expect(await dialog.locator('.authoring-body').evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
    await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);await expect(trigger).toBeFocused();
    await trigger.click();await expect(dialog.getByLabel(label,{exact:true})).toHaveValue(`Draft ${kind}`);await page.keyboard.press('Escape');
  }
  // The Build tool only renders on Board: return there to confirm B inside the dialogs never entered Build.
  await page.getByRole('tab',{name:'Board',exact:true}).click();
  await expect(page.getByTitle('Build (B)',{exact:true})).toHaveAttribute('aria-pressed','false');
});

test('Mechanics failed saves announce the error and retain the editable draft',async({page})=>{
  await page.goto('/');await page.getByRole('tab',{name:'Mechanics',exact:true}).click();await page.getByRole('button',{name:'New mechanic',exact:true}).click();
  const dialog=page.getByRole('dialog');await dialog.getByLabel('Mechanic name').fill('');await dialog.getByLabel('Mechanic name').press('Tab');
  await dialog.getByRole('button',{name:'Save mechanic in this browser',exact:true}).click();await expect(dialog.getByRole('alert')).toBeFocused();
  await dialog.getByLabel('Mechanic name').fill('Verified mechanic');await dialog.getByLabel('Mechanic name').press('Tab');
  await dialog.getByRole('button',{name:'Save mechanic in this browser',exact:true}).click();await expect(dialog).toHaveCount(0);
});
