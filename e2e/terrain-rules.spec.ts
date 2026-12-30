import {test,expect} from '@playwright/test';
import {emptyBoard,makeStructure} from '../src/domain/model';
test('hover labels, anchored controls, objective diameter and layered terrain',async({page:p})=>{
 const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));
 const b=emptyBoard();for(const [type,x,y,w,d] of [['platform',2,2,10,10],['water',14,3,6,20],['road',9,12,20,3],['woods',19,17,8,8],['woods',23,21,6,6]] as const)b.structures.push(makeStructure(b,type,{x,y,w,d}));
 await p.addInitScript(board=>{if(!sessionStorage.getItem('nexus.board.draft.v1'))sessionStorage.setItem('nexus.board.draft.v1',JSON.stringify(board));},b);
 await p.goto('/');await p.getByRole('button',{name:'Toggle Camera panel',exact:true}).click();await p.getByRole('button',{name:'Top down',exact:true}).click();await p.getByRole('button',{name:'Close Camera',exact:true}).click();
 await p.getByRole('button',{name:'Build B',exact:true}).click();await p.getByRole('button',{name:'Close Structures',exact:true}).click();
 await p.mouse.move(552,233);await p.mouse.down({button:'right'});await p.mouse.move(601,280,{steps:5});await p.mouse.up({button:'right'});
 expect(await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.board.draft.v1')!).structures.filter((s:any)=>s.type==='building').length)).toBe(1);
 await p.getByRole('button',{name:'Select V',exact:true}).click();
 const tools=await p.locator('.canvas-quick-tools').boundingBox();
 await p.mouse.move(581,260);await expect(p.locator('.hover-label')).toContainText('Building');await p.mouse.click(581,260);await expect(p.locator('.hover-label')).toHaveCount(0);await expect(p.getByRole('button',{name:'Increase floors',exact:true})).toBeVisible();
 expect(await p.locator('.canvas-quick-tools').boundingBox()).toEqual(tools);
 await p.getByRole('button',{name:'Close Structure',exact:true}).click();
 await p.getByRole('button',{name:'Place P',exact:true}).click();await expect(p.getByRole('spinbutton',{name:'Objective diameter',exact:true})).toHaveValue('3');
 await p.getByRole('button',{name:'Close Board objects',exact:true}).click();await p.mouse.click(914,240);
 await p.getByRole('button',{name:'Select V',exact:true}).click();await p.mouse.click(934,260);await expect(p.getByRole('spinbutton',{name:'Objective diameter',exact:true})).toHaveValue('3');
 await p.getByRole('spinbutton',{name:'Objective diameter',exact:true}).fill('5');await p.getByRole('spinbutton',{name:'Objective diameter',exact:true}).press('Tab');
 expect(await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.board.draft.v1')!).markers[0].w)).toBe(5);
 await p.getByRole('button',{name:'Close Board object',exact:true}).click();
 await p.screenshot({path:'verification/terrain-overlays-top.png'});
 await p.getByRole('button',{name:'Reset to isometric view',exact:true}).click();await p.screenshot({path:'verification/terrain-overlays-iso.png'});
 const before=await p.evaluate(()=>localStorage.getItem('nexus.board.draft.v1'));await p.reload();expect(await p.evaluate(()=>localStorage.getItem('nexus.board.draft.v1'))).toBe(before);expect(errors).toEqual([]);
});

