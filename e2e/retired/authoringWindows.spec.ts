import {test,expect} from '@playwright/test';
import {mechanicRow,mechanicSave,newMechanic,saveMechanic} from './panels';

test('the inline mechanic editor isolates board input, asks before dropping a draft and saves to the browser',async({page:p})=>{
 const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('/');await newMechanic(p);
 await expect(p.locator('dialog:modal')).toHaveCount(0);
 const name=p.getByLabel('Mechanic name',{exact:true});
 await name.fill('Window workflow');
 await p.getByRole('button',{name:'Close Mechanics lab',exact:true}).focus();await p.keyboard.press('b');
 // The Build tool only renders on Board, so read the editor mode while Mechanics is open.
 const editorMode=()=>p.evaluate(async()=>{const {useEditor}=await import('/src/state/editor.ts');return useEditor.getState().mode;});
 expect(await editorMode()).toBe('select');
 await name.focus();await p.keyboard.press('Escape');
 const prompt=p.getByRole('dialog',{name:'Save changes to Window workflow?'});
 await expect(prompt).toBeVisible();
 await prompt.getByRole('button',{name:'Keep editing',exact:true}).click();
 await expect(name).toHaveValue('Window workflow');expect(await editorMode()).toBe('select');
 for(const width of [1440,1280,1024,700]){await p.setViewportSize({width,height:900});expect(await p.locator('.side-panel :is(.lib-body, .lib-body .ui-panel, .lib-scroll, .lib-footer)').evaluateAll(nodes=>nodes.filter(node=>node.scrollWidth>node.clientWidth+1).map(node=>node.className)),`width ${width}`).toEqual([]);}
 await p.setViewportSize({width:1440,height:900});await saveMechanic(p);await expect(mechanicRow(p,'Window workflow')).toContainText('1d6 · target 4');
 await expect(mechanicSave(p)).toBeVisible();await p.screenshot({path:'verification/authoring-window-wide.png'});
 await p.getByRole('button',{name:'Close Mechanics lab',exact:true}).click();await expect(p.locator('.app')).toHaveAttribute('data-workspace','board');
 await expect(p.getByTitle('Build (B)',{exact:true})).not.toHaveClass(/active/);expect(errors).toEqual([]);
});
