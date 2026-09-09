import {test,expect} from '@playwright/test';
for(const width of [1440,1024])test(`all menu overviews at ${width}`,async({page:p})=>{
 const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));await p.setViewportSize({width,height:900});await p.goto('/');
 for(const name of ['Board','Structures','Objects','Camera','Mechanics','Library','Battle','Field guide']){
  await p.getByRole('button',{name:name==='Field guide'?'Toggle Field guide':`Toggle ${name} panel`,exact:true}).click();
  const panel=p.locator('.side-panel .panel-content');await expect(panel).toBeVisible();expect(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
  await p.screenshot({animations:'disabled',path:`verification/overview-${width}-${name.replace(' ','-')}.png`});
 }
 await p.getByRole('button',{name:'Toggle Library panel',exact:true}).click();
 for(const name of ['Stats','Factions','Units','Teams','Equipment'])await expect(p.locator(`#library-${name.toLowerCase()}`)).toBeAttached();
 await expect(p.getByRole('tab')).toHaveCount(0);await p.getByRole('button',{name:'New Stat',exact:true}).click();
 const dialog=p.getByRole('dialog');await expect(dialog).toBeVisible();expect((await dialog.boundingBox())!.width).toBeGreaterThan(width*.7);
 await p.getByLabel('Stat name').fill('STR');await p.getByRole('button',{name:'Save',exact:true}).click();await expect(dialog).toHaveCount(0);
 const entry=p.getByRole('button',{name:'STR',exact:true}).first();await expect(entry).toHaveAttribute('aria-expanded','true');await entry.click();await expect(entry).toHaveAttribute('aria-expanded','false');await entry.click();await expect(p.getByRole('region',{name:'STR details'})).toContainText('Allowed range');
 expect(errors).toEqual([]);
});
