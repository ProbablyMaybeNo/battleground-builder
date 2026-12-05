import {test,expect} from '@playwright/test';
import {SIDE_PANELS,closeFieldGuide,openFieldGuide,panelToggle} from './panels';

for(const viewport of [{width:1440,height:900},{width:1024,height:720},{width:768,height:600},{width:768,height:480},{width:1024,height:480}]) {
 test(`workspace chrome stays usable at ${viewport.width}x${viewport.height}`,async({page})=>{
  await page.setViewportSize(viewport);
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto('/');
  for(const name of SIDE_PANELS) {
   const toggle=panelToggle(page,name);
   await toggle.click();
   // Rail buttons expand a drawer; workspace tabs are selected. Library and Mechanics cover the board.
   const tab=await toggle.getAttribute('role')==='tab';
   await expect(toggle).toHaveAttribute(tab?'aria-selected':'aria-expanded','true');
   const panel=page.locator('.side-panel');
   await expect(panel).toBeVisible();
   const bounds=(await panel.boundingBox())!;
   expect(bounds.x).toBeGreaterThanOrEqual(tab?0:76);
   expect(bounds.x+bounds.width).toBeLessThanOrEqual(viewport.width);
   expect(bounds.y+bounds.height).toBeLessThanOrEqual(viewport.height);
   // The Library's body replaces `.panel-content`; its scrolling panes are held to the same width rule.
   expect(await page.locator('.side-panel :is(.panel-content, .lib-body)').evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
   if(name==='Library')expect(await page.locator('.side-panel :is(.lib-body .ui-panel, .lib-scroll)').evaluateAll(nodes=>nodes.filter(node=>node.scrollWidth>node.clientWidth+1).map(node=>node.className))).toEqual([]);
   if(name==='Library'||name==='Mechanics'){await expect(page.locator('.rail,.canvas-quick-tools')).toHaveCount(0);continue;}
   const readouts=viewport.width<=768?page.locator('.board-information'):page.locator('.terminal-readouts');
   expect(await readouts.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
   const readoutBounds=(await readouts.boundingBox())!;
   expect(readoutBounds.y+readoutBounds.height<=bounds.y || readoutBounds.x>=bounds.x+bounds.width).toBe(true);
   const guidance=(await page.locator('.mode-hint').boundingBox())!;
   expect(guidance.width).toBeGreaterThan(150);
   const quick=(await page.locator('.canvas-quick-tools').boundingBox())!;
   expect(quick.x).toBeGreaterThanOrEqual(bounds.x+bounds.width);
   expect(guidance.y+guidance.height<=quick.y || guidance.x+guidance.width<=quick.x).toBe(true);
   await page.screenshot({path:`verification/ux-chrome-${viewport.width}x${viewport.height}-${name.replace(' ','-')}.png`});
  }
  const grid=page.getByRole('button',{name:'Toggle grid visibility'});
  const previous=await grid.getAttribute('aria-pressed');
  await grid.click();await expect(grid).toHaveAttribute('aria-pressed',previous==='true'?'false':'true');
  await grid.click();await expect(grid).toHaveAttribute('aria-pressed',previous!);
  expect(errors).toEqual([]);
 });
}

test('sidebar keyboard navigation does not modify selected board objects',async({page})=>{
 await page.goto('/');
 await page.keyboard.press('Control+a');
 const snapshot=()=>page.evaluate(()=>localStorage.getItem('nexus.board.draft.v1'));
 const before=await snapshot();
 const camera=page.getByRole('button',{name:'Toggle Camera panel'});
 await camera.focus();
 for(const key of ['Delete','Backspace','ArrowRight','b','p'])await page.keyboard.press(key);
 expect(await snapshot()).toBe(before);
 await expect(page.getByTitle('Select (V)',{exact:true})).toHaveAttribute('aria-pressed','true');
 await page.keyboard.press('Enter');
 const preset=page.getByRole('button',{name:'Top down',exact:true});
 await preset.focus();
 for(const key of ['Delete','ArrowLeft','b'])await page.keyboard.press(key);
 expect(await snapshot()).toBe(before);
 await page.keyboard.press('Enter');
 await expect(preset).toHaveClass(/active/);
 await openFieldGuide(page);
 await page.getByLabel('Field Guide content',{exact:true}).focus();
 for(const key of ['ArrowDown','Delete','b','p'])await page.keyboard.press(key);
 expect(await snapshot()).toBe(before);
 await expect(page.getByTitle('Select (V)',{exact:true})).toHaveAttribute('aria-pressed','true');
 await page.locator('body').click({position:{x:760,y:65}});
 await page.keyboard.press('b');
 await expect(page.getByTitle('Build (B)',{exact:true})).toHaveAttribute('aria-pressed','true');
});
