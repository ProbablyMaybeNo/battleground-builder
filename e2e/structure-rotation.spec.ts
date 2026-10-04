import {test,expect,type Page} from '@playwright/test';
import {emptyBoard,makeStructure,snapElement,sampleBoard} from '../src/domain/model';

async function editor(page:Page){return page.evaluate(()=>({board:JSON.parse(localStorage.getItem('nexus.board.draft.v1')!)}));}
async function camera(page:Page){return page.evaluate(async()=>{const {_roots}=await import('/node_modules/.vite/deps/@react-three_fiber.js');const s=_roots.get(document.querySelector('canvas')).store.getState();return s.camera.quaternion.toArray();});}
async function selectAt(page:Page,position:number[]){
  const p=await page.evaluate(async position=>{const {_roots}=await import('/node_modules/.vite/deps/@react-three_fiber.js');const s=_roots.get(document.querySelector('canvas')).store.getState(),v=s.camera.position.clone().set(...position).project(s.camera),r=s.gl.domElement.getBoundingClientRect();return {x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2};},position);
  await page.mouse.click(p.x,p.y);await expect(page.getByRole('button',{name:'Rotate structure 90°',exact:true})).toBeVisible();
}
async function begin(page:Page,dx=60){await page.mouse.move(600,450);await page.keyboard.down('Shift');await page.mouse.down({button:'right'});await page.mouse.move(600+dx,450,{steps:6});}
async function release(page:Page){await page.mouse.up({button:'right'});await page.keyboard.up('Shift');}

test('quarter-turn drag previews without saving or orbiting, commits once, and supports undo, redo and cancel',async({page})=>{
  await page.addInitScript(b=>sessionStorage.setItem('nexus.board.draft.v1',JSON.stringify(b)),sampleBoard());await page.goto('/');await page.locator('.ruler-label').first().waitFor();await selectAt(page,[10,6.05,10]);
  const before=await editor(page),pose=await camera(page);
  await begin(page);await expect(page.getByRole('status').filter({hasText:'Rotate 90°'})).toBeVisible();expect(await editor(page)).toEqual(before);expect(await camera(page)).toEqual(pose);
  await release(page);const after=await editor(page);expect(after.board.structures[0].parts).toEqual([{x:0,y:0,w:7,d:6}]);expect(after.board.elements[0].side).toBe('west');expect(await camera(page)).toEqual(pose);
  await page.getByRole('button',{name:'Undo',exact:true}).click();expect((await editor(page)).board).toEqual(before.board);
  await page.getByRole('button',{name:'Redo',exact:true}).click();expect((await editor(page)).board).toEqual(after.board);
  await selectAt(page,[10,6.05,10]);await begin(page,-60);await page.keyboard.press('Escape');await release(page);expect((await editor(page)).board).toEqual(after.board);
  await begin(page,-60);await release(page);expect((await editor(page)).board).toEqual(before.board);
  await begin(page);await page.mouse.move(2,2);await release(page);expect((await editor(page)).board).toEqual(before.board);
  await page.mouse.move(600,450);await page.mouse.down({button:'right'});await page.mouse.move(660,470,{steps:8});await page.mouse.up({button:'right'});expect(await camera(page)).not.toEqual(pose);expect((await editor(page)).board).toEqual(before.board);
});

test('invalid rotation is visibly rejected and the inspector action uses the same placement checks',async({page})=>{
  const b=emptyBoard(),s=makeStructure(b,'building',{x:0,y:0,w:8,d:2});b.structures=[s];b.elements=[snapElement(s,4,0,'window')];
  await page.addInitScript(b=>sessionStorage.setItem('nexus.board.draft.v1',JSON.stringify(b)),b);await page.goto('/');await page.locator('.ruler-label').first().waitFor();await selectAt(page,[4,3.05,1]);const before=await editor(page);
  await begin(page);await expect(page.getByRole('status').filter({hasText:'Keep the entire footprint inside the board.'})).toBeVisible();await release(page);expect((await editor(page)).board).toEqual(before.board);await expect(page.getByRole('button',{name:'Undo',exact:true})).toBeDisabled();
  await page.getByRole('button',{name:'Rotate structure 90°',exact:true}).click();expect((await editor(page)).board).toEqual(before.board);await expect(page.getByRole('status',{name:'Keep the entire footprint inside the board.',exact:true})).toBeVisible();
});
