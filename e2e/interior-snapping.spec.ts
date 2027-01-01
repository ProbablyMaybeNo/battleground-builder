import {test,expect} from '@playwright/test';
import {topDown} from './topDown';
import {emptyBoard,makeStructure} from '../src/domain/model';
test('interior walls span the floor, stop at partitions and accept attached openings',async({page:p})=>{
 const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));const b=emptyBoard();const s=makeStructure(b,'building',{x:2,y:2,w:10,d:10});s.id='interior-room';b.structures=[s];
 await p.addInitScript(board=>{if(!sessionStorage.getItem('nexus.board.draft.v1'))sessionStorage.setItem('nexus.board.draft.v1',JSON.stringify(board));},b);await p.goto('/');const point=await topDown(p);await p.mouse.click(...point(5,5));await p.getByRole('button',{name:'Inside building',exact:true}).click();
 const board=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.board.draft.v1')!));
 await p.getByRole('button',{name:'Wall',exact:true}).click();await p.mouse.move(...point(7,7));await expect(p.getByText(/Automatic spans the available floor/)).toBeVisible();await expect(p.getByRole('spinbutton',{name:'Wall length',exact:true})).toHaveCount(0);
 await p.mouse.click(...point(7,7));const wall=(await board()).elements[0];expect(wall.width).toBeCloseTo(9.4);
 for(const [name,x] of [['Doorway',8],['Window',6]] as const){await p.getByRole('button',{name,exact:true}).click();await p.mouse.move(...point(x,7));await expect(p.getByText(/^CLICK TO PLACE/)).toContainText('SNAPPED TO WALL');await p.mouse.click(...point(x,7));expect((await board()).elements.at(-1)).toMatchObject({wallId:wall.id,side:'north',floor:1});}
 await p.getByRole('button',{name:'Finish placing',exact:true}).click();await p.getByText('Attached elements',{exact:true}).click();await p.getByRole('button',{name:/^Wall.*Floor 1/}).click();await p.getByRole('button',{name:'Rotate 90°',exact:true}).click();expect((await board()).elements.every((e:{side:string})=>e.side==='east')).toBe(true);
 await p.getByRole('spinbutton',{name:'Element length',exact:true}).fill('4');await p.keyboard.press('Tab');expect((await board()).elements[0].width).toBe(4);
 await p.getByRole('button',{name:'Reposition inside',exact:true}).click();await p.mouse.move(...point(s.x,7));await expect(p.getByText(/^CLICK TO PLACE/)).toBeVisible();await p.mouse.click(...point(s.x,7));expect((await board()).elements[0].x).toBeCloseTo(.11);expect((await board()).elements.slice(1).every((e:{x:number})=>Math.abs(e.x-.11)<.001)).toBe(true);
 const doorway=(await board()).elements.find((e:{type:string})=>e.type==='doorway');
 await p.mouse.click(...point(s.x+doorway.x,s.y+doorway.y));await expect(p.getByRole('textbox',{name:'Name',exact:true})).toHaveValue('Doorway');await p.screenshot({path:'verification/interior-snapping.png'});const saved=await board();await p.getByRole('button',{name:'Save board',exact:true}).click();await p.reload();expect(await board()).toEqual(saved);expect(errors).toEqual([]);
});
