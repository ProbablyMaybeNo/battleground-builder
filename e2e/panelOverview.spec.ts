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
 await p.getByRole('tab',{name:'Simulations'}).click();
 await expect(p.getByRole('heading',{name:'Simulation setup'})).toBeVisible();
 expect(errors).toEqual([]);
});
