import {test,expect} from '@playwright/test';
import {SIDE_PANELS,closeFieldGuide,openFieldGuide,panelToggle} from './panels';
for(const width of [1440,1024])test(`all menu overviews at ${width}`,async({page:p})=>{
 const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));await p.setViewportSize({width,height:900});await p.goto('/');
 for(const name of SIDE_PANELS){
  await panelToggle(p,name).click();
  const panel=p.locator('.side-panel :is(.panel-content, .lib-body)');await expect(panel).toBeVisible();expect(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
  await p.screenshot({animations:'disabled',path:`verification/overview-${width}-${name.replace(' ','-')}.png`});
 }
 // The Field Guide is the Help drawer: reviewed on its own and dismissed again.
 const guide=await openFieldGuide(p);
 expect(await guide.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
 await p.screenshot({animations:'disabled',path:`verification/overview-${width}-Field-guide.png`});
 await closeFieldGuide(p);
 await p.getByRole('tab',{name:'Library',exact:true}).click();
 const categories=width<1280?p.getByRole('combobox',{name:'Library category'}):p.getByRole('navigation',{name:'Library categories'});
 for(const name of ['Stats','Factions','Equipment','Units','Teams','Game system'])await expect(categories.getByRole(width<1280?'option':'button',{name:new RegExp('^'+name)})).toHaveCount(1);
 await expect(p.locator('.side-panel').getByRole('tab')).toHaveCount(0);await p.getByRole('button',{name:'New stat',exact:true}).click();
 await expect(p.getByRole('dialog')).toHaveCount(0);
 await p.getByLabel('Stat name').fill('STR');await p.getByRole('button',{name:'Save stat',exact:true}).click();
 await p.getByRole('button',{name:'Edit STR',exact:true}).click();await expect(p.getByLabel('Stat name')).toHaveValue('STR');await p.getByRole('button',{name:'Cancel',exact:true}).click();
 expect(errors).toEqual([]);
});
