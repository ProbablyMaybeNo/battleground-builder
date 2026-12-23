import {openLoad} from './panels';
import {test,expect} from '@playwright/test';
for(const name of ['Summed roll-over','Success pool','Opposed roll-under'])test(`load and complete the ${name} reference from the interface`,async({page},info)=>{
 test.setTimeout(180000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto('/');await openLoad(page,'demos');await page.getByLabel('Configure both teams for automation',{exact:true}).check();await page.getByRole('button',{name:`Load ${name}`,exact:true}).click();
 await page.getByText('Automated players',{exact:true}).click();const automation=page.getByRole('region',{name:'Automated players',exact:true});await expect(automation.getByLabel('cyan control',{exact:true})).toHaveValue('automated');await expect(automation.getByRole('status')).toContainText('paused');await automation.getByLabel('Automation speed',{exact:true}).selectOption('50');await automation.getByRole('button',{name:'Run automation',exact:true}).click();await expect(automation.getByRole('status')).toContainText('finished',{timeout:150000});
 await page.getByRole('button',{name:'Save',exact:true}).click();await page.screenshot({path:info.outputPath('completed-example.png')});expect(errors).toEqual([]);
});
