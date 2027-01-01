import {test,expect} from '@playwright/test';
import {topDown} from './topDown';
test('expanded terrain catalog places, counts, and reloads all requested categories',async({page:p})=>{
 const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('/');await p.getByRole('button',{name:'Toggle Canvas panel',exact:true}).click();await p.getByText('New board · dimensions',{exact:true}).click();await p.getByRole('button',{name:'Create blank board',exact:true}).click();await p.getByRole('button',{name:'Close Board settings',exact:true}).click();
 const point=await topDown(p);await p.getByRole('button',{name:'Build B',exact:true}).click();
 const entries=[['Ruins','ruins'],['Scatter','scatter'],['Obstacles','obstacle'],['Roads','road'],['Rivers / lakes','water'],['Woods','woods']] as const;
 for(const [i,[label,kind]] of entries.entries()){
  const row=p.getByRole('button',{name:new RegExp(`^${label} .*(default height|per floor)`)});await row.click();
  const x=2.5+i*4.5;await p.mouse.move(...point(x,15.5));await p.mouse.down({button:'right'});await p.mouse.move(...point(x+2,17.5),{steps:8});await p.mouse.up({button:'right'});
  await expect(row).toContainText('01');
  expect(await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.board.draft.v1')!).structures.at(-1).type)).toBe(kind);
 }
 for(const label of ['Building','Platform','Wall','Barrier','Container'])await expect(p.getByRole('button',{name:new RegExp(`^${label} `)})).toHaveCount(1);
 const before=await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.board.draft.v1')!));await p.getByRole('button',{name:'Save board',exact:true}).click();await p.reload();
 expect(await p.evaluate(()=>JSON.parse(localStorage.getItem('nexus.board.draft.v1')!))).toEqual(before);
 await p.getByRole('button',{name:'Toggle Structures panel',exact:true}).click();await p.getByRole('button',{name:/On board/}).click();await p.getByRole('button',{name:/^Roads 01/}).click();await expect(p.getByText('Roads',{exact:true}).first()).toBeVisible();
 await p.getByRole('button',{name:'Close Structure',exact:true}).click();await p.getByRole('button',{name:'Structure types',exact:true}).click();await p.screenshot({path:'verification/expanded-terrain-catalog.png'});expect(errors).toEqual([]);
});

