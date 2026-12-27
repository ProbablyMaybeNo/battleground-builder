import { test, expect, type Page } from '@playwright/test';
import { emptyBoard, makeStructure, kinds, snapElement } from '../src/domain/model';
const data=(p:Page)=>p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.board.draft.v1')!));
async function importBoard(p:Page,board:ReturnType<typeof emptyBoard>){
 await p.getByRole('button',{name:'Toggle Canvas panel',exact:true}).click();
 await p.getByLabel('Import board file').setInputFiles({name:'audit.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(board))});
 await expect(p.getByRole('status')).toContainText('Board loaded');
 await p.getByRole('button',{name:'Close Board settings',exact:true}).click();
}
test('floor targeting, type defaults, child resizing, and laptop layout',async({page:p})=>{
 const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('/');const b=emptyBoard();const s=makeStructure(b,'building',{x:8,y:8,w:6,d:8});s.floors=3;s.height=9;b.structures=[s];
 await importBoard(p,b);
 await p.getByRole('button',{name:'Toggle Structures panel',exact:true}).click();
 await p.getByLabel('Building type color').fill('#ff6600');
 expect((await data(p)).types.building.color).toBe('#ff6600');
 await p.getByRole('button',{name:/On board/}).click();await p.getByRole('button',{name:/Building 01/}).click();
 await p.getByRole('button',{name:'Close Structures',exact:true}).click();
 await p.getByRole('button',{name:'Select floor 2',exact:true}).click();
 await expect(p.getByRole('button',{name:'Select floor 2',exact:true})).toHaveAttribute('aria-pressed','true');
 await p.getByRole('button',{name:'Window',exact:true}).click();await p.mouse.click(720,450);
 expect((await data(p)).elements[0]).toMatchObject({type:'window',floor:2,parentId:s.id});
 await p.getByRole('button',{name:'Finish placing',exact:true}).click();
 await p.getByText('Dimensions & appearance',{exact:true}).click();
 await expect(p.getByLabel('Structure color',{exact:true})).toHaveValue('#ff6600');
 await p.getByRole('combobox',{name:'Structure type',exact:true}).selectOption('container');
 await p.getByRole('spinbutton',{name:'Height',exact:true}).fill('5');await p.keyboard.press('Tab');
 expect((await data(p)).structures[0]).toMatchObject({type:'container',height:5});
 await p.getByRole('spinbutton',{name:'Footprint width',exact:true}).fill('8');await p.keyboard.press('Tab');
 const resized=await data(p);expect(resized.elements[0].id).toBeDefined();expect(resized.structures[0].parts[0].w).toBe(8);
 await p.getByRole('button',{name:'Undo',exact:true}).click();expect((await data(p)).structures[0].parts[0].w).toBe(6);
 await p.keyboard.press('Control+Shift+z');expect(await data(p)).toEqual(resized);
 await p.getByRole('button',{name:'Toggle Structures panel',exact:true}).click();await p.getByRole('button',{name:/On board/}).click();await p.getByRole('button',{name:/Building 01/}).click();await p.getByRole('button',{name:'Close Structures',exact:true}).click();
 for(const [width,height] of [[1440,900],[1280,800],[1024,768]]){
  await p.setViewportSize({width,height});
  for(const name of ['Access point','Doorway','Window','Wall','Select floor 2','Delete']){const button=p.getByRole('button',{name,exact:true});await expect(button).toBeVisible();const box=await button.boundingBox();expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.y+box!.height).toBeLessThanOrEqual(height);}
  expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await p.screenshot({path:`test-results/layout-${width}.png`});
 }
 expect(errors).toEqual([]);
});
test('dense board remains editable and preserves imported domain data',async({page:p})=>{
 const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 const b=emptyBoard(48,48);b.name='Dense audit sector';
 for(let y=0;y<10;y++)for(let x=0;x<10;x++){
  const s=makeStructure(b,kinds[(x+y)%5],{x:1+x*4,y:1+y*4,w:2,d:2});b.structures.push(s);
  if((x+y)%5===0)b.elements.push(snapElement(s,1,2,'doorway'));
 }
 for(let i=0;i<20;i++)b.markers.push({id:`marker-${i}`,name:`Terminal ${i}`,type:'terminal',x:43,y:i*2,w:1,d:1,color:'#77ddff',notes:''});
 await p.goto('/');await importBoard(p,b);expect(await data(p)).toEqual(b);
 const frames=await p.evaluate(()=>new Promise<number[]>(resolve=>{const times:number[]=[];let prev=performance.now();function next(now:number){times.push(now-prev);prev=now;if(times.length<90)requestAnimationFrame(next);else resolve(times.slice(10));}requestAnimationFrame(next);}));
 frames.sort((a,b)=>a-b);console.log(`Dense board: 100 structures, 20 elements, 20 markers; median frame ${frames[40].toFixed(1)}ms, p95 ${frames[76].toFixed(1)}ms`);
 await p.getByRole('button',{name:'Toggle Structures panel',exact:true}).click();await p.getByRole('button',{name:/On board/}).click();await p.getByRole('button',{name:/Building 01/}).first().click();
 await p.getByRole('button',{name:'Close Structures',exact:true}).click();await p.getByRole('region',{name:'3D board workspace'}).focus();await p.keyboard.press('ArrowRight');expect((await data(p)).structures[0].x).toBe(2);
 await p.keyboard.press('Control+z');expect(await data(p)).toEqual(b);
 await p.mouse.move(700,450);await p.mouse.down({button:'right'});await p.mouse.move(800,500,{steps:15});await p.mouse.up({button:'right'});await p.mouse.wheel(0,-150);
 expect(await data(p)).toEqual(b);await p.screenshot({path:'test-results/dense-board.png'});expect(errors).toEqual([]);
});


