import {battleInput} from './panels';
import AxeBuilder from '@axe-core/playwright';
import {test,expect,type Page} from '@playwright/test';
import {battleExample} from '../src/simulation/battleExample';
import {startBattle,defaultBattleRules} from '../src/simulation/battleRuntime';

async function driftAfterOrbit(page:Page) {
  await page.mouse.move(800,400);await page.mouse.down({button:'right'});await page.mouse.move(940,440,{steps:2});await page.mouse.up({button:'right'});
  return page.locator('.ruler-label').first().evaluate(async element=>{
    const points:{x:number;y:number}[]=[];
    for(let i=0;i<12;i++){
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
      const bounds=element.getBoundingClientRect();points.push({x:bounds.x,y:bounds.y});
    }
    return Math.hypot(points[11].x-points[1].x,points[11].y-points[1].y);
  });
}

test('camera settles immediately with clean display or live OS reduced motion',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});await page.goto('/');
  await expect(page.locator('.ruler-label')).toHaveCount(10);
  const board=await page.evaluate(()=>localStorage.getItem('nexus.board.draft.v1'));
  const normal=await driftAfterOrbit(page);expect(normal).toBeGreaterThan(.5);
  await page.getByRole('button',{name:'Toggle Camera panel'}).click();
  await page.getByRole('switch',{name:/Clean display/}).click();await page.getByRole('button',{name:'Close Camera',exact:true}).click();
  await page.getByRole('button',{name:'Reset to isometric view'}).click();
  expect(await driftAfterOrbit(page)).toBeLessThan(.1);
  await page.getByRole('button',{name:'Toggle Camera panel'}).click();await page.getByRole('switch',{name:/Clean display/}).click();await page.getByRole('button',{name:'Close Camera',exact:true}).click();
  await page.emulateMedia({reducedMotion:'reduce'});await page.getByRole('button',{name:'Reset to isometric view'}).click();
  expect(await driftAfterOrbit(page)).toBeLessThan(.1);
  await page.emulateMedia({reducedMotion:'no-preference'});await page.getByRole('button',{name:'Reset to isometric view'}).click();
  expect(await driftAfterOrbit(page)).toBeGreaterThan(.5);
  expect(await page.evaluate(()=>localStorage.getItem('nexus.board.draft.v1'))).toBe(board);
});

test('large battle log is searchable, retains its position and keeps progress visible',async({page})=>{
  const setup=battleExample(),runtime=startBattle(setup,defaultBattleRules(setup),42);
  runtime.events=Array.from({length:600},(_,index)=>({...runtime.events[0],seq:index,summary:`Event ${String(index).padStart(3,'0')} ${'Long battle description '.repeat(8)}`,details:['Detailed action result '.repeat(12)]}));
  await page.setViewportSize({width:1024,height:600});await page.goto('/');
  await page.getByRole('tab',{name:'Battle',exact:true}).click();await (await battleInput(page,'Import battle')).setInputFiles({name:'long-log.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(runtime))});
  await page.getByText('Full event log / 600',{exact:true}).click();
  const log=page.getByRole('region',{name:'Battle events',exact:true});await log.focus();await page.keyboard.press('End');
  await expect.poll(()=>log.evaluate(e=>e.scrollHeight-e.clientHeight-e.scrollTop)).toBeLessThan(1);
  const position=await log.evaluate(e=>e.scrollTop);expect(position).toBeGreaterThan(0);
  await page.getByRole('tab',{name:'Board',exact:true}).click();await page.getByRole('button',{name:'Toggle Camera panel'}).click();await page.getByRole('tab',{name:'Battle',exact:true}).click();
  await expect(log).toBeVisible();await expect.poll(()=>log.evaluate(e=>e.scrollTop)).toBe(position);
  await page.getByRole('searchbox',{name:'Search event log'}).fill('Event 599');await expect(log.locator('article')).toHaveCount(1);
  await page.getByRole('searchbox',{name:'Search event log'}).fill('no such event');await expect(log).toContainText('No events match');
  const progress=page.getByLabel('Battle progress',{exact:true});await expect(progress).toContainText('Battle in progress');
  const bounds=(await progress.boundingBox())!;expect(bounds.y).toBeGreaterThan(0);expect(bounds.y+bounds.height).toBeLessThan(600);
  expect(await page.locator('.side-panel :is(.panel-content, .lib-body)').evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
  await page.screenshot({path:'verification/ux-closure-battle-log.png',animations:'disabled'});
});
