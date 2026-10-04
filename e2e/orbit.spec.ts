import {test,expect,type Page} from '@playwright/test';
import {emptyBoard,makeStructure} from '../src/domain/model';
async function center(p:Page){
 return p.locator('.ruler-label').evaluateAll(nodes=>{
  const point=(i:number)=>{const r=nodes[i].getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};};
  // Three known ground-plane ruler positions recover the board center under orthographic projection.
  const a=point(0),b=point(1),c=point(3),v=(18-36.85)/(10-36.85),u=(18-10+10.85*v)/10;
  return {x:a.x+u*(b.x-a.x)+v*(c.x-a.x),y:a.y+u*(b.y-a.y)+v*(c.y-a.y)};
 });
}
async function drag(p:Page,button:'right'|'middle'|'left',dx:number,dy:number){
 await p.mouse.move(750,500);await p.mouse.down({button});await p.mouse.move(750+dx,500+dy,{steps:12});await p.mouse.up({button});
}
test('orbit keeps board center fixed before and after panning, presets and Build mode',async({page:p})=>{
 const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));
 const b=emptyBoard(),s=makeStructure(b,'building',{x:6,y:8,w:6,d:8});s.floors=12;s.height=36;b.structures=[s];
 await p.addInitScript(board=>sessionStorage.setItem('nexus.board.draft.v1',JSON.stringify(board)),b);await p.goto('/');await p.evaluate(()=>document.fonts.ready);await expect(p.locator('.ruler-label')).toHaveCount(6);
 const original=await center(p);
 const same=async(target:{x:number;y:number})=>{await expect.poll(async()=>{const c=await center(p);return Math.hypot(c.x-target.x,c.y-target.y);}).toBeLessThan(1);};
 for(const [dx,dy] of [[100,30],[-170,-45],[200,20]]){await drag(p,'right',dx,dy);await same(original);}
 await drag(p,'middle',60,35);const moved={x:original.x+60,y:original.y+35};await same(moved);
 await drag(p,'right',140,60);await same(moved);await p.mouse.wheel(0,-100);await same(moved);
 await p.getByRole('button',{name:'Reset to isometric view',exact:true}).click();await same(original);
 await p.getByRole('button',{name:'Toggle Camera panel',exact:true}).click();await p.getByRole('button',{name:'Top down',exact:true}).click();await p.getByRole('button',{name:'Close Camera',exact:true}).click();await same(original);await drag(p,'right',80,80);await same(original);
 await p.getByRole('button',{name:'Build B',exact:true}).click();await p.getByRole('button',{name:'Close Structures',exact:true}).click();await drag(p,'left',100,30);await same(original);
 await p.screenshot({path:'verification/fixed-center-orbit.png'});expect(errors).toEqual([]);
});

