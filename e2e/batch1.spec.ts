import {test,expect,type Page} from '@playwright/test';
import {emptyBoard,makeStructure} from '../src/domain/model';
import {batch1Library} from './batch1Fixture';
async function boardPoint(p:Page,x:number,y:number){return p.locator('.ruler-label').evaluateAll((nodes,{x,y})=>{const point=(i:number)=>{const r=nodes[i].getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};};const a=point(0),b=point(1),c=point(5),v=(y-36.85)/(6-36.85),u=(x-6+6.85*v)/6;return{x:a.x+u*(b.x-a.x)+v*(c.x-a.x),y:a.y+u*(b.y-a.y)+v*(c.y-a.y)};},{x,y});}
test('Batch 1 forces retain weapons, squads, shapes and independent live facing on the original board',async({page:p})=>{
 const board=emptyBoard();board.name='Batch 1 acceptance';board.structures=[makeStructure(board,'building',{x:6,y:8,w:6,d:6}),makeStructure(board,'platform',{x:22,y:8,w:6,d:6})];
 const library=batch1Library(),errors:string[]=[];p.on('pageerror',e=>{errors.push(e.message);console.log('Browser error:',e.message);});
 await p.addInitScript(b=>{if(!sessionStorage.getItem('nexus.board.draft.v1'))sessionStorage.setItem('nexus.board.draft.v1',JSON.stringify(b));},board);
 await p.goto('/');await p.getByRole('tab',{name:'Library',exact:true}).click();
 await p.getByLabel('Import content JSON').setInputFiles({name:'forces.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(library))});await expect(p.getByText('Validated and imported content library.')).toBeVisible();
 await p.locator('details').filter({hasText:'Library files'}).locator('summary').click();const libraryDownload=p.waitForEvent('download');await p.getByRole('button',{name:'Export JSON',exact:true}).click();await (await libraryDownload).saveAs('verification/batch1-example-library.json');
 await p.getByRole('tab',{name:'Board',exact:true}).click();await p.getByRole('button',{name:'Toggle Camera panel'}).click();await p.getByRole('button',{name:'Top down',exact:true}).click();await p.getByRole('tab',{name:'Battle',exact:true}).click();
 await expect(p.getByRole('button',{name:/Blue team/})).toContainText('30 points');await expect(p.getByRole('button',{name:/Red team/})).toContainText('25 points');
 await p.getByRole('button',{name:'Begin setup',exact:true}).click();
 const place=async(name:RegExp,index:number,x:number,y:number)=>{await p.getByRole('button',{name}).nth(index).click();await p.getByRole('button',{name:'Arm placement',exact:true}).click();const q=await boardPoint(p,x,y);await p.mouse.move(q.x,q.y);await expect(p.getByTestId('unit-placement-preview')).toContainText('CLICK TO DEPLOY');await p.mouse.click(q.x,q.y);};
 await place(/Scout/,0,18.5,18.5);await place(/Scout/,1,20.5,18.5);await place(/Crawler/,0,24.5,10.5);
 await p.getByText('Facing, stats & equipment',{exact:true}).click();await p.getByRole('button',{name:'Rotate unit 90°',exact:true}).click();await expect(p.getByLabel('Live facing')).toHaveValue('90');
 await expect(p.getByLabel('Deployment readiness')).toContainText('Ready');
 await p.getByRole('button',{name:/Scout/}).first().click();await p.getByLabel('Aim',{exact:true}).fill('8');await p.getByLabel('Aim',{exact:true}).press('Tab');
 await p.getByText('Setup files',{exact:true}).click();await p.getByRole('button',{name:'Keep setup in session',exact:true}).click();
 const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.battle.setup.v1')!));
 expect(saved.content.equipment[0].weapon).toEqual(library.equipment![0].weapon);expect(saved.units[0].squadId).toBe('patrol');expect(saved.units[0].stats.aim).toBe(8);expect(saved.units[1].stats.aim).toBe(3);expect(saved.content.profiles[0].stats.aim).toBe(3);expect(saved.units[2].facing).toBe(90);expect(saved.units[2].profileSnapshot.facing).toBe(0);expect(saved.units[2].position.z).toBe(1);
 const setupDownload=p.waitForEvent('download');await p.getByRole('button',{name:'Export',exact:true}).click();await (await setupDownload).saveAs('verification/batch1-example-setup.json');
 expect(await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.board.draft.v1')!))).toEqual(board);
 await p.getByRole('button',{name:'Back to board editor'}).click();await p.reload();await p.getByRole('tab',{name:'Battle',exact:true}).click();await p.getByRole('button',{name:'Resume current setup'}).click();await p.getByRole('button',{name:/Crawler/}).click();await p.getByText('Facing, stats & equipment',{exact:true}).click();await expect(p.getByLabel('Live facing')).toHaveValue('90');
 await p.getByRole('button',{name:'Reset to isometric view',exact:true}).click();await p.screenshot({path:'verification/batch1-forces.png'});expect(errors).toEqual([]);
});

test('invalid roster budget and faction explain why deployment is blocked',async({page:p})=>{
 const library=batch1Library();library.teams[0].pointLimit=1;
 await p.goto('/');
 const upload=async()=>{await p.getByRole('tab',{name:'Library',exact:true}).click();await p.getByLabel('Import content JSON').setInputFiles({name:'forces.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(library))});await expect(p.getByText('Validated and imported content library.')).toBeVisible();await p.getByRole('tab',{name:'Battle',exact:true}).click();};
 await upload();await expect(p.getByRole('button',{name:'Begin setup',exact:true})).toBeDisabled();await expect(p.getByLabel('Roster issues')).toContainText(/limit/i);
 library.teams[0].pointLimit=40;library.teams[0].factionId='ember';await upload();await expect(p.getByRole('button',{name:'Begin setup',exact:true})).toBeDisabled();await expect(p.getByLabel('Roster issues')).toContainText(/faction/i);
 library.teams[0].factionId='azure';await upload();await expect(p.getByRole('button',{name:'Begin setup',exact:true})).toBeEnabled();
});
