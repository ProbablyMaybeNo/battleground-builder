import {test,expect,type Page} from '@playwright/test';

const KINDS=[['stat','Stat name','Stats'],['faction','Faction name','Factions'],['unit','Profile name','Units'],['team','Team name','Teams'],['equipment','Item name','Equipment']];
const openCategory=(page:Page,list:string)=>page.getByRole('navigation',{name:'Library categories'}).getByRole('button',{name:new RegExp('^'+list)}).click();
/** The Library body and each of its scrolling panes stay within their own width. */
const overflowing=(page:Page)=>page.locator('.side-panel :is(.lib-body, .lib-body .ui-panel, .lib-scroll, .lib-footer)').evaluateAll(nodes=>nodes.filter(node=>node.scrollWidth>node.clientWidth+1).map(node=>node.className));

test('all Library editors announce failed saves, keep drafts and recover without changing the board',async({page})=>{
  await page.setViewportSize({width:768,height:600});await page.goto('/');
  const board=await page.evaluate(()=>localStorage.getItem('nexus.board.draft.v1'));
  await page.getByRole('tab',{name:'Library',exact:true}).click();
  for(const [kind,label,list] of KINDS){
    await openCategory(page,list);
    const trigger=page.getByRole('button',{name:`New ${kind}`,exact:true});await trigger.click();
    const save=page.getByRole('button',{name:`Save ${kind}`,exact:true});
    const field=page.getByLabel(label,{exact:true});await field.fill('');await field.press('Tab');
    // A failed save moves focus to the field at fault, which carries the message; the footer counts problems.
    const failed=async(target:typeof field,message:RegExp)=>{
      await expect(target).toBeFocused();
      await expect(target).toHaveAttribute('aria-invalid','true');
      await expect(target).toHaveAccessibleDescription(message);
      await expect(page.getByRole('status').filter({hasText:/problems? to fix/})).toBeVisible();
    };
    await save.click();await failed(field,/Give this .+ a name\./);
    await save.click();await failed(field,/Give this .+ a name\./);
    expect(await overflowing(page)).toEqual([]);
    await field.fill(`Verified ${kind}`);await field.press('Tab');
    if(kind==='stat'){
      await page.getByLabel('Minimum',{exact:true}).fill('12');await page.getByLabel('Minimum',{exact:true}).press('Tab');
      await save.click();await failed(page.getByLabel('Maximum',{exact:true}),/Maximum must be at least the minimum\./);
      await page.getByLabel('Maximum',{exact:true}).fill('20');await page.getByLabel('Maximum',{exact:true}).press('Tab');
    }
    await save.click();await expect(save).toHaveCount(0);
    await expect(page.getByRole('button',{name:`Edit Verified ${kind}`,exact:true})).toBeFocused();
    await expect(page.getByRole('button',{name:`Verified ${kind}`,exact:true})).toBeVisible();
  }
  expect(await page.evaluate(()=>localStorage.getItem('nexus.board.draft.v1'))).toBe(board);
});

test('Library dialogs retain drafts, isolate shortcuts and wrap focus at a narrow viewport',async({page})=>{
  await page.setViewportSize({width:600,height:600});await page.goto('/');
  await page.getByRole('tab',{name:'Library',exact:true}).click();
  for(const [kind,label,list] of KINDS){
    await openCategory(page,list);
    const trigger=page.getByRole('button',{name:`New ${kind}`,exact:true});await trigger.click();
    const field=page.getByLabel(label,{exact:true});
    await field.fill(`Draft ${kind}`);await field.press('Tab');
    const cancel=page.getByRole('button',{name:'Cancel',exact:true});
    await cancel.focus();await page.keyboard.press('b');
    expect(await overflowing(page)).toEqual([]);
    await field.focus();await page.keyboard.press('Escape');
    const dialog=page.getByRole('dialog',{name:/^Save changes to /});await expect(dialog).toBeVisible();
    const first=dialog.getByRole('button',{name:'Save',exact:true}),last=dialog.getByRole('button',{name:'Keep editing',exact:true});
    const inside=()=>dialog.evaluate(e=>e.contains(document.activeElement));
    await first.focus();await page.keyboard.press('Shift+Tab');expect(await inside()).toBe(true);await expect(last).toBeFocused();
    await page.keyboard.press('Tab');expect(await inside()).toBe(true);await expect(first).toBeFocused();
    for(const key of ['Tab','Tab','Tab','Shift+Tab','Shift+Tab','Shift+Tab']){await page.keyboard.press(key);expect(await inside()).toBe(true);}
    await expect(first).toBeFocused();
    await last.focus();await page.keyboard.press('b');
    expect(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
    await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);await expect(field).toHaveValue(`Draft ${kind}`);await expect(field).toBeFocused();
    await cancel.click();await expect(field).toHaveCount(0);await expect(trigger).toBeFocused();
  }
  // The Build tool only renders on Board: return there to confirm B inside the editors never entered Build.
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
