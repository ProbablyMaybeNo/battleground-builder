import {test,expect} from '@playwright/test';
test('click a structure directly after building without switching tools',async({page:p})=>{
 await p.goto('/');await p.getByRole('button',{name:'Toggle Canvas panel',exact:true}).click();await p.getByText('New board · dimensions',{exact:true}).click();await p.getByRole('button',{name:'Create blank board',exact:true}).click();await p.getByRole('button',{name:'Close Board settings',exact:true}).click();
 await p.getByRole('button',{name:'Toggle Camera panel',exact:true}).click();await p.getByRole('button',{name:'Top down',exact:true}).click();await p.getByRole('button',{name:'Close Camera',exact:true}).click();await p.getByRole('button',{name:'Build B',exact:true}).click();
 await p.mouse.move(486,198);await p.mouse.down({button:'right'});await p.mouse.move(574,321,{steps:8});await p.mouse.up({button:'right'});
 const before=await p.evaluate(()=>localStorage.getItem('nexus.board.draft.v1'));
 await p.mouse.move(530,251);await p.mouse.down();await p.mouse.move(585,290,{steps:10});await p.mouse.up();
 await expect(p.getByRole('button',{name:'Close Structure',exact:true})).toHaveCount(0);await expect(p.getByRole('button',{name:'Build B',exact:true})).toHaveClass('active');
 expect(await p.evaluate(()=>localStorage.getItem('nexus.board.draft.v1'))).toBe(before);
 await p.getByRole('button',{name:'Toggle Camera panel',exact:true}).click();await p.getByRole('button',{name:'Top down',exact:true}).click();await p.getByRole('button',{name:'Close Camera',exact:true}).click();
 await p.mouse.click(530,251);await expect(p.getByRole('button',{name:'Close Structure',exact:true})).toBeVisible({timeout:3000});
 await expect(p.getByRole('button',{name:'Select V',exact:true})).toHaveClass('active');
});
