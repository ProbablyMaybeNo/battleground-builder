import {test,expect} from '@playwright/test';
import {topDown} from './topDown';
import {emptyBoard,makeStructure,snapElement} from '../src/domain/model';
test('live box selection, shift add, cancel and join with children preserved',async({page:p})=>{
 const b=emptyBoard();for(const x of [2,6,20])b.structures.push(makeStructure(b,'building',{x,y:2,w:4,d:6}));b.elements=[snapElement(b.structures[1],2,6,'doorway')];
 await p.goto('/');await p.getByRole('button',{name:'Toggle Canvas panel',exact:true}).click();await p.getByLabel('Import board file').setInputFiles({name:'join.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(b))});await expect(p.getByRole('status')).toContainText('Board loaded');await p.getByRole('button',{name:'Close Board settings',exact:true}).click();const point=await topDown(p);
 const drag=async(from:[number,number],to:[number,number])=>{await p.mouse.move(...from);await p.mouse.down();await p.mouse.move(...to,{steps:12});};
 const start=point(1,1),end=point(11,9);
 await drag(start,point(3,7));await expect(p.getByText('1 selected',{exact:true})).toBeVisible();await expect.poll(async()=>Math.round((await p.getByRole('region',{name:'Selection box'}).boundingBox())!.x)).toBe(start[0]);await expect.poll(async()=>Math.round((await p.getByRole('region',{name:'Selection box'}).boundingBox())!.y)).toBe(start[1]);await p.screenshot({path:'verification/marquee-preview.png',animations:'disabled'});await p.mouse.up();await expect(p.getByRole('button',{name:'Close Structure',exact:true})).toBeVisible();
 await p.keyboard.down('Shift');await drag(point(3,3),point(23,8));await expect(p.getByText('3 selected · ADD',{exact:true})).toBeVisible();await p.mouse.up();await p.keyboard.up('Shift');await expect(p.getByRole('heading',{name:'3 selected',exact:true})).toBeVisible();await expect(p.getByRole('button',{name:'Join buildings',exact:true})).toBeDisabled();
 await drag(start,end);await p.keyboard.press('Escape');await p.mouse.up();await expect(p.getByRole('heading',{name:'3 selected',exact:true})).toBeVisible();
 await drag(end,start);await p.mouse.up();await expect(p.getByRole('heading',{name:'2 selected',exact:true})).toBeVisible();await expect(p.getByRole('button',{name:'Join buildings',exact:true})).toBeEnabled();await p.screenshot({path:'verification/join-selection.png',animations:'disabled'});await p.getByRole('button',{name:'Join buildings',exact:true}).click();
 const data=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.board.draft.v1')!));const joined=await data();expect(joined.structures).toHaveLength(2);expect(joined.elements[0]).toMatchObject({id:b.elements[0].id,parentId:b.structures[0].id,x:b.elements[0].x+4,y:b.elements[0].y});
 await p.getByRole('button',{name:'Undo',exact:true}).click();expect(await data()).toEqual(b);await p.getByRole('button',{name:'Redo',exact:true}).click();expect(await data()).toEqual(joined);
});

