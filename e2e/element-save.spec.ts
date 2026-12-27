import {test,expect} from '@playwright/test';
import {emptyBoard,makeStructure} from '../src/domain/model';
test('finishing placement keeps created elements and discards only the preview',async({page:p})=>{
 const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));
 const b=emptyBoard();const s=makeStructure(b,'building',{x:2,y:2,w:10,d:10});s.floors=3;s.height=9;b.structures=[s];
 await p.goto('/');await p.getByRole('button',{name:'Toggle Canvas panel',exact:true}).click();await p.getByLabel('Import board file').setInputFiles({name:'interior.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(b))});await expect(p.getByRole('status')).toContainText('Board loaded');await p.getByRole('button',{name:'Close Board settings',exact:true}).click();
 await p.getByRole('button',{name:'Toggle Camera panel',exact:true}).click();await p.getByRole('button',{name:'Top down',exact:true}).click();await p.getByRole('button',{name:'Close Camera',exact:true}).click();
 await p.mouse.click(540,250);await p.getByRole('button',{name:'Inside building',exact:true}).click();await p.getByRole('button',{name:'Select floor 2',exact:true}).click();
 const board=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.board.draft.v1')!));
 await p.getByRole('button',{name:'Wall',exact:true}).click();await p.mouse.move(530,242);await expect(p.getByText(/^CLICK TO PLACE/)).toBeVisible();expect((await board()).elements).toHaveLength(0);
 await p.keyboard.press('r');await expect(p.getByText(/^CLICK TO PLACE/)).toContainText('90°');await p.screenshot({path:'verification/element-save-preview.png'});
 await p.mouse.move(530,242);await p.mouse.down({button:'left'});await p.mouse.move(548,260,{steps:8});await expect(p.getByText(/^CLICK TO PLACE/)).toBeVisible();await p.mouse.move(530,242,{steps:8});await p.mouse.up({button:'left'});expect((await board()).elements[0]).toMatchObject({placement:'interior',floor:2,side:'east'});expect((await board()).elements[0].width).toBeCloseTo(9.78);
 await p.getByRole('button',{name:'Finish placing',exact:true}).click();await p.getByText('Attached elements',{exact:true}).click();await p.getByRole('button',{name:/^Wall.*Floor 2/}).click();await p.getByRole('button',{name:'Rotate 90°',exact:true}).click();expect((await board()).elements[0].side).toBe('north');await p.getByRole('button',{name:'Building 01',exact:true}).click();
 for(const [name,x,y] of [['Doorway',582,242],['Window',530,295],['Access point',582,295]] as const){
  await p.getByRole('button',{name,exact:true}).click();await p.mouse.move(x,y);await expect(p.getByText(/^CLICK TO PLACE/)).toBeVisible();await p.mouse.click(x,y);await p.getByRole('button',{name:'Finish placing',exact:true}).click();
 }
 expect((await board()).elements).toHaveLength(4);expect((await board()).elements.every((e:{placement:string;floor:number})=>e.placement==='interior'&&e.floor===2)).toBe(true);
 await p.getByRole('button',{name:'Wall',exact:true}).click();await p.mouse.move(900,550);await expect(p.getByText(/^OUTSIDE BUILDING/)).toBeVisible();await p.mouse.click(900,550);expect((await board()).elements).toHaveLength(4);await p.getByRole('button',{name:'Finish placing',exact:true}).click();expect((await board()).elements).toHaveLength(4);
 await p.getByText('Attached elements',{exact:true}).click();await p.getByRole('button',{name:/^Wall.*Floor 2/}).click();await expect(p.getByRole('textbox',{name:'Name',exact:true})).toHaveValue('Wall');
 await p.getByRole('button',{name:'Reposition inside',exact:true}).click();await p.mouse.move(548,260);await p.mouse.click(548,260);expect((await board()).elements).toHaveLength(4);
 const populated=await board();await p.getByRole('button',{name:'Finish element',exact:true}).click();await expect(p.getByRole('button',{name:'Window',exact:true})).toBeVisible();await p.reload();expect(await board()).toEqual(populated);
 await p.getByRole('button',{name:'Toggle Structures panel',exact:true}).click();await p.getByRole('button',{name:/On board/}).click();await p.getByRole('button',{name:/Building 01/}).click();await p.getByRole('button',{name:'Close Structures',exact:true}).click();await p.getByRole('button',{name:'Inside building',exact:true}).click();await p.getByRole('button',{name:'Select floor 2',exact:true}).click();await expect(p.getByRole('button',{name:'Select floor 2',exact:true})).toHaveAttribute('aria-pressed','true');await p.screenshot({path:'verification/element-save-cutaway.png'});expect(errors).toEqual([]);
});
