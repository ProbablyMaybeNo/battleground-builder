import {test,expect} from '@playwright/test';

test('authoring window isolates board input, retains a closed draft and saves to the browser',async({page:p})=>{
 const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('/');await p.getByRole('button',{name:'Toggle Mechanics panel'}).click();
 await p.getByRole('button',{name:'New mechanic',exact:true}).click();const dialog=p.getByRole('dialog');
 await expect(dialog).toBeVisible();await p.getByLabel('Mechanic name').fill('Window workflow');await p.getByLabel('Mechanic name').press('Tab');
 await p.getByRole('button',{name:'Close New mechanic'}).focus();await p.keyboard.press('b');
 expect(await dialog.evaluate(e=>e.contains(document.activeElement))).toBe(true);
 for(let i=0;i<25;i++){await p.keyboard.press('Tab');expect(await dialog.evaluate(e=>e.contains(document.activeElement))).toBe(true);}
 await p.keyboard.press('Escape');await expect(dialog).toHaveCount(0);await expect(p.getByRole('button',{name:'New mechanic',exact:true})).toBeFocused();await expect(p.getByTitle('Build (B)',{exact:true})).not.toHaveClass(/active/);
 await p.getByRole('button',{name:'Resume draft',exact:true}).click();await expect(p.getByLabel('Mechanic name')).toHaveValue('Window workflow');
 for(const width of [1440,1024,700]){await p.setViewportSize({width,height:900});expect(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);expect(await p.locator('.authoring-body').evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);}
 await p.setViewportSize({width:1440,height:900});await p.getByRole('button',{name:'Save mechanic',exact:true}).click();await expect(dialog).toHaveCount(0);await expect(p.locator('.mechanic-library-row')).toContainText('Window workflow');
 await p.locator('.mechanic-library-row').getByRole('button',{name:'Edit',exact:true}).click();await expect(p.getByLabel('Mechanic name')).toHaveValue('Window workflow');await p.screenshot({path:'verification/authoring-window-wide.png'});expect(errors).toEqual([]);
});
