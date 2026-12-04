import {test,expect,type Page} from '@playwright/test';
import {emptyBoard,makeStructure} from '../src/domain/model';
import {createDefaultLibrary} from '../src/simulation/content';

async function boardPoint(p:Page,x:number,y:number){
 return p.locator('.ruler-label').evaluateAll((nodes,{x,y})=>{
  const point=(i:number)=>{const r=nodes[i].getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};};
  const a=point(0),b=point(1),c=point(5),v=(y-36.85)/(6-36.85),u=(x-6+6.85*v)/6;
  return{x:a.x+u*(b.x-a.x)+v*(c.x-a.x),y:a.y+u*(b.y-a.y)+v*(c.y-a.y)};
 },{x,y});
}
test('teams deploy on the existing board and save independent live values',async({page:p})=>{
 const board=emptyBoard();board.name='Deployment integration';
 board.structures.push(makeStructure(board,'building',{x:6,y:8,w:6,d:6}),makeStructure(board,'platform',{x:22,y:8,w:6,d:6}));
 const library=createDefaultLibrary();library.stats=[{id:'speed',name:'Speed',min:0,max:10}];
 library.profiles=[{id:'scout',name:'Scout',stats:{speed:4},baseDiameter:1,silhouette:1.5,color:'#68e8ee'}];
 library.teams=[{id:'blue',name:'Blue team',units:[{profileId:'scout',quantity:2}]},{id:'red',name:'Red team',units:[{profileId:'scout',quantity:1}]}];
 await p.addInitScript(b=>{if(!sessionStorage.getItem('nexus.board.draft.v1'))sessionStorage.setItem('nexus.board.draft.v1',JSON.stringify(b));},board);
 const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('/');
 await p.getByRole('tab',{name:'Library',exact:true}).click();await p.getByLabel('Import content JSON').setInputFiles({name:'library.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(library))});
 await expect(p.getByText('Validated and imported content library.')).toBeVisible();
 await p.getByRole('tab',{name:'Board',exact:true}).click();await p.getByRole('button',{name:'Toggle Camera panel'}).click();await p.getByRole('button',{name:'Top down',exact:true}).click();
 await p.getByRole('tab',{name:'Battle',exact:true}).click();
 // Remaining selectors follow the setup panel's accessible labels.
 await expect(p.getByRole('button',{name:/Blue team/})).toHaveAttribute('aria-pressed','true');await expect(p.getByRole('button',{name:/Red team/})).toHaveAttribute('aria-pressed','true');
 await p.getByLabel('Battle name').fill('Designer trial');await p.getByLabel('Battle name').press('Tab');
 await p.getByRole('button',{name:'Begin setup',exact:true}).click();
 await p.getByRole('tab',{name:'Board',exact:true}).click();await expect(p.getByRole('button',{name:'Build B',exact:true})).toBeDisabled(); await p.getByRole('tab',{name:'Battle',exact:true}).click();
 await p.getByRole('button',{name:/Scout/}).first().click();await p.getByRole('button',{name:'Arm placement',exact:true}).click();
 const blocked=await boardPoint(p,8.5,10.5);await p.mouse.move(blocked.x,blocked.y);await expect(p.getByTestId('unit-placement-preview')).not.toContainText('CLICK TO DEPLOY');
 const free=await boardPoint(p,18.5,18.5);await p.mouse.move(free.x,free.y);await expect(p.getByTestId('unit-placement-preview')).toContainText('CLICK TO DEPLOY');await p.mouse.click(free.x,free.y);
 await expect(p.getByTestId('selected-unit-label')).toContainText('Scout');
 await p.locator('summary').filter({hasText:'Facing, stats & equipment'}).click();
 await p.getByLabel('Speed',{exact:true}).fill('9');await p.getByLabel('Speed',{exact:true}).press('Tab');
 await p.getByRole('button',{name:/Scout/}).nth(1).click();await expect(p.getByLabel('Speed',{exact:true})).toHaveValue('4');
 await p.getByRole('button',{name:'Arm placement',exact:true}).click();
 await p.mouse.move(free.x,free.y);await expect(p.getByTestId('unit-placement-preview')).toContainText('overlap');
 const platform=await boardPoint(p,24.5,10.5);await p.mouse.move(platform.x,platform.y);await expect(p.getByTestId('unit-placement-preview')).toContainText('CLICK TO DEPLOY');await p.mouse.click(platform.x,platform.y);
 await p.locator('summary').filter({hasText:'Setup files'}).click();
 await p.getByRole('button',{name:'Keep setup in session',exact:true}).click();
 const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.battle.setup.v1')!));
 expect(saved.units[0].stats.speed).toBe(9);expect(saved.units[1].stats.speed).toBe(4);expect(saved.content.profiles[0].stats.speed).toBe(4);
 expect(saved.units[1].position).toEqual({x:24.5,y:10.5,z:1});
 const download=p.waitForEvent('download');await p.getByRole('button',{name:'Export',exact:true}).click();expect((await download).suggestedFilename()).toMatch(/json$/);
 expect(await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.board.draft.v1')!))).toEqual(board);
 await p.getByRole('button',{name:'Back to board editor',exact:true}).click();await expect(p.getByRole('button',{name:'Build B',exact:true})).toBeEnabled();
 await p.reload();await p.getByRole('tab',{name:'Battle',exact:true}).click();await p.getByRole('button',{name:'Resume current setup',exact:true}).click();
 await expect(p.getByRole('button',{name:/Scout/})).toHaveCount(3);await expect(p.getByText('Designer trial',{exact:true})).toBeVisible();
 await p.getByRole('button',{name:/Scout/}).first().click();await expect(p.getByLabel('Speed',{exact:true})).toHaveValue('9');
 await p.getByRole('button',{name:'Reset to isometric view',exact:true}).click();await p.screenshot({path:'verification/deployment-iso.png'});
 await p.getByRole('tab',{name:'Board',exact:true}).click();await p.getByRole('button',{name:'Toggle Camera panel'}).click();await p.getByRole('button',{name:'Top down',exact:true}).click();await p.getByRole('button',{name:'Close Camera',exact:true}).click();
 const select=await boardPoint(p,18.5,18.5);await p.mouse.click(select.x,select.y);await expect(p.getByLabel('Speed',{exact:true})).toHaveValue('9');
 await p.screenshot({path:'verification/deployment-top.png'});
 await p.getByRole('button',{name:'Back to board editor',exact:true}).click();
 await expect(p.getByRole('button',{name:'Build B',exact:true})).toBeEnabled();
 expect(await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.board.draft.v1')!))).toEqual(board);
 expect(await p.evaluate(()=>localStorage.getItem('nexus.battle.editor-backup.v1'))).toBeNull();
 expect(errors).toEqual([]);
});
